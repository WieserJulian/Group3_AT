// H3A 5x4 (Option 2, 20 big keys, 24 mm spacing). Host OS keyboard layout must be set to GERMAN (QWERTZ).
//
// DRAFT layout, not the optimiser's O8 output (that assignment is not in the repo).
// Rule used: rank keys by distance from the grid centre (single-pointer typing, Fitts),
// give the closest keys to the most frequent German characters, Space included.
// Mirror pairs: the leftover characters, roughly matched by rank (most frequent leftover on the best key).
// Not yet scored with the project's Fitts model.
#include QMK_KEYBOARD_H
#include "keymap_german.h"

enum layers { _BASE, _MIRROR, _NUM };

#define MIRROR OSL(_MIRROR)          // one-shot: next key types its mirror character
#define NUM    OSL(_NUM)             // one-shot: next key types a digit / control key
#define OS_SFT OSM(MOD_LSFT)         // one-shot Shift
#define OS_CTL OSM(MOD_LCTL)         // one-shot Ctrl
#define OS_ALT OSM(MOD_LALT)         // one-shot Alt

const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
    /* BASE                              distance from centre (key units)
     * |  o  |  t  |  r  |  d  |  m  |   2.5  1.8  1.5  1.8  2.5
     * |  l  |  n  |  e  |  i  |  c  |   2.1  1.1  0.5  1.1  2.1
     * |Shift|Mirr.|Space|  s  |  g  |   2.1  1.1  0.5  1.1  2.1
     * | Bksp|  h  |  a  |  u  | Num |   2.5  1.8  1.5  1.8  2.5
     */
    [_BASE] = LAYOUT(
        DE_O,    DE_T,    DE_R,    DE_D,    DE_M,
        DE_L,    DE_N,    DE_E,    DE_I,    DE_C,
        OS_SFT,  MIRROR,  KC_SPC,  DE_S,    DE_G,
        KC_BSPC, DE_H,    DE_A,    DE_U,    NUM
    ),
    /* MIRROR (one tap on Mirror, falls back after one key)
     * |  y  |  p  |  z  |  ,  |  j  |
     * |  ß  |  w  |  b  |  f  |  ä  |
     * |Shift|  -  |Space|  k  |  ö  |
     * | Bksp|  v  |  .  |  ü  | Num |
     */
    [_MIRROR] = LAYOUT(
        DE_Y,    DE_P,    DE_Z,    DE_COMM, DE_J,
        DE_SS,   DE_W,    DE_B,    DE_F,    DE_ADIA,
        _______, DE_MINS, _______, DE_K,    DE_ODIA,
        _______, DE_V,    DE_DOT,  DE_UDIA, _______
    ),
    /* NUM (one tap on Num, falls back after one key)
     * | Esc |  7  |  8  |  9  | Tab |
     * |  x  |  4  |  5  |  6  |  q  |
     * | Ctrl|  1  |  2  |  3  | Alt |
     * | Bksp|Enter|  0  |  ?  |  -  |
     */
    [_NUM] = LAYOUT(
        KC_ESC,  DE_7,    DE_8,    DE_9,    KC_TAB,
        DE_X,    DE_4,    DE_5,    DE_6,    DE_Q,
        OS_CTL,  DE_1,    DE_2,    DE_3,    OS_ALT,
        _______, KC_ENT,  DE_0,    DE_QUES, XXXXXXX
    )
};
