// Hồ sơ NPC: tính cách, sở thích, lịch tương đối, quan hệ. Tên và tính cách theo bản thiết kế (N01–N10).
import type { Look, Parts } from "../character3d/model";

// Kiểu người: cùng một Super Chibi, khác tóc và trang phục
export type Outfit = { top: string; bottom: string; hair: string; shoes: string; bag: string; skin?: string };
export const KINDS: Parts[] = [
  { gender: "female", bangs: "f_bangs_air", back_hair: "f_back_medium", top: "top_hoodie", bottom: "m_bottom_trousers", shoes: "f_shoes_sneaker" },
  { gender: "female", bangs: "f_bangs_middle", back_hair: "f_back_long", top: "f_top_cardigan", bottom: "m_bottom_trousers", shoes: "f_shoes_sneaker", bag: true },
  { gender: "female", bangs: "f_bangs_air", back_hair: "f_back_ponytail", top: "f_top_cardigan", bottom: "f_bottom_pleated", shoes: "f_shoes_loafer" },
  { gender: "male", bangs: "m_bangs_natural", back_hair: "m_back_short", top: "top_hoodie", bottom: "m_bottom_trousers", shoes: "m_shoes_campus", bag: true },
  { gender: "male", bangs: "m_bangs_natural", back_hair: "m_back_layer", top: "f_top_tshirt", bottom: "m_bottom_shorts", shoes: "m_shoes_campus" },
  { gender: "female", bangs: "f_bangs_middle", back_hair: "f_back_short", top: "top_hoodie", bottom: "f_bottom_pleated", shoes: "f_shoes_sneaker" },
  { gender: "male", bangs: "m_bangs_middle", back_hair: "m_back_wavy", top: "m_top_cardigan", bottom: "m_bottom_trousers", shoes: "m_shoes_white" },
  { gender: "female", bangs: "f_bangs_air", back_hair: "f_back_ponytail", top: "f_top_tshirt", bottom: "m_bottom_shorts", shoes: "f_shoes_sneaker" },
];
// Màu da NPC viết theo hệ số nhân, đổi sang màu da thật
const tone: Record<string, string> = { "#ffffff": "#ffe3d5", "#fff4ea": "#ffd9c2", "#fff0e6": "#ffdccb", "#f6e2d2": "#f1c7a5", "#ecd2bd": "#d9a47c" };
export const lookFor = (kind: number, o: Outfit): Look => ({ ...KINDS[kind], colors: { skin: tone[o.skin ?? "#ffffff"] ?? "#ffd9c2", hair: o.hair, top: o.top, bottom: o.bottom, shoes: o.shoes, bag: o.bag } });

// Nhu cầu, tăng dần theo giờ trong game và giảm khi được đáp ứng
export const NEEDS = ["hoc", "nghi", "an", "khat", "ban", "vandong", "ngam"] as const;
export type Need = (typeof NEEDS)[number];
export type Act = "lophoc" | "tuhoc" | "doc" | "dienthoai" | "ngoinghi" | "an" | "caphe" | "muanuoc" | "tangau" | "chupanh" | "ngamcanh" | "chay" | "dabong" | "bongro" | "bongban" | "khoidong" | "vephong" | "rangoai" | "truc" | "tuoicay";
export type Plan = [from: number, to: number, act: Act, pull: number]; // giờ, giờ, việc, độ kéo
export type Profile = {
  id: string; zh?: string; pinyin?: string; vi?: string; kind: number; outfit?: Outfit; size?: number;
  likes: Partial<Record<Need, number>>; loves?: Partial<Record<Act, number>>; plan: Plan[]; friends?: Record<string, number>;
  chatty: number; pace: number; only?: Act[];
};

