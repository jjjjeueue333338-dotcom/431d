/**
 * Сборка переносимого EXE без Electron: Node SEA (single executable application).
 * Интерфейс (dist) упаковывается в SEA-asset, сервер из portable/server.cjs
 * поднимает локальный UI и открывает его в отдельном окне Edge/Chrome.
 *
 *   node tools/build-portable.mjs [--win] [--linux]
 *
 * Для сборки под Windows нужен node.exe нужной версии:
 *   npm pack node-win-x64@<версия node> && распаковать в .cache/node-dist/
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const cache = path.join(root, '.cache', 'sea');
const outDir = path.join(root, 'release');
const SEA_FUSE = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';
const args = process.argv.slice(2);
const wantWin = args.includes('--win') || args.length === 0;
const wantLinux = args.includes('--linux') || args.length === 0;

const log = (msg) => console.log(`\x1b[35m▸\x1b[0m ${msg}`);

fs.mkdirSync(cache, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

const distIndex = path.join(root, 'dist', 'index.html');
if (!fs.existsSync(distIndex)) {
  console.error('Нет собранного интерфейса. Сначала выполните: npm run build');
  process.exit(1);
}

/* ── 1. Собираем сервер в один файл ───────────────────────────────────── */
log('Бандл сервера (esbuild)…');
await build({
  entryPoints: [path.join(root, 'portable', 'server.cjs')],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  outfile: path.join(cache, 'app.cjs'),
  external: ['electron'],
  logLevel: 'warning',
  legalComments: 'none',
});

/* ── 2. Интерфейс как SEA-asset ───────────────────────────────────────── */
const TEXT_EXT = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.map']);
const ui = {};

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else {
      const key = '/' + path.relative(path.join(root, 'dist'), full).split(path.sep).join('/');
      const ext = path.extname(full).toLowerCase();
      const buf = fs.readFileSync(full);
      ui[key] = TEXT_EXT.has(ext) ? { t: buf.toString('utf8') } : { b: buf.toString('base64') };
    }
  }
}

log('Упаковка интерфейса…');
walk(path.join(root, 'dist'));
const uiPath = path.join(cache, 'ui.json');
fs.writeFileSync(uiPath, JSON.stringify(ui));
const uiSize = fs.statSync(uiPath).size;
log(`Интерфейс: ${Object.keys(ui).length} файлов, ${(uiSize / 1024 / 1024).toFixed(1)} МБ`);

/* ── 3. SEA blob ──────────────────────────────────────────────────────── */
const seaConfig = path.join(cache, 'sea-config.json');
const blobPath = path.join(cache, 'sea-prep.blob');
fs.writeFileSync(
  seaConfig,
  JSON.stringify(
    {
      main: path.join(cache, 'app.cjs'),
      output: blobPath,
      disableExperimentalSEAWarning: true,
      useSnapshot: false,
      useCodeCache: false,
      assets: { 'ui.json': uiPath },
    },
    null,
    2,
  ),
);
log('Генерация SEA-blob…');
execFileSync(process.execPath, ['--experimental-sea-config', seaConfig], { stdio: 'inherit' });

const postjectCli = path.join(root, 'node_modules', 'postject', 'dist', 'cli.js');
if (!fs.existsSync(postjectCli)) {
  console.error('Не найден postject. Установите: npm i --no-save postject');
  process.exit(1);
}

function inject(target) {
  log(`Инъекция бандла → ${path.basename(target)}`);
  execFileSync(process.execPath, [postjectCli, target, 'NODE_SEA_BLOB', blobPath, '--sentinel-fuse', SEA_FUSE, '--overwrite'], { stdio: 'inherit' });
}

/* Windows: переключаем подсистему PE с консольной (3) на оконную (2) */
function patchSubsystem(file) {
  const fd = fs.openSync(file, 'r+');
  const header = Buffer.alloc(4096);
  fs.readSync(fd, header, 0, header.length, 0);
  const peOffset = header.readUInt32LE(0x3c);
  if (header.readUInt32LE(peOffset) !== 0x00004550) throw new Error('Не PE-файл');
  const magic = header.readUInt16LE(peOffset + 24);
  if (magic !== 0x10b && magic !== 0x20b) throw new Error(`Неизвестный PE magic: 0x${magic.toString(16)}`);
  const subsystemOffset = peOffset + 24 + 68;
  fs.writeSync(fd, Buffer.from([2, 0]), 0, 2, subsystemOffset);
  fs.closeSync(fd);
  log('PE-подсистема переключена в GUI (без окна консоли)');
}

/* ── 4. Целевые исполняемые файлы ─────────────────────────────────────── */
const results = [];

function ensureNodeExe() {
  const base = path.join(root, '.cache', 'node-dist', 'package', 'bin', 'node.exe');
  if (fs.existsSync(base)) return base;
  const ver = process.versions.node;
  log(`node.exe не найден — скачиваю node-win-x64@${ver} через npm…`);
  const cacheDir = path.join(root, '.cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.mkdirSync(path.join(cacheDir, 'node-dist'), { recursive: true });
  const out = execFileSync('npm', ['pack', `node-win-x64@${ver}`, '--pack-destination', cacheDir], { encoding: 'utf8' });
  const tgz = out.trim().split(/\r?\n/).pop();
  execFileSync('tar', ['-xzf', path.join(cacheDir, tgz), '-C', path.join(cacheDir, 'node-dist')], { stdio: 'inherit' });
  if (!fs.existsSync(base)) throw new Error('node.exe не распаковался');
  return base;
}

if (wantWin) {
  let base = null;
  try {
    base = ensureNodeExe();
  } catch (err) {
    console.warn(`⚠ Windows-сборка пропущена: ${err.message}`);
  }
  if (base) {
    const target = path.join(outDir, `ObsidianClient-${pkg.version}-portable.exe`);
    fs.copyFileSync(base, target);
    inject(target);
    patchSubsystem(target);
    results.push(target);
  }
}

if (wantLinux) {
  const base = process.execPath;
  const target = path.join(outDir, `obsidian-portable-${pkg.version}-linux`);
  fs.copyFileSync(base, target);
  inject(target);
  fs.chmodSync(target, 0o755);
  results.push(target);
}

log('Готово:');
for (const file of results) {
  console.log(`   ${file}  ·  ${(fs.statSync(file).size / 1024 / 1024).toFixed(1)} МБ`);
}
