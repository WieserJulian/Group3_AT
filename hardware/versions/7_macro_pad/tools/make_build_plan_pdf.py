import sys
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Flowable,
                                KeepTogether)

OUT = sys.argv[1]
ss = getSampleStyleSheet()
H1 = ParagraphStyle("h1", parent=ss["Heading1"], fontSize=16, spaceAfter=6, textColor=colors.HexColor("#1b3a57"))
H2 = ParagraphStyle("h2", parent=ss["Heading2"], fontSize=12, spaceBefore=6, spaceAfter=4, textColor=colors.HexColor("#1b3a57"))
B = ParagraphStyle("b", parent=ss["BodyText"], fontSize=9, leading=12)
S = ParagraphStyle("s", parent=B, fontSize=8, leading=10)

NET = {"R0": "#d62728", "R1": "#ff7f0e", "R2": "#c9a100", "C0": "#1f77b4", "C1": "#17becf", "C2": "#9467bd", "C3": "#e377c2"}
PIN = {"R0": 29, "R1": 24, "R2": 21, "C0": 32, "C1": 25, "C2": 31, "C3": 27}  # same map as the foil PCB
GP = {"R0": 22, "R1": 18, "R2": 16, "C0": 27, "C1": 19, "C2": 26, "C3": 21}
KEYS = [("Fett", -48, 24, 0, 0), ("Kursiv", -24, 24, 0, 1), ("Unterstr.", 0, 24, 0, 2), ("Seitenumbr.", 24, 24, 0, 3),
        ("Alles mark.", -48, 0, 1, 0), ("Ausschn.", -24, 0, 1, 1), ("Kopieren", 0, 0, 1, 2), ("Einfügen", 24, 0, 1, 3),
        ("Rückgängig", -36, -24, 2, 0), ("Wiederh.", 0, -24, 2, 2), ("Speichern", 24, -24, 2, 3)]
col = lambda n: colors.HexColor(NET[n])


def tbl(rows, widths, head=True):
    t = Table([[Paragraph(str(c), S) for c in r] for r in rows], colWidths=widths, repeatRows=1 if head else 0)
    st = [("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#b0b8c0")), ("VALIGN", (0, 0), (-1, -1), "TOP"),
          ("TOPPADDING", (0, 0), (-1, -1), 2), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]
    if head: st += [("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dde6ee"))]
    t.setStyle(TableStyle(st))
    return t


def checkbox_rows(items):
    return tbl([["", i] for i in items], [8 * mm, 240 * mm], head=False)


