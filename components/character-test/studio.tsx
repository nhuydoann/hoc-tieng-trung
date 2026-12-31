"use client";

// BẢN THỬ: trang xem nhân vật Super Chibi chuyển động, tách riêng khỏi game, trang chủ và Account.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hairs, outfits, type Clip, type Shape, type Stage, type View } from "./stage";
import "./studio.css";

const actions: [Clip, string][] = [["Idle", "Đứng yên"], ["Walking", "Đi bộ"], ["Running", "Chạy"], ["Jump", "Nhảy"], ["Talking", "Nói chuyện"]];
const cameras: [View, string][] = [["front", "Chính diện"], ["quarter", "Góc 3/4"], ["side", "Nghiêng 90°"], ["back", "Phía sau"], ["face", "Khuôn mặt"], ["feet", "Bàn chân"]];
const skins = ["#FFD9C2", "#F1C7A5", "#D9A47C", "#A8714F"], hairColors = ["#5B3A33", "#2B2B2B", "#B5713F", "#E2B45A", "#7D5BA6"];

export default function TestStudio() {
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), bar = useRef<HTMLInputElement>(null), clock = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [shape, setShape] = useState<Shape>("new");
  const [clip, setClip] = useState<Clip>("Idle"), [playing, setPlaying] = useState(true), [rate, setRate] = useState(1), [loop, setLoop] = useState(true);
  const [outfit, setOutfit] = useState(0), [hair, setHair] = useState(0), [skin, setSkin] = useState(skins[0]), [tone, setTone] = useState(hairColors[0]);
  const [spin, setSpin] = useState(false), [bones, setBones] = useState(false), [wires, setWires] = useState(false), [panel, setPanel] = useState(false);

  useEffect(() => {
    let gone = false; setState("loading"); document.body.classList.add("in-studio");
    import("./stage").then(({ createStage }) => createStage(host.current!, shape, (t, long) => {
      if (bar.current) { bar.current.max = String(long); bar.current.value = String(t); } if (clock.current) clock.current.textContent = `${t.toFixed(2)} / ${long.toFixed(2)} giây`;
    }, () => setPlaying(false))).then((s) => { if (gone) return s.dispose(); stage.current = s; s.choose(clip); s.play(playing); s.speed(rate); s.repeat(loop); s.spin(spin); s.skeleton(bones); s.wires(wires); if (location.hash === "#thu") (window as unknown as { xem: Stage }).xem = s; setState("ready"); }).catch(() => !gone && setState("failed"));
    return () => { gone = true; document.body.classList.remove("in-studio"); stage.current?.dispose(); stage.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);
  useEffect(() => { stage.current?.wear(outfits[outfit], hairs[hair], skin, tone); }, [state, outfit, hair, skin, tone]);

  useEffect(() => { stage.current?.room(panel ? document.querySelector(".st-panel")!.getBoundingClientRect().right : 0); }, [state, panel]);

  const s = () => stage.current;
  const pick = (c: Clip) => { setClip(c); setPlaying(true); s()?.choose(c); s()?.play(true); };
  const dress = (i: number) => { setOutfit(i); const male = outfits[i].gender === "m"; if (male !== hairs[hair].back.startsWith("m_")) setHair(male ? 4 : 0); };
  const flip = (on: boolean, set: (v: boolean) => void, run?: (v: boolean) => void) => () => { set(!on); run?.(!on); };

  return (
    <div className="st">
      <div ref={host} className="st-host" />
      {state !== "ready" && <p className="st-wait" role="status">{state === "loading" ? "Đang tải nhân vật 3D…" : "Máy này chưa hiển thị được 3D. Bạn thử tải lại trang."}</p>}

      <div className="st-shape" role="group" aria-label="Tỉ lệ cơ thể">
        {([["now", "Tỉ lệ hiện tại"], ["new", "Tỉ lệ theo ảnh"]] as const).map(([v, name]) => <button key={v} type="button" aria-pressed={shape === v} onClick={() => setShape(v)}>{name}</button>)}
      </div>

      <header className="st-top">
        <Link href="/nhan-vat" className="st-back" aria-label="Quay lại">‹</Link>
        <div className="st-row" role="group" aria-label="Góc nhìn">
          {cameras.map(([v, name]) => <button key={v} type="button" onClick={() => { setSpin(false); s()?.spin(false); s()?.look(v); }}>{name}</button>)}
        </div>
      </header>

      <div className="st-tools" role="group" aria-label="Phóng to, thu nhỏ và soi model">
        <button type="button" aria-label="Phóng to" onClick={() => s()?.zoom(0.75)}>+</button>
        <button type="button" aria-label="Thu nhỏ" onClick={() => s()?.zoom(1.33)}>−</button>
        <button type="button" aria-pressed={spin} onClick={flip(spin, setSpin, (v) => s()?.spin(v))}>Tự xoay</button>
        <button type="button" aria-pressed={bones} onClick={flip(bones, setBones, (v) => s()?.skeleton(v))}>Xương</button>
        <button type="button" aria-pressed={wires} onClick={flip(wires, setWires, (v) => s()?.wires(v))}>Lưới</button>
        <button type="button" aria-pressed={panel} aria-expanded={panel} onClick={() => setPanel(!panel)}>Trang phục</button>
      </div>

      {panel && (
        <section className="st-panel" aria-label="Trang phục mẫu">
          <h2>Trang phục</h2>
          <div className="st-list">{outfits.map((o, i) => <button key={o.name} type="button" aria-pressed={outfit === i} onClick={() => dress(i)}>{o.name}</button>)}</div>
          <h2>Kiểu tóc</h2>
          <div className="st-list two">{hairs.map((h, i) => <button key={h.name} type="button" aria-pressed={hair === i} onClick={() => setHair(i)}>{h.name}</button>)}</div>
          <h2>Màu tóc và màu da</h2>
          <div className="st-dots">{hairColors.map((c, i) => <button key={c} type="button" aria-label={`Màu tóc ${i + 1}`} aria-pressed={tone === c} style={{ background: c }} onClick={() => setTone(c)} />)}</div>
          <div className="st-dots">{skins.map((c, i) => <button key={c} type="button" aria-label={`Màu da ${i + 1}`} aria-pressed={skin === c} style={{ background: c }} onClick={() => setSkin(c)} />)}</div>
          <p>Bản thử, chưa dùng trong game. <a href={shape === "new" ? "/character-test/ti-le-moi/super-chibi-test.glb" : "/character-test/super-chibi-test.glb"} download>Tải file .glb</a></p>
          <p>Model: <a href="https://sketchfab.com/3d-models/chibi-base-meshblender-26dc2e543fbd486cad313637eac07159" target="_blank" rel="noreferrer">Chibi Base Mesh</a> của Eswaran, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, đã chỉnh sửa.</p>
        </section>
      )}

      <footer className="st-low">
        <div className="st-row" role="group" aria-label="Animation">
          {actions.map(([c, name]) => <button key={c} type="button" aria-pressed={clip === c} onClick={() => pick(c)}>{name}</button>)}
        </div>
        <div className="st-play">
          <button type="button" className="main" onClick={() => { setPlaying(!playing); s()?.play(!playing); }}>{playing ? "Pause" : "Play"}</button>
          <button type="button" onClick={() => { setPlaying(true); s()?.replay(); }}>Replay</button>
          <button type="button" aria-pressed={loop} onClick={flip(loop, setLoop, (v) => s()?.repeat(v))}>Lặp</button>
          <label className="st-seek"><span ref={clock}>0.00</span><input ref={bar} type="range" min={0} max={5} step={0.005} defaultValue={0} aria-label="Tua từng khung hình" onChange={(e) => { setPlaying(false); s()?.play(false); s()?.seek(Number(e.target.value)); }} /></label>
          <label className="st-rate"><span>Tốc độ {Math.round(rate * 100)}%</span><input type="range" min={0.1} max={2} step={0.05} value={rate} onChange={(e) => { const v = Number(e.target.value); setRate(v); s()?.speed(v); }} /></label>
        </div>
      </footer>
    </div>
  );
}
