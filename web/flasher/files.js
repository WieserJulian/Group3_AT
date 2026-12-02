// Node only: maps a URL path of the flasher page to a file on disk. Shared by test/serve.js and the
// desktop app (web/desktop/main.js). /firmware/* comes from bootable/, the one home of every shipped .uf2.
const path = require('path');

const PAGE_DIR = __dirname;
const FIRMWARE_DIR = path.resolve(__dirname, '..', '..', 'bootable');

// Inside `dir`, or null when the path climbs out of it.
function inside(dir, rel) {
  const file = path.resolve(dir, '.' + path.sep + rel);
  const r = path.relative(dir, file);
  return r && !r.startsWith('..') && !path.isAbsolute(r) ? file : null;
}

function resolveFile(urlPath, dirs = { page: PAGE_DIR, firmware: FIRMWARE_DIR }) {
  let p;
  try { p = decodeURIComponent(urlPath); } catch { return null; }
  if (p.endsWith('/')) p += 'index.html';
  const m = /^\/firmware\/(.*)$/.exec(p);
  return m ? inside(dirs.firmware, m[1]) : inside(dirs.page, p.slice(1));
}

module.exports = { resolveFile, PAGE_DIR, FIRMWARE_DIR };
