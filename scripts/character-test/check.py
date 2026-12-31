# BẢN THỬ. Đo lỗi trong Blender: trượt chân, chạm đất, xuyên mesh, giãn khớp. Chạy: python check.py /tmp/kq/super-chibi-test.blend /tmp/kq/clips.json
import bpy, sys, json
import numpy as np
from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); info = json.load(open(sys.argv[2])); sc = bpy.context.scene; ob = bpy.data.objects
rig = ob["SuperChibi_Rig"]; faces = [ob["face_f"], ob["face_m"]]
SETS = {"phông+jeans": ("f_top_tshirt", "f_bottom_denim", "f_shoes_sneaker", "f_back_medium"), "cardigan+váy": ("f_top_cardigan", "f_bottom_pleated", "f_shoes_loafer", "f_back_long"), "hoodie+váy": ("top_hoodie", "f_bottom_pleated", "f_shoes_sneaker", "f_back_ponytail"), "balỗ+short": ("m_top_tank", "m_bottom_shorts", "f_shoes_sneaker", "m_back_short"), "hoodie+dài": ("top_hoodie", "m_bottom_trousers", "m_shoes_campus", "m_back_wavy"), "cardigan+dài": ("m_top_cardigan", "m_bottom_trousers", "m_shoes_campus", "m_back_short")}
used = sorted({n for s in SETS.values() for n in s} | {"skin_thigh", "skin_calf", "skin_hand", "skin_arm", "skin_torso", "skin_head"})
for o in sc.objects:
    if o.type == "MESH": o.hide_viewport = o.name not in used
tri = {}
def tris(n):
    if n not in tri: m = ob[n].data; m.calc_loop_triangles(); tri[n] = np.array([t.vertices[:] for t in m.loop_triangles])
    return tri[n]
def points():
    dg = bpy.context.evaluated_depsgraph_get(); out = {}
    for n in used: m = ob[n].evaluated_get(dg).data; a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get("co", a); out[n] = a.reshape(-1, 3)
    return out
def sign(tree, P, far=0.08):  # >0: nằm ngoài, <0: chìm bên trong
    r = np.full(len(P), far)
    for i, p in enumerate(P):
        co, no, _, d = tree.find_nearest(p, far)
        if co is not None: r[i] = d if (np.array(p) - co).dot(no) > 0 else -d
    return r
def really(tree, P):  # đếm số lần tia cắt mặt để chắc chắn điểm nằm ngoài
    out = 0
    for w in ((0.31, 0.2, 0.93), (-0.7, 0.55, 0.45), (0.2, -0.95, 0.25)):
        w = np.array(w) / np.linalg.norm(w); q = np.array(P, float); n = 0
        while n < 40:
            hit = tree.ray_cast(q.tolist(), w.tolist())
            if hit[0] is None: break
            q = np.array(hit[0]) + w * 1e-5; n += 1
        out += n % 2 == 0
    return out >= 2
def pick(name):
    for owner in [rig, *[f.data.shape_keys for f in faces]]:
        for t in owner.animation_data.nla_tracks: t.mute = t.name != name
rig.data.pose_position = "REST"; bpy.context.view_layer.update(); rest = points(); rig.data.pose_position = "POSE"
tree = lambda P, n: BVHTree.FromPolygons(P[n].tolist(), tris(n).tolist())
rt = {n: tree(rest, n) for n in used if "top" in n or "bottom" in n}
def covered(inner, outer): return np.where(sign(rt[outer], rest[inner]) < -0.004)[0]  # điểm vốn được che kín lúc nghỉ
pairs = {}
for s, (top, bottom, shoes, hair) in SETS.items():
    l = [("quần/váy lòi khỏi áo", bottom, top, 1)] + ([("đùi lòi khỏi váy", "skin_thigh", bottom, 1)] if "pleated" in bottom else [])
    l += [("tóc chìm vào áo", hair, top, -1), ("tay chìm vào áo", "skin_hand", top, -1), ("tay chìm vào quần/váy", "skin_hand", bottom, -1)]
    if "tshirt" in top: l.append(("cánh tay lòi khỏi áo", "skin_arm", top, 1))
    for what, a, b, way in l:
        if (a, b) not in pairs: pairs[(a, b)] = (what, way, (lambda k: k[rest[a][k][:, 2] < 0.5 * 0.65] if a == "skin_thigh" else k)(covered(a, b)) if way > 0 else np.where(sign(rt[b], rest[a]) > 0.002)[0])
