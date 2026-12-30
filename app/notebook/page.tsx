"use client";

import { useEffect, useState } from "react";

const materials = ["Bài khóa", "Từ vựng", "Ngữ pháp", "Kiến thức mở rộng", "Bài luyện tập trong bài học"];

export default function NotebookPage() {
  const [tab, setTab] = useState<"materials" | "homework">("materials");

  useEffect(() => {
    if (window.location.search.includes("tab=homework")) setTab("homework");
  }, []);

  return (
    <>
      <h1>Notebook</h1>
      <div className="tabs">
        <button className={tab === "materials" ? "button" : "button secondary"} aria-pressed={tab === "materials"} onClick={() => setTab("materials")}>
          Lesson Materials
        </button>
        <button className={tab === "homework" ? "button" : "button secondary"} aria-pressed={tab === "homework"} onClick={() => setTab("homework")}>
          Homework
        </button>
      </div>
      <div className="cards">
        {tab === "materials" ? (
          materials.map((title) => (
            <div className="card" key={title}>
              <h3>{title}</h3>
              <p>Chưa có nội dung.</p>
            </div>
          ))
        ) : (
          <div className="card">
            <h3>Bài tập được giao</h3>
            <p>Chức năng giao bài chưa làm xong.</p>
          </div>
        )}
      </div>
    </>
  );
}
