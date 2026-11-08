# Choc V1 stack-up and keycaps (learnings, 31 Oct 2026)

What we learned moving H3A from Cherry MX to Kailh Choc V1 (Choc Brown). Values marked
**[Unverified]** still need a caliper check on a real switch.

## MX vs. Choc: they do not mix

- `hardware/assembly/H3A_Assembly_mcp.solidcraft` is an **MX** model: 19.05 mm grid, `H3A_Switch` has an MX **cross**
  stem (arms 4.0 x 1.2 mm, 3.6 mm tall, Z 9.5–13.1), 5.0 mm from PCB top to plate top.
- `hardware/parts/H3A_Switch_V1.solidcraft` is an older MX block (15.6 x 15.6, Z −3.5–13.1), **not** a Choc switch.
- Choc V1 keycaps have two legs (slots 1.2 x 3.0, 5.7 mm apart). They do not fit an MX stem.
- Decision: **Choc switches on the 19.05 mm grid**, so Base outline, controller pod and MCU stay unchanged.

## Switch reference (Kailh Choc V1)

Drawing: [docs/kailh_choc_v1_drawing.png](../kailh_choc_v1_drawing.png) (top, side and bottom view).

| Value | mm | Source |
|---|---|---|
| Stem slots | 1.20 x 3.00, pitch 5.70 along X | datasheet values given in the task |
| Stem height above housing / travel | 3.0 / 3.0 | datasheet values given in the task |
| Housing / plate cutout | 15.0 x 15.0 / 13.8 x 13.8 | datasheet values given in the task |
| Plate thickness | 1.2 (clips grip ≤ 1.3) | [Sofle #136](https://github.com/josefadamcik/SofleKeyboard/issues/136), [Keyboardio forum](https://community.keyboard.io/t/low-profile-switches-on-atreus/4725) |
| Plate bottom to PCB top | 1.0 | [Printables Choc plate fork](https://www.printables.com/model/262231-kalih-choc-v1-plate-support-fork) |
| Housing top above plate top | 2.8 (Z 4.0) | Kailh drawing (housing 5.0 = 2.8 above + 2.2 below the flange) |
| Stem block | 10 x 4.5 | **[Unverified]** guess |
| Centre post / side posts | Ø3.2 / 2 x Ø1.8 at x ±5.5, 2.65 long below the housing | Kailh drawing |
| Electrical pins | (0, −5.9) and (−5.0, −3.8), 3.0 long below the housing; Ø0.8 **[Unverified]** | Kailh drawing (bottom view turned to our axes: stem slots along X, as the KiCad Choc footprint) |

## Z stack used in `hardware/versions/` (plate bottom = Z 0, same as MX)

| Part | MX (Z) | Choc (Z) |
|---|---|---|
| Keycap | 10.0 – 14.7 | 4.2 – 9.0 (legs 4.2–7.0, cap 7.0–9.0) |
| Switch | −6.8 – 13.1 | −1.0 – 7.0 |
| Switch plate | 0 – 1.5, 14.0 cutouts | 0 – 1.2, 13.8 cutouts |
| PCB dummy | −5.1 – −3.5 | −2.6 – −1.0 |
| Base standoffs (top) | −5.1 | −2.6 (+2.5 mm) |

- **Check this:** cap underside (Z 7.0) to housing top (Z 4.0) = 3.0 mm = full travel, so **no margin**. Fix once the
  housing height is measured (`housing_top_z` in `hardware/common/H3A_Switch_Choc.sc`, `CAP_Z` in
  `software/tools/build_assembly_choc.py`).
- The switch dummy has its posts and pins (Kailh drawing, bottom Z −4.0). **The common PCB dummy
  (`H3A_ConnectorLayer_Choc`) still has no footprint holes**, so versions 0–4 report 29 pin/PCB interferences
  (22.6 mm³ each). Version 6's PCB dummies have the holes (Ø3.4 centre, Ø1.9 posts, Ø1.2 pins) and are clean.

## Keycap rules

- Cap size = `units × pitch − gap`. Native Choc grid: 18 x 17, gap 0.5 → 1u 17.5 x 16.5, 2u 35.5 x 16.5.
  On our 19.05 grid: gap 1.05 → 1u **18 x 18**, 2u **37.05 x 18** (same as the MX dummies).
- All caps are one parametric design (`hardware/common/H3A_Keycap_*_Choc.sc`, `hardware/common/keycaps/*.sc`): `cap_t` 2.0 solid, `edge_r` 1.0, `top_fillet` 0.6,
  legs `(leg_w − fit_clear) x (leg_l − fit_clear)` x 2.8, `leg_chamfer` 0.3. Size comes from `key_units`,
  `key_pitch_x/y`, `key_gap`.
- A single centre switch for the 2u space key (no stabilizer). Fine for 1.5u–2u; wider needs a Choc stabilizer.
- **FDM fit test pending:** `hardware/common/keycaps/choc_v1_cap_fit_0.00…0.20.stl` (fit_clear 0.00–0.20, the value is
  engraved under the cap). Print, try on a real switch, then set `fit_clear` for all caps. Current default 0.10.
