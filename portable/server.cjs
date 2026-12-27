'use strict';
/* ══════════════════════════════════════════════════════════════════════════
   Portable-сборка Obsidian Client: один exe без Electron.
   Поднимает локальный сервер с интерфейсом и открывает его в отдельном
   окне Edge/Chrome (app-mode), а сама запускает Minecraft через JVM.
   ══════════════════════════════════════════════════════════════════════════ */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const mc = require('../electron/minecraft.cjs');

const VERSION = '1.0.0';
const NO_BROWSER = process.argv.includes('--no-browser') || process.env.OBSIDIAN_NO_BROWSER === '1';
const SHELL_MODE = true;

mc.configure({});

/* ── Логи ─────────────────────────────────────────────────────────────── */
const logFile = path.join(mc.rootDir(), 'launcher.log');
function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  try {
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    fs.appendFileSync(logFile, line + '\n');
  } catch {
    /* ignore */
  }
  try {
    process.stdout.write(line + '\n');
  } catch {
    /* нет консоли */
  }
}

/* ── Ассеты интерфейса (SEA-asset или папка dist) ──────────────────────── */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function mimeOf(p) {
  return MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';
}

function loadUi() {
  const out = new Map();
  try {
    const sea = require('node:sea');
    if (sea && typeof sea.isSea === 'function' && sea.isSea()) {
      const raw = JSON.parse(sea.getAsset('ui.json', 'utf8'));
      for (const [key, value] of Object.entries(raw)) {
        out.set(key, value.b ? Buffer.from(value.b, 'base64') : Buffer.from(value.t, 'utf8'));
      }
      log(`Интерфейс из встроенного бандла: ${out.size} файлов`);
      return out;
    }
  } catch {
    /* не SEA */
  }
  const distDir = path.join(__dirname, '..', 'dist');
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.set('/' + path.relative(distDir, full).split(path.sep).join('/'), fs.readFileSync(full));
    }
  };
  try {
    walk(distDir);
    log(`Интерфейс из папки dist: ${out.size} файлов`);
  } catch (err) {
    log(`Не удалось прочитать dist: ${err.message}`);
  }
  return out;
}

const UI = loadUi();

/* ── Мост window.obsidian для веб-варианта ────────────────────────────── */
const SHIM = `(() => {
  const get = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  };
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  };
  window.obsidian = {
    isElectron: true,
    platform: 'shell',
    versions: () => get('/api/versions'),
    java: (p) => get('/api/java' + (p ? '?path=' + encodeURIComponent(p) : '')),
    launch: (opts) => post('/api/launch', opts),
    abort: () => post('/api/abort', {}),
    window: (action) => { if (action === 'close') { try { window.close(); } catch {} } },
    openPath: (p) => post('/api/open-path', { path: p }),
    openExternal: (u) => { window.open(u, '_blank', 'noopener'); return Promise.resolve(true); },
    appInfo: () => get('/api/info'),
    saveConfig: (c) => post('/api/config', c),
    loadConfig: () => get('/api/config'),
    onLaunchEvent: (cb) => {
      const es = new EventSource('/api/events');
      es.onmessage = (e) => { try { cb(JSON.parse(e.data)); } catch {} };
      return () => es.close();
    },
  };
})();`;

/* ── Шина событий запуска ─────────────────────────────────────────────── */
const clients = new Set();
const history = [];

function emit(event) {
  history.push(event);
  if (history.length > 80) history.shift();
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      /* ignore */
    }
  }
}

function emitLog(msg, kind = 'info') {
  log(`[${kind}] ${msg}`);
  emit({ type: 'log', msg, kind });
}

/* ── API ──────────────────────────────────────────────────────────────── */
async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return {};
  }
}

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

