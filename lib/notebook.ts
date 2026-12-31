// Khung sách New HSK 1 (mục lục): 15 bài, cứ 3 bài là một chương. Chỉ là số, không chứa nội dung.
export const course = { level: 1, lessons: 15, perChapter: 3 };

export type LessonSummary = {
  id: string;
  lesson_no: number;
  chapter_no: number;
  title_zh: string;
  title_pinyin: string;
  title_vi: string;
  approved_at: string | null;
};

export type Lesson = LessonSummary & {
  page_from: number | null;
  page_to: number | null;
  objectives_vi: string;
  texts: { no: number; page?: number; book_audio?: string; summary_vi?: string }[];
};

export type Word = {
  id: string;
  kind: "word" | "proper";
  text_no: number | null;
  position: number;
  hanzi: string;
  pinyin: string;
  meaning_vi: string;
  word_type: string;
  book_page: number | null;
};
