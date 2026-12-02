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
