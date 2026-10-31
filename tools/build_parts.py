"""Builds the H3A part files. Run: python3 build_parts.py <parts_dir>"""
import sys
from scdoc import Doc
OUT = sys.argv[1]
P = 19.05
CX, CY = 47.625, -38.1                       # plate centre
PLATE_W, PLATE_H = 126.3, 107.25             # outline X -15.525..110.775, Y -91.725..15.525
HOLES = [(-12.525, 12.525), (107.775, 12.525), (-12.525, -88.725), (107.775, -88.725)]
THUMB_X = [0, 19.05, 38.1, 66.675, 95.25]; THUMB_Y = -76.2
KEYS = [(c * P, -r * P) for r in range(4) for c in range(6)] + [(x, THUMB_Y) for x in THUMB_X]
POD_CY = -12.475                             # wire slot centre, inside the controller pod
PICO_X, PICO_Y = 121.775, -12.5

# 1 Switch plate  Z 0..1.5
d = Doc("H3A_SwitchPlate")
d.extrude(d.sketch(rects=[(CX, CY, PLATE_W, PLATE_H)]), 1.5, "new_body", "SwitchPlate")
d.extrude(d.sketch(rects=[(0, 0, 14, 14)]), 2, "cut", targets=["SwitchPlate"])
d.pattern(feats=["Extrude2"], n1=6, n2=4)
d.extrude(d.sketch(rects=[(x, THUMB_Y, 14, 14) for x in THUMB_X]), 2, "cut", targets=["SwitchPlate"])
d.extrude(d.sketch(circles=[(x, y, 1.1) for x, y in HOLES]), 2, "cut", targets=["SwitchPlate"])
d.save(f"{OUT}/H3A_SwitchPlate.solidcraft")

# 2 Base stand  Z -8.8..0: floor top -7.3 = switch pins (-6.8) + 0.5 clearance, 1.5 floor
d = Doc("H3A_Base")
zf = d.plane("Z_m7_3", -7.3)
d.extrude(d.sketch(rects=[(CX, CY, PLATE_W, PLATE_H)]), -8.8, "new_body", "Base")
d.extrude(d.sketch(rects=[(CX, CY, PLATE_W - 10, PLATE_H - 10)]), -7.3, "cut", targets=["Base"])
d.extrude(d.sketch(circles=[(x, y, 0.9) for x, y in HOLES]), -6, "cut", targets=["Base"])
d.extrude(d.sketch(zf, circles=[(28.575, -28.575, 2.5), (66.675, -28.575, 2.5), (28.575, -47.625, 2.5), (66.675, -47.625, 2.5)]),
          2.2, "join", targets=["Base"])                                      # standoffs up to PCB bottom -5.1
d.extrude(d.sketch(zf, rects=[(108.275, POD_CY, 7, 12)]), 3.6, "cut", targets=["Base"])   # wire slot into the pod
d.save(f"{OUT}/H3A_Base.solidcraft")

# 3 Connector layer (PCB dummy)  Z -5.1..-3.5, MX footprint holes at every key
d = Doc("H3A_ConnectorLayer")
z = d.plane("Z_m5_1", -5.1)
d.extrude(d.sketch(z, rects=[(CX, CY, PLATE_W - 11, PLATE_H - 11)]), 1.6, "new_body", "ConnectorLayer")
d.extrude(d.sketch(z, circles=[c for x, y in KEYS for c in ((x, y, 2.05), (x - 3.81, y + 2.54, 0.8), (x + 2.54, y + 5.08, 0.8))]),
          2, "cut", targets=["ConnectorLayer"])
d.save(f"{OUT}/H3A_ConnectorLayer.solidcraft")

# 4 MCU (Pico dummy 21 x 51 x 1) lying on the pod floor  Z -7.3..-6.3, USB end at +Y
d = Doc("H3A_MCU")
d.extrude(d.sketch(d.plane("Z_m7_3", -7.3), rects=[(PICO_X, PICO_Y, 21, 51)]), 1, "new_body", "MCU")
d.save(f"{OUT}/H3A_MCU.solidcraft")

# Not generated here (made in SolidCraft, needs taper/fillet/shell): H3A_Switch (Cherry MX dummy, Z -6.8..13.1),
# H3A_Keycap_1u/_2u (tapered, dished, hollow, Z 10.0..14.7), H3A_ControllerPod (tray Z -8.8..-3.2, lid -3.2..-2.0).


print("ok")
