"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { audioPath, playAudio, speeds, type Voice } from "../lib/tts";

// Trang tạm để giáo viên nghe và chọn giọng. Chỉ có ở bản thử.
const phrases = ["你好", "大家", "学生", "老师", "谢谢", "不客气", "再见", "你好，我叫李文。", "老师您好！"];
const others = ["好", "们", "您", "你们", "同学", "王老师"];
const voices: { id: Voice; label: string }[] = [
  { id: "nu1", label: "Nữ 1" },
  { id: "nu2", label: "Nữ 2" },
  { id: "nam1", label: "Nam" },
];
// Máy nhận dạng nghe các file này chưa đúng chữ
const doubtful = ["nu2 大家", "nu2 好"];

export default function VoiceTest() {
  const [message, setMessage] = useState("");

  async function play(path: string) {
    setMessage((await playAudio(path)) ? "" : "Chưa phát được file này.");
  }

  const row = (text: string) => (
    <li key={text} className="card test-row">
      <p className="hanzi" lang="zh-CN">{text}</p>
      {voices.map((v) => (
        <div key={v.id} className="test-voice">
          <span>{v.label}</span>
          {speeds.map((s) => (
            <button key={s.id} type="button" className="pill" onClick={() => play(audioPath(text, v.id, s.id))} aria-label={`${text}, ${v.label}, ${s.label}`}>
              ▶ {s.label}
            </button>
          ))}
          {doubtful.includes(`${v.id} ${text}`) && <span className="muted">(cần nghe kỹ)</span>}
        </div>
      ))}
    </li>
  );

  return (
    <div className="lesson">
      <Link href="/notebook/bai/H1-L01?muc=cihui" className="back">‹ Bài 1</Link>
      <h1>Nghe thử giọng đọc</h1>
      <p className="note">Tất cả là giọng máy (AI) tạo sẵn, không phải người bản xứ.</p>
      {message && <p className="error" role="alert">{message}</p>}
      <h2 className="group">Các mục kiểm tra</h2>
      <ul className="test-list">{phrases.map(row)}</ul>
      <h2 className="group">Từ còn lại của bài 1</h2>
      <ul className="test-list">{others.map(row)}</ul>
      <DeviceVoices />
    </div>
  );
}

// Liệt kê giọng tiếng Trung mà trình duyệt trên máy này có, để so sánh
function DeviceVoices() {
  const [list, setList] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => setList(window.speechSynthesis.getVoices().filter((v) => /^(zh|yue)/i.test(v.lang)));
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    const timer = setTimeout(load, 1000);
    return () => {
      clearTimeout(timer);
      window.speechSynthesis.removeEventListener?.("voiceschanged", load);
    };
  }, []);

  function say(voice?: SpeechSynthesisVoice) {
    const u = new SpeechSynthesisUtterance("你好，老师您好！");
    u.lang = voice?.lang ?? "zh-CN";
    if (voice) u.voice = voice;
    u.rate = 0.8;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  return (
    <>
      <h2 className="group">Giọng có sẵn trên máy này ({list.length})</h2>
      <p className="muted note">Website không còn dùng các giọng này. Chụp màn hình phần này để biết máy bạn có giọng nào.</p>
      <p>
        <button type="button" className="pill" onClick={() => say()}>▶ Cách đọc cũ (không chọn giọng)</button>
      </p>
      <ul className="test-list">
        {list.map((v) => (
          <li key={v.voiceURI} className="test-voice">
            <button type="button" className="pill" onClick={() => say(v)}>▶ {v.name}</button>
            <span className="muted">{v.lang}{v.default ? " · mặc định" : ""} · {v.voiceURI}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
