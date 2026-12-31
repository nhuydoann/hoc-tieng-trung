export type Gender = "female" | "male";
export type Ratio = "mini" | "super"; // mini = trong game, super = trang chủ

// Ngoại hình dùng chung cho cả hai tỷ lệ (mỗi giá trị là id trong bảng items)
export type Appearance = {
  gender: Gender;
  skin: string;
  expression: string;
  eye: string;
  brow: string;
  lip: string;
  blush: string;
  hair_color: string;
  bangs: string;
  back_hair: string;
  top: string;
  bottom: string;
  shoes: string;
  accessory: string | null;
};

// Avatar tài khoản: dữ liệu riêng, không liên quan đến Appearance
export type AccountAvatar = "girl" | "cat" | "blossom";

export type Vec3 = [number, number, number];

// head = đầu cố định theo tỷ lệ, body = thân, base = đồ lót nền (sau này quần áo thay), face = mắt mày miệng (sau này đổi biểu cảm)
export type Group = "head" | "body" | "base" | "face";

// Một mảnh bề mặt đã nặn xong. colors là màu sRGB 0..1 cho từng điểm.
export type Mesh = {
  group: Group;
  finish?: "gloss" | "flat"; // gloss = bóng như mắt, flat = đốm sáng trắng. Bỏ trống = da, vải
  eyes?: "open" | "closed"; // để chớp mắt và nhắm mắt khi ngủ
  rig?: Float32Array; // 4 số mỗi điểm: tay (âm = bên trái), hông, gối, đầu. Dùng cho động tác
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
};
