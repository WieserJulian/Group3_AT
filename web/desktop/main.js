// Desktop app: shows web/flasher in its own window. Files come over app://h3a/ through the same resolver
// as the dev server (web/flasher/files.js), so /firmware/ is bootable/. app:// is a secure origin, so WebHID
// (configurator), WebUSB and the drive picker (firmware install) work as in Chrome.
const { app, BrowserWindow, net, protocol, session, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const ORIGIN = 'app://h3a';
// Keep the pre-rename data folder and origin: saved configs from v0.1.0 live there.
app.setPath('userData', path.join(app.getPath('appData'), 'H3A Keyboard Setup'));
// Packaged: extraResources copies flasher/ and bootable/ next to the app (see package.json "build").
const base = app.isPackaged ? process.resourcesPath : path.resolve(__dirname, '..', '..');
const dirs = app.isPackaged
  ? { page: path.join(base, 'flasher'), firmware: path.join(base, 'bootable') }
  : { page: path.join(base, 'web', 'flasher'), firmware: path.join(base, 'bootable') };
const { resolveFile } = require(path.join(dirs.page, 'files.js'));

// Only the CK pad (VIA) and the RP2040 boot ROM, whatever the page asks for.
const DEVICES = [{ vendorId: 0xfeed, productId: 0x4835 }, { vendorId: 0x2e8a, productId: 0x0003 }];
const ours = (d) => DEVICES.some((x) => x.vendorId === d.vendorId && x.productId === d.productId);
// Not URL.origin: Node returns 'null' for custom schemes, which blocked every device.
const fromUs = (url) => { try { const u = new URL(url); return u.protocol + '//' + u.host === ORIGIN; } catch { return false; } };

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

function serve() {
  protocol.handle('app', async (req) => {
    const file = resolveFile(new URL(req.url).pathname, dirs);
    if (!file) return new Response('not found', { status: 404 });
    try { return await net.fetch(pathToFileURL(file).toString()); } catch { return new Response('not found', { status: 404 }); }
  });
}

// No chooser UI in Electron: take the first matching device; none -> the page shows its "no device" message.
function devices(ses) {
  const pick = (list, callback, id) => { const d = list.find(ours); callback(d ? d[id] : ''); };
  ses.on('select-hid-device', (e, details, callback) => { e.preventDefault(); pick(details.deviceList, callback, 'deviceId'); });
  ses.on('select-usb-device', (e, details, callback) => { e.preventDefault(); pick(details.deviceList, callback, 'deviceId'); });
  ses.setDevicePermissionHandler((d) => fromUs(d.origin) && (d.deviceType === 'hid' || d.deviceType === 'usb') && ours(d.device));
  ses.setPermissionCheckHandler((_, permission, origin) => fromUs(origin) && ['hid', 'usb', 'fileSystem'].includes(permission));
  ses.setPermissionRequestHandler((wc, permission, callback) => callback(fromUs(wc.getURL()) && permission === 'fileSystem'));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 900, minWidth: 380, title: 'CustomKeyboards Setup', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  // Links to other sites open in the normal browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!fromUs(url)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.loadURL(ORIGIN + '/');
}

app.whenReady().then(() => {
  serve();
  devices(session.defaultSession);
  createWindow();
});
app.on('window-all-closed', () => app.quit());
