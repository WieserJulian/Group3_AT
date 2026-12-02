// H3A macro pad v7 (5x3 case, 11 keys) - JKU KV Assistive Technologies, Group 3
#pragma once

// Do NOT lock one-shot keys by tapping them repeatedly (avoids hidden states
// that confuse users). Tap again = cancel is QMK's default behaviour.
#undef ONESHOT_TAP_TOGGLE

// Double-tap the Pico's RUN/RESET line to enter the bootloader (needs a reset button wired to RUN).
#define RP2040_BOOTLOADER_DOUBLE_TAP_RESET
#define RP2040_BOOTLOADER_DOUBLE_TAP_RESET_TIMEOUT 500U
