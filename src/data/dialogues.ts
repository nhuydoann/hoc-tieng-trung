// Lời thoại với người bán và người đi đường, chữ phồn thể dùng ở Đài Loan.
// Mỗi người bắt đầu ở đoạn "hi". say: người đó nói gì. ask: bạn có thể trả lời gì, và trả lời xong thì sang đoạn nào.
// Đoạn không có ask là hết chuyện. Giá tiền là giá tự đặt cho game, khớp với bảng giá trong quán.
export type Line = [zh: string, py: string, vi: string];
export type Step = { say: Line; ask?: [...Line, go: string][] };
export type Talk = { name: Line; steps: Record<string, Step> };

const CLERK: Line = ["店員", "diànyuán", "Nhân viên"], BOSS: Line = ["老闆", "lǎobǎn", "Chủ quán"];
const WELCOME = "歡迎光臨！", WELCOME_PY = "Huānyíng guānglín!";
const PAY: Line = ["給你錢。", "Gěi nǐ qián.", "Gửi bạn tiền."];
const YES: Line = ["要，謝謝。", "Yào, xièxie.", "Có, cảm ơn."], NO: Line = ["不用，謝謝。", "Búyòng, xièxie.", "Không cần, cảm ơn."];
const THANKS: Line = ["謝謝！", "Xièxie!", "Cảm ơn!"];
const LOOK: Step = { say: ["沒關係，慢慢看。", "Méi guānxi, mànmàn kàn.", "Không sao, cứ xem thoải mái nhé."] };
const BYE: Step = { say: ["不客氣，慢走！", "Bú kèqi, màn zǒu!", "Không có gì, đi cẩn thận nhé!"] };

