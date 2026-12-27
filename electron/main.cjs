const { app, BrowserWindow, ipcMain, shell, session } = require('electron');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const mc = require('./minecraft.cjs');

const isDev = !!process.env.VITE_DEV_SERVER_URL;
let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1340,
    height: 860,
    minWidth: 1000,
    minHeight: 660,
    show: false,
    frame: false,
    backgroundColor: '#07070b',
    title: 'Obsidian Client',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
    },
  });

  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  if (isDev) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  win.on('closed', () => {
    win = null;
  });
}

app.whenReady().then(() => {
  // Разрешаем Google Fonts в CSP, всё остальное — только локальные ресурсы
  session.defaultSession.webRequest.onHeadersReceived((details, cb) => {
    cb({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://launchermeta.mojang.com https://piston-meta.mojang.com https://resources.download.minecraft.net https://libraries.minecraft.net",
        ],
      },
    });
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  mc.killGame();
  if (process.platform !== 'darwin') app.quit();
});

/* ── IPC ─────────────────────────────────────────────────────────────── */
ipcMain.on('win:action', (_e, action) => {
  if (!win) return;
  if (action === 'minimize') win.minimize();
  else if (action === 'maximize') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (action === 'close') win.close();
});

ipcMain.handle('app:info', () => ({
  version: app.getVersion(),
  userData: mc.rootDir(),
  totalMemGB: os.totalmem() / 1024 ** 3,
  platform: process.platform,
  arch: process.arch,
  electron: process.versions.electron,
}));

ipcMain.handle('shell:open-path', async (_e, p) => {
  const target = p || mc.rootDir();
  try {
    fs.mkdirSync(target, { recursive: true });
  } catch {
    /* ignore */
  }
  return shell.openPath(target);
});

ipcMain.handle('shell:open-external', (_e, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) return shell.openExternal(url);
  return false;
});

ipcMain.handle('versions:list', async () => mc.listVersions());

ipcMain.handle('java:detect', async (_e, javaPath) => mc.detectJava(javaPath));

ipcMain.handle('game:launch', async (event, opts) => {
  const send = (payload) => {
    if (!event.sender.isDestroyed()) event.sender.send('game:event', payload);
  };
  try {
    const result = await mc.launch(opts, send);
    return { ok: true, ...result };
  } catch (err) {
    send({ type: 'error', message: String(err?.message ?? err) });
    return { ok: false, error: String(err?.message ?? err) };
  }
});

ipcMain.handle('game:abort', () => {
  mc.killGame();
  return true;
});

ipcMain.handle('config:save', async (_e, cfg) => {
  const file = path.join(mc.rootDir(), 'launcher-config.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2), 'utf8');
  return true;
});

ipcMain.handle('config:load', async () => {
  const file = path.join(mc.rootDir(), 'launcher-config.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
});
