"use client";

import Zh from "../../components/zh";
import { useEffect, useState } from "react";
import Homework from "../../components/homework";
import NotebookGate from "../../components/notebook-gate";
import ChapterList from "../../components/chapter-list";

export default function NotebookPage() {
  const [tab, setTab] = useState<"materials" | "homework">("materials");

  useEffect(() => {
    if (window.location.search.includes("tab=homework")) setTab("homework");
  }, []);

  return (
    <>
      <h1><Zh w="notebook" /></h1>
      <div className="tabs">
        <button className={tab === "materials" ? "button" : "button secondary"} aria-pressed={tab === "materials"} onClick={() => setTab("materials")}>
          <Zh w="materials" />
        </button>
        <button className={tab === "homework" ? "button" : "button secondary"} aria-pressed={tab === "homework"} onClick={() => setTab("homework")}>
          <Zh w="homework" />
        </button>
      </div>
      {tab === "materials" ? (
        <NotebookGate>{(profile) => <ChapterList teacher={profile.role === "teacher"} />}</NotebookGate>
      ) : (
        <Homework />
      )}
    </>
  );
}
