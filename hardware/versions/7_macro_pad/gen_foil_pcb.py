# Generates a SolidCraft batch for the v7 "foil PCB": 3 printed layers under the switch plate, aluminium foil laid by hand.
#   L1 (Z -3.0..-1.0)  top = foil layer F1: columns + one pad per switch pin 2. Switch pins pierce the foil.
#   L2 (Z -5.2..-3.0)  top = foil layer F2: rows. Diodes lie in slots; anode lead up through L1 onto the pad,
#                      cathode lead folded onto the row foil.
#   L3 (z_bot..-5.2)   bottom clamp, Pico H upside down in a cut-out, header pins up through L2 and L1.
# Foil goes in 0.2 mm deep channels. Every Pico pin pierces both layers: a pin touches only the layer that has foil there.
# Usage: python gen_foil_pcb.py out.json   (then SolidCraft batch {"path": "out.json"})
import json, sys

Z_TOP, Z_12, Z_23, Z_BOT = -1.0, -3.0, -5.2, -12.0   # L1 top (switch housing bottom), L1/L2, L2/L3, table
REC, W = 0.2, 1.5                                     # foil channel depth, trace width
IN1 = (121.6, 73.6)     # L1 fits inside the case's clip pocket (122 x 74, plate underside Z 0)
IN23 = (128.8, 80.8)    # L2/L3 fit the cavity (129.2 x 81.2)
PICO = (48.0, 15.1)     # Pico centre (free column), USB at +Y
pin_xy = lambda n: (PICO[0] - 8.89, 39.23 - (40 - n) * 2.54) if n > 20 else (PICO[0] + 8.89, 39.23 - (n - 1) * 2.54)
KEYS = [(-48, 24), (-24, 24), (0, 24), (24, 24), (-48, 0), (-24, 0), (0, 0), (24, 0), (-36, -24), (0, -24), (24, -24)]

steps = []
def box(c, s, name, op, body):
    p = {"length": s[0], "width": s[1], "height": s[2], "center": [round(v, 3) for v in c], "name": name}
    p.update({"operation": "new", "body_name": body} if op == "new" else {"operation": op, "targets": [body]})
    steps.append({"command": "solid.box", "params": p})
def hole(x, y, d, z0, z1, body, name):
    steps.append({"command": "solid.cylinder", "params": {"diameter": d, "height": round(z1 - z0 + 0.2, 3),
        "base": [round(x, 3), round(y, 3), round(z0 - 0.1, 3)], "operation": "cut", "targets": [body], "name": name}})
def trace(pts, body, ztop, name):          # polyline of foil channel, W wide, REC deep
    for k, (a, b) in enumerate(zip(pts, pts[1:])):
        box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ztop - REC / 2],
            [abs(b[0] - a[0]) + W, abs(b[1] - a[1]) + W, REC], f"{name}_{k}", "cut", body)

# --- layers
box([0, 0, (Z_TOP + Z_12) / 2], [*IN1, Z_TOP - Z_12], "L1_plate", "new", "L1 columns")
box([0, 0, (Z_12 + Z_23) / 2], [*IN23, Z_12 - Z_23], "L2_plate", "new", "L2 rows")
box([0, 0, (Z_23 + Z_BOT) / 2], [*IN23, Z_23 - Z_BOT], "L3_plate", "new", "L3 base")
box([PICO[0], PICO[1] + 2, (Z_23 + Z_BOT) / 2], [21.6, 55.4, Z_23 - Z_BOT + 0.2], "L3_pico_cut", "cut", "L3 base")

