"use client";

import NotebookGate from "../../../components/notebook-gate";
import VoiceTest from "../../../components/voice-test";
import { isPreview } from "../../../lib/preview";

export default function VoiceTestPage() {
  if (!isPreview) return <p>Trang này chỉ có ở bản thử.</p>;
  return <NotebookGate>{(profile) => (profile.role === "teacher" ? <VoiceTest /> : <p>Trang này chỉ dành cho giáo viên.</p>)}</NotebookGate>;
}