class CaseBottom(Flowable):
    """Case seen from below (keys on the table, back wall away from you): X mirrored."""
    s = 3.45

    def wrap(self, *a): return (134 * self.s + 150, 86 * self.s + 20)

    def draw(self):
        c, s = self.canv, self.s
        ox, oy = 67 * s + 10, 43 * s + 10
        T = lambda x, y: (ox - x * s, oy + y * s)          # mirror X
        def rect(x0, y0, x1, y1, fill, stroke=None, lw=0.8):
            (a, b), (cc, d) = T(x0, y0), T(x1, y1)
            c.setFillColor(fill) if fill else None
            c.setStrokeColor(stroke or colors.black); c.setLineWidth(lw)
            c.rect(min(a, cc), min(b, d), abs(cc - a), abs(d - b), fill=1 if fill else 0, stroke=1 if stroke else 0)
        rect(-67, -43, 67, 43, colors.HexColor("#eceff1"), colors.HexColor("#607d8b"), 1.5)
        rect(-64.6, -40.6, 64.6, 40.6, colors.HexColor("#ffffff"), colors.HexColor("#90a4ae"))
        rect(42, 40.6, 54, 43, colors.HexColor("#ffffff"), colors.HexColor("#90a4ae"))
        c.setFont("Helvetica-Bold", 8); c.setFillColor(colors.HexColor("#607d8b"))
        x, y = T(48, 43); c.drawCentredString(x, y + 4, "USB notch (back wall)")
        x, y = T(0, -43); c.drawCentredString(x, y - 10, "front")
        for n, kx, ky, r, cc in KEYS:
            rect(kx - 6.9, ky - 6.9, kx + 6.9, ky + 6.9, colors.HexColor("#f5f5f5"), colors.HexColor("#9e9e9e"))
            x, y = T(kx, ky - 9.6); c.setFillColor(colors.HexColor("#424242")); c.setFont("Helvetica", 7)
            c.drawCentredString(x, y, n)
        for kx in (48,):
            for ky in (24, 0, -24): pass
        # Pico (face down)
        rect(37.5, -10.4, 58.5, 40.6, colors.HexColor("#c8e6c9"), colors.HexColor("#2e7d32"), 1.2)
        rect(44, 36.4, 52, 41.9, colors.HexColor("#b0b0b0"), None)
        x, y = T(52, 30); c.setFillColor(colors.HexColor("#1b5e20")); c.setFont("Helvetica-Bold", 9)
        c.drawCentredString(x, y, "PICO"); c.setFont("Helvetica", 6.5); c.drawCentredString(x, y - 9, "face down")
        c.drawCentredString(x, y - 17, "(glued last)")
        PAD_X = 39.11
        py = lambda n: 40.6 - 1.37 - (40 - n) * 2.54
        for n in range(21, 41):
            x, y = T(PAD_X, py(n)); c.setFillColor(colors.HexColor("#d4af37")); c.circle(x, y, 2, fill=1, stroke=0)
        c.setFont("Helvetica", 6)
        for n in (23, 28):
            x, y = T(PAD_X, py(n)); c.setFillColor(colors.black); c.drawRightString(x - 4, y - 2, f"{n} GND")
        # wires (same routing as gen_wiring_layout.py)
        def poly(pts, color, lw, dash=None):
            c.setStrokeColor(color); c.setLineWidth(lw); c.setDash(*(dash or ([], 0)))
            p = c.beginPath(); p.moveTo(*T(*pts[0]))
            for q in pts[1:]: p.lineTo(*T(*q))
            c.drawPath(p, stroke=1, fill=0); c.setDash([], 0)
        cols_lane = {"C0": (36.9, -38.0), "C1": (36.0, -36.8), "C2": (35.1, -35.6), "C3": (34.2, -34.4)}
        for i in range(4):
            sg = f"C{i}"; vx, ly = cols_lane[sg]
            trunk = [(-48, 29.9), (-48, -12), (-36, -12), (-36, ly)] if i == 0 else [((i - 0) * 24 - 48, 29.9), ((i) * 24 - 48, ly)]
            poly(trunk + [(vx, ly), (vx, py(PIN[sg])), (PAD_X, py(PIN[sg]))], col(sg), 1.6)
        rows_lane = {"R0": 31.5, "R1": 32.4, "R2": 33.3}
        for r in range(3):
            sg = f"R{r}"; ks = [k for k in KEYS if k[3] == r]; yb = ks[0][2] - 4; lane = rows_lane[sg]
            poly([(min(k[1] for k in ks) + 5, yb), (lane, yb), (lane, py(PIN[sg])), (PAD_X, py(PIN[sg]))], col(sg), 1.6)
            for _, kx, ky, *_ in ks:
                poly([(kx + 5, ky + 3.8), (kx + 5, yb)], col(sg), 1.0)
        for n, kx, ky, r, cc in KEYS:
            rect(kx + 5 - 0.9, ky - 1.3, kx + 5 + 0.9, ky + 1.7, colors.HexColor("#202020"), None)
            rect(kx + 5 - 0.95, ky - 1.9, kx + 5 + 0.95, ky - 1.3, colors.HexColor("#bdbdbd"), colors.black, 0.3)
            for px, pyy, lbl in ((kx, ky + 5.9, "1"), (kx + 5, ky + 3.8, "2")):
                x, y = T(px, pyy); c.setFillColor(colors.HexColor("#ffd54f")); c.setStrokeColor(colors.black); c.setLineWidth(0.4)
                c.circle(x, y, 2.6, fill=1, stroke=1); c.setFillColor(colors.black); c.setFont("Helvetica", 4.5)
                c.drawCentredString(x, y - 1.6, lbl)
        # pad labels
        c.setFont("Helvetica-Bold", 7)
        for sg, n in PIN.items():
            x, y = T(PAD_X, py(n)); c.setFillColor(col(sg)); c.drawRightString(x - 4, y - 2.5, f"{n} {sg} GP{GP[sg]}")
        # legend
        lx, ly = 134 * s + 20, 86 * s
        c.setFont("Helvetica-Bold", 8); c.setFillColor(colors.black); c.drawString(lx, ly, "Legend")
        items = [("R0", "row 0 bus (bare)"), ("R1", "row 1 bus (bare)"), ("R2", "row 2 bus (bare)"),
                 ("C0", "column 0 (insulated)"), ("C1", "column 1"), ("C2", "column 2"), ("C3", "column 3")]
        c.setFont("Helvetica", 7)
        for i, (sg, t) in enumerate(items):
            yy = ly - 14 - i * 12; c.setStrokeColor(col(sg)); c.setLineWidth(2); c.line(lx, yy + 2, lx + 16, yy + 2)
            c.setFillColor(colors.black); c.drawString(lx + 20, yy, f"{sg}  {t}")
        yy = ly - 14 - 7 * 12
        c.setFillColor(colors.HexColor("#202020")); c.rect(lx + 4, yy - 2, 8, 6, fill=1, stroke=0)
        c.setFillColor(colors.HexColor("#bdbdbd")); c.rect(lx + 4, yy - 3.5, 8, 2, fill=1, stroke=0)
        c.setFillColor(colors.black); c.drawString(lx + 20, yy, "diode, band = cathode")
        c.drawString(lx + 20, yy - 10, "(band towards the row bus)")
        yy -= 26; c.setFillColor(colors.HexColor("#ffd54f")); c.circle(lx + 8, yy + 2, 2.6, fill=1, stroke=1)
        c.setFillColor(colors.black); c.drawString(lx + 20, yy, "switch pin 1 = column")
        c.drawString(lx + 20, yy - 10, "switch pin 2 = diode")