# --- switch features (Kailh Choc V1, as H3A_Switch_Choc: pins (0,-5.9) col and (-5,-3.8) diode, posts to Z -3.65)
for i, (x, y) in enumerate(KEYS, 1):
    for body, z0, z1, dp in (("L1 columns", Z_12, Z_TOP, 1.0), ("L2 rows", Z_23, Z_12, 1.2)):
        hole(x, y, 3.6, z0, z1, body, f"k{i}_post_{body[:2]}")
        hole(x - 5.5, y, 2.2, z0, z1, body, f"k{i}_postL_{body[:2]}")
        hole(x + 5.5, y, 2.2, z0, z1, body, f"k{i}_postR_{body[:2]}")
        hole(x, y - 5.9, dp, z0, z1, body, f"k{i}_pin1_{body[:2]}")
        hole(x - 5, y - 3.8, dp, z0, z1, body, f"k{i}_pin2_{body[:2]}")
    hole(x - 5, y - 6.2, 1.0, Z_12, Z_TOP, "L1 columns", f"k{i}_anode")                  # anode lead up to the pad
    box([x - 5, y - 8.85, (Z_12 + Z_23) / 2], [2.2, 6.3, Z_12 - Z_23 + 0.2], f"k{i}_diode_slot", "cut", "L2 rows")
    box([x - 5, y - 4.75, Z_TOP - REC / 2], [3.0, 4.5, REC], f"k{i}_pad", "cut", "L1 columns")   # pin 2 + anode pad
    trace([(x, y - 5.9), (x + 3, y - 5.9)], "L1 columns", Z_TOP, f"k{i}_stub")                 # pin 1 to column

# --- Pico H pins: all 40 through L1 and L2 (foil only at the 7 used ones)
for n in range(1, 41):
    px, py = pin_xy(n)
    hole(px, py, 1.0, Z_23, Z_TOP, "L1 columns", f"pico{n}_L1")
    hole(px, py, 1.0, Z_23, Z_12, "L2 rows", f"pico{n}_L2")

# --- 4 x M2 x 12 self-tapping from the top: plate -> L1 -> L2 -> pilot in L3. Pulls the stack up against the switches.
SCREWS = [(-58, 30), (-58, -30), (58.5, -30), (58.5, -14)]   # clear of traces, switches, caps' travel and the Pico
for i, (x, y) in enumerate(SCREWS, 1):
    steps.append({"command": "solid.cylinder", "params": {"diameter": 4.4, "height": -Z_TOP, "base": [x, y, Z_TOP],
        "operation": "join", "targets": ["L1 columns"], "name": f"s{i}_spacer"}})          # 1 mm ring up to the plate
    hole(x, y, 2.4, Z_12, 0, "L1 columns", f"s{i}_L1")
    hole(x, y, 2.4, Z_23, Z_12, "L2 rows", f"s{i}_L2")
    steps.append({"command": "solid.cylinder", "params": {"diameter": 1.7, "height": 6.2, "base": [x, y, Z_23 - 6.1],
        "operation": "cut", "targets": ["L3 base"], "name": f"s{i}_pilot"}})              # blind, 6 deep

# --- F1 columns (nets may not cross on one layer: C0/C2 leave over the top, C1 under the bottom, C3 straight)
P = lambda n: pin_xy(n)
F1 = {
    "C0": [[(-45, 18.1), (-45, 35.5), (35, 35.5), (35, P(32)[1]), P(32)],
           [(-45, 18.1), (-45, -33.6), (-36, -33.6), (-36, -29.9)]],          # Rueckgaengig pin 1 from below
    "C1": [[(-21, 18.1), (-21, -33.6), (34, -33.6), (34, P(25)[1]), P(25)]],
    "C2": [[(3, -29.9), (3, 33), (32.5, 33), (32.5, P(31)[1]), P(31)]],
    "C3": [[(27, -29.9), (27, 18.1)], [(27, P(27)[1]), P(27)]],
}
# --- F2 rows (row strip 12.71 below the keys, touches the end of each diode slot)
F2 = {
    "R0": [[(-54.1, 11.29), P(29)]],
    "R1": [[(-54.1, -12.71), (34, -12.71), (34, P(24)[1]), P(24)]],
    "R2": [[(-42.1, -36.71), (36.5, -36.71), (36.5, P(21)[1]), P(21)]],
}
for net, paths in F1.items():
    for j, pl in enumerate(paths): trace(pl, "L1 columns", Z_TOP, f"F1_{net}_{j}")
