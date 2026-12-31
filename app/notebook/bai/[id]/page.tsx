"use client";

import { useParams } from "next/navigation";
import NotebookGate from "../../../../components/notebook-gate";
import LessonView from "../../../../components/lesson-view";

export default function LessonPage() {
  const { id } = useParams<{ id: string }>();
  return <NotebookGate>{(profile) => <LessonView id={id} teacher={profile.role === "teacher"} />}</NotebookGate>;
}
