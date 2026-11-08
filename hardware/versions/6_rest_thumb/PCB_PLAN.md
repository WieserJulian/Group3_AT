# Version 6 – PCB plan

Three small boards, one per key module, plus a rest board with the Pico in the palm rest. Each key board has a
connector, and cables run through the case notches into the rest. Same matrix and firmware as H3A
(`software/h3a_qmk/keyboards/h3a`: rows GP0–GP4, columns GP5–GP10, `COL2ROW`).

| Board | Qty | Size (mm) | Keys | Wires | CAD dummy |
|---|---|---|---|---|---|
| Key board 3x4 | 2 (pinky + index, same board) | 73 x 97 x 1.6 | 12 | 4 rows + 3 cols | `H3A_PCB_3x4` |
| Thumb board | 1 | 49 x 73 x 1.6 | 5 (Space 2u) | 1 row + 5 cols | `H3A_PCB_Thumb_2x3` |
| Rest board | 1 | 40 x 68 x 1.6 | Pico, 3 connectors, reset | – | `H3A_RestBoard` |

The key boards are under 100 x 100 mm (the cheap size at most PCB fabs).

## Placement and Z

- Board outline = case clip pocket minus 0.5 mm all round ((cols·pitch + 2) − 1). The board must stay inside the
  pocket: outside it the plate underside is at Z −1.2, lower than the board top.
- PCB top Z −1.0 (switch bottom), bottom Z −2.6. Room below to the table (Z −10): 7.4 mm for hotswap sockets
  (≈ 1.8, **[Unverified]**), diodes (≈ 1.1) and the vertical connector + plug.
- Checked in `H3A_Choc_6_RestThumb.solidcraft`: no interference (70 bodies).

## Rest board and Pico (`H3A_RestBoard`, `hardware/common/H3A_Pico_RP2040`)

The Pico has male headers soldered underneath (2.5 mm plastic strip, pins 6 mm below it). The headers are
soldered **through** the rest board:

| Z (mm) | What |
|---|---|
| −10.0 | table |
| −9.4 | Pico pin ends (0.6 mm above the table; trim them if a bottom plate is added) |
| −5.0 … −3.4 | rest board (1.6 mm) |
| −3.4 … −0.9 | header plastic strip, sits on the rest board |
| −0.9 … 0.1 | Pico board |
| 0.1 … 2.9 | micro-USB, in the rest's back notch (14 wide, open from the table to Z 6, room for the plug) |

- Rest board 40 x 68 mm, centred at world (0, 18), so y −16 … 52. Pico centred at (0, 27), so 9 mm behind the board
  centre. 2 x 20 holes Ø1.0 on the Pico pin grid (2.54 pitch, rows 17.78 apart).
- Held by **4 x M2 self-tapping screws** from below into 4 posts printed on the rest's ceiling (Ø5, D1.8 pilot,
  at x ±17, y −13 / 49 world = board holes Ø2.2 at (±17, ±31)).
