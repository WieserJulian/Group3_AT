"""Builds the Choc V1 assemblies hardware/versions/<n>/<name>.solidcraft from hardware/assembly/H3A_Assembly_mcp.solidcraft (the MX assembly).
Each variant swaps parts for their Choc versions, can drop or add parts, and places switches/keycaps on its key grid.
A part's STEP must sit next to its design (same name, .step). Run from the project root: python software/tools/build_assembly_choc.py"""
import copy, hashlib, json, math, os, zipfile
SRC = "hardware/assembly/H3A_Assembly_mcp.solidcraft"
CAP_Z = 7.0  # keycap underside = Choc stem top (housing_top_z 4.0 + stem 3.0), see hardware/common/CK_Switch_Choc.sc
P, BIG = 19.05, 24.0
I3 = [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]

def flat(pts): return [(I3, (x, y, 0.0)) for x, y in pts]  # placement = (R, t): R column-vector rotation, t at dz = 0

H3A_1U = flat([(c * P, -r * P) for r in range(4) for c in range(6)] + [(x, -4 * P) for x in (0, P, 2 * P, 5 * P)])
H3A_2U = flat([(3.5 * P, -4 * P)])
GRID_5X4 = flat([(47.625 - 2 * BIG + c * BIG, -38.1 + 1.5 * BIG - r * BIG) for r in range(4) for c in range(5)])

# Split left-hand (version 5), the 29 H3A keys at 24 mm pitch: flat 5x4 index cluster (H3A columns 1-5) on the origin,
# pinky wing (H3A column 0: Esc/Tab/Ctrl/Enter, 2x2) and thumb wing (H3A thumb row, 2x3 with 2u Space) tilted SPLIT_DEG
# down to the sides about hinge lines x = +-SPLIT_XH on the plate top. Must match hardware/versions/5_split_left/H3A_SplitCase_L.sc.
SPLIT_DEG, SPLIT_XH, PLATE_TOP = 20.0, 68.0, 1.2
def wing(side, pts):  # side +1 = thumb (+X), -1 = pinky (-X); pts = (s along the slope from the hinge, y)
    a = math.radians(SPLIT_DEG) * side; c, s_ = math.cos(a), math.sin(a)
    R = [[c, 0.0, s_], [0.0, 1.0, 0.0], [-s_, 0.0, c]]
    out = []
    for s, y in pts:
        p = (side * s, y, -PLATE_TOP)
        out.append((R, tuple(sum(R[i][j] * p[j] for j in range(3)) + (side * SPLIT_XH, 0, PLATE_TOP)[i] for i in range(3))))
    return out
SPLIT_1U = (flat([(x, y) for y in (36, 12, -12, -36) for x in (-48, -24, 0, 24, 48)])
            + wing(-1, [(s, y) for y in (12, -12) for s in (22, 46)])         # Esc Tab / Ctrl Enter
            + wing(1, [(s, y) for y in (-36, -60) for s in (22, 46)]))        # Mirror Shift / Bksp Alt
SPLIT_2U = wing(1, [(34, -12)])                                               # Space

# Version 6, palm rest in the middle: pinky module (H3A columns 0-2) left of the rest, index module (columns 3-5)
# right of it, thumb module (H3A thumb row) under the index module. All flat, each module is its own case.
# Module centres must match hardware/versions/6_rest_thumb (case/guard outline 86 x 110, thumb 62 x 86, rest 50 x 196).
PINKY_C, INDEX_C, THUMB_C, REST_C = (-68, -12), (68, 0), (56, -98), (0, -43)
def grid(c, cols, rows): return [(c[0] + (i - (cols - 1) / 2) * BIG, c[1] + ((rows - 1) / 2 - j) * BIG) for j in range(rows) for i in range(cols)]
REST_1U = flat(grid(PINKY_C, 3, 4) + grid(INDEX_C, 3, 4) + grid((THUMB_C[0], THUMB_C[1] - 12), 2, 2))
REST_2U = flat([(THUMB_C[0], THUMB_C[1] + BIG)])                              # Space, top row of the thumb module
# Pico in the palm rest, USB (+Y) in the rest's back notch, its header pins soldered through the rest board.
# Rest board top Z -3.4 (= PalmRest/RestBoard board_top) + 2.5 header strip = Pico board bottom Z -0.9.
PICO_AT = [(I3, (0.0, 27.0, -0.9))]
REST_BOARD_AT = flat([(0, 18)])                                               # 40 x 68 board, screwed to the rest's posts

