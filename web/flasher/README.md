# Web firmware flasher (prototype)

A static web page that installs a `.uf2` firmware on an RP2040 / Raspberry Pi Pico keyboard
(CK keyboard + thumb pad, and later a macro pad) without the user dragging files by hand.
No build step, no dependencies, no CDN.

> **Status: prototype, NOT tested on real hardware.** No Pico was attached while this was
> built. Nothing below says "it flashes a Pico" unless a team member has tried it — see the
> "Hardware test checklist" at the end and record results there.

Legend used in this file:
**[verified: how]** = checked in this repo/environment, with the method.
**[unverified]** = based on documentation or source reading only; must be tested on a device.

## Files

| File | Purpose |
|---|---|
| `index.html`, `style.css`, `flasher.js` | The page: pick firmware → BOOTSEL instructions → install |
| `configurator.js` | "Configure keys" tab: macro pad key editor; edits a draft, "Apply to pad" writes it over VIA/WebHID |
| `tester.js` | "Test keys" tab: log of keys received by the computer and of the pad's raw switches (VIA matrix) |
| `configs.js` | Saved configs (named library) and the draft, in `localStorage` |
| `uf2.js` | UF2 parser/validator (browser + Node) |
| `picoboot.js` | WebUSB driver for the RP2040 bootrom's PICOBOOT interface |
| `files.js` | Node only: maps URL paths to files; `/firmware/*` is served from `bootable/` (used by `test/serve.js` and the desktop app) |
| `bootable/firmware.json` | List of bundled firmware shown on the page |
| `bootable/ck_macro_via.uf2` | Macro pad, QMK `ck_macro` keymap `via` (foil/hand-wiring pin map), built 2026-12-16 by GitHub Actions (`firmware.yml`, `qmk_cli` image), sha256 `523ff91e…4e78`. Pre-selected. |
| `bootable/h3a_default.uf2` | One-handed keyboard default, sha256 `ac3feaa8…e9ca` |
| `test/` | Node unit tests, headless-Chromium smoke test, tiny static server |

## How it works

1. **Choose firmware**: a bundled file (fetched relative to the page from `firmware/`, which the server maps to `bootable/`) or the
   user's own `.uf2` (file picker or drag and drop).
2. **Validate** before anything is written (`uf2.js`): size is a multiple of 512, every block
   has the magics `0x0A324655` / `0x9E5D5157` / `0x0AB16F30`, and the RP2040 family ID
   `0xe48bff56`. It uses the same acceptance rules as the RP2040 bootrom
   (`vd_write_block` in `pico-bootrom-rp2040/bootrom/virtual_disk.c`): family-ID flag set,
   family `0xe48bff56`, `NOT_MAIN_FLASH` clear, payload exactly 256 bytes. It also checks
   alignment, address range (flash or RAM), consistent `num_blocks`, no duplicate or
   missing blocks (the bootrom only reboots once it has every block). Files for other chips
   (e.g. RP2350 / Pico 2) get a clear error. **[verified: `test/uf2.test.js`]**
3. **Install** using the best route the browser supports (feature detection, in this order):

| Order | Route | Detected by | What it does |
|---|---|---|---|
| a | **Drive** (File System Access API) | `isSecureContext && showDirectoryPicker` | User picks the `RPI-RP2` drive; page checks `INFO_UF2.TXT` contains `Board-ID: RPI-RP2`, then writes `FIRMWARE.UF2` to it. |
| b | **WebUSB / PICOBOOT** | `isSecureContext && navigator.usb` | Talks to the bootrom directly: exclusive access → exit XIP → erase + write each 4 KB sector → read back and compare → reboot. |
| c | **Download** | always | Downloads the `.uf2`; user drags it onto `RPI-RP2`. |

The default button uses the first available route; the others are under "Other ways to
install". When a route fails, the error message names the other routes to try.
**[verified: headless Chromium, `test/browser.check.js`]**

Why drive before WebUSB: the drive route needs **no driver and no udev rule on any OS**,
while WebUSB needs Zadig on Windows and a udev rule on Linux (see below). WebUSB is kept as a
second choice because it gives real progress, verification and an explicit reboot.

## Support matrix

Browser API availability is from MDN browser-compat-data (`api/USB.json`,
`api/Window.json`, fetched 2026-11-15). Everything in the "flashes a Pico" sense is
**[unverified]** — no device was attached.