for net, paths in F2.items():
    for j, pl in enumerate(paths): trace(pl, "L2 rows", Z_12, f"F2_{net}_{j}")

# --- reference only (not printed): Pico H, component side down, header plastic up
box([PICO[0], PICO[1], Z_23 - 2.5 - 0.5], [21, 51, 1], "ref_pico_pcb", "new", "ref Pico H")
for sx in (-8.89, 8.89):
    box([PICO[0] + sx, PICO[1], Z_23 - 1.25], [2.54, 50.8, 2.5], f"ref_header{sx:+.0f}", "join", "ref Pico H")
box([PICO[0], 39.15, Z_23 - 3.5 - 1.35], [8, 5.5, 2.7], "ref_usb", "join", "ref Pico H")
steps.append({"command": "appearance.assign", "params": {"bodies": ["L1 columns"], "color": "#90caf9"}})
steps.append({"command": "appearance.assign", "params": {"bodies": ["L2 rows"], "color": "#ffcc80"}})
steps.append({"command": "appearance.assign", "params": {"bodies": ["L3 base"], "color": "#b0bec5"}})
steps.append({"command": "appearance.assign", "params": {"bodies": ["ref Pico H"], "color": "#1b5e20"}})

# --- self-check: foil of two nets on one layer >= GAP apart; foil only over holes its own net may touch
GAP = 0.6
def rects(paths):
    return [(min(a[0], b[0]) - W/2, min(a[1], b[1]) - W/2, max(a[0], b[0]) + W/2, max(a[1], b[1]) + W/2)
            for pl in paths for a, b in zip(pl, pl[1:])]
def dist(r, s): return max(max(s[0] - r[2], r[0] - s[2], 0), max(s[1] - r[3], r[1] - s[3], 0))
def dist_pt(r, x, y): return max(max(r[0] - x, x - r[2], 0), max(r[1] - y, y - r[3], 0))
COL = {-48: "C0", -36: "C0", -24: "C1", 0: "C2", 24: "C3"}
f1 = {n: rects(p) for n, p in F1.items()}
for i, (x, y) in enumerate(KEYS):                     # pin 1 stubs belong to their column, pads are their own net
    f1[COL[x]] += rects([[(x, y - 5.9), (x + 3, y - 5.9)]])
    f1[f"pad{i}"] = [(x - 6.5, y - 7.0, x - 3.5, y - 2.5)]
f2 = {n: rects(p) for n, p in F2.items()}
pico_net = {32: "C0", 25: "C1", 31: "C2", 27: "C3", 29: "R0", 24: "R1", 21: "R2"}
bad = []
for layer, nets in (("F1", f1), ("F2", f2)):
    names = list(nets)
    for a in names:
        for b in names[names.index(a) + 1:]:
            d = min(dist(r, s) for r in nets[a] for s in nets[b])
            if d < GAP: bad.append(f"{layer} {a}-{b} {d:.2f}")
    holes = [(*pin_xy(n), 0.5, pico_net.get(n)) for n in range(1, 41)] + [(x, y, 2.2, None) for x, y in SCREWS]
    for i, (x, y) in enumerate(KEYS):
        holes += [(x, y, 1.8, None), (x - 5.5, y, 1.1, None), (x + 5.5, y, 1.1, None)]
        if layer == "F1": holes += [(x, y - 5.9, 0.5, COL[x]), (x - 5, y - 3.8, 0.5, f"pad{i}"), (x - 5, y - 6.2, 0.5, f"pad{i}")]
        else: holes += [(x, y - 5.9, 0.6, None), (x - 5, y - 3.8, 0.6, None)]
    for n, rs in nets.items():
        for hx, hy, hr, owner in holes:
            if owner == n: continue
            if any(dist_pt(r, hx, hy) < hr + 0.3 for r in rs): bad.append(f"{layer} {n} over hole ({hx:.2f},{hy:.2f}) of {owner}")
assert not bad, "\n".join(bad)

json.dump({"commands": steps}, open(sys.argv[1], "w"), indent=0)
print(len(steps), "steps")
