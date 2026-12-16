// ---- Macro pad configurator: Oryx-style editor (see via.js) ----
// Every edit changes only the draft (kept in localStorage, see configs.js). "Apply to pad" writes the
// difference between draft and pad over VIA/WebHID. Drafts can be saved under a name and loaded later.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ROWS = ['top row', 'middle row', 'bottom row'];
  const L = VIA.LAYOUT;
  const store = window.localStorage;
  // draft / pad: { layers, macros } (pad null while not connected); macroSize known only when connected.
  const st = { via: null, pad: null, macroSize: 0, draft: null, busy: false, layer: 0, sel: null, cat: 'shortcuts', edit: null };
  const HINTS = {
    shortcuts: 'Shortcuts for German Word. Click one to put it on the selected key.',
    keys: 'A single key. "(leer)" makes the key do nothing.',
    combo: 'Tick the keys to hold, pick the key to press, then click "Use this combination".',
    nav: 'Arrow keys, Pos1/Ende, page keys and F1 to F12.',
    media: 'Control music and video playback and the volume.',
    layers: 'Layers give the pad more keys. "halten": the layer works while you hold the key. "an/aus": press once to turn it on, again to turn it off. "wechseln": go to that layer.',
    macros: 'A macro presses several keys one after the other. Click "Edit macros" to change what each macro does.',
  };

  // ---- Small helpers ----
  function status(text, kind, action) {
    const el = $('via-status');
    el.className = 'status toast' + (kind ? ' ' + kind : '');
    el.textContent = '';
    if (!text) return;
    const span = document.createElement('span');
    span.textContent = text;
    el.append(span);
    if (action) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ghost small'; b.textContent = action.label;
      b.addEventListener('click', action.run, { once: true });
      el.append(b);
    }
  }
  const code = (layer, k) => st.draft.layers[layer][L.indexOf(k)];
  const onPad = (layer, k) => !st.pad || !st.pad.layers[layer] || st.pad.layers[layer][L.indexOf(k)] === code(layer, k);
  // What the key really does on this layer: transparent keys fall through to the layers below.
  function effective(layer, k) {
    for (let l = layer; l >= 0; l--) if (code(l, k) !== VIA.QK.TRNS) return { code: code(l, k), from: l };
    return { code: 0, from: 0 };
  }
  const where = (k, layer = st.layer) => 'Layer ' + (layer + 1) + ', ' + ROWS[k.row] + ', key ' + (k.x + 1);
  const clone = (layout) => JSON.parse(JSON.stringify(layout));
  async function busy(fn) {
    if (st.busy) return;
    st.busy = true;
    document.body.setAttribute('aria-busy', 'true');
    try { await fn(); } finally { st.busy = false; document.body.removeAttribute('aria-busy'); }
  }
  function lost(e) {
    console.warn('[configurator]', e);
    disconnect();
    status('Lost contact with the pad (' + e.message + '). Your changes are still here. Unplug the pad, plug it in again and click "Apply to pad".', 'err');
  }
  // Left/Right/Home/End on a tablist, as in the ARIA tabs pattern (activates on focus).
  function tablistKeys(list) {
    list.addEventListener('keydown', (e) => {
      const tabs = [...list.querySelectorAll('[role=tab]:not([hidden])')];
      const i = tabs.indexOf(document.activeElement);
      const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (i < 0 || j === undefined) return;
      e.preventDefault();
      tabs[(j + tabs.length) % tabs.length].click();
      list.querySelector('[aria-selected=true]').focus();
    });
  }

  // ---- Draft: every change goes through setDraft, which keeps it across reloads ----
  function setDraft(layout) {
    st.draft = layout;
    st.layer = Math.min(st.layer, layout.layers.length - 1);
    try { CONFIGS.setDraft(store, layout); } catch (e) { status('Could not keep the changes in this browser: ' + e.message, 'err'); }
    renderAll();
  }
  // Replace the whole draft, with Undo back to what was there.
  function replaceDraft(layout, text) {
    const before = st.draft;
    setDraft(layout);
    status(text, 'ok', { label: 'Undo', run: () => { setDraft(before); status('Undone.', 'ok'); } });
  }
  // null when nothing is connected; {error} when the macros do not fit on the pad.
  function pending() {
    if (!st.pad) return null;
    try { return VIA.diffLayout(st.pad, st.draft, st.macroSize); } catch (e) { return { error: e.message }; }
  }

  // ---- Rendering ----
  function renderLayers() {
    const box = $('via-layers');
    box.textContent = '';
    for (let l = 0; l < st.draft.layers.length; l++) {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(l === st.layer));
      b.tabIndex = l === st.layer ? 0 : -1;
      b.textContent = 'Layer ' + (l + 1);
      b.addEventListener('click', () => { st.layer = l; renderAll(); });
      box.append(b);
    }
    $('via-layer-hint').textContent = st.layer === 0
      ? 'Layer 1 is what the pad does normally.'
      : 'Layer ' + (st.layer + 1) + ' works only while a layer key is used. Dashed keys do the same as on the layer below.';
  }

  function renderPad() {
    const pad = $('via-pad');
    const focused = pad.contains(document.activeElement) ? document.activeElement.dataset.i : null;
    pad.textContent = '';
    L.forEach((k, i) => {
      const c = code(st.layer, k);
      const eff = effective(st.layer, k);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'key';
      b.dataset.i = i;
      b.dataset.row = k.row;
      b.classList.toggle('trns', c === VIA.QK.TRNS);
      b.classList.toggle('layerkey', !!VIA.layerKey(eff.code));
      b.classList.toggle('changed', !onPad(st.layer, k));
      b.style.gridColumn = (k.x + 1) + ' / span ' + k.w;
      b.style.gridRow = k.y + 1;
      b.tabIndex = (st.sel ? st.sel === k : i === 0) ? 0 : -1; // roving tabindex: one tab stop for the pad
      b.setAttribute('aria-pressed', String(st.sel === k));
      const name = VIA.label(eff.code);
      const sub = c === VIA.QK.TRNS ? 'as on layer ' + (eff.from + 1) : VIA.combo(eff.code);
      b.setAttribute('aria-label', name + ', ' + sub + ', ' + ROWS[k.row] + (onPad(st.layer, k) ? '' : ', not on the pad yet'));
      const strong = document.createElement('span');
      strong.lang = 'de'; // German key names: lets the browser hyphenate "Unterstrichen" on narrow screens
      strong.textContent = name;
      const small = document.createElement('small');
      small.textContent = sub;
      b.append(strong, small);
      b.addEventListener('click', () => select(k));
      b.addEventListener('keydown', (e) => padKeys(e, k));
      pad.append(b);
    });
    if (focused !== null) pad.querySelector('[data-i="' + focused + '"]').focus();
  }

  // Arrow keys move between pad keys by their physical position; Esc deselects.
  function padKeys(e, k) {
    if (e.key === 'Escape' && st.sel) { e.preventDefault(); st.sel = null; renderAll(); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    let next;
    if (d[1]) next = L.find((o) => o.y === k.y + d[1] && o.x <= k.x && k.x < o.x + o.w);
    else {
      const row = L.filter((o) => o.y === k.y).sort((a, b) => a.x - b.x);
      next = row[row.indexOf(k) + d[0]];
    }
    if (next) $('via-pad').querySelector('[data-i="' + L.indexOf(next) + '"]').focus();
  }

  function renderPanel() {
    const k = st.sel;
    $('via-sel-empty').hidden = !!k;
    $('via-sel').hidden = !k;
    if (!k) return;
    const c = code(st.layer, k);
    const eff = effective(st.layer, k);
    $('via-sel-name').textContent = VIA.label(eff.code);
    $('via-sel-combo').textContent = c === VIA.QK.TRNS ? 'transparent: as on layer ' + (eff.from + 1) : VIA.combo(c);
    $('via-sel-where').textContent = where(k);
    $('via-trns').hidden = st.layer === 0;
    $('via-trns').textContent = 'Same as layer ' + st.layer + ' (transparent)';
    $('via-trns').disabled = c === VIA.QK.TRNS;
    $('via-clear').disabled = c === 0;
  }

  function renderTiles() {
    const macros = st.draft.macros;
    document.querySelectorAll('#via-cats [role=tab]').forEach((t) => {
      const on = t.dataset.cat === st.cat;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.hidden = t.dataset.cat === 'macros' && !macros.length;
    });
    $('via-cat-hint').textContent = (st.sel ? '' : 'First click a key on the pad. ') + HINTS[st.cat];
    $('via-combo').hidden = st.cat !== 'combo';
    $('via-tiles').hidden = st.cat === 'combo';
    $('via-macro-edit').hidden = st.cat !== 'macros';
    $('via-combo-save').disabled = !st.sel;
    const box = $('via-tiles');
    box.textContent = '';
    if (st.cat === 'combo') return;
    const current = st.sel ? code(st.layer, st.sel) : null;
    VIA.catalog(st.draft.layers.length, macros.length).filter((t) => t.cat === st.cat).forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tile';
      b.disabled = !st.sel;
      b.setAttribute('aria-pressed', String(t.code === current));
      const name = document.createElement('span');
      name.lang = 'de';
      name.textContent = t.label;
      const small = document.createElement('small');
      small.textContent = st.cat === 'macros' ? VIA.describeMacro(macros[t.code - VIA.QK.MACRO]) : VIA.combo(t.code);
      b.append(name, small);
      b.addEventListener('click', () => assign(t.code));
      box.append(b);
    });
  }

  // Built-in entry. Saved names are trimmed, so the leading space can never match one.
  const DEFAULT = ' default';
  const DEFAULT_LABEL = 'Word (default)';
  function renderConfigs() {
    const sel = $('via-config');
    const keep = sel.value;
    sel.textContent = '';
    sel.add(new Option('Choose a saved config…', ''));
    sel.add(new Option(DEFAULT_LABEL, DEFAULT));
    let names = [];
    try { names = CONFIGS.list(store); } catch (e) { status(e.message, 'err'); }
    names.forEach((n) => sel.add(new Option(n, n)));
    sel.value = keep === DEFAULT || names.includes(keep) ? keep : '';
    $('via-delete').disabled = !sel.value || sel.value === DEFAULT;
  }

  function renderApply() {
    const btn = $('via-apply');
    const d = pending();
    btn.disabled = !navigator.hid || (d && !d.error && !d.count);
    btn.textContent = !d ? 'Connect and apply to pad' : d.error ? 'Apply to pad' : d.count ? 'Apply to pad (' + d.count + ' change' + (d.count > 1 ? 's' : '') + ')' : 'Pad is up to date';
  }

  function renderAll() { renderLayers(); renderPad(); renderPanel(); renderTiles(); renderApply(); }

  function select(k) {
    st.sel = k;
    renderAll();
    status('');
  }

  function showWorkspace() {
    $('via-welcome').hidden = true;
    $('via-workspace').hidden = false;
    renderConfigs();
    renderAll();
  }

  // ---- Editing (draft only) ----
  function assign(c) {
    if (!st.sel) return;
    const k = st.sel; const layer = st.layer; const before = code(layer, k);
    if (c === before) return status('This key already does "' + VIA.label(c) + '".');
    const set = (v) => { const d = clone(st.draft); d.layers[layer][L.indexOf(k)] = v; setDraft(d); };
    set(c);
    $('via-pad').querySelector('[data-i="' + L.indexOf(k) + '"]').classList.add('flash');
    status(where(k, layer) + ' now does "' + VIA.label(c) + '" (' + VIA.combo(c) + '). Click "Apply to pad" to send it.', 'ok', {
      label: 'Undo',
      run: () => { set(before); status('Undone. The key does "' + VIA.label(before) + '" again.', 'ok'); },
    });
  }

  // ---- Pad: connect, apply, disconnect ----
  function write(layer, i, c) {
    return st.via.setKey(L[i].row, L[i].col, c, layer).then(() => st.via.getKey(L[i].row, L[i].col, layer)).then((back) => {
      st.pad.layers[layer][i] = back;
      if (back !== c) throw new Error('the pad did not keep the change');
    });
  }

  function disconnect() {
    st.via = null; st.pad = null; st.macroSize = 0;
    $('via-conn').textContent = 'Not connected';
    $('via-conn').classList.remove('on');
    $('via-boot').disabled = true;
    if ($('via-macro-dialog').open) $('via-macro-dialog').close();
    if (st.draft) renderAll();
  }

  // Reads the whole pad. Without a kept draft, the pad's contents become the draft.
  async function openPad(found) {
    const via = found || await VIA.Via.request();
    status('Reading the keys…');
    await via.open();
    const layers = Math.min(8, Math.max(1, await via.layerCount().catch(() => 1)));
    const pad = { layers: [], macros: [] };
    for (let l = 0; l < layers; l++) {
      const row = [];
      for (const k of L) row.push(await via.getKey(k.row, k.col, l));
      pad.layers.push(row);
    }
    const count = await via.macroCount().catch(() => 0);
    st.macroSize = count ? await via.macroSize() : 0;
    pad.macros = count && st.macroSize ? VIA.decodeMacros(await via.readMacros(st.macroSize), count) : [];
    st.via = via; st.pad = pad;
    $('via-conn').textContent = 'Connected';
    $('via-conn').classList.add('on');
    $('via-boot').disabled = false;
    if (!st.draft) setDraft(clone(pad));
    showWorkspace();
  }

  function connectFailed(e) {
    if (e.name === 'NotFoundError') status('No pad was chosen. Check that the macro pad is plugged in (normally, not in update mode), then try again.', 'warn');
    else status('Could not connect: ' + e.message + ' Unplug the pad, plug it in again and try again.', 'err');
  }

  // Plugged in, or already there when the page opens: connect without a click, keeping the tab and the focus.
  async function autoConnect() {
    try {
      while (st.busy) await new Promise((r) => setTimeout(r, 200));
      const via = !st.via && await VIA.Via.find();
      if (!via || st.via) return;
      await busy(() => openPad(via));
      if (st.via !== via) return; // a click on Connect was faster
      const d = pending();
      status('Pad found and connected.' + (d.count ? ' Your changes differ from the pad in ' + d.count + ' place(s). Click "Apply to pad" to send them.' : ''), 'ok');
      window.dispatchEvent(new Event('pad-found')); // tester.js
    } catch (e) { console.warn('[configurator]', e); connectFailed(e); }
  }

  function connect() {
    const btn = $('via-connect');
    return busy(async () => {
      btn.setAttribute('aria-busy', 'true'); btn.disabled = true;
      try {
        await openPad();
        const d = pending();
        status(d.count ? 'Connected. Your changes differ from the pad in ' + d.count + ' place(s). Click "Apply to pad" to send them.'
          : 'Connected. The pad does what you see. Click the key you want to change.', 'ok');
        $('via-pad').querySelector('button').focus();
      } catch (e) { connectFailed(e); } finally {
        btn.removeAttribute('aria-busy'); btn.disabled = !navigator.hid;
      }
    });
  }

  function apply() {
    return busy(async () => {
      if (!st.via) { try { await openPad(); } catch (e) { return connectFailed(e); } }
      const d = pending();
      if (d.error) return status(d.error, 'err');
      if (!d.count) { renderAll(); return status('The pad already does what you see. Nothing to send.', 'ok'); }
      try {
        for (const [l, i, c] of d.keys) { status('Writing… ' + where(L[i], l)); await write(l, i, c); }
        if (d.macroBuf) { status('Writing the macros…'); await st.via.writeMacros(d.macroBuf); st.pad.macros = VIA.decodeMacros(await st.via.readMacros(st.macroSize), st.pad.macros.length); }
      } catch (e) { return lost(e); }
      renderAll();
      status('Applied ' + d.count + ' change(s) to the pad.' + (d.skippedLayers ? ' The pad has fewer layers: ' + d.skippedLayers + ' layer(s) were left out.' : ''), 'ok');
    });
  }

  // ---- Saved configs ----
  function saveConfig() {
    const chosen = $('via-config').value;
    const name = $('via-name').value.trim() || (chosen === DEFAULT ? '' : chosen);
    try { CONFIGS.save(store, name, st.draft); } catch (e) { return status(e.message, 'err'); }
    renderConfigs();
    $('via-config').value = name.trim();
    $('via-delete').disabled = false;
    $('via-name').value = '';
    status('Saved as "' + name + '". Choose it under "Saved configs" to use it again.', 'ok');
  }
  function loadConfig(name) {
    const builtIn = name === DEFAULT;
    $('via-delete').disabled = !name || builtIn;
    if (!name) return;
    let lay;
    try { lay = builtIn ? VIA.defaultLayout(st.pad?.layers.length, st.pad?.macros.length) : CONFIGS.load(store, name); } catch (e) { return status(e.message, 'err'); }
    replaceDraft(lay, 'Opened "' + (builtIn ? DEFAULT_LABEL : name) + '". ' + (st.pad ? 'Click "Apply to pad" to send it.' : 'Connect the pad to apply it.'));
  }
  function deleteConfig() {
    const name = $('via-config').value;
    if (!name) return;
    let lay;
    try { lay = CONFIGS.load(store, name); CONFIGS.remove(store, name); } catch (e) { return status(e.message, 'err'); }
    renderConfigs();
    status('Deleted "' + name + '".', 'ok', { label: 'Undo', run: () => { CONFIGS.save(store, name, lay); renderConfigs(); status('Restored "' + name + '".', 'ok'); } });
  }

  // ---- Export / import files ----
  function exportFile() {
    const json = JSON.stringify(VIA.exportLayout(st.draft.layers, st.draft.macros), null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = 'ck-macropad-layout.json';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    status('Saved "' + a.download + '" to your Downloads folder. Load it again with "Load layout file".', 'ok');
  }

  async function importFile(file) {
    if (!file) return;
    let lay;
    try { lay = VIA.parseLayout(JSON.parse(await file.text())); } catch (e) {
      return status('Cannot use "' + file.name + '": ' + (e instanceof SyntaxError ? 'it is not a layout file.' : e.message), 'err');
    }
    replaceDraft(lay, 'Loaded "' + file.name + '". ' + (st.pad ? 'Click "Apply to pad" to send it.' : 'Connect the pad to apply it.'));
  }

  // ---- Macro editor (dialog), edits the draft's macros ----
  const mods = (prefix) => ['ctrl', 'shift', 'alt', 'gui'].filter((m) => $(prefix + m) && $(prefix + m).checked);
  function renderMacroDialog() {
    const which = +$('mac-which').value;
    [...$('mac-which').options].forEach((o, i) => { o.textContent = 'Makro ' + (i + 1) + ': ' + VIA.describeMacro(st.edit[i]); });
    const list = $('mac-steps');
    list.textContent = '';
    st.edit[which].forEach((s, i) => {
      const li = document.createElement('li');
      const t = document.createElement('span');
      t.textContent = VIA.describeMacro([s]);
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'ghost small'; rm.textContent = 'Remove';
      rm.setAttribute('aria-label', 'Remove step ' + (i + 1) + ': ' + t.textContent);
      rm.addEventListener('click', () => { st.edit[which].splice(i, 1); renderMacroDialog(); $('mac-add-key').focus(); });
      li.append(t, rm);
      list.append(li);
    });
    if (!st.edit[which].length) { const li = document.createElement('li'); li.className = 'hint'; li.textContent = 'No steps yet. Add a key below.'; list.append(li); }
    const used = st.edit.reduce((n, m) => n + VIA.encodeMacro(m).length + 1, 0);
    const tooLong = st.macroSize && used > st.macroSize;
    $('mac-size').textContent = st.macroSize ? 'Space used on the pad: ' + used + ' of ' + st.macroSize + ' bytes.'
      : 'Space used: ' + used + ' bytes. The pad checks the size when you apply.';
    $('mac-err').textContent = tooLong ? 'The macros are too long. Remove some steps.' : '';
    $('mac-save').disabled = tooLong;
  }
  function openMacros() {
    st.edit = clone(st.draft.macros);
    const sel = $('mac-which');
    sel.textContent = '';
    st.edit.forEach((_, i) => sel.add(new Option('', i)));
    renderMacroDialog();
    $('via-macro-dialog').showModal();
  }
  function saveMacros() {
    setDraft({ layers: st.draft.layers, macros: st.edit });
    $('via-macro-dialog').close();
    status('Macros changed. Click "Apply to pad" to send them.', 'ok');
  }

  // ---- Wiring ----
  VIA.KEYS.forEach(([l]) => { $('via-key').add(new Option(l, l)); $('mac-key').add(new Option(l, l)); });
  st.draft = CONFIGS.getDraft(store);
  $('via-connect').addEventListener('click', connect);
  $('via-offline').addEventListener('click', () => { if (!st.draft) setDraft(VIA.defaultLayout()); showWorkspace(); status('Your changes stay here until you click "Apply to pad".'); });
  $('via-apply').addEventListener('click', apply);
  $('via-config').addEventListener('change', (e) => loadConfig(e.target.value));
  $('via-save').addEventListener('click', saveConfig);
  $('via-delete').addEventListener('click', deleteConfig);
  $('via-cats').addEventListener('click', (e) => { const t = e.target.closest('[role=tab]'); if (t) { st.cat = t.dataset.cat; renderTiles(); } });
  tablistKeys($('via-cats'));
  tablistKeys($('via-layers'));
  $('via-combo-save').addEventListener('click', () => assign(VIA.encode({ mods: mods('via-'), key: $('via-key').value })));
  $('via-trns').addEventListener('click', () => assign(VIA.QK.TRNS));
  $('via-clear').addEventListener('click', () => assign(0));
  $('via-export').addEventListener('click', exportFile);
  $('via-import').addEventListener('change', (e) => { importFile(e.target.files[0]); e.target.value = ''; });
  $('via-macro-edit').addEventListener('click', openMacros);
  $('mac-which').addEventListener('change', renderMacroDialog);
  $('mac-add-key').addEventListener('click', () => { st.edit[+$('mac-which').value].push({ type: 'tap', mods: mods('mac-'), key: $('mac-key').value }); renderMacroDialog(); });
  $('mac-add-wait').addEventListener('click', () => {
    const ms = Math.min(9999, Math.max(10, Math.round(+$('mac-ms').value || 100)));
    st.edit[+$('mac-which').value].push({ type: 'wait', ms }); renderMacroDialog();
  });
  $('mac-save').addEventListener('click', saveMacros);
  $('via-boot').addEventListener('click', () => busy(async () => {
    if (!st.via) return;
    await st.via.bootloader();
    disconnect();
    status('The pad is now in update mode (a drive called RPI-RP2 appears). Continue with "Update firmware".', 'ok');
    location.hash = '#firmware';
  }));
  // Shared with the "Test keys" tab (tester.js): one connection for both tabs.
  st.connect = () => busy(openPad).finally(() => status(''));
  st.disconnect = disconnect;
  window.__configurator = st;
  if (!window.isSecureContext || !navigator.hid) {
    $('via-connect').disabled = true;
    status('Sending changes to the pad needs Chrome, Edge or the desktop app, with the page opened over https or localhost. You can still edit and save configs.', 'warn');
    return;
  }
  navigator.hid.addEventListener('connect', autoConnect);
  autoConnect();
  navigator.hid.addEventListener('disconnect', (e) => {
    if (st.via && e.device === st.via.device) { disconnect(); status('The pad was unplugged. Your changes are still here. Plug it in again to continue.', 'warn'); }
  });
})();
