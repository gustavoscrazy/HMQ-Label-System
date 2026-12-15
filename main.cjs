const { app, BrowserWindow, ipcMain, net } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { autoUpdater } = require('electron-updater');

let mainWindow = null;
let updateCheckInterval = null;
let isUpdateBusy = false;
let isUpdateDownloaded = false;
let downloadedVersion = '';
let lastCheckWasManual = false;
let pendingPortableUpdate = null;

function isPortableBuild() {
  return Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
}

function getUpdateMode() {
  return isPortableBuild() ? 'portable' : 'installer';
}

function sendUpdaterStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('hmq-updater:status', {
      currentVersion: app.getVersion(),
      mode: getUpdateMode(),
      manual: lastCheckWasManual,
      ...payload,
    });
  }
}

function parseRepoFromPackageJson() {
  try {
    const pkgPath = path.join(__dirname, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

    const publishList = Array.isArray(pkg?.build?.publish)
      ? pkg.build.publish
      : pkg?.build?.publish
        ? [pkg.build.publish]
        : [];

    for (const entry of publishList) {
      if (entry && entry.owner && entry.repo) {
        const owner = String(entry.owner).trim();
        const repo = String(entry.repo).trim();
        if (/^[A-Za-z0-9._-]+$/.test(owner) && /^[A-Za-z0-9._-]+$/.test(repo)) {
          return { owner, repo };
        }
      }
    }

    const repoUrl =
      typeof pkg?.repository === 'string'
        ? pkg.repository
        : pkg?.repository?.url || '';
    const match = String(repoUrl).match(/github\.com[:/]([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?$/i);
    if (match) {
      return { owner: match[1], repo: match[2] };
    }
  } catch {
    // Ignore parse errors and fallback to app-update.yml
  }

  try {
    const ymlPath = path.join(process.resourcesPath || '', 'app-update.yml');
    if (fs.existsSync(ymlPath)) {
      const content = fs.readFileSync(ymlPath, 'utf8');
      const ownerMatch = content.match(/^owner:\s*([^\s#]+)/m);
      const repoMatch = content.match(/^repo:\s*([^\s#]+)/m);
      if (ownerMatch && repoMatch) {
        return { owner: ownerMatch[1].trim(), repo: repoMatch[1].trim() };
      }
    }
  } catch {
    // Ignore read errors
  }

  return null;
}

function compareSemver(a, b) {
  const cleanA = String(a || '0.0.0').replace(/^v/i, '').split('-')[0];
  const cleanB = String(b || '0.0.0').replace(/^v/i, '').split('-')[0];
  const partsA = cleanA.split('.').map((n) => parseInt(n, 10) || 0);
  const partsB = cleanB.split('.').map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(partsA.length, partsB.length, 3);
  for (let i = 0; i < maxLen; i += 1) {
    const diff = (partsA[i] || 0) - (partsB[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function formatUpdaterError(err) {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();
  if (
    lower.includes('err_internet_disconnected') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('etimedout') ||
    lower.includes('network')
  ) {
    return 'Sem conexão com a internet para consultar o GitHub Releases.';
  }
  if (lower.includes('404') || lower.includes('no published versions')) {
    return 'Nenhuma atualização publicada foi encontrada no GitHub Releases.';
  }
  if (lower.includes('app-update.yml')) {
    return 'Repositório de atualização não configurado nesta compilação.';
  }
  return raw || 'Falha ao verificar atualizações no GitHub Releases.';
}

function setupAutoUpdater() {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;

  const ymlPath = path.join(process.resourcesPath || '', 'app-update.yml');
  if (!fs.existsSync(ymlPath)) {
    const repoInfo = parseRepoFromPackageJson();
    if (repoInfo) {
      autoUpdater.setFeedURL({
        provider: 'github',
        owner: repoInfo.owner,
        repo: repoInfo.repo,
        releaseType: 'release',
      });
    }
  }

  autoUpdater.on('checking-for-update', () => {
    isUpdateBusy = true;
    sendUpdaterStatus({ status: 'checking' });
  });

  autoUpdater.on('update-available', (info) => {
    isUpdateBusy = true;
    sendUpdaterStatus({
      status: 'available',
      version: info?.version || '',
      percent: 0,
    });
  });

  autoUpdater.on('update-not-available', (info) => {
    isUpdateBusy = false;
    sendUpdaterStatus({
      status: 'not-available',
      version: info?.version || app.getVersion(),
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    isUpdateBusy = true;
    sendUpdaterStatus({
      status: 'downloading',
      percent: Math.min(100, Math.max(0, Math.round(progress?.percent || 0))),
      transferred: progress?.transferred || 0,
      total: progress?.total || 0,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    isUpdateBusy = false;
    isUpdateDownloaded = true;
    downloadedVersion = info?.version || '';
    sendUpdaterStatus({
      status: 'downloaded',
      version: downloadedVersion,
      percent: 100,
    });
  });

  autoUpdater.on('error', (err) => {
    isUpdateBusy = false;
    sendUpdaterStatus({
      status: 'error',
      message: formatUpdaterError(err),
    });
  });
}

async function checkAndDownloadPortableUpdate() {
  const repoInfo = parseRepoFromPackageJson();
  if (!repoInfo) {
    sendUpdaterStatus({
      status: 'error',
      message: 'Repositório GitHub não encontrado na configuração do aplicativo.',
    });
    return { ok: false };
  }

  isUpdateBusy = true;
  sendUpdaterStatus({ status: 'checking' });

  try {
    const apiUrl = `https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/releases/latest`;
    const res = await net.fetch(apiUrl, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'HMQ-Label-System-Updater',
      },
    });

    if (!res.ok) {
      throw new Error(`GitHub Releases retornou HTTP ${res.status}`);
    }

    const release = await res.json();
    const remoteVersion = String(release?.tag_name || '').replace(/^v/i, '').trim();
    const currentVersion = app.getVersion();

    if (!remoteVersion || compareSemver(remoteVersion, currentVersion) <= 0) {
      isUpdateBusy = false;
      sendUpdaterStatus({
        status: 'not-available',
        version: currentVersion,
      });
      return { ok: true, available: false };
    }

    const assets = Array.isArray(release?.assets) ? release.assets : [];
    const exeAssets = assets.filter(
      (asset) =>
        typeof asset?.name === 'string' &&
        asset.name.toLowerCase().endsWith('.exe') &&
        !asset.name.toLowerCase().endsWith('.blockmap')
    );

    const portableAsset =
      exeAssets.find((asset) => !asset.name.toLowerCase().includes('setup')) ||
      exeAssets[0];

    if (!portableAsset || typeof portableAsset.browser_download_url !== 'string') {
      throw new Error('Executável da nova versão não encontrado na release do GitHub.');
    }

    const downloadUrl = portableAsset.browser_download_url;
    if (
      !downloadUrl.startsWith('https://github.com/') &&
      !downloadUrl.startsWith('https://objects.githubusercontent.com/')
    ) {
      throw new Error('URL de download inválida recebida da release.');
    }

    sendUpdaterStatus({
      status: 'available',
      version: remoteVersion,
      percent: 0,
    });

    const downloadRes = await net.fetch(downloadUrl, {
      headers: {
        'User-Agent': 'HMQ-Label-System-Updater',
      },
    });

    if (!downloadRes.ok || !downloadRes.body) {
      throw new Error(`Falha ao baixar atualização (HTTP ${downloadRes.status}).`);
    }

    const totalBytes =
      Number(downloadRes.headers.get('content-length')) ||
      Number(portableAsset.size) ||
      0;

    const safeVersion = remoteVersion.replace(/[^0-9A-Za-z._-]/g, '') || 'latest';
    const tempFile = path.join(os.tmpdir(), `hmq-label-system-update-${safeVersion}.exe`);
    const writeStream = fs.createWriteStream(tempFile);

    let transferredBytes = 0;
    let lastReportedPercent = -1;

    const reader = downloadRes.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          const chunk = Buffer.from(value);
          if (!writeStream.write(chunk)) {
            await new Promise((resolve) => writeStream.once('drain', resolve));
          }
          transferredBytes += chunk.length;
          const percent =
            totalBytes > 0
              ? Math.min(100, Math.round((transferredBytes / totalBytes) * 100))
              : 0;
          if (percent !== lastReportedPercent) {
            lastReportedPercent = percent;
            sendUpdaterStatus({
              status: 'downloading',
              version: remoteVersion,
              percent,
              transferred: transferredBytes,
              total: totalBytes,
            });
          }
        }
      }
    } catch (streamErr) {
      writeStream.destroy();
      try {
        if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
      } catch {
        // Ignore cleanup failure
      }
      throw streamErr;
    }

    await new Promise((resolve, reject) => {
      writeStream.on('finish', resolve);
      writeStream.on('error', reject);
      writeStream.end();
    });

    const stats = fs.statSync(tempFile);
    if (!stats.size) {
      throw new Error('O arquivo baixado está vazio.');
    }

    pendingPortableUpdate = {
      tempFile,
      targetFile: process.env.PORTABLE_EXECUTABLE_FILE,
      version: remoteVersion,
    };

    isUpdateBusy = false;
    isUpdateDownloaded = true;
    downloadedVersion = remoteVersion;

    sendUpdaterStatus({
      status: 'downloaded',
      version: remoteVersion,
      percent: 100,
    });

    return { ok: true, available: true, version: remoteVersion };
  } catch (err) {
    isUpdateBusy = false;
    sendUpdaterStatus({
      status: 'error',
      message: formatUpdaterError(err),
    });
    return { ok: false };
  }
}

function escapeBatchPath(filePath) {
  return String(filePath).replace(/%/g, '%%').replace(/"/g, '');
}

function applyPortableUpdateAndRestart() {
  if (!pendingPortableUpdate) return false;
  const { tempFile, targetFile, version } = pendingPortableUpdate;
  if (!tempFile || !targetFile || !fs.existsSync(tempFile)) {
    sendUpdaterStatus({
      status: 'error',
      message: 'Arquivo da atualização não encontrado para substituição.',
    });
    return false;
  }

  sendUpdaterStatus({
    status: 'installing',
    version,
  });

  const safeTemp = escapeBatchPath(tempFile);
  const safeTarget = escapeBatchPath(targetFile);
  const scriptPath = path.join(os.tmpdir(), `hmq-replace-${Date.now()}.cmd`);

  const scriptLines = [
    '@echo off',
    'chcp 65001 >nul',
    'set "SRC=' + safeTemp + '"',
    'set "DST=' + safeTarget + '"',
    'set /a RETRIES=0',
    ':WAITLOOP',
    'timeout /t 1 /nobreak >nul',
    'copy /Y "%SRC%" "%DST%" >nul 2>&1',
    'if %errorlevel%==0 goto LAUNCH',
    'set /a RETRIES+=1',
    'if %RETRIES% lss 30 goto WAITLOOP',
    'goto CLEANUP',
    ':LAUNCH',
    'del /F /Q "%SRC%" >nul 2>&1',
    'start "" "%DST%"',
    ':CLEANUP',
    'del /F /Q "%~f0" >nul 2>&1',
  ];

  fs.writeFileSync(scriptPath, scriptLines.join('\r\n'), 'utf8');

  const child = spawn('cmd.exe', ['/c', scriptPath], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();

  setTimeout(() => {
    app.quit();
  }, 300);

  return true;
}

async function triggerUpdateCheck(options = {}) {
  const manual = Boolean(options?.manual);
  lastCheckWasManual = manual;

  if (!app.isPackaged) {
    return { skipped: true, reason: 'dev', version: app.getVersion() };
  }

  if (isUpdateDownloaded) {
    sendUpdaterStatus({
      status: 'downloaded',
      version: downloadedVersion,
      percent: 100,
    });
    return { ok: true, alreadyDownloaded: true, version: downloadedVersion };
  }

  if (isUpdateBusy) {
    return { ok: true, busy: true };
  }

  if (isPortableBuild()) {
    return checkAndDownloadPortableUpdate();
  }

  try {
    isUpdateBusy = true;
    await autoUpdater.checkForUpdates();
    return { ok: true };
  } catch (err) {
    isUpdateBusy = false;
    sendUpdaterStatus({
      status: 'error',
      message: formatUpdaterError(err),
    });
    return { ok: false };
  }
}

function resolveAppIconPath() {
  const distIcon = path.join(__dirname, 'dist', 'assets', 'images', 'icon.ico');
  if (fs.existsSync(distIcon)) return distIcon;
  return path.join(__dirname, 'public', 'assets', 'images', 'icon.ico');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    icon: resolveAppIconPath(),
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
      triggerUpdateCheck({ manual: false });
    }, 5000);

    if (updateCheckInterval) {
      clearInterval(updateCheckInterval);
    }
    updateCheckInterval = setInterval(() => {
      triggerUpdateCheck({ manual: false });
    }, 4 * 60 * 60 * 1000);
  }
}

ipcMain.handle('hmq-updater:get-version', () => app.getVersion());
ipcMain.handle('hmq-updater:check', (_event, options) => triggerUpdateCheck(options));
ipcMain.handle('hmq-updater:download', async () => {
  if (!app.isPackaged) return { skipped: true };
  if (isPortableBuild()) {
    return checkAndDownloadPortableUpdate();
  }
  await autoUpdater.downloadUpdate();
  return { ok: true };
});
ipcMain.handle('hmq-updater:install', () => {
  if (!app.isPackaged) return { skipped: true };
  if (isPortableBuild()) {
    const ok = applyPortableUpdateAndRestart();
    return { ok };
  }
  sendUpdaterStatus({
    status: 'installing',
    version: downloadedVersion,
  });
  setTimeout(() => {
    autoUpdater.quitAndInstall(true, true);
  }, 250);
  return { ok: true };
});

app.whenReady().then(() => {
  if (!isPortableBuild()) {
    setupAutoUpdater();
  }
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