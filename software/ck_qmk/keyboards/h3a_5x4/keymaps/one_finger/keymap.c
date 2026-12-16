// H3A 5x4, ONE-FINGER keymap (Option 4). Same hardware as the default 5x4 keymap (big keys + keyguard).
// Host OS keyboard layout must be set to GERMAN (QWERTZ).
//
// For users who type with one hand and a single finger (or a typing stick):
// - Nothing is ever pressed together or held. Shift/Ctrl/Alt, Mirror and Num are one-shot (one tap, then next key).
// - Shortcuts that normally need a chord (copy, paste, undo, ...) are single keys on the Edit layer.
// - Edit layer adds arrows, Home/End, PgUp/PgDn, Delete, word jump. It STAYS ON so you can move
//   several steps; letters are disabled there, so being in Edit mode is obvious.
//   Enter Edit: Num, then the same corner key again. Leave Edit: that corner key once more.
// - Key repeat on hold: turn on Windows Filter Keys ("repeat off") so a slow release does not type "eeee".
// Base, Mirror and Num are the same as keymaps/default (draft frequency layout, not the scored O8).
#include QMK_KEYBOARD_H
#include "keymap_german.h"

enum layers { _BASE, _MIRROR, _NUM, _EDIT };

#define MIRROR OSL(_MIRROR)          // one-shot: next key types its mirror character
#define NUM    OSL(_NUM)             // one-shot: next key types a digit / control key
#define EDIT   TG(_EDIT)             // toggle: Edit layer stays on until pressed again
#define OS_SFT OSM(MOD_LSFT)         // one-shot Shift
#define OS_CTL OSM(MOD_LCTL)         // one-shot Ctrl
#define OS_ALT OSM(MOD_LALT)         // one-shot Alt

const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
    /* BASE
     * |  o  |  t  |  r  |  d  |  m  |
     * |  l  |  n  |  e  |  i  |  c  |
     * |Shift|Mirr.|Space|  s  |  g  |
     * | Bksp|  h  |  a  |  u  | Num |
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
     * | Bksp|Enter|  0  |  ?  | EDIT|   <- Num, Num = Edit mode
     */
    [_NUM] = LAYOUT(
        KC_ESC,  DE_7,    DE_8,    DE_9,    KC_TAB,
        DE_X,    DE_4,    DE_5,    DE_6,    DE_Q,
        OS_CTL,  DE_1,    DE_2,    DE_3,    OS_ALT,
        _______, KC_ENT,  DE_0,    DE_QUES, EDIT
    ),
    /* EDIT (stays on; arrows as an inverted T on the centre keys)
     * | Undo | Home | PgUp | End  | Redo |
     * | Copy |Word<-|  Up  |Word->| Paste|
     * | Cut  | Left | Down | Right| Del  |
     * | Bksp |SelAll| PgDn | Save | EXIT |
     */
    [_EDIT] = LAYOUT(
        C(DE_Z), KC_HOME,    KC_PGUP, KC_END,     C(DE_Y),
        C(DE_C), C(KC_LEFT), KC_UP,   C(KC_RGHT), C(DE_V),
        C(DE_X), KC_LEFT,    KC_DOWN, KC_RGHT,    KC_DEL,
        KC_BSPC, C(DE_A),    KC_PGDN, C(DE_S),    EDIT
    )
};
