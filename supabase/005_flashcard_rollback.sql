-- Gỡ giai đoạn Flashcard. XÓA lịch ôn của học viên: phải xuất dữ liệu 2 bảng trước khi chạy.
-- Không đụng tới 12 bảng cũ. Các dòng 'learning' đã thêm vào vocab_progress được giữ lại.
drop function public.flashcard_overview(), public.flashcard_queue(), public.review_word(uuid, text, text);
drop table public.review_log, public.vocab_schedule;
drop function public.vn_start(date), public.vn_day(timestamptz);
