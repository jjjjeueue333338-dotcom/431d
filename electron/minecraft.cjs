/* ══════════════════════════════════════════════════════════════════════════
   Настоящий лаунчер Minecraft: манифест, библиотеки, ассеты, JVM
   Работает с любым релизом, поддерживает офлайн-профиль и modern/legacy
   формат аргументов.
   ══════════════════════════════════════════════════════════════════════════ */
let electronApp = null;
if (process.versions.electron) {
  try {
    const electron = require('electron');
    electronApp = electron && electron.app ? electron.app : null;
  } catch {
    electronApp = null;
  }
}
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const { spawn, execFile } = require('node:child_process');

const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const RESOURCES_URL = 'https://resources.download.minecraft.net';
const BRAND = 'ObsidianClient';
const BRAND_VERSION = '1.1.0';

let manifestCache = null;
let manifestAt = 0;
let gameProcess = null;

/* ── Пути ─────────────────────────────────────────────────────────────── */
let customBase = null;

/** Позволяет использовать ядро вне Electron (portable-сборка) */
function configure(opts) {
  if (opts && opts.baseDir) customBase = opts.baseDir;
}

function rootDir() {
  if (customBase) return customBase;
  if (electronApp && typeof electronApp.getPath === 'function') {
    return path.join(electronApp.getPath('appData'), '.obsidian-client');
  }
  const base = process.env.APPDATA || path.join(os.homedir(), '.config');
  return path.join(base, '.obsidian-client');
}

function dirs() {
  const root = rootDir();
  return {
    root,
    versions: path.join(root, 'versions'),
    libraries: path.join(root, 'libraries'),
    assets: path.join(root, 'assets'),
    indexes: path.join(root, 'assets', 'indexes'),
    objects: path.join(root, 'assets', 'objects'),
    natives: path.join(root, 'natives'),
    game: path.join(root, 'game'),
  };
}

function ensureDirs() {
  const d = dirs();
  for (const key of ['root', 'versions', 'libraries', 'indexes', 'objects', 'natives', 'game']) {
    fs.mkdirSync(d[key], { recursive: true });
  }
}

/* ── Сеть ─────────────────────────────────────────────────────────────── */
async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': `${BRAND}/${BRAND_VERSION}` } });
  if (!res.ok) throw new Error(`HTTP ${res.status} для ${url}`);
  return res.json();
}

async function download(url, dest) {
  try {
    const st = await fsp.stat(dest);
    if (st.size > 0) return false;
  } catch {
    /* нет файла — качаем */
  }
  await fsp.mkdir(path.dirname(dest), { recursive: true });
  const res = await fetch(url, { headers: { 'User-Agent': `${BRAND}/${BRAND_VERSION}` } });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const tmp = `${dest}.part`;
  await fsp.writeFile(tmp, buf);
  await fsp.rename(tmp, dest);
  return true;
}

/* ── Минимальный распаковщик zip (только нативы) ──────────────────────── */
function extractFromZip(zipPath, outDir, extensions) {
  const buf = fs.readFileSync(zipPath);
  const files = [];
  // EOCD
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 66000; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return files;
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);

  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) break;
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nameLen);
    off += 46 + nameLen + extraLen + commentLen;

    if (!extensions.some((e) => name.toLowerCase().endsWith(e))) continue;
    const lNameLen = buf.readUInt16LE(localOff + 26);
    const lExtraLen = buf.readUInt16LE(localOff + 28);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(dataStart, dataStart + compSize);
    let data;
    try {
      data = method === 0 ? raw : zlib.inflateRawSync(raw);
    } catch {
      continue;
    }
    const out = path.join(outDir, path.basename(name));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
    files.push(out);
  }
  return files;
}

