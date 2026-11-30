# Version 7 – Macro pad 5x3 (left hand, Word shortcuts)

A separate shortcut pad beside the main keyboard. 14 keys, no modifiers; the right column is free.

    | Fett      | Kursiv    | Unterstr. | Seitenumbr. | frei |   Formatieren (blue)
    | Alles mark| Ausschn.  | Kopieren  | Einfügen    | frei |   Zwischenablage (green)
    | Rückgängig (2u)       | Wiederh.  | Speichern   | frei |   Sicherheit (orange)

24 mm pitch, 18 x 18 caps (Rückgängig 42 x 18, one centre switch at x −36, no stabilizer), 6 mm keyguard with
1 mm lead-in chamfer, guard top at Z 16 (26 mm above the table). Pad centre = origin; key centres x 0/±24/±48, y 0/±24.

## Parts

- `H3A_MacroCase_5x3` – 134 x 86 x 11.2 mm, open bottom, 2.4 walls, top = switch plate (1.2 mm under the keys,
  13.8 cutouts, 2u cutout centred at x −36), D1.8 guard pilots, 12 x 4 cable notch in the back wall. Parameters
  `cols`, `rows`, `pitch`, `z_bot`; the bottom-row cuts follow `cols`.
- `H3A_Keyguard_Macro_5x3` – 134 x 86 x 6, 4 posts with M2 holes on the case pilots. The chamfer picks are for 5x3 only.
- Reused: common Choc switch and 1u cap, `5_split_left/H3A_Keycap_2u_24_Choc`.
- Assembly: `python software/tools/build_assembly_choc.py H3A_Choc_7_MacroPad`. Everything sits in one sub-assembly
  `H3A_MacroPad` (case, guard, 14 switches, 13 + 1 caps), placed once at the origin, so it can be dropped next to
  another keyboard as a single component.

## Wiring (Pico, hand-wired)

Pico **without headers**, glued flat under the free right column with the **component side facing the table**
(PCB back on the plate underside at Z −1.3, x 37.5…58.5, y −10.4…40.6, USB against the back wall). The 3 free
switches stay out. USB exits through the `cable_notch` (12 x 8.7 mm at x 42…54, moved over the Pico).

Matrix 3 rows x 4 cols, 11 keys, 1N4148 per key, COL2ROW (diode band → row wire). Only the Pico's inner pin row
(towards the keys) is used, pins 21–29:

| Signal | GPIO | Pico pin | Keys |
|--------|------|----------|------|
| R0 | GP16 | 21 | Fett, Kursiv, Unterstr., Seitenumbr. |
| R1 | GP17 | 22 | Alles mark., Ausschn., Kopieren, Einfügen |
| R2 | GP18 | 24 | Rückgängig, Wiederh., Speichern |
| C0 | GP19 | 25 | x −48 + Rückgängig (x −36) |
| C1 | GP20 | 26 | x −24 (no row-2 key) |
| C2 | GP21 | 27 | x 0 |
| C3 | GP22 | 29 | x +24 |

Bottom view (case upside down, keys on the table, **back wall / USB away from you** – X is mirrored here):

    back wall ─────────────[ USB notch ]─────────────────────────────────────────────┐
    │  ┌──────┐  ··········· column leads run in the gap y≈+36 or y≈−12 ··········  │
    │  │ PICO │                                                                     │
    │  │ USB↑ │    C3(x+24)      C2(x0)        C1(x−24)      C0(x−48)               │
    │  │      │      │             │             │             │                    │
    │  │   29●├─C3   [Seitenumbr]─D─[Unterstr.]─D─[Kursiv]───D─[Fett]────── R0      │
    │  │   27●├─C2     │             │             │             │                    │
    │  │   26●├─C1   [Einfügen]──D─[Kopieren]──D─[Ausschn.]──D─[Alles mark]── R1    │
    │  │   25●├─C0     │             │             │             │                    │
    │  │   24●├─R2   [Speichern]─D─[Wiederh.]──D─  (none)    ──[Rückgängig 2u]─ R2  │
    │  │   22●├─R1                                               ↑ C0 jogs to x−36  │
    │  │   21●├─R0                                                                  │
    │  └──────┘                                                                     │
    front ────────────────────────────────────────────────────────────────────────────┘

Order of work: (1) bend each diode's anode leg onto one switch pin, cathode legs along the row, solder them into one
bare row bus per row; (2) insulated wire (or enamelled) down each column on the other switch pin; (3) one lead per
row/column to the Pico pad; (4) flash and test each row before the next (PLAN step 12). Keep the wiring under
Z −6 clear of the switch bodies: 8.7 mm cavity minus ~5 mm Choc housing + pins leaves ~3.7 mm.

**3D wiring layout:** `H3A_MacroPad_Wiring_5x3.sc` (case at 30 % opacity + Pico, 7 pads, 11 diodes, wires as
coloured bodies; regenerate with `gen_wiring_layout.py`). Rows red/orange/yellow (bare bus at Z −6.5, leads at Z −8.7),
columns blue/cyan/purple/pink (insulated, Z −7.5). Choc pin 1 (column) at key +(0, 5.9), pin 2 (diode) at +(5, 3.8);
diode band towards the row bus. Columns drop under the bottom row (y −34…−38) and rise in lanes x 34.2–36.9 to the
Pico; rows run in lanes x 31.5–33.3. Row leads cross the column leads near the Pico (fine with insulated wire,
28–30 AWG). Check the switch pin positions against a real switch before soldering.

Firmware: new keyboard definition `h3a_macro` with rows `GP16–GP18`, cols `GP19–GP22`, `diode_direction: COL2ROW`.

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
