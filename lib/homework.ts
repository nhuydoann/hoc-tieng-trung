export type Status = "assigned" | "submitted" | "graded";

export type Assignment = {
  id: string;
  title: string;
  instructions: string;
  chapter: number | null;
  lesson: number | null;
  due_at: string | null;
};

// Báo cho menu biết số bài tập đã thay đổi
export const HOMEWORK_CHANGED = "homework-changed";
export const notifyHomeworkChanged = () => window.dispatchEvent(new Event(HOMEWORK_CHANGED));

export const formatDate = (value: string) =>
  new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function place(a: Assignment) {
  const chapter = a.chapter ? `Chương ${a.chapter}` : "Chưa xếp chương";
  return a.lesson ? `${chapter} · Bài ${a.lesson}` : chapter;
}

export const byPlace = (a: Assignment, b: Assignment) =>
  (a.chapter ?? 999) - (b.chapter ?? 999) || (a.lesson ?? 999) - (b.lesson ?? 999);
