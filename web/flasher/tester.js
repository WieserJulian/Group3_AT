// ---- "Test keys" tab: logs what the computer receives (keydown/keyup) and what the pad's switches do (VIA matrix) ----
// The connection is shared with configurator.js. The log lives only in the table on the page.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cfg = window.__configurator;
  const MAX_ROWS = 500;
  const POLL_MS = 15; // the firmware debounces for 20 ms, so no press is shorter than that
  const MOD_KEYS = ['Control', 'Shift', 'Alt', 'Meta'];
  let paused = false;
  let polling = false;
  let matrix = [0, 0, 0];
  let computerKeys = 0; // key presses since the pad last showed a switch
  const held = new Map(); // e.code or "row,col" -> time of the press
  const tested = new Set();

  const active = () => !$('test').hidden && !paused;
  const pos = (s) => s.row + ',' + s.col;

  function status(text, kind) {
    $('test-status').className = 'status' + (kind ? ' ' + kind : '');
    $('test-status').textContent = text;
  }

  function log(from, down, key, id) {
    const now = performance.now();
    const start = held.get(id);
    if (down) held.set(id, now); else held.delete(id);
    const d = new Date();
    const time = d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0');
    const row = document.createElement('tr');
    const text = key + (!down && start !== undefined ? ', held ' + Math.round(now - start) + ' ms' : '');
    [time, from, down ? 'pressed' : 'released', text].forEach((t) => { row.insertCell().textContent = t; });
    $('test-log').prepend(row);
    while ($('test-log').rows.length > MAX_ROWS) $('test-log').lastElementChild.remove();
    $('test-empty').hidden = true;
  }

  // ---- Computer ----
  function onKey(e) {
    if (!active()) return;
    const plain = !e.ctrlKey && !e.altKey && !e.metaKey;
    // Keep the page usable without a mouse: Tab moves the focus, Enter / Space work the focused button or link.
    const control = e.target.closest && e.target.closest('button, a');
    if (!(plain && (e.key === 'Tab' || (control && (e.key === 'Enter' || e.key === ' '))))) e.preventDefault();
    if (e.repeat) return;
    // Pressed before logging started, e.g. the Enter that clicked Clear. (Windows sends no keydown for PrintScreen.)
    if (e.type === 'keyup' && !held.has(e.code || e.key) && e.key !== 'PrintScreen') return;
    const mods = MOD_KEYS.includes(e.key) ? [] : [e.ctrlKey && 'Strg', e.shiftKey && 'Umschalt', e.altKey && 'Alt', e.metaKey && 'Win'].filter(Boolean);
    log('Computer', e.type === 'keydown', [...mods, e.key === ' ' ? 'Leertaste' : e.key].join('+') + ' (' + (e.code || 'no code') + ')', e.code || e.key);
    if (e.type === 'keydown' && cfg.via && !tested.size && ++computerKeys === 5) {
      status('No switch seen on the pad yet. If you did press keys on the pad, its firmware is too old for this test: install the current one under "Update firmware".', 'warn');
    }
  }

  // ---- Pad ----
  function renderPad() {
    $('test-connect').hidden = !!cfg.via;
    $('test-pad-wrap').hidden = !cfg.via;
    if (!cfg.via) return;
    $('test-pad').textContent = '';
    VIA.LAYOUT.forEach((k, i) => {
      const el = document.createElement('div');
      const down = !!(matrix[k.row] >> k.col & 1);
      el.className = 'key' + (down ? ' down' : '') + (tested.has(pos(k)) ? ' tested' : '');
      el.dataset.row = k.row;
      el.style.gridColumn = (k.x + 1) + ' / span ' + k.w;
      el.style.gridRow = k.y + 1;
      const name = document.createElement('span');
      name.lang = 'de';
      name.textContent = VIA.label(cfg.pad.layers[0][i]);
      const small = document.createElement('small');
      small.textContent = down ? 'pressed' : tested.has(pos(k)) ? 'works' : 'not tested';
      el.append(name, small);
      $('test-pad').append(el);
    });
    $('test-count').textContent = tested.size + ' of ' + VIA.LAYOUT.length + ' keys tested. Names are from layer 1.';
  }

  function onMatrix(now) {
    const changes = VIA.matrixDiff(matrix, now);
    if (!changes.length) return;
    matrix = now;
    for (const c of changes) {
      const i = VIA.LAYOUT.findIndex((k) => pos(k) === pos(c));
      if (i >= 0) tested.add(pos(c));
      log('Pad', c.down, 'row ' + (c.row + 1) + ', column ' + (c.col + 1) + ': ' + (i < 0 ? 'no key here, check the wiring' : VIA.label(cfg.pad.layers[0][i])), pos(c));
    }
    renderPad();
  }

  function lost(reason) {
    if ($('test-pad-wrap').hidden) return; // already reported
    if (cfg.via) cfg.disconnect();
    status('Lost contact with the pad (' + reason + '). Plug it in again. If it is not found, click "Connect to the macro pad".', 'err');
    release();
    renderPad();
  }

  async function poll() {
    const via = cfg.via;
    if (polling || !via) return;
    polling = true;
    try {
      while (active() && cfg.via === via) {
        if (!cfg.busy) {
          const now = await via.matrix();
          if (active() && cfg.via === via) onMatrix(now);
        }
        await new Promise((r) => setTimeout(r, POLL_MS));
      }
      if (active() && !cfg.via) lost('it was unplugged');
    } catch (e) {
      console.warn('[tester]', e);
      if (cfg.via && cfg.via !== via) { /* an old request failed after a reconnect: the new connection is fine */ }
      else if (via.protocol < 12) status(e.message + ' Install the current one under "Update firmware".', 'warn');
      else lost(e.message);
    } finally { polling = false; }
    if (cfg.via && cfg.via !== via) update();
  }

  function connected() {
    tested.clear(); computerKeys = 0;
    status('Connected. Press each key on the pad once.', 'ok');
  }

  async function connect() {
    $('test-connect').disabled = true;
    status('Connecting…');
    try {
      await cfg.connect();
      if (!cfg.via) return status('The pad is busy. Try again in a moment.', 'warn');
      connected();
      $('test').focus(); // so a pad key that sends Enter does not click a button
    } catch (e) {
      if (e.name === 'NotFoundError') status('No pad was chosen. Check that the macro pad is plugged in (normally, not in update mode), then try again.', 'warn');
      else status('Could not connect: ' + e.message, 'err');
    } finally {
      $('test-connect').disabled = false;
      if (!cfg.via) $('test-connect').focus();
    }
    update();
  }

  // ---- Start / stop ----
  function release() { held.clear(); matrix = [0, 0, 0]; }
  function update() {
    if (!active()) release();
    renderPad();
    if (active()) poll();
  }

  function save() {
    const lines = [...$('test-log').rows].reverse().map((r) => [...r.cells].map((c) => c.textContent).join('\t'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/plain' }));
    a.download = 'h3a-key-log.txt';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    status('Saved "' + a.download + '" to your Downloads folder.', 'ok');
  }

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  // Key releases are not received while another window is in front.
  window.addEventListener('blur', () => { for (const id of held.keys()) if (!id.includes(',')) held.delete(id); });
  window.addEventListener('hashchange', () => {
    if (!paused && navigator.hid) { status(''); computerKeys = 0; } // the pad may have changed while the tab was closed
    update();
  });
  window.addEventListener('pad-found', () => { connected(); update(); });
  // After configurator.js has handled it; also while paused, when nothing polls.
  if (navigator.hid) navigator.hid.addEventListener('disconnect', () => { if (!cfg.via) lost('it was unplugged'); });
  $('test-connect').addEventListener('click', connect);
  $('test-pause').addEventListener('click', () => {
    paused = !paused;
    $('test-pause').setAttribute('aria-pressed', String(paused));
    status(paused ? 'Paused. Keys are not logged and shortcuts work again.' : '');
    update();
  });
  $('test-clear').addEventListener('click', () => {
    $('test-log').textContent = '';
    $('test-empty').hidden = false;
    tested.clear(); held.clear(); computerKeys = 0;
    renderPad();
    status('');
    $('test-log-wrap').focus(); // so Enter or Space from the keyboard under test does not clear again
  });
  $('test-save').addEventListener('click', save);
  if (!window.isSecureContext || !navigator.hid) {
    $('test-connect').disabled = true;
    status('Reading the pad\'s switches needs Chrome, Edge or the desktop app, with the page opened over https or localhost. Received keys are still logged.', 'warn');
  }
  update();
})();
