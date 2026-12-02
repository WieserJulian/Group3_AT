// UI + route selection for the firmware flasher. Plain JS, no dependencies.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const state = { bytes: null, fileName: null, parsed: null, busy: false };
  const secure = window.isSecureContext;

  class UserError extends Error {}

  // ---- Routes, in order of preference (first available one is the default) ----
  const ROUTES = {
    fsa: {
      label: 'Install to the RPI-RP2 drive',
      available: secure && typeof window.showDirectoryPicker === 'function',
      missing: 'Needs Chrome or Edge on a desktop computer.',
      steps: 'A window opens: choose the <strong>RPI-RP2</strong> drive, then click <strong>Allow</strong> / <strong>Save changes</strong>.',
      run: flashViaDrive,
    },
    webusb: {
      label: 'Install over USB (WebUSB)',
      available: secure && !!navigator.usb,
      missing: 'Needs Chrome or Edge. On Windows a one-time driver is also needed (see README).',
      steps: 'A window opens: choose <strong>RP2 Boot</strong> and click <strong>Connect</strong>.',
      run: flashViaWebUSB,
    },
    download: {
      label: 'Download the file',
      available: true,
      missing: '',
      steps: 'Then drag the downloaded file onto the <strong>RPI-RP2</strong> drive. The drive disappears when it is done.',
      run: downloadFile,
    },
  };
  const ORDER = ['fsa', 'webusb', 'download'];
  const available = ORDER.filter((k) => ROUTES[k].available);
  const best = available[0];
  window.__flasher = { available, best }; // for tests / debugging
  document.documentElement.dataset.routes = available.join(',');

  // ---- Status helpers ----
  function setStatus(el, text, kind) {
    el.className = 'status' + (kind ? ' ' + kind : '');
    el.textContent = '';
    if (Array.isArray(text)) text.forEach((t, i) => { if (i) el.appendChild(document.createElement('br')); el.appendChild(document.createTextNode(t)); });
    else el.textContent = text || '';
  }
  const fileStatus = (t, k) => setStatus($('file-status'), t, k);
  const flashStatus = (t, k) => setStatus($('flash-status'), t, k);
  function progress(fraction, label) {
    $('progress-wrap').hidden = fraction === null;
    if (fraction === null) return;
    $('progress').value = fraction;
    $('progress-label').textContent = `${label || ''} ${Math.round(fraction * 100)}%`.trim();
  }
  function setBusy(busy) {
    state.busy = busy;
    document.querySelectorAll('button[data-route]').forEach((b) => { b.disabled = busy || !state.parsed || !state.parsed.ok; });
  }

  // ---- Firmware selection ----
  function loadBytes(bytes, fileName) {
    state.bytes = bytes; state.fileName = fileName;
    state.parsed = UF2.parse(bytes);
    const p = state.parsed;
    if (!p.ok) {
      fileStatus(['Cannot use "' + fileName + '":', ...p.errors.slice(0, 3)], 'err');
    } else {
      const kb = Math.round(p.info.size / 1024);
      const lines = [`Ready: "${fileName}" (${kb} KB, ${p.info.numBlocks} blocks, for Raspberry Pi Pico / RP2040).`, ...p.warnings];
      fileStatus(lines, p.warnings.length ? 'warn' : 'ok');
    }
    flashStatus('');
    progress(null);
    setBusy(false);
  }

  async function loadBundled(entry) {
    fileStatus('Loading ' + entry.name + '…');
    try {
      const r = await fetch('firmware/' + entry.file);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      loadBytes(new Uint8Array(await r.arrayBuffer()), entry.file);
    } catch (e) {
      state.parsed = null; setBusy(false);
      fileStatus('Could not load the bundled firmware (' + e.message + '). You can still pick your own file.', 'err');
    }
  }

  async function initFirmwareList() {
    const list = $('firmware-list');
    let entries = [];
    try {
      const r = await fetch('firmware/firmware.json');
      if (!r.ok) throw new Error('HTTP ' + r.status);
      entries = await r.json();
    } catch (e) {
      list.textContent = 'No bundled firmware found. Pick your own .uf2 file below.';
      return;
    }
    entries.forEach((entry, i) => {
      const label = document.createElement('label');
      label.className = 'choice';
      const input = document.createElement('input');
      input.type = 'radio'; input.name = 'fw'; input.value = entry.file;
      input.addEventListener('change', () => { $('file-input').value = ''; loadBundled(entry); });
      const text = document.createElement('span');
      text.textContent = entry.name;
      const small = document.createElement('small');
      small.textContent = entry.description || entry.file;
      text.appendChild(small);
      label.append(input, text);
      list.appendChild(label);
      if (i === 0) { input.checked = true; loadBundled(entry); }
    });
  }

  async function onUserFile(file) {
    if (!file) return;
    document.querySelectorAll('input[name=fw]').forEach((r) => { r.checked = false; });
    if (file.size > 16 * 1024 * 1024 * 2) { // a full 16 MB image is ~32 MB as UF2
      state.parsed = null; setBusy(false);
      return fileStatus('"' + file.name + '" is too big to be RP2040 firmware.', 'err');
    }
    loadBytes(new Uint8Array(await file.arrayBuffer()), file.name);
  }

  // ---- Route: File System Access API (write the UF2 onto the RPI-RP2 drive) ----
  async function flashViaDrive() {
    let dir;
    try {
      dir = await window.showDirectoryPicker({ id: 'rpi-rp2', mode: 'readwrite' });
    } catch (e) {
      if (e.name === 'AbortError') return flashStatus('Cancelled. Nothing was changed.', 'warn');
      throw e;
    }
    // The bootrom's drive always contains INFO_UF2.TXT with "Board-ID: RPI-RP2".
    let isPico = false;
    for await (const [name, handle] of dir.entries()) {
      if (handle.kind === 'file' && name.toUpperCase() === 'INFO_UF2.TXT') {
        isPico = /Board-ID:\s*RPI-RP2/i.test(await (await handle.getFile()).text());
      }
    }
    if (!isPico) throw new UserError('That is not the RPI-RP2 drive. Check step 2, then choose the drive called RPI-RP2.');
    const perm = dir.queryPermission ? await dir.queryPermission({ mode: 'readwrite' }) : 'granted';
    if (perm !== 'granted' && (await dir.requestPermission({ mode: 'readwrite' })) !== 'granted') {
      throw new UserError('The browser was not allowed to save to the drive.');
    }

    const fh = await dir.getFileHandle('FIRMWARE.UF2', { create: true });
    const w = await fh.createWritable();
    const CHUNK = 64 * 512;
    for (let off = 0; off < state.bytes.length; off += CHUNK) {
      await w.write(state.bytes.subarray(off, off + CHUNK));
      progress(Math.min(1, (off + CHUNK) / state.bytes.length), 'Copying');
    }
    try {
      await w.close();
    } catch (e) {
      // The Pico restarts as soon as it has every block, so the drive may vanish before the
      // browser finishes closing the file. All data was already written at this point.
      return flashStatus('The file was copied, then the drive disappeared. This usually means it worked: unplug and re-plug the keyboard and try typing.', 'warn');
    }
    flashStatus('Done! The keyboard restarts by itself within a few seconds. The RPI-RP2 drive will disappear; that is normal.', 'ok');
  }

  // ---- Route: WebUSB PICOBOOT ----
  function usbHelp(e) {
    const ua = navigator.userAgent;
    if (/Windows/.test(ua)) {
      return 'Could not open the Pico over USB (' + e.message + '). On Windows this needs a one-time WinUSB driver for "RP2 Boot (Interface 1)" (installed with Zadig). Easier: use "Install to the RPI-RP2 drive" or "Download the file".';
    }
    if (/Linux|CrOS|Android/.test(ua)) {
      return 'Could not open the Pico over USB (' + e.message + '). On Linux a udev rule is needed for USB access (see README). Easier: use "Install to the RPI-RP2 drive" or "Download the file".';
    }
    return 'Could not open the Pico over USB (' + e.message + '). Try another way below.';
  }

  async function flashViaWebUSB() {
    if (state.parsed.info.target !== 'flash') throw new UserError('USB install only supports normal firmware. Use the drive or download method.');
    let pb;
    try {
      pb = await PicobootUSB.Picoboot.request();
    } catch (e) {
      if (e.name === 'NotFoundError') return flashStatus('No device chosen. Is the keyboard in BOOTSEL mode (step 2)?', 'warn');
      throw e;
    }
    try { await pb.open(); } catch (e) { throw new UserError(usbHelp(e)); }
    progress(0, 'Writing');
    await pb.flash(UF2.toSectors(state.parsed.pages), progress);
    flashStatus('Done! The firmware was written and checked. The keyboard is restarting.', 'ok');
  }

  // ---- Route: plain download (always works) ----
  function downloadFile() {
    const blob = new Blob([state.bytes], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = state.fileName || 'firmware.uf2';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    flashStatus('Downloaded "' + a.download + '". Now open your Downloads folder and drag this file onto the RPI-RP2 drive. When the drive disappears, the keyboard is updated.', 'ok');
  }

  async function runRoute(key) {
    if (state.busy || !state.parsed || !state.parsed.ok) return;
    setBusy(true);
    flashStatus('Working… do not unplug the keyboard.');
    progress(null);
    try {
      await ROUTES[key].run();
    } catch (e) {
      console.warn('[flasher]', key, e);
      const others = available.filter((k) => k !== key).map((k) => '"' + ROUTES[k].label + '"');
      const msg = e instanceof UserError ? e.message : 'Something went wrong: ' + (e.message || e.name);
      flashStatus([msg, others.length ? 'You can try: ' + others.join(' or ') + ' (under "Other ways to install").' : ''], 'err');
    } finally {
      setBusy(false);
    }
  }

  // ---- Build the UI ----
  function init() {
    $('insecure').hidden = secure;
    $('detected').textContent = ORDER.map((k) => ROUTES[k].label + ': ' + (ROUTES[k].available ? 'yes' : 'no')).join(' · ');

    const main = $('flash-btn');
    main.textContent = ROUTES[best].label;
    main.dataset.route = best;
    main.addEventListener('click', () => runRoute(best));
    $('route-steps').innerHTML = ROUTES[best].steps;
    $('route-hint').textContent = best === 'download'
      ? 'This browser cannot write to the keyboard directly, so you will copy the file yourself.'
      : 'Best method for this browser:';

    const others = $('other-routes');
    ORDER.filter((k) => k !== best).forEach((k) => {
      const r = ROUTES[k];
      const wrap = document.createElement('div');
      if (r.available) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = r.label; b.dataset.route = k; b.disabled = true;
        b.addEventListener('click', () => runRoute(k));
        const p = document.createElement('p'); p.innerHTML = r.steps;
        wrap.append(b, p);
      } else {
        const p = document.createElement('p');
        p.textContent = r.label + ' – not available here. ' + r.missing;
        wrap.append(p);
      }
      others.appendChild(wrap);
    });

    $('file-input').addEventListener('change', (e) => onUserFile(e.target.files[0]));
    const drop = $('drop');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); onUserFile(e.dataTransfer.files[0]); });

    initFirmwareList();
  }

  init();
})();


