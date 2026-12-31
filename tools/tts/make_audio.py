import os, subprocess, sys, numpy as np  # chạy: python3 make_audio.py <thư mục ra>
from synth import *
OUT = sys.argv[1]
PICK = {"nu1": "zf_001", "nu2": "zf_003", "nam1": "zm_095"}
SPEED = {"thuong": 1.0, "cham": 0.75}

def name(text):
    return "-".join(f"{ord(c):x}" for c in text)

def clean(a):
    """Cắt khoảng lặng hai đầu, đệm 0,12 giây, chỉnh âm lượng đều nhau (không đổi cao độ, không kéo giãn)"""
    f = 240
    e = np.array([np.sqrt(np.mean(a[i:i + f] ** 2)) for i in range(0, len(a) - f, f)])
    on = np.where(e > max(e.max() * 0.03, 1e-3))[0]
    a = a[max(0, on[0] * f - 960):min(len(a), (on[-1] + 1) * f + 2400)].copy()
    a[:240] *= np.linspace(0, 1, 240); a[-240:] *= np.linspace(1, 0, 240)
    voiced = a[np.abs(a) > 0.02]
    gain = min(0.11 / np.sqrt(np.mean(voiced ** 2)), 0.89 / np.abs(a).max())
    pad = np.zeros(int(0.12 * SR), np.float32)
    return np.concatenate([pad, a * gain, pad]).astype(np.float32)

from asr import recognise
import json
strip = lambda s: "".join(c for c in s if "\u4e00" <= c <= "\u9fff")
SAME = {"们": ["们", "门"]}
TRIES = [(".", 1.0), ("", 1.0), ("!", 1.0), (".", 1.1), ("", 1.1), (",", 1.0), (".", 1.2)]

def encode(a, path, tempo=1.0):
    af = ["-af", f"atempo={tempo}"] if tempo != 1.0 else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0", *af,
                    "-codec:a", "libmp3lame", "-b:a", "64k", path], input=a.tobytes(), check=True)

from pitch import f0_track

def cut_first(text, carrier, voice, speed):
    """Âm tiết thanh 2 đọc một mình bị phẳng: đọc trong cụm ngắn rồi cắt lấy âm tiết đầu"""
    keep = TEXTS[text]; TEXTS[text] = carrier
    raw = synth(text, voice, speed)[0]; TEXTS[text] = keep
    f0 = f0_track(raw); start = end = np.where(f0 > 0)[0][0]
    while end + 1 < len(f0) and f0[end + 1] > 0: end += 1
    return clean(raw[max(0, start * 240 - 1200): end * 240 + 120])

CARRIER = {"您": ("ㄋ阴2 , ㄏㄠ3", 1.1)}

report = {}
for vn, voice in PICK.items():
    for sn in SPEED: os.makedirs(f"{OUT}/{vn}/{sn}", exist_ok=True)
    for text, spec in list(TEXTS.items()):
        first = None; chosen = None
        if text in CARRIER:
            a = cut_first(text, *CARRIER[text][:1], voice, CARRIER[text][1]); heard = {}
            for sn, tempo in SPEED.items():
                p = f"{OUT}/{vn}/{sn}/{name(text)}.mp3"; encode(a, p, tempo); heard[sn] = recognise(p)
            report[f"{vn}|{text}"] = {"ok": all(strip(h) == text for h in heard.values()), "heard": heard, "try": "cut"}
            continue
        for tail, speed in TRIES:
            TEXTS[text] = spec if spec[-1] in ".!" else f"{spec} {tail}".strip()
            a = clean(synth(text, voice, speed)[0])
            ok = True; heard = {}
            for sn, tempo in SPEED.items():
                p = f"{OUT}/{vn}/{sn}/{name(text)}.mp3"
                encode(a, p, tempo)
                heard[sn] = recognise(p)
                ok &= strip(heard[sn]) in SAME.get(text, [strip(text)])
            first = first or (a, heard)
            if ok: chosen = (tail, speed, heard); break
        if not chosen:
            a, heard = first
            for sn, tempo in SPEED.items(): encode(a, f"{OUT}/{vn}/{sn}/{name(text)}.mp3", tempo)
        TEXTS[text] = spec
        report[f"{vn}|{text}"] = {"ok": bool(chosen), "heard": (chosen[2] if chosen else first[1]), "try": (chosen[:2] if chosen else None)}
    print(vn, sum(v["ok"] for k, v in report.items() if k.startswith(vn)), "/", len(TEXTS), flush=True)
for k, v in report.items():
    if not v["ok"]: print("CHUA", k, v["heard"])
json.dump(report, open("report.json", "w"), ensure_ascii=False)
