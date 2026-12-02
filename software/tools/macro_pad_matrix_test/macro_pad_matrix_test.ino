#include <stdarg.h>
// H3A macro pad v7 – wiring test for the Raspberry Pi Pico (Arduino IDE, "Raspberry Pi Pico/RP2040" core by
// Earle Philhower). Open the Serial Monitor at 115200 baud. Pins and keys follow hardware/versions/7_macro_pad/README.md
// (one pin map for hand wiring and foil PCB, same as QMK software/h3a_qmk/keyboards/h3a_macro/keyboard.json).
//   - At start (and on 's'): checks for solder bridges (GPIO to GND, row to row, row to column...). Press NO key then.
//   - Then press every key once: each press prints the key and whether the diode is right.
//   - 'l' lists the keys not tested yet.
const uint8_t ROWS[] = {22, 18, 16};       // R0 GP22 (pin 29), R1 GP18 (pin 24), R2 GP16 (pin 21)
const uint8_t COLS[] = {27, 19, 26, 21};   // C0 GP27 (pin 32), C1 GP19 (pin 25), C2 GP26 (pin 31), C3 GP21 (pin 27)
const char* NAMES[3][4] = {
  {"Fett", "Kursiv", "Unterstr.", "Seitenumbr."},
  {"Alles mark.", "Ausschn.", "Kopieren", "Einfuegen"},
  {"Rueckgaengig", nullptr, "Wiederh.", "Speichern"}};   // R2/C1 has no key
const uint8_t ALL[] = {22, 18, 16, 27, 19, 26, 21};

// printf for any Pico core (the Arduino Mbed core has no Serial.printf)
void out(const char* fmt, ...) { char b[128]; va_list a; va_start(a, fmt); vsnprintf(b, sizeof b, fmt, a); va_end(a); Serial.print(b); }

uint8_t state[3][4];   // 0 up, 1 ok, 2 diode backwards, 3 diode shorted/missing
bool seen[3][4];

void allPullup() { for (uint8_t p : ALL) pinMode(p, INPUT_PULLUP); }

// true if `in` reads LOW while `out` is driven LOW (everything else pulled up)
bool conducts(uint8_t out, uint8_t in) {
  allPullup();
  pinMode(out, OUTPUT); digitalWrite(out, LOW);
  delayMicroseconds(20);
  bool low = digitalRead(in) == LOW;
  pinMode(out, INPUT_PULLUP);
  return low;
}

const char* pinName(uint8_t p) {
  static char buf[12];
  for (int i = 0; i < 3; i++) if (ROWS[i] == p) snprintf(buf, sizeof buf, "R%d GP%u", i, p);
  for (int i = 0; i < 4; i++) if (COLS[i] == p) snprintf(buf, sizeof buf, "C%d GP%u", i, p);
  return buf;
}

void shortTest() {
  Serial.println("\n== Short test (do not press any key) ==");
  int faults = 0;
  allPullup(); delay(5);
  for (uint8_t p : ALL)
    if (digitalRead(p) == LOW) { out("  FAIL %s reads LOW: shorted to GND (check pins 23/28/33)\n", pinName(p)); faults++; }
  for (uint8_t a : ALL)
    for (uint8_t b : ALL)
      if (a < b && (conducts(a, b) || conducts(b, a))) {
        out("  FAIL %s <-> %s connected (solder bridge, or a key is held)\n", pinName(a), pinName(b)); faults++;
      }
  Serial.println(faults ? "== Fix the shorts above before going on ==" : "== No shorts. Now press every key once ==");
}

void listMissing() {
  int n = 0;
  Serial.print("Not tested yet:");
  for (int r = 0; r < 3; r++) for (int c = 0; c < 4; c++)
    if (NAMES[r][c] && !seen[r][c]) { out(" [%s]", NAMES[r][c]); n++; }
  Serial.println(n ? "" : " none - all 11 keys OK, ready to close the case.");
}

void setup() {
  Serial.begin(115200);
  for (uint32_t t = millis(); !Serial && millis() - t < 5000;) {}
  delay(200);
  Serial.println("H3A macro pad wiring test. Keys: s = short test, l = list untested keys");
  shortTest();
}

void loop() {
  if (Serial.available()) {
    char ch = Serial.read();
    if (ch == 's') shortTest();
    if (ch == 'l') listMissing();
  }
  for (int r = 0; r < 3; r++)
    for (int c = 0; c < 4; c++) {
      bool fwd = conducts(ROWS[r], COLS[c]);   // COL2ROW: row LOW pulls column LOW through the diode
      bool rev = conducts(COLS[c], ROWS[r]);   // should never conduct
      uint8_t s = fwd && rev ? 3 : rev ? 2 : fwd ? 1 : 0;
      if (s == state[r][c]) continue;
      state[r][c] = s;
      if (!s) continue;
      const char* name = NAMES[r][c] ? NAMES[r][c] : "NO KEY HERE - wiring error";
      const char* verdict[] = {"", "OK", "FAIL diode backwards (band must face the row wire)",
                               "FAIL diode shorted or bridged"};
      out("R%d C%d  %-13s %s\n", r, c, name, verdict[s]);
      if (s == 1 && NAMES[r][c] && !seen[r][c]) { seen[r][c] = true; listMissing(); }
    }
  delay(10);   // ponytail: no debounce, a bouncing switch may print twice – harmless for a test
}
