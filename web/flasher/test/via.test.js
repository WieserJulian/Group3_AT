// Run: node --test test/   (from web/flasher)
const test = require('node:test');
const assert = require('node:assert');
const VIA = require('../via.js');

// Mock VIA keyboard: a 3x4 keymap, answers like QMK's via.c (echoes the command bytes, fills in replies).
// 4 layers (1-3 transparent), 16 macros in a 100-byte buffer.
function mockDevice(keymap = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 0, 10, 11]]) {
  const listeners = new Set();
  const layers = [keymap, ...[1, 2, 3].map(() => keymap.map((r) => r.map(() => 1)))];
  const macros = new Uint8Array(100);
  const dev = {
    opened: false, sent: [], keymap, layers, macros,
    open: async () => { dev.opened = true; },
    close: async () => { dev.opened = false; },
    addEventListener: (_, f) => listeners.add(f),
    removeEventListener: (_, f) => listeners.delete(f),
    sendReport: async (id, data) => {
      assert.strictEqual(id, 0);
      assert.strictEqual(data.length, 32);
      dev.sent.push([...data]);
      const r = new Uint8Array(data);
      if (r[0] === 0x01) { r[1] = 0; r[2] = 12; }
      else if (r[0] === 0x02) r.set([0b0001, 0b1000, 0b0010], 3);
      else if (r[0] === 0x04) { const c = layers[r[1]][r[2]][r[3]]; r[4] = c >> 8; r[5] = c & 0xff; }
      else if (r[0] === 0x05) layers[r[1]][r[2]][r[3]] = (r[4] << 8) | r[5];
      else if (r[0] === 0x11) r[1] = layers.length;
      else if (r[0] === 0x0c) r[1] = 16;
      else if (r[0] === 0x0d) { r[1] = 0; r[2] = macros.length; }
      else if (r[0] === 0x0e) { const off = (r[1] << 8) | r[2]; r.set(macros.subarray(off, off + r[3]), 4); }
      else if (r[0] === 0x0f) { const off = (r[1] << 8) | r[2]; macros.set(r.subarray(4, 4 + r[3]), off); }
      else if (r[0] !== 0x0b) r[0] = 0xff; // id_unhandled
      setTimeout(() => listeners.forEach((f) => f({ data: new DataView(r.buffer) })), 1);
    },
  };
  return dev;
}

test('German letter labels: Y and Z are swapped (QWERTZ)', () => {
  assert.strictEqual(VIA.encode({ key: 'Z' }), 0x1c); // KC_Y
  assert.strictEqual(VIA.encode({ key: 'Y' }), 0x1d); // KC_Z
  assert.strictEqual(VIA.encode({ key: 'A' }), 0x04);
  assert.strictEqual(VIA.encode({ key: 'F12' }), 0x45);
});

test('firmware defaults decode to the Word preset names', () => {
  // same values as keymaps/via/keymap.c: C(S(DE_F)) etc.; DE_Z = KC_Y (0x1C), DE_Y = KC_Z (0x1D)
  const fw = [0x0309, 0x030e, 0x0318, 0x0128, 0x0104, 0x011b, 0x0106, 0x0119, 0x011c, 0x011d, 0x0116];
  assert.deepStrictEqual(fw.map(VIA.label), VIA.PRESETS.slice(0, 11).map((p) => p[0]));
});

test('encode/decode round-trip for every key and modifier set', () => {
  const sets = [[], ['ctrl'], ['ctrl', 'shift'], ['alt'], ['ctrl', 'shift', 'alt', 'gui']];
  for (const [key] of VIA.KEYS) for (const mods of sets) {
    assert.deepStrictEqual(VIA.decode(VIA.encode({ mods, key })), { mods, key });
  }
  assert.strictEqual(VIA.decode(0x5220), null); // a layer key, not ours
  assert.strictEqual(VIA.label(0x0108), 'Strg+E');
  assert.strictEqual(VIA.label(0), '(leer)');
});

test('layout: 11 keys, no key at [2,1], 2u undo key', () => {
  assert.strictEqual(VIA.LAYOUT.length, 11);
  assert.ok(!VIA.LAYOUT.some((k) => k.row === 2 && k.col === 1));
  assert.strictEqual(VIA.LAYOUT.find((k) => k.row === 2 && k.col === 0).w, 2);
});

