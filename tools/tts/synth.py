import sys, numpy as np, onnxruntime as ort
import os
M = os.environ["TTS_DIR"]
TOK = {}
for line in open(M + "/tokens.txt", encoding="utf8"):
    sym, i = line.rstrip("\n").rsplit(" ", 1)
    TOK[sym] = int(i)
sess = ort.InferenceSession(M + "/model.onnx", providers=["CPUExecutionProvider"])
meta = sess.get_modelmeta().custom_metadata_map
SID = {k: int(v) for k, v in (p.split("->") for p in meta["speaker2id"].split(","))}
VOICES = np.fromfile(M + "/voices.bin", dtype=np.float32).reshape(len(SID), 510, 1, 256)
SR = 24000

# Mỗi âm tiết ghi theo thanh THỰC ĐỌC (đã biến điệu); 5 = thanh nhẹ
TEXTS = {
    "你好": "ㄋㄧ2 ㄏㄠ3",
    "大家": "ㄉㄚ4 ㄐ压1",
    "好": "ㄏㄠ3",
    "学生": "ㄒ月2 ㄕㄥ1",
    "们": "ㄇㄣ5",
    "老师": "ㄌㄠ3 ㄕ十1",
    "您": "ㄋ阴2",
    "你们": "ㄋㄧ3 ㄇㄣ5",
    "谢谢": "ㄒㄝ4 ㄒㄝ5",
    "不客气": "ㄅㄨ2 ㄎㄜ4 ㄑㄧ5",
    "同学": "ㄊ中2 ㄒ月2",
    "再见": "ㄗㄞ4 ㄐ言4",
    "王老师": "王2 ㄌㄠ3 ㄕ十1",
    "你好，我叫李文。": "ㄋㄧ2 ㄏㄠ3 , 我3 ㄐ要4 ㄌㄧ3 文2 .",
    "老师您好！": "ㄌㄠ3 ㄕ十1 ㄋ阴2 ㄏㄠ3 !",
}

def tokens(spec):
    ids, spans = [0], []
    for part in spec.split():
        start = len(ids)
        ids += [TOK[c] for c in part]
        if part[-1].isdigit():
            spans.append((part, start, len(ids)))
    ids.append(0)
    return ids, spans

def synth(text, voice, speed):
    ids, spans = tokens(TEXTS[text])
    style = VOICES[SID[voice], len(ids) - 2]
    audio, dur = sess.run(None, {"tokens": np.array([ids], np.int64), "style": style, "speed": np.array([speed], np.float32)})
    return audio.astype(np.float32), np.asarray(dur).ravel(), ids, spans