export const ACT_VI: Record<Act, [string, string]> = {
  lophoc: ["在上课", "đang học trên lớp"], tuhoc: ["在看书", "đang tự học ở thư viện"], doc: ["在看书", "đang đọc sách"], dienthoai: ["在看手机", "đang xem điện thoại"], ngoinghi: ["在休息", "đang ngồi nghỉ"],
  an: ["在吃饭", "đang ăn ở nhà ăn"], caphe: ["在喝咖啡", "đang ngồi quán cà phê"], muanuoc: ["在买水", "đang mua nước"], tangau: ["在和朋友说话", "đang trò chuyện"], chupanh: ["在照相", "đang chụp ảnh"], ngamcanh: ["在看风景", "đang ngắm cảnh"],
  chay: ["在跑步", "đang chạy bộ"], dabong: ["在踢足球", "đang đá bóng"], bongro: ["在打篮球", "đang chơi bóng rổ"], bongban: ["在打乒乓球", "đang chơi bóng bàn"], khoidong: ["在运动", "đang khởi động"], vephong: ["在房间里", "đang ở trong phòng"], rangoai: ["不在学校", "đã ra ngoài trường"], truc: ["在工作", "đang trực ở quầy"], tuoicay: ["在工作", "đang tưới cây"],
};

export const NAMED: Profile[] = [
  { id: "N01", zh: "林晓雨", pinyin: "Lín Xiǎoyǔ", vi: "Lâm Hiểu Vũ", kind: 0, size: 0.99, outfit: { top: "#f0b8c4", bottom: "#eee7da", hair: "#2a201c", shoes: "#f2efe8", bag: "#a5545a", skin: "#fff4ea" },
    likes: { hoc: 1, ban: 1.3, ngam: 1, vandong: 0.2 }, loves: { doc: 0.8, caphe: 0.5 }, chatty: 0.8, pace: 1.2, friends: { N02: 0.8, N03: 0.9, N10: 0.6 },
    plan: [[7, 8.4, "doc", 1.6], [8.4, 9.7, "lophoc", 2], [9.7, 11, "tangau", 1], [11.6, 12.4, "an", 2.4], [12.4, 14, "doc", 1.4], [14, 15.3, "tuhoc", 1.8], [15.3, 17.5, "ngamcanh", 1], [17.6, 18.6, "an", 2], [18.6, 21, "caphe", 1.3]] },
  { id: "N02", zh: "大卫", pinyin: "Dàwèi", vi: "David", kind: 3, size: 1.08, outfit: { top: "#4f7aa8", bottom: "#8d8069", hair: "#a8763e", shoes: "#dcd8cf", bag: "#3c4a5c", skin: "#fff0e6" },
    likes: { hoc: 0.6, ban: 1.1, an: 1.3, vandong: 0.6 }, loves: { ngoinghi: 0.5, dabong: 0.5 }, chatty: 0.6, pace: 1.35, friends: { N01: 0.8, N04: 0.9, N03: 0.6 },
    plan: [[7, 8.3, "ngoinghi", 1.3], [8.3, 9.7, "lophoc", 1.8], [9.7, 11.4, "caphe", 1.2], [11.4, 12.5, "an", 2.6], [12.6, 14, "ngoinghi", 1.2], [14, 15.4, "tuhoc", 1.3], [15.6, 17.4, "dabong", 1.6], [17.4, 18.4, "an", 2], [19, 21, "ngamcanh", 1]] },
  { id: "N03", zh: "玛丽亚", pinyin: "Mǎlìyà", vi: "Maria", kind: 2, size: 1.02, outfit: { top: "#d98a3c", bottom: "#4a5a78", hair: "#5a3422", shoes: "#c9b9b0", bag: "#2e3136", skin: "#ecd2bd" },
    likes: { ngam: 1.7, ban: 0.8, hoc: 0.8, vandong: 0.7 }, loves: { chupanh: 1.6 }, chatty: 0.7, pace: 1.25, friends: { N01: 0.9, N02: 0.6 },
    plan: [[7, 8.8, "chupanh", 1.8], [8.8, 10, "lophoc", 1.6], [10, 11.5, "chupanh", 1.4], [12, 13, "an", 2.2], [13, 14.8, "chupanh", 1.2], [15, 16.4, "chay", 1.5], [16.4, 18, "caphe", 1.2], [18, 20, "rangoai", 1.2]] },
  { id: "N04", zh: "陈浩", pinyin: "Chén Hào", vi: "Trần Hạo", kind: 4, size: 1.09, outfit: { top: "#c8473a", bottom: "#23272e", hair: "#1e1b1c", shoes: "#f2efe8", bag: "#2e3136", skin: "#f6e2d2" },
    likes: { vandong: 2, ban: 1, hoc: 0.4, khat: 1.4 }, loves: { bongro: 1.8, chay: 0.4 }, chatty: 0.7, pace: 1.5, friends: { N02: 0.9 },
    plan: [[7, 9.2, "bongro", 1.6], [9.4, 10.6, "lophoc", 2], [10.6, 11.6, "bongro", 1.2], [11.6, 12.6, "an", 2.2], [13, 14.6, "ngoinghi", 1], [14.6, 18.5, "bongro", 2], [18.5, 19.4, "an", 2]] },
  { id: "N05", zh: "金在民", pinyin: "Jīn Zàimín", vi: "Kim Jae-min", kind: 3, size: 1.05, outfit: { top: "#e6e1d6", bottom: "#2f343c", hair: "#231c1a", shoes: "#5a5e66", bag: "#6d7f6a", skin: "#fff4ea" },
    likes: { hoc: 1.8, vandong: 0.8, ban: 0.5 }, loves: { chay: 0.8, doc: 1 }, chatty: 0.4, pace: 1.4, friends: { N01: 0.5, N06: 0.6 }, plan: [[7, 8, "chay", 2], [8.2, 11.6, "tuhoc", 1.2], [11.8, 12.6, "an", 2], [14, 16, "lophoc", 1.6], [16, 18, "doc", 1.4], [19, 21.5, "tuhoc", 1.4]] },
  { id: "N06", zh: "张老师", pinyin: "Zhāng lǎoshī", vi: "Thầy Trương", kind: 6, size: 1.07, outfit: { top: "#3f4a5a", bottom: "#2b2e33", hair: "#4a4644", shoes: "#3a332e", bag: "#5b4433", skin: "#f6e2d2" },
    likes: { hoc: 1, ngam: 1.2, ban: 0.8, vandong: 0 }, loves: { ngamcanh: 0.8, doc: 0.6 }, chatty: 0.6, pace: 1.1, friends: { N10: 0.7, N05: 0.6, N01: 0.6 },
    plan: [[7, 8.2, "ngamcanh", 2], [8.2, 9.6, "lophoc", 2.2], [9.6, 10.6, "doc", 1.4], [10.6, 11.6, "lophoc", 1.6], [12, 12.9, "an", 2.4], [12.9, 14, "doc", 1.4], [14, 15.6, "lophoc", 1.8], [15.6, 18, "ngamcanh", 1.6], [18, 24, "rangoai", 2]], only: ["lophoc", "tuhoc", "doc", "an", "caphe", "ngamcanh", "tangau", "rangoai", "ngoinghi"] },
  { id: "N10", zh: "周阿姨", pinyin: "Zhōu āyí", vi: "Cô Chu", kind: 1, size: 0.97, outfit: { top: "#8a5f86", bottom: "#3a3f46", hair: "#4b4542", shoes: "#5a4a42", bag: "#8a6a4a", skin: "#f6e2d2" },
    likes: { ban: 1.4, nghi: 0.6, an: 0.8, ngam: 0.4 }, loves: { truc: 1 }, chatty: 1, pace: 1.0, friends: { N01: 0.6, N06: 0.7 }, plan: [[7, 11.8, "truc", 1.2], [11.8, 12.6, "an", 2], [12.6, 22.5, "truc", 1.2]], only: ["truc", "tuoicay", "ngoinghi", "an"] },
];

