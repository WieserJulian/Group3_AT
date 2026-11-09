# Project 3 – Personalized One-Handed Keyboard
## Requirements & Task List (Group 3, WS 2026/27)

**Scope:** Two separate, open-source devices with different depth:
1. **Macro pad (built):** a separate small keyboard for shortcuts and macros. We design, build, flash and evaluate a working prototype.
2. **Custom two-hand keyboard (concept & design only):** a left-hand module for typing plus a right-thumb module. We produce the concept, layout and CAD design, but do **not** build it in this project.

Everything (macro pad build files, keyboard concept and design, findings) is documented and published open source so later projects can pick up the keyboard and build it.

**Timeline:** 30 Nov 2026 – 15 Jan 2027, 7 weeks. W4–W5 cover the Christmas break and are planned as light weeks.

**Team:** Inf-1, Inf-2 (informatics) · Med-1, Med-2 (medical engineering)

| Week | Dates |
|---|---|
| W1 | 30 Nov – 6 Dec |
| W2 | 7 – 13 Dec |
| W3 | 14 – 20 Dec |
| W4 | 21 – 27 Dec (break) |
| W5 | 28 Dec – 3 Jan (break) |
| W6 | 4 – 10 Jan |
| W7 | 11 – 15 Jan (**presentation Mon 11 Jan**) |

**Final presentation:** Mon 11 Jan 2027, 09:00–12:30, room HF 9904 (Project Presentations). Slides, demo and macro pad must be ready by Sun 10 Jan.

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

### Repo status (export 8 Nov 2026)

| Area | Status |
|---|---|
| Platform | Decided: RP2040 (Raspberry Pi Pico), Kailh Choc V1, wired USB-C |
| Layout | H3A (Half-QWERTZ, frequency pairs) plus a 5×4 / one-finger variant; the evaluation so far is model-based only |
| CAD | Versions V0–V6 in `hardware/versions/` |
| Firmware | QMK `h3a` and `h3a_5x4` (keymaps `default`, `one_finger`) plus a UF2 build; no Vial; `mousekey: false` |
| Missing | Macro pad, right-thumb module, web configurator, web flasher, LICENSE |

---

## 2. Requirements

Priority: **M** = Must · **S** = Should · **C** = Could

R1–R6 apply to the two-hand keyboard **design**; they are verified on the CAD model and the concept review with the user, not on a built device.

| ID | Requirement | Prio | Source |
|---|---|---|---|
| R1 | The keyboard is used with two hands: the left module is operated with **one finger** (middle finger, index finger as backup), the right module with the **right thumb** only. | M | Videos |
| R2 | No function needs a simultaneous key press. Modifiers (Shift, Ctrl, Alt) work as one-shot toggles. | M | Videos (capitals and combos need two fingers) |
| R3 | No key on the left module may require the left thumb, ring finger or pinky. | M | Videos |
| R4 | The right-thumb module is compact and can be placed and tilted to suit the bent right hand. | M | Videos |
| R5 | All keys are within short reach. There are no zones she can't use (no numpad, no F-row on the base layer); rarely used functions sit on a layer. | M | Videos |
| R6 | Keyguards and large targets reduce accidental presses, including the unintended finger swaps. | S | Videos, V2/V4 |
| R7 | The macro pad is a **separate device** with the user's most-used Office shortcuts as single keys. | M | Team decision |
| R8 | Both devices are open source: CAD, firmware and documentation in a public repo with licenses. | M | Team decision |
| R9 | The macro pad can be configured through a web browser (remap keys and macros without reflashing). | S | Team decision (not required by the course) |
| R10 | The macro pad firmware can be flashed through a web flasher or UF2 drag-and-drop. | S | Team decision |
| R11 | An outside maker can rebuild the macro pad from the documentation. | M | Team decision |
| R12 | The macro pad is evaluated with the real user; the keyboard concept and design are reviewed with her. | M | Course brief |
| R14 | The two-hand keyboard concept and design are documented well enough that a later project can build it without us (design rationale, CAD, layout, open questions, next steps). | M | Team decision |
| R13 | Mouse functions (right-click, cursor) on the keyboard or macro pad. | C | Videos; optional, not in the current scope |

---

## 3. Tasks

Status: <b>OPEN</b> open · <b>PARTIAL</b> partial · <b>DONE</b> done

### Phase 1 – Analysis & Decisions (W1–W2)

- [ ] **T1 – Confirm and complete the user analysis** · Med-1, Med-2 · W1 · <b>PARTIAL</b>
    - Confirm the video findings with the user: main finger, thumb use, the finger swaps, whether she prefers the right thumb for modifiers.
    - Measure reach, comfortable key force and the angle of the right hand.
    - Collect and rank the Office shortcuts she uses most (input for T6 and T7).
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

- [ ] **T4 – Hardware platform for the macro pad** · Inf-1, Med-1 · W1 · <b>PARTIAL</b>
    - The keyboard is already decided (RP2040 Pico, Choc V1).
    - Decide the macro pad's MCU and switches. The same platform is recommended, so firmware, configurator and flasher are shared.
    - Decide how the left and right-thumb modules connect: one MCU with a cable to the thumb module, or two MCUs (QMK split). This is a design decision only; the keyboard is not built.
    - *Done when:* there is a decision record with a BOM for the macro pad and a BOM draft for the keyboard.

- [ ] **T5 – Configurator approach: Vial vs. own** · Inf-1, Inf-2 · W1–W2 · <b>OPEN</b>
    - Evaluate Vial (QMK fork with browser-based configuration) against your own web page.
    - Criteria: effort, one-shot modifiers and layers, how easy it is to explain, maintenance.
    - Build a small spike for both options.
    - *Done when:* one approach is chosen with a written rationale.

