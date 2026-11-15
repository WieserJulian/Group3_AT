# Project 3 – Personalized One-Handed Keyboard
## Requirements & Task List (Group 3, WS 2026/27)

**Scope:** One open-source device, built as a working prototype. It has two modules that share one microcontroller and one USB connection:
1. **Left module:** a 5×4 one-finger keyboard for typing (half layout, the second half of the alphabet is reached through Mirror).
2. **Thumb pad:** a small pad for the right thumb. It carries Mirror, the modifiers and the user's most-used shortcuts as single keys. It replaces both the former "right-thumb module" and the former separate macro pad.

The focus is on hardware. A web configurator and a web flasher are no longer part of the scheduled scope (see Backlog).

**Fallback:** if the two-module build is not on track at the go/no-go gate on **Sun 20 Dec**, the thumb pad is finished on its own as a stand-alone macro pad, and the left module is delivered as concept and CAD only. To keep this fallback free, the microcontroller sits in the thumb pad (to be confirmed in T4).

Everything (CAD, firmware, build guide, findings) is documented and published open source.

**Timeline:** 30 Nov 2026 – 15 Jan 2027, 7 weeks. W4–W5 cover the Christmas break and are planned as light weeks.

**Team:** Inf-1, Inf-2 (informatics) · Med-1, Med-2 (medical engineering)

| Week | Dates |
|---|---|
| W1 | 30 Nov – 6 Dec |
| W2 | 7 – 13 Dec |
| W3 | 14 – 20 Dec (**go/no-go gate Sun 20 Dec**) |
| W4 | 21 – 27 Dec (break) |
| W5 | 28 Dec – 3 Jan (break) |
| W6 | 4 – 10 Jan |
| W7 | 11 – 15 Jan (**presentation Mon 11 Jan**) |

**Final presentation:** Mon 11 Jan 2027, 09:00–12:30, room HF 9904 (Project Presentations). Slides, demo and prototype must be ready by Sun 10 Jan.

---

## 1. Inputs

### Course brief (first meeting)
- Analyze the physical capabilities and individual requirements of a real user.
- Investigate existing one-handed keyboards and alternative input methods.
- Explore ergonomic layouts, key sizes and mechanical assistance.
- Design a personalized, 3D-printable keyboard prototype or input aid.
- Build and evaluate a physical prototype. Full functionality is not required.

### User analysis from the videos (to be confirmed with the user, see T1)

| | Left hand | Right hand |
|---|---|---|
| **Can do** | Types with the **middle finger (main finger)** and the index finger; key combos with middle + index finger; operates the mouse, left-click with the index finger | Types with the **thumb**; key combos with the right thumb + left index finger |
| **Limits** | Thumb, ring finger and pinky are never used; right-click on the mouse is hard | No finger except the thumb is used; can't operate the mouse (probably just unfamiliar); also reaches across to the left side of the keyboard (long way) |

**General problems:**
- The numpad goes unused. Everything right of Enter is unusable, and so are the F-keys.
- The right hand is constantly bent at an angle, so using the mouse with it is probably hard.
- Range of motion is small while the left hand is on the mouse.
- Index and middle finger seem to swap on the lower keyboard rows, which looks unintentional in the video.
- The other fingers seem to be used mainly for capital letters (Shift combos).

**Consequence for the scope:** the right thumb is used almost only for key combos. One typing module plus one thumb pad covers this; a second full keyboard half and a separate macro pad are not needed.

### Repo status (15 Nov 2026)

| Area | Status |
|---|---|
| Platform | Decided: RP2040 (Raspberry Pi Pico), Kailh Choc V1, wired USB-C |
| Layout | H3A (Half-QWERTZ, frequency pairs) plus a 5×4 / one-finger variant; the evaluation so far is model-based only |
| CAD | Versions V0–V6 in `hardware/versions/`; V2 and V4 are the base for the left module |
| Firmware | QMK `h3a` and `h3a_5x4` (keymaps `default`, `one_finger`) with one-shot Mirror and one-shot modifiers, plus a UF2 build; the 5×4 matrix uses 9 GPIOs; no Vial; `mousekey: false` |
| Missing | Thumb pad (CAD, wiring), combined firmware for both modules, LICENSE |
| Experiments | Web flasher spike in `web/flasher/` (backlog B2, not scheduled) |

