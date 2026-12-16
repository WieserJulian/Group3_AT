// VIA raw-HID client for the CK macro pad (QMK keymap "via"). Browser (window.VIA) + Node (module.exports).
// Protocol: QMK quantum/via.h. 32-byte reports, no report id, usage page 0xFF60 / usage 0x61.
// Keycodes (quantum/keycodes.h): basic HID code in the low byte, QK_LCTL 0x0100 / QK_LSFT 0x0200 / QK_LALT 0x0400 /
// QK_LGUI 0x0800; KC_TRNS 0x0001; TO(n) 0x5200+n, MO(n) 0x5220+n, TG(n) 0x5260+n; macro n 0x7700+n; media 0xA8-0xAE.
// Macros (quantum/send_string, dynamic_keymap.c): one NUL-terminated string per macro in one shared buffer;
// 0x01 0x01 kc = tap, 0x01 0x02 kc = press, 0x01 0x03 kc = release, 0x01 0x04 <digits> '|' = wait ms.
(function (root) {
  'use strict';

  const CMD = { VERSION: 0x01, GET_VALUE: 0x02, GET_KEY: 0x04, SET_KEY: 0x05, BOOTLOADER: 0x0b, MACRO_COUNT: 0x0c, MACRO_SIZE: 0x0d,
    MACRO_GET: 0x0e, MACRO_SET: 0x0f, LAYER_COUNT: 0x11 };
  const VALUE_MATRIX = 0x03; // id_switch_matrix_state
  const QK = { TRNS: 0x0001, TO: 0x5200, MO: 0x5220, TG: 0x5260, MACRO: 0x7700 };
  const FILTER = { vendorId: 0xfeed, productId: 0x4835, usagePage: 0xff60, usage: 0x61 };
  const MODS = [['ctrl', 0x0100, 'Strg'], ['shift', 0x0200, 'Umschalt'], ['alt', 0x0400, 'Alt'], ['gui', 0x0800, 'Win']];
  const MOD_KC = { ctrl: 0xe0, shift: 0xe1, alt: 0xe2, gui: 0xe3 };
  const modName = (m) => MODS.find((x) => x[0] === m)[2];

  // Keys a user can pick, with the label the user sees on a GERMAN (QWERTZ) host layout. [label, code, category]
  const KEYS = [];
  for (let i = 0; i < 26; i++) {
    const ch = String.fromCharCode(65 + i);
    KEYS.push([ch === 'Y' ? 'Z' : ch === 'Z' ? 'Y' : ch, 0x04 + i, 'keys']); // QWERTZ: the Y key position types Z
  }
  KEYS.sort((a, b) => a[0].localeCompare(b[0]));
  '1234567890'.split('').forEach((d, i) => KEYS.push([d, 0x1e + i, 'keys']));
  KEYS.push(['Enter', 0x28, 'keys'], ['Esc', 0x29, 'keys'], ['Rücktaste', 0x2a, 'keys'], ['Tab', 0x2b, 'keys'], ['Leertaste', 0x2c, 'keys']);
  for (let i = 1; i <= 12; i++) KEYS.push(['F' + i, 0x39 + i, 'nav']);
  KEYS.push(['Pos1', 0x4a, 'nav'], ['Bild auf', 0x4b, 'nav'], ['Entf', 0x4c, 'nav'], ['Ende', 0x4d, 'nav'], ['Bild ab', 0x4e, 'nav'],
    ['Pfeil rechts', 0x4f, 'nav'], ['Pfeil links', 0x50, 'nav'], ['Pfeil runter', 0x51, 'nav'], ['Pfeil hoch', 0x52, 'nav']);
  const KEY_LABEL = new Map(KEYS.map(([l, c]) => [c, l]));
  const KEY_CODE = new Map(KEYS.map(([l, c]) => [l, c]));

  const MEDIA = [['Leiser', 0xaa], ['Lauter', 0xa9], ['Ton aus', 0xa8], ['Play / Pause', 0xae],
    ['Nächster Titel', 0xab], ['Voriger Titel', 0xac], ['Stopp', 0xad]];
  const MEDIA_LABEL = new Map(MEDIA.map(([l, c]) => [c, l]));

  const k = (mods, key) => mods.reduce((code, m) => code | MODS.find((x) => x[0] === m)[1], KEY_CODE.get(key));
  // German Word shortcuts. The first 11 are the firmware defaults (keymaps/via/keymap.c).
  const PRESETS = [
    ['Fett', k(['ctrl', 'shift'], 'F')], ['Kursiv', k(['ctrl', 'shift'], 'K')], ['Unterstrichen', k(['ctrl', 'shift'], 'U')],
    ['Seitenumbruch', k(['ctrl'], 'Enter')], ['Alles markieren', k(['ctrl'], 'A')], ['Ausschneiden', k(['ctrl'], 'X')],
    ['Kopieren', k(['ctrl'], 'C')], ['Einfügen', k(['ctrl'], 'V')], ['Rückgängig', k(['ctrl'], 'Z')],
    ['Wiederherstellen', k(['ctrl'], 'Y')], ['Speichern', k(['ctrl'], 'S')],
    ['Drucken', k(['ctrl'], 'P')], ['Suchen', k(['ctrl'], 'F')], ['Neu', k(['ctrl'], 'N')],
    ['Öffnen', k(['ctrl'], 'O')], ['Schließen', k(['ctrl'], 'W')],
  ];

  // Physical keys: matrix row/col, grid position (column x, row y, width w in keys). [2,1] has no key.
  const LAYOUT = [
    [0, 0, 0, 0, 1], [0, 1, 1, 0, 1], [0, 2, 2, 0, 1], [0, 3, 3, 0, 1],
    [1, 0, 0, 1, 1], [1, 1, 1, 1, 1], [1, 2, 2, 1, 1], [1, 3, 3, 1, 1],
    [2, 0, 0, 2, 2], [2, 2, 2, 2, 1], [2, 3, 3, 2, 1],
  ].map(([row, col, x, y, w]) => ({ row, col, x, y, w }));

  function encode({ mods = [], key }) {
    if (!KEY_CODE.has(key)) throw new Error('Unknown key: ' + key);
    return k(mods, key);
  }
  // null if the code is not "modifiers + one of KEYS" (e.g. a layer key or set by another tool)
  function decode(code) {
    const key = KEY_LABEL.get(code & 0xff);
    if (!key || code & ~0x0fff) return null;
    return { mods: MODS.filter(([, bit]) => code & bit).map(([m]) => m), key };
  }
  // Layer keys: { kind: 'MO' | 'TG' | 'TO', layer } or null
  function layerKey(code) {
    for (const kind of ['MO', 'TG', 'TO']) if (code >= QK[kind] && code < QK[kind] + 0x20) return { kind, layer: code - QK[kind] };
    return null;
  }
  const isMacro = (code) => code >= QK.MACRO && code < QK.MACRO + 0x80;
  const LAYER_WORD = { MO: 'halten', TG: 'an/aus', TO: 'wechseln' };

  // Short technical form: "Strg+Umschalt+F", "MO(2)", "M1". Layers and macros are shown 1-based everywhere.
  function combo(code) {
    const d = decode(code);
    if (d) return [...d.mods.map(modName), d.key].join('+');
    if (code === 0) return '(leer)';
    if (code === QK.TRNS) return '(durchlässig)';
    const l = layerKey(code);
    if (l) return l.kind + '(' + (l.layer + 1) + ')';
    if (isMacro(code)) return 'M' + (code - QK.MACRO + 1);
    if (MEDIA_LABEL.has(code)) return 'Medientaste';
    return 'Code 0x' + code.toString(16).padStart(4, '0');
  }
  // Friendly name if there is one, else the combination
  function label(code) {
    const p = PRESETS.find(([, c]) => c === code);
    if (p) return p[0];
    const l = layerKey(code);
    if (l) return 'Ebene ' + (l.layer + 1) + ' ' + LAYER_WORD[l.kind];
    if (isMacro(code)) return 'Makro ' + (code - QK.MACRO + 1);
    if (MEDIA_LABEL.has(code)) return MEDIA_LABEL.get(code);
    return combo(code);
  }

  // Palette for the configurator: [{ cat, label, code }]. Categories match the palette tabs in index.html.
  function catalog(layers = 4, macros = 16) {
    const out = PRESETS.map(([l, code]) => ({ cat: 'shortcuts', label: l, code }));
    KEYS.forEach(([l, code, cat]) => out.push({ cat, label: l, code }));
    MEDIA.forEach(([l, code]) => out.push({ cat: 'media', label: l, code }));
    for (const kind of ['MO', 'TG', 'TO']) for (let n = 0; n < layers; n++) out.push({ cat: 'layers', label: label(QK[kind] + n), code: QK[kind] + n });
    for (let n = 0; n < macros; n++) out.push({ cat: 'macros', label: label(QK.MACRO + n), code: QK.MACRO + n });
    return out;
  }

  // ---- Macros. Steps: { type: 'tap', mods: [...], key } | { type: 'wait', ms } | { type: 'text', text } ----
  // 'text' only appears when another tool (e.g. VIA) stored plain characters; it is kept as-is.
  function encodeMacro(steps) {
    const b = [];
    for (const s of steps) {
      if (s.type === 'wait') b.push(1, 4, ...String(Math.max(0, Math.round(+s.ms || 0))).split('').map((c) => c.charCodeAt(0)), 0x7c);
      else if (s.type === 'text') b.push(...[...String(s.text)].map((c) => c.charCodeAt(0)).filter((c) => c > 4 && c < 0x80));
      else if (s.type === 'tap') {
        const kc = KEY_CODE.get(s.key);
        const mods = s.mods || [];
        if (kc === undefined || mods.some((m) => !MOD_KC[m])) throw new Error('Unknown key in macro: ' + s.key);
        mods.forEach((m) => b.push(1, 2, MOD_KC[m]));
        b.push(1, 1, kc);
        [...mods].reverse().forEach((m) => b.push(1, 3, MOD_KC[m]));
      } else throw new Error('Unknown macro step.');
    }
    return b;
  }
  function decodeMacro(bytes) {
    const steps = []; const down = [];
    const modOf = (kc) => Object.keys(MOD_KC).find((m) => MOD_KC[m] === kc);
    const text = (t) => { const last = steps[steps.length - 1]; if (last && last.type === 'text') last.text += t; else steps.push({ type: 'text', text: t }); };
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i] !== 1) { text(String.fromCharCode(bytes[i])); continue; }
      const op = bytes[++i];
      if (op === 4) {
        let ms = '';
        while (bytes[i + 1] >= 0x30 && bytes[i + 1] <= 0x39) ms += String.fromCharCode(bytes[++i]);
        if (bytes[i + 1] === 0x7c) i++;
        steps.push({ type: 'wait', ms: +ms || 0 });
        continue;
      }
      const kc = bytes[++i];
      if (op === 2 && modOf(kc)) down.push(modOf(kc));
      else if (op === 3 && modOf(kc)) { if (down.includes(modOf(kc))) down.splice(down.indexOf(modOf(kc)), 1); }
      else if (op === 1 && KEY_LABEL.has(kc)) steps.push({ type: 'tap', mods: [...down], key: KEY_LABEL.get(kc) });
      // other QMK codes (from another tool) are dropped; the editor shows what is left
    }
    return steps;
  }
  // All macros into one zero-padded buffer of the device's size.
  function encodeMacros(list, size) {
    const bytes = [];
    list.forEach((steps) => bytes.push(...encodeMacro(steps), 0));
    if (bytes.length > size) throw new Error('The macros are too long for the pad (' + bytes.length + ' of ' + size + ' bytes).');
    const out = new Uint8Array(size);
    out.set(bytes);
    return out;
  }
  function decodeMacros(buf, count) {
    const list = []; let start = 0;
    for (let i = 0; i < buf.length && list.length < count; i++) {
      if (buf[i] === 0) { list.push(decodeMacro(buf.subarray(start, i))); start = i + 1; }
    }
    while (list.length < count) list.push([]);
    return list;
  }
  const stepText = (s) => s.type === 'wait' ? 'warten ' + s.ms + ' ms' : s.type === 'text' ? '"' + s.text + '"'
    : [...(s.mods || []).map(modName), s.key].join('+');
  const describeMacro = (steps) => steps.length ? steps.map(stepText).join(', ') : '(leer)';

  // ---- Layout files (export / import) ----
  const FORMAT = 'ck-macropad/1';
  const OLD_FORMAT = 'h3a-macropad/1'; // files and saved configs from before the rename
  function exportLayout(layers, macros) {
    return { format: FORMAT, keyboard: 'CK Macro Pad', keys: LAYOUT.map((x) => [x.row, x.col]), layers, macros };
  }
  function parseLayout(obj) {
    if (!obj || (obj.format !== FORMAT && obj.format !== OLD_FORMAT)) throw new Error('This is not a CK macro pad layout file.');
    const okCode = (c) => Number.isInteger(c) && c >= 0 && c <= 0xffff;
    if (!Array.isArray(obj.layers) || !obj.layers.length || !obj.layers.every((l) => Array.isArray(l) && l.length === LAYOUT.length && l.every(okCode))) {
      throw new Error('The layout file is damaged (layers).');
    }
    const macros = obj.macros === undefined ? [] : obj.macros;
    if (!Array.isArray(macros) || !macros.every(Array.isArray)) throw new Error('The layout file is damaged (macros).');
    macros.forEach(encodeMacro); // throws on unknown steps
    return { layers: obj.layers, macros };
  }

  // ---- Draft vs pad. A layout is { layers: [[code per LAYOUT key]], macros: [steps] } ----
  // What the firmware ships (keymaps/via/keymap.c): Word presets on layer 1, the rest transparent.
  function defaultLayout(layers = 4, macros = 16) {
    const base = PRESETS.slice(0, LAYOUT.length).map(([, c]) => c);
    return {
      layers: Array.from({ length: layers }, (_, l) => (l ? LAYOUT.map(() => QK.TRNS) : base)),
      macros: Array.from({ length: macros }, () => []),
    };
  }
  // The writes that make the pad equal the draft. Layers the pad lacks are skipped; draft macros
  // beyond the pad's count are dropped, missing ones are empty. Throws if the macros do not fit.
  function diffLayout(pad, draft, macroSize) {
    const keys = [];
    pad.layers.forEach((row, l) => row.forEach((c, i) => {
      const want = draft.layers[l] && draft.layers[l][i];
      if (want !== undefined && want !== c) keys.push([l, i, want]);
    }));
    const macros = pad.macros.map((_, i) => draft.macros[i] || []);
    const macroBuf = JSON.stringify(macros) === JSON.stringify(pad.macros) ? null : encodeMacros(macros, macroSize);
    const skippedLayers = Math.max(0, draft.layers.length - pad.layers.length);
    return { keys, macroBuf, skippedLayers, count: keys.length + (macroBuf ? 1 : 0) };
  }

  // Key test: switches that changed between two matrix states (one byte per row, bit = column).
  function matrixDiff(before, after) {
    const out = [];
    after.forEach((bits, row) => {
      for (let col = 0; col < 8; col++) if ((bits ^ (before[row] || 0)) >> col & 1) out.push({ row, col, down: !!(bits >> col & 1) });
    });
    return out;
  }

  function packet(...bytes) {
    const p = new Uint8Array(32);
    p.set(bytes);
    return p;
  }

  class Via {
    constructor(device) { this.device = device; }

    static async request(hid = root.navigator && root.navigator.hid) {
      if (!hid) throw new Error('WebHID is not available in this browser (use Chrome or Edge).');
      const [device] = await hid.requestDevice({ filters: [FILTER] });
      if (!device) { const e = new Error('No device chosen.'); e.name = 'NotFoundError'; throw e; }
      return new Via(device);
    }

    // A plugged-in pad this page may already use (allowed once in Chrome/Edge, always in the desktop app), or null.
    static async find(hid = root.navigator && root.navigator.hid) {
      const device = (await hid.getDevices()).find((d) => d.vendorId === FILTER.vendorId && d.productId === FILTER.productId
        && d.collections.some((c) => c.usagePage === FILTER.usagePage && c.usage === FILTER.usage));
      return device ? new Via(device) : null;
    }

    async open() {
      if (!this.device.opened) await this.device.open();
      const v = await this.version();
      if (v < 9) throw new Error('Firmware speaks VIA protocol ' + v + ', need 9 or newer.');
      this.protocol = v;
      return v;
    }

    // Send one command and wait for the reply that echoes it. All bytes are compared: every open window (browser and
    // desktop app) receives every reply, and both read the pad when it is plugged in.
    cmd(bytes, timeout = 1000) {
      return new Promise((resolve, reject) => {
        const t = setTimeout(() => { this.device.removeEventListener('inputreport', on); reject(new Error('No reply from the keyboard.')); }, timeout);
        const on = (e) => {
          const r = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
          if ((r[0] !== bytes[0] && r[0] !== 0xff) || bytes.some((b, i) => i && r[i] !== b)) return;
          clearTimeout(t);
          this.device.removeEventListener('inputreport', on);
          if (r[0] === 0xff) reject(new Error('The keyboard did not understand the command.'));
          else resolve(r);
        };
        this.device.addEventListener('inputreport', on);
        this.device.sendReport(0, packet(...bytes)).catch((err) => { clearTimeout(t); this.device.removeEventListener('inputreport', on); reject(err); });
      });
    }

    async version() { const r = await this.cmd([CMD.VERSION]); return (r[1] << 8) | r[2]; }
    async getKey(row, col, layer = 0) { const r = await this.cmd([CMD.GET_KEY, layer, row, col]); return (r[4] << 8) | r[5]; }
    async setKey(row, col, code, layer = 0) { await this.cmd([CMD.SET_KEY, layer, row, col, code >> 8, code & 0xff]); }
    // Physical switch state, one byte per row. All zero unless the firmware is built with VIA_INSECURE.
    async matrix(rows = 3) {
      if (this.protocol < 12) throw new Error('The firmware is too old to report its switches.'); // other reply format
      return [...(await this.cmd([CMD.GET_VALUE, VALUE_MATRIX, 0])).subarray(3, 3 + rows)];
    }
    async layerCount() { return (await this.cmd([CMD.LAYER_COUNT]))[1]; }
    async macroCount() { return (await this.cmd([CMD.MACRO_COUNT]))[1]; }
    async macroSize() { const r = await this.cmd([CMD.MACRO_SIZE]); return (r[1] << 8) | r[2]; }
    async readMacros(size) {
      const buf = new Uint8Array(size);
      for (let off = 0; off < size; off += 28) {
        const n = Math.min(28, size - off);
        const r = await this.cmd([CMD.MACRO_GET, off >> 8, off & 0xff, n]);
        buf.set(r.subarray(4, 4 + n), off);
      }
      return buf;
    }
    // The firmware ignores all macros while the buffer's last byte is not 0: mark it first, it is written (0) last.
    async writeMacros(buf) {
      const last = buf.length - 1;
      await this.cmd([CMD.MACRO_SET, last >> 8, last & 0xff, 1, 0xff]);
      for (let off = 0; off < buf.length; off += 28) {
        const chunk = buf.subarray(off, off + 28);
        await this.cmd([CMD.MACRO_SET, off >> 8, off & 0xff, chunk.length, ...chunk]);
      }
    }
    // The keyboard answers, then jumps to the RP2040 bootrom (RPI-RP2 drive / "RP2 Boot" appear).
    async bootloader() {
      try { await this.cmd([CMD.BOOTLOADER], 500); } catch (e) { /* it may reset before the reply arrives */ }
      try { await this.device.close(); } catch (e) { /* already gone */ }
    }
  }

  const api = { Via, CMD, QK, FILTER, KEYS, PRESETS, MEDIA, LAYOUT, FORMAT, encode, decode, combo, label, layerKey, isMacro,
    catalog, encodeMacro, decodeMacro, encodeMacros, decodeMacros, describeMacro, exportLayout, parseLayout, defaultLayout, diffLayout, matrixDiff, packet };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VIA = api;
})(typeof self !== 'undefined' ? self : this);