- [ ] **T6 – Layout & keymap spec (two-hand)** · Med-1, Inf-1 · W2 · <b>PARTIAL</b>
    - **Left module:** letters and digits for one finger, based on the 5×4 / one-finger keymap (V2/V4) or H3A letter pairs.
    - **Right-thumb module:** Space, Shift, Ctrl, Alt, Enter, Backspace, Mirror/layer. Decide the number of keys from T1 (estimate 4–6) [Med].
    - **Macro pad:** key count and shortcut mapping from the T1 shortcut list.
    - Cover layers, one-shot behaviour and where rare keys (Esc, Tab, F-keys) go.
    - *Done when:* the keymap diagrams for both devices are approved by the user.

### Phase 2 – Design & Build (W2–W5)

- [ ] **T7 – CAD macro pad** · Med-2 · W2–W3 · <b>OPEN</b>
    - Design a separate printable enclosure with keyguard, key spacing and tilt based on T1.
    - Use parametric files so the key count can change.
    - *Done when:* the STEP and STL files print and fit the switches.

- [ ] **T8 – Concept & CAD two-hand keyboard (no build)** · Med-1, Med-2 · W2–W4 · <b>PARTIAL</b>
    - **Left module:** adapt V2/V4 (keyguard, palm rest) to the T6 layout.
    - **Right-thumb module:** new design with adjustable position and tilt for the bent right hand.
    - Each part is its own file, plus one assembly per module.
    - Planned wiring and pin map (from T4) on paper only.
    - *Done when:* the CAD assemblies and renders are complete, the design is reviewed with the user, and the files are exported (STEP/STL) ready for a later build.

- [ ] **T9 – Electronics & wiring (macro pad)** · Med-1, Inf-1 · W3 · <b>OPEN</b>
    - Build the macro pad matrix wiring with minimal soldering.
    - Document the wiring diagram and pin map.
    - *Done when:* every key registers in a matrix test.

- [ ] **T10 – Firmware (macro pad)** · Inf-1 · W3–W4 · <b>PARTIAL</b>
    - Add a new QMK keyboard definition for the macro pad, based on the existing `h3a_5x4`.
    - Include layers, macros, and Vial support if chosen in T5.
    - The existing `h3a` / `h3a_5x4` firmware stays in the repo as a starting point for the keyboard; no new keyboard firmware is written.
    - *Done when:* the macro pad sends the shortcuts per the T6 spec.

- [ ] **T11 – Web configurator** · Inf-2 · W3–W5 · <b>OPEN</b> · *Should*
    - Implement your own page or integrate Vial, depending on T5.
    - It must handle key remapping, macro editing and layer view, in a simple UI for non-technical users.
    - *Done when:* a remap takes effect without reflashing.

- [ ] **T12 – Web flasher** · Inf-2 · W5 · <b>OPEN</b> · *Should*
    - Flash firmware from the browser.
    - The RP2040 UF2 drag-and-drop route is the fallback, since it needs no tool.
    - Browser-side flashing (WebUSB) is not yet verified and must be tested.
    - *Done when:* someone outside the team can flash using only the instructions.

- [ ] **T13 – Print, assemble, iterate (macro pad)** · Med-2 · W3–W5 · <b>OPEN</b>
    - Build at least 2 iterations of the macro pad and log the changes between versions.
    - Iteration 1 is printed and wired by the end of W3 (Sun 20 Dec), so it can be tried before the break.
    - Iteration 2 is done during the break (W4–W5).
    - *Done when:* the final macro pad is assembled and functional by Sun 3 Jan.

### Phase 3 – Evaluation & Release (W6–W7)

- [ ] **T14 – User evaluation** · Med-1, Med-2 · W6, Mon 4 – Wed 6 Jan · <b>OPEN</b>
    - Book the session with the user in W3, before the break.
    - **Macro pad:** write a test protocol with Office shortcut tasks. Measure comfort, fatigue, error rate and unintended presses, use a questionnaire such as SUS or NASA-TLX, and compare against her current keyboard.
    - **Keyboard concept:** review the layout and CAD renders with the user and collect feedback.
    - *Done when:* there is an evaluation report with macro pad results, concept feedback and redesign suggestions by Wed 6 Jan.

- [ ] **T15 – Documentation & open-source release** · all, led by Inf-2 · W6–W7 · <b>OPEN</b>
    - **Macro pad:** build guide (BOM, print settings, wiring, flashing, configuration) with photos and diagrams.
    - **Keyboard:** concept document with user analysis, design rationale, layout, CAD files, BOM draft, planned wiring, open questions and next steps for a follow-up project.
    - Add a one-page "how it works" explainer and a short demo video.
    - Publish everything in the public repo under the T3 licenses.
    - The docs draft is ready by Sun 10 Jan, for the presentation. Feedback from the presentation goes into the final release in W7 (Tue 12 – Fri 15 Jan).
    - *Done when:* an outsider can rebuild the macro pad from the docs alone, and a follow-up team can start building the keyboard from the concept docs.

- [ ] **T16 – Final presentation** · all · W6, Thu 7 – Sun 10 Jan → **Mon 11 Jan, 09:00–12:30, HF 9904** · <b>OPEN</b>
    - Slides: user analysis, requirements, macro pad build and evaluation results, keyboard concept and CAD renders, open-source release.
    - Live demo of the macro pad (bring a spare USB-C cable and a laptop with the firmware flashed).
    - Rehearse on Fri 8 Jan and assign speakers.
    - *Done when:* the slides and a working demo are ready on Sun 10 Jan.

### Backlog (optional, not scheduled)
- **B1 – Mouse functions (R13):** right-click and mouse keys on the thumb module or macro pad (QMK `mousekey`).

