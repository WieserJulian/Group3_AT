---
title: "Project 3 – Personalized One-Handed Keyboard"
subtitle: "Requirements & Task List V3 (Group 3, WS 2026/27)"
date: "16 Nov 2026"
geometry: margin=2.2cm
fontsize: 10pt
colorlinks: true
---

**Scope:** One open-source keyboard in **one body**. It has the full QWERTZ layout the user already knows, with
larger keys, key rows curved to her hand, and a fixed key cluster for the right thumb on the right side. There is
no second device and no mirrored layout to learn. We design, build, program, flash and evaluate a working
prototype. CAD, firmware, documentation and findings are published open source.

**Timeline:** 30 Nov 2026 – 15 Jan 2027, 7 weeks, plus a preparation phase from 16 Nov. W4–W5 are the Christmas
break and are planned as light weeks.

**Team:** Inf-1, Inf-2 (informatics) · Med-1, Med-2 (medical engineering)

| Week | Dates |
|------|-------------------------------------------|
| W0 | 16 – 29 Nov (preparation) |
| W1 | 30 Nov – 6 Dec |
| W2 | 7 – 13 Dec |
| W3 | 14 – 20 Dec |
| W4 | 21 – 27 Dec (break) |
| W5 | 28 Dec – 3 Jan (break) |
| W6 | 4 – 10 Jan |
| W7 | 11 – 15 Jan (**presentation Mon 11 Jan**) |

**Final presentation:** Mon 11 Jan 2027, 09:00–12:30, room HF 9904. Slides, demo and keyboard must be ready by
Sun 10 Jan.

## Changes from V2

- **Layout decided: full QWERTZ, no Mirror.** The user tried the printed H3A board and found the layout
  unfamiliar; she wants the normal QWERTZ positions. Switching between a normal and a mirrored mapping would be
  one more thing to learn, so it is dropped.
- **One body.** The right-thumb keys are a fixed cluster on the same board, not a separate module.
- **New shape:** larger key pitch, rows curved as arcs and the board curved in height towards the hand.
- **Platform corrected:** the Raspberry Pi Pico has micro-USB, not USB-C.
- **New tasks:** preparation phase W0, parts order, printed size and curve test pieces, baseline measurement.
- **Fixed:** wrong references (R13, Vial in T5), `/web` folder, final assembly raised to Must.
- **Workload:** all firmware, CAD, electronics and repo work currently sits with Inf-1. User analysis, state of the
  art, evaluation and documentation move to the other three members.

---

# 1. Inputs

## Course brief (first meeting)

- Analyze the physical capabilities and individual requirements of a real user.
- Investigate existing one-handed keyboards and alternative input methods.
- Explore ergonomic layouts, key sizes and mechanical assistance.
- Design a personalized, 3D-printable keyboard prototype or input aid.
- Build and evaluate a physical prototype. Full functionality is not required.

## User analysis from the videos (to be confirmed with the user, see T1)

| | Left hand | Right hand |
|----------|------------------------------------|------------------------------------|
| **Can do** | Types with the **middle finger (main finger)** and the index finger; key combos with middle + index finger; operates the mouse, left-click with the index finger | Types with the **thumb**; key combos with the right thumb + left index finger |
| **Limits** | Thumb, ring finger and pinky are never used; right-click on the mouse is hard | No finger except the thumb is used; can't operate the mouse (probably just unfamiliar); also reaches across to the left side of the keyboard (long way) |

**General problems:**

- The numpad goes unused. Everything right of Enter is unusable, and so are the F-keys.
- The right hand is constantly bent at an angle, so using the mouse with it is probably hard.
- Range of motion is small while the left hand is on the mouse.
- Index and middle finger seem to swap on the lower keyboard rows, which looks unintentional in the video.
- The other fingers seem to be used mainly for capital letters (Shift combos).

## First user test (printed H3A board, 29 keys)

- The user handled the printed, unwired H3A board (`hardware/print/`).
- **Finding:** the layout is unfamiliar. She wants the letters at their normal QWERTZ positions.
- Not yet tested: typing on a working board, key size, keyguard, curve, thumb cluster.

## Repo and hardware status (16 Nov 2026)

| Area | Status |
|------------|----------------------------------------------------------------|
| Controller | In hand: Raspberry Pi Pico (RP2040) with soldered headers, micro-USB |
| Switches | In hand: more than 30 Kailh Choc V1; about 50 are needed |
| Printing | 3D printer access; H3A base, switch plate and keycaps are printed |
| To order | About 25 more Choc V1 switches, 1N4148 diodes, wire, M2 screws |
| CAD | V0–V6 in `hardware/versions/`. Reused: Choc switch, cap and plate cutout from `hardware/common/`, the 24 mm keyguard and palm rest idea from V2/V4, the parametric case from V6 |
| Firmware | QMK `h3a` and `h3a_5x4` with one-shot modifiers and an Edit layer with single-key shortcuts. Nothing has run on hardware yet |
| Missing | Keyboard definition and keymap for full QWERTZ, the curved body, LICENSE |