# Version 7, macro pad (left hand): 5x3, rows 0-1 full, bottom row 2u Undo (centre switch between columns 0 and 1)
# + 2 x 1u. Right column is free (no switches, plate closed, Pico under it). Must match hardware/versions/7_macro_pad (case/guard outline 134 x 86).
MACRO_1U = flat([p for p in grid((0, 0), 5, 3)[:10] if p[0] < 2 * BIG] + [(x, -BIG) for x in (0, BIG)])  # free column: no keys
MACRO_2U = flat([(-1.5 * BIG, -BIG)])

C = "hardware/common/"
BASE = {"H3A_Base": C + "H3A_Base_Choc.sc", "H3A_ConnectorLayer": C + "H3A_ConnectorLayer_Choc.sc",
        "H3A_SwitchPlate": C + "H3A_SwitchPlate_Choc.sc", "H3A_Switch": C + "CK_Switch_Choc.sc",
        "H3A_Keycap_1u": C + "CK_Keycap_1u_Choc.sc", "H3A_Keycap_2u": C + "H3A_Keycap_2u_Choc.sc"}
V = "hardware/versions/"
ONE = flat([(0, 0)])
VARIANTS = {  # name: (folder, part swaps, dropped components, added {component: (design, body, placements)}, 1u keys, 2u keys[, sub-assembly])
    "H3A_Choc_0_Base": ("0_base", BASE, (), {}, H3A_1U, H3A_2U),
    "H3A_Choc_1_Keyguard": ("1_keyguard", BASE, (), {"H3A_Keyguard": (V + "1_keyguard/H3A_Keyguard_Choc.sc", "Keyguard", ONE)},
                            H3A_1U, H3A_2U),
    "H3A_Choc_2_BigKeys5x4": ("2_bigkeys_5x4", {**BASE, "H3A_SwitchPlate": V + "2_bigkeys_5x4/H3A_SwitchPlate_5x4_Choc.sc"},
                              ("H3A_Keycap_2u",), {"H3A_Keyguard": (V + "2_bigkeys_5x4/H3A_Keyguard_5x4_Choc.sc", "Keyguard", ONE)},
                              GRID_5X4, []),
    "H3A_Choc_3_DishedCaps": ("3_dished_caps", {**BASE, "H3A_Keycap_1u": V + "3_dished_caps/H3A_Keycap_1u_Dished_Choc.sc",
                                                "H3A_Keycap_2u": V + "3_dished_caps/H3A_Keycap_2u_Dished_Choc.sc"}, (), {}, H3A_1U, H3A_2U),
    "H3A_Choc_4_OneFinger5x4": ("4_one_finger", {**BASE, "H3A_SwitchPlate": V + "2_bigkeys_5x4/H3A_SwitchPlate_5x4_Choc.sc"},
                                ("H3A_Keycap_2u",),
                                {"H3A_Keyguard": (V + "4_one_finger/H3A_Keyguard_OneFinger_5x4_Choc.sc", "Keyguard", ONE)},
                                GRID_5X4, []),
    "H3A_Choc_5_SplitLeft": ("5_split_left", {**BASE, "H3A_Keycap_2u": V + "5_split_left/CK_Keycap_2u_24_Choc.sc"},
                             ("H3A_Base", "H3A_ConnectorLayer", "H3A_SwitchPlate", "H3A_ControllerPod", "H3A_MCU"),
                             {"H3A_SplitCase_L": (V + "5_split_left/H3A_SplitCase_L.sc", "Case", ONE),
                              "H3A_Keyguard_Index": (V + "5_split_left/H3A_Keyguard_Index_5x4.sc", "Keyguard", ONE),
                              "H3A_Keyguard_Pinky": (V + "5_split_left/H3A_Keyguard_Side_2x2.sc", "Keyguard", wing(-1, [(34, 0)])),
                              "H3A_Keyguard_Thumb": (V + "5_split_left/H3A_Keyguard_Thumb_2x3.sc", "Keyguard", wing(1, [(34, -36)]))},
                             SPLIT_1U, SPLIT_2U),
    "H3A_Choc_6_RestThumb": ("6_rest_thumb", {**BASE, "H3A_Keycap_2u": V + "5_split_left/CK_Keycap_2u_24_Choc.sc"},
                             ("H3A_Base", "H3A_ConnectorLayer", "H3A_SwitchPlate", "H3A_ControllerPod", "H3A_MCU"),
                             {"H3A_ModuleCase": (V + "6_rest_thumb/H3A_ModuleCase_3x4.sc", "Case", flat([PINKY_C, INDEX_C])),
                              "H3A_ThumbCase": (V + "6_rest_thumb/H3A_ThumbCase_2x3.sc", "Case", flat([THUMB_C])),
                              "H3A_PalmRest": (V + "6_rest_thumb/H3A_PalmRest.sc", "PalmRest", flat([REST_C])),
                              "H3A_Keyguard_3x4": (V + "6_rest_thumb/H3A_Keyguard_3x4.sc", "Keyguard", flat([PINKY_C, INDEX_C])),
                              "H3A_Keyguard_Thumb": (V + "5_split_left/H3A_Keyguard_Thumb_2x3.sc", "Keyguard", flat([THUMB_C])),
                              "H3A_PCB_3x4": (V + "6_rest_thumb/H3A_PCB_3x4.sc", "PCB", flat([PINKY_C, INDEX_C])),
                              "H3A_PCB_Thumb": (V + "6_rest_thumb/H3A_PCB_Thumb_2x3.sc", "PCB", flat([THUMB_C])),
                              "H3A_Pico": (C + "H3A_Pico_RP2040.sc", "Pico", PICO_AT),
                              "H3A_RestBoard": (V + "6_rest_thumb/H3A_RestBoard.sc", "RestBoard", REST_BOARD_AT)},
                             REST_1U, REST_2U),
    "CK_Choc_7_MacroPad": ("7_macro_pad", {**BASE, "H3A_Keycap_2u": V + "5_split_left/CK_Keycap_2u_24_Choc.sc"},
                            ("H3A_Base", "H3A_ConnectorLayer", "H3A_SwitchPlate", "H3A_ControllerPod", "H3A_MCU"),
                            {"CK_MacroCase": (V + "7_macro_pad/case/CK_MacroCase_5x3.sc", "Case", ONE),
                             "CK_Keyguard_Macro": (V + "7_macro_pad/case/CK_Keyguard_Macro_5x3.sc", "Keyguard", ONE)},
                            MACRO_1U, MACRO_2U, "CK_MacroPad"),
}

