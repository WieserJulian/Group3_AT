// Tests the WebUSB PICOBOOT driver against a MOCK device that follows the bootrom rules
// read from pico-bootrom-rp2040 (usb_boot_device.c, async_task.c). This checks our byte
// layout and command sequence; it does NOT prove that a real Pico accepts it.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const UF2 = require('../uf2.js');
const { Picoboot, buildCommand, PICOBOOT_MAGIC, CMD } = require('../picoboot.js');

const FLASH_BASE = 0x10000000;
const ok = (data) => ({ status: 'ok', data, bytesWritten: data ? undefined : 0 });

class MockPico {
  constructor() {
    this.flash = new Uint8Array(2 * 1024 * 1024).fill(0x00); // garbage-ish: not erased
    this.opened = false; this.configuration = null; this.claimed = null;
    this.pending = null; this.exclusive = 0; this.xip = true; this.rebooted = null;
    this.statusCode = 0; this.cmds = [];
  }
  async open() { this.opened = true; }
  async close() { this.opened = false; }
  async selectConfiguration(n) {
    assert.strictEqual(n, 1);
    const ep = (endpointNumber, direction) => ({ endpointNumber, direction, type: 'bulk', packetSize: 64 });
    this.configuration = { interfaces: [
      { interfaceNumber: 0, alternates: [{ interfaceClass: 0x08, endpoints: [ep(1, 'out'), ep(2, 'in')] }] },
      { interfaceNumber: 1, alternates: [{ interfaceClass: 0xff, endpoints: [ep(3, 'out'), ep(4, 'in')] }] },
    ] };
  }
  async claimInterface(n) { assert.strictEqual(n, 1, 'must claim PICOBOOT interface 1, not mass storage'); this.claimed = n; }
  async clearHalt() {}
  async controlTransferOut(setup) {
    assert.deepStrictEqual(setup, { requestType: 'vendor', recipient: 'interface', request: 0x41, value: 0, index: 1 });
    this.pending = null; this.exclusive = 0; // bootrom: reset also clears exclusive access
    return { status: 'ok' };
  }
  async controlTransferIn(setup, len) {
    assert.strictEqual(setup.request, 0x42); assert.strictEqual(len, 16);
    const b = new DataView(new ArrayBuffer(16)); b.setUint32(4, this.statusCode, true);
    return ok(b);
  }
  stall(code) { this.statusCode = code; this.pending = null; return { status: 'stall' }; }
  async transferOut(ep, data) {
    assert.strictEqual(ep, 3);
    const p = this.pending;
    if (p && p.phase === 'dataOut') {
      assert.strictEqual(data.length, p.size);
      if (p.addr % 256) return this.stall(5);
      const off = p.addr - FLASH_BASE;
      for (let i = 0; i < data.length; i++) this.flash[off + i] &= data[i]; // NOR: can only clear bits
      p.phase = 'ackIn'; return { status: 'ok', bytesWritten: data.length };
    }
    if (p && p.phase === 'ackOut') { assert.strictEqual(data.length, 0); this.pending = null; return { status: 'ok', bytesWritten: 0 }; }
    // new command packet
    assert.strictEqual(data.length, 32);
    const v = new DataView(data.buffer, data.byteOffset, 32);
    if (v.getUint32(0, true) !== PICOBOOT_MAGIC) return this.stall(1);
    const id = v.getUint8(8), size = v.getUint8(9), tlen = v.getUint32(12, true);
    const a0 = v.getUint32(16, true), a1 = v.getUint32(20, true), a2 = v.getUint32(24, true);
    this.cmds.push(id);
    const expectSize = { 1: 1, 2: 12, 3: 8, 0x84: 8, 5: 8, 6: 0 }[id];
    if (expectSize === undefined) return this.stall(1);
    if (size !== expectSize) return this.stall(2);
    switch (id) {
      case CMD.EXCLUSIVE_ACCESS: this.exclusive = v.getUint8(16); this.pending = { phase: 'ackIn' }; break;
      case CMD.EXIT_XIP: this.xip = false; this.pending = { phase: 'ackIn' }; break;
      case CMD.FLASH_ERASE:
        if (!this.exclusive || this.xip) return this.stall(9);
        if (a0 % 4096 || a1 % 4096) return this.stall(5);
        this.flash.fill(0xff, a0 - FLASH_BASE, a0 - FLASH_BASE + a1); this.pending = { phase: 'ackIn' }; break;
      case CMD.WRITE:
        if (tlen !== a1) return this.stall(3);
        this.pending = { phase: 'dataOut', addr: a0, size: a1 }; break;
      case CMD.READ:
        if (tlen !== a1) return this.stall(3);
        this.pending = { phase: 'dataIn', addr: a0, size: a1 }; break;
      case CMD.REBOOT: this.rebooted = { pc: a0, sp: a1, delay: a2 }; this.pending = { phase: 'ackIn' }; break;
    }
    return { status: 'ok', bytesWritten: 32 };
  }
  async transferIn(ep, len) {
    assert.strictEqual(ep, 4);
    const p = this.pending;
    if (p && p.phase === 'dataIn') {
      assert.strictEqual(len, p.size);
      const off = p.addr - FLASH_BASE;
      p.phase = 'ackOut';
      return ok(new DataView(this.flash.slice(off, off + p.size).buffer));
    }
    if (p && p.phase === 'ackIn') { this.pending = null; return ok(new DataView(new ArrayBuffer(0))); }
    return { status: 'stall' };
  }
}