---

# 2. Decisions

| ID | Decision | Reason |
|----|--------------------------------------|--------------------------------------|
| D1 | Full QWERTZ with digit row, about 50 keys, no Mirror | User wants familiar positions; nothing new to learn |
| D2 | One body with a fixed right-thumb cluster on the right side | Two parts would be harder to learn and to place |
| D3 | Larger keys: target pitch 24 mm, final value from the test pieces in T1 | Larger targets for one-finger typing (R8) |
| D4 | Rows as arcs and a curve in height, built from flat segments joined at an angle | Shorter finger travel on a wide board; each segment fits the print bed and takes flat switches |
| D5 | Shift, Ctrl and Alt are one-shot keys that also work when held | No simultaneous presses (R2); already implemented in the keymaps |
| D6 | One Pico, one matrix of 5 rows × 11 columns, hand-wired | 16 of 26 GPIO pins; no PCB lead time; wires follow the curve |
| D7 | Micro-USB instead of USB-C | The Pico in hand has micro-USB |

**Accepted cost of D1 and D3:** a board with 11 columns at 24 mm pitch is about 265 mm wide, against about 210 mm
for the same keys on a standard keyboard. The finger travels further than on the earlier compact designs. The arcs
(D4) reduce this, and the right thumb can take keys on the right side as she does today. The effect is not
modelled and must be measured in T13.

## Target layout (draft, to be approved in T6)

    1  2  3  4  5  6  7  8  9  0  ß
    q  w  e  r  t  z  u  i  o  p  ü
    a  s  d  f  g  h  j  k  l  ö  ä
    y  x  c  v  b  n  m  ,  .  -  Edit

    Right-thumb cluster:  Space  Shift  Enter  Backspace  Ctrl  Alt

Rows are drawn straight here; on the board they are arcs. The Edit layer stays on until left and holds arrows,
Esc, Tab, the Office shortcuts as single keys and the F-keys.

---

# 3. Requirements

Priority: **M** = Must · **S** = Should · **C** = Could

| ID | Requirement | Prio | Source |
|----|------------------------------------------------|----|----------------|
| R1 | The input system is one keyboard in one body with one controller, one USB cable and one firmware. | M | Team decision |
| R2 | No function needs a simultaneous key press. Shift, Ctrl and Alt are one-shot keys; holding them also works. | M | Videos |
| R3 | No key requires the left thumb, ring finger or pinky, or any right-hand finger except the thumb. | M | Videos |
| R4 | The right-thumb cluster is part of the body. Its position and angle are taken from measurements of the bent right hand. | M | Videos |
| R5 | Letters, digits and umlauts sit at their normal QWERTZ positions on the base layer. There is no mirrored or alternative letter layout. | M | User test |
| R6 | The key rows are curved to the user's hand movement, in the plane and in height, so the keys are reached with little arm movement. | M | Team decision |
| R7 | There are no zones she can't use: no numpad and no F-row on the base layer; rarely used functions sit on a layer. | M | Videos |
| R8 | Keys are larger and further apart than on a standard keyboard (target pitch 24 mm). | M | Videos, V2/V4 |
| R9 | The user's most-used Office shortcuts need one key press each, on a layer that stays on. | M | Team decision |
| R10 | A keyguard reduces accidental presses, including the unintended finger swaps. | S | Videos, V1/V4 |
| R11 | The keyboard is open source: CAD, firmware and documentation in a public repository with licenses. | M | Team decision |
| R12 | The firmware is installed by RP2040 UF2 drag-and-drop. | S | Team decision |
| R13 | An outside maker can rebuild the keyboard from the documentation. | M | Team decision |
| R14 | The keyboard is evaluated with the real user and compared with her current keyboard. | M | Course brief |
| R15 | A web-based configurator (e.g. Vial) for remapping without reflashing. | C | Team decision |
| R16 | Mouse functions (right-click, cursor) on the keyboard. | C | Videos |
| R17 | A web flasher installs the firmware from the browser. Side project; UF2 drag-and-drop (R12) stays the supported way. | C | Side project |

---

# 4. Tasks

Status: **OPEN** · **PARTIAL** · **DONE**

## Phase 0 – Preparation (W0, 16 – 29 Nov)