def matrix(R, t, dz=0.0):  # assembly transforms are row-vector: rows 0-2 = images of the axes, row 3 = translation
    return [[R[0][i], R[1][i], R[2][i], 0.0] for i in range(3)] + [[round(t[i] + R[i][2] * dz, 4) for i in range(3)] + [1.0]]

def step_of(part):
    data = open(part.replace(".sc", ".step"), "rb").read()
    return f"blobs/{hashlib.sha256(data).hexdigest()}.step", data

def build(name, folder, swaps, drop, added, keys_1u, keys_2u, sub=None):
    zin = zipfile.ZipFile(SRC); d = json.loads(zin.read("document.json")); blobs = {}
    for link in d["links"].values(): link["path"] = link["path"].replace("../parts/", "../../parts/")
    cid = {c["name"]: c["id"] for c in d["components"]}
    for comp in drop:  # drop the component, its import feature and link
        gone = cid.pop(comp)
        d["components"] = [c for c in d["components"] if c["id"] != gone]
        d["features"] = [f for f in d["features"] if f.get("component") != gone]
        d["links"].pop(str(gone))
    for f in d["features"]:
        part = swaps.get(f["name"]) if f["type"] == "import" else None
        if not part: continue
        f["step_blob"], blobs[f["step_blob"]] = step_of(part)
        f["file"] = part.split("/")[-1]; d["links"][str(f["component"])]["path"] = os.path.relpath(part, f"hardware/versions/{folder}")
    nid = d["next_id"]; new_occ = []
    for comp, (part, body, places) in added.items():  # new component = import feature + link, like the existing parts
        c, fid = nid, nid + 1; nid += 2
        blob, blobs[blob] = step_of(part)
        d["components"].append({"id": c, "name": comp, "parent": 0})
        d["features"].append({"body_names": [body], "component": c, "components": [{"bodies": [0], "name": comp, "transform": matrix(I3, (0, 0, 0))}],
                              "file": part.split("/")[-1], "id": fid, "name": comp, "step": "", "step_blob": blob,
                              "suppressed": False, "type": "import"})
        d["links"][str(c)] = {"feature": fid, "path": os.path.relpath(part, f"hardware/versions/{folder}")}
        cid[comp] = c
        for i, (R, t) in enumerate(places, 1): new_occ.append((comp, i, R, t, 0.0))
    placed = {cid["H3A_Switch"], cid["H3A_Keycap_1u"], cid.get("H3A_Keycap_2u")}
    occ = [o for o in d["occurrences"] if o["component"] not in placed and o["component"] in {c["id"] for c in d["components"]}]
    new_occ += [("H3A_Switch", i, R, t, 0.0) for i, (R, t) in enumerate(keys_1u + keys_2u, 1)]
    new_occ += [("H3A_Keycap_1u", i, R, t, CAP_Z) for i, (R, t) in enumerate(keys_1u, 1)]
    new_occ += [("H3A_Keycap_2u", i, R, t, CAP_Z) for i, (R, t) in enumerate(keys_2u, 1)]
    for comp, i, R, t, dz in new_occ:
        occ.append({"component": cid[comp], "grounded": True, "id": nid, "name": f"{comp}:{i}", "parent": 0, "transform": matrix(R, t, dz)}); nid += 1
    if sub:  # everything goes into one sub-assembly component, placed once at the origin
        s_id = nid; nid += 2
        for c in d["components"]: c["parent"] = s_id
        for o in occ: o["parent"] = s_id
        d["components"].append({"id": s_id, "name": sub, "parent": 0})
        occ.append({"component": s_id, "grounded": True, "id": s_id + 1, "name": f"{sub}:1", "parent": 0, "transform": matrix(I3, (0, 0, 0))})
    d["occurrences"], d["next_id"], d["name"] = occ, nid, name
    if name.startswith("CK_"): d = json.loads(json.dumps(d).replace("H3A_", "CK_"))  # component names inherited from SRC
    used = {f.get("step_blob") for f in d["features"]}
    dst = f"hardware/versions/{folder}/{name}.solidcraft"
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as z:
        for n in zin.namelist():
            if n == "document.json": z.writestr(n, json.dumps(d))
            elif not n.startswith("blobs/") or n in used: z.writestr(n, zin.read(n))
        for n, b in blobs.items():
            if n not in zin.namelist(): z.writestr(n, b)
    print(f"{dst}: {len(occ)} occurrences, {len(keys_1u) + len(keys_2u)} switches")

if __name__ == "__main__":
    import sys
    for name, args in VARIANTS.items():
        if len(sys.argv) < 2 or name in sys.argv[1:]: build(name, *args)
