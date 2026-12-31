"use client";

import Zh from "../../components/zh";
import NotebookGate from "../../components/notebook-gate";
import Flashcards from "../../components/flashcards";

export default function FlashcardPage() {
  return (
    <>
      <h1><Zh w="flashcard" /></h1>
      <NotebookGate>{(profile) => <Flashcards teacher={profile.role === "teacher"} />}</NotebookGate>
    </>
  );
}
