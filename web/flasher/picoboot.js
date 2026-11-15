// Minimal WebUSB driver for the RP2040 bootrom's PICOBOOT interface.
// Protocol sources (read, not from memory):
//  - pico-sdk  src/common/boot_picoboot_headers/include/boot/picoboot.h  (structs, command IDs)
//  - picotool  picoboot_connection/picoboot_connection.c                 (transfer sequence)
//  - picotool  main.cpp load command                                     (exit_xip, erase, write, reboot)
//  - pico-bootrom-rp2040 bootrom/usb_boot_device.c, bootrom/async_task.c (descriptors, checks)
// UNTESTED ON HARDWARE: verified only against the mock device in test/picoboot.test.js.
(function (root) {
  'use strict';

  const VID = 0x2e8a;
  const PID_RP2040_BOOT = 0x0003;
  const PICOBOOT_MAGIC = 0x431fd10b;
  const IF_RESET = 0x41; // control OUT, no data
  const IF_CMD_STATUS = 0x42; // control IN, 16 bytes
  const CMD = { EXCLUSIVE_ACCESS: 0x01, REBOOT: 0x02, FLASH_ERASE: 0x03, READ: 0x84, WRITE: 0x05, EXIT_XIP: 0x06 };
  const EXCLUSIVE = 1; // picotool's default: disables USB mass-storage writes while we work
  const SRAM_END = 0x20042000; // initial SP passed by picotool when rebooting an RP2040
  const STATUS_NAMES = ['OK', 'UNKNOWN_CMD', 'INVALID_CMD_LENGTH', 'INVALID_TRANSFER_LENGTH',
    'INVALID_ADDRESS', 'BAD_ALIGNMENT', 'INTERLEAVED_WRITE', 'REBOOTING', 'UNKNOWN_ERROR',
    'INVALID_STATE', 'NOT_PERMITTED', 'INVALID_ARG', 'BUFFER_TOO_SMALL', 'PRECONDITION_NOT_MET',
    'MODIFIED_DATA', 'INVALID_DATA', 'NOT_FOUND', 'UNSUPPORTED_MODIFICATION'];
  const TIMEOUT_MS = 10000; // picotool's bulk timeout

  // struct picoboot_cmd (32 bytes, little endian):
  // dMagic u32 | dToken u32 | bCmdId u8 | bCmdSize u8 | _unused u16 | dTransferLength u32 | args[16]
  function buildCommand(token, cmdId, args, transferLength) {
    const buf = new Uint8Array(32);
    const v = new DataView(buf.buffer);
    v.setUint32(0, PICOBOOT_MAGIC, true);
    v.setUint32(4, token >>> 0, true);
    v.setUint8(8, cmdId);
    v.setUint8(9, args.length);
    v.setUint16(10, 0, true);
    v.setUint32(12, transferLength >>> 0, true);
    buf.set(args, 16);
    return buf;
  }

  function u32args(...words) {
    const a = new Uint8Array(words.length * 4);
    const v = new DataView(a.buffer);
    words.forEach((w, i) => v.setUint32(i * 4, w >>> 0, true));
    return a;
  }

  function withTimeout(promise, what) {
    let t;
    const timer = new Promise((_, reject) => { t = setTimeout(() => reject(new Error(`Timed out: ${what}`)), TIMEOUT_MS); });
    return Promise.race([promise, timer]).finally(() => clearTimeout(t));
  }

  class Picoboot {
    constructor(device) {
      this.device = device;
      this.token = 1;
      this.iface = null; this.outEp = null; this.inEp = null;
    }

    static isSupported() { return typeof navigator !== 'undefined' && !!navigator.usb; }

    // Must be called from a user gesture (button click).
    static async request() {
      const device = await navigator.usb.requestDevice({ filters: [{ vendorId: VID, productId: PID_RP2040_BOOT }] });
      return new Picoboot(device);
    }

    async open() {
      const d = this.device;
      if (!d.opened) await d.open();
      if (d.configuration === null) await d.selectConfiguration(1);
      // Like picotool: the PICOBOOT interface is vendor class 0xff with one bulk OUT and one bulk IN endpoint.
      for (const intf of d.configuration.interfaces) {
        const alt = intf.alternates[0];
        if (alt.interfaceClass !== 0xff || alt.endpoints.length !== 2) continue;
        const out = alt.endpoints.find((e) => e.direction === 'out' && e.type === 'bulk');
        const inn = alt.endpoints.find((e) => e.direction === 'in' && e.type === 'bulk');
        if (out && inn) { this.iface = intf.interfaceNumber; this.outEp = out.endpointNumber; this.inEp = inn.endpointNumber; break; }
      }
      if (this.iface === null) throw new Error('PICOBOOT interface not found on this device.');
      await d.claimInterface(this.iface);
      await this.reset();
    }

    async reset() {
      try { await this.device.clearHalt('in', this.inEp); } catch (e) { /* not halted */ }
      try { await this.device.clearHalt('out', this.outEp); } catch (e) { /* not halted */ }
      await this.device.controlTransferOut({ requestType: 'vendor', recipient: 'interface', request: IF_RESET, value: 0, index: this.iface });
    }

    async status() {
      const r = await this.device.controlTransferIn({ requestType: 'vendor', recipient: 'interface', request: IF_CMD_STATUS, value: 0, index: this.iface }, 16);
      const v = r.data;
      return { token: v.getUint32(0, true), code: v.getUint32(4, true), cmdId: v.getUint8(8), inProgress: v.getUint8(9) };
    }

    async _fail(what) {
      let detail = '';
      try { const s = await this.status(); detail = ` (device status: ${STATUS_NAMES[s.code] || s.code})`; } catch (e) { /* ignore */ }
      try { await this.reset(); } catch (e) { /* ignore */ }
      throw new Error(`${what} failed${detail}`);
    }

    // Sequence from picotool picoboot_cmd(): command packet on OUT, optional data phase,
    // then a zero-length ACK in the opposite direction of the data phase.
    async command(cmdId, args = new Uint8Array(0), transferLength = 0, data = null, name = 'command') {
      const d = this.device;
      const isIn = (cmdId & 0x80) !== 0;
      const pkt = buildCommand(this.token++, cmdId, args, transferLength);
      let r = await withTimeout(d.transferOut(this.outEp, pkt), name);
      if (r.status !== 'ok') return this._fail(name);
      let result = null;
      if (transferLength) {
        if (isIn) {
          r = await withTimeout(d.transferIn(this.inEp, transferLength), name);
          if (r.status !== 'ok' || r.data.byteLength !== transferLength) return this._fail(name);
          result = new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength);
        } else {
          r = await withTimeout(d.transferOut(this.outEp, data), name);
          if (r.status !== 'ok') return this._fail(name);
        }
      }
      r = isIn ? await withTimeout(d.transferOut(this.outEp, new Uint8Array(0)), name)
               : await withTimeout(d.transferIn(this.inEp, 64), name);
      if (r.status !== 'ok') return this._fail(name);
      return result;
    }

    exclusiveAccess(level = EXCLUSIVE) { return this.command(CMD.EXCLUSIVE_ACCESS, Uint8Array.of(level), 0, null, 'exclusive access'); }
    exitXip() { return this.command(CMD.EXIT_XIP, new Uint8Array(0), 0, null, 'exit XIP'); }
    flashErase(addr, size) { return this.command(CMD.FLASH_ERASE, u32args(addr, size), 0, null, 'flash erase'); }
    write(addr, data) { return this.command(CMD.WRITE, u32args(addr, data.length), data.length, data, 'flash write'); }
    read(addr, size) { return this.command(CMD.READ, u32args(addr, size), size, null, 'flash read'); }
    reboot(pc = 0, sp = SRAM_END, delayMs = 500) { return this.command(CMD.REBOOT, u32args(pc, sp, delayMs), 0, null, 'reboot'); }

    // sectors: [{ addr, data: Uint8Array(4096) }] from UF2.toSectors().
    // onProgress(fraction 0..1, label)
    async flash(sectors, onProgress = () => {}, { verify = true } = {}) {
      await this.exclusiveAccess();
      await this.exitXip();
      const total = sectors.length * (verify ? 2 : 1);
      let done = 0;
      for (const s of sectors) {
        await this.flashErase(s.addr, s.data.length);
        await this.write(s.addr, s.data);
        onProgress(++done / total, 'Writing');
      }
      if (verify) {
        for (const s of sectors) {
          const back = await this.read(s.addr, s.data.length);
          for (let i = 0; i < back.length; i++) {
            if (back[i] !== s.data[i]) throw new Error(`Verify failed at 0x${(s.addr + i).toString(16)}`);
          }
          onProgress(++done / total, 'Checking');
        }
      }
      // pc = 0 -> normal boot from flash (picoboot.h: picoboot_reboot_cmd)
      try { await this.reboot(0, SRAM_END, 500); } catch (e) { /* device may vanish before the ACK */ }
      try { await this.device.close(); } catch (e) { /* already gone */ }
    }
  }

  const api = { Picoboot, buildCommand, u32args, VID, PID_RP2040_BOOT, PICOBOOT_MAGIC, CMD, STATUS_NAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PicobootUSB = api;
})(typeof self !== 'undefined' ? self : this);
