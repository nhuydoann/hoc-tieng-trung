// Toàn bộ từ vựng trong game, chữ phồn thể dùng ở Đài Loan.
// Muốn sửa chữ, nghĩa hay câu ví dụ thì chỉ cần sửa file này. Vị trí món đồ nằm ở hotspots.ts.
export type Word = { id: string; zh: string; py: string; vi: string; ex: { zh: string; py: string; vi: string } };
const w = (id: string, zh: string, py: string, vi: string, a: string, b: string, c: string): Word => ({ id, zh, py, vi, ex: { zh: a, py: b, vi: c } });

export const vocab: Record<string, Word[]> = {
  // Ngoài phố
  street: [
    w("mrt", "捷運站", "jiéyùnzhàn", "ga tàu điện", "捷運站在哪裡？", "Jiéyùnzhàn zài nǎlǐ?", "Ga tàu điện ở đâu?"),
    w("stairs", "樓梯", "lóutī", "cầu thang", "請走這邊的樓梯。", "Qǐng zǒu zhèbiān de lóutī.", "Mời đi cầu thang bên này."),
    w("crosswalk", "斑馬線", "bānmǎxiàn", "vạch qua đường", "過馬路要走斑馬線。", "Guò mǎlù yào zǒu bānmǎxiàn.", "Qua đường phải đi trên vạch."),
    w("arch", "拱門", "gǒngmén", "cổng vòm", "我們在拱門前面見。", "Wǒmen zài gǒngmén qiánmiàn jiàn.", "Mình gặp nhau trước cổng vòm nhé."),
    w("lamp", "路燈", "lùdēng", "đèn đường", "晚上路燈很亮。", "Wǎnshàng lùdēng hěn liàng.", "Buổi tối đèn đường rất sáng."),
    w("tree", "樹", "shù", "cây", "這棵樹很高。", "Zhè kē shù hěn gāo.", "Cái cây này rất cao."),
    w("poster", "海報", "hǎibào", "áp phích", "這張海報很漂亮。", "Zhè zhāng hǎibào hěn piàoliang.", "Tấm áp phích này rất đẹp."),
    w("lantern", "燈籠", "dēnglóng", "đèn lồng", "紅色的燈籠很好看。", "Hóngsè de dēnglóng hěn hǎokàn.", "Đèn lồng đỏ rất đẹp."),
  ],
  // 幸福堂
  xingfutang: [
    w("bubble-tea", "珍珠奶茶", "zhēnzhū nǎichá", "trà sữa trân châu", "我要一杯珍珠奶茶，半糖少冰。", "Wǒ yào yì bēi zhēnzhū nǎichá, bàntáng shǎobīng.", "Cho tôi một ly trà sữa trân châu, nửa đường, ít đá."),
    w("menu", "菜單", "càidān", "thực đơn", "可以給我看菜單嗎？", "Kěyǐ gěi wǒ kàn càidān ma?", "Cho tôi xem thực đơn được không?"),
    w("straw", "吸管", "xīguǎn", "ống hút", "請給我一支吸管。", "Qǐng gěi wǒ yì zhī xīguǎn.", "Cho tôi một cái ống hút."),
    w("napkin", "餐巾紙", "cānjīnzhǐ", "khăn giấy", "餐巾紙在這裡，請自己拿。", "Cānjīnzhǐ zài zhèlǐ, qǐng zìjǐ ná.", "Khăn giấy ở đây, mời tự lấy."),
    w("egg-tart", "蛋塔", "dàntǎ", "bánh tart trứng", "蛋塔是剛烤好的。", "Dàntǎ shì gāng kǎo hǎo de.", "Bánh tart trứng vừa mới nướng xong."),
    w("pearls", "珍珠", "zhēnzhū", "trân châu", "可以多加一點珍珠嗎？", "Kěyǐ duō jiā yìdiǎn zhēnzhū ma?", "Cho thêm một ít trân châu được không?"),
    w("black-tea", "紅茶", "hóngchá", "trà đen (hồng trà)", "我想喝冰紅茶。", "Wǒ xiǎng hē bīng hóngchá.", "Tôi muốn uống hồng trà đá."),
    w("ice", "冰塊", "bīngkuài", "đá viên", "我不要冰塊，謝謝。", "Wǒ bú yào bīngkuài, xièxie.", "Tôi không lấy đá, cảm ơn."),
  ],
  // 7-ELEVEN
  seven: [
    w("drink", "飲料", "yǐnliào", "đồ uống", "這瓶飲料多少錢？", "Zhè píng yǐnliào duōshǎo qián?", "Chai nước này bao nhiêu tiền?"),
    w("rice-ball", "飯糰", "fàntuán", "cơm nắm", "我早餐吃飯糰。", "Wǒ zǎocān chī fàntuán.", "Bữa sáng tôi ăn cơm nắm."),
    w("bento", "便當", "biàndāng", "cơm hộp", "這個便當要加熱嗎？", "Zhège biàndāng yào jiārè ma?", "Cơm hộp này có cần hâm nóng không?"),
    w("snack", "零食", "língshí", "đồ ăn vặt", "我想買一些零食。", "Wǒ xiǎng mǎi yìxiē língshí.", "Tôi muốn mua ít đồ ăn vặt."),
    w("noodles", "泡麵", "pàomiàn", "mì gói", "這碗泡麵有點辣。", "Zhè wǎn pàomiàn yǒudiǎn là.", "Tô mì này hơi cay."),
    w("tea-egg", "茶葉蛋", "cháyèdàn", "trứng luộc trà", "我要兩顆茶葉蛋。", "Wǒ yào liǎng kē cháyèdàn.", "Cho tôi hai quả trứng luộc trà."),
    w("coffee", "咖啡", "kāfēi", "cà phê", "請給我一杯熱咖啡。", "Qǐng gěi wǒ yì bēi rè kāfēi.", "Cho tôi một ly cà phê nóng."),
    w("atm", "提款機", "tíkuǎnjī", "máy rút tiền", "提款機在門口旁邊。", "Tíkuǎnjī zài ménkǒu pángbiān.", "Máy rút tiền ở cạnh cửa."),
  ],
  // POP MART
  popmart: [
    w("blind-box", "盲盒", "mánghé", "hộp mù", "我想買一個盲盒。", "Wǒ xiǎng mǎi yí ge mánghé.", "Tôi muốn mua một hộp mù."),
    w("limited", "限量版", "xiànliàngbǎn", "bản giới hạn", "這是限量版，很快就賣完了。", "Zhè shì xiànliàngbǎn, hěn kuài jiù màiwán le.", "Đây là bản giới hạn, bán hết rất nhanh."),
    w("figure", "公仔", "gōngzǎi", "mô hình nhân vật", "這個公仔好可愛！", "Zhège gōngzǎi hǎo kě'ài!", "Mô hình này dễ thương quá!"),
    w("gacha", "扭蛋機", "niǔdànjī", "máy trứng đồ chơi", "這台扭蛋機要投硬幣。", "Zhè tái niǔdànjī yào tóu yìngbì.", "Máy trứng đồ chơi này phải bỏ xu."),
    w("toy", "玩具", "wánjù", "đồ chơi", "這個玩具是送給朋友的。", "Zhège wánjù shì sòng gěi péngyǒu de.", "Món đồ chơi này để tặng bạn."),
    w("window", "櫥窗", "chúchuāng", "tủ kính trưng bày", "我喜歡櫥窗裡的那一個。", "Wǒ xǐhuān chúchuāng lǐ de nà yí ge.", "Tôi thích cái ở trong tủ kính."),
    w("cashier", "收銀台", "shōuyíntái", "quầy tính tiền", "請到收銀台付錢。", "Qǐng dào shōuyíntái fùqián.", "Mời đến quầy tính tiền để trả tiền."),
    w("bag", "購物袋", "gòuwùdài", "túi mua hàng", "請問需要購物袋嗎？", "Qǐngwèn xūyào gòuwùdài ma?", "Bạn có cần túi mua hàng không?"),
  ],
  // 天天利美食坊
  tiantianli: [
    w("pork-rice", "滷肉飯", "lǔròufàn", "cơm thịt kho", "我要一碗滷肉飯。", "Wǒ yào yì wǎn lǔròufàn.", "Cho tôi một tô cơm thịt kho."),
    w("ball-soup", "貢丸湯", "gòngwántāng", "canh thịt viên", "貢丸湯很燙，請小心。", "Gòngwántāng hěn tàng, qǐng xiǎoxīn.", "Canh thịt viên rất nóng, cẩn thận nhé."),
    w("chopsticks", "筷子", "kuàizi", "đũa", "請給我一雙筷子。", "Qǐng gěi wǒ yì shuāng kuàizi.", "Cho tôi một đôi đũa."),
    w("chili", "辣椒醬", "làjiāojiàng", "tương ớt", "可以加一點辣椒醬嗎？", "Kěyǐ jiā yìdiǎn làjiāojiàng ma?", "Cho thêm chút tương ớt được không?"),
    w("braised-egg", "滷蛋", "lǔdàn", "trứng kho", "我想加一顆滷蛋。", "Wǒ xiǎng jiā yì kē lǔdàn.", "Tôi muốn thêm một quả trứng kho."),
    w("rice", "白飯", "báifàn", "cơm trắng", "白飯可以再加嗎？", "Báifàn kěyǐ zài jiā ma?", "Cơm trắng có thêm được không?"),
    w("greens", "青菜", "qīngcài", "rau xanh", "今天有什麼青菜？", "Jīntiān yǒu shénme qīngcài?", "Hôm nay có rau gì?"),
    w("chair", "椅子", "yǐzi", "ghế", "這張椅子有人坐嗎？", "Zhè zhāng yǐzi yǒu rén zuò ma?", "Ghế này có ai ngồi chưa?"),
  ],
  // NET
  net: [
    w("tshirt", "T恤", "T xù", "áo thun", "這件T恤有大一點的嗎？", "Zhè jiàn T xù yǒu dà yìdiǎn de ma?", "Áo thun này có cỡ lớn hơn không?"),
    w("jacket", "外套", "wàitào", "áo khoác", "外面很冷，要穿外套。", "Wàimiàn hěn lěng, yào chuān wàitào.", "Ngoài trời lạnh lắm, phải mặc áo khoác."),
    w("dress", "洋裝", "yángzhuāng", "váy liền, đầm", "這件洋裝很適合你。", "Zhè jiàn yángzhuāng hěn shìhé nǐ.", "Chiếc đầm này rất hợp với bạn."),
    w("pants", "褲子", "kùzi", "quần", "這條褲子太長了。", "Zhè tiáo kùzi tài cháng le.", "Cái quần này dài quá."),
    w("hat", "帽子", "màozi", "mũ, nón", "我想試戴這頂帽子。", "Wǒ xiǎng shìdài zhè dǐng màozi.", "Tôi muốn đội thử cái mũ này."),
    w("shoes", "鞋子", "xiézi", "giày", "這雙鞋子打折嗎？", "Zhè shuāng xiézi dǎzhé ma?", "Đôi giày này có giảm giá không?"),
    w("mirror", "鏡子", "jìngzi", "gương", "請問哪裡有鏡子？", "Qǐngwèn nǎlǐ yǒu jìngzi?", "Cho hỏi chỗ nào có gương?"),
    w("fitting", "試衣間", "shìyījiān", "phòng thử đồ", "試衣間在裡面。", "Shìyījiān zài lǐmiàn.", "Phòng thử đồ ở bên trong."),
  ],
  // 屈臣氏
  watsons: [
    w("face-mask", "面膜", "miànmó", "mặt nạ dưỡng da", "這盒面膜買一送一。", "Zhè hé miànmó mǎi yī sòng yī.", "Hộp mặt nạ này mua một tặng một."),
    w("shampoo", "洗髮精", "xǐfǎjīng", "dầu gội", "我的洗髮精用完了。", "Wǒ de xǐfǎjīng yòngwán le.", "Dầu gội của tôi dùng hết rồi."),
    w("toothbrush", "牙刷", "yáshuā", "bàn chải đánh răng", "我忘了帶牙刷。", "Wǒ wàng le dài yáshuā.", "Tôi quên mang bàn chải đánh răng."),
    w("toothpaste", "牙膏", "yágāo", "kem đánh răng", "這條牙膏有薄荷味。", "Zhè tiáo yágāo yǒu bòhé wèi.", "Tuýp kem đánh răng này có vị bạc hà."),
    w("lipstick", "口紅", "kǒuhóng", "son môi", "這支口紅的顏色很漂亮。", "Zhè zhī kǒuhóng de yánsè hěn piàoliang.", "Màu cây son này rất đẹp."),
    w("mask", "口罩", "kǒuzhào", "khẩu trang", "我要買一盒口罩。", "Wǒ yào mǎi yì hé kǒuzhào.", "Tôi muốn mua một hộp khẩu trang."),
    w("medicine", "藥", "yào", "thuốc", "請問有感冒藥嗎？", "Qǐngwèn yǒu gǎnmào yào ma?", "Cho hỏi có thuốc cảm không?"),
    w("basket", "購物籃", "gòuwùlán", "giỏ mua hàng", "購物籃放在門口。", "Gòuwùlán fàng zài ménkǒu.", "Giỏ mua hàng để ở cửa."),
  ],
  // 豪大大雞排
  chicken: [
    w("cutlet", "雞排", "jīpái", "gà rán miếng lớn", "我要一份雞排，不要辣。", "Wǒ yào yí fèn jīpái, bú yào là.", "Cho tôi một phần gà rán, không cay."),
    w("pepper", "胡椒粉", "hújiāofěn", "bột tiêu", "請多加一點胡椒粉。", "Qǐng duō jiā yìdiǎn hújiāofěn.", "Cho thêm chút bột tiêu nhé."),
    w("paper-bag", "紙袋", "zhǐdài", "túi giấy", "雞排放在紙袋裡。", "Jīpái fàng zài zhǐdài lǐ.", "Gà rán để trong túi giấy."),
    w("fryer", "油鍋", "yóuguō", "chảo dầu", "油鍋很燙，不要碰。", "Yóuguō hěn tàng, bú yào pèng.", "Chảo dầu rất nóng, đừng chạm vào."),
    w("sign", "招牌", "zhāopái", "biển hiệu", "紅色的招牌很明顯。", "Hóngsè de zhāopái hěn míngxiǎn.", "Biển hiệu màu đỏ rất dễ thấy."),
    w("bulb", "燈泡", "dēngpào", "bóng đèn", "攤子上掛著很多燈泡。", "Tānzi shàng guàzhe hěn duō dēngpào.", "Trên quầy treo rất nhiều bóng đèn."),
  ],
  // 糖葫蘆
  tanghulu: [
    w("tanghulu", "糖葫蘆", "tánghúlu", "kẹo hồ lô", "我要一串糖葫蘆。", "Wǒ yào yí chuàn tánghúlu.", "Cho tôi một xiên kẹo hồ lô."),
    w("strawberry", "草莓", "cǎoméi", "dâu tây", "這些草莓很甜。", "Zhèxiē cǎoméi hěn tián.", "Mấy quả dâu này rất ngọt."),
    w("grape", "葡萄", "pútáo", "nho", "葡萄一斤多少錢？", "Pútáo yì jīn duōshǎo qián?", "Nho bao nhiêu tiền một cân Đài Loan (600 g)?"),
    w("mango", "芒果", "mángguǒ", "xoài", "夏天的芒果最好吃。", "Xiàtiān de mángguǒ zuì hǎochī.", "Xoài mùa hè là ngon nhất."),
    w("guava", "芭樂", "bālè", "ổi", "芭樂是台灣很常見的水果。", "Bālè shì Táiwān hěn chángjiàn de shuǐguǒ.", "Ổi là loại trái cây rất phổ biến ở Đài Loan."),
    w("watermelon", "西瓜", "xīguā", "dưa hấu", "西瓜很大，我們一起吃。", "Xīguā hěn dà, wǒmen yìqǐ chī.", "Quả dưa hấu to lắm, mình cùng ăn nhé."),
    w("fruit", "水果", "shuǐguǒ", "trái cây", "我要一杯切好的水果。", "Wǒ yào yì bēi qiē hǎo de shuǐguǒ.", "Cho tôi một ly trái cây cắt sẵn."),
  ],
  // 夾娃娃機
  claw: [
    w("claw-machine", "夾娃娃機", "jiā wáwa jī", "máy gắp thú", "你會玩夾娃娃機嗎？", "Nǐ huì wán jiā wáwa jī ma?", "Bạn biết chơi máy gắp thú không?"),
    w("doll", "娃娃", "wáwa", "thú bông, búp bê", "我想夾那個娃娃。", "Wǒ xiǎng jiā nàge wáwa.", "Tôi muốn gắp con thú bông kia."),
    w("claw", "爪子", "zhuǎzi", "móng gắp", "爪子太鬆了！", "Zhuǎzi tài sōng le!", "Móng gắp lỏng quá!"),
    w("joystick", "搖桿", "yáogǎn", "cần điều khiển", "用搖桿移動爪子。", "Yòng yáogǎn yídòng zhuǎzi.", "Dùng cần điều khiển để di chuyển móng gắp."),
    w("button", "按鈕", "ànniǔ", "nút bấm", "按下按鈕，爪子就下去。", "Ànxià ànniǔ, zhuǎzi jiù xiàqù.", "Bấm nút thì móng gắp hạ xuống."),
    w("coin", "硬幣", "yìngbì", "đồng xu", "一次要投一個十元硬幣。", "Yí cì yào tóu yí ge shí yuán yìngbì.", "Mỗi lần phải bỏ một đồng xu 10 đồng."),
    w("prize", "獎品", "jiǎngpǐn", "phần thưởng", "獎品從這裡拿。", "Jiǎngpǐn cóng zhèlǐ ná.", "Lấy phần thưởng ở đây."),
  ],
};
export const allWords = Object.values(vocab).flat();