| Browser / OS | Drive (FSA) | WebUSB | Download |
|---|---|---|---|
| Chrome / Edge / Opera, Windows | API present (Chrome 86+). Flashing [unverified] | API present (Chrome 61+). **Needs WinUSB driver** on "RP2 Boot (Interface 1)" via Zadig [unverified] | works [verified in headless Chromium only] |
| Chrome / Edge, macOS | API present. Flashing [unverified] | API present. Should work without a driver (mass-storage driver only binds interface 0) [unverified] | works [unverified on this OS] |
| Chrome / Edge, Linux | API present. Flashing [unverified] | API present. **Needs udev rule** for `2e8a:0003` (below) [unverified] | works [unverified on this OS] |
| ChromeOS | API present [unverified] | API present [unverified] | works [unverified on this OS] |
| Chrome, Android | `showDirectoryPicker` since Chrome 132 per MDN; whether a USB drive can be picked [unverified] | API present (Chrome 61+); USB OTG needed [unverified] | needs a file manager that can copy to USB [unverified] |
| Firefox (all) | not available | not available | works, only route [unverified on this browser] |
| Safari (macOS/iOS) | not available | not available | works, only route [unverified on this browser] |

Headless Chromium 153 in this environment reported both APIs present, and the page picked
the drive route. **[verified: `test/browser.check.js` output]**

### Platform limits found in primary sources

- **Windows + WebUSB needs a driver.** The RP2040 bootrom exposes interface 0 = mass storage
  (class 0x08) and interface 1 = PICOBOOT (class 0xFF, bulk OUT EP 0x03, bulk IN EP 0x84),
  device `bcdUSB` 1.1, and contains **no Microsoft OS / WCID descriptors** and no BOS
  descriptor. So Windows does not bind WinUSB to interface 1 by itself; the user has to
  install WinUSB for "RP2 Boot (Interface 1)" with Zadig — not suitable for non-technical
  users. **[verified: source reading of `pico-bootrom-rp2040` (`usb_boot_device.c`), and
  `grep` for `0xEE`/`MSFT`/`WCID`/`winusb` over the whole bootrom repo found nothing]**.
  (A search result claimed the RP2040 has WCID support; the bootrom source does not support
  that. The RP2350 bootrom is a different story and was not checked.)
- **Linux + WebUSB needs permissions.** Chrome opens `/dev/bus/usb/...` directly; by default
  only root can. picotool ships `udev/60-picotool.rules` for this; a minimal rule:

  ```
  SUBSYSTEM=="usb", ATTRS{idVendor}=="2e8a", ATTRS{idProduct}=="0003", TAG+="uaccess", MODE="660", GROUP="plugdev"
  ```
  Save as `/etc/udev/rules.d/60-rp2040-boot.rules`, then `sudo udevadm control --reload` and
  replug. **[verified: rule copied from picotool source; effect unverified]**
- **WebUSB protected classes.** The WebUSB spec marks mass storage (0x08) as a protected
  class, so the browser could never claim interface 0 — but PICOBOOT is vendor class 0xFF, so
  claiming interface 1 is allowed by the spec. **[verified: WICG webusb `index.bs`; browser
  behaviour unverified]**
- **Drive route — the drive vanishes.** The bootrom reboots ~1 s after it has received every
  UF2 block (`safe_reboot(..., 1000)` in `virtual_disk.c`), so closing the file may fail
  because the drive is gone. The page treats "all data written, close failed" as "probably
  worked" and says so. Chrome writes through a temporary swap file and renames it on close;
  that is fine because the bootrom ignores file names and sector numbers and only looks for
  UF2 blocks in whatever sectors are written (`vd_write_block` ignores `lba`).
  **[bootrom behaviour verified by source reading; Chrome swap-file detail and real-device
  behaviour unverified]**. macOS may show "Disk not ejected properly" — this also happens
  with manual drag and drop.