---

## 2. Requirements

Priority: **M** = Must · **S** = Should · **C** = Could

All requirements are verified on the built prototype. If the fallback is taken, R1, R3, R5 and R6 are verified on the CAD model and in the concept review with the user instead.

| ID | Requirement | Prio | Source |
|---|---|---|---|
| R1 | The device is used with two hands: the left module is operated with **one finger** (middle finger, index finger as backup), the thumb pad with the **right thumb** only. | M | Videos |
| R2 | No function needs two keys pressed at once **within one hand**. Modifiers (Shift, Ctrl, Alt) and Mirror work as one-shot keys. Whether Mirror is also offered as a hold key (right thumb holds, left finger types) is decided with the user in T1. | M | Videos (she already combines right thumb + left index finger) |
| R3 | No key on the left module may require the left thumb, ring finger or pinky. | M | Videos |
| R4 | The thumb pad is compact and can be placed and tilted to suit the bent right hand. | M | Videos |
| R5 | All keys are within short reach. There are no zones she can't use (no numpad, no F-row on the base layer); rarely used functions sit on a layer. | M | Videos |
| R6 | Keyguards and large targets reduce accidental presses, including the unintended finger swaps. | S | Videos, V2/V4 |
| R7 | The thumb pad carries Mirror, the modifiers and the user's most-used Office shortcuts as single keys. Both modules form **one USB device** (one microcontroller), so that Mirror on the thumb pad acts on the left module. | M | Team decision |
| R8 | The device is open source: CAD, firmware and documentation in a public repo with licenses. | M | Team decision |
| R9 | Keys can be remapped in a browser without reflashing (Vial), if the T5 timebox shows that it works. | C | Team decision (not required by the course) |
| R10 | The firmware can be flashed by UF2 drag-and-drop, without installing any tool. | M | Team decision |
| R11 | An outside maker can rebuild the device from the documentation. | M | Team decision |
| R12 | The prototype is evaluated with the real user. | M | Course brief |
| R13 | Mouse functions (right-click, cursor) on the thumb pad. | C | Videos; optional, not in the current scope |

Retired: R14 (concept-only documentation of a keyboard that is not built) no longer applies, since the keyboard is now built. It comes back only if the fallback is taken, and is then covered by T15.

---

## 3. Tasks

Status: <b>OPEN</b> open · <b>PARTIAL</b> partial · <b>DONE</b> done

Task IDs are kept stable. T7 is merged into T8; T11 and T12 moved to the backlog (B3, B2); T17 is new.

### Phase 1 – Analysis & Decisions (W1–W2)

- [ ] **T1 – Confirm and complete the user analysis** · Med-1, Med-2 · W1 · <b>PARTIAL</b>
    - Confirm the video findings with the user: main finger, thumb use, the finger swaps, whether she prefers the right thumb for modifiers.
    - Decide with her how Mirror should work: one-shot (tap, then letter) or hold (thumb holds, left finger types), or both (see R2).
    - Measure reach, comfortable key force and the angle of the right hand.
    - Collect and rank the Office shortcuts she uses most (input for T6 and T8).
    - *Done when:* there is a confirmed user profile in `docs/user-analysis.md` and a ranked shortcut list.

- [ ] **T2 – State of the art** · Med-2, Inf-2 · W1 · <b>OPEN</b>
    - Compare existing one-handed keyboards, split and thumb keyboards, macro pads and alternative input methods on price, layout, configurability and openness.
    - *Done when:* there is a comparison table with at least 8 products or projects and lessons learned.

