# Version 7 – Macro pad 5x3 (left hand, Word shortcuts)

A separate shortcut pad beside the main keyboard. 14 keys, no modifiers; the right column is free.

    | Fett      | Kursiv    | Unterstr. | Seitenumbr. | frei |   Formatieren (blue)
    | Alles mark| Ausschn.  | Kopieren  | Einfügen    | frei |   Zwischenablage (green)
    | Rückgängig (2u)       | Wiederh.  | Speichern   | frei |   Sicherheit (orange)

24 mm pitch, 18 x 18 caps (Rückgängig 42 x 18, one centre switch at x −36, no stabilizer), 6 mm keyguard with
1 mm lead-in chamfer, guard top at Z 16 (28 mm above the table with the foil PCB, z_bot −12). Pad centre = origin; key centres x 0/±24/±48, y 0/±24.

## Folder layout

| Folder | Contents |
|--------|----------|
| `./` | assembly `H3A_Choc_7_MacroPad.solidcraft`, docs (`README`, `PARTS`, `BUILD`, build plan PDF) |
| `case/` | case + keyguard (`.sc` source, `.step`) – used by both builds |
| `wiring/` | build A: 3D hand-wiring layout |
| `foil_pcb/` | build B: foil PCB model, fit check, build guide; `layers/` = per-layer STEP exports |
| `sheet_pcb/` | build B2: sheet PCB model + `ALU_SHEET_PLAN.md` (also the bottom plate) |
| `print/` | everything to print or cut (STL, SVG templates) |
| `tools/` | generators (`gen_foil_pcb.py`, `gen_wiring_layout.py`, `make_build_plan_pdf.py`) |

## Parts

- `H3A_MacroCase_5x3` – 134 x 86 x 13.2 mm (z_bot −12 for the foil PCB), open bottom, 2.4 walls, top = switch plate (1.2 mm under the keys,
  13.8 cutouts (none in the free right column: the Pico sits under it), 2u cutout centred at x −36), 4 x D3.4 guard screw holes at (±61.5, ±37.5), 4 x D3.4 stack screw holes at (±62.5, ±30), 12 x 4 cable notch in the back wall. Parameters
  `cols`, `rows`, `pitch`, `z_bot`; the bottom-row cuts follow `cols`.
- `H3A_Keyguard_Macro_5x3` – 134 x 86 x 6, 4 D6 posts at (±61.5, ±37.5) with blind D2.5 pilots (8.3 deep): M3 x 10 from below through the case rim, 7.6 mm bite, guard top stays closed. The chamfer picks are for 5x3 only.
- Reused: common Choc switch and 1u cap, `5_split_left/H3A_Keycap_2u_24_Choc`.
- Assembly: `python software/tools/build_assembly_choc.py H3A_Choc_7_MacroPad`. Everything sits in one sub-assembly
  `H3A_MacroPad` (case, guard, 14 switches, 13 + 1 caps), placed once at the origin, so it can be dropped next to
  another keyboard as a single component.

## Wiring (Pico, hand-wired)

Pico **without headers**, glued flat under the free right column with the **component side facing the table**
(PCB back on the plate underside at Z −1.3, x 37.5…58.5, y −10.4…40.6, USB against the back wall). The 3 free
switches stay out. USB exits through the `cable_notch` (12 x 8.7 mm at x 42…54, moved over the Pico).

Matrix 3 rows x 4 cols, 11 keys, 1N4148 per key, COL2ROW (diode band → row wire). Only the Pico's inner pin row
(towards the keys) is used, pins 21–32. **Same pin map as the foil PCB below**, so one firmware
(`h3a_macro`) and one test sketch work for both builds:

| Signal | GPIO | Pico pin | Keys |
|--------|------|----------|------|
| R0 | GP22 | 29 | Fett, Kursiv, Unterstr., Seitenumbr. |
| R1 | GP18 | 24 | Alles mark., Ausschn., Kopieren, Einfügen |
| R2 | GP16 | 21 | Rückgängig, Wiederh., Speichern |
| C0 | GP27 | 32 | x −48 + Rückgängig (x −36) |
| C1 | GP19 | 25 | x −24 (no row-2 key) |
| C2 | GP26 | 31 | x 0 |
| C3 | GP21 | 27 | x +24 |