async function handleApi(req, res, url) {
  if (url.pathname === '/api/info') {
    return json(res, 200, {
      version: VERSION,
      userData: mc.rootDir(),
      totalMemGB: os.totalmem() / 1024 ** 3,
      platform: process.platform,
      arch: process.arch,
      electron: 'portable-shell',
    });
  }

  if (url.pathname === '/api/versions') {
    try {
      return json(res, 200, await mc.listVersions());
    } catch (err) {
      return json(res, 502, { error: String(err.message || err) });
    }
  }

  if (url.pathname === '/api/java') {
    try {
      return json(res, 200, await mc.detectJava(url.searchParams.get('path') || ''));
    } catch (err) {
      return json(res, 200, { found: false, error: String(err.message || err) });
    }
  }

  if (url.pathname === '/api/launch' && req.method === 'POST') {
    const body = await readBody(req);
    json(res, 202, { ok: true, started: true });
    mc.launch(body, emit).catch((err) => {
      emit({ type: 'error', message: String(err?.message ?? err) });
      emitLog(`Ошибка запуска: ${err?.message ?? err}`, 'err');
    });
    return undefined;
  }

  if (url.pathname === '/api/abort') {
    mc.killGame();
    emitLog('Запуск прерван', 'warn');
    return json(res, 200, { ok: true });
  }

  if (url.pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(': connected\n\n');
    for (const event of history) res.write(`data: ${JSON.stringify(event)}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return undefined;
  }

  if (url.pathname === '/api/config' && req.method === 'POST') {
    const body = await readBody(req);
    try {
      fs.writeFileSync(path.join(mc.rootDir(), 'launcher-config.json'), JSON.stringify(body, null, 2), 'utf8');
    } catch {
      /* ignore */
    }
    return json(res, 200, { ok: true });
  }

  if (url.pathname === '/api/config') {
    try {
      return json(res, 200, JSON.parse(fs.readFileSync(path.join(mc.rootDir(), 'launcher-config.json'), 'utf8')));
    } catch {
      return json(res, 200, null);
    }
  }

  if (url.pathname === '/api/open-path') {
    const body = await readBody(req);
    openFolder(body.path);
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { error: 'not found' });
}

/* ── Статика ──────────────────────────────────────────────────────────── */
function serveStatic(req, res, url) {
  let key = decodeURIComponent(url.pathname);
  if (key === '/' || key === '') key = '/index.html';

  if (key === '/shell-shim.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(SHIM);
    return;
  }

  let body = UI.get(key);
  if (!body && !path.extname(key)) {
    key = '/index.html';
    body = UI.get(key);
  }
  if (!body) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404');
    return;
  }

  if (key.endsWith('.html')) {
    let html = body.toString('utf8');
    if (!html.includes('shell-shim.js')) html = html.replace('<script type="module"', '<script src="/shell-shim.js"></script>\n    <script type="module"');
    body = Buffer.from(html, 'utf8');
  }

  res.writeHead(200, {
    'Content-Type': mimeOf(key),
    'Content-Length': body.length,
    'Cache-Control': key.endsWith('.html') ? 'no-store' : 'public, max-age=3600',
  });
  res.end(body);
}

/* ── Окно приложения ──────────────────────────────────────────────────── */
function browserCandidates() {
  const win = process.platform === 'win32';
  if (win) {
    const pf = process.env.ProgramFiles || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const local = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return [
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(local, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    ];
  }
  if (process.platform === 'darwin') {
    return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'];
  }
  return ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
}

function openFolder(target) {
  const dir = target || mc.rootDir();
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    /* ignore */
  }
  const [cmd, args] =
    process.platform === 'win32' ? ['explorer.exe', [dir]] : process.platform === 'darwin' ? ['open', [dir]] : ['xdg-open', [dir]];
  try {
    spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref();
  } catch (err) {
    log(`Не удалось открыть папку: ${err.message}`);
  }
}

function openApp(url) {
  if (NO_BROWSER) {
    log(`Режим без браузера. Откройте: ${url}`);
    return;
  }

  const profileDir = path.join(mc.rootDir(), 'window-profile');
  try {
    fs.mkdirSync(profileDir, { recursive: true });
  } catch {
    /* ignore */
  }

  const browser = browserCandidates().find((p) => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  });

  if (!browser) {
    log('Chromium-браузер не найден — открываю в браузере по умолчанию');
    const fallback =
      process.platform === 'win32'
        ? ['cmd.exe', ['/c', 'start', '', url]]
        : process.platform === 'darwin'
          ? ['open', [url]]
          : ['xdg-open', [url]];
    try {
      spawn(fallback[0], fallback[1], { detached: true, stdio: 'ignore' }).unref();
    } catch (err) {
      log(`Не удалось открыть браузер: ${err.message}`);
    }
    return;
  }

  log(`Окно приложения: ${browser}`);
  const args = [
    `--app=${url}`,
    `--user-data-dir=${profileDir}`,
    '--window-size=1340,860',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-features=Translate,msEdgeSidebarV2',
    '--disable-background-mode',
  ];
  const child = spawn(browser, args, { stdio: 'ignore' });

  let closedAt = 0;
  const shutdown = () => {
    log('Окно закрыто — завершаю работу');
    mc.killGame();
    setTimeout(() => process.exit(0), 200);
  };

  // Браузер мог передать окно другому процессу и сразу выйти — ждём,
  // пока не отключатся все SSE-клиенты (то есть окно действительно закрыто)
  child.on('exit', () => {
    closedAt = Date.now();
    setTimeout(() => {
      if (clients.size === 0) shutdown();
    }, 2500);
  });
  child.on('error', (err) => log(`Ошибка окна: ${err.message}`));

  setInterval(() => {
    if (closedAt && clients.size === 0 && Date.now() - closedAt > 15000) shutdown();
  }, 5000).unref?.();
}

/* ── Старт ────────────────────────────────────────────────────────────── */
function main() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname.startsWith('/api/')) {
      handleApi(req, res, url).catch((err) => {
        log(`API ошибка: ${err.stack || err.message}`);
        json(res, 500, { error: String(err.message || err) });
      });
      return;
    }
    serveStatic(req, res, url);
  });

  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    const url = `http://127.0.0.1:${port}/`;
    log(`Obsidian Client ${VERSION} · ${url} · данные: ${mc.rootDir()}`);
    openApp(url);
  });

  server.on('error', (err) => log(`Ошибка сервера: ${err.message}`));
}

process.on('uncaughtException', (err) => log(`Критическая ошибка: ${err.stack || err.message}`));

main();