- [ ] **T3 – Repo cleanup, archive & licensing** · Inf-2 · W1 · <b>PARTIAL</b>
    - Move designs that are no longer needed to `archive/`, each with a one-line reason:
        - V0 base (uses the left thumb row)
        - V1 keyguard (superseded by V4)
        - V3 dished caps (move the keycap part to `hardware/common/` if it is reused)
        - V5 split left (uses the pinky and thumb)
        - V6 rest + thumb (uses the left pinky and thumb)
        - Old Cherry MX parts (`hardware/parts/`, `hardware/assembly/`, `hardware/reference/`)
    - Keep V2 and V4 as the base for the left module.
    - Add a LICENSE (QMK is GPL-2.0, so the firmware must stay GPL-compatible; CERN-OHL or CC BY-SA for hardware).
    - Remove `.idea/`, `__pycache__/` and `*.bak` via `.gitignore`.
    - Restructure into `/hardware`, `/firmware`, `/web`, `/docs`.
    - *Done when:* the repo is public, clean, licensed and has an updated README.

- [ ] **T4 – Electronics concept: two modules, one microcontroller** · Inf-1, Med-1 · W1 · <b>PARTIAL</b>
    - The platform is decided (RP2040 Pico, Choc V1) and is used for both modules.
    - Use one Pico and wire the thumb pad and the left module into one key matrix. No second microcontroller and no QMK split firmware.
    - Decide where the Pico sits. Recommended: in the thumb pad, so the pad still works alone if the fallback is taken.
    - Decide the cable and connector between the modules (the 5×4 matrix needs 9 lines) and check that it is robust enough for daily plugging.
    - *Done when:* there is a decision record with the pin map, the connector choice and a BOM for the whole device.

- [ ] **T5 – Vial yes/no** · Inf-2 · W1 · timebox 1 day · <b>OPEN</b>
    - Try to build the existing `h3a_5x4` firmware with Vial and remap one key in the browser.
    - Check that one-shot modifiers and the Mirror layer still work.
    - No own configurator is evaluated or built.
    - *Done when:* there is a short written decision. If it does not work within the day, the keymap stays fixed in the firmware and R9 is dropped.

- [ ] **T6 – Layout & keymap spec** · Med-1, Inf-1 · W2 · <b>PARTIAL</b>
    - **Left module:** letters and digits for one finger, based on the 5×4 / one-finger keymap (V2/V4). Mirror, Shift, Ctrl and Alt move off the left module to the thumb pad; decide what the freed keys do.
    - **Thumb pad:** Mirror, Shift, Ctrl, Alt, Space, Enter, Backspace plus the top shortcuts from the T1 list. Decide the number of keys from T1 (estimate 8–12) [Med].
    - Cover layers, one-shot / hold behaviour (R2) and where rare keys (Esc, Tab, F-keys) go.
    - Mark which thumb-pad keys still make sense in the fallback (stand-alone macro pad).
    - *Done when:* the keymap diagram for both modules is approved by the user.

### Phase 2 – Design & Build (W2–W5)

- [ ] **T8 – CAD: left module and thumb pad** · Med-1 (left module), Med-2 (thumb pad) · W2–W3 · <b>PARTIAL</b>
    - **Left module:** adapt V2/V4 (keyguard, palm rest) to the T6 layout and add the cable outlet.
    - **Thumb pad:** new printable enclosure with keyguard, adjustable position and tilt for the bent right hand, and room for the Pico (per T4).
    - Use parametric files so the key count of the thumb pad can change.
    - Each part is its own file, plus one assembly per module.
    - *Done when:* the STEP and STL files print and fit the switches.

- [ ] **T9 – Electronics & wiring** · Med-1, Inf-1 · W3 · <b>OPEN</b>
    - Wire the thumb pad first, then the left module, then the cable between them, with minimal soldering.
    - Document the wiring diagram and pin map.
    - *Done when:* every key on both modules registers in a matrix test.

