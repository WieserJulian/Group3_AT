# H3A

One-handed keyboard (Half-QWERTZ, frequency pairs, digit row) for users with motor and cognitive impairments.
JKU Linz, KV Assistive Technologies (573.003), Projekt 3 – Group 3.

* Controller: Raspberry Pi Pico H (RP2040)
* Matrix: 5 rows x 6 columns, rows GP0–GP4, columns GP5–GP10, prototype wired without diodes
* Host keyboard layout: German (QWERTZ)

Build:

    qmk compile -kb h3a -km default

Flash: hold BOOTSEL on the Pico while plugging in USB (or hold Esc = key 0,0 while plugging in),
then copy `h3a_default.uf2` to the RPI-RP2 drive.