- [ ] **T0 – Agree on V3** · all · by Fri 20 Nov · OPEN
    - Confirm the decisions D1–D7 and put names on the roles Inf-1, Inf-2, Med-1, Med-2.
    - Ask the user and the course whether sessions are possible in the break and on 4 – 5 Jan (6 Jan is a public holiday).
    - *Done when:* nobody objects and the session dates are booked.

- [ ] **T1a – Order parts** · Inf-1 · by Fri 20 Nov · OPEN
    - 25 Choc V1 switches, 60 1N4148 diodes, wire, M2 screws. The Pico is in hand.
    - *Done when:* the order is placed.

- [ ] **T1b – Size and curve test pieces** · Inf-1 · W0 · OPEN
    - Print unwired strips of five keys with keyguard at 19, 21.5 and 24 mm pitch, with matching cap sizes.
    - Print two short row segments with different arc radii and tilt angles.
    - *Done when:* the pieces are ready for the first user session (T1).

## Phase 1 – Analysis & Decisions (W1–W2)

- [ ] **T1 – Confirm and complete the user analysis** · Med-1, Med-2 · W1 · PARTIAL
    - Confirm the video findings: main finger, thumb use, finger swaps.
    - With the test pieces: choose the key pitch, cap size, keyguard height, arc radius and tilt.
    - Measure the reach of the left finger without moving the arm, and the resting position and angle of the right
      thumb (input for the thumb cluster).
    - **Baseline:** record speed and errors on her current keyboard with a fixed text (needed for T13).
    - Collect and rank the Office shortcuts she uses most.
    - *Done when:* `docs/user-analysis.md` holds the confirmed profile, the measurements, the baseline and the
      ranked shortcut list.

- [ ] **T2 – State of the art** · Med-2, Inf-2 · W1 · OPEN
    - Compare one-handed keyboards, large-key and keyguard keyboards, curved and ergonomic keyboards and
      alternative input methods on price, layout, configurability and openness.
    - *Done when:* there is a comparison table with at least 8 products or projects and lessons learned.

- [ ] **T3 – Repo cleanup, archive & licensing** · Inf-2 · W1 · PARTIAL
    - Keep the current structure: `hardware/`, `software/`, `bootable/`, `docs/`.
    - Move V0–V6 and the old Cherry MX parts to `archive/`, each with a one-line reason. `hardware/common/` stays.
    - Add licenses: GPL-2.0-or-later for the firmware (QMK), CERN-OHL or CC BY-SA for hardware and documents.
    - Untrack `.idea/`, `__pycache__/` and `*.bak`; remove the duplicates in the repo root
      (`H3A_Project_Summary.md`, `cherry_mx_drawing.png`) after comparing them with the copies in `docs/`.
    - *Done when:* the repo is public, clean, licensed and has an updated README.

- [ ] **T4 – Electrical architecture & BOM** · Inf-1 · W1 · OPEN
    - One Pico, 5 rows × 11 columns, one diode per switch; pin map and wire routing across the body segments.
    - *Done when:* there is a wiring diagram, a pin map and a BOM for the complete keyboard.

- [ ] **T5 – Geometry spec** · Inf-1, Med-1 · W1–W2 · OPEN
    - Turn the T1 measurements into numbers: pitch, arc radius and centre, tilt per segment, position and angle of
      the thumb cluster, palm rest height.
    - *Done when:* the numbers are written down as CAD parameters and checked against a paper print at full size.

- [ ] **T6 – Layout & keymap spec** · Med-1, Inf-2 · W2 · PARTIAL
    - Confirm the base layer from the draft in section 2 and the six thumb keys.
    - Define the Edit layer: arrows, Esc, Tab, F-keys and the Office shortcuts from T1.
    - *Done when:* the keymap diagram is approved by the user.

## Phase 2 – Design & Build (W2–W5)

- [ ] **T7 – CAD V7** · Inf-1, Med-2 · W2–W3 · OPEN
    - Body from flat segments (switch plate and case), joined at the angles from T5; each segment fits the print bed.
    - Thumb cluster as part of the right segment. Keyguard and palm rest. Pico mount and micro-USB opening.
    - **Fallback:** if the height curve is not ready by Wed 16 Dec, iteration 1 is flat with arc rows only.
    - *Done when:* the assembly has no interference and STEP/STL files are ready to print.

- [ ] **T8 – Electronics & wiring** · Inf-1 · W3 · OPEN
    - Hand-wire the matrix according to T4.
    - *Done when:* every key registers in a matrix test.