class DiodeHowTo(Flowable):
    def wrap(self, *a): return (760, 170)

    def draw(self):
        c = self.canv
        # big 1N4148: glass body, black band = cathode
        y = 120
        c.setStrokeColor(colors.HexColor("#9e9e9e")); c.setLineWidth(2.5); c.line(30, y, 330, y)
        c.setFillColor(colors.HexColor("#f0a070")); c.setStrokeColor(colors.HexColor("#c0703a")); c.setLineWidth(1)
        c.roundRect(140, y - 16, 80, 32, 10, fill=1, stroke=1)
        c.setFillColor(colors.black); c.rect(198, y - 16, 10, 32, fill=1, stroke=0)
        c.setFont("Helvetica-Bold", 9); c.setFillColor(colors.black)
        c.drawCentredString(85, y + 10, "ANODE (+)"); c.drawCentredString(275, y + 10, "CATHODE (-)")
        c.setFont("Helvetica", 8)
        c.drawCentredString(85, y - 16, "bend onto switch pin 2"); c.drawCentredString(275, y - 16, "black band side:")
        c.drawCentredString(275, y - 27, "to the ROW wire")
        c.drawCentredString(180, y + 24, "1N4148 (DO-35 glass, ~4 mm)")
        # schematic of one key
        x0, ys = 400, 120
        def node(x, txt, colr):
            c.setFillColor(colr); c.circle(x, ys, 4, fill=1, stroke=0)
            c.setFont("Helvetica-Bold", 8); c.drawCentredString(x, ys + 10, txt)
        c.setStrokeColor(colors.black); c.setLineWidth(1.4)
        c.line(x0, ys, x0 + 300, ys)
        node(x0, "column wire", col("C0"))
        c.setFillColor(colors.white); c.rect(x0 + 55, ys - 12, 60, 24, fill=1, stroke=1)
        c.setFillColor(colors.black); c.setFont("Helvetica", 7); c.drawCentredString(x0 + 85, ys - 3, "switch")
        c.drawString(x0 + 50, ys - 22, "pin 1"); c.drawString(x0 + 104, ys - 22, "pin 2")
        p = c.beginPath(); p.moveTo(x0 + 170, ys - 12); p.lineTo(x0 + 170, ys + 12); p.lineTo(x0 + 194, ys); p.close()
        c.setFillColor(colors.black); c.drawPath(p, fill=1, stroke=0); c.setLineWidth(3); c.line(x0 + 196, ys - 12, x0 + 196, ys + 12)
        c.setFont("Helvetica", 7); c.drawCentredString(x0 + 183, ys - 24, "diode, band = bar")
        node(x0 + 300, "row wire", col("R0"))
        c.setFont("Helvetica", 8); c.setFillColor(colors.HexColor("#424242"))
        c.drawString(x0, ys - 48, "Current flows column -> switch -> diode -> row (firmware: COL2ROW).")
        c.drawString(x0, ys - 60, "The diode stops 'ghost' keys when several keys are held at once.")
        c.drawString(30, 40, "Check every diode before soldering it in: multimeter in diode mode, red on the anode, black on the band:")
        c.drawString(30, 28, "0.5 - 0.7 V = good. Reversed: OL / nothing. Both ways 0 V = broken (shorted) diode.")