// Vài kiểu sinh viên nền; mỗi người còn lệch ngẫu nhiên quanh kiểu này nên không ai giống hẳn ai
export const TYPES: Omit<Profile, "id" | "kind">[] = [
  { likes: { hoc: 1.6, ngam: 0.6, vandong: 0.3, ban: 0.6 }, loves: { doc: 0.7 }, plan: [], chatty: 0.35, pace: 1.3 }, // chăm học
  { likes: { ban: 1.7, an: 1.1, hoc: 0.7, vandong: 0.4 }, loves: { tangau: 0.6, caphe: 0.4 }, plan: [], chatty: 0.9, pace: 1.25 }, // hay chuyện
  { likes: { vandong: 1.8, khat: 1.3, hoc: 0.5, ban: 0.7 }, loves: { chay: 0.3 }, plan: [], chatty: 0.6, pace: 1.5 }, // mê thể thao
  { likes: { nghi: 1.4, ngam: 1, ban: 0.4, hoc: 0.8 }, loves: { dienthoai: 0.7 }, plan: [], chatty: 0.3, pace: 1.1 }, // thong thả
  { likes: { ngam: 1.6, ban: 0.9, hoc: 0.7, vandong: 0.5 }, loves: { chupanh: 0.8 }, plan: [], chatty: 0.6, pace: 1.2 }, // thích dạo chơi
];