/* ── Java ─────────────────────────────────────────────────────────────── */
function javaCandidates() {
  const isWin = process.platform === 'win32';
  const exe = isWin ? 'java.exe' : 'java';
  const list = [];
  if (process.env.JAVA_HOME) list.push(path.join(process.env.JAVA_HOME, 'bin', exe));

  if (isWin) {
    const roots = [
      'C:\\Program Files\\Java',
      'C:\\Program Files\\Eclipse Adoptium',
      'C:\\Program Files\\Microsoft',
      'C:\\Program Files\\Zulu',
      'C:\\Program Files\\Amazon Corretto',
      'C:\\Program Files\\BellSoft',
      'C:\\Program Files\\Semeru',
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Eclipse Adoptium'),
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Common Files', 'Oracle', 'Java'),
    ];
    for (const root of roots) {
      try {
        for (const entry of fs.readdirSync(root)) {
          list.push(path.join(root, entry, 'bin', exe));
          list.push(path.join(root, entry, 'Contents', 'Home', 'bin', exe));
        }
      } catch {
        /* папки нет */
      }
    }
    list.push('javaw.exe', 'java.exe');
  } else if (process.platform === 'darwin') {
    const root = '/Library/Java/JavaVirtualMachines';
    try {
      for (const entry of fs.readdirSync(root)) list.push(path.join(root, entry, 'Contents', 'Home', 'bin', 'java'));
    } catch {
      /* empty */
    }
    list.push('/usr/bin/java');
  } else {
    const roots = ['/usr/lib/jvm', '/usr/java', '/opt/java'];
    for (const root of roots) {
      try {
        for (const entry of fs.readdirSync(root)) list.push(path.join(root, entry, 'bin', 'java'));
      } catch {
        /* empty */
      }
    }
    list.push('/usr/bin/java', '/usr/local/bin/java');
  }
  return list;
}

function readJavaVersion(javaPath) {
  return new Promise((resolve) => {
    execFile(javaPath, ['-version'], { timeout: 8000, windowsHide: true }, (err, _stdout, stderr) => {
      if (err && !stderr) return resolve(null);
      const text = String(stderr || '');
      const m = text.match(/version "([^"]+)"/);
      if (!m) return resolve(null);
      const raw = m[1];
      const major = raw.startsWith('1.') ? parseInt(raw.split('.')[1], 10) : parseInt(raw.split('.')[0], 10);
      resolve({ version: raw, major: Number.isFinite(major) ? major : null });
    });
  });
}

async function detectJava(preferred) {
  ensureDirs();
  const tried = [];
  const candidates = [];
  if (preferred && String(preferred).trim()) candidates.push(String(preferred).trim());
  candidates.push(...javaCandidates());

  const found = [];
  for (const candidate of candidates) {
    if (tried.includes(candidate)) continue;
    tried.push(candidate);
    const isBare = !candidate.includes('/') && !candidate.includes('\\');
    if (!isBare) {
      try {
        const st = await fsp.stat(candidate);
        if (!st.isFile()) continue;
      } catch {
        continue;
      }
    }
    const info = await readJavaVersion(candidate);
    if (info) found.push({ path: candidate, version: info.version, major: info.major });
    if (found.length >= 6) break;
  }

  if (!found.length) {
    return {
      found: false,
      error: 'Java не найдена. Установите JDK 21 (adoptium.net) или укажите путь вручную.',
      tried: tried.slice(0, 12),
    };
  }
  found.sort((a, b) => (b.major ?? 0) - (a.major ?? 0));
  return { found: true, path: found[0].path, version: found[0].version, major: found[0].major, all: found };
}

/* ── Манифест версий ──────────────────────────────────────────────────── */
async function listVersions() {
  if (manifestCache && Date.now() - manifestAt < 10 * 60 * 1000) return manifestCache;
  const data = await fetchJson(MANIFEST_URL);
  const versions = (data.versions || []).map((v) => ({ id: v.id, type: v.type, releaseTime: v.releaseTime }));
  manifestCache = { versions, latest: data.latest };
  manifestAt = Date.now();
  return manifestCache;
}

/* ── Правила библиотек ────────────────────────────────────────────────── */
const osName = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux';

function ruleMatches(rule) {
  if (rule.os) {
    if (rule.os.name && rule.os.name !== osName) return false;
    if (rule.os.arch && !String(os.arch()).includes(rule.os.arch.replace('x86', ''))) return false;
  }
  if (rule.features) {
    for (const [feature, expected] of Object.entries(rule.features)) {
      const actual = feature === 'is_demo_user' ? false : feature === 'has_custom_resolution' ? true : false;
      if (actual !== expected) return false;
    }
  }
  return true;
}

function allowed(rules) {
  if (!rules || !rules.length) return true;
  let result = false;
  for (const rule of rules) {
    if (ruleMatches(rule)) result = rule.action === 'allow';
  }
  return result;
}