- Free space on the board for the parts: left and right of the Pico (x ±10.5 … ±20) and the front strip
  (y −16 … 3, in front of the Pico's pins).
- Instead of soldering, you can use 2 x 20 female header sockets so the Pico stays removable. The sockets
  (≈ 8.5 mm, **[Unverified]**) raise the Pico by that much, so move `board_top` (PalmRest + RestBoard) and the USB notch down.

## Switch positions (board coordinates, origin = board centre, +Y = away from the user)

Footprint: Kailh Choc V1 (PG1350) with a hotswap socket. From the Kailh drawing (`docs/kailh_choc_v1_drawing.png`), relative to the key centre:
centre post Ø3.2 (hole Ø3.4), side posts Ø1.8 at (±5.5, 0) (holes Ø1.9), pins at (0, −5.9) and (−5.0, −3.8)
(holes Ø1.2 in the dummies). Posts end at Z −3.65 and pins at Z −4.0, so 1.05 / 1.4 mm below the PCB, into the hotswap sockets. Hotswap lets you try heavier switches
during the user test. Take the footprint from a KiCad keyboard library and **check it against the Kailh datasheet**.
One 1N4148W (SOD-123) diode per switch on the bottom side, cathode toward the row line (`COL2ROW`).

**Key board 3x4**: board column c = 0…2 (left to right), board row r = 0…3 (top to bottom),
key at x = (c − 1)·24, y = (1.5 − r)·24.

| | x −24 | x 0 | x +24 |
|---|---|---|---|
| y +36 | Esc / 3 | 1 / 4 | 2 / 5 |
| y +12 | Tab / e | p / r | o / t |
| y −12 | Ctrl / d | a / f | s / h |
| y −36 | Enter / c | - / m | . / n |

(pinky board / index board). Pinky board: board column c = H3A column c. Index board: board column c = H3A column 3 + c.
Board row r = H3A row r on both.

**Thumb board** (H3A row 4):

| Key | Matrix | x, y |
|---|---|---|
| Space (2u, one centre switch, no stabilizer) | [4,3] | 0, +24 |
| Mirror | [4,5] | −12, 0 |
| Shift | [4,2] | +12, 0 |
| Bksp | [4,1] | −12, −24 |
| Alt | [4,0] | +12, −24 |

## Connectors (JST-SH 1.0 mm, vertical, on the bottom side)

- Key board 3x4: **two footprints, one at each short edge** (x = ±33, y = 0, at the case's cable notches). Fit only the
  one facing the rest: **+x on the pinky board, −x on the index board**. That way one board design works for both
  modules, without rotating it.
- Thumb board: one footprint at the −x edge (x = −21, y = 0).

| Pin | Key board (8-pin) | Thumb board (6-pin) |
|---|---|---|
| 1 | BR0 | R4 |
| 2 | BR1 | C0 |
| 3 | BR2 | C1 |
| 4 | BR3 | C2 |
| 5 | BC0 | C3 |
| 6 | BC1 | C5 |
| 7 | BC2 | – |
| 8 | spare (not connected) | – |

## Rest board: Pico GPIO map

| Pico pin | GPIO | Matrix line | J1 pinky (8p) | J2 index (8p) | J3 thumb (6p) |
|---|---|---|---|---|---|
| 1 | GP0 | row 0 | 1 | 1 | – |
| 2 | GP1 | row 1 | 2 | 2 | – |
| 4 | GP2 | row 2 | 3 | 3 | – |
| 5 | GP3 | row 3 | 4 | 4 | – |
| 6 | GP4 | row 4 | – | – | 1 |
| 7 | GP5 | col 0 | 5 | – | 2 |
| 9 | GP6 | col 1 | 6 | – | 3 |
| 10 | GP7 | col 2 | 7 | – | 4 |
| 11 | GP8 | col 3 | – | 5 | 5 |
| 12 | GP9 | col 4 | – | 6 | – |
| 14 | GP10 | col 5 | – | 7 | 6 |
| 30 / 28 | RUN / GND | reset button | | | |

- J1 on the left strip (x ≈ −15, y ≈ −12 world, at the pinky notch), J2 on the right strip (x ≈ +15, y ≈ 0, at the
  index notch), J3 on the front strip. All on the board's **bottom** side, facing the table, so the cables come
  straight up from the notches at table level. The thumb cable runs about 100 mm inside the rest to the thumb notch (y −98).
- Rows 0–3 are shared by the pinky and index boards, and columns 0, 1, 2, 3 and 5 by the thumb board. The rest
  board joins them, so the firmware stays unchanged.
- Bootloader: bootmagic is on (hold Esc while plugging in). The RUN button is for the double-tap reset in `config.h`;
  put it near the USB notch so a paper clip can reach it.

## BOM (prototype)

29 Choc V1 switches, 29 hotswap sockets, 29 x 1N4148W, 1 Raspberry Pi Pico, 2 x JST-SH 8-pin + 1 x 6-pin vertical
headers on the key boards plus the same on the rest board, 3 cables (8, 8, 6 wires, ~150 mm, thumb ~200 mm),
1 tact switch, 4 x M2 x 6 self-tapping screws (rest board).

## Open

- Connector, hotswap and diode heights are **[Unverified]**, so check the clearance under the board once the parts are chosen.
- PCB support: with hotswap sockets the board must not hang on the switches. Add M2 standoffs to a bottom plate
  (bottom plates are not modelled yet), or solder the switches instead.
- Connectors on the rest board's bottom side need ≈ 4–6 mm below Z −5; the table is at −10. Check this once the
  connector is chosen.
- The Pico has **micro-USB**. If USB-C is required (project summary), pick an RP2040 board with the Pico footprint and USB-C,
  then check the notch.
- The Pico model's USB, RP2040 and BOOTSEL sizes are approximate. The board, mounting holes and pin grid are from the
  datasheet.
