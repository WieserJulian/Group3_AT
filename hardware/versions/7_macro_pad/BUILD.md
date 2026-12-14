# Version 7 macro pad – build list and wiring test

## 1. What to print (`print/`)

| # | File | Qty | Orientation | Settings (PLA) |
|---|------|-----|-------------|----------------|
| 0 | `../../common/keycaps/choc_v1_cap_fit_0.00 … 0.20.stl` | 1 each | top on the bed, legs up | 0.12 mm layers, 100 % infill |
| 1 | `H3A_MacroCase_5x3.stl` (134 x 86 x 13.2) | 1 | **plate on the bed**, open bottom up – no supports | 0.2 mm, 3 walls, 20 % infill |
| 2 | `H3A_Keyguard_Macro_5x3.stl` (134 x 86 x 14.8) | 1 | **guard top on the bed**, posts up – no supports | 0.2 mm, 3 walls, 20 % infill |
| 3 | `H3A_Keycap_1u_Choc.stl` (18 x 18) | 10 | top on the bed, legs up | 0.12 mm, 100 % infill |
| 4 | `H3A_Keycap_2u_24_Choc.stl` (42 x 18, Rückgängig) | 1 | top on the bed, legs up | 0.12 mm, 100 % infill |
| 5 | `H3A_FoilPCB_L1_columns.stl`, `_L2_rows.stl`, `_L3_base.stl` | 1 each | bottom on the bed, foil channels up | 0.2 mm (0.12 for L1/L2 if the 0.2 mm channels come out faint) – see README "Foil PCB" |

Print order: **0 first.** Try each fit cap on a real switch (value engraved under the cap). If 0.10 is not the best,
change `fit_clear` in `hardware/common/H3A_Keycap_1u_Choc.sc` and `5_split_left/H3A_Keycap_2u_24_Choc.sc` and
re-export before printing 3 and 4. Then 1 – check a switch clips into a 13.8 mm cutout before printing the rest.
Watch for elephant foot on 1 and 2 (bed face = the visible top) – it makes the cutouts and holes tight.

## 2. Parts to buy / have

| Part | Qty | Note |
|------|-----|------|
| Raspberry Pi Pico (RP2040) **without headers** | 1 | The one in hand has headers: desolder them (or cut flush). Headers do not fit the 8.7 mm cavity |
| Kailh Choc V1 switches | 11 | |
| 1N4148 diodes, through-hole **DO-35 glass** (not SMD 1N4148W / LL4148) | 11 | pack of 50/100; black band = cathode, points to the row wire |
| Insulated wire 28–30 AWG (wire-wrap / Kynar) | ~2 m | columns and the 7 leads to the Pico |
| M3 x 10 cheese head (DIN 84) | 4 | keyguard: from below through the case rim into the guard posts (7.6 bite) |
| M3 x 10 cheese head (DIN 84) | 4 | foil PCB only: from the top through the plate rim into L3, holds the stack in |
| Raspberry Pi Pico **H** (factory headers) | 1 | foil PCB only, instead of the header-less Pico |
| Micro-USB cable, double-sided tape or hot glue, solder, Kapton tape | | |

## 3. Wiring order

Follow the 3D layout `wiring/H3A_MacroPad_Wiring_5x3.sc` (look at it from below) and the pin table in `README.md`.

1. **Test the Pico alone** (before any soldering): flash the test sketch (section 4), touch GP22 (pin 29) to GP27 (pin 32) with a
   wire → `Fett OK` must appear. This proves the toolchain.
2. Clip the 11 switches into the case (plate face down on the table, pins up).
3. **Diodes**, one row at a time: anode leg on switch pin 2, band (cathode) towards the row wire, cathode legs bent
   along the row and soldered into one bus. Multimeter in diode mode: red on switch pin 2, black on the row bus → ~0.6 V;
   reversed → no reading.
4. **Columns**: insulated wire on switch pin 1, strip only where it is soldered.
5. **Leads** to the Pico pads 21, 22, 24 (rows) and 25, 26, 27, 29 (columns). Pins 23 and 28 are **GND** and sit right
   next to them – no blobs.
6. After every row, run the test (PLAN step 12) – do not wire everything and test at the end.

## 4. Wiring test with the Pico (Arduino IDE)

