# BẢN THỬ. Chuyển động của Super Chibi, tính theo hệ trục glTF: x = tay trái nhân vật, y = lên, z = ra trước.
# Bàn chân đặt trước, chân tính ngược theo bàn chân (IK) nên không trượt; tóc, váy, gấu áo là lò xo chạy theo cơ thể.
import numpy as np
from math import pi, cos, sin

S = 1.56 / 2.4  # đơn vị model gốc -> mét
FPS = 60
v3 = lambda *a: np.array(a, float)

def rx(a): c, s = cos(a), sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = cos(a), sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = cos(a), sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def euler(e): return rx(e[0]) @ ry(e[1]) @ rz(e[2])
def unit(a): return a / (np.linalg.norm(a) or 1)
def turn(a, b):  # phép xoay ngắn nhất đưa a về b
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c + 1e-9)
def ease(a, b, t): t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t)
def keys(t, *k):  # nối mềm qua các mốc (thời điểm, giá trị)
    if t <= k[0][0]: return k[0][1]
    for (a, x), (b, y) in zip(k, k[1:]):
        if t <= b: return x + (y - x) * ease(a, b, t)
    return k[-1][1]

SPRING = {  # xương: (hướng tới đầu mút, độ cứng, độ hãm)
    **{f"hair{i}": (v3(0, -0.3, 0), 130 - 25 * i, 9) for i in (1, 2, 3)},
    "tail1": (v3(0, -0.2, -0.24), 150, 9), "tail2": (v3(0, -0.3, -0.01), 95, 7), "tail3": (v3(0, -0.28, 0.05), 75, 6),
    **{f"lock{s}": (v3(0, -0.42, -0.06), 110, 8) for s in "LR"},
    **{f"skirt{k}": (v3(0.17 * sin(k * pi / 4), -0.3, 0.15 * cos(k * pi / 4)), 190, 11) for k in range(8)},
    **{f"hem{k}": (v3(0.05 * sin(k * pi / 4), -0.25, 0.05 * cos(k * pi / 4)), 330, 15) for k in range(8)},
}

LIMIT = {"hair": 0.4, "tail": 0.8, "lock": 0.38, "skirt": 0.75, "hem": 0.33}  # góc lệch tối đa

