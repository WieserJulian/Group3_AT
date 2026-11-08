# Version 5 – Split, left hand, one finger (H3A keys)

The 29 H3A keys (same letters, same matrix, same firmware) spread into three clusters, so the hand tilts and rolls
between them instead of making small finger moves. The clusters follow the pinky, index and thumb zones (left hand:
pinky on the left, thumb on the right). Typing is still one finger, one key at a time.

| Cluster | H3A keys | Layout |
|---|---|---|
| Index (flat) | columns 1–5: digits and letters, `base / Mirror` as in H3A | 5 x 4, key centres x 0/±24/±48, y ±12/±36 |
| Pinky (left wing, 20° down) | column 0: Esc, Tab / Ctrl, Enter | 2 x 2, rows y 12/−12 |
| Thumb (right wing, 20° down) | thumb row: Space (2u) / Mirror, Shift / Bksp, Alt | 2 x 3, rows y −12/−36/−60 |

24 mm pitch, 18 x 18 caps (Space 42 x 18), 6 mm keyguards (18 mm holes, 1 mm lead-in chamfer) on every cluster.

## Firmware

Use `software/h3a_qmk/keyboards/h3a` (default keymap). Wire each switch to the matrix position of the same H3A key; the firmware
doesn't care where the switch sits.

## Parts

- `H3A_SplitCase_L` – one printed case, 263.8 x 140 x 31.2 mm, 2.4 mm walls, open bottom. Its top is the switch plate:
  1.2 mm under each cluster (Choc clips), 13.8 mm cutouts, D1.8 pilot holes for the guard posts, USB notch at the back.
  The cross-section follows `tent`, `x_h`, `s_end`, `z_bot`. **The wing cutouts do not**: they are sketches on fixed
  tilted planes. A new tilt angle means redrawing the wing sketches and changing `SPLIT_DEG`/`SPLIT_XH` in
  `software/tools/build_assembly_choc.py`.
- `H3A_Keyguard_Index_5x4`, `H3A_Keyguard_Side_2x2` (pinky), `H3A_Keyguard_Thumb_2x3` (42 mm Space hole).
- `H3A_Keycap_2u_24_Choc` – the common 2u cap with `key_pitch` 24 and `key_gap` 6 (42 x 18).

Wing hinge lines: x = ±68 mm on the plate top (Z 1.2). A wing point at slope distance s, y sits at
`R_y(±20°)·(±s, y, z − 1.2) + (±68, 0, 1.2)`.

## Checks

Volumes matched the hand calculation at every step (case 95703 mm³, guards 49279 / 15605 / 19935 mm³).
No interference in the assembly (62 bodies).

## Open

- **Print size:** 264 mm wide – too big for most beds; split the case at the hinges (3 prints) or print on a large bed.
- **Space key:** a single centre switch with no stabilizer (fine up to 2u, see choc-v1-stackup.md).
- **Missing parts:** Pico mount, bottom plate and palm rest aren't modelled.
- **Ergonomics:** 31 mm high at the centre. The 20° tilt and the cluster gaps are guesses; check them with the user.
