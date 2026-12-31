# Tạo file âm thanh cho Notebook

- Mô hình đọc: Kokoro v1.1-zh (hexgrad), giấy phép Apache-2.0. Bản ONNX: sherpa-onnx, release `tts-models`, file `kokoro-multi-lang-v1_1.tar.bz2`.
- Giọng: nu1 = zf_001, nu2 = zf_003, nam1 = zm_095.
- Kiểm tra lại bằng máy nhận dạng: SenseVoice int8, release `asr-models` của sherpa-onnx.
- Chạy: `TTS_DIR=<thư mục mô hình> ASR_DIR=<thư mục nhận dạng> python3 make_audio.py <thư mục ra>`; cần numpy, onnxruntime, ffmpeg.
- Thêm từ mới: ghi từ và thanh THỰC ĐỌC (sau biến điệu) vào `TEXTS` trong `synth.py`, rồi chép kết quả vào `public/audio/tts/`.
- Bản chậm = bản thường giảm tốc (ffmpeg atempo 0.75), giữ nguyên cao độ. Không dùng tham số speed < 1 của mô hình vì nó chèn âm thừa.
