import glob, os, subprocess, sys, numpy as np, onnxruntime as ort
D = os.environ["ASR_DIR"].rstrip("/") + "/"
sess = ort.InferenceSession(D + "model.int8.onnx", providers=["CPUExecutionProvider"])
M = sess.get_modelmeta().custom_metadata_map
toks = [l.rstrip("\n").rsplit(" ", 1)[0] for l in open(D + "tokens.txt", encoding="utf8")]
neg = np.array([float(x) for x in M["neg_mean"].split(",")], np.float32)
inv = np.array([float(x) for x in M["inv_stddev"].split(",")], np.float32)
L, S = int(M["lfr_window_size"]), int(M["lfr_window_shift"])
def mel(n=80, nfft=512, sr=16000, lo=20, hi=8000):
    m = lambda f: 1127 * np.log(1 + f / 700)
    pts = np.linspace(m(lo), m(hi), n + 2); f = m(np.arange(nfft // 2 + 1) * sr / nfft)
    return np.maximum(0, np.minimum((f[None] - pts[:-2, None]) / (pts[1:-1] - pts[:-2])[:, None],
                                    (pts[2:, None] - f[None]) / (pts[2:] - pts[1:-1])[:, None]))
FB = mel()
def recognise(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ar", "16000", "-ac", "1", "pipe:1"])
    a = np.concatenate([np.zeros(4800), np.frombuffer(raw, np.float32).astype(np.float64), np.zeros(4800)]) * 32768
    fr = np.stack([a[i:i + 400] for i in range(0, len(a) - 399, 160)])
    fr = fr - fr.mean(1, keepdims=True)
    fr = np.concatenate([fr[:, :1] * 0.03, fr[:, 1:] - 0.97 * fr[:, :-1]], 1) * np.hamming(400)
    x = np.log(np.maximum(np.abs(np.fft.rfft(fr, 512)) ** 2 @ FB.T, 1e-10))
    x = np.concatenate([np.repeat(x[:1], (L - 1) // 2, 0), x])
    y = np.stack([np.concatenate([x[min(i + j, len(x) - 1)] for j in range(L)]) for i in range(0, len(x) - (L - 1) // 2, S)])
    y = ((y + neg) * inv).astype(np.float32)[None]
    out = sess.run(None, {"x": y, "x_length": np.array([y.shape[1]], np.int32), "language": np.array([int(M["lang_zh"])], np.int32),
                          "text_norm": np.array([int(M["without_itn"])], np.int32)})[0][0]
    ids = out.argmax(-1); prev = -1; res = []
    for i in ids[4:]:
        if i != prev and i != 0: res.append(toks[i])
        prev = i
    return "".join(res).replace("▁", "")
