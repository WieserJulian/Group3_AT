# H3A Macro Pad

Version 7 shortcut pad (11 keys, Word shortcuts) for the H3A keyboard. CAD and wiring:
`hardware/versions/7_macro_pad/`. JKU Linz, KV Assistive Technologies (573.003), Projekt 3 – Group 3.

* Controller: Raspberry Pi Pico H (RP2040)
* Matrix: 3 rows x 4 columns, COL2ROW, **foil PCB pinout**: rows GP22, GP18, GP16; columns GP27, GP19, GP26, GP21
  (the hand-wired pinout GP16–18 / GP19–22 is different, see the hardware README)
* Host keyboard layout: German (QWERTZ)
* Keymap `via`: VIA on, so the keys can be changed live from `web/flasher/` (WebHID, Chrome/Edge)
* `VIA_INSECURE` (`config.h`): lets the "Test keys" tab of `web/flasher/` read which switches are pressed; QMK reports all
  zeros otherwise. Trade-off: any program with raw HID access can read the pad's key state. Pads flashed with firmware from before 2026-12-16 need an update for that.

## Build on Windows

1. Install **QMK MSYS** from https://msys.qmk.fm.
2. Open "QMK MSYS", run `qmk setup` and answer `y` (clones `qmk_firmware` to `~/qmk_firmware`). Check with `qmk doctor`.
3. Copy the keyboard in and compile:

       cp -r /c/DEV/Group3_AT/software/h3a_qmk/keyboards/h3a_macro ~/qmk_firmware/keyboards/
       qmk compile -kb h3a_macro -km via

   The result is `~/qmk_firmware/h3a_macro_via.uf2`.

GitHub also builds it on every push (`.github/workflows/firmware.yml`, artifact `firmware`).

## Flash

Open `web/flasher/` (see its README), or: hold BOOTSEL on the Pico (or the "Fett" key) while plugging in USB and
copy `h3a_macro_via.uf2` to the RPI-RP2 drive.