class Rig:
    def __init__(self, names, parents, rest):
        self.names, self.parents, self.rest = names, parents, {n: np.array(p) / S for n, p in rest.items()}
        r = self.rest; long = np.linalg.norm(r["footL"] - r["legL"]) / 0.4945; self.tall = long > 1.2  # tall: bản tỉ lệ mới, chân dài hơn
        self.grow = {"Idle": long, "Walking": long, "Running": long * (0.94 if self.tall else 1), "Jump": 1.3 if self.tall else 1, "Talking": long}; self.pace = {n: 1 if n in ("Idle", "Talking") else g ** 0.5 for n, g in self.grow.items()}; self.g = 1
        h = 0.66 if self.tall else 1; self.way = {n: (w * h if n.startswith(("hair", "tail", "lock")) else w * v3(1.12, 1.5, 1.12) if self.tall and n.startswith("skirt") else w) for n, (w, _, _) in SPRING.items()}; self.thigh = {s: r["shin" + s] - r["leg" + s] for s in "LR"}; self.shin = {s: r["foot" + s] - r["shin" + s] for s in "LR"}

    def solve(self, pose):  # -> {xương: (R thế giới, vị trí)} trước khi thêm lò xo
        r, out = self.rest, {}
        for n in self.names:
            p = self.parents[n]
            if n[:-1] in ("leg", "shin", "foot", "toe") or n in SPRING: continue
            local = euler(pose.get(n, (0, 0, 0)));
            if self.tall and n[:-1] == "arm": local = rz(0.1 if n == "armL" else -0.1) @ local  # tay dài hơn nên dang thêm một chút để không chạm gấu áo
            move = np.array(pose.get("@" + n, (0, 0, 0)), float) * ((0.7 if self.tall else 1, self.g, self.g) if n == "hips" else 1)
            if p is None: out[n] = (local, r[n] + move)
            else: P = out[p]; out[n] = (P[0] @ local, P[1] + P[0] @ (r[n] - r[p] + move))
        for s in "LR":
            f = pose["foot" + s]; ankle, F = self.ankle(s, f); H = out["hips"]; hip = H[1] + H[0] @ (r["leg" + s] - r["hips"])
            a, b = np.linalg.norm(self.thigh[s]), np.linalg.norm(self.shin[s]); to = ankle - hip; full = np.linalg.norm(to); d = min(full, (a + b) * 0.9995); to = unit(to)
            self.short = max(getattr(self, "short", 0), full - d)
            ahead = unit(ry(f.get("yaw", 0)) @ v3((1 if s == "L" else -1) * f.get("out", 0.06), 0, 1)); axis = unit(np.cross(to, ahead)); bend = unit(np.cross(axis, to)); c = (a * a + d * d - b * b) / (2 * a * d)
            knee = hip + a * (c * to + (max(0, 1 - c * c) ** 0.5) * bend); foot = hip + to * d
            frame = lambda way: np.stack([unit(way), np.cross(axis, unit(way)), axis], 1)
            restaxis = lambda way: (lambda w, x: np.stack([w, np.cross(x, w), x], 1))(unit(way), unit(np.cross(unit(way), unit(v3(0, 0, 1)))))
            T = frame(knee - hip) @ restaxis(self.thigh[s]).T; K = frame(foot - knee) @ restaxis(self.shin[s]).T
            out["leg" + s] = (T, hip); out["shin" + s] = (K, knee); out["foot" + s] = (F, foot); out["toe" + s] = (F @ rx(f.get("toe", 0)), foot + F @ (r["toe" + s] - r["foot" + s]))
        return out

    def ankle(self, s, f):
        k = 1 if s == "L" else -1; A = self.rest["foot" + s]; pitch = f.get("pitch", 0); pivot = v3(A[0], 0, 0.15 if pitch > 0 else -0.07); wide = f.get("x", 0.2)
        if self.tall: pivot[2] = 0.184 if pitch > 0 else -0.098; wide = A[0] * k * (wide / 0.2) ** 0.4
        R = ry(f.get("yaw", 0)) @ rx(pitch)
        return pivot + R @ (A - pivot) + v3(k * wide - A[0], f.get("lift", 0) * self.g, f.get("z", 0) * self.g), R

    def follow(self, frames, loop, wind=0.0, rounds=3):  # chạy lò xo; động tác lặp thì chạy vài vòng rồi lấy vòng cuối cho liền mạch
        seq = (frames * rounds) if loop else [frames[0]] * 60 + frames; state = {}; order = list(SPRING); result = []; sub = 6; dt = 1 / FPS / sub
        for F in seq:
            out = dict(F)
            for n, (_, k, c) in SPRING.items():
                way = self.way[n]
                p = self.parents[n]; Rp, Pp = out[p]; at = Pp + Rp @ (self.rest[n] - self.rest[p]); goal = at + Rp @ way; L = np.linalg.norm(way)
                x, v, g0, a0 = state.get(n, (goal, v3(0, 0, 0), goal, at))
                for i in range(1, sub + 1):
                    w = i / sub; g = g0 + (goal - g0) * w; a = a0 + (at - a0) * w; gust = v3(0, 0, -wind) * (1 + 0.25 * sin(len(result) * 0.21 + order.index(n) % 7))
                    v = v + (k * (g - x) - c * (v - (goal - g0) * FPS * 0.35) + gust) * dt; y = a + unit(x + v * dt - a) * L; v = (y - x) / dt; x = y
                near, far = unit(Rp @ way), unit(x - at); lean = np.arccos(np.clip(near @ far, -1, 1)); most = next(v for k0, v in LIMIT.items() if n.startswith(k0))
                if lean > most: x = at + L * (unit(near * cos(most) + unit(far - near * (near @ far)) * sin(most)))
                if n.startswith(("skirt", "hem")): x = self.clear(out, n, at, x, L)
                if n.startswith("hair"):  # tóc sau không chui vào gáy
                    q = Rp.T @ (x - at); q[2] = min(q[2], way[2] + 0.02); x = at + Rp @ (unit(q) * L); cR, cP = out["chest"]; q = cR.T @ (x - cP) + self.rest["chest"]
                    top, back = (1.62, -0.3) if self.tall else (1.22, -0.35)
                    if q[1] < top and q[2] > back: q[2] = back; x = at + unit(cR @ (q - self.rest["chest"]) + cP - at) * L
                state[n] = (x, v, goal, at); out[n] = (turn(Rp @ way, x - at) @ Rp, at)
            result.append(out)
        return result[-len(frames):]

    def clear(self, out, n, at, x, L):  # đẩy váy và gấu áo ra khỏi đùi
        fat = (1.48 if n.startswith("skirt") else 1.24) if self.tall else 1; push = unit(out["hips"][0] @ (SPRING[n][0] * v3(1, 0, 1))); wide = (0.15, 0.175, 0.19) if n.startswith("skirt") else (0.16, 0.19, 0.2)
        for _ in range(14):
            deep = 0
            for s in "LR":
                a, b = out["leg" + s][1], out["shin" + s][1]; ab = b - a
                for f, rad in zip((0.35, 0.7, 1.0), wide): q = at + (x - at) * f; t = min(1.2, max(0, (q - a) @ ab / (ab @ ab))); deep = max(deep, rad * fat - np.linalg.norm(q - a - ab * t))
            if deep <= 0.001: break
            x = at + unit(x + push * deep * 0.8 - at) * L
        return x

