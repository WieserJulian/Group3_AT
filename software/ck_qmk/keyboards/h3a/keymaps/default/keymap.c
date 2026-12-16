// H3A, left-hand version. Host OS keyboard layout must be set to GERMAN (QWERTZ).
#include QMK_KEYBOARD_H
#include "keymap_german.h"

enum layers { _BASE, _MIRROR };

#define MIRROR OSL(_MIRROR)          // one-shot: next key types its mirror character
#define OS_SFT OSM(MOD_LSFT)         // one-shot Shift
#define OS_CTL OSM(MOD_LCTL)         // one-shot Ctrl
#define OS_ALT OSM(MOD_LALT)         // one-shot Alt

const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
    /* BASE
     * ,-----------------------------------------------.
     * | Esc |  1  |  2  |  3  |  4  |  5  |
     * | Tab |  p  |  o  |  e  |  r  |  t  |
     * | Ctrl|  a  |  s  |  d  |  f  |  h  |
     * | Ent |  -  |  .  |  c  |  m  |  n  |
     * | Alt | Bksp|Shift|   Space   |Mirr.|
     * `-----------------------------------------------'
     */
    [_BASE] = LAYOUT(
        KC_ESC,  DE_1,    DE_2,    DE_3,    DE_4,    DE_5,
        KC_TAB,  DE_P,    DE_O,    DE_E,    DE_R,    DE_T,
        OS_CTL,  DE_A,    DE_S,    DE_D,    DE_F,    DE_H,
        KC_ENT,  DE_MINS, DE_DOT,  DE_C,    DE_M,    DE_N,
        OS_ALT,  KC_BSPC, OS_SFT,  KC_SPC,           MIRROR
    ),
    /* MIRROR (reached with one tap on Mirror, falls back after one key)
     * |  ß  |  0  |  9  |  8  |  7  |  6  |
     * |  ü  |  q  |  w  |  i  |  u  |  z  |
     * |  ä  |  ö  |  l  |  k  |  j  |  g  |
     * | Ent |  y  |  x  |  ,  |  v  |  b  |
     * | Alt | Bksp|Shift|   Space   |  -  |
     */
    [_MIRROR] = LAYOUT(
        DE_SS,   DE_0,    DE_9,    DE_8,    DE_7,    DE_6,
        DE_UDIA, DE_Q,    DE_W,    DE_I,    DE_U,    DE_Z,
        DE_ADIA, DE_ODIA, DE_L,    DE_K,    DE_J,    DE_G,
        _______, DE_Y,    DE_X,    DE_COMM, DE_V,    DE_B,
        _______, _______, _______, _______,          XXXXXXX
    )
};
