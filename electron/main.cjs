const { app, BrowserWindow, Menu, net, protocol, session, ipcMain } = require('electron');
const path = require('node:path');
const { solveBoard } = require('./solver.cjs');
const searches = new Map();
const { pathToFileURL } = require('node:url');

app.setName('Eight Puzzle');
protocol.registerSchemesAsPrivileged([
  { scheme: 'puzzle', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function createWindow() {
  const window = new BrowserWindow({
    title: '8 Puzzle',
    width: 420,
    height: 650,
    minWidth: 360,
    minHeight: 590,
    backgroundColor: '#f5f6f3',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  const id = window.webContents.id;
  const cancelSearch = () => searches.get(id)?.abort();
  window.on('closed', cancelSearch);
  window.webContents.on('did-start-loading', cancelSearch);
  window.once('ready-to-show', () => window.show());
  window.loadURL('puzzle://app/index.html');
}

app.whenReady().then(() => {
  ipcMain.handle('puzzle:solve', async (event, board) => {
    if (event.senderFrame !== event.sender.mainFrame ||
        event.senderFrame?.url !== 'puzzle://app/index.html') {
      return { ok: false, error: 'This request is not allowed.' };
    }
    const id = event.sender.id;
    if (searches.has(id)) return { ok: false, error: 'A search is already running.' };
    const controller = new AbortController();
    searches.set(id, controller);
    try {
      return await solveBoard(board, { signal: controller.signal });
    } finally {
      searches.delete(id);
    }
  });

  // Serve packaged assets inside Electron; no HTTP server or browser is needed.
  const assets = path.resolve(__dirname, '../dist');
  protocol.handle('puzzle', async request => {
    try {
      const url = new URL(request.url);
      if (url.host !== 'app') return new Response('Not found', { status: 404 });
      const file = path.resolve(assets, '.' + decodeURIComponent(url.pathname));
      if (!file.startsWith(assets + path.sep)) return new Response('Forbidden', { status: 403 });
      return await net.fetch(pathToFileURL(file).toString());
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
  ]));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('before-quit', () => {
  for (const search of searches.values()) search.abort();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
