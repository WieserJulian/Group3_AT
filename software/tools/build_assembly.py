"""Builds hardware/assembly/H3A_Assembly.solidcraft from software/tools/insert_test.solidcraft (one Insert Design per part,
made in SolidCraft) by adding occurrences of the switch and keycaps at every key centre."""
import json, zipfile, sys, copy
SRC, DST = sys.argv[1], sys.argv[2]
zin = zipfile.ZipFile(SRC); d = json.loads(zin.read("document.json"))
P = 19.05
KEYS_1U = [(c * P, -r * P) for r in range(4) for c in range(6)] + [(x, -76.2) for x in (0, 19.05, 38.1, 95.25)]
SPACE = (66.675, -76.2)
ALL = KEYS_1U[:24] + [(0, -76.2), (19.05, -76.2), (38.1, -76.2), SPACE, (95.25, -76.2)]
T = lambda x, y: [[1.0, 0.0, 0.0, 0.0], [0.0, 1.0, 0.0, 0.0], [0.0, 0.0, 1.0, 0.0], [round(x, 4), round(y, 4), 0.0, 1.0]]
comp = {c["name"]: c["id"] for c in d["components"]}
occ = [o for o in d["occurrences"] if o["component"] not in (comp["H3A_Switch"], comp["H3A_Keycap_1u"], comp["H3A_Keycap_2u"])]
for o in occ: o["grounded"] = True          # base, connector layer, MCU, plate fixed in place
nid = d["next_id"]
def add(cname, i, x, y):
    global nid
    occ.append({"component": comp[cname], "grounded": True, "id": nid, "name": f"{cname}:{i}", "parent": 0, "transform": T(x, y)}); nid += 1
for i, (x, y) in enumerate(ALL, 1): add("H3A_Switch", i, x, y)
for i, (x, y) in enumerate(KEYS_1U, 1): add("H3A_Keycap_1u", i, x, y)
add("H3A_Keycap_2u", 1, *SPACE)
d["occurrences"] = occ; d["next_id"] = nid; d["name"] = "H3A_Assembly"
with zipfile.ZipFile(DST, "w", zipfile.ZIP_DEFLATED) as z:
    for n in zin.namelist():
        z.writestr(n, json.dumps(d) if n == "document.json" else zin.read(n))
print(len(occ), "occurrences")
