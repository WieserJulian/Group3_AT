// Run: node --test test/   (from web/flasher)
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { resolveFile, PAGE_DIR, FIRMWARE_DIR } = require('../files.js');

test('page files come from web/flasher, "/" is index.html', () => {
  assert.strictEqual(resolveFile('/'), path.join(PAGE_DIR, 'index.html'));
  assert.strictEqual(resolveFile('/via.js'), path.join(PAGE_DIR, 'via.js'));
});

test('firmware comes from bootable/ (one home for every .uf2)', () => {
  assert.strictEqual(FIRMWARE_DIR, path.resolve(__dirname, '..', '..', '..', 'bootable'));
  assert.strictEqual(resolveFile('/firmware/h3a_macro_via.uf2'), path.join(FIRMWARE_DIR, 'h3a_macro_via.uf2'));
  assert.strictEqual(resolveFile('/firmware/firmware.json'), path.join(FIRMWARE_DIR, 'firmware.json'));
});

test('paths that leave the served folders are refused', () => {
  assert.strictEqual(resolveFile('/../README.md'), null);
  assert.strictEqual(resolveFile('/firmware/../../README.md'), null);
  assert.strictEqual(resolveFile('/firmware/..%2f..%2fREADME.md'), null);
  assert.strictEqual(resolveFile('/../flasher2/x.js'), null);
});

test('the bundled firmware list names files that exist', () => {
  const list = require(resolveFile('/firmware/firmware.json'));
  for (const { file } of list) assert.ok(require('fs').existsSync(resolveFile('/firmware/' + file)), file);
});