export const talks: Record<string, Talk> = {
  /* ---------- Người bán ---------- */
  xingfutang: { name: CLERK, steps: {
    hi: { say: [`${WELCOME}請問要喝什麼？`, `${WELCOME_PY} Qǐngwèn yào hē shénme?`, "Chào mừng quý khách! Bạn muốn uống gì?"], ask: [
      ["我要一杯珍珠奶茶。", "Wǒ yào yì bēi zhēnzhū nǎichá.", "Cho tôi một ly trà sữa trân châu.", "sugar"],
      ["我要一杯黑糖珍珠鮮奶。", "Wǒ yào yì bēi hēitáng zhēnzhū xiānnǎi.", "Cho tôi một ly sữa tươi trân châu đường đen.", "sugar90"],
      ["珍珠奶茶多少錢？", "Zhēnzhū nǎichá duōshǎo qián?", "Trà sữa trân châu bao nhiêu tiền?", "price"]] },
    price: { say: ["一杯六十五塊。", "Yì bēi liùshíwǔ kuài.", "Một ly 65 đồng."], ask: [
      ["好，我要一杯。", "Hǎo, wǒ yào yì bēi.", "Được, cho tôi một ly.", "sugar"],
      ["我再看看，謝謝。", "Wǒ zài kànkan, xièxie.", "Để tôi xem thêm, cảm ơn.", "look"]] },
    sugar: { say: ["甜度和冰塊呢？", "Tiándù hé bīngkuài ne?", "Độ ngọt và đá thì sao?"], ask: [
      ["半糖少冰。", "Bàntáng shǎobīng.", "Nửa đường, ít đá.", "pay"], ["微糖去冰。", "Wēitáng qùbīng.", "Ít đường, không đá.", "pay"]] },
    sugar90: { say: ["甜度和冰塊呢？", "Tiándù hé bīngkuài ne?", "Độ ngọt và đá thì sao?"], ask: [
      ["半糖少冰。", "Bàntáng shǎobīng.", "Nửa đường, ít đá.", "pay90"], ["微糖去冰。", "Wēitáng qùbīng.", "Ít đường, không đá.", "pay90"]] },
    pay: { say: ["好的，一共六十五塊。", "Hǎo de, yígòng liùshíwǔ kuài.", "Vâng, tổng cộng 65 đồng."], ask: [[...PAY, "done"], ["可以刷卡嗎？", "Kěyǐ shuākǎ ma?", "Quẹt thẻ được không?", "card"]] },
    pay90: { say: ["好的，一共九十塊。", "Hǎo de, yígòng jiǔshí kuài.", "Vâng, tổng cộng 90 đồng."], ask: [[...PAY, "done"], ["可以刷卡嗎？", "Kěyǐ shuākǎ ma?", "Quẹt thẻ được không?", "card"]] },
    card: { say: ["不好意思，我們只收現金。", "Bù hǎoyìsi, wǒmen zhǐ shōu xiànjīn.", "Xin lỗi, chúng tôi chỉ nhận tiền mặt."], ask: [["好，給你現金。", "Hǎo, gěi nǐ xiànjīn.", "Được, gửi bạn tiền mặt.", "done"]] },
    done: { say: ["謝謝！你的飲料好了。", "Xièxie! Nǐ de yǐnliào hǎo le.", "Cảm ơn! Đồ uống của bạn xong rồi."] },
    look: LOOK,
  } },
  seven: { name: CLERK, steps: {
    hi: { say: [WELCOME, WELCOME_PY, "Chào mừng quý khách!"], ask: [
      ["請問茶葉蛋多少錢？", "Qǐngwèn cháyèdàn duōshǎo qián?", "Cho hỏi trứng luộc trà bao nhiêu tiền?", "egg"],
      ["我要買這個便當。", "Wǒ yào mǎi zhège biàndāng.", "Tôi muốn mua hộp cơm này.", "bento"],
      ["請問提款機在哪裡？", "Qǐngwèn tíkuǎnjī zài nǎlǐ?", "Cho hỏi máy rút tiền ở đâu?", "atm"]] },
    egg: { say: ["一顆十三塊。", "Yì kē shísān kuài.", "Một quả 13 đồng."], ask: [["我要兩顆。", "Wǒ yào liǎng kē.", "Cho tôi hai quả.", "egg2"], ["不用了，謝謝。", "Búyòng le, xièxie.", "Thôi không cần, cảm ơn.", "ok"]] },
    egg2: { say: ["一共二十六塊。", "Yígòng èrshíliù kuài.", "Tổng cộng 26 đồng."], ask: [[...PAY, "done"]] },
    bento: { say: ["便當要加熱嗎？", "Biàndāng yào jiārè ma?", "Cơm hộp có cần hâm nóng không?"], ask: [[...YES, "bag"], [...NO, "bag"]] },
    bag: { say: ["一共六十五塊。需要袋子嗎？", "Yígòng liùshíwǔ kuài. Xūyào dàizi ma?", "Tổng cộng 65 đồng. Có cần túi không?"], ask: [[...YES, "done"], ["不用，我有袋子。", "Búyòng, wǒ yǒu dàizi.", "Không cần, tôi có túi rồi.", "done"]] },
    atm: { say: ["在門口旁邊。", "Zài ménkǒu pángbiān.", "Ở cạnh cửa ra vào."], ask: [[...THANKS, "bye"]] },
    done: { say: ["謝謝光臨，請慢走。", "Xièxie guānglín, qǐng màn zǒu.", "Cảm ơn quý khách, đi cẩn thận nhé."] },
    ok: { say: ["好的，慢走！", "Hǎo de, màn zǒu!", "Vâng, đi cẩn thận nhé!"] }, bye: BYE,
  } },
  popmart: { name: CLERK, steps: {
    hi: { say: ["你好！在找什麼呢？", "Nǐ hǎo! Zài zhǎo shénme ne?", "Chào bạn! Bạn đang tìm gì vậy?"], ask: [
      ["我想買盲盒。", "Wǒ xiǎng mǎi mánghé.", "Tôi muốn mua hộp mù.", "box"],
      ["這個公仔多少錢？", "Zhège gōngzǎi duōshǎo qián?", "Mô hình này bao nhiêu tiền?", "fig"],
      ["我只是看看。", "Wǒ zhǐshì kànkan.", "Tôi chỉ xem thôi.", "look"]] },
    box: { say: ["一個三百八十塊，要幾個？", "Yí ge sānbǎi bāshí kuài, yào jǐ ge?", "Một hộp 380 đồng, bạn lấy mấy hộp?"], ask: [["一個就好。", "Yí ge jiù hǎo.", "Một hộp thôi.", "bag"], ["太貴了！", "Tài guì le!", "Mắc quá!", "sale"]] },
    sale: { say: ["今天買兩個打九折喔！", "Jīntiān mǎi liǎng ge dǎ jiǔ zhé o!", "Hôm nay mua hai hộp được giảm 10% đó!"], ask: [["好，我買兩個。", "Hǎo, wǒ mǎi liǎng ge.", "Được, tôi mua hai hộp.", "two"], ["我再想想。", "Wǒ zài xiǎngxiang.", "Để tôi nghĩ thêm.", "look"]] },
    two: { say: ["一共六百八十四塊。", "Yígòng liùbǎi bāshísì kuài.", "Tổng cộng 684 đồng."], ask: [[...PAY, "done"]] },
    fig: { say: ["這是限量版，一千兩百塊。", "Zhè shì xiànliàngbǎn, yìqiān liǎngbǎi kuài.", "Đây là bản giới hạn, 1200 đồng."], ask: [["太貴了！我買盲盒。", "Tài guì le! Wǒ mǎi mánghé.", "Mắc quá! Tôi mua hộp mù vậy.", "box"], ["我再想想。", "Wǒ zài xiǎngxiang.", "Để tôi nghĩ thêm.", "look"]] },
    bag: { say: ["需要購物袋嗎？", "Xūyào gòuwùdài ma?", "Bạn có cần túi mua hàng không?"], ask: [[...YES, "pay"], [...NO, "pay"]] },
    pay: { say: ["一共三百八十塊。", "Yígòng sānbǎi bāshí kuài.", "Tổng cộng 380 đồng."], ask: [[...PAY, "done"]] },
    done: { say: ["謝謝！希望你抽到喜歡的！", "Xièxie! Xīwàng nǐ chōudào xǐhuān de!", "Cảm ơn! Chúc bạn bốc được con mình thích!"] }, look: LOOK,
  } },
  tiantianli: { name: ["老闆娘", "lǎobǎnniáng", "Bà chủ quán"], steps: {
    hi: { say: ["你好，吃什麼？", "Nǐ hǎo, chī shénme?", "Chào bạn, ăn gì nào?"], ask: [
      ["我要一碗滷肉飯。", "Wǒ yào yì wǎn lǔròufàn.", "Cho tôi một tô cơm thịt kho.", "egg"],
      ["有什麼好吃的？", "Yǒu shénme hǎochī de?", "Có món gì ngon ạ?", "best"]] },
    best: { say: ["我們的滷肉飯最有名！", "Wǒmen de lǔròufàn zuì yǒumíng!", "Cơm thịt kho của quán là nổi tiếng nhất!"], ask: [["好，來一碗。", "Hǎo, lái yì wǎn.", "Được, cho một tô.", "egg"]] },
    egg: { say: ["要加滷蛋嗎？", "Yào jiā lǔdàn ma?", "Có thêm trứng kho không?"], ask: [["要，加一顆。", "Yào, jiā yì kē.", "Có, thêm một quả.", "where50"], [...NO, "where35"]] },
    where50: { say: ["內用還是外帶？", "Nèiyòng háishì wàidài?", "Ăn tại đây hay mang về?"], ask: [["內用。", "Nèiyòng.", "Ăn tại đây.", "pay50"], ["外帶。", "Wàidài.", "Mang về.", "pay50"]] },
    where35: { say: ["內用還是外帶？", "Nèiyòng háishì wàidài?", "Ăn tại đây hay mang về?"], ask: [["內用。", "Nèiyòng.", "Ăn tại đây.", "pay35"], ["外帶。", "Wàidài.", "Mang về.", "pay35"]] },
    pay50: { say: ["一共五十塊。", "Yígòng wǔshí kuài.", "Tổng cộng 50 đồng."], ask: [[...PAY, "done"]] },
    pay35: { say: ["一共三十五塊。", "Yígòng sānshíwǔ kuài.", "Tổng cộng 35 đồng."], ask: [[...PAY, "done"]] },
    done: { say: ["謝謝！飯很燙，小心吃。", "Xièxie! Fàn hěn tàng, xiǎoxīn chī.", "Cảm ơn! Cơm nóng lắm, ăn cẩn thận nhé."] },
  } },
  net: { name: CLERK, steps: {
    hi: { say: [`${WELCOME}需要幫忙嗎？`, `${WELCOME_PY} Xūyào bāngmáng ma?`, "Chào mừng quý khách! Bạn có cần giúp gì không?"], ask: [
      ["這件T恤有大一點的嗎？", "Zhè jiàn T xù yǒu dà yìdiǎn de ma?", "Áo thun này có cỡ lớn hơn không?", "size"],
      ["可以試穿嗎？", "Kěyǐ shìchuān ma?", "Mặc thử được không?", "try"],
      ["這件多少錢？", "Zhè jiàn duōshǎo qián?", "Cái này bao nhiêu tiền?", "price"]] },
    size: { say: ["有，這件比較大。", "Yǒu, zhè jiàn bǐjiào dà.", "Có, cái này lớn hơn."], ask: [["可以試穿嗎？", "Kěyǐ shìchuān ma?", "Mặc thử được không?", "try"], ["多少錢？", "Duōshǎo qián?", "Bao nhiêu tiền?", "price"]] },
    try: { say: ["可以，試衣間在那邊。", "Kěyǐ, shìyījiān zài nàbiān.", "Được, phòng thử đồ ở đằng kia."], ask: [["很合身！多少錢？", "Hěn héshēn! Duōshǎo qián?", "Vừa lắm! Bao nhiêu tiền?", "price"]] },
    price: { say: ["原價五百九十塊，今天打五折。", "Yuánjià wǔbǎi jiǔshí kuài, jīntiān dǎ wǔ zhé.", "Giá gốc 590 đồng, hôm nay giảm một nửa."], ask: [["好，我要買。", "Hǎo, wǒ yào mǎi.", "Được, tôi mua.", "pay"], ["我再看看，謝謝。", "Wǒ zài kànkan, xièxie.", "Để tôi xem thêm, cảm ơn.", "look"]] },
    pay: { say: ["一共兩百九十五塊。", "Yígòng liǎngbǎi jiǔshíwǔ kuài.", "Tổng cộng 295 đồng."], ask: [["可以刷卡嗎？", "Kěyǐ shuākǎ ma?", "Quẹt thẻ được không?", "card"], ["給你現金。", "Gěi nǐ xiànjīn.", "Gửi bạn tiền mặt.", "done"]] },
    card: { say: ["可以，請在這裡刷卡。", "Kěyǐ, qǐng zài zhèlǐ shuākǎ.", "Được, mời quẹt thẻ ở đây."], ask: [["好了，謝謝。", "Hǎo le, xièxie.", "Xong rồi, cảm ơn.", "done"]] },
    done: { say: ["謝謝光臨，歡迎再來！", "Xièxie guānglín, huānyíng zài lái!", "Cảm ơn quý khách, hẹn gặp lại!"] }, look: LOOK,
  } },
  watsons: { name: ["藥師", "yàoshī", "Dược sĩ"], steps: {
    hi: { say: ["你好，需要什麼？", "Nǐ hǎo, xūyào shénme?", "Chào bạn, bạn cần gì?"], ask: [
      ["我感冒了。", "Wǒ gǎnmào le.", "Tôi bị cảm rồi.", "cold"],
      ["我要買一盒口罩。", "Wǒ yào mǎi yì hé kǒuzhào.", "Tôi muốn mua một hộp khẩu trang.", "mask"],
      ["請問面膜在哪裡？", "Qǐngwèn miànmó zài nǎlǐ?", "Cho hỏi mặt nạ dưỡng da ở đâu?", "face"]] },
    cold: { say: ["有發燒嗎？", "Yǒu fāshāo ma?", "Có sốt không?"], ask: [["沒有，只是咳嗽。", "Méiyǒu, zhǐshì késòu.", "Không, chỉ ho thôi.", "allergy"], ["有一點發燒。", "Yǒu yìdiǎn fāshāo.", "Hơi sốt một chút.", "doctor"]] },
    allergy: { say: ["你對什麼藥過敏嗎？", "Nǐ duì shénme yào guòmǐn ma?", "Bạn có bị dị ứng thuốc nào không?"], ask: [["沒有。", "Méiyǒu.", "Không có.", "med"], ["我不確定。", "Wǒ bú quèdìng.", "Tôi không chắc.", "doctor"]] },
    doctor: { say: ["那最好先去看醫生。", "Nà zuìhǎo xiān qù kàn yīshēng.", "Vậy tốt nhất nên đi khám bác sĩ trước."], ask: [["好，謝謝你。", "Hǎo, xièxie nǐ.", "Vâng, cảm ơn bạn.", "bye"]] },
    med: { say: ["這盒藥一百二十九塊。", "Zhè hé yào yìbǎi èrshíjiǔ kuài.", "Hộp thuốc này 129 đồng."], ask: [[...PAY, "care"]] },
    care: { say: ["謝謝，吃藥前請先看說明。", "Xièxie, chī yào qián qǐng xiān kàn shuōmíng.", "Cảm ơn, trước khi uống nhớ đọc hướng dẫn nhé."] },
    mask: { say: ["一盒九十九塊，買一送一。", "Yì hé jiǔshíjiǔ kuài, mǎi yī sòng yī.", "Một hộp 99 đồng, mua một tặng một."], ask: [["太好了，我要買！", "Tài hǎo le, wǒ yào mǎi!", "Tuyệt quá, tôi mua!", "done"]] },
    face: { say: ["在粉紅色的架子上。", "Zài fěnhóngsè de jiàzi shàng.", "Ở trên kệ màu hồng."], ask: [[...THANKS, "bye"]] },
    done: { say: ["謝謝光臨，請慢走。", "Xièxie guānglín, qǐng màn zǒu.", "Cảm ơn quý khách, đi cẩn thận nhé."] }, bye: BYE,
  } },
  chicken: { name: BOSS, steps: {
    hi: { say: ["來喔！要買雞排嗎？", "Lái o! Yào mǎi jīpái ma?", "Ghé vào đi! Mua gà rán không?"], ask: [
      ["我要一份雞排。", "Wǒ yào yí fèn jīpái.", "Cho tôi một phần gà rán.", "spicy"], ["一份多少錢？", "Yí fèn duōshǎo qián?", "Một phần bao nhiêu tiền?", "price"]] },
    price: { say: ["一份八十塊。", "Yí fèn bāshí kuài.", "Một phần 80 đồng."], ask: [["好，我要一份。", "Hǎo, wǒ yào yí fèn.", "Được, cho tôi một phần.", "spicy"], ["我要兩份。", "Wǒ yào liǎng fèn.", "Cho tôi hai phần.", "spicy2"]] },
    spicy: { say: ["要不要辣？", "Yào bú yào là?", "Có ăn cay không?"], ask: [["要辣。", "Yào là.", "Có cay.", "cut"], ["不要辣。", "Bú yào là.", "Không cay.", "cut"], ["小辣就好。", "Xiǎo là jiù hǎo.", "Cay ít thôi.", "cut"]] },
    spicy2: { say: ["要不要辣？", "Yào bú yào là?", "Có ăn cay không?"], ask: [["要辣。", "Yào là.", "Có cay.", "cut2"], ["不要辣。", "Bú yào là.", "Không cay.", "cut2"], ["小辣就好。", "Xiǎo là jiù hǎo.", "Cay ít thôi.", "cut2"]] },
    cut: { say: ["要切嗎？", "Yào qiē ma?", "Có cắt ra không?"], ask: [["要切，謝謝。", "Yào qiē, xièxie.", "Cắt ra, cảm ơn.", "pay"], ["不用切。", "Búyòng qiē.", "Không cần cắt.", "pay"]] },
    cut2: { say: ["要切嗎？", "Yào qiē ma?", "Có cắt ra không?"], ask: [["要切，謝謝。", "Yào qiē, xièxie.", "Cắt ra, cảm ơn.", "pay2"], ["不用切。", "Búyòng qiē.", "Không cần cắt.", "pay2"]] },
    pay: { say: ["好，八十塊。", "Hǎo, bāshí kuài.", "Được, 80 đồng."], ask: [[...PAY, "done"]] },
    pay2: { say: ["好，一共一百六十塊。", "Hǎo, yígòng yìbǎi liùshí kuài.", "Được, tổng cộng 160 đồng."], ask: [[...PAY, "done"]] },
    done: { say: ["很燙，小心吃喔！", "Hěn tàng, xiǎoxīn chī o!", "Nóng lắm, ăn cẩn thận nha!"] },
  } },
  tanghulu: { name: BOSS, steps: {
    hi: { say: ["水果很新鮮喔！要買什麼？", "Shuǐguǒ hěn xīnxiān o! Yào mǎi shénme?", "Trái cây tươi lắm nha! Mua gì nào?"], ask: [
      ["我要一串糖葫蘆。", "Wǒ yào yí chuàn tánghúlu.", "Cho tôi một xiên kẹo hồ lô.", "kind"],
      ["糖葫蘆多少錢？", "Tánghúlu duōshǎo qián?", "Kẹo hồ lô bao nhiêu tiền?", "price"],
      ["可以試吃嗎？", "Kěyǐ shìchī ma?", "Ăn thử được không?", "taste"]] },
    price: { say: ["一串五十塊。", "Yí chuàn wǔshí kuài.", "Một xiên 50 đồng."], ask: [["好，我要一串。", "Hǎo, wǒ yào yí chuàn.", "Được, cho tôi một xiên.", "kind"]] },
    taste: { say: ["可以，這塊芒果給你。", "Kěyǐ, zhè kuài mángguǒ gěi nǐ.", "Được, cho bạn miếng xoài này."], ask: [["好甜！我要一串糖葫蘆。", "Hǎo tián! Wǒ yào yí chuàn tánghúlu.", "Ngọt quá! Cho tôi một xiên kẹo hồ lô.", "kind"]] },
    kind: { say: ["要草莓的還是葡萄的？", "Yào cǎoméi de háishì pútáo de?", "Lấy vị dâu hay vị nho?"], ask: [["草莓的。", "Cǎoméi de.", "Vị dâu.", "pay"], ["葡萄的。", "Pútáo de.", "Vị nho.", "pay"]] },
    pay: { say: ["好，五十塊。", "Hǎo, wǔshí kuài.", "Được, 50 đồng."], ask: [[...PAY, "done"]] },
    done: { say: ["謝謝！馬上吃最脆。", "Xièxie! Mǎshàng chī zuì cuì.", "Cảm ơn! Ăn liền là giòn nhất."] },
  } },
  claw: { name: CLERK, steps: {
    hi: { say: ["你好！要玩夾娃娃機嗎？", "Nǐ hǎo! Yào wán jiā wáwa jī ma?", "Chào bạn! Chơi máy gắp thú không?"], ask: [
      ["要怎麼玩？", "Yào zěnme wán?", "Chơi thế nào?", "how"], ["玩一次多少錢？", "Wán yí cì duōshǎo qián?", "Chơi một lần bao nhiêu tiền?", "price"]] },
    price: { say: ["玩一次十塊。", "Wán yí cì shí kuài.", "Một lần 10 đồng."], ask: [["要怎麼玩？", "Yào zěnme wán?", "Chơi thế nào?", "how"], ["我沒有零錢。", "Wǒ méiyǒu língqián.", "Tôi không có tiền lẻ.", "change"]] },
    how: { say: ["先投十塊，再用搖桿移動爪子。", "Xiān tóu shí kuài, zài yòng yáogǎn yídòng zhuǎzi.", "Bỏ 10 đồng trước, rồi dùng cần điều khiển để di chuyển móng gắp."], ask: [["然後呢？", "Ránhòu ne?", "Rồi sao nữa?", "then"]] },
    then: { say: ["按下按鈕，爪子就下去。", "Ànxià ànniǔ, zhuǎzi jiù xiàqù.", "Bấm nút thì móng gắp hạ xuống."], ask: [["我來試試看！", "Wǒ lái shìshi kàn!", "Để tôi thử xem!", "luck"], ["我沒有零錢。", "Wǒ méiyǒu língqián.", "Tôi không có tiền lẻ.", "change"]] },
    change: { say: ["我幫你換零錢。", "Wǒ bāng nǐ huàn língqián.", "Tôi đổi tiền lẻ cho bạn."], ask: [["謝謝你！", "Xièxie nǐ!", "Cảm ơn bạn!", "luck"]] },
    luck: { say: ["加油！祝你好運！", "Jiāyóu! Zhù nǐ hǎoyùn!", "Cố lên! Chúc bạn may mắn!"] },
  } },

  /* ---------- Người đi đường ---------- */
  student: { name: ["學生", "xuéshēng", "Học sinh"], steps: {
    hi: { say: ["你好！請問捷運站怎麼走？", "Nǐ hǎo! Qǐngwèn jiéyùnzhàn zěnme zǒu?", "Chào bạn! Cho hỏi ga tàu điện đi thế nào?"], ask: [
      ["在彩虹斑馬線旁邊。", "Zài cǎihóng bānmǎxiàn pángbiān.", "Ở cạnh vạch qua đường cầu vồng.", "thanks"], ["對不起，我不知道。", "Duìbùqǐ, wǒ bù zhīdào.", "Xin lỗi, tôi không biết.", "ok"]] },
    thanks: { say: ["太好了，謝謝你！", "Tài hǎo le, xièxie nǐ!", "Tuyệt quá, cảm ơn bạn!"] }, ok: { say: ["沒關係，謝謝！", "Méi guānxi, xièxie!", "Không sao, cảm ơn!"] },
  } },
  auntie: { name: ["阿姨", "āyí", "Cô"], steps: {
    hi: { say: ["你好，吃飽了嗎？", "Nǐ hǎo, chībǎo le ma?", "Chào cháu, ăn cơm chưa?"], ask: [["吃飽了，謝謝。", "Chībǎo le, xièxie.", "Cháu ăn rồi, cảm ơn cô.", "good"], ["還沒。", "Hái méi.", "Dạ chưa.", "eat"]] },
    good: { say: ["好，慢慢逛喔！", "Hǎo, mànmàn guàng o!", "Ừ, đi dạo thong thả nhé!"] }, eat: { say: ["天天利的滷肉飯很好吃！", "Tiāntiānlì de lǔròufàn hěn hǎochī!", "Cơm thịt kho ở Thiên Thiên Lợi ngon lắm!"], ask: [["好，我去吃吃看！", "Hǎo, wǒ qù chīchi kàn!", "Dạ, cháu đi ăn thử!", "good"]] },
  } },
  tourist: { name: ["觀光客", "guānguāngkè", "Khách du lịch"], steps: {
    hi: { say: ["請問，哪裡有珍珠奶茶？", "Qǐngwèn, nǎlǐ yǒu zhēnzhū nǎichá?", "Cho hỏi, ở đâu có trà sữa trân châu?"], ask: [["幸福堂在十字路口。", "Xìngfú Táng zài shízì lùkǒu.", "Hạnh Phúc Đường ở ngã tư.", "thanks"], ["我也在找！", "Wǒ yě zài zhǎo!", "Tôi cũng đang tìm!", "both"]] },
    thanks: { say: ["謝謝你，你人真好！", "Xièxie nǐ, nǐ rén zhēn hǎo!", "Cảm ơn, bạn tốt bụng quá!"] }, both: { say: ["那我們一起找吧！", "Nà wǒmen yìqǐ zhǎo ba!", "Vậy mình cùng tìm nhé!"] },
  } },
  office: { name: ["上班族", "shàngbānzú", "Nhân viên văn phòng"], steps: {
    hi: { say: ["不好意思，現在幾點？", "Bù hǎoyìsi, xiànzài jǐ diǎn?", "Xin lỗi, bây giờ mấy giờ rồi?"], ask: [["現在六點半。", "Xiànzài liù diǎn bàn.", "Bây giờ sáu giờ rưỡi.", "movie"], ["我沒有手錶。", "Wǒ méiyǒu shǒubiǎo.", "Tôi không có đồng hồ.", "ok"]] },
    movie: { say: ["謝謝！我要去看電影了。", "Xièxie! Wǒ yào qù kàn diànyǐng le.", "Cảm ơn! Tôi phải đi xem phim đây."] }, ok: { say: ["沒關係，謝謝！", "Méi guānxi, xièxie!", "Không sao, cảm ơn!"] },
  } },
  girl: { name: ["女生", "nǚshēng", "Bạn nữ"], steps: {
    hi: { say: ["你好！你是哪裡人？", "Nǐ hǎo! Nǐ shì nǎlǐ rén?", "Chào bạn! Bạn là người ở đâu?"], ask: [["我是越南人。", "Wǒ shì Yuènán rén.", "Tôi là người Việt Nam.", "good"], ["你猜猜看！", "Nǐ cāicai kàn!", "Bạn đoán thử xem!", "guess"]] },
    guess: { say: ["是越南嗎？", "Shì Yuènán ma?", "Là Việt Nam hả?"], ask: [["對！你好厲害！", "Duì! Nǐ hǎo lìhài!", "Đúng rồi! Bạn giỏi quá!", "good"]] },
    good: { say: ["你的中文很好！", "Nǐ de Zhōngwén hěn hǎo!", "Tiếng Trung của bạn tốt lắm!"], ask: [["謝謝，我還在學。", "Xièxie, wǒ hái zài xué.", "Cảm ơn, tôi vẫn đang học.", "bye"]] },
    bye: { say: ["加油！再見！", "Jiāyóu! Zàijiàn!", "Cố lên! Tạm biệt!"] },
  } },
  boy: { name: ["男生", "nánshēng", "Bạn nam"], steps: {
    hi: { say: ["今天人好多喔！", "Jīntiān rén hǎo duō o!", "Hôm nay đông người quá!"], ask: [["對啊，很熱鬧。", "Duì a, hěn rènào.", "Ừ, náo nhiệt ghê.", "ask"], ["你要去哪裡？", "Nǐ yào qù nǎlǐ?", "Bạn đi đâu vậy?", "go"]] },
    ask: { say: ["你也是來逛街的嗎？", "Nǐ yě shì lái guàngjiē de ma?", "Bạn cũng đến dạo phố à?"], ask: [["對，我來買東西。", "Duì, wǒ lái mǎi dōngxi.", "Ừ, tôi đến mua đồ.", "bye"]] },
    go: { say: ["我要去買盲盒。", "Wǒ yào qù mǎi mánghé.", "Tôi đi mua hộp mù."], ask: [["玩得開心！", "Wán de kāixīn!", "Chơi vui nhé!", "bye"]] },
    bye: { say: ["謝謝，你也是！再見！", "Xièxie, nǐ yě shì! Zàijiàn!", "Cảm ơn, bạn cũng vậy nhé! Tạm biệt!"] },
  } },
  mom: { name: ["小姐", "xiǎojiě", "Chị"], steps: {
    hi: { say: ["請問，哪裡有洗手間？", "Qǐngwèn, nǎlǐ yǒu xǐshǒujiān?", "Cho hỏi, ở đâu có nhà vệ sinh?"], ask: [["捷運站裡面有。", "Jiéyùnzhàn lǐmiàn yǒu.", "Trong ga tàu điện có.", "thanks"], ["不好意思，我也不知道。", "Bù hǎoyìsi, wǒ yě bù zhīdào.", "Xin lỗi, tôi cũng không biết.", "ok"]] },
    thanks: { say: ["太好了，謝謝你！", "Tài hǎo le, xièxie nǐ!", "Tuyệt quá, cảm ơn bạn!"] }, ok: { say: ["沒關係，我再問問。", "Méi guānxi, wǒ zài wènwen.", "Không sao, để tôi hỏi thêm."] },
  } },
  photo: { name: ["先生", "xiānshēng", "Anh"], steps: {
    hi: { say: ["你好，可以幫我拍照嗎？", "Nǐ hǎo, kěyǐ bāng wǒ pāizhào ma?", "Chào bạn, chụp giúp tôi tấm hình được không?"], ask: [["可以啊！", "Kěyǐ a!", "Được chứ!", "pose"], ["對不起，我趕時間。", "Duìbùqǐ, wǒ gǎn shíjiān.", "Xin lỗi, tôi đang vội.", "ok"]] },
    pose: { say: ["謝謝！我站在這裡。", "Xièxie! Wǒ zhàn zài zhèlǐ.", "Cảm ơn! Tôi đứng ở đây nhé."], ask: [["好，一、二、三！", "Hǎo, yī, èr, sān!", "Được, một, hai, ba!", "done"]] },
    done: { say: ["拍得真好！謝謝你！", "Pāi de zhēn hǎo! Xièxie nǐ!", "Chụp đẹp quá! Cảm ơn bạn!"] }, ok: { say: ["沒關係，再見！", "Méi guānxi, zàijiàn!", "Không sao, tạm biệt!"] },
  } },
};
