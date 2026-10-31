"""Minimal writer for SolidCraft .solidcraft files (format solidcraft/27), reverse-engineered
from a file saved by SolidCraft v0.16.2. Generates sketches, offset planes, extrudes, patterns."""
import json, zipfile

class Doc:
    def __init__(self, name):
        self.name = name; self.features = []; self.nid = 1; self.sketches = []
    def _add(self, f):
        f["id"] = self.nid; self.nid += 1; f.setdefault("suppressed", False); self.features.append(f); return f
    def plane(self, name, z):
        self._add({"name": name, "param_names": [], "plane": {"base": {"name": "XY", "type": "origin"},
                   "distance": str(z), "type": "offset"}, "type": "construction_plane"})
        return {"name": name, "type": "construction"}
    def sketch(self, plane=None, rects=(), circles=()):
        plane = plane or {"name": "XY", "type": "origin"}
        pts = [{"fixed": True, "id": "origin", "pos": [0.0, 0.0]}]; curves = []; cons = []
        pn = 0; ln = 0; kn = 0; cn = 0
        for (cx, cy, w, h) in rects:
            x0, x1, y0, y1 = cx - w/2, cx + w/2, cy - h/2, cy + h/2
            base = len(pts)
            for (x, y) in [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]:
                pn += 1; pts.append({"fixed": False, "id": f"p{pn}", "pos": [round(x, 6), round(y, 6)]})
            l0 = len(curves)
            for a, b in [(0, 1), (1, 2), (2, 3), (3, 0)]:
                ln += 1; curves.append({"a": base + a, "b": base + b, "construction": False, "id": f"l{ln}", "type": "line"})
            for i, t in [(0, "horizontal"), (2, "horizontal"), (1, "vertical"), (3, "vertical")]:
                kn += 1; cons.append({"id": f"k{kn}", "l": l0 + i, "type": t})
        for (cx, cy, r) in circles:
            cn += 1; pts.append({"fixed": False, "id": f"c{cn}.center", "pos": [cx, cy]})
            curves.append({"c": len(pts) - 1, "construction": False, "id": f"c{cn}", "r": r, "type": "circle"})
        counters = {}
        if kn: counters["k"] = kn
        if ln: counters["l"] = ln
        if pn: counters["p"] = pn
        if cn: counters["c"] = cn + 1
        f = self._add({"name": f"Sketch{len(self.sketches)+1}", "plane": plane, "type": "sketch",
                       "sketch": {"constraints": cons, "counters": counters, "curves": curves, "points": pts}})
        self.sketches.append(f["id"]); return f["id"]
    def extrude(self, sk, dist, op, body=None, targets=None):
        f = {"extent": {"convention": "total_distance", "direction": "positive", "distance": str(dist)},
             "name": f"Extrude{sum(1 for x in self.features if x['type']=='extrude')+1}", "operation": op,
             "param_names": [], "profiles": {"type": "all"}, "sketch": sk, "type": "extrude"}
        if body: f["body_names"] = [body]
        if targets: f["targets"] = targets
        return self._add(f)
    def pattern(self, feats=(), bodies=(), n1=1, n2=1, s1=19.05, s2=19.05):
        f = {"features": list(feats), "name": f"RectangularPattern{sum(1 for x in self.features if x['type']=='pattern')+1}",
             "param_names": [], "pattern": {"count1": str(n1), "count2": str(n2), "dir1": [1.0, 0.0, 0.0], "dir2": [0.0, -1.0, 0.0],
             "spacing1": str(s1), "spacing2": str(s2), "type": "rectangular"}, "type": "pattern"}
        if bodies: f["bodies"] = list(bodies)
        return self._add(f)
    def save(self, path):
        d = {"features": self.features, "format": "solidcraft/27", "name": self.name, "next_id": self.nid, "params": [],
             "units": "mm", "visibility": {"hidden_bodies": [], "hidden_occurrences": [], "hidden_origin": [],
             "hidden_sketches": self.sketches, "shown_sketches": []}}
        with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("document.json", json.dumps(d)); z.writestr("container.json", json.dumps({"format": "solidcraft-container/1"}))