- [ ] **T9 – Firmware** · Inf-1 · W2–W3 · PARTIAL
    - New QMK keyboard definition (5 × 11 matrix) and a QWERTZ keymap with one-shot modifiers and the Edit layer,
      taken from the existing `one_finger` keymap.
    - Test the matrix early with a few loose switches on the Pico. Build the UF2 and publish it in `bootable/`.
    - *Done when:* the keyboard types according to the T6 spec.

- [ ] **T10 – Iteration 1** · Inf-1, Med-2 · by Sun 20 Dec · OPEN · **Must**
    - Print, assemble, wire and flash the complete keyboard.
    - Short test with the user before the break: reach, key spacing, curve, keyguard, thumb comfort, stability.
    - *Done when:* the user has typed on the complete keyboard and the change list is written down.

- [ ] **T11 – Iteration 2** · Inf-1, Med-2 · W4–W5, by Sun 3 Jan · OPEN · **Must**
    - Only changes from the T10 list. No new features.
    - *Done when:* the final keyboard is assembled and working.

## Phase 3 – Evaluation & Release (W6–W7)

- [ ] **T12 – Test protocol** · Med-1, Med-2 · W3 · OPEN
    - Tasks for typing (with capitals and umlauts) and Office shortcuts; questionnaire such as SUS or NASA-TLX.
    - *Done when:* the protocol is written and tried once inside the team.

- [ ] **T13 – User evaluation** · Med-1, Med-2 · Mon 4 – Tue 5 Jan · OPEN
    - Measure speed, error rate, unintended presses, comfort and fatigue; compare with the T1 baseline.
    - *Done when:* there is an evaluation report with results and redesign suggestions by Thu 7 Jan.

- [ ] **T14 – Documentation & open-source release** · Inf-2 (lead), Med-1, Med-2 · W6–W7 · OPEN
    - Build guide (BOM, print settings, wiring, flashing) with photos and diagrams.
    - User analysis, design rationale, layout, limitations and open questions.
    - One-page "how it works" explainer and a short demo video.
    - *Done when:* an outsider can rebuild the keyboard from the documentation. Draft by Sun 10 Jan, final release
      by Fri 15 Jan.

- [ ] **T15 – Final presentation** · all · Thu 7 – Sun 10 Jan, presentation **Mon 11 Jan** · OPEN
    - Slides: user analysis, requirements, build, evaluation results, open-source release.
    - Live demo; bring a spare micro-USB cable and a laptop with the UF2.
    - Rehearse on Fri 8 Jan and assign speakers.
    - *Done when:* the slides and a working demo are ready on Sun 10 Jan.

## Backlog (optional, not scheduled)

- **B1 – Web configurator (R15):** Vial or another browser-based tool for remapping without reflashing. Macro pad: done
  on branch `MacroPad` (`web/flasher/`, QMK keymap `h3a_macro:via`), untested on hardware. Edits go to a draft that
  can be saved under a name; "Apply to pad" writes it to the pad.
- **B2 – Mouse functions (R16):** right-click and cursor keys through QMK `mousekey`.
- **B3 – Custom PCB:** flexible or segmented PCB instead of hand-wiring, after the presentation.
- **B4 – Web flasher (R17):** hobby side project, nice to have. A spike exists on the branch
  `ccr-9649fee4-6nzxjp` under `web/flasher/` and is untested on hardware. It takes no time from T0–T15 and is not
  needed for the presentation. Merge it into `master` once it has flashed a real Pico. Now on branch `MacroPad`. Also ships as a
  Windows desktop app (`web/desktop/`, Electron); tag `vX.Y.Z` builds a GitHub Release with the installer and the
  `.uf2` files (`.github/workflows/desktop.yml`).

---

# 5. Risks

| Risk | Effect | Response |
|------------------------------|------------------------|--------------------------------------|
| All technical work sits with one person | Any delay stops the build | Other members take T1, T2, T3, T6, T12–T14 completely; Med-2 helps with CAD, printing and assembly |
| The curved body is a new design, due in two weeks | Iteration 1 is late | Flat fallback in T7; the curve can follow in iteration 2 |
| The board is too wide for her reach at 24 mm pitch | Tiring arm movement | Pitch is chosen with the test pieces in T1; a paper print is checked in T5 |
| The fixed thumb cluster is at the wrong place | Thumb keys unusable | Measure in T1; the cluster is on its own segment, so only that segment is reprinted |
| User not available in the break or on 4 – 5 Jan | No iteration test, no evaluation | Book the dates in T0; fallback is evaluation on Thu 7 Jan |
| Hand-wiring faults on about 50 keys | Dead keys in the demo | Matrix test after wiring; spare switches and diodes are in the order |
