# Migration 004: character_system_stage1

Đã chạy trên Supabase ngày 31/12/2026 (xem lịch sử migration của dự án để lấy SQL đầy đủ).

- `items`: danh mục mọi lựa chọn (da, mắt, tóc, quần áo, sau này là phụ kiện). Thêm món mới = thêm dòng.
- `user_items`: đồ được mở khóa. Đồ `is_starter` dùng được ngay, không cần dòng ở đây.
- `appearances`: ngoại hình của nhân vật Super Chibi, dùng chung cho game, trang chủ và Account.
- `profiles.avatar_key`: avatar tài khoản, độc lập với nhân vật.
- `save_appearance(jsonb)`: cách duy nhất để lưu ngoại hình; kiểm tra quyền sở hữu, đúng ô, đúng giới tính.
