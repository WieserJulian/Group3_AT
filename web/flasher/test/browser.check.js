// Headless Chromium smoke test (needs Playwright installed). Run: node test/browser.check.js
// Checks: renders without console errors, feature detection, download fallback,
// invalid-file error path, File System Access route against a FAKE drive, WebUSB cancel path,
// and the key configurator against a FAKE VIA pad (WebHID mocked).
// It cannot test real flashing: no Pico is attached.
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const { start } = require('./serve.js');

const FW = fs.readFileSync(path.join(require('../files.js').FIRMWARE_DIR, 'ck_macro_via.uf2'));
const SHOTS = process.env.SHOT_DIR || os.tmpdir(); // screenshots for a quick visual check
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

// Fake RPI-RP2 directory handle, installed before the page loads.
const FAKE_DRIVE = () => {
  window.__written = [];
  window.showDirectoryPicker = async () => {
    const info = { kind: 'file', getFile: async () => new Blob(['UF2 Bootloader v3.0\nModel: Raspberry Pi RP2\nBoard-ID: RPI-RP2\n']) };
    return {
      kind: 'directory', name: 'RPI-RP2',
      async *entries() { yield ['INDEX.HTM', { kind: 'file' }]; yield ['INFO_UF2.TXT', info]; },
      queryPermission: async () => 'granted',
      getFileHandle: async (name) => ({
        createWritable: async () => ({
          write: async (chunk) => { window.__written.push(...chunk); },
          close: async () => { window.__closedName = name; },
        }),
      }),
    };
  };
};

// Fake VIA macro pad behind a mocked navigator.hid, answering like QMK's via.c. State in window.__pad.
const FAKE_PAD = () => {
  const fw = [[0x0309, 0x030e, 0x0318, 0x0128], [0x0104, 0x011b, 0x0106, 0x0119], [0x011c, 0, 0x011d, 0x0116]];
  const pad = window.__pad = { layers: [fw, ...[1, 2, 3].map(() => fw.map((r) => r.map(() => 1)))], macros: Array(200).fill(0), matrix: [0, 0, 0] };
  const listeners = new Set();
  const device = {
    opened: false, productName: 'CK Macro Pad',
    open: async () => { device.opened = true; }, close: async () => { device.opened = false; },
    addEventListener: (_, f) => listeners.add(f), removeEventListener: (_, f) => listeners.delete(f),
    sendReport: async (id, data) => {
      const r = new Uint8Array(data);
      if (r[0] === 0x01) { r[1] = 0; r[2] = 12; }
      else if (r[0] === 0x02) r.set(pad.matrix, 3);
      else if (r[0] === 0x04) { const c = pad.layers[r[1]][r[2]][r[3]]; r[4] = c >> 8; r[5] = c & 0xff; }
      else if (r[0] === 0x05) pad.layers[r[1]][r[2]][r[3]] = (r[4] << 8) | r[5];
      else if (r[0] === 0x11) r[1] = 4;
      else if (r[0] === 0x0c) r[1] = 16;
      else if (r[0] === 0x0d) { r[1] = 0; r[2] = pad.macros.length; }
      else if (r[0] === 0x0e) { const o = (r[1] << 8) | r[2]; r.set(pad.macros.slice(o, o + r[3]), 4); }
      else if (r[0] === 0x0f) { const o = (r[1] << 8) | r[2]; for (let i = 0; i < r[3]; i++) pad.macros[o + i] = r[4 + i]; }
      else r[0] = 0xff;
      setTimeout(() => listeners.forEach((f) => f({ data: new DataView(r.buffer) })), 1);
    },
  };
  // Not detected until a test calls pad.plug(): the other checks connect by hand.
  Object.assign(device, { vendorId: 0xfeed, productId: 0x4835, collections: [{ usagePage: 0xff60, usage: 0x61 }] });
  const on = { connect: [], disconnect: [] };
  let plugged = false;
  pad.plug = () => { plugged = true; on.connect.forEach((f) => f({ device })); };
  pad.unplug = () => { plugged = false; device.opened = false; on.disconnect.forEach((f) => f({ device })); };
  if (sessionStorage.plugged) plugged = true;
  const hid = { requestDevice: async () => [device], getDevices: async () => (plugged ? [device] : []), addEventListener: (t, f) => on[t].push(f) };
  Object.defineProperty(Navigator.prototype, 'hid', { get: () => hid, configurable: true });
};

