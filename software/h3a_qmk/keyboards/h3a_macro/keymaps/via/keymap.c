// H3A macro pad v7: Word shortcuts (German Word, host layout GERMAN QWERTZ).
// Built with VIA, so every key can be changed live in web/flasher (no reflash).
// Bootmagic: hold "Fett" (key 0,0) while plugging in to start the bootloader.
#include QMK_KEYBOARD_H
#include "keymap_german.h"

const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
    /* | Fett       | Kursiv   | Unterstr. | Seitenumbr. |
     * | Alles mark.| Ausschn. | Kopieren  | Einfuegen   |
     * | Rueckgaengig (2u)     | Wiederh.  | Speichern   |
     */
    [0] = LAYOUT(
        C(S(DE_F)), C(S(DE_K)), C(S(DE_U)), C(KC_ENT),
        C(DE_A),    C(DE_X),    C(DE_C),    C(DE_V),
        C(DE_Z),                C(DE_Y),    C(DE_S)
    ),
};
