import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.MIRAVE_EMBEDDED = '1';
process.env.NO_OPEN = '1';

// Low-RAM Chromium & V8 tuning: target < 200 MB total footprint
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-gpu-compositing');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=36 --optimize-for-size');
app.commandLine.appendSwitch('renderer-process-limit', '1');
app.commandLine.appendSwitch('process-per-site');
app.commandLine.appendSwitch('disable-site-isolation-trials');
app.commandLine.appendSwitch('disable-dev-shm-usage');
app.commandLine.appendSwitch('disk-cache-size', String(1 * 1024 * 1024));
app.commandLine.appendSwitch('media-cache-size', String(2 * 1024 * 1024));
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('disable-extensions');
app.commandLine.appendSwitch('disable-default-apps');
app.commandLine.appendSwitch(
  'disable-features',
  'TranslateUI,SpareRendererForSitePerProcess,BackForwardCache,MediaRouter,OptimizationHints,AutofillServerCommunication,CertificateTransparencyComponentUpdater,AudioServiceOutOfProcess'
);

let mainWindow = null;
let serverInstance = null;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

async function startBackend() {
  const serverPath = existsSync(path.join(__dirname, 'server.js'))
    ? path.join(__dirname, 'server.js')
    : path.join(__dirname, '..', 'server.js');
  const mod = await import(`file://${serverPath}`);
  const startFn = mod.startMiraveServer;
  if (typeof startFn !== 'function') {
    throw new Error('startMiraveServer export not found in server.js');
  }
  try {
    return await startFn(3000);
  } catch {
    return await startFn(0);
  }
}

function createWindow(port) {
  const iconPath = existsSync(path.join(__dirname, 'public', 'icons', 'icon-512.png'))
    ? path.join(__dirname, 'public', 'icons', 'icon-512.png')
    : path.join(__dirname, '..', 'public', 'icons', 'icon-512.png');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 620,
    title: 'Mirave Music',
    icon: iconPath,
    backgroundColor: '#07080d',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
      spellcheck: false,
      enableWebSQL: false,
      webgl: false,
      navigateOnDragDrop: false
    }
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.webContents.session.clearCache().catch(() => {});
  mainWindow.loadURL(`http://localhost:${port}`);

  mainWindow.on('minimize', () => {
    mainWindow?.webContents?.session?.clearCache().catch(() => {});
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith(`http://localhost:${port}`)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    const started = await startBackend();
    serverInstance = started.server;
    createWindow(started.port);
  } catch (err) {
    console.error('Failed to launch Mirave Music:', err);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (serverInstance) {
    try { serverInstance.close(); } catch {}
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
