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
export type Paint = "skin" | "base" | "eye" | "blush";

// Hình khối tạm. Sau này model GLB sẽ thay toàn bộ danh sách này.
export type Part =
  | { kind: "ball"; name: string; paint: Paint; at: Vec3; size: Vec3 }
  | { kind: "limb"; name: string; paint: Paint; from: Vec3; to: Vec3; radius: number }
  | { kind: "trunk"; name: string; paint: Paint; bottom: number; top: number; bottomRadius: number; topRadius: number; depth: number };
