# Layout options for a motor-impaired user (learnings, 31 Oct 2026)

> **Update 16 Nov 2026:** none of these versions is the final design. The user wants normal QWERTZ positions, so the
> project builds a full-QWERTZ board (see [../REQUIREMENTS.md](../REQUIREMENTS.md)). Still used from here: the 24 mm
> grid, the keyguard and the palm rest.

For a user with spasticity, **accidental presses on neighbouring keys** limit typing more than raw speed.
So we vary the physical board first. All variants use the same Choc parts, base, pod and wiring
(see [choc-v1-stackup.md](choc-v1-stackup.md)).

| Assembly (`hardware/versions/<n>/`) | What changes | Key numbers |
|---|---|---|
| `H3A_Choc_0_Base` | Reference: H3A layout on Choc | 29 keys, 19.05 grid, caps 18 x 18 / 37.05 x 18 |
| `H3A_Choc_1_Keyguard` | + keyguard on 4 posts at the M2 holes | 4 mm thick, Z 10–14 (1 mm above caps), 16 mm holes, 3 mm walls |
| `H3A_Choc_2_BigKeys5x4` | 20 keys, new plate + keyguard, no 2u | 24 mm grid, 6 mm gaps, 18 mm guard holes, centred on the same base |
| `H3A_Choc_3_DishedCaps` | Dished keycaps only | cap 3 mm, 15 mm spherical dish, 1.2 mm deep; cap top Z 10 |
| `H3A_Choc_4_OneFinger5x4` | Option 2 + 6 mm keyguard with palm rest, one-finger keymap | rest 70 mm deep, flush at Z 16; 1 mm hole chamfers |
| `H3A_Choc_5_SplitLeft` | The 29 H3A keys split for one finger, left hand: index 5x4 flat, pinky 2x2 (left) and thumb 2x3 with 2u Space (right) on wings tilted 20° | case 264 x 140 x 31 mm, 24 mm pitch, 6 mm guards; H3A firmware |
| `H3A_Choc_6_RestThumb` | Palm rest in the middle, no keys under it: pinky module 3x4 (H3A cols 0–2) left, index module 3x4 (cols 3–5) right, thumb module 2x3 under the index module; separate printed cases | rest 50 x 196 mm, everything flush at Z 16 (26 mm high); H3A firmware |

Rebuild all: `python software/tools/build_assembly_choc.py` (or name one variant). Each part's STEP must sit next to its `.sc`;
re-export it after a change.

## Why these three

- **Keyguard:** the usual assistive-technology fix for spasticity and tremor. The hand rests and slides on the guard,
  and a finger, knuckle or typing stick drops into one hole. This closes project issue #6 (keyguard).
- **Big keys:** fewer and larger targets with wide gaps. The 5 x 4 layout is the **O8** family from the project
  analysis: score 108 vs. H3A 142, with 10–11 layer presses per 100 characters vs. 24
  (see `docs/H3A_Project_Summary.md`). The cost: letters are no longer in QWERTZ positions.
- **Dished caps:** guide the finger to the key centre without anything on top of the board. Weaker than a keyguard.

## Option 2 firmware (`software/h3a_qmk/keyboards/h3a_5x4/`)

- 4 x 5 matrix on the H3A pins without GP4 (row) and GP10 (column). Layers Base / Mirror / Num, all one-shot.
- **Draft key assignment, not the optimised O8.** The O8 assignment is not in the repo. Rule used: most frequent
  German characters (Space and e first) on the keys closest to the grid centre. Mirror sits next to Space, Shift one
  key from Space (Space → Shift is the most frequent German transition), Backspace and Num in corners.
- Enter, Esc, Tab, Ctrl, Alt and the digits are on the Num layer (two presses). This breaks the H3A requirement
  "on the base layer"; the project model shows digit placement costs about 1 %.
- Not compiled yet (QMK is not installed on this PC) and **not scored** with the project's Fitts model.

## Option 4: one hand, one finger (`H3A_Choc_4_OneFinger5x4` + `h3a_5x4/keymaps/one_finger`)

Same board as option 2, with a new one-piece **keyguard + palm rest** (`hardware/versions/4_one_finger/H3A_Keyguard_OneFinger_5x4_Choc.sc`).

What the web search found (1 Nov 2026), and what the part does about it:
- One-finger typists **steady the palm on the keyboard** ([IATP Makers case](https://makers.iltech.org/custom-left-handed-keyguard)):
  a hollow palm rest, `rest_d` = 70 mm deep, flush with the guard top (Z 16) so the hand slides from rest to guard.
  Stands on the table (Z −8.8) and touches the base front. Front edge R5, front corners R6 (comfort; printed
  rests that were "too angular" were a complaint).
- Commercial guards are 3/16"–1/4" acrylic; 1/8" "makes very shallow openings", thicker gives "more depth to avoid
  accidental touches" ([AskJAN](https://askjan.org/products/Computer-Keyboard-Keyguard.cfm),
  [specialneedscomputers.ca](https://specialneedscomputers.ca/products/custom-keyboard-keyguard)):
  `kg_t` 4 → **6 mm** (≈ 1/4"), so 7 mm from guard top to cap top.
- "Polished holes for smooth keyboarding": 1 mm lead-in chamfer on every hole's top rim.
- No source gave a tilt angle or hole size for one-finger users, so neither changed (18 mm holes, flat).

Part: 126.3 x 177.25 x 24.8 mm, 112 cm³; print it upside down (guard top on the bed), no supports.
Volume matched the hand calculation at every stage; `rest_d` 70 → 90 rebuilds cleanly; no interference in the
assembly (47 bodies). Not printed or tried with a user yet.

Firmware: the default 5x4 keymap has no arrows and needs two presses per shortcut
(one-shot Ctrl, then a key). The one-finger keymap adds an **Edit layer** (Num, Num; stays on until pressed again):
an inverted-T of arrows on the centre keys, Home/End, PgUp/PgDn, Del, Ctrl+←/→, and Undo/Redo/Copy/Cut/Paste/
Select all/Save as single keys. Letters are off in Edit, so the mode can't be missed. Not compiled yet.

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
