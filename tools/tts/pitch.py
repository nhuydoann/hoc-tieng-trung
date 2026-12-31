import numpy as np
SR = 24000

def f0_track(a, hop=240, win=960, fmin=60, fmax=500, th=0.15):
    lo, hi = int(SR / fmax), int(SR / fmin)
    x = np.pad(a, (win // 2, win + hi))
    out = []
    loud = np.sqrt(np.mean(a ** 2)) * 0.25
    for start in range(0, len(a), hop):
        seg = x[start:start + win + hi].astype(np.float64)
        if np.sqrt(np.mean(seg[:win] ** 2)) < loud:
            out.append(0.0); continue
        d = np.array([np.sum((seg[:win] - seg[t:t + win]) ** 2) for t in range(hi)])
        c = np.ones(hi); c[1:] = d[1:] * np.arange(1, hi) / np.maximum(np.cumsum(d[1:]), 1e-12)
        best = 0.0
        t = lo
        while t < hi - 1:
            if c[t] < th:
                while t + 1 < hi - 1 and c[t + 1] < c[t]: t += 1
                best = SR / t; break
            t += 1
        out.append(best)
    return np.array(out)