// ---- Section tabs: #configure (default) and #firmware. Other hashes (e.g. #main) keep the current view. ----
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  function route(focus) {
    const h = location.hash;
    if (h !== '#firmware' && h !== '#configure' && h !== '') return;
    const fw = h === '#firmware';
    $('configure').hidden = fw;
    $('firmware-view').hidden = !fw;
    $('tab-configure')[fw ? 'removeAttribute' : 'setAttribute']('aria-current', 'page');
    $('tab-firmware')[fw ? 'setAttribute' : 'removeAttribute']('aria-current', 'page');
    if (focus) $(fw ? 'firmware' : 'configure').focus();
  }
  window.addEventListener('hashchange', () => route(true));
  route(false);
})();

// ---- Macro pad configurator: Oryx-style editor, live over VIA/WebHID (see via.js) ----
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ROWS = ['top row', 'middle row', 'bottom row'];
  const L = VIA.LAYOUT;
  const st = { via: null, busy: false, layers: 1, layer: 0, codes: [], sel: null, cat: 'shortcuts', macros: [], macroSize: 0, edit: null };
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
  const code = (layer, k) => st.codes[layer][L.indexOf(k)];
  // What the key really does on this layer: transparent keys fall through to the layers below.
  function effective(layer, k) {
    for (let l = layer; l >= 0; l--) if (code(l, k) !== VIA.QK.TRNS) return { code: code(l, k), from: l };
    return { code: 0, from: 0 };
  }
  const where = (k, layer = st.layer) => 'Layer ' + (layer + 1) + ', ' + ROWS[k.row] + ', key ' + (k.x + 1);
  async function busy(fn) {
    if (st.busy) return;
    st.busy = true;
    document.body.setAttribute('aria-busy', 'true');
    try { await fn(); } finally { st.busy = false; document.body.removeAttribute('aria-busy'); }
  }
  function lost(e) {
    console.warn('[configurator]', e);
    disconnect();
    status('Lost contact with the pad (' + e.message + '). Unplug it, plug it in again and click "Connect".', 'err');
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

  // ---- Rendering ----
  function renderLayers() {
    const box = $('via-layers');
    box.textContent = '';
    for (let l = 0; l < st.layers; l++) {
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
      b.style.gridColumn = (k.x + 1) + ' / span ' + k.w;
      b.style.gridRow = k.y + 1;
      b.tabIndex = (st.sel ? st.sel === k : i === 0) ? 0 : -1; // roving tabindex: one tab stop for the pad
      b.setAttribute('aria-pressed', String(st.sel === k));
      const name = VIA.label(eff.code);
      const sub = c === VIA.QK.TRNS ? 'as on layer ' + (eff.from + 1) : VIA.combo(eff.code);
      b.setAttribute('aria-label', name + ', ' + sub + ', ' + ROWS[k.row]);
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
    document.querySelectorAll('#via-cats [role=tab]').forEach((t) => {
      const on = t.dataset.cat === st.cat;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.hidden = t.dataset.cat === 'macros' && !st.macros.length;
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
    VIA.catalog(st.layers, st.macros.length).filter((t) => t.cat === st.cat).forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tile';
      b.disabled = !st.sel;
      b.setAttribute('aria-pressed', String(t.code === current));
      const name = document.createElement('span');
      name.lang = 'de';
      name.textContent = t.label;
      const small = document.createElement('small');
      small.textContent = st.cat === 'macros' ? VIA.describeMacro(st.macros[t.code - VIA.QK.MACRO]) : VIA.combo(t.code);
      b.append(name, small);
      b.addEventListener('click', () => assign(t.code));
      box.append(b);
    });
  }

  function renderAll() { renderLayers(); renderPad(); renderPanel(); renderTiles(); }

  function select(k) {
    st.sel = k;
    renderAll();
    status('');
  }

  // ---- Writing keys ----
  async function write(layer, k, c) {
    await st.via.setKey(k.row, k.col, c, layer);
    const back = await st.via.getKey(k.row, k.col, layer);
    st.codes[layer][L.indexOf(k)] = back;
    if (back !== c) throw new Error('the pad did not keep the change');
  }

  function assign(c) {
    if (!st.via || !st.sel) return;
    const k = st.sel; const layer = st.layer; const before = code(layer, k);
    if (c === before) return status('This key already does "' + VIA.label(c) + '".');
    return busy(async () => {
      try { await write(layer, k, c); } catch (e) { return lost(e); }
      renderAll();
      $('via-pad').querySelector('[data-i="' + L.indexOf(k) + '"]').classList.add('flash');
      status('Saved. ' + where(k, layer) + ' now does "' + VIA.label(c) + '" (' + VIA.combo(c) + ').', 'ok', {
        label: 'Undo',
        run: () => busy(async () => {
          try { await write(layer, k, before); } catch (e) { return lost(e); }
          renderAll();
          status('Undone. The key does "' + VIA.label(before) + '" again.', 'ok');
        }),
      });
    });
  }

  // ---- Connect / disconnect ----
  function disconnect() {
    st.via = null; st.sel = null;
    $('via-conn').textContent = 'Not connected';
    $('via-conn').classList.remove('on');
    $('via-welcome').hidden = false;
    $('via-workspace').hidden = true;
    $('via-boot').disabled = true;
    if ($('via-macro-dialog').open) $('via-macro-dialog').close();
  }

  function connect() {
    const btn = $('via-connect');
    return busy(async () => {
      btn.setAttribute('aria-busy', 'true'); btn.disabled = true;
      try {
        const via = await VIA.Via.request();
        status('Reading the keys…');
        await via.open();
        st.layers = Math.min(8, Math.max(1, await via.layerCount().catch(() => 1)));
        st.codes = [];
        for (let l = 0; l < st.layers; l++) {
          const row = [];
          for (const k of L) row.push(await via.getKey(k.row, k.col, l));
          st.codes.push(row);
        }
        const count = await via.macroCount().catch(() => 0);
        st.macroSize = count ? await via.macroSize() : 0;
        st.macros = count && st.macroSize ? VIA.decodeMacros(await via.readMacros(st.macroSize), count) : [];
        st.via = via; st.layer = 0; st.sel = null;
        $('via-conn').textContent = 'Connected';
        $('via-conn').classList.add('on');
        $('via-welcome').hidden = true;
        $('via-workspace').hidden = false;
        $('via-boot').disabled = false;
        renderAll();
        status('Connected. Click the key you want to change.', 'ok');
        $('via-pad').querySelector('button').focus();
      } catch (e) {
        if (e.name === 'NotFoundError') status('No pad was chosen. Check that the macro pad is plugged in (normally, not in update mode), then try again.', 'warn');
        else status('Could not connect: ' + e.message + ' Unplug the pad, plug it in again and try again.', 'err');
      } finally {
        btn.removeAttribute('aria-busy'); btn.disabled = false;
      }
    });
  }

  // ---- Export / import ----
  function exportFile() {
    const json = JSON.stringify(VIA.exportLayout(st.codes, st.macros), null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = 'h3a-macropad-layout.json';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    status('Saved "' + a.download + '" to your Downloads folder. Load it again with "Load layout file".', 'ok');
  }

  async function importFile(file) {
    if (!file || !st.via) return;
    let lay;
    try { lay = VIA.parseLayout(JSON.parse(await file.text())); } catch (e) {
      return status('Cannot use "' + file.name + '": ' + (e instanceof SyntaxError ? 'it is not a layout file.' : e.message), 'err');
    }
    const changes = [];
    lay.layers.slice(0, st.layers).forEach((row, l) => row.forEach((c, i) => { if (c !== st.codes[l][i]) changes.push([l, L[i], c]); }));
    const macros = st.macros.map((m, i) => lay.macros[i] || []);
    let macroBuf = null;
    if (st.macros.length && JSON.stringify(macros) !== JSON.stringify(st.macros)) {
      try { macroBuf = VIA.encodeMacros(macros, st.macroSize); } catch (e) { return status(e.message, 'err'); }
    }
    if (!changes.length && !macroBuf) return status('"' + file.name + '" is the same as what is on the pad. Nothing to do.', 'ok');
    const extra = lay.layers.length > st.layers ? ' Layers above ' + st.layers + ' in the file are skipped.' : '';
    status('"' + file.name + '" changes ' + changes.length + ' key(s)' + (macroBuf ? ' and the macros' : '') + '.' + extra, 'warn', {
      label: 'Apply to the pad',
      run: () => busy(async () => {
        try {
          for (const [l, k, c] of changes) { status('Writing… ' + where(k, l)); await write(l, k, c); }
          if (macroBuf) { await st.via.writeMacros(macroBuf); st.macros = VIA.decodeMacros(await st.via.readMacros(st.macroSize), st.macros.length); }
        } catch (e) { return lost(e); }
        renderAll();
        status('Loaded "' + file.name + '" onto the pad.', 'ok');
      }),
    });
  }

  // ---- Macro editor (dialog) ----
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
    $('mac-size').textContent = 'Space used on the pad: ' + used + ' of ' + st.macroSize + ' bytes.';
    $('mac-err').textContent = used > st.macroSize ? 'The macros are too long. Remove some steps.' : '';
    $('mac-save').disabled = used > st.macroSize;
  }
  function openMacros() {
    st.edit = st.macros.map((m) => m.map((s) => ({ ...s, mods: s.mods && [...s.mods] })));
    const sel = $('mac-which');
    sel.textContent = '';
    st.edit.forEach((_, i) => sel.add(new Option('', i)));
    renderMacroDialog();
    $('via-macro-dialog').showModal();
  }
  function saveMacros() {
    let buf;
    try { buf = VIA.encodeMacros(st.edit, st.macroSize); } catch (e) { $('mac-err').textContent = e.message; return; }
    const btn = $('mac-save');
    return busy(async () => {
      btn.setAttribute('aria-busy', 'true'); btn.disabled = true; btn.textContent = 'Saving…';
      try {
        await st.via.writeMacros(buf);
        st.macros = VIA.decodeMacros(await st.via.readMacros(st.macroSize), st.macros.length);
        $('via-macro-dialog').close();
        renderTiles();
        status('Macros saved on the pad.', 'ok');
      } catch (e) { $('via-macro-dialog').close(); lost(e); } finally {
        btn.removeAttribute('aria-busy'); btn.disabled = false; btn.textContent = 'Save macros to the pad';
      }
    });
  }

  // ---- Wiring ----
  if (!window.isSecureContext || !navigator.hid) {
    $('via-connect').disabled = true;
    status('Changing keys needs Chrome or Edge on a computer, with the page opened over https or localhost.', 'warn');
    return;
  }
  VIA.KEYS.forEach(([l]) => { $('via-key').add(new Option(l, l)); $('mac-key').add(new Option(l, l)); });
  $('via-connect').addEventListener('click', connect);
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
  if (navigator.hid.addEventListener) navigator.hid.addEventListener('disconnect', (e) => {
    if (st.via && e.device === st.via.device) { disconnect(); status('The pad was unplugged. Plug it in and click "Connect" again.', 'warn'); }
  });
  window.__configurator = st; // for tests / debugging
})();
