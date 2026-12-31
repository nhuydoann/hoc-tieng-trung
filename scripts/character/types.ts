// Kiểu dữ liệu chỉ dùng khi dựng model
export type Vec3 = [number, number, number];

// head = đầu cố định theo tỷ lệ, body = thân, base = đồ lót nền (sau này quần áo thay), face = mắt mày miệng (sau này đổi biểu cảm)
export type Group = "head" | "body" | "base" | "face";

// Một mảnh bề mặt đã nặn xong. colors là màu sRGB 0..1 cho từng điểm.
export type Mesh = {
  group: Group;
  finish?: "gloss" | "flat"; // gloss = bóng như mắt, flat = đốm sáng trắng. Bỏ trống = da, vải
  eyes?: "open" | "closed"; // để chớp mắt và nhắm mắt khi ngủ
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
};
