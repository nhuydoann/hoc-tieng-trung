// Hội thoại hai chiều. Lời thoại tự viết cho game, dùng từ HSK 1; từ ngoài HSK 1 nằm trong GLOSS để đánh dấu "mở rộng".
// Mỗi nút: câu của NPC và các câu người chơi có thể đáp. Chọn câu chưa hợp thì NPC phản ứng tự nhiên, kèm giải thích ngắn.
import type { Act } from "./npcs";

export type Text = [zh: string, pinyin: string, vi: string];
export type Choice = { text: Text; to: string | null; rel?: number; note?: string; odd?: boolean; set?: string };
export type Node = { text: Text; choices?: Choice[]; end?: boolean };
export type Ctx = { hour: number; act: Act; flags: Set<string>; rel: number; times: number; sunny: boolean };
type Script = { start: (c: Ctx) => string; bye: Text; once?: Record<string, string>; nodes: Record<string, Node | ((c: Ctx) => Node)> };

const n = (zh: string, py: string, vi: string, choices?: Choice[], o: Partial<Node> = {}): Node => ({ text: [zh, py, vi], choices, ...o });
const c = (zh: string, py: string, vi: string, to: string | null, o: Partial<Choice> = {}): Choice => ({ text: [zh, py, vi], to, rel: 1, ...o });
const odd = (zh: string, py: string, vi: string, to: string, note: string): Choice => ({ text: [zh, py, vi], to, rel: 0, odd: true, note });
const end = (zh: string, py: string, vi: string, o: Partial<Node> = {}): Node => ({ text: [zh, py, vi], end: true, ...o });
const meal = (h: number): Text => (h < 10 ? ["早饭", "zǎofàn", "bữa sáng"] : h < 15 ? ["午饭", "wǔfàn", "bữa trưa"] : ["晚饭", "wǎnfàn", "bữa tối"]);

// Từ ngoài danh sách HSK 1 của giáo trình: luôn được đánh dấu "mở rộng" khi xuất hiện
export const GLOSS: Text[] = [
  ["阿姨", "āyí", "cô, bác (gọi thân mật)"],
  ["这么", "zhème", "như thế này"],
  ["姓", "xìng", "họ"],
  ["不错", "búcuò", "không tệ, tốt"],
  ["不行", "bùxíng", "không được"],
  ["慢", "màn", "chậm"],
  ["累", "lèi", "mệt"],
  ["每", "měi", "mỗi"],
  ["一会儿", "yíhuìr", "một lát, lát nữa"],
  ["快", "kuài", "nhanh"],
  ["不用", "búyòng", "không cần"],
  ["西边", "xībian", "phía tây"],
  ["地方", "dìfang", "nơi, chỗ"],
  ["一起", "yìqǐ", "cùng nhau"],
  ["下次", "xià cì", "lần sau"],
  ["咖啡店", "kāfēidiàn", "quán cà phê"],
  ["不见不散", "bú jiàn bú sàn", "không gặp không về"],
  ["等", "děng", "đợi"],
  ["长", "cháng", "dài, lâu"],
  ["但是", "dànshì", "nhưng"],
  ["节", "jié", "tiết (lượng từ của tiết học)"],
  ["有意思", "yǒu yìsi", "thú vị"],
  ["难", "nán", "khó"],
  ["懂", "dǒng", "hiểu"],
  ["英国", "Yīngguó", "nước Anh"],
  ["越南", "Yuènán", "Việt Nam"],
  ["可是", "kěshì", "nhưng mà"],
  ["应该", "yīnggāi", "nên"],
  ["还是", "háishi", "hay là (câu hỏi lựa chọn)"],
  ["踢足球", "tī zúqiú", "đá bóng"],
  ["球", "qiú", "quả bóng"],
  ["踢", "tī", "đá"],
  ["帮", "bāng", "giúp"],
  ["照相", "zhàoxiàng", "chụp ảnh"],
  ["站", "zhàn", "đứng"],
  ["简单", "jiǎndān", "đơn giản"],
  ["试", "shì", "thử"],
  ["巴西", "Bāxī", "Brazil"],
  ["主意", "zhǔyi", "ý kiến"],
  ["照", "zhào", "chụp"],
  ["张", "zhāng", "tấm (lượng từ)"],
  ["打篮球", "dǎ lánqiú", "chơi bóng rổ"],
  ["教", "jiāo", "dạy"],
  ["次", "cì", "lần"],
  ["慢慢", "mànmàn", "từ từ, chậm rãi"],
  ["篮球", "lánqiú", "bóng rổ"],
  ["别忘了", "bié wàng le", "đừng quên"],
  ["兄弟", "xiōngdi", "anh em (thân mật)"],
  ["特别", "tèbié", "đặc biệt, rất"],
  ["教学楼", "jiàoxuélóu", "nhà học"],
  ["自己", "zìjǐ", "bản thân"],
  ["欢迎", "huānyíng", "chào mừng"],
  ["一定", "yídìng", "nhất định"],
  ["遍", "biàn", "lần (từ đầu đến cuối)"],
  ["用", "yòng", "dùng, bằng"],
  ["最近", "zuìjìn", "dạo này"],
  ["重要", "zhòngyào", "quan trọng"],
  ["得", "de", "trợ từ sau động từ, nói làm việc đó thế nào"],
  ["行", "xíng", "được, đồng ý"],
  ["回见", "huí jiàn", "gặp sau nhé"],
  ["回头见", "huítóu jiàn", "lát gặp lại"],
  ["贵姓", "guìxìng", "quý danh (hỏi họ, lịch sự)"],
];

