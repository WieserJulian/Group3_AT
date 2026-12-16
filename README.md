# CustomKeyboards (CK) – personalized one-handed keyboards

JKU Assistive Technologies, Group 3. CAD in SolidCraft v0.16.2. The macro pad (version 7) and the parts it uses are named `CK_*`; `H3A_*` files belong to the earlier layouts.

## Why we do this
Standard keyboards assume ten fingers and key combinations. Our user types with only a few fingers, so even a
shortcut like Strg + Z takes both hands, and much of a normal keyboard is out of reach.

CustomKeyboards adapts the keyboard to the person: larger, widely spaced keys, a layout that fits the user's hands, and
keys that can be changed later. CAD, firmware and documentation are meant to be open source, so others can adapt them too.

## The CK macro pad
One key press replaces a whole Word shortcut. The pad sits beside the normal keyboard and is used with the left hand.

| Case with keyguard (CAD) | Circuit board (KiCad render) |
|---|---|
| ![CAD view of the macro pad case with its keyguard](hardware/versions/7_macro_pad/CK_Choc_7_MacroPad_iso.png) | ![Top view of the macro pad circuit board with 11 switch positions and a Raspberry Pi Pico](hardware/versions/7_macro_pad/pcb/CK_MacroPad_PCB_top.png) |

| Row | Keys |
|---|---|
| Format | Bold, Italic, Underline, Page number |
| Clipboard | Select all, Cut, Copy, Paste |
| Safety | Undo (double width), Redo, Save |

- **Easier to hit:** 24 mm key spacing, and a keyguard that helps prevent pressing the wrong key.
- **Adaptable:** the CustomKeyboards Setup app changes the keys without programming.
- **Build it:** [parts](hardware/versions/7_macro_pad/PARTS.md), [build guide](hardware/versions/7_macro_pad/BUILD.md), [circuit board](hardware/versions/7_macro_pad/pcb/README.md), [app and firmware](web/flasher/README.md)

## Current status (16 Dec 2026)

| Area | Status |
|---|---|
| Macro pad: design | First pad built, wiring test passed. Available: case, keyguard, keycaps, print files and three wiring options (hand-wired, foil or sheet, circuit board) |
| Macro pad: firmware | Flashed and tested on a real pad; next step is trying it with the user |
| CustomKeyboards Setup | Web page and desktop app for Windows (tested with the pad) and Linux (Ubuntu, Debian, Zorin OS). [Download the latest release](https://github.com/WieserJulian/Group3_AT/releases/latest) |
| Full QWERTZ keyboard | Skipped for lack of time; the plan stays valid: about 50 larger keys, curved rows and a thumb cluster ([requirements](docs/REQUIREMENTS.md)) |
| User feedback | The printed first layout (H3A) felt unfamiliar, so the full keyboard will keep the normal QWERTZ positions |

## Open to-dos

The full keyboard tasks (T0–T15) and their owners are in [REQUIREMENTS.md](docs/REQUIREMENTS.md), the weekly schedule in
[PLAN.md](docs/PLAN.md). Both were last updated on 16 Nov, so tick off anything finished since then.

**Macro pad**
- [x] Build one pad and pass the wiring test ([build guide](hardware/versions/7_macro_pad/BUILD.md))
- [x] Replace `bootable/ck_macro_via.uf2` with a new build, so the pad shows up as "CK Macro Pad" over USB
- [x] Flash a real Pico and test the app with the pad
- [x] Print the circuit board 1:1 and check the fit before ordering ([checklist](hardware/versions/7_macro_pad/pcb/README.md))
- [ ] Try the pad with the user
- [x] Publish a new app release under the CustomKeyboards name (v0.1.0 still has the old one)

**Full keyboard**
Skipped because of Time constraints, but the plan is still valid. The tasks are in [REQUIREMENTS.md](docs/REQUIREMENTS.md).

**Evaluation and release**
- [ ] Compare existing products (T2) and write the test protocol (T12)
- [ ] Evaluate with the user (T13, 4–5 Jan)
- [ ] Final presentation (T15, Mon 11 Jan 2027)
- [ ] Finish the documentation and release (T14, due 15 Jan)

**Repository**
- [ ] Add licenses and make the repository public (T3)
- [ ] Remove `.idea/` and the duplicate files in the main folder (T3)
- [x] Fix the broken part links in the macro pad assembly and foil PCB files

## Find your way around

| Folder | Contents |
|---|---|
| [hardware/versions/](hardware/versions) | One folder per design; [7_macro_pad](hardware/versions/7_macro_pad/README.md) is current, 0–6 are earlier ideas |
| [hardware/common/](hardware/common) | Parts shared by several versions (switch, keycaps, plate) |
| [hardware/parts/](hardware/parts/README.md) | Original Cherry MX parts, background only |
| [software/](software) | Keyboard firmware (`ck_qmk/`), CAD scripts and the wiring test (`tools/`) |
| [web/](web/flasher/README.md) | CustomKeyboards Setup: web page (`flasher/`) and Windows/Linux app (`desktop/`) |
| [bootable/](bootable) | Firmware files ready to install |
| [docs/](docs) | Requirements, plan, user analysis and lessons learned |
