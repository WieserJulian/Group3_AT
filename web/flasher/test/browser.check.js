// Headless Chromium smoke test (needs Playwright installed). Run: node test/browser.check.js
// Checks: renders without console errors, feature detection, download fallback,
// invalid-file error path, File System Access route against a FAKE drive, WebUSB cancel path.
// It cannot test real flashing: no Pico is attached.
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const { start } = require('./serve.js');

const FW = fs.readFileSync(path.join(__dirname, '..', 'firmware', 'h3a_default.uf2'));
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

    await page.goto(base);
    await page.waitForSelector('#file-status.ok');

    await check('renders, bundled firmware validated', async () => {
      assert.match(await page.textContent('#file-status'), /Ready: "h3a_default.uf2" \(54 KB, 107 blocks/);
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
      assert.strictEqual(dl.suggestedFilename(), 'h3a_default.uf2');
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
    await p2.goto(base);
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
    await p3.goto(base);
    await p3.waitForSelector('#file-status.ok');
    await check('without FSA/WebUSB the default route is download', async () => {
      assert.deepStrictEqual(await p3.evaluate(() => window.__flasher.available), ['download']);
      assert.strictEqual(await p3.textContent('#flash-btn'), 'Download the file');
      const [dl] = await Promise.all([p3.waitForEvent('download'), p3.click('#flash-btn')]);
      assert.strictEqual(dl.suggestedFilename(), 'h3a_default.uf2');
      assert.match(await p3.textContent('#other-routes'), /not available here/);
      assert.deepStrictEqual(p3errors, []);
    });
    await p3.screenshot({ path: path.join(SHOTS, 'flasher-fallback.png'), fullPage: true });
    await ctx3.close();
  } finally {
    await browser.close();
    server.close();
  }
  console.log(results.join('\n'));
  console.log(`${results.length} browser checks passed`);
}

main().catch((e) => { console.error('FAIL', e); process.exit(1); });
