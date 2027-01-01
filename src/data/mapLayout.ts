// Mặt bằng Ximending. 1 đơn vị = 1 mét.
// x: số dương là bên phải (đông). z: số âm là đi sâu vào phố (bắc).
// Gốc (0,0) là tâm ngã tư Hanzhong × Emei.
export type P = [number, number];
export type Door = { x: number; z: number; w: number; h: number; out: P }; // out: hướng bước ra phố
export type Building = {
  id: string; zh: string; py: string; vi: string;
  open: boolean; floors: number; poly: P[]; door?: Door; photo: string; note: string;
};
const box = (x1: number, z1: number, x2: number, z2: number): P[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
const d = Math.SQRT1_2;
export const FLOOR_H = 3.8;

export const buildings: Building[] = [
  // ===== 6 quán mở =====
  { id: "xingfutang", zh: "幸福堂", py: "Xìngfú Táng", vi: "Trà sữa trân châu đường đen", open: true, floors: 3,
    poly: [[9, 5], [16, 5], [16, 13], [6, 13], [6, 8]], door: { x: 7.5, z: 6.5, w: 2.2, h: 2.4, out: [-d, -d] },
    photo: "Góc bên phải sát ngã tư", note: "Dãy lồng đèn đỏ quanh mái hiên, biển gỗ đen chữ vàng, thùng trân châu lớn ở góc." },
  { id: "popmart", zh: "POP MART", py: "", vi: "Cửa hàng hộp mù", open: true, floors: 4,
    poly: [[-18, 5], [-11, 5], [-6, 10], [-6, 17], [-18, 17]], door: { x: -8.5, z: 7.5, w: 2.2, h: 2.4, out: [d, -d] },
    photo: "Góc bên trái sát đường chính", note: "Mặt tiền vát ba mặt, đồng hồ tròn, cửa sổ vòm vàng, bảng hiệu viền bóng đèn kiểu rạp hát." },
  { id: "tiantianli", zh: "天天利美食坊", py: "Tiāntiānlì Měishífāng", vi: "Quán cơm Đài Loan", open: true, floors: 3,
    poly: box(-27, -15, -18, -5), door: { x: -22.5, z: -5, w: 2.2, h: 2.4, out: [0, 1] },
    photo: "Góc bên trái hướng ra xa", note: "Không có trong ảnh. Đặt vào chỗ quán ăn 美觀園 trên phố Emei." },
  { id: "seven", zh: "7-ELEVEN", py: "", vi: "Cửa hàng tiện lợi", open: true, floors: 3,
    poly: box(18, -15, 27, -5), door: { x: 22.5, z: -5, w: 2, h: 2.4, out: [0, 1] },
    photo: "Góc bên phải hướng ra xa", note: "Không có trong ảnh. Đặt vào đúng chỗ FamilyMart, cũng là cửa hàng tiện lợi." },
  { id: "net", zh: "NET", py: "", vi: "Shop thời trang", open: true, floors: 3,
    poly: box(6, 27, 16, 36), door: { x: 6, z: 31.5, w: 2.2, h: 2.4, out: [-1, 0] },
    photo: "Bên phải đường chính vào", note: "Không có trong ảnh. Đặt vào chỗ shop quần áo #CACO, tường xi măng xám." },
  { id: "watsons", zh: "屈臣氏", py: "Qūchénshì", vi: "Mỹ phẩm và thuốc (Watsons)", open: true, floors: 4,
    poly: box(6, 18, 16, 27), door: { x: 6, z: 22.5, w: 2.2, h: 2.4, out: [-1, 0] },
    photo: "Bên phải đường chính vào", note: "Không có trong ảnh. Đặt vào chỗ tiệm cùng ngành 康是美, có biển dọc nhô ra phố." },
  // ===== Quán đóng cửa =====
  { id: "mall-a", zh: "新世界大樓", py: "Xīnshìjiè Dàlóu", vi: "Tòa nhà lớn màu trắng", open: false, floors: 4, poly: box(-23, 50, -9, 72),
    photo: "Ngã tư trước cổng", note: "Tường trắng, màn hình LED lớn, hàng cột ở tầng trệt." },
  { id: "mall-b", zh: "新世界大樓", py: "Xīnshìjiè Dàlóu", vi: "Cánh trong của tòa nhà trắng", open: false, floors: 4, poly: box(-18, 40, -6, 50),
    photo: "Cổng chính nhìn vào trong", note: "Mảng tường trắng kéo dài bên trái sau cổng." },
  { id: "souvenir", zh: "伴手禮", py: "bànshǒulǐ", vi: "Quà lưu niệm", open: false, floors: 2, poly: box(-18, 35, -6, 40),
    photo: "Bên trái đường chính vào", note: "Biển dọc chữ trắng nền đen." },
  { id: "glasses", zh: "眼鏡行", py: "yǎnjìngháng", vi: "Tiệm kính mắt", open: false, floors: 2, poly: box(-18, 28, -6, 35),
    photo: "Mẫu cửa hàng đóng", note: "Tường trắng, bảng đen vuông, cửa cuốn." },
  { id: "shoes", zh: "鞋店", py: "xiédiàn", vi: "Tiệm giày", open: false, floors: 3, poly: box(-18, 21, -6, 28),
    photo: "Mẫu cửa hàng đóng", note: "Mặt tiền sọc dọc xanh dương." },
  { id: "phonecase", zh: "手機殼", py: "shǒujīké", vi: "Ốp điện thoại", open: false, floors: 2, poly: box(-18, 17, -6, 21),
    photo: "Góc bên trái sát đường chính", note: "Bảng quảng cáo vàng nhiều màu." },
  { id: "hotpot", zh: "火鍋", py: "huǒguō", vi: "Quán lẩu", open: false, floors: 4, poly: box(6, 13, 16, 18),
    photo: "Bên phải đường chính vào", note: "Biển dọc trắng viền xanh, chữ thư pháp." },
  { id: "tea", zh: "手搖飲", py: "shǒuyáoyǐn", vi: "Quán trà sữa khác", open: false, floors: 3, poly: box(6, 36, 16, 40),
    photo: "Cổng chính nhìn vào trong", note: "Mái hiên nhỏ, cửa cuốn." },
  { id: "apollo", zh: "髮廊", py: "fǎláng", vi: "Tòa chung cư cũ có tiệm tóc", open: false, floors: 4, poly: box(6, 40, 16, 50),
    photo: "Hướng vào cổng chính", note: "Màn hình LED dọc cao ở góc, máy lạnh treo ngoài cửa sổ." },
  { id: "sports", zh: "運動用品", py: "yùndòng yòngpǐn", vi: "Shop đồ thể thao", open: false, floors: 4, poly: box(20, 38, 34, 50),
    photo: "Đoạn xuống tàu MRT", note: "Bảng quảng cáo khổng lồ ở tầng trên." },
  { id: "clock", zh: "鐘錶", py: "zhōngbiǎo", vi: "Tiệm đồng hồ, màn hình LED góc", open: false, floors: 4, poly: [[-18, -17], [-6, -17], [-6, -9], [-10, -5], [-18, -5]],
    photo: "Ngã tư đầu tiên", note: "Điểm nhìn cuối trục phố: góc vát, màn hình LED vuông, trụ tròn trên cao." },
  { id: "living", zh: "生活百貨", py: "shēnghuó bǎihuò", vi: "Đồ gia dụng, góc kính cong", open: false, floors: 3, poly: [[10, -5], [18, -5], [18, -17], [6, -17], [6, -9], [7.2, -6.2]],
    photo: "Góc bên phải hướng ra xa", note: "Mặt kính cong xanh nhạt, chân tường màu be." },
  { id: "noodle", zh: "牛肉麵", py: "niúròumiàn", vi: "Quán mì bò", open: false, floors: 3, poly: box(27, -15, 34, -5),
    photo: "Góc bên phải hướng ra xa", note: "Biển dọc cam chữ trắng." },
  { id: "clothes2", zh: "服飾店", py: "fúshìdiàn", vi: "Shop quần áo nhỏ", open: false, floors: 3, poly: box(20, 5, 27, 15),
    photo: "Góc bên phải sát ngã tư", note: "Dãy nhà thấp, biển san sát." },
  { id: "pharmacy", zh: "藥局", py: "yàojú", vi: "Nhà thuốc", open: false, floors: 3, poly: box(27, 5, 34, 15),
    photo: "Góc bên phải sát ngã tư", note: "Dãy nhà thấp, biển san sát." },
  { id: "icecream", zh: "冰淇淋", py: "bīngqílín", vi: "Tiệm kem", open: false, floors: 2, poly: box(-26, 5, -18, 15),
    photo: "Góc bên trái sát đường chính", note: "Nhà trắng hai tầng, mái hiên nhỏ." },
  { id: "accessory", zh: "飾品店", py: "shìpǐndiàn", vi: "Shop phụ kiện", open: false, floors: 3, poly: box(-34, 5, -26, 15),
    photo: "Góc bên trái sát đường chính", note: "Biển vàng." },
  { id: "sushi", zh: "日本料理", py: "Rìběn liàolǐ", vi: "Quán ăn Nhật", open: false, floors: 3, poly: box(-34, -15, -27, -5),
    photo: "Góc bên trái hướng ra xa", note: "Biển dọc đỏ." },
  { id: "cinema", zh: "電影院", py: "diànyǐngyuàn", vi: "Rạp chiếu phim (in89)", open: false, floors: 4, poly: box(-18, -31, -6, -17),
    photo: "Theo yêu cầu", note: "Mặt tiền có dãy khung áp phích." },
  { id: "ktv", zh: "KTV", py: "", vi: "Karaoke", open: false, floors: 4, poly: box(6, -31, 18, -17),
    photo: "Theo yêu cầu", note: "Biển neon hồng tím." },
  { id: "back", zh: "", py: "", vi: "Dãy tường sau hẻm", open: false, floors: 3, poly: box(20, 15, 34, 38),
    photo: "Hướng vào cổng chính", note: "Tường hẻm có tranh phun sơn, máy lạnh, ống nước." },
];

export const stalls = [
  { id: "chicken", zh: "豪大大雞排", py: "Háo Dàdà Jīpái", vi: "Gà rán khổng lồ", rect: [9.5, 50.5, 12.5, 52.3], face: [0, 1] as P, note: "Dưới chân tòa nhà có tiệm gà rán trong ảnh, ngay cạnh cổng." },
  { id: "tanghulu", zh: "糖葫蘆", py: "tánghúlu", vi: "Trái cây và kẹo hồ lô", rect: [-5.4, 29.5, -3.6, 32.5], face: [1, 0] as P, note: "Trước tiệm kính đang đóng nên không che cửa quán nào." },
  { id: "claw", zh: "夾娃娃機", py: "jiā wáwa jī", vi: "Góc máy gắp thú", rect: [3.9, 13.6, 5.6, 17.4], face: [-1, 0] as P, note: "Gần chỗ dãy máy gacha trong ảnh." },
];

export const exit6 = { body: [13, 57, 25, 63], stairs: [11, 57.5, 13, 62.5] };
export const rainbow = { rect: [-6, 57, 6, 65], colors: ["#7d3f98", "#2a72c8", "#2fa35b", "#f6c51f", "#f08a24", "#df2f2a"], text: "IEPIAT" }; // tây → đông, đọc xuôi khi quay mặt về nam
export const gate = { z: 49.25, depth: 1.5, postL: [-6, -4.6], postR: [4.6, 6], h: 7, clear: 4.5 };
export const spawn = { x: 8.6, z: 65.4, face: [-0.67, -0.74] as P };
export const bounds = { x1: -34, x2: 34, z1: -31, z2: 72 };

export const poles = [ // vàng = Hanzhong, xanh ngọc = Emei; số lấy từ ảnh
  ...([[-4.9, 46, "H32"], [-4.9, 37, "H30"], [-4.9, 24, "H28"], [-4.9, -20, "H26"], [4.9, 44, "H41"], [4.9, 35.2, "H39"], [4.9, 27, "H37"], [4.9, 19, "H35"], [4.9, 12.5, "H33"], [4.9, -22, ""]] as [number, number, string][]).map(([x, z, no]) => ({ x, z, no, street: "H" })),
  ...([[18.5, -3.9, "E19"], [28, -3.9, ""], [22, 3.9, ""], [31, 3.9, ""], [-16, -3.9, ""], [-28, -3.9, ""], [-20, 3.9, ""], [-31, 3.9, ""]] as [number, number, string][]).map(([x, z, no]) => ({ x, z, no, street: "E" })),
];
export const pillars: P[] = [[-4.9, 13.5], [-13, 3.7], [-13, -3.7], [-4.9, -11], [4.9, -11], [4.6, 10]];
export const trees: P[] = [[-4.4, 42], [-4.4, 34.5], [-4.4, 27], [-4.4, 20], [4.4, 47], [4.4, 39.5], [4.4, 28.6], [4.4, 25], [-4.4, -15], [4.4, -16], [-4.4, -26], [4.4, -27], [-25.3, -3.6], [26, -3.6], [-24, 3.6], [26, 3.6]];
export const bollards: P[] = Array.from({ length: 7 }, (_, i) => [7, 56 + i * 1.7] as P);

// Lối đi của 8 người đi đường
export const routes: { name: string; people: number; pts: P[] }[] = [
  { name: "Dọc phố Hanzhong", people: 3, pts: [[-2, 54], [-2, 20], [-2, -28], [2, -28], [2, 20], [2, 54]] },
  { name: "Ngang phố Emei", people: 2, pts: [[-32, -1.8], [32, -1.8], [32, 1.8], [-32, 1.8]] },
  { name: "Vòng qua hẻm 6", people: 2, pts: [[0, 53.5], [18, 53.5], [18, 0], [0, 0]] },
  { name: "Quanh cửa ga", people: 1, pts: [[9, 54.5], [30, 54.5], [30, 67], [9, 67]] },
];