- **Drive route — folder blocklist.** Chromium blocks some folders in the picker. In
  `chrome_file_system_access_permission_context.cc` (Chromium main, 2026-11-15) no rule
  blocks a removable drive root (`E:\`, `/Volumes/RPI-RP2`, `/media/<user>/RPI-RP2`), only
  system folders such as `/dev`, `/System/Volumes`, the home dir itself, etc. **[verified:
  source reading; on-device unverified]**
- **Secure context.** Both APIs exist only on `https://` or `http://localhost`. Over plain
  `http://<LAN-IP>` the page shows a notice and offers only the download route.

## PICOBOOT protocol as implemented (`picoboot.js`)

Read from primary sources (not from memory):

- `pico-sdk/src/common/boot_picoboot_headers/include/boot/picoboot.h` — 32-byte
  `picoboot_cmd` (`dMagic=0x431fd10b`, `dToken`, `bCmdId`, `bCmdSize`, `_unused`,
  `dTransferLength`, 16 bytes args), 16-byte `picoboot_cmd_status`, command IDs
  (EXCLUSIVE_ACCESS 0x01, REBOOT 0x02, FLASH_ERASE 0x03, READ 0x84, WRITE 0x05, EXIT_XIP 0x06),
  control requests `IF_RESET 0x41` / `IF_CMD_STATUS 0x42`.
- `pico-sdk/src/common/boot_uf2_headers/include/boot/uf2.h` — UF2 block layout, magics, family IDs.
- `picotool/picoboot_connection/picoboot_connection.c` — transfer sequence: command on bulk
  OUT, optional data phase, then a zero-length ACK in the opposite direction; reset = clear
  halts + vendor control 0x41 to the interface; status via vendor control IN 0x42.
- `picotool/main.cpp` (load command) and `picoboot_connection_cxx.h` — picotool claims
  `EXCLUSIVE` (1), calls `exit_xip`, erases 4 KB-aligned ranges, writes in 256-byte-aligned
  chunks, reboots an RP2040 with `pc=0, sp=SRAM_END (0x20042000), delay=500 ms`.
- `pico-bootrom-rp2040/bootrom/usb_boot_device.c`, `async_task.c` — descriptors (see
  above), `bCmdSize` per command, erase must be 4096-aligned in address and size, flash
  writes 256-aligned, errors halt the endpoint and set the status code.
- The RP2040 datasheet PDF could **not** be fetched (`datasheets.raspberrypi.com` blocked by
  the network proxy here), so it was not cross-checked.

Sequence used: claim interface → reset → `EXCLUSIVE_ACCESS(1)` → `EXIT_XIP` → per 4 KB
sector: `FLASH_ERASE(addr, 4096)` + `WRITE(addr, 4096)` → per sector `READ` and compare →
`REBOOT(0, 0x20042000, 500)`. Bytes of a sector not covered by the UF2 are written as 0xFF
(the erased value, i.e. a no-op). Only flash images are supported on this route.
**[verified only against a mock bootrom in `test/picoboot.test.js` that follows the rules
above; never run against a real RP2040]**

## Run it locally

Both browser APIs need a secure context, so do not open `index.html` as `file://` (the
bundled-firmware `fetch` would fail too). Serve the folder over `http://localhost`:

```sh
cd web/flasher
node test/serve.js 8000          # serves the page plus /firmware/ from bootable/
# open http://localhost:8000/ in Chrome or Edge
```

For other people, host the folder on any HTTPS static host (e.g. GitHub Pages) after copying
`bootable/` to `firmware/` next to `index.html`. No server-side code is needed. Or ship the
desktop app (`web/desktop/`).

## Desktop app (`web/desktop/`)

The same page in an Electron window, for users who should not need a browser or a web host.
`main.js` serves the page over `app://h3a/` with `files.js` (so `/firmware/` is `bootable/`); that origin is
secure, so WebHID, WebUSB and the drive picker work. Electron shows no device chooser: the app picks the
first CK pad (`feed:4835`) or RP2040 boot ROM (`2e8a:0003`) and allows no other device. Links to other sites
open in the normal browser. Saved configs live in the app's own storage (`%APPDATA%\H3A Keyboard Setup`, the name before the rebrand, so old configs stay).

```sh
cd web/desktop
npm ci
npm start                        # run from source
npm run check                    # smoke test through Playwright's Electron driver
npm run dist                     # Windows: Installer and Portable .exe; on Linux: -Linux-<v>-amd64.deb (in dist/)
```

**Linux** (Ubuntu, Debian, Zorin OS and other Debian-based systems, 64-bit Intel/AMD):

```sh
sudo apt install ./CustomKeyboards-Setup-Linux-<v>-amd64.deb
```

The package installs a udev rule (`web/desktop/linux/70-ck-macro-pad.rules`) so the logged-in user may open the pad
and the RP2040 boot ROM. If the pad was plugged in during the install, unplug it and plug it in again.
**[verified: installs, starts and passes the smoke test in Debian 12/13 and Ubuntu 22.04/24.04 containers, 2026-12-17;
no pad attached, and Zorin OS itself not tried]**

**[verified: smoke test passes from source and on the packaged `win-unpacked` exe, 2026-12-02, Electron 45;
no pad or Pico attached, so device access is unverified]** The exe is not code-signed: Windows SmartScreen
warns on first start ("More info" → "Run anyway").

**CI/CD** (`.github/workflows/desktop.yml`): every push and PR runs the unit tests, the browser checks, the
Windows and Linux builds and the packaged-app smoke tests, and uploads the exe and deb files as build artifacts. Pushing a tag
`vX.Y.Z` also sets the app version and creates a GitHub Release with the exe files, the deb and every `bootable/*.uf2`:

```sh
git tag v0.1.0 && git push origin v0.1.0
```

## Tests

```sh
cd web/flasher
node --test test/*.test.js       # UF2 validator, PICOBOOT driver and VIA client vs. mock devices, file resolver, saved configs (40 tests)
node test/browser.check.js       # headless Chromium via Playwright (23 checks, six of them for the "test keys" tab against a mock pad)
```

What the browser check covers: page renders with no console errors/warnings or failed
requests; bundled firmware loads and validates; feature detection matches the browser; the
download is byte-identical to `bootable/h3a_default.uf2`; invalid files (bad size, bad magic,
RP2350 image) show an error and disable install buttons; the drive route writes the exact
bytes to a **fake** `RPI-RP2` directory handle; cancelling the WebUSB chooser shows a
friendly message; with FSA and WebUSB removed, the page defaults to download.
**[verified: all passed on 2026-11-15, Node 22.23, HeadlessChrome 153]**

## Swap in another firmware (e.g. macro pad)

1. Build the `.uf2` (QMK: `qmk compile ...`), copy it into `bootable/`.
2. Add an entry to `bootable/firmware.json`:
   ```json
   { "file": "macropad.uf2", "name": "Macro pad", "description": "Default layout" }
   ```
   The first entry is pre-selected. The page needs no other change.
3. Optional: run `node --test test/*.test.js` after pointing a test at the new file.

## Recommendation

- **Rely on the drive route (a) in Chrome/Edge, with the download route (c) as the safety
  net.** It needs no drivers on any desktop OS, uses the same bootrom path as manual drag and
  drop (which the team already uses), and the code is short. Download is the only route for
  Firefox/Safari and must stay.
- **Treat WebUSB (b) as optional/advanced.** It is implemented and passes a mock test, but
  on Windows it needs Zadig (a show-stopper for non-technical users) and on Linux a udev
  rule. It is worth keeping for macOS/ChromeOS/Android or for lab machines where the driver
  is installed once; consider hiding it behind the "Other ways" section (as now).
- Before giving the page to users, run the hardware checklist below on at least Windows +
  Chrome and macOS + Chrome.

## Macro pad configurator (`via.js`, tab "Configure keys")

An Oryx-style editor (like configure.zsa.io) that changes the macro pad **live, with no reflash and no server-side
compile**: the firmware must be the QMK keymap `via` (`software/ck_qmk/keyboards/ck_macro/`). Layout: layer tabs,
the pad as big keycaps, a palette of actions (Word shortcuts, letters, key combinations, arrows/F-keys, media, layer
keys, macros) and a "Selected key" panel. Click a key, then click an action: it changes the **draft**, with **Undo**.
Nothing reaches the pad until **Apply to pad**, which writes only the differences (`via.js` `diffLayout`); keys not
on the pad yet have a thick blue border. "Edit without the pad" starts from the firmware defaults (`defaultLayout`).
Arrow keys move between pad keys; Esc deselects. Deep links: `#configure` (default), `#test` and `#firmware`.

- **Saved configs** (`configs.js`): "Save config" stores the draft under a name, "Saved configs" opens one again,
  "Delete" removes one (with Undo). The built-in "Word (default)" entry restores the firmware layout (`defaultLayout`)
  and clears the macros. The draft itself survives reloads. Stored in `localStorage`
  (`h3a-configs`, `h3a-draft`) of the browser or desktop app, in the layout file format.
- **Layers**: as many as the firmware reports (VIA default 4). Layers 2-4 start transparent (shown dashed, "as on
  layer 1"). Layer keys: `MO(n)` "halten", `TG(n)` "an/aus", `TO(n)` "wechseln".
- **Macros**: sequences of key presses (with Strg/Umschalt/Alt) and pauses, edited in a dialog. No free text on
  purpose: QMK `send_string` assumes a US host layout, this pad targets German QWERTZ.
- **Layout files**: "Save layout file" downloads `ck-macropad-layout.json`
  (`{ format: "ck-macropad/1", keys: [[row,col]…], layers: [[11 keycodes]…], macros: [[steps]…] }`);
  "Load layout file" shows how many keys change and writes them after "Apply to the pad".

Protocol: VIA over **WebHID** (not WebUSB), usage page `0xFF60` / usage `0x61`, VID:PID `FEED:4835`, 32-byte reports.
Commands (QMK `quantum/via.h`): `0x01` protocol version, `0x04`/`0x05` get/set keycode, `0x0B` bootloader,
`0x0C` macro count, `0x0D` macro buffer size, `0x0E`/`0x0F` read/write macro buffer (28-byte chunks), `0x11` layer count.
Keycodes checked against QMK `quantum/keycodes.h` (2026-12-02): `KC_TRNS 0x0001`, `TO 0x5200+n`, `MO 0x5220+n`,
`TG 0x5260+n`, `QK_MACRO 0x7700+n`, media `0xA8-0xAE`. Macro bytes follow `quantum/send_string`: `01 01 kc` tap,
`01 02 kc` press, `01 03 kc` release, `01 04 <digits> |` wait; the buffer's last byte is set non-zero first and
written as 0 last, because `dynamic_keymap_macro_send` ignores all macros while it is not 0.
WebHID needs no driver on Windows. Keys are offered with German (QWERTZ) labels, so "Z" sends `KC_Y`.
**[verified: `test/via.test.js` and `test/browser.check.js` against a mock pad in headless Chromium 159; real pad unverified]**

Bundling the macro pad firmware: build it (see the keyboard readme or the `firmware` GitHub workflow), copy the
`.uf2` into `bootable/` and add an entry to `bootable/firmware.json`.

## Key test (`tester.js`, tab "Test keys")

Deep link `#test`. A log (newest first) of two sources, plus the pad drawn with each key marked "not tested" / "pressed" /
"works" ("11 of 11 keys tested"):

- **Computer**: `keydown` / `keyup` of the page, from any keyboard. While the tab is open, shortcuts are logged and
  not carried out (`preventDefault`; Tab and Enter/Space on a focused button or link still work). "Pause" turns this off.
- **Pad**: the raw switch matrix, read over WebHID with VIA command `0x02 0x03` (offset 0): one byte per row from reply
  byte 3, bit = column. Needs VIA protocol 12+ and is polled about every 15 ms while the tab is visible and not paused.
  Changes between two polls become pressed/released lines with the hold time.
- **Autodetect**: the pad connects by itself when it is plugged in or already there at start (`Via.find`, WebHID
  `getDevices` and `connect`). Chrome/Edge need one click on "Connect to the macro pad" first, to allow the device;
  the desktop app does not. The open tab is not changed.

The Pad source needs firmware built with `VIA_INSECURE` (`software/ck_qmk/keyboards/ck_macro/config.h`); without it
QMK reports all zeros. Trade-off: any program with raw HID access can then read the pad's key state.
The bundled `bootable/ck_macro_via.uf2`
(built 2026-12-16) has it; a pad with older firmware must be updated once ("Update firmware"). The Computer source works with any keyboard.

Limits: OS or browser shortcuts (Windows key, Strg+W in a Chrome tab) may still act, or not be logged, by the Computer
source. It cannot tell which keyboard sent a key. The log keeps at most 500 lines, lives only in memory (gone on reload),
and "Save log" writes `ck-key-log.txt`.

## Hardware test checklist (not done yet)

For each OS/browser: put the Pico in BOOTSEL, open the page from `localhost`, and record:

- [ ] Drive route: picker allows choosing `RPI-RP2`; keyboard works after; which message appeared (ok / "probably worked")
- [ ] WebUSB route: device appears as "RP2 Boot"; `open`/`claimInterface` succeeds; progress reaches 100 %; verify passes; keyboard reboots by itself
- [ ] WebUSB on Windows with and without Zadig/WinUSB
- [ ] Download route: file drag-and-drop works
- [ ] Invalid file (e.g. a Pico 2 `.uf2`) is refused
- [ ] Macro pad: "Connect" lists the pad, the 11 Word shortcuts show, "Apply to pad" remaps a key and it stays after replug
- [ ] Macro pad: a `MO(2)` key switches to layer 2 while held; a macro (e.g. Strg+A, pause, Strg+C) types correctly
- [ ] Macro pad: save a layout file, change keys, load the file back
- [ ] Macro pad: "Restart into update mode" brings up RPI-RP2
- [ ] Macro pad, firmware rebuilt with `VIA_INSECURE`: press all 11 keys on the Test keys tab; expect "11 of 11 keys tested" and one pressed/released pair per press
- [ ] Macro pad: unplug and plug in again with the Test keys tab open, in the desktop app and in Chrome; expect it to reconnect without a click

## License

The page code is part of this project; the bundled firmware is QMK-based and GPL-2.0
like the sources in `software/ck_qmk`.
