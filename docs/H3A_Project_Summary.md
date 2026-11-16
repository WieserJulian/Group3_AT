# H3A One-Handed Keyboard – Project Summary

> **Superseded (16 Nov 2026).** The user tried the printed H3A board and found the layout unfamiliar. The project
> now builds a full-QWERTZ keyboard without Mirror; see [REQUIREMENTS.md](REQUIREMENTS.md) and [PLAN.md](PLAN.md).
> This document is kept as background: the layout study, the movement model and the Cherry MX stack.

**Course:** KV Assistive Technologies and Accessibility (573.003), JKU Linz, WS 2026/27
**Project:** Projekt 3 – Personalized One-Handed Keyboard, Group 3
**Status:** CAD prototype (SolidCraft v0.16.2), 20 Oct 2026
**Project folder:** `C:\DEV\Group3_AT`

---

## 1. Goal

A one-handed keyboard for users with motor and cognitive impairments (e.g. spasticity) who type slowly, one key at a time. The base unit (housing, electronics, switch plate) stays fixed. The key layout can be changed by swapping keycaps or covers and reflashing the firmware (QMK).

Requirements:

| Requirement | Decision |
|---|---|
| Language / statistics | German text (UD German GSD + HDT corpora, ~24 M characters) |
| Modifiers | Shift and Ctrl as one-shot toggles (no chords) |
| Base layer must contain | Shift, Ctrl, Alt, Esc, Tab, Space, Backspace, Enter, digits 0–9 |
| Hands | Left- and right-hand versions |
| Connection / firmware | Wired USB-C, RP2040 (Raspberry Pi Pico), QMK |
| CAD | Open source / free tools |

---

## 2. Chosen layout: H3A

**H3 = Half-QWERTZ with frequency pairs; A = mirrored digit row on the base layer.**

Each key carries two characters: the **base** character and the character from the other QWERTZ half, typed with **Mirror** (a one-shot key). In every pair, the more frequent German character is on the base layer. Digits keep their normal order.

### Left-hand version (29 keys, 6 × 5 grid, 19.05 mm pitch)

Notation: `base / Mirror`

| Row | Col 0 | Col 1 | Col 2 | Col 3 | Col 4 | Col 5 |
|---|---|---|---|---|---|---|
| 0 – digits | Esc / ß | 1 / 0 | 2 / 9 | 3 / 8 | 4 / 7 | 5 / 6 |
| 1 | Tab / ü | p / q | o / w | e / i | r / u | t / z |
| 2 | Ctrl / ä | a / ö | s / l | d / k | f / j | h / g |
| 3 | Enter | - / y | . / x | c / , | m / v | n / b |
| 4 – thumb | Alt | Backspace | Shift | Space (2u, cols 3–4) | | Mirror |

- **Right-hand version:** the layout is mirrored horizontally. The edge column is on the right, and the thumb row reads Mirror · Space · Shift · Backspace · Alt. The digit row becomes 6/5 · 7/4 · 8/3 · 9/2 · 0/1 · Esc/ß.
- **Close pairs:** for `y/-` and `c/,` the two characters have similar frequencies in German. The choice above should be re-checked against the corpus [Med].

---

## 3. How it performs (model results)

All layouts were scored on German text with a Fitts'-law movement model for single-pointer typing (one key at a time, one-shot layers). The score is movement time relative to the best board (= 100); **lower is better**.

| Design | Hand | Digits on base layer | Digits on numpad layer | Mirror/layer presses per 100 chars | Keys (base / numpad) |
|---|---|---|---|---|---|
| O7 honeycomb (optimised) | L/R | **100** | 101 | 0–1 | 51 / 42 |
| O6 7×5 (optimised) | L/R | 103 | 104 | 0–1 | 51 / 42 |
| O8 5×4 + layer (optimised) | L/R | 108 | 109 | 10–11 | 36 / 27 |
| **H3 Half-QWERTZ, frequency pairs** | **L** | **142** | 142 | **24** | **29** / 25 |
| **H3 Half-QWERTZ, frequency pairs** | **R** | **142** | 142 | **24** | **29** / 25 |
| H2 Half-QWERTZ, thumb-optimised | L | 156 | 156 | 37 | 29 / 25 |
| H1 Half-QWERTZ, classic | L | 160 | 160 | 37 | 29 / 25 |
| H1 / H2 Half-QWERTZ | R | 180–181 | 181 | 51 | 29 / 25 |

### Findings

- **H3 is the best Half-QWERTZ board.** It is about 11–21 % faster than H1 and H2 in this model, and **the left and right versions score within 0.5 % of each other**. Classic Half-QWERTZ is strongly biased towards the left hand: 63 % of characters need no Mirror press on the left half, but only 49 % on the right.
- **Familiarity vs speed.** H3 is still about 42 % slower than the fully optimised grids. The Mirror key is the bottleneck: it is pressed for about every fourth character. What H3 gives in return is **familiar QWERTZ letter positions** and few keys (29), which suits users with cognitive impairments.
- **Digit placement barely matters.** A digit row on the base layer and a numpad layer differ by about 1 % in speed. H3A uses the base-layer row because it needs no mode switch.
- **Space → Shift** is the most frequent transition in German (nouns are capitalised), so Shift sits right next to Space.

