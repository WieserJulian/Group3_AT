# Version 6 – Palm rest in the middle + thumb module (H3A keys, left hand)

The palm rests in the middle on a key-free rest. The pinky types on the module to the left of it, the index finger on the
module to the right, and the thumb on a thumb module under the index module. Same 29 keys, matrix and firmware as H3A.

    [ Pinky 3x4 ] [ REST ] [ Index 3x4 ]
                  [ REST ] [ Thumb 2x3 ]

| Module | H3A keys | Centre (x, y) mm |
|---|---|---|
| Pinky | columns 0–2 (Esc/Tab/Ctrl/Enter column + the next two) | (−68, −12), 12 mm lower than the index module because the pinky is shorter |
| Index | columns 3–5 | (68, 0) |
| Thumb | thumb row: Space (2u, top row) / Mirror, Shift / Bksp, Alt | (56, −98) |
| Palm rest | – | (0, −43), 50 x 196 mm |

All flat, 24 mm pitch, 18 x 18 caps (Space 42 x 18), 6 mm keyguards, guard and rest tops flush at Z 16 (26 mm above the
table), so the hand slides from the rest onto the guards.

## Firmware

`software/h3a_qmk/keyboards/h3a` (default keymap). Wire each switch to the matrix position of the same H3A key.

## Parts

- `H3A_ModuleCase_3x4` – used twice (pinky, index). 86 x 110 x 11.2 mm, open bottom, 2.4 walls, top = switch plate
  (1.2 mm under the keys, 13.8 cutouts), D1.8 guard pilots, a 12 x 4 cable notch in **both** side walls (so one part
  works on either side of the rest). Parameters `cols`, `rows`, `z_bot`.
- `H3A_ThumbCase_2x3` – the same design with `cols` 2, `rows` 3, the top row one centre cutout for the 2u Space.
- `H3A_Keyguard_3x4` – parametric (`cols`, `rows`); the hole chamfer picks are for 3x4 only.
- `H3A_PalmRest` – hollow, open bottom, front top edge R5, cable notches facing each module, USB notch at the back.
  The controller (Pico) goes inside; no mount modelled yet.
- `H3A_PCB_3x4`, `H3A_PCB_Thumb_2x3` – PCB dummies (outline + switch centre holes). PCB layout: [PCB_PLAN.md](PCB_PLAN.md).
- `hardware/common/H3A_Pico_RP2040` – Raspberry Pi Pico with soldered male headers (51 x 21 x 1, datasheet holes and pin grid,
  USB/RP2040/BOOTSEL blocks, header strip 2.5 + pins 6 mm), soldered into `H3A_RestBoard` (40 x 68), which is screwed
  to 4 posts inside the rest. USB in the back notch.
- Reused: `5_split_left/H3A_Keyguard_Thumb_2x3`, `5_split_left/H3A_Keycap_2u_24_Choc`, common switch and caps.

Every part prints on a normal bed (largest: rest, 50 x 196 mm). The module centres live in `PINKY_C`, `INDEX_C`,
`THUMB_C`, `REST_C` in `software/tools/build_assembly_choc.py`. **The rest's cable notches are at fixed y**: if you move a
module, move its notch in `H3A_PalmRest.sc` too.

## Checks

Every part's volume matched the hand calculation (case 19079, thumb case 13006, guard 33450, rest 50064 mm³).
PCB dummies 11155 / 5651 mm³, rest board 4277 mm³, Pico 1973 mm³, rest with posts 51011 mm³.
No interference in the assembly (70 bodies, PCBs, rest board and Pico included).

## Open

- **Ergonomics are guesses:** rest width 50 mm, pinky offset 12 mm, the thumb position. Try them with the user and
  change the numbers above.
- **Pinky load:** the pinky gets 12 keys. A 2-column pinky / 4-column index split is one `cols` change per part.
- Modules aren't joined to each other or the rest yet (no clips/screws), and there's no bottom plate or Pico mount.
