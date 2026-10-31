# Layout options for a motor-impaired user (learnings, 31 Oct 2026)

For a user with spasticity, **accidental presses on neighbouring keys** limit typing more than raw speed.
So we vary the physical board first. All variants use the same Choc parts, base, pod and wiring
(see [choc-v1-stackup.md](choc-v1-stackup.md)).

| Assembly (`assembly/choc/`) | What changes | Key numbers |
|---|---|---|
| `H3A_Choc_0_Base` | Reference: H3A layout on Choc | 29 keys, 19.05 grid, caps 18 x 18 / 37.05 x 18 |
| `H3A_Choc_1_Keyguard` | + keyguard on 4 posts at the M2 holes | 4 mm thick, Z 10–14 (1 mm above caps), 16 mm holes, 3 mm walls |
| `H3A_Choc_2_BigKeys5x4` | 20 keys, new plate + keyguard, no 2u | 24 mm grid, 6 mm gaps, 18 mm guard holes, centred on the same base |
| `H3A_Choc_3_DishedCaps` | Dished keycaps only | cap 3 mm, 15 mm spherical dish, 1.2 mm deep; cap top Z 10 |

Rebuild all four: `python tools/build_assembly_choc.py` (after re-exporting changed parts to `export/choc/`).

## Why these three

- **Keyguard:** the usual assistive-technology fix for spasticity and tremor. The hand rests and slides on the guard,
  and a finger, knuckle or typing stick drops into one hole. This closes project issue #6 (keyguard).
- **Big keys:** fewer and larger targets with wide gaps. The 5 x 4 layout is the **O8** family from the project
  analysis: score 108 vs. H3A 142, with 10–11 layer presses per 100 characters vs. 24
  (see `docs/H3A_Project_Summary.md`). The cost: letters are no longer in QWERTZ positions.
- **Dished caps:** guide the finger to the key centre without anything on top of the board. Weaker than a keyguard.

## Option 2 firmware (`h3a_qmk/keyboards/h3a_5x4/`)

- 4 x 5 matrix on the H3A pins without GP4 (row) and GP10 (column). Layers Base / Mirror / Num, all one-shot.
- **Draft key assignment, not the optimised O8.** The O8 assignment is not in the repo. Rule used: most frequent
  German characters (Space and e first) on the keys closest to the grid centre. Mirror sits next to Space, Shift one
  key from Space (Space → Shift is the most frequent German transition), Backspace and Num in corners.
- Enter, Esc, Tab, Ctrl, Alt and the digits are on the Num layer (two presses). This breaks the H3A requirement
  "on the base layer"; the project model shows digit placement costs about 1 %.
- Not compiled yet (QMK is not installed on this PC) and **not scored** with the project's Fitts model.

## Also worth trying (no CAD change)

- Windows *Filter Keys* (slow keys, bounce keys, repeat off) to ignore very short or repeated presses.
- Heavier Choc V1 switches (e.g. Choc Black, about 60 gf; **check the datasheet**) so a light brush does not trigger
  a key.
- Tilt and a palm rest (project issue #6).

## Next steps

1. Score the draft 5 x 4 keymap with the layout model; use the real O8 assignment if it turns up.
2. Print option 1 (keyguard) and option 2, and run a short test with the target user. The model's Fitts constants
   are from able-bodied users, so only a user test decides.
3. Measure a Choc switch, then update `housing_top_z`, the stem size and `CAP_Z`, and rebuild.
