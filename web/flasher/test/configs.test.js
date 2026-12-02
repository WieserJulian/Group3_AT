// Run: node --test test/   (from web/flasher)
const test = require('node:test');
const assert = require('node:assert');
const VIA = require('../via.js');
const C = require('../configs.js');

// Same surface as window.localStorage.
function store() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

test('save -> list -> load round-trip, names sorted, overwrite keeps one entry', () => {
  const s = store();
  const a = VIA.defaultLayout();
  const b = VIA.defaultLayout();
  b.layers[0][0] = VIA.encode({ key: 'B' });
  C.save(s, 'Word', a);
  C.save(s, 'Excel', b);
  assert.deepStrictEqual(C.list(s), ['Excel', 'Word']);
  assert.deepStrictEqual(C.load(s, 'Excel'), b);
  C.save(s, 'Word', b);
  assert.deepStrictEqual(C.list(s), ['Excel', 'Word']);
  assert.deepStrictEqual(C.load(s, 'Word'), b);
});

test('names are trimmed and must not be empty; unknown name is an error', () => {
  const s = store();
  C.save(s, '  Word  ', VIA.defaultLayout());
  assert.deepStrictEqual(C.list(s), ['Word']);
  assert.throws(() => C.save(s, '   ', VIA.defaultLayout()), /name/);
  assert.throws(() => C.load(s, 'nope'), /No saved config/);
});

test('remove deletes one config', () => {
  const s = store();
  C.save(s, 'A', VIA.defaultLayout());
  C.save(s, 'B', VIA.defaultLayout());
  C.remove(s, 'A');
  assert.deepStrictEqual(C.list(s), ['B']);
});

test('a damaged entry is refused on load, and a damaged library is not overwritten', () => {
  const s = store();
  C.save(s, 'A', VIA.defaultLayout());
  const lib = JSON.parse(s.getItem(C.KEY));
  lib.A.layers = [[1]];
  s.setItem(C.KEY, JSON.stringify(lib));
  assert.throws(() => C.load(s, 'A'), /damaged/);
  s.setItem(C.KEY, '{broken');
  assert.throws(() => C.list(s), /damaged/);
  assert.throws(() => C.save(s, 'B', VIA.defaultLayout()), /damaged/);
  assert.strictEqual(s.getItem(C.KEY), '{broken');
});

test('the draft survives a reload; none or damaged -> null', () => {
  const s = store();
  assert.strictEqual(C.getDraft(s), null);
  const d = VIA.defaultLayout();
  d.layers[0][0] = 0;
  C.setDraft(s, d);
  assert.deepStrictEqual(C.getDraft(s), d);
  s.setItem(C.DRAFT_KEY, 'x');
  assert.strictEqual(C.getDraft(s), null);
});
