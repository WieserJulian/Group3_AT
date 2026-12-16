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

## Status (16 Nov 2026)
**Current direction (Requirements V3, awaiting team agreement):** one keyboard in one body with full QWERTZ, about
50 keys at 24 mm target pitch, curved rows and a fixed right-thumb cluster. Raspberry Pi Pico (RP2040, micro-USB),
Kailh Choc V1, QMK, hand-wired.

- Requirements, decisions and tasks: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) (PDF: `docs/Requirements_Group3_V3.pdf`)
- Week-by-week plan, order list, next steps: [docs/PLAN.md](docs/PLAN.md) (PDF: `docs/Plan_Group3.pdf`)

Apart from the macro pad, everything below describes the earlier H3A designs (V0–V6, Half-QWERTZ with Mirror). They are background for V3;
only `hardware/common/` and the one-shot/Edit-layer keymap code are reused. The V3 keyboard (CAD V7, new QMK
definition) is not built yet.

## Folders
- hardware/  CAD (SolidCraft .sc/.solidcraft, STEP, STL): versions/, common/, parts/, assembly/, export/, print/, reference/
- software/  QMK firmware source (ck_qmk/) and Python generators (tools/)
- bootable/  every ready-to-flash firmware image (.uf2) + firmware.json (the list the web flasher shows)
- docs/      requirements, project summary, learnings, drawings, test videos (media/)

## Choc versions (current work)
- hardware/versions/<n>_<idea>/  one folder per idea: assembly, its own parts (.sc + .step), iso picture, README
- hardware/common/               Choc parts shared by all versions (base, plate, switch, PCB dummy, flat caps; keycaps/ = fit tests)
- Default version: hardware/versions/7_macro_pad/ (5x3 macro pad, one sub-assembly `CK_MacroPad`)
- Rebuild: `python software/tools/build_assembly_choc.py` (one version: add its name, e.g. `CK_Choc_7_MacroPad`). Overview: docs/learnings/accessibility-layout-options.md

## Layout (original Cherry MX model)
- hardware/parts/      one design per part, each modelled in assembly coordinates
- hardware/assembly/   H3A_Assembly.solidcraft – inserts all parts (62 occurrences)
- hardware/reference/  Group3_01.solidcraft – first all-in-one model (switch layer broken, do not use)
- software/tools/      Python generators + insert_test.solidcraft (template with one Insert Design per part)
- hardware/export/     STL/STEP output for printing

## Parts (Z = layer stack, mm)
| File | Body | Z |
|---|---|---|
| H3A_Base | Base stand: tray, 5 mm walls, 1.5 mm floor, 4 standoffs, 12 x 3.6 wire slot to pod, 4 x D1.8 screw holes | -8.8 .. 0 |
| H3A_ControllerPod | Compact pod on the right side: tray 23.5 x 55.5, 1.6 walls, rounded corners, USB notch at back, 4 x D1.8 Pico holes; lid 1.2 | -8.8 .. -2.0 |
| H3A_ConnectorLayer | PCB dummy 115.3 x 96.25 x 1.6, MX footprint holes | -5.1 .. -3.5 |
| H3A_MCU | Pico dummy 21 x 51 x 1, in the pod | -7.3 .. -6.3 |
| H3A_SwitchPlate | 126.3 x 107.25 x 1.5, 29 x 14 mm cutouts, 4 x D2.2 | 0 .. 1.5 |
| H3A_Switch | Cherry MX dummy at key (0,0), placed 29x | -6.8 .. 13.1 |
| H3A_Keycap_1u / _2u | Low profile 18 x 18 / 37.05 x 18, sides tapered 17.7 deg to a 15 mm top, R2 corners, spherical dish 0.6 deep, hollow (1 mm wall), D6 stem boss with 4.1 socket; placed 28x / 1x | 10.0 .. 14.7 |

Key centres: X = 0, 19.05 ... 95.25 / Y = 0 ... -57.15; thumb row Y = -76.2 at X 0, 19.05, 38.1, 66.675 (Space 2u), 95.25.

## Rebuild
    cd software/tools
    python3 build_parts.py ../../hardware/parts      (base, plate, PCB, MCU only; switch, keycaps and pod are made in SolidCraft)
    python3 build_assembly.py insert_test.solidcraft ../../hardware/assembly/H3A_Assembly.solidcraft   (old, without pod)
Current assembly: hardware/assembly/H3A_Assembly_mcp.solidcraft, built through the SolidCraft MCP server (insert parts, copy
switch/keycap occurrences to the key centres); STEP in hardware/export/H3A_Assembly.step.
If a part changes, re-insert it in insert_test (ASSEMBLE > Insert Design) or open the assembly and
check that the change appears: the assembly stores a STEP snapshot of each part plus a link to the file.
