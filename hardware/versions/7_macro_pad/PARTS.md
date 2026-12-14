# Version 7 macro pad – parts list

Shopping and print list for one 5x3 macro pad (11 keys used). Two ways to build it: **A hand-wired**
or **B foil PCB** (no soldering). Assembly steps: `BUILD.md`, details: `README.md`.

## Needed for both builds

| Part | Qty | Note |
|------|-----|------|
| Kailh Choc V1 switches | 11 | 14 positions; the right column stays empty (Pico under it) |
| 1N4148 diodes, through-hole **DO-35 glass** | 11 | not SMD (1N4148W / LL4148); buy a pack of 50/100 |
| **M3 x 10 cheese head** (DIN 84, slotted) | 4 | keyguard: from below through the case rim into the guard posts (7.6 mm bite) |
| Micro-USB cable (data, not charge-only) | 1 | |
| Kapton tape | | over Pico pads / bare row buses |
| *Optional:* aluminium sheet 0.5 mm (e.g. Arcansas Glattblech 20 x 100 cm) | 1 | bottom plate, see `sheet_pcb/ALU_SHEET_PLAN.md` |
| *Optional:* rubber feet, self-adhesive | 4 | under the bottom plate |

## A – hand-wired

| Part | Qty | Note |
|------|-----|------|
| Raspberry Pi Pico (RP2040) **without headers** | 1 | headers do not fit the 8.7 mm cavity: desolder or cut flush |
| Insulated wire 28–30 AWG (wire-wrap / Kynar) | ~2 m | columns, plus the 7 leads to the Pico |
| Solder | | |
| Double-sided tape or hot glue | | holds the Pico under the plate |

## B – foil PCB

| Part | Qty | Note |
|------|-----|------|
| Raspberry Pi Pico **H** (factory headers) | 1 | trim pins to 4.7 mm, pins 1 and 40 to 3.5 mm |
| **M3 x 10 cheese head** (DIN 84, slotted) | 4 more | from the top through the plate rim into L3, holds the layer stack in |
| Aluminium foil | | strips ≈1.5 mm wide, laid in the 0.2 mm channels |

**B2 – sheet PCB** (`sheet_pcb/ALU_SHEET_PLAN.md` section 2): like B, but instead of foil use 0.5 mm sheet (aluminium, or better brass/copper,
≈130 x 80 mm is enough) + needle/scriber, fine sandpaper, glue stick. Print `H3A_SheetPCB_L1/L2` instead of the foil L1/L2.

## Screws summary

| Screw | Build | Qty | Where |
|-------|-------|-----|-------|
| M3 x 10 cheese head | A + B | 4 | from below: case rim holes (±61.5, ±37.5) → guard post pilots |
| M3 x 10 cheese head | B only | 4 | from the top: plate rim holes (±62.5, ±30) → L3 pilots |

All 8 are the same screw: OBI sells **M3 x 10 Zylinderkopf mit Schlitz, DIN 84** in packs of 8 (steel or brass, €2.09).
Build A needs 1 pack, builds B/B2 need 2. The PLA pilots are D2.5: the machine screw cuts its own thread. Snug only.

## Printed parts (`print/`, PLA)

| File | Qty | Build |
|------|-----|-------|
| `../../common/keycaps/choc_v1_cap_fit_0.00 … 0.20.stl` | 1 each | fit test, print first |
| `H3A_MacroCase_5x3.stl` | 1 | A + B |
| `H3A_Keyguard_Macro_5x3.stl` | 1 | A + B |
| `H3A_Keycap_1u_Choc.stl` | 10 | A + B |
| `H3A_Keycap_2u_24_Choc.stl` (Rückgängig) | 1 | A + B |
| `H3A_FoilPCB_L1_columns.stl`, `_L2_rows.stl`, `_L3_base.stl` | 1 each | B only |

Print settings and orientation: `BUILD.md` section 1.

## Tools

Soldering iron (A), multimeter with diode mode, slotted screwdriver for M3, flush cutters (pin trimming for B).