# ---------- Động tác ----------
def blink(t, *when): return max(keys(t, (w - 0.07, 0), (w, 1), (w + 0.03, 1), (w + 0.13, 0)) for w in when)
def face(**k): return {"blink": 0, "aa": 0, "ee": 0, "oo": 0, **k}

def idle(t, T=5.0):
    b = sin(2 * pi * 2 * t / T); sway = sin(2 * pi * t / T); look = keys(t, (0.6, 0), (1.3, 0.2), (2.2, 0.2), (3.0, -0.12), (3.9, -0.12), (4.7, 0))
    return {"@hips": (0.016 * sway, -0.012 + 0.003 * b, 0), "hips": (0, 0.02 * sway, -0.012 * sway), "spine": (0.012 - 0.012 * b, 0, 0.018 * sway), "chest": (-0.025 * b, 0.02 * sway, 0), "@chest": (0, 0.006 * b, 0.004 * b),
        "neck": (0.012 * b, look * 0.35, 0), "head": (0.02 + 0.012 * b, look * 0.65, 0.03 * sway), "armL": (0.03 + 0.02 * b, 0, -0.03 + 0.035 * b), "armR": (0.03 + 0.02 * b, 0, 0.03 - 0.035 * b), "foreL": (-0.22 - 0.02 * b, 0, 0), "foreR": (-0.22 - 0.02 * b, 0, 0), "handL": (-0.05, 0, 0.06), "handR": (-0.05, 0, -0.06),
        "footL": dict(x=0.17, yaw=0.12), "footR": dict(x=0.17, yaw=-0.12), "face": face(blink=blink(t, 1.15, 3.35, 3.65))}

GAIT = {"walk": dict(T=0.8, stance=0.62, travel=0.4), "run": dict(T=0.5, stance=0.38, travel=0.46)}
def speed(g, rig, seconds): return GAIT[g]["travel"] * rig.g * S / (GAIT[g]["stance"] * seconds)

def step(p, g, run):  # một bàn chân trong một chu kỳ, p = 0 lúc chạm đất
    p %= 1; st, tr = g["stance"], g["travel"]
    if p < st:
        z = tr / 2 - tr * p / st
        pitch = keys(p, (0, -0.02), (0.06, 0), (0.17, 0), (st, 0.75)) if run else keys(p, (0, -0.3), (0.09, 0), (0.33, 0), (st, 0.62)); lift = 0
    else:
        s = (p - st) / (1 - st); m = -tr / st * (1 - st); h1, h2, h3, h4 = 2 * s**3 - 3 * s**2 + 1, s**3 - 2 * s**2 + s, -2 * s**3 + 3 * s**2, s**3 - s**2; z = -tr / 2 * h1 + m * h2 + tr / 2 * h3 + m * h4
        pitch = keys(s, (0, 0.75), (0.32, 1.15), (0.8, 0.12), (1, -0.02)) if run else keys(s, (0, 0.62), (0.2, 0.62), (0.72, -0.16), (1, -0.3)); lift = (0.17 if run else 0.045) * sin(pi * s ** 0.85) ** (1.3 if run else 1.5)
    on = 1 if p < st else 1 - ease(0, 0.35, (p - st) / (1 - st)); return dict(x=0.13 if run else 0.15, z=z, pitch=pitch, lift=lift, toe=-max(0, pitch) * on, out=0.05)

