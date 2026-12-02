// Run: node --test test/   (from web/flasher)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const UF2 = require('../uf2.js');

const FW = fs.readFileSync(path.join(require('../files.js').FIRMWARE_DIR, 'h3a_default.uf2'));
const bytes = () => new Uint8Array(FW); // fresh copy each time

test('bundled H3A firmware is a valid RP2040 UF2', () => {
  const p = UF2.parse(bytes());
  assert.deepStrictEqual(p.errors, []);
  assert.ok(p.ok);
  assert.strictEqual(p.info.totalBlocks, FW.length / 512);
  assert.strictEqual(p.info.rp2040Blocks, p.info.numBlocks);
  assert.strictEqual(p.info.target, 'flash');
  assert.strictEqual(p.info.minAddr, 0x10000000); // boot2 at start of flash
  assert.strictEqual(p.pages.size, p.info.numBlocks);
  assert.deepStrictEqual(Object.keys(p.info.families), ['0xe48bff56']);
});

test('every block has the three magic numbers and the RP2040 family id', () => {
  const v = new DataView(FW.buffer, FW.byteOffset, FW.byteLength);
  for (let o = 0; o < FW.length; o += 512) {
    assert.strictEqual(v.getUint32(o, true), 0x0a324655);
    assert.strictEqual(v.getUint32(o + 4, true), 0x9e5d5157);
    assert.strictEqual(v.getUint32(o + 508, true), 0x0ab16f30);
    assert.strictEqual(v.getUint32(o + 28, true), 0xe48bff56);
  }
});

test('page data matches the file payloads', () => {
  const p = UF2.parse(bytes());
  const v = new DataView(FW.buffer, FW.byteOffset, FW.byteLength);
  for (let o = 0; o < FW.length; o += 512) {
    const addr = v.getUint32(o + 12, true);
    assert.deepStrictEqual(Buffer.from(p.pages.get(addr)), FW.subarray(o + 32, o + 32 + 256));
  }
});

test('toSectors builds 4 KB aligned sectors padded with 0xFF', () => {
  const p = UF2.parse(bytes());
  const sectors = UF2.toSectors(p.pages);
  assert.ok(sectors.length > 0);
  for (const s of sectors) {
    assert.strictEqual(s.addr % 4096, 0);
    assert.strictEqual(s.data.length, 4096);
  }
  for (const [addr, data] of p.pages) {
    const s = sectors.find((x) => x.addr === addr - (addr % 4096));
    assert.deepStrictEqual(s.data.subarray(addr % 4096, addr % 4096 + 256), data);
  }
});

test('rejects empty file', () => {
  const p = UF2.parse(new Uint8Array(0));
  assert.ok(!p.ok); assert.match(p.errors[0], /empty/);
});

test('rejects size not a multiple of 512', () => {
  const p = UF2.parse(bytes().slice(0, 1000));
  assert.ok(!p.ok); assert.match(p.errors[0], /multiple of 512/);
});

test('rejects bad magic (e.g. a renamed .bin / text file)', () => {
  const junk = new Uint8Array(1024).fill(0x41);
  assert.match(UF2.parse(junk).errors[0], /magic/);
  const b = bytes(); b[512 * 3 + 508] ^= 0xff; // corrupt end magic of block 3
  assert.match(UF2.parse(b).errors[0], /block 3 has wrong magic/);
});

test('rejects a file for another chip family (RP2350)', () => {
  const b = bytes(); const v = new DataView(b.buffer);
  for (let o = 0; o < b.length; o += 512) v.setUint32(o + 28, 0xe48bff59, true);
  const p = UF2.parse(b);
  assert.ok(!p.ok); assert.match(p.errors[0], /not for the RP2040.*RP2350/);
});

test('rejects an incomplete file (missing blocks)', () => {
  const p = UF2.parse(bytes().slice(0, 512 * 10));
  assert.ok(!p.ok); assert.match(p.errors.join(' '), /incomplete: 10 of/);
});

test('rejects bad payload size and misaligned address', () => {
  let b = bytes(); let v = new DataView(b.buffer);
  v.setUint32(16, 128, true);
  assert.match(UF2.parse(b).errors.join(' '), /payload of 128/);
  b = bytes(); v = new DataView(b.buffer);
  v.setUint32(12, 0x10000010, true);
  assert.match(UF2.parse(b).errors.join(' '), /not 256-byte aligned/);
});

test('ignores (with a warning) extra blocks of another family', () => {
  const extra = new Uint8Array(512); const v = new DataView(extra.buffer);
  v.setUint32(0, UF2.MAGIC_START0, true); v.setUint32(4, UF2.MAGIC_START1, true); v.setUint32(508, UF2.MAGIC_END, true);
  v.setUint32(8, UF2.FLAG_FAMILY_ID_PRESENT, true); v.setUint32(12, 0x10ffff00, true);
  v.setUint32(16, 256, true); v.setUint32(24, 1, true); v.setUint32(28, 0xe48bff57, true);
  const b = new Uint8Array(FW.length + 512); b.set(FW); b.set(extra, FW.length);
  const p = UF2.parse(b);
  assert.ok(p.ok); assert.strictEqual(p.info.ignoredBlocks, 1); assert.match(p.warnings[0], /ignored/);
});
