// Thư mục chứa các file .glb, tính từ gốc trang web. Mặc định là public/ximending.
export const assets = { base: "/ximending" };
export const file = (name: string) => `${assets.base.replace(/\/$/, "")}/${name}`;