GND sits between them (pins 23, 28, 33): no solder blob may touch those.

Bottom view (case upside down, keys on the table, **back wall / USB away from you** – X is mirrored here):

    back wall ─────────────[ USB notch ]─────────────────────────────────────────────┐
    │  ┌──────┐  ··········· column leads run in the gap y≈+36 or y≈−12 ··········  │
    │  │ PICO │                                                                     │
    │  │ USB↑ │    C3(x+24)      C2(x0)        C1(x−24)      C0(x−48)               │
    │  │      │      │             │             │             │                    │
    │  │   32●├─C0   [Seitenumbr]─D─[Unterstr.]─D─[Kursiv]───D─[Fett]────── R0      │
    │  │   31●├─C2     │             │             │             │                    │
    │  │   29●├─R0   [Einfügen]──D─[Kopieren]──D─[Ausschn.]──D─[Alles mark]── R1    │
    │  │   27●├─C3     │             │             │             │                    │
    │  │   25●├─C1   [Speichern]─D─[Wiederh.]──D─  (none)    ──[Rückgängig 2u]─ R2  │
    │  │   24●├─R1                                               ↑ C0 jogs to x−36  │
    │  │   21●├─R2       (pins 23, 28, 33 = GND, leave free)                          │
    │  └──────┘                                                                     │
    front ────────────────────────────────────────────────────────────────────────────┘

Order of work: (1) bend each diode's anode leg onto one switch pin, cathode legs along the row, solder them into one
bare row bus per row; (2) insulated wire (or enamelled) down each column on the other switch pin; (3) one lead per
row/column to the Pico pad; (4) flash and test each row before the next (PLAN step 12). Keep the wiring under
Z −6 clear of the switch bodies: 8.7 mm cavity minus ~5 mm Choc housing + pins leaves ~3.7 mm.

**3D wiring layout:** `wiring/H3A_MacroPad_Wiring_5x3.sc` (case at 30 % opacity + Pico, 7 pads, 11 diodes, wires as
coloured bodies; regenerate with `tools/gen_wiring_layout.py`). Rows red/orange/yellow (bare bus at Z −6.5, leads at Z −8.7),
columns blue/cyan/purple/pink (insulated, Z −7.5). Choc pin 1 (column) at key +(0, 5.9), pin 2 (diode) at +(5, 3.8);
diode band towards the row bus. Columns drop under the bottom row (y −34…−38) and rise in lanes x 34.2–36.9 to the
Pico; rows run in lanes x 31.5–33.3. Row and column leads cross each other near the Pico (fine with insulated wire,
28–30 AWG; the row leads from the bus to the Pico must be insulated too). Check the switch pin positions against a real switch before soldering.

Firmware: `software/h3a_qmk/keyboards/h3a_macro` (keymap `via`), rows `GP22, GP18, GP16`, cols `GP27, GP19, GP26, GP21`,
`diode_direction: COL2ROW` – the same for hand wiring and foil PCB.

## Foil PCB (no soldering, alternative to the hand wiring)

Three printed layers fill the cavity under the plate. Aluminium foil strips, laid by hand in 0.2 mm channels, are
the traces. Generated by `tools/gen_foil_pcb.py` (it asserts ≥ 0.6 mm between nets and no foil on a foreign pin hole;
the tightest gap is 1.0 mm, R1/R2 at the Pico). Model `foil_pcb/H3A_FoilPCB_5x3.step`, prints `print/H3A_FoilPCB_L*.stl`
(each lies on its bottom face, channels up). The case is 2 mm deeper for it: `z_bot` −10 → **−12**.