### Model limits

- [Unverified] The Fitts' law constants come from studies with able-bodied users. The absolute numbers do **not** predict the speed of a user with spasticity. The ranking is stable across both corpora (values differ by under 2 %).
- Esc, Tab, Ctrl and Alt are placed but not scored, because there is no text statistic for how often they are used.
- A user study with the target group is still needed.

---

## 4. Hardware stack (CAD prototype)

Every part is a separate SolidCraft design in `parts\`, modelled in assembly coordinates. `assembly\H3A_Assembly.solidcraft` inserts all of them (62 placed parts).

| Layer | Part file | Z range (mm) | Content |
|---|---|---|---|
| Keycaps | `H3A_Keycap_1u` (28×), `H3A_Keycap_2u` (1×) | 8.6 – 16.2 (to be raised to 10.0 – 17.6) | 18 × 18 mm / 37.05 × 18 mm, solid dummies |
| Keys | `H3A_Switch` (29×) | −3.5 – 13.1 (Cherry MX version: −6.8 – 13.1) | MX switch dummy |
| Switch layer | `H3A_SwitchPlate` | 0 – 1.5 (Cherry MX version: −3.0 – 1.5) | 126.3 × 107.25 mm, 29 × 14 mm cutouts, 4 × M2 |
| Connector layer | `H3A_ConnectorLayer` | −5.1 – −3.5 | PCB dummy 115.3 × 96.25 × 1.6 mm |
| MCU | `H3A_MCU` | −6.1 – −5.1 | Raspberry Pi Pico dummy 21 × 51 × 1 mm |
| Base stand | `H3A_Base` | −12 – 0 | Tray with 5 mm walls, 4 standoffs, USB-C slot, 4 screw holes |

Overall size: **126.3 × 107.25 mm**. Height to the keycap top is about 28 mm without a tilt.

### Cherry MX reference

![Cherry MX switch drawing and PCB footprint](cherry_mx_drawing.png)

| Dimension | Value | Use in the model |
|---|---|---|
| Housing | 15.6 × 15.6 mm | Top housing |
| Below plate top | 5.0 mm | Bottom housing (14 × 14 mm, fits the 14 mm cutout) |
| Above plate top | 11.6 mm (stem 3.6 mm) | Top housing 8.0 mm + stem 3.6 mm |
| Pins below housing | 3.3 mm | Centre post and pins |
| Footprint (grid 1.27 mm, 1-pole) | Centre post Ø4.0 at (0, 0); pins Ø1.5 at (−3.81, 2.54) and (2.54, 5.08) | PCB holes / hot-swap socket position |
| LED / diode variant | Extra Ø1.0 holes | Not used |

Plate design for MX (Cherry MX version of the plate):
- **Cutouts:** 14.1 mm; nominal 14.0, +0.1 for FDM printing [Med].
- **Clip plate:** 1.5 mm thick where the switch clips grip.
- **Underside pockets:** 15.2 × 15.2 mm, so the clips can spring out.
- **Stiffener:** down to Z −3.0, but only inside the base pocket.

---

## 5. Known issues / open points

| # | Issue | Impact | Next step |
|---|---|---|---|
| 1 | Switch pins (to Z −6.8) collide with the Pico dummy under columns 2–3 | Interference in the assembly | Move the MCU (e.g. to the back edge, outside the switch grid) or use a smaller RP2040 board |
| 2 | The PCB dummy has no footprint holes | Switch pins pass through solid PCB | Add Ø4.0 / Ø1.5 holes or hot-swap socket cut-outs to `H3A_ConnectorLayer` |
| 3 | Keycaps (Z 8.6) overlap the Cherry MX top housing (up to Z 9.5) | Interference | Raise the keycaps by +1.4 mm (Z 10.0 – 17.6) |
| 4 | No 2u stabilizer for Space | The Space key will wobble | Add stabilizer cutouts once the stabilizer has been measured [Unverified] |
| 5 | The SolidCraft agent (Gemma) can't reach `C:\DEV` (folder limit: home folder only) | The agent can't build the assembly | Move the project into `C:\Users\julia\…`, use an external agent with `--allow-path`, or generate the assembly by script |
| 6 | No tilt and no keyguard yet | Ergonomics for spasticity | Next design round |
| 7 | Layout is model-based only | Real speed unknown | User test with the target group |

---

## 6. Files

```
C:\DEV\Group3_AT\
├── parts\       H3A_Base, H3A_ConnectorLayer, H3A_MCU, H3A_SwitchPlate,
│                H3A_Switch, H3A_Keycap_1u, H3A_Keycap_2u   (.solidcraft)
├── assembly\    H3A_Assembly.solidcraft  (all parts, 62 occurrences)
├── reference\   Group3_01.solidcraft     (first all-in-one model, superseded)
├── tools\       build_parts.py, build_assembly.py, scdoc.py, insert_test.solidcraft
├── export\      STL/STEP output for printing
├── docs\        this summary + Cherry MX drawing
└── README.md
```
