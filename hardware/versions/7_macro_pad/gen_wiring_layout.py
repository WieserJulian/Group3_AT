# Generates a SolidCraft batch for the v7 macro pad wiring layout (world coords, top view, +Y = back wall).
import json, sys
T = 0.6                      # wire thickness drawn
ZPIN, ZB, ZC, ZR, ZPAD = -5.0, -6.5, -7.5, -8.7, -2.3   # pin tips, row bus+diodes, columns, row leads, Pico pads
PAD_X = 37.5 + 1.61          # Pico inner pin row (pins 21-40; used: 21, 24, 25, 27, 29, 31, 32), Pico face-down
pin_y = lambda n: 40.6 - 1.37 - (40 - n) * 2.54         # pin 40 at the USB end
steps = []
def box(c, size, name, body, op="new"):
    p = {"length": round(size[0],3), "width": round(size[1],3), "height": round(size[2],3),
         "center": [round(v,3) for v in c], "name": name}
    if op == "new": p.update(operation="new", body_name=body, touching="separate")
    else: p.update(operation="join", targets=[body])
    steps.append({"command": "solid.box", "params": p})
def seg(a, b, net, k):
    size = [abs(b[i]-a[i]) + T for i in range(3)]
    box([(a[i]+b[i])/2 for i in range(3)], size, f"{net}_{k}", net, "new" if k == 0 else "join")
def net(name, paths):        # paths: list of polylines; first segment creates the body
    k = 0
    for pl in paths:
        for a, b in zip(pl, pl[1:]):
            seg(a, b, name, k); k += 1
def color(body, c, opacity=None):
    p = {"bodies": [body], "color": c}
    if opacity is not None: p["opacity"] = opacity
    steps.append({"command": "appearance.assign", "params": p})

keys = [("Fett",-48,24,0,0),("Kursiv",-24,24,0,1),("Unterstr",0,24,0,2),("Seitenumbr",24,24,0,3),
        ("AllesMark",-48,0,1,0),("Ausschn",-24,0,1,1),("Kopieren",0,0,1,2),("Einfuegen",24,0,1,3),
        ("Rueckg",-36,-24,2,0),("Wiederh",0,-24,2,2),("Speichern",24,-24,2,3)]
# Pico (PCB back glued to plate underside), USB, used pads
box([48, 15.1, -1.8], [21, 51, 1], "pico_pcb", "Pico")
box([48, 39.15, -3.65], [8, 5.5, 2.7], "pico_usb", "Pico USB")
# Pin map = foil PCB map (gen_foil_pcb.py), so one firmware fits both builds.
rows = {0: ("R0", 29, 31.5, "#d62728"), 1: ("R1", 24, 32.4, "#ff7f0e"), 2: ("R2", 21, 33.3, "#e6b800")}
cols = {0: ("C0", 32, 36.9, -38.0, "#1f77b4"), 1: ("C1", 25, 36.0, -36.8, "#17becf"),
        2: ("C2", 31, 35.1, -35.6, "#9467bd"), 3: ("C3", 27, 34.2, -34.4, "#e377c2")}
for sig, pin, *_ in list(rows.values()) + list(cols.values()):
    box([PAD_X, pin_y(pin), ZPAD - 0.15], [1.6, 1.6, 0.3], f"pad_{pin}", f"Pin{pin} {sig}")
# rows: diode legs from switch pin 2 (x+5, y+3.8) to the bus at y-4, bus to lane, lead to pad
for r, (sig, pin, lane, _) in rows.items():
    ks = [k for k in keys if k[3] == r]
    yb = ks[0][2] - 4
    paths = [[(lane, yb, ZB), (lane, yb, ZR), (lane, pin_y(pin), ZR), (PAD_X, pin_y(pin), ZR), (PAD_X, pin_y(pin), ZPAD)],
             [(min(k[1] for k in ks) + 5, yb, ZB), (lane, yb, ZB)]]
    for _, x, y, *_ in ks:
        paths.append([(x+5, y+3.8, ZPIN), (x+5, y+3.8, ZB), (x+5, yb, ZB)])
    net(sig, paths)
# columns: insulated wire on switch pin 1 (x, y+5.9), down to a lane under the bottom row, to the pad
for c, (sig, pin, vx, ly, _) in cols.items():
    ks = [k for k in keys if k[4] == c]
    if c == 0:
        trunk = [(-48, 29.9, ZC), (-48, -12, ZC), (-36, -12, ZC), (-36, ly, ZC)]
    else:
        x = ks[0][1]; trunk = [(x, 29.9, ZC), (x, ly, ZC)]
    paths = [trunk + [(vx, ly, ZC), (vx, pin_y(pin), ZC), (PAD_X, pin_y(pin), ZC), (PAD_X, pin_y(pin), ZPAD)]]
    for _, x, y, *_ in ks:
        paths.append([(x, y+5.9, ZC), (x, y+5.9, ZPIN)])
    net(sig, paths)
# diodes 1N4148: body 3 mm, band (cathode) towards the row bus
for i, (n, x, y, *_ ) in enumerate(keys, 1):
    box([x+5, y+0.2, ZB], [1.8, 3.0, 1.8], f"diode_{n}", f"D{i} {n}")
    box([x+5, y-1.6, ZB], [1.9, 0.6, 1.9], f"band_{n}", f"D{i} band")
for sig, *_, col in list(rows.values()) + list(cols.values()): color(sig, col)
color("Pico", "#1b5e20"); color("Pico USB", "#b0b0b0")
for sig, pin, *_ in list(rows.values()) + list(cols.values()): color(f"Pin{pin} {sig}", "#d4af37")
for i, (n, *_ ) in enumerate(keys, 1): color(f"D{i} {n}", "#202020"); color(f"D{i} band", "#e0e0e0")
color("Case", "#cfd8dc", 0.3)
json.dump({"commands": steps}, open(sys.argv[1], "w"), indent=0)
print(len(steps), "steps")