/* ── Сборка файлов версии ─────────────────────────────────────────────── */
async function prepareVersion(versionId, send, settings) {
  const d = dirs();
  ensureDirs();

  send({ type: 'step', key: 'manifest' });
  send({ type: 'log', msg: `Манифест: поиск версии ${versionId}…` });
  const manifest = await listVersions();
  const entry = manifest.versions.find((v) => v.id === versionId);
  if (!entry) throw new Error(`Версия ${versionId} не найдена в манифесте Mojang`);

  const metaList = await fetchJson(MANIFEST_URL); // полный манифест с url
  const meta = metaList.versions.find((v) => v.id === versionId);
  const versionJson = await fetchJson(meta.url);

  const versionDir = path.join(d.versions, versionId);
  fs.mkdirSync(versionDir, { recursive: true });
  const jarPath = path.join(versionDir, `${versionId}.jar`);
  await download(versionJson.downloads.client.url, jarPath);
  send({ type: 'log', msg: `client.jar готов · ${versionId}` });

  /* библиотеки */
  send({ type: 'step', key: 'libraries' });
  const classpath = [];
  const libs = (versionJson.libraries || []).filter((l) => allowed(l.rules));
  let done = 0;
  for (const lib of libs) {
    const artifact = lib.downloads?.artifact;
    if (artifact?.path) {
      const dest = path.join(d.libraries, artifact.path);
      await download(artifact.url, dest);
      classpath.push(dest);
      if (artifact.path.includes('natives')) extractFromZip(dest, d.natives, ['.dll', '.so', '.dylib']);
    }
    const nativeKey = lib.natives?.[osName];
    if (nativeKey && lib.downloads?.classifiers) {
      const classifier = nativeKey.replace('${arch}', process.arch === 'x64' ? '64' : '32');
      const cls = lib.downloads.classifiers[classifier];
      if (cls) {
        const dest = path.join(d.libraries, cls.path);
        await download(cls.url, dest);
        extractFromZip(dest, d.natives, ['.dll', '.so', '.dylib']);
      }
    }
    done++;
    send({
      type: 'progress',
      percent: 8 + Math.round((done / Math.max(1, libs.length)) * 30),
      detail: `Библиотеки ${done}/${libs.length}`,
    });
    if (done % 25 === 0) send({ type: 'log', msg: `Библиотеки: ${done}/${libs.length}` });
  }
  classpath.push(jarPath);
  send({ type: 'log', msg: `Библиотек на classpath: ${classpath.length}` });

  /* ассеты */
  send({ type: 'step', key: 'assets' });
  const assetIndex = versionJson.assetIndex;
  let assetIndexId = versionJson.assets || 'legacy';
  if (assetIndex?.url) {
    const indexDir = path.join(d.indexes, `${assetIndex.id}.json`);
    await download(assetIndex.url, indexDir);
    assetIndexId = assetIndex.id;
    if (!settings || settings.downloadAssets !== false) {
      const index = JSON.parse(await fsp.readFile(indexDir, 'utf8'));
      const entries = Object.values(index.objects || {});
      let i = 0;
      const queue = entries.slice();
      const total = queue.length;
      const worker = async () => {
        while (queue.length) {
          const obj = queue.shift();
          const sub = obj.hash.slice(0, 2);
          const dest = path.join(d.objects, sub, obj.hash);
          try {
            await download(`${RESOURCES_URL}/${sub}/${obj.hash}`, dest);
          } catch (err) {
            send({ type: 'log', msg: `Ассет ${obj.hash.slice(0, 8)} пропущен: ${err.message}`, kind: 'warn' });
          }
          i++;
          if (i % 40 === 0 || i === total) {
            send({ type: 'progress', percent: 38 + Math.round((i / Math.max(1, total)) * 50), detail: `Ассеты ${i}/${total}` });
          }
        }
      };
      await Promise.all(Array.from({ length: 12 }, worker));
      send({ type: 'log', msg: `Ассеты загружены: ${total} объектов` });
    }
  }

  return { versionJson, jarPath, classpath, assetIndexId };
}

/* ── Аргументы ────────────────────────────────────────────────────────── */
function substitute(value, map) {
  return String(value).replace(/\$\{([^}]+)\}/g, (full, key) => (map[key] !== undefined ? map[key] : full));
}

