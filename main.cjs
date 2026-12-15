const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

let mainWindow = null;
let updateCheckInterval = null;

function sendUpdaterStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('hmq-updater:status', payload);
  }
}

function setupAutoUpdater() {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;

  autoUpdater.on('checking-for-update', () => {
    sendUpdaterStatus({ status: 'checking' });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdaterStatus({
      status: 'available',
      version: info?.version || '',
    });
  });

  autoUpdater.on('update-not-available', (info) => {
    sendUpdaterStatus({
      status: 'not-available',
      version: info?.version || app.getVersion(),
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdaterStatus({
      status: 'downloading',
      percent: Math.round(progress?.percent || 0),
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdaterStatus({
      status: 'downloaded',
      version: info?.version || '',
    });
  });

  autoUpdater.on('error', (err) => {
    sendUpdaterStatus({
      status: 'error',
      message: err instanceof Error ? err.message : String(err || 'Erro ao verificar atualizações'),
    });
  });
}

async function triggerUpdateCheck() {
  if (!app.isPackaged) {
    return { skipped: true };
  }
  try {
    await autoUpdater.checkForUpdates();
    return { ok: true };
  } catch (err) {
    sendUpdaterStatus({
      status: 'error',
      message: err instanceof Error ? err.message : String(err || 'Falha ao buscar atualização'),
    });
    return { ok: false };
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    autoHideMenuBar: true, // Esconde a barra de menu superior (File, Edit...)
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (app.isPackaged) {
    setTimeout(() => {
      triggerUpdateCheck();
    }, 4000);

    if (updateCheckInterval) {
      clearInterval(updateCheckInterval);
    }
    updateCheckInterval = setInterval(() => {
      triggerUpdateCheck();
    }, 4 * 60 * 60 * 1000);
  }
}

ipcMain.handle('hmq-updater:get-version', () => app.getVersion());
ipcMain.handle('hmq-updater:check', () => triggerUpdateCheck());
ipcMain.handle('hmq-updater:download', async () => {
  if (!app.isPackaged) return { skipped: true };
  await autoUpdater.downloadUpdate();
  return { ok: true };
});
ipcMain.handle('hmq-updater:install', () => {
  if (!app.isPackaged) return;
  autoUpdater.quitAndInstall(false, true);
});

app.whenReady().then(() => {
  setupAutoUpdater();
  createWindow();
});

app.on('before-quit', () => {
  if (updateCheckInterval) {
    clearInterval(updateCheckInterval);
    updateCheckInterval = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});