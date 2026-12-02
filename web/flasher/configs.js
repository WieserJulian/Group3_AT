// Saved macro pad configs: a named library plus the current draft, in a Storage (window.localStorage
// in the page and the desktop app). Entries use the layout file format (via.js exportLayout), so every
// read goes through parseLayout. Browser (window.CONFIGS) + Node (module.exports).
(function (root) {
  'use strict';
  const VIA = typeof module !== 'undefined' && module.exports ? require('./via.js') : root.VIA;
  const KEY = 'h3a-configs';
  const DRAFT_KEY = 'h3a-draft';

  // Throws instead of returning {} on damage, so a save can never overwrite a library it could not read.
  function read(store) {
    const raw = store.getItem(KEY);
    if (raw === null) return {};
    try { return JSON.parse(raw); } catch (e) { throw new Error('The saved configs are damaged.'); }
  }
  const cleanName = (name) => {
    const n = String(name || '').trim();
    if (!n) throw new Error('Give the config a name.');
    return n;
  };

  const list = (store) => Object.keys(read(store)).sort((a, b) => a.localeCompare(b));
  function save(store, name, layout) {
    const lib = read(store);
    lib[cleanName(name)] = VIA.exportLayout(layout.layers, layout.macros);
    store.setItem(KEY, JSON.stringify(lib));
  }
  function load(store, name) {
    const entry = read(store)[name];
    if (!entry) throw new Error('No saved config called "' + name + '".');
    return VIA.parseLayout(entry);
  }
  function remove(store, name) {
    const lib = read(store);
    delete lib[name];
    store.setItem(KEY, JSON.stringify(lib));
  }
  function getDraft(store) {
    try { return VIA.parseLayout(JSON.parse(store.getItem(DRAFT_KEY))); } catch (e) { return null; }
  }
  const setDraft = (store, layout) => store.setItem(DRAFT_KEY, JSON.stringify(VIA.exportLayout(layout.layers, layout.macros)));

  const api = { KEY, DRAFT_KEY, list, save, load, remove, getDraft, setDraft };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CONFIGS = api;
})(typeof self !== 'undefined' ? self : this);