def page_footer(c, doc):
    c.saveState(); c.setFont("Helvetica", 7); c.setFillColor(colors.grey)
    c.drawString(15 * mm, 8 * mm, "H3A macro pad v7 - build plan  |  sources: hardware/versions/7_macro_pad/BUILD.md, README.md")
    c.drawRightString(282 * mm, 8 * mm, f"page {doc.page}"); c.restoreState()


story = []
P = lambda t, st=B: story.append(Paragraph(t, st))

# ---- page 1: print + parts
P("H3A Macro Pad v7 (5x3, Word shortcuts) - Build Plan", H1)
P("Order of work: <b>1</b> print fit tests  <b>2</b> print parts  <b>3</b> check the diodes  "
  "<b>4</b> hand-wire in the case straight to the Pico, testing after every row  <b>5</b> final test, glue the Pico, close the case.")
P("1. What to print", H2)
story.append(tbl([
    ["", "#", "File (folder print/)", "Qty", "Orientation", "Settings (PLA)"],
    ["[ ]", "0", "../../common/keycaps/choc_v1_cap_fit_0.00 / 0.05 / 0.10 / 0.15 / 0.20.stl", "1 each", "top on the bed, legs up", "0.12 mm layers, 100 % infill"],
    ["[ ]", "1", "H3A_MacroCase_5x3.stl (134 x 86 x 11.2 mm)", "1", "plate on the bed, open bottom up, no supports", "0.2 mm, 3 walls, 20 % infill"],
    ["[ ]", "2", "H3A_Keyguard_Macro_5x3.stl (134 x 86 x 14.8 mm)", "1", "guard top on the bed, posts up, no supports", "0.2 mm, 3 walls, 20 % infill"],
    ["[ ]", "3", "H3A_Keycap_1u_Choc.stl (18 x 18 mm)", "10 (+3 blanks)", "top on the bed, legs up", "0.12 mm, 100 % infill"],
    ["[ ]", "4", "H3A_Keycap_2u_24_Choc.stl (42 x 18 mm, Rückgängig)", "1", "top on the bed, legs up", "0.12 mm, 100 % infill"],
], [10 * mm, 8 * mm, 90 * mm, 22 * mm, 65 * mm, 50 * mm]))
story.append(Spacer(1, 4))
P("<b>Print 0 first</b>: try each fit cap on a real switch (value engraved under the cap). If 0.10 is not the best, "
  "change <i>fit_clear</i> in the keycap designs and re-export before printing 3 and 4. After printing 1, check that a "
  "switch clips into a 13.8 mm cutout before printing the rest. Watch for elephant foot on 1 and 2 (the bed face is the visible top).")
P("2. Parts to buy / have", H2)
story.append(tbl([
    ["", "Part", "Qty", "Note"],
    ["[ ]", "Raspberry Pi Pico (RP2040)", "1", "<b>Without headers</b> (the one in hand has headers: desolder them or cut flush - they do not fit the 8.7 mm cavity)"],
    ["[ ]", "Kailh Choc V1 switches", "11 (+3)", "+3 only if the free column gets switches"],
    ["[ ]", "1N4148 diodes, through-hole DO-35 (see page 2)", "11", "pack of 50 / 100"],
    ["[ ]", "Insulated wire 28-30 AWG (wire-wrap / Kynar)", "~2 m", "columns and the 7 leads to the Pico"],
    ["[ ]", "M2 x 18 screws, self-tapping", "4", "through the guard (14.8 mm) into the case pilots (3.2 mm bite)"],
    ["[ ]", "Micro-USB cable, solder, Kapton tape, double-sided tape / hot glue", "", ""],
], [10 * mm, 80 * mm, 20 * mm, 135 * mm]))
P("Software for the test", H2)
P("Arduino IDE - Settings - <i>Additional boards manager URLs</i>: "
  "<font face='Courier'>https://github.com/earlephilhower/arduino-pico/releases/download/global/package_rp2040_index.json</font>. "
  "Boards Manager: install <b>Raspberry Pi Pico/RP2040</b> (Earle Philhower). Open "
  "<font face='Courier'>software/tools/macro_pad_matrix_test/macro_pad_matrix_test.ino</font>, board <b>Raspberry Pi Pico</b>. "
  "First upload: hold <b>BOOTSEL</b> while plugging in USB. Serial Monitor at <b>115200</b> baud.")
