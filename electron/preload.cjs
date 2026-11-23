const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('puzzle', {
  solve: board => ipcRenderer.invoke('puzzle:solve', board),
});
