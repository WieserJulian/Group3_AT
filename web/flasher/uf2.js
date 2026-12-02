// UF2 parser / validator for RP2040 images.
// Format reference: pico-sdk src/common/boot_uf2_headers/include/boot/uf2.h
// Acceptance rules mirror the RP2040 bootrom (pico-bootrom-rp2040, bootrom/virtual_disk.c,
// vd_write_block): a block is only used if it has the family-ID flag, family 0xe48bff56,
// no NOT_MAIN_FLASH flag and payload_size == 256.
// Works in the browser (window.UF2) and in Node (module.exports).
(function (root) {
  'use strict';

  const BLOCK_SIZE = 512;
  const MAGIC_START0 = 0x0a324655;
  const MAGIC_START1 = 0x9e5d5157;
  const MAGIC_END = 0x0ab16f30;
  const FLAG_NOT_MAIN_FLASH = 0x00000001;
  const FLAG_FAMILY_ID_PRESENT = 0x00002000;
  const RP2040_FAMILY_ID = 0xe48bff56;
  const KNOWN_FAMILIES = {
    0xe48bff56: 'RP2040 (Raspberry Pi Pico)',
    0xe48bff57: 'RP2xxx absolute',
    0xe48bff58: 'RP2xxx data',
    0xe48bff59: 'RP2350 Arm (Pico 2)',
    0xe48bff5a: 'RP2350 RISC-V (Pico 2)',
    0xe48bff5b: 'RP2350 Arm non-secure (Pico 2)',
  };
  const FLASH_START = 0x10000000; // XIP_BASE
  const FLASH_END = 0x11000000; // 16 MB, the most the RP2040 can address
  const PICO_FLASH_END = 0x10200000; // 2 MB flash on a standard Pico
  const SRAM_START = 0x20000000;
  const SRAM_END = 0x20042000;
  const PAGE_SIZE = 256;
  const SECTOR_SIZE = 4096;

  const hex = (n) => '0x' + (n >>> 0).toString(16).padStart(8, '0');

  // Returns { ok, errors[], warnings[], info, pages } where pages is a Map
  // (flash/RAM address -> Uint8Array(256)) of the blocks the RP2040 would use.
  function parse(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const errors = [];
    const warnings = [];
    const pages = new Map();
    const info = {
      size: bytes.length, totalBlocks: 0, rp2040Blocks: 0, ignoredBlocks: 0,
      numBlocks: null, minAddr: null, maxAddr: null, target: null, families: {},
    };
    const result = () => ({ ok: errors.length === 0, errors, warnings, info, pages });

    if (bytes.length === 0) { errors.push('The file is empty.'); return result(); }
    if (bytes.length % BLOCK_SIZE !== 0) {
      errors.push(`This is not a UF2 file: its size (${bytes.length} bytes) is not a multiple of 512.`);
      return result();
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    info.totalBlocks = bytes.length / BLOCK_SIZE;
    const seen = new Set();

    for (let i = 0; i < info.totalBlocks; i++) {
      const o = i * BLOCK_SIZE;
      const u32 = (off) => view.getUint32(o + off, true);
      if (u32(0) !== MAGIC_START0 || u32(4) !== MAGIC_START1 || u32(508) !== MAGIC_END) {
        errors.push(`This is not a valid UF2 file: block ${i} has wrong magic numbers.`);
        return result();
      }
      const flags = u32(8), addr = u32(12), payload = u32(16);
      const blockNo = u32(20), numBlocks = u32(24), family = u32(28);
      const famKey = (flags & FLAG_FAMILY_ID_PRESENT) ? hex(family) : 'none';
      info.families[famKey] = (info.families[famKey] || 0) + 1;

      const usable = (flags & FLAG_FAMILY_ID_PRESENT) && family === RP2040_FAMILY_ID &&
        !(flags & FLAG_NOT_MAIN_FLASH);
      if (!usable) { info.ignoredBlocks++; continue; }

      info.rp2040Blocks++;
      if (payload !== PAGE_SIZE) {
        errors.push(`Block ${i} has a payload of ${payload} bytes; the RP2040 only accepts 256.`);
        continue;
      }
      if (addr % PAGE_SIZE !== 0) { errors.push(`Block ${i} address ${hex(addr)} is not 256-byte aligned.`); continue; }
      const inFlash = addr >= FLASH_START && addr + PAGE_SIZE <= FLASH_END;
      const inRam = addr >= SRAM_START && addr + PAGE_SIZE <= SRAM_END;
      if (!inFlash && !inRam) { errors.push(`Block ${i} targets ${hex(addr)}, outside RP2040 flash and RAM.`); continue; }
      const target = inFlash ? 'flash' : 'ram';
      if (info.target && info.target !== target) { errors.push('The file mixes flash and RAM blocks.'); continue; }
      info.target = target;

      if (info.numBlocks === null) info.numBlocks = numBlocks;
      else if (numBlocks !== info.numBlocks) { errors.push(`Block ${i} disagrees about the total block count.`); continue; }
      if (blockNo >= numBlocks) { errors.push(`Block ${i} has block number ${blockNo} >= total ${numBlocks}.`); continue; }
      if (seen.has(blockNo)) { errors.push(`Block number ${blockNo} appears twice.`); continue; }
      seen.add(blockNo);
      if (pages.has(addr)) { errors.push(`Address ${hex(addr)} is written twice.`); continue; }
      pages.set(addr, bytes.slice(o + 32, o + 32 + PAGE_SIZE));
      info.minAddr = info.minAddr === null ? addr : Math.min(info.minAddr, addr);
      info.maxAddr = info.maxAddr === null ? addr + PAGE_SIZE : Math.max(info.maxAddr, addr + PAGE_SIZE);
    }

    if (info.rp2040Blocks === 0) {
      const names = Object.keys(info.families)
        .map((f) => KNOWN_FAMILIES[parseInt(f, 16)] || `family ${f}`).join(', ');
      errors.push(`This firmware is not for the RP2040 / Raspberry Pi Pico (it is for: ${names}).`);
      return result();
    }
    if (errors.length === 0 && seen.size !== info.numBlocks) {
      errors.push(`The file is incomplete: ${seen.size} of ${info.numBlocks} blocks are present.`);
    }
    if (info.ignoredBlocks > 0) {
      warnings.push(`${info.ignoredBlocks} block(s) are not for the RP2040 and will be ignored by the Pico.`);
    }
    if (info.target === 'flash' && info.maxAddr > PICO_FLASH_END) {
      warnings.push('The image is larger than the 2 MB flash of a standard Pico.');
    }
    if (info.target === 'ram') {
      warnings.push('This image runs from RAM only (it is not stored permanently).');
    }
    return result();
  }

  // Groups flash pages into 4 KB erase sectors: [{ addr, data: Uint8Array(4096) }].
  // Bytes of a sector that the UF2 does not cover are filled with 0xFF (erased state),
  // so writing them is a no-op for NOR flash.
  function toSectors(pages) {
    const sectors = new Map();
    for (const [addr, data] of pages) {
      const base = addr - (addr % SECTOR_SIZE);
      let s = sectors.get(base);
      if (!s) { s = new Uint8Array(SECTOR_SIZE).fill(0xff); sectors.set(base, s); }
      s.set(data, addr - base);
    }
    return [...sectors.keys()].sort((a, b) => a - b).map((addr) => ({ addr, data: sectors.get(addr) }));
  }

  const api = {
    parse, toSectors, hex,
    BLOCK_SIZE, MAGIC_START0, MAGIC_START1, MAGIC_END, RP2040_FAMILY_ID,
    FLAG_FAMILY_ID_PRESENT, FLAG_NOT_MAIN_FLASH, FLASH_START, SRAM_END, PAGE_SIZE, SECTOR_SIZE,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.UF2 = api;
})(typeof self !== 'undefined' ? self : this);