print("lúc nghỉ đã che / đủ điểm:", {f"{a}>{b}": len(p[2]) for (a, b), p in pairs.items()}, flush=True)
def edges(n): t = tris(n); return np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0)
E = {n: edges(n) for n in ("skin_arm", "skin_calf", "top_hoodie", "m_bottom_trousers", "f_top_tshirt")}; length = lambda P, n: np.linalg.norm(P[n][E[n][:, 0]] - P[n][E[n][:, 1]], axis=1); L0 = {n: length(rest, n) for n in E}
report = {}
for clip, c in info.items():
    pick(clip); last = round(c["seconds"] * 60); worst = {}; low = {}; slide = {}; stretch = {}; count = 10 if last < 60 else 12
    for f in np.linspace(0, last - 1, count).round().astype(int):
        sc.frame_set(int(f)); P = points(); T = {n: tree(P, n) for n in rt}
        for (a, b), (what, way, idx) in pairs.items():
            if not len(idx): continue
            d = sign(T[b], P[a][idx]) * way
            for i in np.where((d > 0.003) & (d < 0.079))[0]:
                if really(T[b], P[a][idx[i]]) != (way > 0): d[i] = 0
            k = d[d < 0.079]
            m = max(0, float(k.max())) if len(k) else 0; n = int((d > 0.003).sum()) if way > 0 else int((d > 0.003).sum()); w = worst.setdefault(f"{what}: {a} / {b}", [0, 0, 0])
            if m > w[0]: w[:] = [m, n, int(f)]
        for n in E: r = length(P, n) / np.maximum(L0[n], 1e-4); r = r[L0[n] > 0.004]; v = stretch.setdefault(n, [1, 1]); v[0] = max(v[0], float(np.percentile(r, 99.5))); v[1] = min(v[1], float(np.percentile(r, 0.5)))
    prev = None
    for f in range(last):  # bàn chân: mọi khung hình
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); m = ob["f_shoes_sneaker"].evaluated_get(dg).data; a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get("co", a); a = a.reshape(-1, 3)
        for s, side in (("L", a[:, 0] > 0), ("R", a[:, 0] < 0)):
            z = a[side][:, 2]; low.setdefault(s, []).append(float(z.min()))
            p = ((f / 60) / c["seconds"] + (0.5 if s == "R" else 0)) % 1
            if c.get("stance") and not 0.03 < p < c["stance"] - 0.03: continue
            if c.get("off") and c["off"] - 0.05 < f / 60 < c["land"] + 0.05: continue
            if prev is not None: q = prev[side]; near = (q[:, 2] < 0.004) & (z < 0.004); 
            if prev is not None and near.sum() > 3: d = a[side][near][:, :2] - q[near][:, :2]; d[:, 1] -= c["speed"] / 60; slide.setdefault(s, []).append(float(np.median(np.linalg.norm(d, axis=1))) * 60)
        prev = a
    print(f"\n== {clip}: chân thấp nhất {min(min(v) for v in low.values())*1000:.1f} mm; trượt trung vị {np.median(sum(slide.values(), []))*1000:.1f} mm/s, lớn nhất {max(max(v) for v in slide.values())*1000:.1f} mm/s (tốc độ {c['speed']*1000:.0f})")
    print("  giãn/nén khớp:", {k: [round(x, 2) for x in v] for k, v in stretch.items()})
    for k, w in sorted(worst.items(), key=lambda i: -i[1][0]):
        if w[0] > 0.003: print(f"  {k}: {w[0]*1000:.0f} mm, {w[1]} điểm, khung {w[2]}")