story.append(PageBreak())

# ---- page 2: diodes
P("3. Diodes", H1)
story.append(tbl([
    ["What", "Use"],
    ["Type", "<b>1N4148</b> small-signal silicon diode (1N914 is the same). This is the standard keyboard diode."],
    ["Package", "<b>Through-hole, axial, DO-35 glass</b> (orange glass body, ~4 mm, long legs). <b>Not</b> the SMD versions "
     "(1N4148W / SOD-123, LL4148 / MiniMELF): too small to hand-wire."],
    ["Ratings", "100 V, 200-300 mA, about 0.7 V forward - far more than needed (the matrix only carries a tiny current)."],
    ["How many", "11 on the pad - buy a pack of 50 or 100 (a few euros) so bent or broken ones do not matter."],
    ["Marking", "<b>Black band = cathode (-)</b>. The band always points to the <b>row wire</b>."],
    ["Also works", "1N4448, BAT85 (Schottky). A big 1N4001 works electrically but is too bulky for the 8.7 mm cavity."],
], [30 * mm, 222 * mm]))
story.append(Spacer(1, 6))
story.append(DiodeHowTo())
story.append(PageBreak())

# ---- page 3: case wiring
P("4. Hand-wiring in the case - seen from below", H1)
P("Case upside down (keys on the table), <b>back wall / USB away from you</b>. Left and right are mirrored compared to the top view. "
  "Same routing as the 3D model <font face='Courier'>H3A_MacroPad_Wiring_5x3.sc</font>. Keep wiring below the switch pins (Z -6 ... -10).")
story.append(CaseBottom())
story.append(Spacer(1, 4))
story.append(tbl([
    ["", "Step", "Check"],
    ["[ ]", "1. Test the Pico alone (headers removed): flash the sketch, touch pad 29 (GP22) to pad 32 (GP27) with a wire", "prints <i>Fett OK</i>"],
    ["[ ]", "2. Clip the 11 switches into the case", "all flush, none loose"],
    ["[ ]", "3. Row 0 diodes: anode on pin 2, band towards the bus, cathode legs soldered into one bus", "meter in diode mode: red on pin 2, black on bus = ~0.6 V; reversed = nothing"],
    ["[ ]", "4. Columns: insulated wire on pin 1, strip only at the joints", ""],
    ["[ ]", "5. Leads soldered straight to the Pico pads: rows 29, 24, 21 (R0, R1, R2) - columns 32, 25, 31, 27 (C0-C3), insulated near the Pico. Leave the Pico loose (not glued) until everything passes", "no blob on 23 / 28 / 33 (GND)"],
    ["[ ]", "6. Test, then repeat 3-6 for row 1 and row 2", "every key of the row: OK"],
], [10 * mm, 150 * mm, 92 * mm]))
story.append(PageBreak())

# ---- page 4: test + close
P("5. Reading the test sketch", H1)
P("Start the Serial Monitor <b>without pressing a key</b>: the short test runs first. Then press every key once, one at a time. "
  "After each new key it lists what is still untested. Type <b>l</b> to list again, <b>s</b> to re-run the short test.")
story.append(tbl([
    ["Output", "Meaning", "Fix"],
    ["FAIL R1 GP18 reads LOW: shorted to GND", "solder bridge to pin 23 / 28 / 33 or a GND pad", "reflow that pad"],
    ["FAIL R0 GP22 <-> R1 GP18 connected", "two wires touch, a bridge, or a key was held", "find the bare spot"],
    ["R0 C2  Unterstr.  OK", "key, diode and both wires good", "-"],
    ["FAIL diode backwards", "diode the wrong way round", "turn it: band towards the row"],
    ["FAIL diode shorted or bridged", "diode legs bridged, or a wire bypasses the diode", "re-solder"],
    ["NO KEY HERE - wiring error", "R2/C1 fired: a wire is on the wrong row or column", "compare with the drawing"],
    ["(nothing when a key is pressed)", "open joint on pin 1 / pin 2 or a broken lead", "reflow, check with the meter"],
], [75 * mm, 100 * mm, 77 * mm]))
P("6. Before closing the case", H2)
story.append(checkbox_rows([
    "Test prints <b>all 11 keys OK</b> and the short test is clean",
    "<b>Install QMK now</b> (section 7, page 5) and check all 11 keys in Word - the BOOTSEL button is hard to reach once the Pico is glued",
    "Pico glued face down (USB in the notch), wires pressed flat - then check the keys again (gluing often makes a new short)",
    "Kapton over the Pico pads and where bare row buses cross column wires",
    "Lay the pad on the table: nothing sticks out below the case, it does not rock",
    "Caps on (2u on Rückgängig), guard on with 4 x M2 x 18, no cap touches the guard, every key types its shortcut in Word",
]))
story.append(PageBreak())