The Pico runs an Arduino sketch directly; no Arduino board or breadboard. Solder the 7 leads straight to the
Pico pads and leave the Pico loose (not glued) until every test passes.

1. Arduino IDE → Settings → *Additional boards manager URLs*:
   `https://github.com/earlephilhower/arduino-pico/releases/download/global/package_rp2040_index.json`
   → Boards Manager → install **Raspberry Pi Pico/RP2040** (Earle Philhower).
2. Open `software/tools/macro_pad_matrix_test/macro_pad_matrix_test.ino`, board **Raspberry Pi Pico**.
   First upload: hold **BOOTSEL** while plugging in USB, then Upload.
3. Serial Monitor, 115200 baud. Do **not** press any key while it starts.

What it checks:

| Output | Meaning | Fix |
|--------|---------|-----|
| `FAIL R1 GP18 reads LOW: shorted to GND` | solder bridge to pin 23/28/33 or the GND plane | reflow that pad |
| `FAIL R0 <-> R1 connected` | two wires touch / bridge (or a key was held) | find the bare spot |
| `R0 C2  Unterstr.  OK` | key, diode and both wires good | – |
| `FAIL diode backwards` | diode in the wrong way round | turn it: band to the row |
| `FAIL diode shorted or bridged` | diode legs bridged, or a wire bypasses the diode | |
| `NO KEY HERE - wiring error` | R2/C1 fired: a wire is on the wrong row or column | |
| nothing when a key is pressed | open joint on pin 1 or pin 2, or a broken lead | reflow, check with the meter |

Press each key once (one at a time). After every new key it lists what is still untested; `l` lists it again,
`s` re-runs the short test. **Close the case only when it says `all 11 keys OK` and the short test is clean.**

## 5. Before closing the case

- **Install QMK first (section 6)** and check all 11 keys in Word: BOOTSEL is hard to reach once the Pico is glued.
- Run `s` again after the Pico is glued down and the wires are pressed flat – gluing often makes a new short.
- Kapton over the Pico pads and the bare row buses where they cross column wires.
- Nothing below Z −12 (the table): lay the pad on the table, it must not rock.
- Caps on, guard on: 4 x M3 x 10 from below (heads in the case corners, through the corner notches of the foil PCB), snug only. Check that no cap touches the guard.

## 6. Get the Pico ready: install the QMK firmware

The test sketch only checks the wiring. The real firmware is QMK `h3a_macro`, keymap `via` (`h3a_macro_via.uf2`, rows
GP22/18/16, cols GP27/19/26/21, `COL2ROW`; the same for hand wiring and foil PCB). Install it with `web/flasher`;
afterwards keys are changed there without installing again.

**Update mode** (a drive called `RPI-RP2` appears):

| When | How |
|---|---|
| First time (new Pico, or the test sketch is on it) | Unplug USB, hold **BOOTSEL** on the Pico, plug in, let go |
| QMK is already on it | Hold **Fett** (top left) while plugging in, or **Restart into update mode** on the web page |
| Nothing works / Pico glued | Take the guard off and reach BOOTSEL (double-tap reset needs a button on RUN – not fitted) |

**Install:**

1. Open the page in Chrome or Edge: the hosted link, or `cd web/flasher && node test/serve.js 8000`, then
   `http://localhost:8000/#firmware`.
2. Tab **Update firmware**: choose **H3A macro pad (QMK, VIA)**; the page checks the file.
3. Pico in update mode, then **Install to the RPI-RP2 drive** and pick `RPI-RP2` (no File System Access: **Download
   the file** and drag it onto the drive).
4. The drive disappears after a few seconds: the pad restarts with QMK.
5. Tab **Configure keys** → **Connect to the macro pad**: the 11 keys show Fett … Speichern.
6. In Word, press every key once. The Windows keyboard layout must be **German** (else Z and Y swap).

| What you see | Why | Fix |
|---|---|---|
| No RPI-RP2 drive | BOOTSEL let go too early, or a charge-only cable | hold BOOTSEL until the drive is there; other cable |
| "Connect" lists no pad | test sketch / other firmware still on it, or Firefox/Safari | install QMK; use Chrome or Edge |
| A whole row or column does nothing | wiring, or a firmware with another pin map | test sketch again (section 4); use `h3a_macro_via.uf2` |
