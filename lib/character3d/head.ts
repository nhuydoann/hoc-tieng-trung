// FIXED HEAD BASE: mỗi tỷ lệ đúng một hình đầu, dùng chung cho nam và nữ.
// Không có tùy chọn chỉnh rộng, cao, má, cằm. Mắt, mày, môi, má hồng, tóc chỉ được
// ĐẶT LÊN bề mặt này (đọc "field"), không được sửa nó.
import { blend, ellipsoid, faceZ, smax, smin, type Field } from "./sdf";
import type { Ratio, Vec3 } from "./types";

// y = tâm đầu, size = nửa rộng, nửa cao, nửa sâu. Đầu cao 1.0 (Mini) và 1.2 (Super).
const SHAPES: Readonly<Record<Ratio, { readonly y: number; readonly size: Readonly<Vec3> }>> = {
  mini: { y: 2.487, size: [0.52, 0.513, 0.48] },
  super: { y: 1.785, size: [0.6, 0.615, 0.565] },
};

const CHIN = 0.4; // độ rộng cằm so với đầu

export function headBase(ratio: Ratio) {
  const { y: cy, size: [rx, ry, rz] } = SHAPES[ratio];

  // hộp sọ bầu, má đầy, cằm nhỏ bo cong
  const face = blend(0.13,
    ellipsoid(0, cy + ry * 0.06, -0.01, rx * 0.912, ry * 0.94, rz),
    ...[-1, 1].map((side) => ellipsoid(side * rx * 0.45, cy - ry * 0.39, rz * 0.3, rx * 0.52, ry * 0.45, rz * 0.56)),
    ellipsoid(0, cy - ry * 0.6, rz * 0.3, rx * CHIN, ry * 0.35, rz * 0.52),
  );
  const noseY = cy - ry * 0.46;
  const nose = ellipsoid(0, noseY, faceZ(face, 0, noseY) - 0.008, 0.026, 0.02, 0.022);
  const earY = cy - ry * 0.35;
  const ears = [-1, 1].map((side) => ({
    out: ellipsoid(side * rx * 0.985, earY, -0.03, 0.09, ry * 0.26, 0.062),
    hole: ellipsoid(side * (rx * 0.99 + 0.04), earY - 0.005, 0.042, 0.052, ry * 0.16, 0.042),
  }));
  const field: Field = (px, py, pz) => {
    let d = smin(face(px, py, pz), nose(px, py, pz), 0.03);
    for (const ear of ears) d = smax(smin(d, ear.out(px, py, pz), 0.035), -ear.hole(px, py, pz), 0.03);
    return d;
  };

  return { cy, rx, ry, rz, noseY, earY, face, field };
}