test('protocol: version, get, set, bootloader against a mock keyboard', async () => {
  const dev = mockDevice();
  const via = new VIA.Via(dev);
  assert.strictEqual(await via.open(), 12);
  assert.strictEqual(await via.getKey(2, 3), 11);
  assert.deepStrictEqual(dev.sent.at(-1).slice(0, 4), [0x04, 0, 2, 3]);
  await via.setKey(0, 0, 0x0113);
  assert.deepStrictEqual(dev.sent.at(-1).slice(0, 6), [0x05, 0, 0, 0, 0x01, 0x13]);
  assert.strictEqual(await via.getKey(0, 0), 0x0113);
  await via.bootloader();
  assert.strictEqual(dev.sent.at(-1)[0], 0x0b);
  assert.strictEqual(dev.opened, false);
});

test('matrix: asks for the switch state, refuses the older reply format', async () => {
  const dev = mockDevice();
  const via = new VIA.Via(dev);
  await via.open();
  assert.deepStrictEqual(await via.matrix(), [1, 8, 2]);
  assert.deepStrictEqual(dev.sent.at(-1).slice(0, 4), [0x02, 0x03, 0, 0]);
  via.protocol = 11;
  await assert.rejects(via.matrix(), /too old/);
});

test('matrixDiff: pressed and released switches', () => {
  assert.deepStrictEqual(VIA.matrixDiff([0, 0, 0], [0, 0, 0]), []);
  assert.deepStrictEqual(VIA.matrixDiff([1, 0, 0], [0, 8, 2]),
    [{ row: 0, col: 0, down: false }, { row: 1, col: 3, down: true }, { row: 2, col: 1, down: true }]);
});

test('find: only an allowed pad with the VIA interface', async () => {
  const dev = (productId, usagePage) => ({ vendorId: 0xfeed, productId, collections: [{ usagePage, usage: 0x61 }] });
  const pad = dev(0x4835, 0xff60);
  assert.strictEqual((await VIA.Via.find({ getDevices: async () => [dev(1, 0xff60), dev(0x4835, 1), pad] })).device, pad);
  assert.strictEqual(await VIA.Via.find({ getDevices: async () => [] }), null);
});

test('replies to another window are ignored', async () => {
  const dev = mockDevice();
  const send = dev.sendReport;
  dev.sendReport = async (id, data) => { // the other window asks for another key just before
    if (data[0] === 0x04 && data[3] === 0) await send(id, VIA.packet(0x04, 0, 2, 3));
    return send(id, data);
  };
  assert.strictEqual(await new VIA.Via(dev).getKey(0, 0), 1);
});

test('request uses the macro pad filter and reports a cancelled picker', async () => {
  let filters;
  const hid = { requestDevice: async (o) => { filters = o.filters; return []; } };
  await assert.rejects(VIA.Via.request(hid), { name: 'NotFoundError' });
  assert.deepStrictEqual(filters, [VIA.FILTER]);
});

test('catalog: layer, macro and media codes match quantum/keycodes.h', () => {
  const cat = VIA.catalog(4, 16);
  const code = (l) => cat.find((c) => c.label === l).code;
  assert.strictEqual(code('Ebene 2 halten'), 0x5221);   // MO(1)
  assert.strictEqual(code('Ebene 4 an/aus'), 0x5263);   // TG(3)
  assert.strictEqual(code('Ebene 1 wechseln'), 0x5200); // TO(0)
  assert.strictEqual(code('Makro 1'), 0x7700);          // QK_MACRO_0
  assert.strictEqual(code('Play / Pause'), 0xae);       // KC_MEDIA_PLAY_PAUSE
  assert.strictEqual(code('Ton aus'), 0xa8);            // KC_AUDIO_MUTE
  assert.strictEqual(VIA.combo(0x5221), 'MO(2)');
  assert.strictEqual(VIA.label(1), '(durchlässig)');
  assert.ok(cat.every((c) => VIA.label(c.code) === c.label || c.cat === 'keys' || c.cat === 'nav'));
});

test('macro bytes follow QMK send_string (tap 1, down 2, up 3, delay 4 + "|")', () => {
  const steps = [{ type: 'tap', mods: ['ctrl'], key: 'C' }, { type: 'wait', ms: 250 }, { type: 'tap', mods: [], key: 'Z' }];
  const b = VIA.encodeMacro(steps);
  assert.deepStrictEqual(b, [1, 2, 0xe0, 1, 1, 0x06, 1, 3, 0xe0, 1, 4, 0x32, 0x35, 0x30, 0x7c, 1, 1, 0x1c]); // German Z = KC_Y
  assert.deepStrictEqual(VIA.decodeMacro(b), steps);
  const buf = VIA.encodeMacros([steps, [], [{ type: 'text', text: 'hi' }]], 64);
  assert.strictEqual(buf.length, 64);
  assert.strictEqual(buf[63], 0);
  assert.deepStrictEqual(VIA.decodeMacros(buf, 4), [steps, [], [{ type: 'text', text: 'hi' }], []]);
  assert.throws(() => VIA.encodeMacros([steps], 10), /too long/);
  assert.strictEqual(VIA.describeMacro(steps), 'Strg+C, warten 250 ms, Z');
});

