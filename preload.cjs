const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hmqUpdater', {
  getVersion: () => ipcRenderer.invoke('hmq-updater:get-version'),
  checkForUpdates: (options) => ipcRenderer.invoke('hmq-updater:check', options || { manual: true }),
  downloadUpdate: () => ipcRenderer.invoke('hmq-updater:download'),
  installUpdate: () => ipcRenderer.invoke('hmq-updater:install'),
  onStatus: (callback) => {
    if (typeof callback !== 'function') {
      return () => {};
    }
    const listener = (_event, payload) => {
      callback(payload);
    };
    ipcRenderer.on('hmq-updater:status', listener);
    return () => {
      ipcRenderer.removeListener('hmq-updater:status', listener);
    };
  },
});
