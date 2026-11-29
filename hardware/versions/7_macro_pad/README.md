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

## Firmware

Free keys (right column) → `KC_NO`. Fit blank caps (or leave the switches out). Macros should save, clear and restore
active modifiers (sticky Shift/Ctrl/Alt on the main keyboard would otherwise change e.g. Fett into Ctrl+Shift+Alt+F).
Later options for the free keys: Suchen (Ctrl+F), Drucken (Ctrl+P), Neu (Ctrl+N).

## Right hand

Mirror in X (free column on the left, Rückgängig stays in the corner under the strongest finger). Not modelled yet.

## Checks

Volumes matched the hand calculation (case 22577 → 22573 mm³, guard 39255 mm³).
No interference in the assembly (30 bodies).

## Open

- No PCB, controller or bottom plate modelled; the case is 8.8 mm deep inside (fits a flat hand-wired matrix, not a Pico with headers).
- Reach: check with the user on a mockup that the hand sits centred over the 4 used columns.