test('layers and macro buffer over the protocol', async () => {
  const dev = mockDevice();
  const via = new VIA.Via(dev);
  await via.open();
  assert.strictEqual(await via.layerCount(), 4);
  assert.strictEqual(await via.getKey(0, 0, 1), 1);
  await via.setKey(0, 0, 0x5221, 1);
  assert.strictEqual(dev.layers[1][0][0], 0x5221);
  assert.strictEqual(dev.layers[0][0][0], 1);
  assert.strictEqual(await via.macroCount(), 16);
  const size = await via.macroSize();
  const buf = VIA.encodeMacros([[{ type: 'tap', mods: ['ctrl', 'shift'], key: 'F' }]], size);
  await via.writeMacros(buf);
  assert.deepStrictEqual([...dev.macros], [...buf]);
  assert.deepStrictEqual(dev.sent.find((p) => p[0] === 0x0f).slice(0, 5), [0x0f, 0, 99, 1, 0xff]); // last byte marked first
  assert.deepStrictEqual([...await via.readMacros(size)], [...buf]);
});

test('layout file: export -> parse round-trip and rejects bad files', () => {
  const layers = [VIA.PRESETS.slice(0, 11).map((p) => p[1]), Array(11).fill(1)];
  const macros = [[{ type: 'tap', mods: [], key: 'A' }]];
  const json = JSON.parse(JSON.stringify(VIA.exportLayout(layers, macros)));
  assert.deepStrictEqual(VIA.parseLayout(json), { layers, macros });
  assert.deepStrictEqual(VIA.parseLayout({ ...json, format: 'h3a-macropad/1' }), { layers, macros }); // pre-rename files
  assert.throws(() => VIA.parseLayout({ format: 'x' }), /not a CK/);
  assert.throws(() => VIA.parseLayout({ ...json, layers: [[1, 2]] }), /layers/);
  assert.throws(() => VIA.parseLayout({ ...json, macros: [[{ type: 'tap', key: 'nope' }]] }), /Unknown key/);
});

test('defaultLayout: the firmware keymap on layer 1, layers 2-4 transparent, empty macros', () => {
  const d = VIA.defaultLayout();
  assert.strictEqual(d.layers.length, 4);
  assert.deepStrictEqual(d.layers[0].map(VIA.label), ['Fett', 'Kursiv', 'Unterstrichen', 'Seitenumbruch', 'Alles markieren',
    'Ausschneiden', 'Kopieren', 'Einfügen', 'Rückgängig', 'Wiederherstellen', 'Speichern']);
  assert.ok(d.layers.slice(1).every((l) => l.length === 11 && l.every((c) => c === VIA.QK.TRNS)));
  assert.deepStrictEqual(d.macros, Array.from({ length: 16 }, () => []));
  assert.deepStrictEqual(VIA.parseLayout(VIA.exportLayout(d.layers, d.macros)), d);
});

test('diffLayout: lists only what the pad has to change', () => {
  const pad = VIA.defaultLayout();
  const same = VIA.diffLayout(pad, VIA.defaultLayout(), 100);
  assert.deepStrictEqual(same, { keys: [], macroBuf: null, skippedLayers: 0, count: 0 });

  const draft = VIA.defaultLayout(5);
  draft.layers[0][3] = 0x5221; // MO(1)
  draft.layers[1][0] = VIA.encode({ key: 'A' });
  const d = VIA.diffLayout(pad, draft, 100);
  assert.deepStrictEqual(d.keys, [[0, 3, 0x5221], [1, 0, 0x04]]);
  assert.strictEqual(d.macroBuf, null);
  assert.strictEqual(d.skippedLayers, 1);
  assert.strictEqual(d.count, 2);
});

test('diffLayout: macros only when they differ, sized to the pad, missing draft macros are empty', () => {
  const pad = VIA.defaultLayout(4, 3);
  const draft = VIA.defaultLayout(4, 1);
  assert.strictEqual(VIA.diffLayout(pad, draft, 50).macroBuf, null);
  draft.macros[0] = [{ type: 'tap', mods: ['ctrl'], key: 'A' }];
  const d = VIA.diffLayout(pad, draft, 50);
  assert.strictEqual(d.macroBuf.length, 50);
  assert.deepStrictEqual(VIA.decodeMacros(d.macroBuf, 3), [draft.macros[0], [], []]);
  assert.strictEqual(d.count, 1);
  assert.throws(() => VIA.diffLayout(pad, draft, 5), /too long/);
});