/* ---------- Câu nói thoáng qua của NPC nền. Tự viết, dùng từ HSK 1 ---------- */
export type Say = [zh: string, pinyin: string, vi: string];
export const PAIRS: Record<"chung" | "sang" | "trua" | "chieu" | "than", [Say, Say][]> = {
  chung: [[["你去哪儿？", "Nǐ qù nǎr?", "Bạn đi đâu đấy?"], ["我去买水。", "Wǒ qù mǎi shuǐ.", "Mình đi mua nước."]], [["你忙吗？", "Nǐ máng ma?", "Bạn bận không?"], ["不太忙。", "Bú tài máng.", "Không bận lắm."]], [["今天天气真好！", "Jīntiān tiānqì zhēn hǎo!", "Hôm nay trời đẹp thật!"], ["是啊，不冷也不热。", "Shì a, bù lěng yě bú rè.", "Ừ, không lạnh cũng không nóng."]], [["你在看什么书？", "Nǐ zài kàn shénme shū?", "Bạn đọc sách gì đấy?"], ["汉语书。", "Hànyǔ shū.", "Sách tiếng Trung."]], [["你的衣服很好看！", "Nǐ de yīfu hěn hǎokàn!", "Áo bạn đẹp quá!"], ["谢谢！", "Xièxie!", "Cảm ơn nhé!"]]],
  sang: [[["早上好！", "Zǎoshang hǎo!", "Chào buổi sáng!"], ["早！你吃早饭了吗？", "Zǎo! Nǐ chī zǎofàn le ma?", "Chào! Bạn ăn sáng chưa?"]], [["几点上课？", "Jǐ diǎn shàngkè?", "Mấy giờ vào học?"], ["八点半。", "Bā diǎn bàn.", "Tám rưỡi."]], [["你今天起得真早！", "Nǐ jīntiān qǐ de zhēn zǎo!", "Hôm nay bạn dậy sớm thật!"], ["我六点就起床了。", "Wǒ liù diǎn jiù qǐchuáng le.", "Mình dậy từ sáu giờ."]]],
  trua: [[["中午吃什么？", "Zhōngwǔ chī shénme?", "Trưa nay ăn gì?"], ["吃面条儿吧。", "Chī miàntiáor ba.", "Ăn mì đi."]], [["食堂人多吗？", "Shítáng rén duō ma?", "Nhà ăn có đông không?"], ["很多！", "Hěn duō!", "Đông lắm!"]]],
  chieu: [[["下课了，去喝茶吗？", "Xiàkè le, qù hē chá ma?", "Tan học rồi, đi uống trà không?"], ["好，走吧！", "Hǎo, zǒu ba!", "Được, đi thôi!"]], [["晚上看电影吗？", "Wǎnshang kàn diànyǐng ma?", "Tối xem phim không?"], ["好啊，几点？", "Hǎo a, jǐ diǎn?", "Được đấy, mấy giờ?"]], [["今天累吗？", "Jīntiān lèi ma?", "Hôm nay mệt không?"], ["有点儿累。", "Yǒudiǎnr lèi.", "Hơi mệt."]]],
  than: [[["你的电脑好了吗？", "Nǐ de diànnǎo hǎo le ma?", "Máy tính của bạn sửa xong chưa?"], ["好了，谢谢你！", "Hǎo le, xièxie nǐ!", "Xong rồi, cảm ơn bạn!"]], [["明天是我的生日！", "Míngtiān shì wǒ de shēngrì!", "Mai là sinh nhật mình!"], ["真的？我们去吃饭！", "Zhēn de? Wǒmen qù chīfàn!", "Thật à? Mình đi ăn nhé!"]], [["昨天的电影怎么样？", "Zuótiān de diànyǐng zěnmeyàng?", "Phim hôm qua thế nào?"], ["非常好看！", "Fēicháng hǎokàn!", "Hay lắm!"]]],
};
export const GREET: Say[] = [["你好！", "Nǐ hǎo!", "Chào bạn!"], ["早！", "Zǎo!", "Chào buổi sáng!"], ["同学，你好！", "Tóngxué, nǐ hǎo!", "Chào bạn học!"]];
export const SMALL: Record<string, Say[]> = { // câu riêng theo việc đang làm, khi người chơi bắt chuyện với NPC nền
  doc: [["我在看书呢。", "Wǒ zài kàn shū ne.", "Mình đang đọc sách."], ["这本书很好看。", "Zhè běn shū hěn hǎokàn.", "Quyển này hay lắm."]], dienthoai: [["我在等朋友。", "Wǒ zài děng péngyou.", "Mình đang đợi bạn."], ["我在看天气。", "Wǒ zài kàn tiānqì.", "Mình đang xem thời tiết."]], ngoinghi: [["请坐！", "Qǐng zuò!", "Mời bạn ngồi!"], ["我休息一会儿。", "Wǒ xiūxi yíhuìr.", "Mình nghỉ một lát."]], caphe: [["这儿的咖啡很好喝。", "Zhèr de kāfēi hěn hǎohē.", "Cà phê ở đây ngon lắm."], ["我在写作业。", "Wǒ zài xiě zuòyè.", "Mình đang làm bài tập."]],
  tangau: [["我们在说昨天的电影。", "Wǒmen zài shuō zuótiān de diànyǐng.", "Bọn mình đang nói về phim hôm qua."], ["你也来坐吧！", "Nǐ yě lái zuò ba!", "Bạn cũng tới ngồi đi!"]], chupanh: [["这儿真漂亮！", "Zhèr zhēn piàoliang!", "Chỗ này đẹp thật!"]], ngamcanh: [["今天天气真好。", "Jīntiān tiānqì zhēn hǎo.", "Hôm nay trời đẹp thật."]], dabong: [["一起玩儿吧！", "Yìqǐ wánr ba!", "Cùng chơi đi!"]], bongro: [["你会打篮球吗？", "Nǐ huì dǎ lánqiú ma?", "Bạn biết chơi bóng rổ không?"]], bongban: [["我打得不好。", "Wǒ dǎ de bù hǎo.", "Mình chơi không giỏi."]], khoidong: [["我每天都运动。", "Wǒ měi tiān dōu yùndòng.", "Ngày nào mình cũng tập."]], muanuoc: [["天气热，多喝水！", "Tiānqì rè, duō hē shuǐ!", "Trời nóng, uống nhiều nước nhé!"]], quay: [["你好，喝什么？", "Nǐ hǎo, hē shénme?", "Chào bạn, bạn uống gì?"], ["咖啡还是茶？", "Kāfēi háishi chá?", "Cà phê hay trà?"]], di: [["对不起，我要去上课。", "Duìbuqǐ, wǒ yào qù shàngkè.", "Xin lỗi, mình phải đi học."], ["我有点儿忙，再见！", "Wǒ yǒudiǎnr máng, zàijiàn!", "Mình hơi bận, chào nhé!"], ["你好！", "Nǐ hǎo!", "Chào bạn!"]],
};