def walk(t):
    g = GAIT["walk"]; p = t / g["T"]; w = 2 * pi; mid = 0.31; c = cos(w * p); side = cos(w * (p - mid)); up = cos(2 * w * (p - mid))
    a = 0.4 * cos(w * (p - 0.03)); lag = 0.1 * cos(w * (p - 0.12))
    return {"@hips": (0.028 * side, -0.04 + 0.014 * up, 0), "hips": (0.02, -0.12 * c, 0.035 * side), "spine": (0.02, 0.08 * c, -0.03 * side), "chest": (0.0 + 0.01 * up, 0.13 * c, -0.02 * side), "neck": (0, -0.05 * c, 0.01 * side), "head": (-0.01 + 0.018 * cos(2 * w * (p - mid - 0.08)), -0.04 * c, 0.015 * cos(w * (p - mid - 0.1))),
        "armL": (a, 0, -0.01), "armR": (-a, 0, 0.01), "foreL": (-0.35 + 0.16 * cos(w * (p - 0.1)), 0, 0), "foreR": (-0.35 - 0.16 * cos(w * (p - 0.1)), 0, 0), "handL": (lag, 0, 0.05), "handR": (-lag, 0, -0.05),
        "footL": step(p, g, False), "footR": step(p + 0.5, g, False), "face": face(blink=0)}

def run(t):
    g = GAIT["run"]; p = t / g["T"]; w = 2 * pi; mid = g["stance"] / 2; c = cos(w * (p - 0.02)); side = cos(w * (p - mid)); low = cos(2 * w * (p - mid - 0.01))
    a = 0.72 * cos(w * (p - 0.02)); lag = 0.14 * cos(w * (p - 0.12))
    return {"@hips": (0.014 * side, -0.045 - 0.034 * low, 0.02), "hips": (0.1, -0.16 * c, 0.03 * side), "spine": (0.08, 0.12 * c, -0.02 * side), "chest": (0.06 + 0.02 * low, 0.2 * c, -0.02 * side), "neck": (-0.08, -0.08 * c, 0), "head": (-0.12 - 0.03 * cos(2 * w * (p - mid - 0.1)), -0.07 * c, 0.012 * side),
        "armL": (a - 0.05, 0, 0.08), "armR": (-a - 0.05, 0, -0.08), "foreL": (-1.25 + 0.2 * c, 0, 0), "foreR": (-1.25 - 0.2 * c, 0, 0), "handL": (lag, 0, 0.03), "handR": (-lag, 0, -0.1),
        "footL": step(p, g, True), "footR": step(p + 0.5, g, True), "face": face(blink=0)}

JUMP = dict(T=1.8, off=0.5, land=0.94, high=0.34)
def jump(t):
    o, l, h = JUMP["off"], JUMP["land"], JUMP["high"]; v0 = 4 * h / (l - o); air = o <= t <= l; s = (t - o) / (l - o)
    if t < o: y = keys(t, (0.05, -0.012), (0.36, -0.17)) if t < 0.38 else -0.17 + 0.19 * ((t - 0.38) / (o - 0.38)) ** 1.8
    elif air: y = 0.02 + 4 * h * s * (1 - s)
    else:
        q = t - l; y = 0.02 - 0.18 * (1 - (1 - min(1, q / 0.13)) ** 2) if q < 0.13 else keys(q, (0.13, -0.16), (0.17, -0.16), (0.52, -0.004), (0.7, -0.012))
    lift = 4 * h * s * (1 - s) + 0.1 * sin(pi * s) ** 2 if air else 0
    pitch = keys(t, (0.38, 0), (o, 0.62), (o + 0.12, 0.6), (l - 0.06, 0.06), (l + 0.03, 0)); foot = lambda k: dict(x=keys(t, (0.05, 0.17), (0.3, 0.18), (o, 0.18), (l, 0.2), (1.3, 0.2), (1.6, 0.17)), yaw=0.12 * k, pitch=pitch, lift=lift, toe=-pitch * (1 - ease(o, o + 0.1, t)), z=(0.04 if k > 0 else -0.02) * (sin(pi * s) if air else 0))
    bend = keys(t, (0.05, 0), (0.36, 1), (o, -0.15), (l - 0.05, 0.1), (l + 0.14, 0.9), (l + 0.55, 0)); arm = keys(t, (0.05, 0.03), (0.34, 0.75), (o + 0.02, -1.25), (l - 0.1, -0.7), (l + 0.15, 0.15), (l + 0.5, 0.03)); wide = keys(t, (0.05, 0.03), (0.3, 0.0), (o + 0.1, -0.25), (l, -0.35), (l + 0.2, -0.05), (l + 0.55, 0.03)); el = keys(t, (0.05, -0.22), (0.34, -0.5), (o, -0.35), (l, -0.45), (l + 0.15, -0.6), (l + 0.55, -0.22))
    return {"@hips": (0, y, -0.05 * max(0, bend)), "hips": (0.26 * bend, 0, 0), "spine": (0.16 * bend, 0, 0), "chest": (0.12 * bend, 0, 0), "neck": (-0.12 * bend, 0, 0), "head": (0.02 - 0.24 * bend, 0, 0), "armL": (arm, 0, -wide), "armR": (arm, 0, wide), "foreL": (el, 0, 0), "foreR": (el, 0, 0), "handL": (-0.05, 0, 0.06), "handR": (-0.05, 0, -0.06),
        "footL": foot(1), "footR": foot(-1), "face": face(blink=blink(t, 1.45), aa=0.55 * keys(t, (0.42, 0), (0.55, 1), (0.85, 1), (1.05, 0)))}

