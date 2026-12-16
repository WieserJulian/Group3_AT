# Version 7 macro pad – real PCB (KiCad 10)

The simplest board for the pad: 2 layers, no vias, all through-hole. Same pin map and firmware (`h3a_macro`) as the
hand-wired and foil builds, and it fits the same case. Columns run on the front, rows on the back.

| File | Use |
|---|---|
| `H3A_MacroPad_PCB.kicad_pro` | KiCad project (schematic + board), switch footprint in `H3A.pretty` |
| `H3A_MacroPad_PCB_gerbers.zip` | upload to the PCB fab: 121 x 73 mm, 2 layers, **1.6 mm** |

Parts: 11 Choc V1 switches, 11 x 1N4148 (DO-35), 1 Pico H. No L1–L3 prints and no stack screws.

## Assembly

1. Diodes on the **bottom**, band towards the square pad (K). Trim the leads on top flush.
2. Pico H on the **bottom**, chips facing down (away from the board), USB to the back. Solder on top, then trim the pins
   to **0.8 mm or less**: there is only 1 mm to the switch plate. Put Kapton over them.
3. Screw the keyguard on, clip the switches into the case plate, push the board onto their pins, solder from the bottom.
   The soldered switches hold the board.
4. Wiring test and firmware as in `../BUILD.md`.

## Check before ordering

- Print the board 1:1 on paper and try it in the case with a real switch and the Pico.
- The Pico sits 4.2 mm further forward than in the other builds (pins 1 and 40 would miss the board), so the USB socket is about
  5 mm behind the outside of the case. The cable's plug housing must fit the 12 mm wide notch.
