// FIXED HEAD BASE: mỗi tỷ lệ đúng một hình đầu, dùng chung cho nam và nữ.
// Không có tùy chọn chỉnh rộng, cao, má, cằm. Mắt, mày, môi, má hồng, tóc chỉ được
// ĐẶT LÊN bề mặt này (đọc "field"), không được sửa nó.
import { blend, ellipsoid, faceZ, smax, smin, type Field } from "./sdf";
import type { Ratio, Vec3 } from "./types";

// y = tâm đầu, size = nửa rộng, nửa cao, nửa sâu. Đầu cao 1.0 (Mini) và khoảng 1.23 (Super).
const SHAPES: Readonly<Record<Ratio, { readonly y: number; readonly size: Readonly<Vec3> }>> = {
  mini: { y: 2.487, size: [0.52, 0.513, 0.48] },
  super: { y: 1.815, size: [0.55, 0.615, 0.565] }, // theo hình mẫu: hơi cao hơn rộng
};

const CHIN = 0.4; // độ rộng cằm Mini so với đầu

// Chỗ đặt nét mặt và tai, tính xuống từ tâm đầu (theo nửa chiều cao). Super đặt thấp hơn.
const FEATURES = {
  mini: { eye: 0.2, nose: 0.46, cheek: 0.52, mouth: 0.61, ear: 0.35 },
  super: { eye: 0.27, nose: 0.53, cheek: 0.57, mouth: 0.71, ear: 0.49 },
} as const;

export function headBase(ratio: Ratio) {
  const { y: cy, size: [rx, ry, rz] } = SHAPES[ratio];

  const mini = ratio === "mini";
  const at = FEATURES[ratio];

  // Mini: hộp sọ bầu, má đầy, cằm nhỏ. Super: một khối trứng tròn trơn, má chỉ hơi đầy.
  const face = mini
    ? blend(0.13,
        ellipsoid(0, cy + ry * 0.06, -0.01, rx * 0.912, ry * 0.94, rz),
        ...[-1, 1].map((side) => ellipsoid(side * rx * 0.45, cy - ry * 0.39, rz * 0.3, rx * 0.52, ry * 0.45, rz * 0.56)),
        ellipsoid(0, cy - ry * 0.6, rz * 0.3, rx * CHIN, ry * 0.35, rz * 0.52),
      )
    : blend(0.16,
        ellipsoid(0, cy + ry * 0.04, -0.02, rx * 0.97, ry * 0.96, rz),
        ellipsoid(0, cy - ry * 0.36, rz * 0.12, rx * 0.9, ry * 0.63, rz * 0.82),
        ...[-1, 1].map((side) => ellipsoid(side * rx * 0.36, cy - ry * 0.45, rz * 0.3, rx * 0.54, ry * 0.42, rz * 0.53)),
      );
  const noseY = cy - ry * at.nose;
  const nose = ellipsoid(0, noseY, faceZ(face, 0, noseY) - 0.008, 0.026, 0.02, 0.022);
  const earY = cy - ry * at.ear;
  const ears = [-1, 1].map((side) => mini
    ? {
        out: ellipsoid(side * rx * 0.985, earY, -0.03, 0.09, ry * 0.26, 0.062),
        hole: ellipsoid(side * (rx * 0.99 + 0.04), earY - 0.005, 0.042, 0.052, ry * 0.16, 0.042),
      }
    : {
        out: ellipsoid(side * rx * 0.92, earY, -0.05, 0.072, 0.115, 0.056),
        hole: ellipsoid(side * (rx * 0.92 + 0.038), earY - 0.004, 0.008, 0.04, 0.068, 0.036),
      });
  const field: Field = (px, py, pz) => {
    let d = smin(face(px, py, pz), nose(px, py, pz), 0.03);
    for (const ear of ears) d = smax(smin(d, ear.out(px, py, pz), 0.035), -ear.hole(px, py, pz), 0.03);
    return d;
  };

  const eyeY = cy - ry * at.eye, cheekY = cy - ry * at.cheek, mouthY = cy - ry * at.mouth;
  return { cy, rx, ry, rz, noseY, earY, eyeY, cheekY, mouthY, face, field };
}