async function main() {
  const server = await start(0);
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const results = [];
  const check = async (name, fn) => { await fn(); results.push('PASS ' + name); };

  try {
    const ctx = await browser.newContext({ acceptDownloads: true });
    const page = await ctx.newPage();
    const problems = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
    page.on('requestfailed', (r) => problems.push('requestfailed: ' + r.url()));

    await page.goto(base + '#firmware');
    await page.waitForSelector('#file-status.ok');

    await check('renders, bundled firmware validated', async () => {
      assert.match(await page.textContent('#file-status'), /Ready: "ck_macro_via.uf2" \(61 KB, 121 blocks/);
      assert.strictEqual(await page.isEnabled('#flash-btn'), true);
    });

    const env = await page.evaluate(() => ({
      secure: isSecureContext, fsa: typeof showDirectoryPicker === 'function', usb: !!navigator.usb,
      flasher: window.__flasher, ua: navigator.userAgent, detected: document.getElementById('detected').textContent,
    }));
    console.log('Environment:', JSON.stringify(env, null, 1));
    await check('feature detection matches the browser', async () => {
      const expected = [env.fsa && 'fsa', env.usb && 'webusb', 'download'].filter(Boolean);
      assert.deepStrictEqual(env.flasher.available, expected);
      assert.strictEqual(env.flasher.best, expected[0]);
      assert.strictEqual(await page.getAttribute('#flash-btn', 'data-route'), expected[0]);
      assert.strictEqual(await page.isHidden('#insecure'), true);
    });

    await check('download fallback delivers the identical .uf2', async () => {
      await page.click('#other-ways summary');
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button[data-route=download]')]);
      assert.strictEqual(dl.suggestedFilename(), 'ck_macro_via.uf2');
      const file = path.join(os.tmpdir(), 'flasher-dl-' + process.pid + '.uf2');
      await dl.saveAs(file);
      assert.strictEqual(sha(fs.readFileSync(file)), sha(FW));
      fs.unlinkSync(file);
      assert.match(await page.textContent('#flash-status'), /drag this file onto the RPI-RP2 drive/);
    });

    await check('invalid file shows an error and disables install buttons', async () => {
      await page.setInputFiles('#file-input', { name: 'notes.uf2', mimeType: 'application/octet-stream', buffer: Buffer.alloc(1000, 65) });
      await page.waitForSelector('#file-status.err');
      assert.match(await page.textContent('#file-status'), /not a multiple of 512/);
      assert.strictEqual(await page.isDisabled('#flash-btn'), true);
      await page.setInputFiles('#file-input', { name: 'junk.uf2', mimeType: 'application/octet-stream', buffer: Buffer.alloc(1024, 65) });
      await page.waitForFunction(() => /wrong magic/.test(document.getElementById('file-status').textContent));
      // RP2350 image is rejected with a clear message
      const b = Buffer.from(FW); for (let o = 0; o < b.length; o += 512) b.writeUInt32LE(0xe48bff59, o + 28);
      await page.setInputFiles('#file-input', { name: 'pico2.uf2', mimeType: 'application/octet-stream', buffer: b });
      await page.waitForFunction(() => /RP2350/.test(document.getElementById('file-status').textContent));
      assert.strictEqual(await page.isDisabled('#flash-btn'), true);
    });

    await check('user-picked valid file is accepted', async () => {
      await page.setInputFiles('#file-input', { name: 'mine.uf2', mimeType: 'application/octet-stream', buffer: FW });
      await page.waitForSelector('#file-status.ok');
      assert.strictEqual(await page.isEnabled('#flash-btn'), true);
    });

    await check('WebUSB: cancelling the device chooser is handled', async () => {
      if (!env.usb) return;
      await page.evaluate(() => { navigator.usb.requestDevice = async () => { throw new DOMException('No device selected.', 'NotFoundError'); }; });
      await page.click('button[data-route=webusb]');
      await page.waitForSelector('#flash-status.warn');
      assert.match(await page.textContent('#flash-status'), /No device chosen/);
    });
    assert.deepStrictEqual(problems, [], 'console errors/warnings on main page');
    await page.screenshot({ path: path.join(SHOTS, 'flasher-main.png'), fullPage: true });
    await ctx.close();

    // --- File System Access route against a fake drive ---
    const ctx2 = await browser.newContext();
    await ctx2.addInitScript(FAKE_DRIVE);
    const p2 = await ctx2.newPage();
    await p2.goto(base + '#firmware');
    await p2.waitForSelector('#file-status.ok');
    await check('FSA route writes the exact UF2 bytes to the (fake) RPI-RP2 drive', async () => {
      assert.strictEqual(await p2.getAttribute('#flash-btn', 'data-route'), 'fsa');
      await p2.click('#flash-btn');
      await p2.waitForSelector('#flash-status.ok');
      const written = Buffer.from(await p2.evaluate(() => window.__written));
      assert.strictEqual(sha(written), sha(FW));
      assert.strictEqual(await p2.evaluate(() => window.__closedName), 'FIRMWARE.UF2');
    });
    await ctx2.close();

    // --- Browser without FSA and WebUSB (e.g. Firefox/Safari) falls back to download ---
    const ctx3 = await browser.newContext({ acceptDownloads: true });
    await ctx3.addInitScript(() => { delete window.showDirectoryPicker; delete Window.prototype.showDirectoryPicker; delete Navigator.prototype.usb; });
    const p3 = await ctx3.newPage();
    const p3errors = [];
    p3.on('pageerror', (e) => p3errors.push(e.message));
    await p3.goto(base + '#firmware');
    await p3.waitForSelector('#file-status.ok');
    await check('without FSA/WebUSB the default route is download', async () => {
      assert.deepStrictEqual(await p3.evaluate(() => window.__flasher.available), ['download']);
      assert.strictEqual(await p3.textContent('#flash-btn'), 'Download the file');
      const [dl] = await Promise.all([p3.waitForEvent('download'), p3.click('#flash-btn')]);
      assert.strictEqual(dl.suggestedFilename(), 'ck_macro_via.uf2');
      assert.match(await p3.textContent('#other-routes'), /not available here/);
      assert.deepStrictEqual(p3errors, []);
    });
    await p3.screenshot({ path: path.join(SHOTS, 'flasher-fallback.png'), fullPage: true });
    await ctx3.close();
    // --- Configurator against a FAKE VIA macro pad (WebHID mocked; 4 layers, 16 macros, 200-byte buffer) ---
    const ctx4 = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 1000 } });
    await ctx4.addInitScript(FAKE_PAD);
    const p4 = await ctx4.newPage();
    const p4problems = [];
    p4.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') p4problems.push(m.type() + ': ' + m.text()); });
    p4.on('pageerror', (e) => p4problems.push('pageerror: ' + e.message));
    await p4.goto(base);
    const pad = () => p4.evaluate(() => window.__pad);
    const statusIs = (re) => p4.waitForFunction((src) => new RegExp(src).test(document.getElementById('via-status').textContent), re.source);
    const applied = async () => { await p4.click('#via-apply'); await statusIs(/Applied/); };
    await check('configurator: connect reads 4 layers and shows the Word defaults', async () => {
      assert.strictEqual(await p4.isVisible('#via-welcome'), true);
      await p4.screenshot({ path: path.join(SHOTS, 'configurator-welcome.png'), fullPage: true });
      await p4.click('#via-connect');
      await p4.waitForSelector('#via-workspace:not([hidden])');
      assert.strictEqual(await p4.locator('#via-pad .key').count(), 11);
      assert.strictEqual(await p4.locator('#via-layers [role=tab]').count(), 4);
      assert.match(await p4.textContent('#via-pad .key >> nth=0'), /^FettStrg\+Umschalt\+F$/);
      assert.strictEqual(await p4.textContent('#via-apply'), 'Pad is up to date');
    });
    await check('configurator: a palette click changes only the draft, Undo restores it', async () => {
      await p4.click('#via-pad .key >> nth=0');
      await p4.click('#via-tiles .tile:has-text("Kursiv")');
      await statusIs(/Apply to pad/);
      assert.strictEqual((await pad()).layers[0][0][0], 0x0309); // nothing sent
      assert.strictEqual(await p4.locator('#via-pad .key.changed').count(), 1);
      assert.strictEqual(await p4.textContent('#via-apply'), 'Apply to pad (1 change)');
      await p4.click('#via-status button:has-text("Undo")');
      await statusIs(/Undone/);
      assert.strictEqual(await p4.locator('#via-pad .key.changed').count(), 0);
    });
    await check('configurator: Apply to pad writes the draft', async () => {
      await p4.click('#via-tiles .tile:has-text("Kursiv")');
      await applied();
      assert.strictEqual((await pad()).layers[0][0][0], 0x030e);
      assert.strictEqual(await p4.locator('#via-pad .key.changed').count(), 0);
      assert.strictEqual(await p4.isDisabled('#via-apply'), true);
    });
    await check('configurator: layer key on layer 1, layer 2 shows transparent keys', async () => {
      await p4.click('#via-pad .key >> nth=3');
      await p4.click('#via-cats [data-cat=layers]');
      await p4.click('#via-tiles .tile:has-text("Ebene 2 halten")');
      await p4.click('#via-layers [role=tab] >> nth=1');
      assert.strictEqual(await p4.locator('#via-pad .key.trns').count(), 11);
      await p4.click('#via-cats [data-cat=media]');
      await p4.click('#via-tiles .tile:has-text("Lauter")');
      assert.strictEqual(await p4.textContent('#via-apply'), 'Apply to pad (2 changes)');
      await applied();
      assert.strictEqual((await pad()).layers[0][0][3], 0x5221);
      assert.strictEqual((await pad()).layers[1][0][3], 0xa9);
      await p4.screenshot({ path: path.join(SHOTS, 'configurator-layer2.png'), fullPage: true });
    });
    await check('configurator: macro editor changes the draft, Apply writes QMK macro bytes', async () => {
      await p4.click('#via-cats [data-cat=macros]');
      await p4.click('#via-macro-edit');
      await p4.check('#mac-ctrl');
      await p4.selectOption('#mac-key', 'A');
      await p4.click('#mac-add-key');
      await p4.click('#mac-add-wait');
      await p4.screenshot({ path: path.join(SHOTS, 'configurator-macro.png') });
      await p4.click('#mac-save');
      await statusIs(/Macros changed/);
      assert.strictEqual((await pad()).macros[0], 0);
      await applied();
      assert.deepStrictEqual((await pad()).macros.slice(0, 16), [1, 2, 0xe0, 1, 1, 4, 1, 3, 0xe0, 1, 4, 0x31, 0x30, 0x30, 0x7c, 0]);
      assert.match(await p4.textContent('#via-tiles .tile >> nth=0'), /Strg\+A, warten 100 ms/);
    });
    await check('configurator: save a config, reload offline, open it again', async () => {
      await p4.click('#via-layers [role=tab] >> nth=0');
      await p4.fill('#via-name', 'Word');
      await p4.click('#via-save');
      await statusIs(/Saved as "Word"/);
      await p4.click('#via-pad .key >> nth=0');
      await p4.click('#via-cats [data-cat=shortcuts]');
      await p4.click('#via-tiles .tile:has-text("Drucken")');
      await p4.reload();
      await p4.click('#via-offline');
      await p4.waitForSelector('#via-workspace:not([hidden])');
      assert.match(await p4.textContent('#via-pad .key >> nth=0'), /^Drucken/); // the draft survived
      assert.strictEqual(await p4.textContent('#via-apply'), 'Connect and apply to pad');
      await p4.selectOption('#via-config', 'Word');
      await statusIs(/Opened "Word"/);
      assert.match(await p4.textContent('#via-pad .key >> nth=0'), /^Kursiv/);
      assert.strictEqual((await pad()).layers[0][0][0], 0x0309); // fresh fake pad after reload: nothing sent
      await applied(); // connects, then writes
      assert.strictEqual((await pad()).layers[0][0][0], 0x030e);
      assert.strictEqual((await pad()).layers[1][0][3], 0xa9);
    });
    await check('configurator: the built-in default restores the firmware layout and cannot be deleted or overwritten', async () => {
      await p4.selectOption('#via-config', { label: 'Word (default)' });
      await statusIs(/Opened "Word \(default\)"/);
      assert.ok(await p4.isDisabled('#via-delete'));
      await p4.click('#via-save');
      await statusIs(/name/);
      await applied();
      const layers = (await pad()).layers;
      assert.deepStrictEqual(layers[0], [[0x0309, 0x030e, 0x0318, 0x0128], [0x0104, 0x011b, 0x0106, 0x0119], [0x011c, 0, 0x011d, 0x0116]]);
      assert.ok(layers.slice(1).flat(2).every((c) => c <= 1));
      await p4.selectOption('#via-config', 'Word'); // back to the state the next check expects
      await applied();
    });
    await check('configurator: export then import a changed layout', async () => {
      const [dl] = await Promise.all([p4.waitForEvent('download'), p4.click('#via-export')]);
      assert.strictEqual(dl.suggestedFilename(), 'ck-macropad-layout.json');
      const json = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
      assert.strictEqual(json.format, 'ck-macropad/1');
      assert.strictEqual(json.layers[0][3], 0x5221);
      json.layers[0][0] = 0x0116; // Speichern
      await p4.setInputFiles('#via-import', { name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });
      await statusIs(/Loaded "mine.json"/);
      assert.strictEqual(await p4.textContent('#via-apply'), 'Apply to pad (1 change)');
      await applied();
      assert.strictEqual((await pad()).layers[0][0][0], 0x0116);
      await p4.setInputFiles('#via-import', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"x"}') });
      await p4.waitForSelector('#via-status.err');
    });
    await check('configurator: arrow keys move between pad keys', async () => {
      await p4.click('#via-layers [role=tab] >> nth=0');
      await p4.focus('#via-pad .key >> nth=0');
      await p4.keyboard.press('ArrowDown');
      await p4.keyboard.press('ArrowDown');
      assert.strictEqual(await p4.evaluate(() => document.activeElement.dataset.i), '8'); // the 2u key
      await p4.keyboard.press('ArrowRight');
      assert.strictEqual(await p4.evaluate(() => document.activeElement.dataset.i), '9');
    });
    const log = () => p4.locator('#test-log tr').allInnerTexts();
    const logged = (re) => p4.waitForFunction((src) => new RegExp(src).test(document.getElementById('test-log').textContent), re.source);
    await check('test keys: computer keys are logged and not carried out', async () => {
      await p4.keyboard.press('a'); // on the Configure tab: not logged
      await p4.click('#tab-test'); await p4.waitForSelector('#test:not([hidden])');
      assert.strictEqual((await log()).length, 0);
      await p4.evaluate(() => window.addEventListener('keydown', (e) => { window.__prevented = e.defaultPrevented; }));
      await p4.keyboard.press('Control+p');
      const rows = await log(); // newest first: Control up, p up, p down, Control down
      assert.strictEqual(rows.length, 4);
      assert.match(rows[2], /Computer\s+pressed\s+Strg\+p \(KeyP\)/);
      assert.match(rows[1], /released.*held \d+ ms/s);
      assert.strictEqual(await p4.evaluate(() => window.__prevented), true);
      await p4.keyboard.press('Tab');
      assert.strictEqual(await p4.evaluate(() => window.__prevented), false); // Tab still moves the focus
    });
    await check('test keys: pad switches are logged, lit and counted', async () => {
      await p4.waitForSelector('#test-pad-wrap:not([hidden])'); // shares the configurator's connection
      await p4.evaluate(() => { window.__pad.matrix = [0, 0b1000, 0]; });
      await logged(/Padpressedrow 2, column 4: Einfügen/);
      assert.strictEqual(await p4.locator('#test-pad .key.down').count(), 1);
      await p4.screenshot({ path: path.join(SHOTS, 'tester.png'), fullPage: true });
      await p4.evaluate(() => { window.__pad.matrix = [0, 0, 0b0010]; });
      await logged(/Padreleasedrow 2, column 4: Einfügen, held \d+ ms/);
      await logged(/row 3, column 2: no key here/);
      assert.strictEqual(await p4.locator('#test-pad .key.down').count(), 0);
      assert.match(await p4.textContent('#test-count'), /^1 of 11/);
      await p4.evaluate(() => { window.__pad.matrix = [0, 0, 0]; });
    });
    await check('test keys: save, pause, clear', async () => {
      const [dl] = await Promise.all([p4.waitForEvent('download'), p4.click('#test-save')]);
      assert.match(fs.readFileSync(await dl.path(), 'utf8'), /Computer\tpressed\tStrg\+p/);
      await p4.click('#test-pause');
      await p4.click('#test-clear');
      await p4.keyboard.press('b');
      assert.strictEqual((await log()).length, 0);
      await p4.click('#test-pause');
      await p4.focus('#test');
      await p4.keyboard.press('b');
      assert.strictEqual((await log()).length, 2);
    });
    await check('test keys: clearing with Enter leaves the log empty', async () => {
      await p4.focus('#test-clear');
      await p4.keyboard.press('Enter');
      assert.strictEqual((await log()).length, 0);
      assert.strictEqual(await p4.isVisible('#test-empty'), true);
    });
    await check('test keys: unplugging is reported, reconnecting logs again', async () => {
      await p4.evaluate(() => window.__configurator.disconnect());
      await p4.waitForSelector('#test-status.err');
      assert.strictEqual(await p4.isHidden('#test-pad-wrap'), true);
      await p4.click('#test-connect');
      await p4.waitForSelector('#test-status.ok');
      await p4.evaluate(() => { window.__pad.matrix = [1, 0, 0]; });
      await logged(/Padpressedrow 1, column 1/);
      // reconnect while a request of the old connection is still running: the new one must survive
      await p4.evaluate(async () => {
        const c = window.__configurator; const old = c.via; let asked;
        const started = new Promise((r) => { asked = r; });
        let fail; old.matrix = () => { asked(); return new Promise((_, rej) => { fail = rej; }); };
        await started; c.disconnect(); await c.connect(); fail(new Error('old request'));
        window.__pad.matrix = [0, 0, 1];
      });
      await logged(/Padpressedrow 3, column 1/);
      assert.strictEqual(await p4.isVisible('#test-pad-wrap'), true);
      const i = p4problems.findIndex((t) => /\[tester\].*old request/.test(t));
      assert.ok(i >= 0); p4problems.splice(i, 1); // expected warning
    });
    await check('test keys: the pad is found when plugged in and when the page opens', async () => {
      const works = async () => {
        await p4.waitForSelector('#test-status.ok');
        await p4.evaluate(() => { window.__pad.matrix = [2, 0, 0]; });
        await p4.waitForSelector('#test-pad .key.down');
        await p4.evaluate(() => { window.__pad.matrix = [0, 0, 0]; });
        await p4.waitForSelector('#test-pad .key.tested:not(.down)');
      };
      await p4.evaluate(() => window.__pad.unplug());
      await p4.waitForSelector('#test-status.err');
      await p4.evaluate(() => window.__pad.plug());
      await works();
      await p4.evaluate(() => { sessionStorage.plugged = 1; });
      await p4.reload();
      await works();
    });
    await p4.setViewportSize({ width: 375, height: 800 });
    await p4.screenshot({ path: path.join(SHOTS, 'tester-375.png'), fullPage: true });
    assert.strictEqual(await p4.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'test tab scrolls sideways at 375px');
    await p4.click('#tab-configure');
    await p4.setViewportSize({ width: 375, height: 800 });
    await p4.screenshot({ path: path.join(SHOTS, 'configurator-375.png'), fullPage: true });
    await check('configurator: no horizontal scroll at 375px, no console errors', async () => {
      assert.strictEqual(await p4.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepStrictEqual(p4problems, []);
    });
    await ctx4.close();
  } finally {
    await browser.close();
    server.close();
  }
  console.log(results.join('\n'));
  console.log(`${results.length} browser checks passed`);
}

main().catch((e) => { console.error('FAIL', e); process.exit(1); });
