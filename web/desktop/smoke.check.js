// Starts the desktop app through Playwright's Electron driver and checks what a user would see.
// Run: npm run check   (needs the playwright package; no device is attached)
// Packaged build: H3A_EXE="dist/win-unpacked/CustomKeyboards Setup.exe" npm run check
const assert = require('node:assert');
const path = require('path');
const { _electron: electron } = require('playwright');

(async () => {
  const app = await electron.launch(process.env.H3A_EXE ? { executablePath: process.env.H3A_EXE } : { executablePath: require('electron'), args: [__dirname], cwd: __dirname });
  try {
    const win = await app.firstWindow();
    const errors = [];
    win.on('pageerror', (e) => errors.push(e.message));
    await win.waitForLoadState('load');
    assert.strictEqual(new URL(win.url()).protocol, 'app:');
    const env = await win.evaluate(() => ({ secure: isSecureContext, hid: !!navigator.hid, usb: !!navigator.usb, configs: typeof CONFIGS }));
    assert.deepStrictEqual(env, { secure: true, hid: true, usb: true, configs: 'object' });

    // The page must be allowed to ask for devices: the app's chooser handler runs (with or without a device attached).
    await app.evaluate(({ session }) => {
      global.asked = [];
      for (const t of ['hid', 'usb']) session.defaultSession.on('select-' + t + '-device', () => global.asked.push(t));
    });
    await win.evaluate(() => navigator.hid.requestDevice({ filters: [VIA.FILTER] }));
    await win.evaluate(() => navigator.usb.requestDevice({ filters: [{ vendorId: 0x2e8a, productId: 3 }] }).catch(() => {}));
    assert.deepStrictEqual(await app.evaluate(() => global.asked), ['hid', 'usb']);

    await win.evaluate(() => { location.hash = '#firmware'; });
    await win.waitForSelector('#file-status.ok'); // firmware.json + .uf2 from bootable/ via app://
    assert.strictEqual(await win.evaluate(() => fetch('/firmware/..%2f..%2fREADME.md').then((r) => r.status)), 404);

    await win.evaluate(() => { location.hash = '#configure'; });
    await win.click('#via-offline');
    assert.match(await win.textContent('#via-config'), /Word \(default\)/);
    await win.fill('#via-name', 'Smoke');
    await win.click('#via-save');
    await win.waitForFunction(() => CONFIGS.list(localStorage).includes('Smoke'));
    await win.evaluate(() => CONFIGS.remove(localStorage, 'Smoke'));

    await win.evaluate(() => { location.hash = '#test'; });
    await win.waitForSelector('#test:not([hidden])');
    await win.keyboard.press('Control+p');
    assert.match(await win.textContent('#test-log'), /Strg\+p/);
    assert.deepStrictEqual(errors, []);
    console.log('desktop smoke check passed (' + path.basename(win.url()) + ')');
  } finally {
    await app.close();
  }
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
