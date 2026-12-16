# H3A 5x4

Option 2 of the H3A keyboard: 20 big keys (Choc V1, 24 mm spacing, 6 mm gaps) with a keyguard,
for users with motor impairments. CAD: `hardware/versions/2_bigkeys_5x4/H3A_Choc_2_BigKeys5x4.solidcraft`.
JKU Linz, KV Assistive Technologies (573.003), Projekt 3 – Group 3.

* Controller: Raspberry Pi Pico H (RP2040)
* Matrix: 4 rows x 5 columns, rows GP0–GP3, columns GP5–GP9 (same pins as H3A, minus row GP4 and column GP10)
* Host keyboard layout: German (QWERTZ)
* Layers: Base, Mirror (one-shot), Num (one-shot). The keymap is a frequency-based **draft**, not the optimised O8 assignment.

Build:

    qmk compile -kb h3a_5x4 -km default

One-finger version (Option 4, same hardware): `qmk compile -kb h3a_5x4 -km one_finger`.
It adds a toggled Edit layer (Num, Num): arrows, Home/End, PgUp/PgDn, Del, word jump, and copy/cut/paste/undo/redo/
select all/save as single keys, so the user never has to press two keys together.

Flash: hold BOOTSEL on the Pico while plugging in USB (or hold key 0,0 = `o` while plugging in),
then copy `h3a_5x4_default.uf2` to the RPI-RP2 drive.