# 你好！我是留学生，你呢？ (thời điểm, khẩu hình, độ mở)
SAY = [(0.25, "ee", 0.8), (0.52, "aa", 1), (0.7, "oo", 0.5), (1.15, "oo", 0.9), (1.32, "aa", 0.45), (1.5, "ee", 0.55), (1.78, "ee", 0.4), (1.92, "oo", 0.8), (2.12, "oo", 1), (2.28, "ee", 0.7), (2.5, "aa", 0.6), (3.0, "ee", 0.75), (3.25, "aa", 0.7)]
def talk(t, T=4.5):
    p = idle(t, T); on = keys(t, (0.1, 0), (0.5, 1), (0.8, 0.75), (1.1, 1), (2.6, 0.8), (3.0, 1), (3.5, 0.9), (4.2, 0)); beat = sum(a * np.exp(-((t - m) / 0.13) ** 2) for m, _, a in SAY)
    mouth = {k: min(1, sum(a * np.exp(-((t - m) / 0.075) ** 2) for m, s, a in SAY if s == k)) for k in ("aa", "ee", "oo")}; ask = keys(t, (2.75, 0), (3.1, 1), (3.7, 1), (4.3, 0))
    p.update({"head": (0.02 + 0.06 * beat * (1 - ask) - 0.03 * ask, 0.05 * sin(2 * pi * t / T), 0.03 * sin(2 * pi * 2 * t / T) + 0.13 * ask), "neck": (0.02 * beat, 0, 0.04 * ask), "armR": (0.03 - on * (0.5 + 0.1 * beat), 0, 0.03), "foreR": (-0.22 - on * (0.95 + 0.22 * beat), 0, -0.2 * on), "handR": (-0.05 - 0.25 * on * beat, 0, -0.06 - 0.2 * on),
        "armL": (0.03 - 0.35 * ask, 0, -0.03), "foreL": (-0.22 - 0.85 * ask, 0, 0.15 * ask), "chest": (-0.015 + 0.02 * beat, -0.05 * on, 0), "face": face(blink=blink(t, 0.95, 2.75, 4.1), **mouth)}); return p

CLIPS = {"Idle": (idle, 5.0, True, 0), "Walking": (walk, GAIT["walk"]["T"], True, 2.0), "Running": (run, GAIT["run"]["T"], True, 7.0), "Jump": (jump, JUMP["T"], False, 0), "Talking": (talk, 4.5, True, 0)}
def bake(rig, name):
    f, T, loop, wind = CLIPS[name]; k = rig.pace[name]; rig.g = rig.grow[name]; n = round(T * k * FPS); poses = [f(i * T / n) for i in range(n)]; rig.short = 0; frames = rig.follow([rig.solve(p) for p in poses], loop, wind, 8 if n < 60 else 2)
    if loop: frames.append(frames[0]); poses.append(poses[0])
    return frames, [p["face"] for p in poses], rig.short * S