export const TALKS: Record<string, Script> = {
  /* ---------- 周阿姨: như mẹ, hay hỏi ăn chưa ---------- */
  N10: {
    once: { s: "N10.som" },
    bye: ["好，你忙吧。再见！", "Hǎo, nǐ máng ba. Zàijiàn!", "Ừ, cháu bận thì đi đi. Chào cháu!"],
    start: (x) => (!x.flags.has("N10.quen") ? "a" : x.flags.has("N10.som") && x.hour >= 17 ? "s" : x.hour >= 19 ? "t" : x.times % 2 ? "g" : "m"),
    nodes: {
      a: n("你好！你是新学生吗？", "Nǐ hǎo! Nǐ shì xīn xuéshēng ma?", "Chào cháu! Cháu là sinh viên mới à?", [
        c("阿姨好！我是新学生。", "Āyí hǎo! Wǒ shì xīn xuéshēng.", "Cháu chào cô! Cháu là sinh viên mới ạ.", "a1", { rel: 2 }),
        c("是的，我住一零三。", "Shì de, wǒ zhù yī líng sān.", "Vâng, cháu ở phòng 103.", "a1"),
        odd("我是老师。", "Wǒ shì lǎoshī.", "Tôi là giáo viên.", "a0", "Câu này đúng ngữ pháp, nhưng bạn đang là sinh viên: 我是学生 (Wǒ shì xuéshēng)."),
      ]),
      a0: n("老师？你这么小！你是学生吧？", "Lǎoshī? Nǐ zhème xiǎo! Nǐ shì xuéshēng ba?", "Giáo viên á? Trẻ thế này! Cháu là sinh viên chứ?", [
        c("对不起，我是学生。", "Duìbuqǐ, wǒ shì xuéshēng.", "Cháu xin lỗi, cháu là sinh viên ạ.", "a1"), c("是，我是新学生。", "Shì, wǒ shì xīn xuéshēng.", "Vâng, cháu là sinh viên mới.", "a1"),
      ]),
      a1: (x) => { const m = meal(x.hour); return n(`好，好！我姓周。你吃${m[0]}了吗？`, `Hǎo, hǎo! Wǒ xìng Zhōu. Nǐ chī ${m[1]} le ma?`, `Tốt, tốt! Cô họ Chu. Cháu ăn ${m[2]} chưa?`, [
        c("吃了，谢谢阿姨。", "Chī le, xièxie āyí.", "Cháu ăn rồi, cảm ơn cô.", "a2"), c("还没吃呢。", "Hái méi chī ne.", "Cháu chưa ăn ạ.", "a3"),
        odd("我没吃了。", "Wǒ méi chī le.", "Cháu không ăn rồi.", "a3", "Nói \"chưa ăn\" là 还没吃 (hái méi chī). Đã có 没 thì không thêm 了 ở cuối."),
      ]); },
      a2: n("吃了就好。今天天气不错，你想去哪儿？", "Chī le jiù hǎo. Jīntiān tiānqì búcuò, nǐ xiǎng qù nǎr?", "Ăn rồi thì tốt. Hôm nay trời đẹp, cháu định đi đâu?", [
        c("我想去学校里看看。", "Wǒ xiǎng qù xuéxiào li kànkan.", "Cháu muốn đi xem quanh trường.", "a4"), c("我去上课。", "Wǒ qù shàngkè.", "Cháu đi học ạ.", "a5"), c("我想认识新朋友。", "Wǒ xiǎng rènshi xīn péngyou.", "Cháu muốn làm quen bạn mới.", "a6", { rel: 2 }),
      ]),
      a3: n("不吃饭不行！我有包子，你要几个？", "Bù chīfàn bùxíng! Wǒ yǒu bāozi, nǐ yào jǐ ge?", "Không ăn là không được! Cô có bánh bao, cháu lấy mấy cái?", [
        c("我要两个，谢谢阿姨！", "Wǒ yào liǎng ge, xièxie āyí!", "Cháu lấy hai cái, cảm ơn cô!", "a7", { rel: 2 }), c("一个就好，谢谢。", "Yí ge jiù hǎo, xièxie.", "Một cái là đủ ạ, cảm ơn cô.", "a7"),
        odd("我要二个。", "Wǒ yào èr ge.", "Cháu lấy hai cái.", "a7", "Trước lượng từ 个 dùng 两 (liǎng), không dùng 二: 两个 (liǎng ge)."),
      ]),
      a4: end("好！学校很大，也很漂亮。中午回来吃饭！再见！", "Hǎo! Xuéxiào hěn dà, yě hěn piàoliang. Zhōngwǔ huílái chīfàn! Zàijiàn!", "Được! Trường rộng, đẹp lắm. Trưa về ăn cơm nhé! Chào cháu!"),
      a5: end("好好学习！老师来了，你要说“老师好”。再见！", "Hǎohǎo xuéxí! Lǎoshī lái le, nǐ yào shuō “lǎoshī hǎo”. Zàijiàn!", "Học cho tốt nhé! Thầy cô tới thì phải nói \"em chào thầy cô\". Chào cháu!"),
      a6: end("你去外边看看，那儿有很多学生。林晓雨人很好！再见！", "Nǐ qù wàibian kànkan, nàr yǒu hěn duō xuéshēng. Lín Xiǎoyǔ rén hěn hǎo! Zàijiàn!", "Cháu ra ngoài xem, ở đó nhiều sinh viên lắm. Bạn Lâm Hiểu Vũ tốt bụng lắm! Chào cháu!"),
      a7: end("给你！很热，慢点儿吃。再见！", "Gěi nǐ! Hěn rè, màn diǎnr chī. Zàijiàn!", "Của cháu đây! Nóng đấy, ăn từ từ. Chào cháu!"),
      m: (x) => n(x.hour < 10 ? "早！昨天睡得好吗？" : "你回来了！今天累吗？", x.hour < 10 ? "Zǎo! Zuótiān shuì de hǎo ma?" : "Nǐ huílái le! Jīntiān lèi ma?", x.hour < 10 ? "Chào cháu! Hôm qua ngủ ngon không?" : "Cháu về rồi à! Hôm nay mệt không?", x.hour < 10 ? [
        c("睡得很好！阿姨呢？", "Shuì de hěn hǎo! Āyí ne?", "Cháu ngủ ngon lắm! Còn cô ạ?", "m1", { rel: 2 }), c("不太好，有点儿冷。", "Bú tài hǎo, yǒudiǎnr lěng.", "Không ngon lắm, hơi lạnh ạ.", "m2"),
      ] : [c("不累，今天很高兴！", "Bú lèi, jīntiān hěn gāoxìng!", "Không mệt ạ, hôm nay cháu vui lắm!", "m3"), c("有点儿累。", "Yǒudiǎnr lèi.", "Hơi mệt ạ.", "m4")]),
      m1: n("我也很好。我每天六点起床，你几点起床？", "Wǒ yě hěn hǎo. Wǒ měi tiān liù diǎn qǐchuáng, nǐ jǐ diǎn qǐchuáng?", "Cô cũng khỏe. Ngày nào cô cũng dậy lúc sáu giờ, cháu dậy mấy giờ?", [
        c("我七点起床。", "Wǒ qī diǎn qǐchuáng.", "Cháu dậy lúc bảy giờ.", "m5"), odd("我起床七点。", "Wǒ qǐchuáng qī diǎn.", "Cháu dậy bảy giờ.", "m5", "Thời gian đứng trước động từ: 我七点起床 (Wǒ qī diǎn qǐchuáng)."), c("我不知道，我很爱睡觉！", "Wǒ bù zhīdào, wǒ hěn ài shuìjiào!", "Cháu không biết, cháu mê ngủ lắm!", "m6"),
      ]),
      m2: end("晚上多穿一件衣服，多喝热水！再见！", "Wǎnshang duō chuān yí jiàn yīfu, duō hē rè shuǐ! Zàijiàn!", "Tối mặc thêm một chiếc áo, uống nhiều nước nóng vào! Chào cháu!"),
      m3: end("好，好！我看见你高兴，我也高兴。去休息吧！", "Hǎo, hǎo! Wǒ kànjiàn nǐ gāoxìng, wǒ yě gāoxìng. Qù xiūxi ba!", "Tốt, tốt! Thấy cháu vui cô cũng vui. Đi nghỉ đi!"),
      m4: end("那你坐一会儿，喝杯水。晚上早点儿睡！", "Nà nǐ zuò yíhuìr, hē bēi shuǐ. Wǎnshang zǎo diǎnr shuì!", "Vậy cháu ngồi một lát, uống cốc nước. Tối ngủ sớm nhé!"),
      m5: end("七点很好！今天也要好好学习。再见！", "Qī diǎn hěn hǎo! Jīntiān yě yào hǎohǎo xuéxí. Zàijiàn!", "Bảy giờ là tốt! Hôm nay cũng học cho tốt nhé. Chào cháu!"),
      m6: end("哈哈！我女儿也很爱睡觉。快去上课吧，再见！", "Hāha! Wǒ nǚ'ér yě hěn ài shuìjiào. Kuài qù shàngkè ba, zàijiàn!", "Ha ha! Con gái cô cũng mê ngủ. Mau đi học đi, chào cháu!"),
      g: n("你家有几口人？", "Nǐ jiā yǒu jǐ kǒu rén?", "Nhà cháu có mấy người?", [
        c("我家有四口人。", "Wǒ jiā yǒu sì kǒu rén.", "Nhà cháu có bốn người.", "g1"), c("三口人：爸爸、妈妈和我。", "Sān kǒu rén: bàba, māma hé wǒ.", "Ba người: bố, mẹ và cháu.", "g1", { rel: 2 }),
        odd("我家是四人。", "Wǒ jiā shì sì rén.", "Nhà cháu là bốn người.", "g1", "Nói số người trong nhà dùng 有 và lượng từ 口: 我家有四口人."),
      ]),
      g1: n("真好！你想爸爸妈妈吗？", "Zhēn hǎo! Nǐ xiǎng bàba māma ma?", "Tốt quá! Cháu có nhớ bố mẹ không?", [
        c("很想。我晚上给他们打电话。", "Hěn xiǎng. Wǒ wǎnshang gěi tāmen dǎ diànhuà.", "Nhớ lắm ạ. Tối cháu gọi điện cho bố mẹ.", "g2", { rel: 2 }), c("有点儿想。", "Yǒudiǎnr xiǎng.", "Hơi nhớ ạ.", "g2"),
      ]),
      g2: end("想家的时候，来找我说话！再见！", "Xiǎng jiā de shíhou, lái zhǎo wǒ shuōhuà! Zàijiàn!", "Lúc nhớ nhà thì tới nói chuyện với cô! Chào cháu!"),
      s: end("你回来得真早！好学生！去休息吧。", "Nǐ huílái de zhēn zǎo! Hǎo xuéshēng! Qù xiūxi ba.", "Cháu về sớm thật! Ngoan lắm! Đi nghỉ đi."),
      t: n("现在很晚了，你去哪儿？", "Xiànzài hěn wǎn le, nǐ qù nǎr?", "Muộn rồi, cháu đi đâu đấy?", [
        c("我回房间睡觉。", "Wǒ huí fángjiān shuìjiào.", "Cháu về phòng ngủ ạ.", "t1"), c("我去买水，很快回来。", "Wǒ qù mǎi shuǐ, hěn kuài huílái.", "Cháu đi mua nước, về ngay ạ.", "t2", { set: "N10.som" }),
      ]),
      t1: end("好，明天见！", "Hǎo, míngtiān jiàn!", "Ừ, mai gặp nhé!"), t2: end("十一点前要回来！外边冷，多穿衣服。", "Shíyī diǎn qián yào huílái! Wàibian lěng, duō chuān yīfu.", "Phải về trước 11 giờ nhé! Ngoài kia lạnh, mặc thêm áo vào."),
    },
  },
  /* ---------- 林晓雨: ấm áp, nhìn bạn đang làm gì rồi gợi chuyện ---------- */
  N01: {
    once: { h: "N01.hen" }, // cuộc hẹn đã giữ
    bye: ["没关系，你忙吧。下次见！", "Méi guānxi, nǐ máng ba. Xià cì jiàn!", "Không sao, bạn bận thì cứ đi. Lần sau gặp nhé!"],
    start: (x) => (!x.flags.has("N01.quen") ? "a" : x.flags.has("N01.hen") && x.act === "caphe" ? "h" : x.rel >= 6 ? "k" : x.times % 2 ? "b" : "e"),
    nodes: {
      a: (x) => n(x.act === "doc" ? "你好！你也来看书吗？" : "你好！我们是同学吧？", x.act === "doc" ? "Nǐ hǎo! Nǐ yě lái kàn shū ma?" : "Nǐ hǎo! Wǒmen shì tóngxué ba?", x.act === "doc" ? "Chào bạn! Bạn cũng tới đọc sách à?" : "Chào bạn! Mình là bạn học nhỉ?", [
        c("你好！我叫阿南，你呢？", "Nǐ hǎo! Wǒ jiào Ā Nán, nǐ ne?", "Chào bạn! Mình tên A Nam, còn bạn?", "a1", { rel: 2 }), c("是的。你叫什么名字？", "Shì de. Nǐ jiào shénme míngzi?", "Ừ. Bạn tên là gì?", "a1"),
        odd("您贵姓？", "Nín guìxìng?", "Xin hỏi quý danh?", "a9", "您贵姓 rất lịch sự, dùng với người lớn tuổi hoặc trong công việc. Với bạn học hãy hỏi 你叫什么名字?"),
      ]),
      a9: n("哈哈，不用说“您”！我们是同学。我叫林晓雨。你呢？", "Hāha, búyòng shuō “nín”! Wǒmen shì tóngxué. Wǒ jiào Lín Xiǎoyǔ. Nǐ ne?", "Ha ha, không cần nói \"ngài\" đâu! Mình là bạn học mà. Mình tên Lâm Hiểu Vũ. Còn bạn?", [c("我叫阿南。", "Wǒ jiào Ā Nán.", "Mình tên A Nam.", "a2")]),
      a1: n("我叫林晓雨，西安人。认识你很高兴！", "Wǒ jiào Lín Xiǎoyǔ, Xī'ān rén. Rènshi nǐ hěn gāoxìng!", "Mình là Lâm Hiểu Vũ, người Tây An. Rất vui được quen bạn!", [
        c("认识你我也很高兴！", "Rènshi nǐ wǒ yě hěn gāoxìng!", "Mình cũng rất vui được quen bạn!", "a2", { rel: 2 }), c("西安是什么地方？", "Xī'ān shì shénme dìfang?", "Tây An là nơi nào vậy?", "a3"),
        odd("不客气。", "Bú kèqi.", "Không có gì.", "a2", "不客气 dùng để đáp lại 谢谢. Ở đây nên đáp 认识你我也很高兴."),
      ]),
      a3: n("西安在中国的西边，那儿的面条儿很好吃！", "Xī'ān zài Zhōngguó de xībian, nàr de miàntiáor hěn hǎochī!", "Tây An ở phía tây Trung Quốc, mì ở đó ngon lắm!", [c("我喜欢吃面条儿！", "Wǒ xǐhuan chī miàntiáor!", "Mình thích ăn mì!", "a2", { rel: 2 }), c("我想去看看。", "Wǒ xiǎng qù kànkan.", "Mình muốn tới đó xem.", "a2")]),
      a2: n("你喜欢喝什么？我非常喜欢喝茶。", "Nǐ xǐhuan hē shénme? Wǒ fēicháng xǐhuan hē chá.", "Bạn thích uống gì? Mình cực thích uống trà.", [
        c("我也喜欢喝茶！", "Wǒ yě xǐhuan hē chá!", "Mình cũng thích uống trà!", "a4", { rel: 2, set: "N01.tra" }), c("我喜欢喝牛奶。", "Wǒ xǐhuan hē niúnǎi.", "Mình thích uống sữa.", "a5", { set: "N01.sua" }), odd("我喜欢吃茶。", "Wǒ xǐhuan chī chá.", "Mình thích ăn trà.", "a6", "Trà là đồ uống nên dùng 喝 (hē): 喝茶."),
      ]),
      a4: n("太好了！下午我们去喝茶，好吗？", "Tài hǎo le! Xiàwǔ wǒmen qù hē chá, hǎo ma?", "Tuyệt quá! Chiều mình đi uống trà nhé?", [c("好啊！几点？", "Hǎo a! Jǐ diǎn?", "Được đấy! Mấy giờ?", "a7", { rel: 2, set: "N01.hen" }), c("对不起，我下午有课。", "Duìbuqǐ, wǒ xiàwǔ yǒu kè.", "Xin lỗi, chiều mình có tiết.", "a8")]),
      a5: n("牛奶很好喝，早上喝牛奶非常好。下次我们一起去喝东西，好吗？", "Niúnǎi hěn hǎohē, zǎoshang hē niúnǎi fēicháng hǎo. Xià cì wǒmen yìqǐ qù hē dōngxi, hǎo ma?", "Sữa ngon mà, sáng uống sữa rất tốt. Lần sau mình cùng đi uống gì đó nhé?", [c("好啊！几点？", "Hǎo a! Jǐ diǎn?", "Được đấy! Mấy giờ?", "a7", { rel: 2, set: "N01.hen" }), c("我现在很忙，下次吧。", "Wǒ xiànzài hěn máng, xià cì ba.", "Giờ mình bận lắm, để lần sau nhé.", "a8")]),
      a6: n("哈哈，茶不能吃，要“喝”茶！我们下午去喝茶吧？", "Hāha, chá bù néng chī, yào “hē” chá! Wǒmen xiàwǔ qù hē chá ba?", "Ha ha, trà không ăn được, phải là \"uống\" trà! Chiều mình đi uống trà nhé?", [c("好，我们去喝茶！", "Hǎo, wǒmen qù hē chá!", "Được, mình đi uống trà!", "a7", { rel: 2, set: "N01.hen" }), c("谢谢你！下次吧。", "Xièxie nǐ! Xià cì ba.", "Cảm ơn bạn! Để lần sau nhé.", "a8")]),
      a7: end("晚上七点，在咖啡店见！不见不散！", "Wǎnshang qī diǎn, zài kāfēidiàn jiàn! Bú jiàn bú sàn!", "Bảy giờ tối, gặp ở quán cà phê! Không gặp không về nhé!"),
      a8: end("没关系！那我们下次去。再见！", "Méi guānxi! Nà wǒmen xià cì qù. Zàijiàn!", "Không sao! Vậy lần sau mình đi. Chào bạn!"),
      h: n("你来了！我在等你呢。你想喝什么？", "Nǐ lái le! Wǒ zài děng nǐ ne. Nǐ xiǎng hē shénme?", "Bạn tới rồi! Mình đang đợi bạn này. Bạn muốn uống gì?", [
        c("请给我一杯热茶。", "Qǐng gěi wǒ yì bēi rè chá.", "Cho mình một cốc trà nóng.", "h1", { rel: 3, set: "N01.gap" }), c("我想喝牛奶，你呢？", "Wǒ xiǎng hē niúnǎi, nǐ ne?", "Mình muốn uống sữa, còn bạn?", "h1", { rel: 3, set: "N01.gap" }), odd("一个茶。", "Yí ge chá.", "(chưa tự nhiên) Một cái trà.", "h1", "Trà đếm bằng cốc: 一杯茶 (yì bēi chá)."),
      ]),
      h1: n("好！你来中国多长时间了？喜欢这儿吗？", "Hǎo! Nǐ lái Zhōngguó duō cháng shíjiān le? Xǐhuan zhèr ma?", "Được! Bạn tới Trung Quốc bao lâu rồi? Có thích ở đây không?", [c("很喜欢！这儿的人都很好。", "Hěn xǐhuan! Zhèr de rén dōu hěn hǎo.", "Thích lắm! Người ở đây đều rất tốt.", "h2", { rel: 2 }), c("喜欢，但是我有点儿想家。", "Xǐhuan, dànshì wǒ yǒudiǎnr xiǎng jiā.", "Thích, nhưng mình hơi nhớ nhà.", "h3", { rel: 2 })]),
      h2: end("我真高兴！明天也来吧。再见！", "Wǒ zhēn gāoxìng! Míngtiān yě lái ba. Zàijiàn!", "Mình vui quá! Mai cũng tới nhé. Chào bạn!"),
      h3: end("我知道，我也想家。想家的时候，给我打电话吧！", "Wǒ zhīdào, wǒ yě xiǎng jiā. Xiǎng jiā de shíhou, gěi wǒ dǎ diànhuà ba!", "Mình hiểu, mình cũng nhớ nhà. Lúc nào nhớ nhà thì gọi cho mình nhé!"),
      b: (x) => n(x.hour < 12 ? "早上好！今天你有几节课？" : "下午好！今天的课怎么样？", x.hour < 12 ? "Zǎoshang hǎo! Jīntiān nǐ yǒu jǐ jié kè?" : "Xiàwǔ hǎo! Jīntiān de kè zěnmeyàng?", x.hour < 12 ? "Chào buổi sáng! Hôm nay bạn có mấy tiết?" : "Chào buổi chiều! Tiết học hôm nay thế nào?", x.hour < 12 ? [c("我有两节课。你呢？", "Wǒ yǒu liǎng jié kè. Nǐ ne?", "Mình có hai tiết. Còn bạn?", "b1"), c("今天没有课！", "Jīntiān méiyǒu kè!", "Hôm nay không có tiết!", "b2")] : [c("很有意思！", "Hěn yǒu yìsi!", "Thú vị lắm!", "b1"), c("有点儿难，我不太懂。", "Yǒudiǎnr nán, wǒ bú tài dǒng.", "Hơi khó, mình không hiểu lắm.", "b3", { rel: 2 })]),
      b1: end("真好！我一会儿去看书。你有问题，可以问我！", "Zhēn hǎo! Wǒ yíhuìr qù kàn shū. Nǐ yǒu wèntí, kěyǐ wèn wǒ!", "Hay quá! Lát nữa mình đi đọc sách. Có gì chưa hiểu cứ hỏi mình nhé!"),
      b2: end("太好了！你去外边走走吧，今天天气很好。", "Tài hǎo le! Nǐ qù wàibian zǒuzou ba, jīntiān tiānqì hěn hǎo.", "Tuyệt! Bạn ra ngoài dạo đi, hôm nay trời đẹp lắm."),
      b3: end("没事儿！我们一起学习，你能学好！", "Méi shìr! Wǒmen yìqǐ xuéxí, nǐ néng xuéhǎo!", "Không sao! Mình cùng học, bạn sẽ học tốt mà!"),
      e: n("你看，大卫在那边！你认识他吗？", "Nǐ kàn, Dàwèi zài nàbian! Nǐ rènshi tā ma?", "Nhìn kìa, David ở đằng kia! Bạn quen bạn ấy không?", [c("认识，他是我朋友。", "Rènshi, tā shì wǒ péngyou.", "Quen, bạn ấy là bạn mình.", "e1"), c("不认识。他是谁？", "Bú rènshi. Tā shì shéi?", "Không quen. Bạn ấy là ai?", "e2"), odd("我不知道他。", "Wǒ bù zhīdào tā.", "(chưa tự nhiên) Tôi không biết anh ấy.", "e2", "Quen một người dùng 认识 (rènshi): 我不认识他. 知道 dùng cho việc, thông tin.")]),
      e1: end("他人很好，也很爱吃！我去找他，再见！", "Tā rén hěn hǎo, yě hěn ài chī! Wǒ qù zhǎo tā, zàijiàn!", "Bạn ấy tốt bụng, cũng rất mê ăn! Mình đi tìm bạn ấy đây, chào nhé!"),
      e2: end("他是英国人，也是我们的同学。你去和他说说话吧！", "Tā shì Yīngguó rén, yě shì wǒmen de tóngxué. Nǐ qù hé tā shuōshuo huà ba!", "Bạn ấy người Anh, cũng là bạn học của mình. Bạn tới nói chuyện với bạn ấy đi!"),
      k: (x) => n(x.flags.has("N01.tra") ? "好朋友，你来了！今天还想喝茶吗？" : "好朋友，你来了！这几天忙吗？", x.flags.has("N01.tra") ? "Hǎo péngyou, nǐ lái le! Jīntiān hái xiǎng hē chá ma?" : "Hǎo péngyou, nǐ lái le! Zhè jǐ tiān máng ma?", x.flags.has("N01.tra") ? "Bạn thân tới rồi! Hôm nay còn muốn uống trà không?" : "Bạn thân tới rồi! Mấy hôm nay bận không?", x.flags.has("N01.tra") ? [c("想！我们去吧。", "Xiǎng! Wǒmen qù ba.", "Muốn! Mình đi thôi.", "k1"), c("今天不想喝茶，想喝水。", "Jīntiān bù xiǎng hē chá, xiǎng hē shuǐ.", "Hôm nay không muốn uống trà, muốn uống nước.", "k2")] : [c("不忙，我想和你说说话。", "Bù máng, wǒ xiǎng hé nǐ shuōshuo huà.", "Không bận, mình muốn nói chuyện với bạn.", "k1"), c("很忙，我每天都学习。", "Hěn máng, wǒ měi tiān dōu xuéxí.", "Bận lắm, ngày nào mình cũng học.", "k2")]),
      k1: end("好！晚上七点，咖啡店，不见不散！", "Hǎo! Wǎnshang qī diǎn, kāfēidiàn, bú jiàn bú sàn!", "Được! Bảy giờ tối, quán cà phê, không gặp không về!"),
      k2: end("好的，也要多休息。再见！", "Hǎo de, yě yào duō xiūxi. Zàijiàn!", "Ừ, nhớ nghỉ ngơi nhiều nhé. Chào bạn!"),
    },
  },
  /* ---------- 大卫: tốt bụng, vụng về, hay nói sai để bạn sửa ---------- */
  N02: {
    bye: ["哦，好！再见，朋友！", "Ò, hǎo! Zàijiàn, péngyou!", "Ồ, được! Tạm biệt bạn!"],
    start: (x) => (!x.flags.has("N02.quen") ? "a" : x.act === "dabong" ? "f" : x.rel >= 5 ? "k" : "b"),
    nodes: {
      a: n("你……你好！我叫大卫，我是……英国人！", "Nǐ... nǐ hǎo! Wǒ jiào Dàwèi, wǒ shì... Yīngguó rén!", "Chào... chào bạn! Mình tên David, mình là... người Anh!", [
        c("你好，大卫！你的汉语很好！", "Nǐ hǎo, Dàwèi! Nǐ de Hànyǔ hěn hǎo!", "Chào David! Tiếng Trung của bạn tốt lắm!", "a1", { rel: 2 }), c("你好！我是越南人。", "Nǐ hǎo! Wǒ shì Yuènán rén.", "Chào bạn! Mình là người Việt Nam.", "a2", { set: "N02.vn" }), c("你好！我也是新学生。", "Nǐ hǎo! Wǒ yě shì xīn xuéshēng.", "Chào bạn! Mình cũng là sinh viên mới.", "a3"),
      ]),
      a1: n("真的吗？谢谢！可是老师说我的汉字不好看。", "Zhēn de ma? Xièxie! Kěshì lǎoshī shuō wǒ de Hànzì bù hǎokàn.", "Thật à? Cảm ơn! Nhưng thầy bảo chữ Hán của mình không đẹp.", [c("没关系，多写就好了。", "Méi guānxi, duō xiě jiù hǎo le.", "Không sao, viết nhiều là đẹp thôi.", "a4", { rel: 2 }), c("我的也不好看！", "Wǒ de yě bù hǎokàn!", "Chữ mình cũng không đẹp!", "a5", { rel: 2 })]),
      a2: n("越南！越南的面条儿很好吃，是吗？", "Yuènán! Yuènán de miàntiáor hěn hǎochī, shì ma?", "Việt Nam! Mì của Việt Nam ngon lắm, đúng không?", [c("是，非常好吃！", "Shì, fēicháng hǎochī!", "Đúng, ngon lắm!", "a6"), c("是，我会做！", "Shì, wǒ huì zuò!", "Đúng, mình biết nấu đấy!", "a6", { rel: 3, set: "N02.nau" })]),
      a3: n("太好了！你家有几……几个人？", "Tài hǎo le! Nǐ jiā yǒu jǐ... jǐ ge rén?", "Tuyệt quá! Nhà bạn có mấy... mấy người?", [c("应该说“几口人”。我家有四口人。", "Yīnggāi shuō “jǐ kǒu rén”. Wǒ jiā yǒu sì kǒu rén.", "Nên nói 几口人. Nhà mình có bốn người.", "a7", { rel: 2 }), c("四个人。你家呢？", "Sì ge rén. Nǐ jiā ne?", "Bốn người. Còn nhà bạn?", "a8")]),
      a4: end("好！我今天写二十个汉字！谢谢你，再见！", "Hǎo! Wǒ jīntiān xiě èrshí ge Hànzì! Xièxie nǐ, zàijiàn!", "Được! Hôm nay mình viết hai mươi chữ Hán! Cảm ơn bạn, chào nhé!"),
      a5: end("哈哈！那我们是朋友了！明天我们去写汉字吧！", "Hāha! Nà wǒmen shì péngyou le! Míngtiān wǒmen qù xiě Hànzì ba!", "Ha ha! Vậy mình là bạn rồi! Mai mình đi viết chữ Hán nhé!"),
      a6: end("我想吃！哦，几点了？我要去吃饭了。再见！", "Wǒ xiǎng chī! Ò, jǐ diǎn le? Wǒ yào qù chīfàn le. Zàijiàn!", "Mình muốn ăn! Ồ, mấy giờ rồi? Mình phải đi ăn đây. Chào nhé!"),
      a7: end("啊，“几口人”！谢谢你！我家有三口人。下次见！", "À, “jǐ kǒu rén”! Xièxie nǐ! Wǒ jiā yǒu sān kǒu rén. Xià cì jiàn!", "À, 几口人! Cảm ơn bạn! Nhà mình có ba người. Lần sau gặp!"),
      a8: end("三个人，还有一只小狗！它很好玩儿。再见！", "Sān ge rén, hái yǒu yì zhī xiǎo gǒu! Tā hěn hǎowánr. Zàijiàn!", "Ba người, còn một chú chó con! Nó vui lắm. Chào nhé!"),
      b: (x) => n(x.hour < 11 ? "我……我的书在哪儿？你看见我的书了吗？" : "你说，中午吃饺子好，还是吃面条儿好？", x.hour < 11 ? "Wǒ... wǒ de shū zài nǎr? Nǐ kànjiàn wǒ de shū le ma?" : "Nǐ shuō, zhōngwǔ chī jiǎozi hǎo, háishi chī miàntiáor hǎo?", x.hour < 11 ? "Sách... sách của mình đâu nhỉ? Bạn có thấy sách của mình không?" : "Bạn bảo xem, ăn sủi cảo hay ăn mì thì hơn?", x.hour < 11 ? [c("在你后边！", "Zài nǐ hòubian!", "Ở sau lưng bạn kìa!", "b1", { rel: 2 }), c("没看见。你去房间看看。", "Méi kànjiàn. Nǐ qù fángjiān kànkan.", "Không thấy. Bạn về phòng xem thử.", "b2"), odd("你的书是在书。", "Nǐ de shū shì zài shū.", "Sách của bạn là ở sách.", "b1", "Nói vị trí: đồ vật + 在 + chỗ, ví dụ 你的书在桌子上 (Nǐ de shū zài zhuōzi shang).")] : [c("饺子好吃！", "Jiǎozi hǎochī!", "Sủi cảo ngon!", "b3"), c("都好吃！", "Dōu hǎochī!", "Món nào cũng ngon!", "b4", { rel: 2 })]),
      b1: end("啊！在这儿！太谢谢你了！我去上课了。", "À! Zài zhèr! Tài xièxie nǐ le! Wǒ qù shàngkè le.", "A! Ở đây rồi! Cảm ơn bạn nhiều quá! Mình đi học đây."), b2: end("对！书在房间的桌子上！谢谢，再见！", "Duì! Shū zài fángjiān de zhuōzi shang! Xièxie, zàijiàn!", "Đúng rồi! Sách ở trên bàn trong phòng! Cảm ơn, chào nhé!"),
      b3: end("好！我要吃三十个饺子！哈哈，再见！", "Hǎo! Wǒ yào chī sānshí ge jiǎozi! Hāha, zàijiàn!", "Được! Mình sẽ ăn ba mươi cái sủi cảo! Ha ha, chào nhé!"), b4: end("那我都吃！你真是我的好朋友！", "Nà wǒ dōu chī! Nǐ zhēn shì wǒ de hǎo péngyou!", "Vậy mình ăn hết! Bạn đúng là bạn tốt của mình!"),
      f: n("你会踢足球吗？来玩儿吧！", "Nǐ huì tī zúqiú ma? Lái wánr ba!", "Bạn biết đá bóng không? Vào chơi đi!", [c("会一点儿。", "Huì yìdiǎnr.", "Biết một chút.", "f1", { rel: 2 }), c("我不会，我看你们玩儿。", "Wǒ bú huì, wǒ kàn nǐmen wánr.", "Mình không biết, mình xem các bạn chơi.", "f2")]),
      f1: end("太好了！那边还有一个球，你去玩儿吧！", "Tài hǎo le! Nàbian hái yǒu yí ge qiú, nǐ qù wánr ba!", "Tuyệt! Bên kia còn một quả bóng, bạn ra chơi đi!"), f2: end("好！你坐那儿看吧，我踢得很好！", "Hǎo! Nǐ zuò nàr kàn ba, wǒ tī de hěn hǎo!", "Được! Bạn ngồi kia xem nhé, mình đá giỏi lắm!"),
      k: (x) => n(x.flags.has("N02.nau") ? "朋友！你说你会做越南面条儿，什么时候做？" : "朋友！我今天会写你的名字了！你看！", x.flags.has("N02.nau") ? "Péngyou! Nǐ shuō nǐ huì zuò Yuènán miàntiáor, shénme shíhou zuò?" : "Péngyou! Wǒ jīntiān huì xiě nǐ de míngzi le! Nǐ kàn!", x.flags.has("N02.nau") ? "Bạn ơi! Bạn nói biết nấu mì Việt Nam, bao giờ nấu thế?" : "Bạn ơi! Hôm nay mình biết viết tên bạn rồi! Xem này!", x.flags.has("N02.nau") ? [c("星期六来我这儿吃吧！", "Xīngqīliù lái wǒ zhèr chī ba!", "Thứ bảy tới chỗ mình ăn đi!", "k1", { rel: 2 }), c("明天吧，我去买菜。", "Míngtiān ba, wǒ qù mǎi cài.", "Mai nhé, để mình đi mua đồ ăn.", "k1", { rel: 2 })] : [c("写得真漂亮！", "Xiě de zhēn piàoliang!", "Viết đẹp thật!", "k2", { rel: 2 }), c("谢谢你，大卫！", "Xièxie nǐ, Dàwèi!", "Cảm ơn David!", "k2")]),
      k1: end("太好了！我买水果来！再见！", "Tài hǎo le! Wǒ mǎi shuǐguǒ lái! Zàijiàn!", "Tuyệt quá! Mình sẽ mua hoa quả tới! Chào nhé!"), k2: end("哈哈！明天我写三十个字！再见！", "Hāha! Míngtiān wǒ xiě sānshí ge zì! Zàijiàn!", "Ha ha! Mai mình viết ba mươi chữ! Chào nhé!"),
    },
  },
  /* ---------- 玛丽亚: thẳng thắn, thích chụp ảnh ---------- */
  N03: {
    bye: ["好的，回头见！", "Hǎo de, huítóu jiàn!", "Ừ, lát gặp lại!"],
    start: (x) => (!x.flags.has("N03.quen") ? "a" : x.act === "caphe" ? "q" : x.rel >= 5 ? "k" : "b"),
    nodes: {
      a: (x) => n(x.act === "chupanh" ? "你好！你能帮我照张相吗？" : "你好！你是我们学校的学生吗？", x.act === "chupanh" ? "Nǐ hǎo! Nǐ néng bāng wǒ zhào zhāng xiàng ma?" : "Nǐ hǎo! Nǐ shì wǒmen xuéxiào de xuéshēng ma?", x.act === "chupanh" ? "Chào bạn! Bạn chụp giúp mình một tấm ảnh được không?" : "Chào bạn! Bạn là sinh viên trường mình à?", x.act === "chupanh" ? [
        c("可以！请站在那儿。", "Kěyǐ! Qǐng zhàn zài nàr.", "Được! Bạn đứng ra kia nhé.", "a1", { rel: 2 }), c("对不起，我不会。", "Duìbuqǐ, wǒ bú huì.", "Xin lỗi, mình không biết chụp.", "a2"), odd("我能帮照相。", "Wǒ néng bāng zhàoxiàng.", "Mình có thể giúp chụp.", "a1", "帮 cần có người được giúp: 我帮你照相 (Wǒ bāng nǐ zhàoxiàng)."),
      ] : [c("是的，我是新学生。", "Shì de, wǒ shì xīn xuéshēng.", "Đúng rồi, mình là sinh viên mới.", "a3"), c("是，你呢？", "Shì, nǐ ne?", "Ừ, còn bạn?", "a3")]),
      a1: n("好了吗？给我看看！哇，真漂亮！谢谢你！", "Hǎo le ma? Gěi wǒ kànkan! Wà, zhēn piàoliang! Xièxie nǐ!", "Xong chưa? Cho mình xem nào! Oa, đẹp quá! Cảm ơn bạn!", [c("不客气！", "Bú kèqi!", "Không có gì!", "a4"), c("你很漂亮，这儿也很漂亮。", "Nǐ hěn piàoliang, zhèr yě hěn piàoliang.", "Bạn đẹp, chỗ này cũng đẹp.", "a4", { rel: 2 }), odd("再见！", "Zàijiàn!", "Tạm biệt!", "a4", "Người ta vừa cảm ơn, hãy đáp 不客气 (Bú kèqi) trước đã.")]),
      a2: n("没关系，很简单！你看，点这里就可以了。", "Méi guānxi, hěn jiǎndān! Nǐ kàn, diǎn zhèlǐ jiù kěyǐ le.", "Không sao, dễ lắm! Bạn xem, bấm chỗ này là được.", [c("好，我试试。", "Hǎo, wǒ shìshi.", "Được, để mình thử.", "a1", { rel: 2 }), c("这里吗？", "Zhèlǐ ma?", "Chỗ này à?", "a1")]),
      a3: n("我叫玛丽亚，巴西人。我很喜欢照相，你呢？", "Wǒ jiào Mǎlìyà, Bāxī rén. Wǒ hěn xǐhuan zhàoxiàng, nǐ ne?", "Mình là Maria, người Brazil. Mình rất thích chụp ảnh, còn bạn?", [c("我也喜欢！", "Wǒ yě xǐhuan!", "Mình cũng thích!", "a5", { rel: 2, set: "N03.anh" }), c("我喜欢看书。", "Wǒ xǐhuan kàn shū.", "Mình thích đọc sách.", "a6", { set: "N03.sach" })]),
      a4: n("我叫玛丽亚，巴西人。你喜欢照相吗？", "Wǒ jiào Mǎlìyà, Bāxī rén. Nǐ xǐhuan zhàoxiàng ma?", "Mình là Maria, người Brazil. Bạn thích chụp ảnh không?", [c("我也喜欢！", "Wǒ yě xǐhuan!", "Mình cũng thích!", "a5", { rel: 2, set: "N03.anh" }), c("不太喜欢，我喜欢看书。", "Bú tài xǐhuan, wǒ xǐhuan kàn shū.", "Không thích lắm, mình thích đọc sách.", "a6", { set: "N03.sach" })]),
      a5: end("太好了！星期天我们去照相吧！再见！", "Tài hǎo le! Xīngqītiān wǒmen qù zhàoxiàng ba! Zàijiàn!", "Tuyệt quá! Chủ nhật mình đi chụp ảnh nhé! Chào bạn!"), a6: end("那你去问林晓雨，她有很多书。再见！", "Nà nǐ qù wèn Lín Xiǎoyǔ, tā yǒu hěn duō shū. Zàijiàn!", "Vậy bạn hỏi Lâm Hiểu Vũ ấy, bạn ấy có nhiều sách lắm. Chào bạn!"),
      b: n("你来看！这个好看，还是那个好看？", "Nǐ lái kàn! Zhège hǎokàn, háishi nàge hǎokàn?", "Bạn xem này! Tấm này đẹp hay tấm kia đẹp?", [c("这个好看。", "Zhège hǎokàn.", "Tấm này đẹp.", "b1"), c("都很好看！", "Dōu hěn hǎokàn!", "Tấm nào cũng đẹp!", "b2"), c("我觉得那个不太好看。", "Wǒ juéde nàge bú tài hǎokàn.", "Mình thấy tấm kia không đẹp lắm.", "b3", { rel: 2 })]),
      b1: end("我也觉得！谢谢，我再去那边看看。", "Wǒ yě juéde! Xièxie, wǒ zài qù nàbian kànkan.", "Mình cũng thấy thế! Cảm ơn, mình qua bên kia xem tiếp."), b2: end("你真会说话！哈哈，再见！", "Nǐ zhēn huì shuōhuà! Hāha, zàijiàn!", "Bạn khéo nói thật! Ha ha, chào nhé!"), b3: end("是啊，那天下雨了。谢谢你说真话！", "Shì a, nà tiān xià yǔ le. Xièxie nǐ shuō zhēn huà!", "Ừ, hôm đó trời mưa. Cảm ơn bạn đã nói thật!"),
      q: n("请问，这个面包里有没有鸡蛋？我不能吃鸡蛋。", "Qǐngwèn, zhège miànbāo li yǒu méiyǒu jīdàn? Wǒ bù néng chī jīdàn.", "Cho mình hỏi, bánh mì này có trứng không? Mình không ăn được trứng.", [c("我不知道，我们去问问服务员。", "Wǒ bù zhīdào, wǒmen qù wènwen fúwùyuán.", "Mình không biết, mình đi hỏi nhân viên nhé.", "q1", { rel: 3 }), c("你可以吃水果。", "Nǐ kěyǐ chī shuǐguǒ.", "Bạn có thể ăn hoa quả.", "q2", { rel: 2 }), odd("没关系，吃吧！", "Méi guānxi, chī ba!", "Không sao đâu, ăn đi!", "q3", "Người ta vừa nói không ăn được trứng. Hãy hỏi nhân viên trước: 问问服务员.")]),
      q1: end("好主意！你真好，谢谢！", "Hǎo zhǔyi! Nǐ zhēn hǎo, xièxie!", "Ý hay đấy! Bạn tốt quá, cảm ơn nhé!"), q2: end("对，苹果很好！谢谢你。", "Duì, píngguǒ hěn hǎo! Xièxie nǐ.", "Đúng rồi, táo cũng được! Cảm ơn bạn."), q3: end("不行，不行！我吃鸡蛋会生病。我去问服务员。", "Bùxíng, bùxíng! Wǒ chī jīdàn huì shēngbìng. Wǒ qù wèn fúwùyuán.", "Không được đâu! Mình ăn trứng sẽ bị ốm. Mình đi hỏi nhân viên đây."),
      k: n("朋友！来，我们两个人照一张！", "Péngyou! Lái, wǒmen liǎng ge rén zhào yì zhāng!", "Bạn ơi! Lại đây, hai đứa mình chụp một tấm!", [c("好！一、二、三！", "Hǎo! Yī, èr, sān!", "Được! Một, hai, ba!", "k1", { rel: 2 }), c("今天我不好看，明天吧！", "Jīntiān wǒ bù hǎokàn, míngtiān ba!", "Hôm nay mình không đẹp, để mai đi!", "k2")]),
      k1: end("真好看！晚上我给你。再见！", "Zhēn hǎokàn! Wǎnshang wǒ gěi nǐ. Zàijiàn!", "Đẹp thật! Tối mình gửi bạn. Chào nhé!"), k2: end("哪里！你今天很好看！好，明天见！", "Nǎli! Nǐ jīntiān hěn hǎokàn! Hǎo, míngtiān jiàn!", "Đâu có! Hôm nay bạn đẹp mà! Được, mai gặp!"),
    },
  },
  /* ---------- 陈浩: nói nhanh, nghĩa khí, mê bóng rổ ---------- */
  N04: {
    bye: ["行，回见！", "Xíng, huí jiàn!", "Được, gặp sau nhé!"],
    start: (x) => (!x.flags.has("N04.quen") ? "a" : x.act !== "bongro" && x.times % 2 ? "r" : x.rel >= 5 ? "k" : "b"),
    nodes: {
      a: n("嘿！新同学吧？我叫陈浩，北京人！你会打篮球吗？", "Hēi! Xīn tóngxué ba? Wǒ jiào Chén Hào, Běijīng rén! Nǐ huì dǎ lánqiú ma?", "Ê! Bạn mới à? Mình là Trần Hạo, người Bắc Kinh! Biết chơi bóng rổ không?", [
        c("会一点儿。你打得真好！", "Huì yìdiǎnr. Nǐ dǎ de zhēn hǎo!", "Biết một chút. Bạn chơi giỏi thật!", "a1", { rel: 2 }), c("我不会，你能教我吗？", "Wǒ bú huì, nǐ néng jiāo wǒ ma?", "Mình không biết, bạn dạy mình được không?", "a2", { rel: 2, set: "N04.day" }), c("对不起，请再说一次，好吗？", "Duìbuqǐ, qǐng zài shuō yí cì, hǎo ma?", "Xin lỗi, bạn nói lại một lần được không?", "a3"),
      ]),
      a1: n("哈哈，我天天打！你喜欢看球还是打球？", "Hāha, wǒ tiāntiān dǎ! Nǐ xǐhuan kàn qiú háishi dǎ qiú?", "Ha ha, ngày nào mình cũng chơi! Bạn thích xem bóng hay chơi bóng?", [c("我喜欢打球！", "Wǒ xǐhuan dǎ qiú!", "Mình thích chơi bóng!", "a4", { rel: 2 }), c("我喜欢看球。", "Wǒ xǐhuan kàn qiú.", "Mình thích xem bóng.", "a5"), odd("我喜欢。", "Wǒ xǐhuan.", "Mình thích.", "a6", "Câu hỏi có 还是 (hay là) thì phải chọn một: 我喜欢看球 hoặc 我喜欢打球.")]),
      a2: n("没问题！你什么时候有时间？", "Méi wèntí! Nǐ shénme shíhou yǒu shíjiān?", "Không thành vấn đề! Khi nào bạn rảnh?", [c("明天下午四点，可以吗？", "Míngtiān xiàwǔ sì diǎn, kěyǐ ma?", "Bốn giờ chiều mai được không?", "a7", { rel: 2 }), c("星期六吧。", "Xīngqīliù ba.", "Thứ bảy nhé.", "a7")]),
      a3: n("好，我慢慢说：你、会、打、篮球、吗？", "Hǎo, wǒ mànmàn shuō: nǐ, huì, dǎ, lánqiú, ma?", "Được, mình nói chậm: bạn, biết, chơi, bóng rổ, không?", [c("啊，我会一点儿。", "À, wǒ huì yìdiǎnr.", "À, mình biết một chút.", "a4"), c("我不会，你能教我吗？", "Wǒ bú huì, nǐ néng jiāo wǒ ma?", "Mình không biết, bạn dạy mình được không?", "a2", { rel: 2, set: "N04.day" })]),
      a4: end("太好了！下午四点我们都在这儿，来玩儿吧！", "Tài hǎo le! Xiàwǔ sì diǎn wǒmen dōu zài zhèr, lái wánr ba!", "Quá tốt! Bốn giờ chiều bọn mình đều ở đây, tới chơi đi!"), a5: end("那你坐那儿看，我打得很好看！哈哈！", "Nà nǐ zuò nàr kàn, wǒ dǎ de hěn hǎokàn! Hāha!", "Vậy bạn ngồi kia xem, mình chơi đẹp lắm! Ha ha!"), a6: end("哈哈，喜欢什么？没事儿，下次再说。回见！", "Hāha, xǐhuan shénme? Méi shìr, xià cì zài shuō. Huí jiàn!", "Ha ha, thích gì cơ? Không sao, lần sau nói tiếp. Gặp sau nhé!"), a7: end("行！我等你，别忘了！", "Xíng! Wǒ děng nǐ, bié wàng le!", "Được! Mình đợi, đừng quên đấy!"),
      b: n("你来了！等我一下，我喝口水。今天真热！", "Nǐ lái le! Děng wǒ yíxià, wǒ hē kǒu shuǐ. Jīntiān zhēn rè!", "Bạn tới rồi! Đợi mình chút, mình uống ngụm nước. Hôm nay nóng thật!", [c("你打了几个小时？", "Nǐ dǎ le jǐ ge xiǎoshí?", "Bạn chơi mấy tiếng rồi?", "b1"), c("多喝点儿水，休息一下吧。", "Duō hē diǎnr shuǐ, xiūxi yíxià ba.", "Uống nhiều nước vào, nghỉ một chút đi.", "b2", { rel: 2 }), odd("你打了几点？", "Nǐ dǎ le jǐ diǎn?", "Bạn chơi mấy giờ?", "b1", "Hỏi kéo dài bao lâu dùng 几个小时 (jǐ ge xiǎoshí). 几点 hỏi thời điểm.")]),
      b1: end("两个小时！还想打！你也来吧！", "Liǎng ge xiǎoshí! Hái xiǎng dǎ! Nǐ yě lái ba!", "Hai tiếng! Vẫn muốn chơi! Bạn cũng vào đi!"), b2: end("好兄弟！你说得对，我坐五分钟。", "Hǎo xiōngdi! Nǐ shuō de duì, wǒ zuò wǔ fēnzhōng.", "Bạn tốt! Bạn nói đúng, mình ngồi năm phút."),
      r: n("走，吃饭去！学校外边有个饭店，菜特别好吃！", "Zǒu, chīfàn qù! Xuéxiào wàibian yǒu ge fàndiàn, cài tèbié hǎochī!", "Đi, đi ăn! Ngoài trường có quán đồ ăn ngon lắm!", [c("好啊！贵不贵？", "Hǎo a! Guì bu guì?", "Được đấy! Có đắt không?", "r1", { rel: 2 }), c("我吃了，谢谢！", "Wǒ chī le, xièxie!", "Mình ăn rồi, cảm ơn!", "r2")]),
      r1: end("很便宜！三十块钱，两个人吃！晚上去！", "Hěn piányi! Sānshí kuài qián, liǎng ge rén chī! Wǎnshang qù!", "Rẻ lắm! Ba mươi tệ hai người ăn! Tối đi nhé!"), r2: end("那下次！我去打球了，回见！", "Nà xià cì! Wǒ qù dǎ qiú le, huí jiàn!", "Vậy lần sau! Mình đi chơi bóng đây, gặp sau nhé!"),
      k: (x) => n(x.flags.has("N04.day") ? "学生来了！今天学打球吗？" : "好朋友来了！今天看我打球吗？", x.flags.has("N04.day") ? "Xuéshēng lái le! Jīntiān xué dǎ qiú ma?" : "Hǎo péngyou lái le! Jīntiān kàn wǒ dǎ qiú ma?", x.flags.has("N04.day") ? "Học trò tới rồi! Hôm nay học chơi bóng không?" : "Bạn thân tới rồi! Hôm nay xem mình chơi bóng không?", [c("好的，陈老师！", "Hǎo de, Chén lǎoshī!", "Vâng, thầy Trần!", "k1", { rel: 2 }), c("今天没时间，明天吧。", "Jīntiān méi shíjiān, míngtiān ba.", "Hôm nay không rảnh, để mai nhé.", "k2")]),
      k1: end("哈哈！“陈老师”，我喜欢！来吧！", "Hāha! “Chén lǎoshī”, wǒ xǐhuan! Lái ba!", "Ha ha! \"Thầy Trần\", mình thích đấy! Vào đi!"), k2: end("行，明天见！好好学习！", "Xíng, míngtiān jiàn! Hǎohǎo xuéxí!", "Được, mai gặp! Học tốt nhé!"),
    },
  },
  /* ---------- 张老师: nghiêm mà ấm, phải dùng 您 ---------- */
  N06: {
    bye: ["好，去吧。再见！", "Hǎo, qù ba. Zàijiàn!", "Được, em đi đi. Chào em!"],
    start: (x) => (!x.flags.has("N06.quen") ? "a" : x.rel >= 5 ? "k" : x.times % 2 ? "b" : "e"),
    nodes: {
      a: n("同学，你好！", "Tóngxué, nǐ hǎo!", "Chào em!", [
        c("老师，您好！", "Lǎoshī, nín hǎo!", "Em chào thầy ạ!", "a1", { rel: 3, note: "Rất đúng! 您 là cách xưng hô kính trọng, bạn đã học ở bài 1 trong Notebook." }), c("老师好！", "Lǎoshī hǎo!", "Em chào thầy!", "a1", { rel: 2 }),
        odd("嘿，你好！", "Hēi, nǐ hǎo!", "Ê, chào!", "a0", "Với thầy cô và người lớn, hãy nói 您好 (Nín hǎo) hoặc 老师好 (Lǎoshī hǎo)."),
      ]),
      a0: n("嗯？见到老师，应该怎么说？", "Ńg? Jiàndào lǎoshī, yīnggāi zěnme shuō?", "Hửm? Gặp thầy thì nên nói thế nào?", [c("对不起！老师，您好！", "Duìbuqǐ! Lǎoshī, nín hǎo!", "Em xin lỗi! Em chào thầy ạ!", "a1", { rel: 2 }), c("老师好！", "Lǎoshī hǎo!", "Em chào thầy!", "a1")]),
      a1: n("很好！我姓张，是你们的汉语老师。你叫什么名字？", "Hěn hǎo! Wǒ xìng Zhāng, shì nǐmen de Hànyǔ lǎoshī. Nǐ jiào shénme míngzi?", "Tốt lắm! Thầy họ Trương, là thầy dạy tiếng Trung của các em. Em tên là gì?", [c("我叫阿南。请问，今天几点上课？", "Wǒ jiào Ā Nán. Qǐngwèn, jīntiān jǐ diǎn shàngkè?", "Em tên A Nam. Cho em hỏi hôm nay mấy giờ học ạ?", "a2", { rel: 2 }), c("我叫阿南，我是新学生。", "Wǒ jiào Ā Nán, wǒ shì xīn xuéshēng.", "Em tên A Nam, em là sinh viên mới.", "a3")]),
      a2: n("八点半上课，在教学楼。你会写自己的名字吗？", "Bā diǎn bàn shàngkè, zài jiàoxuélóu. Nǐ huì xiě zìjǐ de míngzi ma?", "Tám rưỡi vào học, ở nhà học. Em biết viết tên mình chưa?", [c("会写，但是写得不好看。", "Huì xiě, dànshì xiě de bù hǎokàn.", "Em biết, nhưng viết chưa đẹp ạ.", "a4", { rel: 2 }), c("还不会，我想学。", "Hái bú huì, wǒ xiǎng xué.", "Em chưa biết, em muốn học ạ.", "a4", { rel: 2 })]),
      a3: n("欢迎你！你学习汉语多长时间了？", "Huānyíng nǐ! Nǐ xuéxí Hànyǔ duō cháng shíjiān le?", "Chào mừng em! Em học tiếng Trung bao lâu rồi?", [c("一个月了。", "Yí ge yuè le.", "Một tháng rồi ạ.", "a5"), c("半年了，还有很多不会。", "Bàn nián le, hái yǒu hěn duō bú huì.", "Nửa năm rồi ạ, còn nhiều thứ chưa biết.", "a5", { rel: 2 }), odd("一月了。", "Yīyuè le.", "Tháng Một rồi.", "a5", "一月 là tháng Một. Nói \"một tháng\" phải có 个: 一个月 (yí ge yuè).")]),
      a4: end("没关系，每天写五个字，一定能写好。上课见！", "Méi guānxi, měi tiān xiě wǔ ge zì, yídìng néng xiěhǎo. Shàngkè jiàn!", "Không sao, mỗi ngày viết năm chữ, nhất định sẽ viết đẹp. Gặp em ở lớp!"), a5: end("你说得很好！有问题就来问我。再见！", "Nǐ shuō de hěn hǎo! Yǒu wèntí jiù lái wèn wǒ. Zàijiàn!", "Em nói tốt lắm! Có gì chưa hiểu thì tới hỏi thầy. Chào em!"),
      b: n("你好！昨天的课文，你读了吗？", "Nǐ hǎo! Zuótiān de kèwén, nǐ dú le ma?", "Chào em! Bài khóa hôm qua em đọc chưa?", [c("老师好！读了三遍。", "Lǎoshī hǎo! Dú le sān biàn.", "Em chào thầy! Em đọc ba lần rồi ạ.", "b1", { rel: 2 }), c("对不起，老师，我还没读。", "Duìbuqǐ, lǎoshī, wǒ hái méi dú.", "Em xin lỗi thầy, em chưa đọc ạ.", "b2"), odd("我没有课文。你有吗？", "Wǒ méiyǒu kèwén. Nǐ yǒu ma?", "Tôi không có bài khóa. Bạn có không?", "b2", "Câu hỏi là \"đã đọc chưa\", nên đáp 读了 hoặc 还没读. Với thầy cô dùng 您, không dùng 你.")]),
      b1: end("非常好！多读，多听，多说。再见！", "Fēicháng hǎo! Duō dú, duō tīng, duō shuō. Zàijiàn!", "Rất tốt! Đọc nhiều, nghe nhiều, nói nhiều. Chào em!"), b2: end("没关系，今天读。明天我问你！", "Méi guānxi, jīntiān dú. Míngtiān wǒ wèn nǐ!", "Không sao, hôm nay đọc nhé. Mai thầy sẽ hỏi em!"),
      e: n("你看，今天天气怎么样？用汉语说说。", "Nǐ kàn, jīntiān tiānqì zěnmeyàng? Yòng Hànyǔ shuōshuo.", "Em xem, hôm nay thời tiết thế nào? Nói bằng tiếng Trung nhé.", [c("今天天气很好，不冷也不热。", "Jīntiān tiānqì hěn hǎo, bù lěng yě bú rè.", "Hôm nay trời đẹp, không lạnh cũng không nóng ạ.", "e1", { rel: 2 }), c("今天很好。", "Jīntiān hěn hǎo.", "Hôm nay rất tốt ạ.", "e2"), odd("今天天气是很好。", "Jīntiān tiānqì shì hěn hǎo.", "(chưa tự nhiên) Hôm nay thời tiết là rất tốt.", "e2", "Tính từ làm vị ngữ thì không cần 是: 今天天气很好.")]),
      e1: end("说得真好！你的汉语非常好了。再见！", "Shuō de zhēn hǎo! Nǐ de Hànyǔ fēicháng hǎo le. Zàijiàn!", "Nói hay lắm! Tiếng Trung của em rất khá rồi. Chào em!"), e2: end("对，可以说：“今天天气很好。”再见！", "Duì, kěyǐ shuō: “Jīntiān tiānqì hěn hǎo.” Zàijiàn!", "Đúng, có thể nói: \"今天天气很好\". Chào em!"),
      k: n("你好！最近学习怎么样？累不累？", "Nǐ hǎo! Zuìjìn xuéxí zěnmeyàng? Lèi bu lèi?", "Chào em! Dạo này học thế nào? Có mệt không?", [c("不累！我很喜欢学汉语。", "Bú lèi! Wǒ hěn xǐhuan xué Hànyǔ.", "Không mệt ạ! Em rất thích học tiếng Trung.", "k1", { rel: 2 }), c("有点儿累，汉字很多。", "Yǒudiǎnr lèi, Hànzì hěn duō.", "Hơi mệt ạ, nhiều chữ Hán quá.", "k2")]),
      k1: end("我真高兴！你是一个好学生。明天见！", "Wǒ zhēn gāoxìng! Nǐ shì yí ge hǎo xuéshēng. Míngtiān jiàn!", "Thầy vui lắm! Em là một học sinh tốt. Mai gặp!"), k2: end("学习很重要，休息也很重要。今天早点儿睡觉！", "Xuéxí hěn zhòngyào, xiūxi yě hěn zhòngyào. Jīntiān zǎo diǎnr shuìjiào!", "Học quan trọng, nghỉ ngơi cũng quan trọng. Hôm nay ngủ sớm nhé!"),
    },
  },
};

export const bond = (rel: number) => (rel >= 12 ? "Bạn thân" : rel >= 5 ? "Đã quen" : rel > 0 ? "Mới quen" : "Chưa quen");
export const node = (id: string, key: string, x: Ctx): Node => { const v = TALKS[id].nodes[key]; return typeof v === "function" ? v(x) : v; };

// Các từ mở rộng có trong câu của NPC và các câu đáp
export function beyond(texts: string[]) {
  const out: Text[] = []; let all = texts.join("|").replaceAll("觉得", "|");
  for (const w of [...GLOSS].sort((a, b) => b[0].length - a[0].length)) if (all.includes(w[0])) { out.push(w); all = all.replaceAll(w[0], "|"); }
  return out;
}