- [ ] **T10 – Firmware** · Inf-1, Inf-2 · W2–W4 · <b>PARTIAL</b>
    - Add a new QMK keyboard definition that covers both modules in one matrix, based on the existing `h3a_5x4` (one-shot Mirror and modifiers already exist there).
    - Implement the Mirror behaviour chosen in T1, the shortcut keys from T6, and Vial support if chosen in T5.
    - Keep a second keymap for the fallback (thumb pad alone).
    - Provide a UF2 build in the repo (R10).
    - *Done when:* the device types and sends the shortcuts per the T6 spec.

- [ ] **T13 – Print, assemble, iterate** · Med-2, Med-1 · W3–W5 · <b>OPEN</b>
    - Build at least 2 iterations and log the changes between versions.
    - Iteration 1 is printed and wired by the end of W3 (Sun 20 Dec), so it can be tried before the break.
    - **Go/no-go gate, Sun 20 Dec:** if the thumb pad works but the left module or the cable does not, switch to the fallback (thumb pad as stand-alone macro pad, left module as CAD only).
    - Iteration 2 is done during the break (W4–W5).
    - *Done when:* the final prototype is assembled and functional by Sun 3 Jan.

- [ ] **T17 – Key logging for the evaluation** · Inf-2 · W4–W5 · <b>OPEN</b>
    - A small tool that records key presses with timestamps during the test session (typing speed, error rate, corrections, unintended presses), for the prototype and for her current keyboard.
    - It records only during the session, only the test texts, and only with the user's consent.
    - *Done when:* a trial session produces the figures needed for T14.

### Phase 3 – Evaluation & Release (W6–W7)

- [ ] **T14 – User evaluation** · Med-1, Med-2 · W6, Mon 4 – Wed 6 Jan · <b>OPEN</b>
    - Book the session with the user in W3, before the break.
    - Write a test protocol with typing tasks and Office shortcut tasks. Measure comfort, fatigue, error rate and unintended presses (T17), use a questionnaire such as SUS or NASA-TLX, and compare against her current keyboard.
    - If the fallback was taken: evaluate the macro pad, and review the left-module layout and CAD renders with the user.
    - *Done when:* there is an evaluation report with results and redesign suggestions by Wed 6 Jan.

- [ ] **T15 – Documentation & open-source release** · all, led by Inf-2 · W6–W7 · <b>OPEN</b>
    - Build guide (BOM, print settings, wiring, flashing by UF2, keymap) with photos and diagrams.
    - Design rationale: user analysis, why one typing module plus a thumb pad, layout, open questions and next steps.
    - If the fallback was taken: concept document for the left module, good enough that a follow-up project can build it.
    - Add a one-page "how it works" explainer and a short demo video.
    - Publish everything in the public repo under the T3 licenses.
    - The docs draft is ready by Sun 10 Jan, for the presentation. Feedback from the presentation goes into the final release in W7 (Tue 12 – Fri 15 Jan).
    - *Done when:* an outsider can rebuild the device from the docs alone.

- [ ] **T16 – Final presentation** · all · W6, Thu 7 – Sun 10 Jan → **Mon 11 Jan, 09:00–12:30, HF 9904** · <b>OPEN</b>
    - Slides: user analysis, requirements, build, evaluation results, open-source release.
    - Live demo of the prototype (bring a spare USB-C cable and a laptop with the firmware flashed).
    - Rehearse on Fri 8 Jan and assign speakers.
    - *Done when:* the slides and a working demo are ready on Sun 10 Jan.

### Backlog (optional, not scheduled)
- **B1 – Mouse functions (R13):** right-click and mouse keys on the thumb pad (QMK `mousekey`).
- **B2 – Web flasher (was T12):** flash the firmware from a browser page. A spike lives in `web/flasher/`; it is not tested on hardware. UF2 drag-and-drop (R10) stays the supported route.
- **B3 – Own web configurator (was T11):** only worth considering if Vial (T5) turns out to be unusable and there is time left.