function buildCommand({ versionId, versionJson, classpath, assetIndexId, profile, settings, java }) {
  const d = dirs();
  const memory = Math.max(1024, Number(settings?.ram) || 4096);
  const width = Number(settings?.width) || 1280;
  const height = Number(settings?.height) || 720;

  const map = {
    auth_player_name: profile?.nick || 'Player',
    version_name: versionId,
    game_directory: d.game,
    assets_root: d.assets,
    game_assets: d.assets,
    assets_index_name: assetIndexId,
    auth_uuid: profile?.uuid || '00000000000040008000000000000000',
    auth_access_token: '0'.repeat(32),
    auth_session: '0'.repeat(32),
    user_type: 'legacy',
    version_type: 'release',
    user_properties: '{}',
    auth_xuid: '0',
    clientid: 'obsidian',
    natives_directory: d.natives,
    launcher_name: BRAND,
    launcher_version: BRAND_VERSION,
    classpath: classpath.join(path.delimiter),
    classpath_separator: path.delimiter,
    library_directory: d.libraries,
    resolution_width: String(width),
    resolution_height: String(height),
  };

  const jvm = [
    `-Xmx${memory}M`,
    `-Xms${Math.min(1024, Math.floor(memory / 2))}M`,
    `-Djava.library.path=${d.natives}`,
    `-Dminecraft.launcher.brand=${BRAND}`,
    `-Dminecraft.launcher.version=${BRAND_VERSION}`,
    '-Dfile.encoding=UTF-8',
    '-Dlog4j2.formatMsgNoLookups=true',
    '-XX:+UseG1GC',
    '-XX:-OmitStackTraceInFastThrow',
  ];

  const gameArgs = [];
  if (Array.isArray(versionJson.arguments?.game)) {
    for (const arg of versionJson.arguments.game) {
      if (typeof arg === 'string') gameArgs.push(substitute(arg, map));
      else if (arg && typeof arg === 'object' && allowed(arg.rules)) {
        for (const v of arg.value || []) gameArgs.push(substitute(v, map));
      }
    }
  } else if (typeof versionJson.minecraftArguments === 'string') {
    gameArgs.push(...versionJson.minecraftArguments.split(/\s+/).filter(Boolean).map((a) => substitute(a, map)));
  }

  // явные параметры окна, чтобы не зависеть от версии
  if (!gameArgs.includes('--width')) gameArgs.push('--width', String(width), '--height', String(height));
  if (settings?.fullscreen && !gameArgs.includes('--fullscreen')) gameArgs.push('--fullscreen');

  const args = [...jvm, '-cp', classpath.join(path.delimiter), versionJson.mainClass, ...gameArgs];
  return { java: java.path, args };
}

/* ── Запуск ───────────────────────────────────────────────────────────── */
async function launch(opts, send) {
  if (gameProcess) throw new Error('Игра уже запущена');
  const startedAt = Date.now();
  const settings = opts?.settings || {};
  const versionId = opts?.version || '1.21.4';

  send({ type: 'step', key: 'env' });
  const java = await detectJava(settings.javaPath);
  if (!java.found) throw new Error(java.error);
  send({ type: 'log', msg: `Java ${java.version} · ${java.path}`, kind: 'ok' });

  const prepared = await prepareVersion(versionId, send, settings);

  send({ type: 'step', key: 'args' });
  const cmd = buildCommand({ versionId, ...prepared, profile: opts.profile, settings, java });
  send({ type: 'log', msg: `JVM: -Xmx${settings.ram || 4096}M · ${prepared.classpath.length} библиотек` });
  send({ type: 'progress', percent: 92, detail: 'Аргументы собраны' });

  send({ type: 'step', key: 'spawn' });
  send({ type: 'log', msg: 'Старт процесса Minecraft…', kind: 'ok' });

  gameProcess = spawn(cmd.java, cmd.args, {
    cwd: dirs().game,
    windowsHide: false,
    detached: false,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const forward = (chunk) => {
    String(chunk)
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(-6)
      .forEach((line) => send({ type: 'log', msg: line.slice(0, 400) }));
  };
  gameProcess.stdout?.on('data', forward);
  gameProcess.stderr?.on('data', forward);

  gameProcess.on('error', (err) => {
    send({ type: 'error', message: `Не удалось запустить JVM: ${err.message}` });
    gameProcess = null;
  });

  gameProcess.on('exit', (code) => {
    send({ type: 'log', msg: `Minecraft завершился с кодом ${code}`, kind: code === 0 ? 'ok' : 'warn' });
    gameProcess = null;
  });

  send({ type: 'progress', percent: 100, detail: 'Игра запущена' });
  send({ type: 'done', duration: Date.now() - startedAt });

  if (settings.closeOnLaunch) {
    setTimeout(() => {
      if (process.versions.electron) {
        try {
          const { BrowserWindow } = require('electron');
          BrowserWindow.getAllWindows().forEach((w) => w.hide());
        } catch {
          /* ignore */
        }
      }
    }, 3500);
  }

  return { pid: gameProcess.pid };
}

function killGame() {
  if (gameProcess) {
    try {
      gameProcess.kill();
    } catch {
      /* ignore */
    }
    gameProcess = null;
  }
}

module.exports = { rootDir, dirs, configure, listVersions, detectJava, launch, killGame, osName };
