"""Builds the Choc V1 assemblies in assembly/choc/ from assembly/H3A_Assembly_mcp.solidcraft (the MX assembly).
Each variant swaps parts for their Choc versions (STEP in export/choc, designs in parts/choc and parts/keycaps),
optionally adds a keyguard, and places switches/keycaps on its key grid.
Run from the project root: python tools/build_assembly_choc.py"""
import copy, hashlib, json, zipfile
SRC = "assembly/H3A_Assembly_mcp.solidcraft"
CAP_Z = 7.0  # keycap underside = Choc stem top (housing_top_z 4.0 + stem 3.0), see parts/choc/H3A_Switch_Choc.sc
P, BIG = 19.05, 24.0
H3A_1U = [(c * P, -r * P) for r in range(4) for c in range(6)] + [(x, -4 * P) for x in (0, P, 2 * P, 5 * P)]
H3A_2U = (3.5 * P, -4 * P)
GRID_5X4 = [(47.625 - 2 * BIG + c * BIG, -38.1 + 1.5 * BIG - r * BIG) for r in range(4) for c in range(5)]

BASE = {"H3A_Base": "choc/H3A_Base_Choc.sc", "H3A_ConnectorLayer": "choc/H3A_ConnectorLayer_Choc.sc",
        "H3A_SwitchPlate": "choc/H3A_SwitchPlate_Choc.sc", "H3A_Switch": "choc/H3A_Switch_Choc.sc",
        "H3A_Keycap_1u": "keycaps/H3A_Keycap_1u_Choc.sc", "H3A_Keycap_2u": "keycaps/H3A_Keycap_2u_Choc.sc"}
VARIANTS = {  # name: (part swaps, added parts {component: (design, body)}, 1u keys, 2u key or None)
    "H3A_Choc_0_Base": (BASE, {}, H3A_1U, H3A_2U),
    "H3A_Choc_1_Keyguard": (BASE, {"H3A_Keyguard": ("choc/H3A_Keyguard_Choc.sc", "Keyguard")}, H3A_1U, H3A_2U),
    "H3A_Choc_2_BigKeys5x4": ({**BASE, "H3A_SwitchPlate": "choc/H3A_SwitchPlate_5x4_Choc.sc"},
                              {"H3A_Keyguard": ("choc/H3A_Keyguard_5x4_Choc.sc", "Keyguard")}, GRID_5X4, None),
    "H3A_Choc_3_DishedCaps": ({**BASE, "H3A_Keycap_1u": "keycaps/H3A_Keycap_1u_Dished_Choc.sc",
                               "H3A_Keycap_2u": "keycaps/H3A_Keycap_2u_Dished_Choc.sc"}, {}, H3A_1U, H3A_2U),
}
I4 = [[1.0, 0.0, 0.0, 0.0], [0.0, 1.0, 0.0, 0.0], [0.0, 0.0, 1.0, 0.0], [0.0, 0.0, 0.0, 1.0]]

def step_of(part):
    data = open(f"export/choc/{part.split('/')[-1].replace('.sc', '.step')}", "rb").read()
    return f"blobs/{hashlib.sha256(data).hexdigest()}.step", data

def build(name, swaps, added, keys_1u, key_2u):
    zin = zipfile.ZipFile(SRC); d = json.loads(zin.read("document.json")); blobs = {}
    for link in d["links"].values(): link["path"] = link["path"].replace("../parts/", "../../parts/")
    cid = {c["name"]: c["id"] for c in d["components"]}
    if key_2u is None:  # drop the space key component entirely
        gone = cid.pop("H3A_Keycap_2u")
        d["components"] = [c for c in d["components"] if c["id"] != gone]
        d["features"] = [f for f in d["features"] if f.get("component") != gone]
        d["links"].pop(str(gone))
    for f in d["features"]:
        part = swaps.get(f["name"]) if f["type"] == "import" else None
        if not part: continue
        f["step_blob"], blobs[f["step_blob"]] = step_of(part)
        f["file"] = part.split("/")[-1]; d["links"][str(f["component"])]["path"] = f"../../parts/{part}"
    nid = d["next_id"]
    for comp, (part, body) in added.items():  # new component = import feature + link, like the existing parts
        c, o, fid = nid, nid + 1, nid + 2; nid += 3
        blob, blobs[blob] = step_of(part)
        d["components"].append({"id": c, "name": comp, "parent": 0})
        d["features"].append({"body_names": [body], "component": c, "components": [{"bodies": [0], "name": comp, "transform": I4}],
                              "file": part.split("/")[-1], "id": fid, "name": comp, "step": "", "step_blob": blob,
                              "suppressed": False, "type": "import"})
        d["links"][str(c)] = {"feature": fid, "path": f"../../parts/{part}"}
        d["occurrences"].append({"component": c, "grounded": True, "id": o, "name": f"{comp}:1", "parent": 0, "transform": I4})
    placed = {cid["H3A_Switch"], cid["H3A_Keycap_1u"], cid.get("H3A_Keycap_2u")}
    occ = [o for o in d["occurrences"] if o["component"] not in placed and o["component"] in {c["id"] for c in d["components"]}]
    def add(comp, i, x, y, z):
        nonlocal nid
        t = copy.deepcopy(I4); t[3] = [round(x, 4), round(y, 4), z, 1.0]
        occ.append({"component": cid[comp], "grounded": True, "id": nid, "name": f"{comp}:{i}", "parent": 0, "transform": t}); nid += 1
    switches = keys_1u + ([key_2u] if key_2u else [])
    for i, (x, y) in enumerate(switches, 1): add("H3A_Switch", i, x, y, 0.0)
    for i, (x, y) in enumerate(keys_1u, 1): add("H3A_Keycap_1u", i, x, y, CAP_Z)
    if key_2u: add("H3A_Keycap_2u", 1, *key_2u, CAP_Z)
    d["occurrences"], d["next_id"], d["name"] = occ, nid, name
    used = {f.get("step_blob") for f in d["features"]}
    dst = f"assembly/choc/{name}.solidcraft"
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as z:
        for n in zin.namelist():
            if n == "document.json": z.writestr(n, json.dumps(d))
            elif not n.startswith("blobs/") or n in used: z.writestr(n, zin.read(n))
        for n, b in blobs.items():
            if n not in zin.namelist(): z.writestr(n, b)
    print(f"{dst}: {len(occ)} occurrences, {len(switches)} switches")

for name, args in VARIANTS.items(): build(name, *args)