| Layer | Z | Foil on top | What goes through |
|-------|---|-------------|-------------------|
| L1 columns (121.6 x 73.6 x 2.0, sits in the plate's clip pocket) | −3.0 … −1.0 | **F1**: C0–C3 + one pad per key (switch pin 2 + diode anode) | switch pins and posts, diode anode leads, 40 Pico pins |
| L2 rows (128.8 x 80.8 x 2.2) | −5.2 … −3.0 | **F2**: R0–R2 | switch pin/post ends, 11 diode slots (2.2 x 6.3), 40 Pico pins |
| L3 base (128.8 x 80.8 x 6.8) | −12 … −5.2 | – | Pico cut-out (21.6 x 51) |

**Pico H** (factory headers), **component side down**, header plastic against the underside of L2, pins pointing up through
L2 and L1. **Trim all header pins to 4.7 mm** above the plastic (tips at Z −0.5, under the plate), and pins **1 and 40
to 3.5 mm** (they sit under the plate rim, outside L1). A pin connects to whichever layer has foil at its hole:

| Signal | GPIO | Pico pin | Layer |
|--------|------|----------|-------|
| R0 | GP22 | 29 | F2 |
| R1 | GP18 | 24 | F2 |
| R2 | GP16 | 21 | F2 |
| C0 | GP27 | 32 | F1 |
| C1 | GP19 | 25 | F1 |
| C2 | GP26 | 31 | F1 |
| C3 | GP21 | 27 | F1 |

This is the same pin map as the hand wiring above (the planar foil layout forced it, because foil can't cross on one
layer, and the hand wiring was changed to match). Firmware and test sketch: `ROWS = {22, 18, 16}`, `COLS = {27, 19, 26, 21}`, `COL2ROW`.
Switch pins follow `H3A_Switch_Choc` (col pin at key +(0, −5.9), diode pin at +(−5, −3.8)). The 3D wiring layout
above has them turned 180°, so check one real switch against the L1 holes before laying foil.

Assembly, bottom up:
1. L2 on the table, channels up. Lay **F2** row strips (≈1.5 mm wide). Each strip ends on its Pico pin hole.
2. Diodes into the slots, **band towards the row strip**. Bend the cathode lead up and fold it flat onto the row foil.
   Bend the anode lead straight up.
3. L1 on top, threading the anode leads through the small holes next to each pad. Lay **F1** (columns, pin-1 stubs, and
   one pad per key). Fold each anode lead flat onto its pad.
4. Push the Pico H pins up from below through L2 and L1. The pins pierce F1/F2. Keep foil off every unused pin
   (GND 23/28/33!).
5. Meter check: each pad → row strip shows ~0.6 V in diode mode, and no column/row/GND pair conducts.
6. Stack into the case (switches already clipped in): their pins pierce F1. L3 goes in last, flush with the case bottom.
7. Drive **4 x M3 x 10 (DIN 84)** from the top through the plate rim at (±62.5, ±30) (beside L1, outside the caps). They pass
   L2 (D3.4) and bite 3.6 mm into D2.5 pilots in L3. They hold the stack in and press every pin into its foil. Snug only –
   PLA strips easily. Run the wiring test. The corner notches in L1–L3 leave room for the guard screw heads and the screwdriver.

## Firmware

Free keys (right column) → `KC_NO`. Fit blank caps (or leave the switches out). Macros should save, clear and restore
active modifiers (sticky Shift/Ctrl/Alt on the main keyboard would otherwise change e.g. Fett into Ctrl+Shift+Alt+F).
Later options for the free keys: Suchen (Ctrl+F), Drucken (Ctrl+P), Neu (Ctrl+N).

## Right hand

Mirror in X (free column on the left, Rückgängig stays in the corner under the strongest finger). Not modelled yet.

## Checks

Volumes matched the hand calculation (case 22577 → 22573 mm³, guard 39255 mm³). Notch moved over the Pico and opened to the plate: case 22438 mm³ (−2.4 x 12 x 4.7 mm, as calculated).
No interference in the assembly (30 bodies).

## Open

- No PCB, controller or bottom plate modelled; the case is 8.7 mm deep inside (fits a flat hand-wired matrix and a header-less Pico under the free column, see Wiring).
- Reach: check with the user on a mockup that the hand sits centred over the 4 used columns.