test('command packet layout matches struct picoboot_cmd (picoboot.h)', () => {
  const pkt = buildCommand(7, CMD.WRITE, new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), 4096);
  const v = new DataView(pkt.buffer);
  assert.strictEqual(pkt.length, 32);
  assert.strictEqual(v.getUint32(0, true), 0x431fd10b); // dMagic
  assert.strictEqual(v.getUint32(4, true), 7); // dToken
  assert.strictEqual(pkt[8], 0x05); // bCmdId
  assert.strictEqual(pkt[9], 8); // bCmdSize
  assert.strictEqual(v.getUint16(10, true), 0); // _unused
  assert.strictEqual(v.getUint32(12, true), 4096); // dTransferLength
  assert.deepStrictEqual([...pkt.subarray(16, 24)], [1, 2, 3, 4, 5, 6, 7, 8]); // args
});

test('flashes the H3A firmware into the mock bootrom, verifies and reboots', async () => {
  const fw = new Uint8Array(fs.readFileSync(path.join(require('../files.js').FIRMWARE_DIR, 'h3a_default.uf2')));
  const parsed = UF2.parse(fw);
  const sectors = UF2.toSectors(parsed.pages);
  const dev = new MockPico();
  const pb = new Picoboot(dev);
  await pb.open();
  const seen = [];
  await pb.flash(sectors, (f, label) => seen.push([f, label]));
  for (const [addr, data] of parsed.pages) {
    const off = addr - FLASH_BASE;
    assert.deepStrictEqual(dev.flash.subarray(off, off + 256), data, `page 0x${addr.toString(16)}`);
  }
  assert.deepStrictEqual(dev.rebooted, { pc: 0, sp: 0x20042000, delay: 500 });
  assert.strictEqual(dev.cmds[0], CMD.EXCLUSIVE_ACCESS);
  assert.strictEqual(dev.cmds[1], CMD.EXIT_XIP);
  assert.strictEqual(seen.at(-1)[0], 1);
  assert.strictEqual(dev.opened, false);
});

test('reports the device status when the bootrom stalls', async () => {
  const dev = new MockPico();
  const pb = new Picoboot(dev);
  await pb.open();
  await pb.exclusiveAccess(); await pb.exitXip();
  await assert.rejects(pb.flashErase(0x10000100, 4096), /flash erase failed \(device status: BAD_ALIGNMENT\)/);
});