# ---- page 5: real firmware
P("7. Get the Pico ready: install the QMK firmware", H1)
P("The test sketch only checks the wiring - the pad does not type with it. The real firmware is QMK <i>h3a_macro</i>, keymap <i>via</i> "
  "(file <font face='Courier'>h3a_macro_via.uf2</font>, rows GP22/18/16, cols GP27/19/26/21, COL2ROW - the same pin map for hand wiring and foil PCB). "
  "It is installed with the web page <font face='Courier'>web/flasher</font>; afterwards the keys can be changed there without installing again.")
P("Put the Pico into update mode (a drive called RPI-RP2 appears)", H2)
story.append(tbl([
    ["When", "How"],
    ["First time (new Pico, or the test sketch is on it)", "Unplug USB. Hold the white <b>BOOTSEL</b> button on the Pico, plug USB in, let go."],
    ["QMK is already on it", "Hold the <b>Fett</b> key (top left) while plugging USB in - or click <b>Restart into update mode</b> on the web page (Configure keys)."],
    ["Nothing works / Pico glued", "Unscrew the guard, reach BOOTSEL, as in the first row. (Double-tap reset needs a reset button on RUN - not fitted.)"],
], [80 * mm, 172 * mm]))
P("Install", H2)
story.append(checkbox_rows([
    "Open the web page in <b>Chrome or Edge</b> on a computer: the hosted link, or locally <font face='Courier'>cd web/flasher</font> then "
    "<font face='Courier'>node test/serve.js 8000</font> and open <font face='Courier'>http://localhost:8000/#firmware</font>",
    "Tab <b>Update firmware</b>: choose <b>H3A macro pad (QMK, VIA)</b> - the page checks the file (\"Ready: ... RP2040\")",
    "Pico in update mode (table above), then <b>Install to the RPI-RP2 drive</b>: pick the drive RPI-RP2, allow saving",
    "The drive disappears by itself after a few seconds: the pad restarts with QMK. No browser? Use <b>Download the file</b> and drag it onto RPI-RP2",
    "Tab <b>Configure keys</b> - <b>Connect to the macro pad</b>: the 11 keys show Fett, Kursiv, ... Speichern",
    "Open Word, press every key once: each one does its shortcut (Windows keyboard layout must be <b>German</b>)",
]))
P("If it does not work", H2)
story.append(tbl([
    ["What you see", "Why", "Fix"],
    ["No RPI-RP2 drive", "BOOTSEL let go too early, or a charge-only USB cable", "hold BOOTSEL until the drive is there; try another cable"],
    ["\"Connect\" lists no pad", "still the test sketch or other firmware on it, or Firefox / Safari", "install QMK (above); use Chrome or Edge"],
    ["Keys type the wrong thing, e.g. Z and Y swapped", "Windows layout is English (US)", "set the keyboard layout to German"],
    ["A whole row or column does nothing", "wiring, or a firmware with another pin map", "run the test sketch again (section 5); use h3a_macro_via.uf2"],
    ["Pad worked, now a key is wrong", "it was changed on the web page", "Configure keys: pick the key, choose the shortcut again"],
], [70 * mm, 95 * mm, 87 * mm]))

doc = SimpleDocTemplate(OUT, pagesize=landscape(A4), leftMargin=15 * mm, rightMargin=15 * mm, topMargin=12 * mm,
                        bottomMargin=14 * mm, title="H3A Macro Pad v7 - Build Plan")
doc.build(story, onFirstPage=page_footer, onLaterPages=page_footer)
print("ok", OUT)
