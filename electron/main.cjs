const { app, BrowserWindow, Menu, net, protocol, session, ipcMain } = require('electron');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const runFile = promisify(execFile);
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
  window.once('ready-to-show', () => window.show());
  window.loadURL('puzzle://app/index.html');
}

app.whenReady().then(() => {
  ipcMain.handle('puzzle:solve', async (_event, board) => {
    const { stdout } = await runFile(
      process.env.PYTHON_PATH || 'python3',
      [path.join(app.getAppPath(), 'solver_adapter.py'), JSON.stringify(board)],
      { env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } },
    );
    return JSON.parse(stdout);
  });

  // Serve packaged assets inside Electron; no HTTP server or browser is needed.
  const assets = path.resolve(__dirname, '../dist');
  protocol.handle('puzzle', request => {
    const url = new URL(request.url);
    if (url.host !== 'app') return new Response('Not found', { status: 404 });
    const file = path.resolve(assets, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(assets + path.sep)) return new Response('Forbidden', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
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
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
