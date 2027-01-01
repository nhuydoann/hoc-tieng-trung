// Nội thất các quán đi vào được. Tọa độ cùng hệ với mapLayout.ts, đơn vị mét.
// rect: [x1, z1, x2, z2] là chỗ đồ vật chiếm trên sàn (nhân vật không đi xuyên qua). h: cao bao nhiêu.
export type Piece = { rect: [number, number, number, number]; h: number };
export type Room = { ceiling: number; zh: string; py: string; vi: string; pieces: Record<string, Piece> };

export const rooms: Record<string, Room> = {
  xingfutang: {
    ceiling: 3.3, zh: "幸福堂", py: "Xìngfú Táng", vi: "Quán trà sữa trân châu",
    pieces: {
      counter: { rect: [7.7, 9.5, 15.85, 10.25], h: 1.0 }, // quầy gọi món
      cabinet: { rect: [6.15, 9.5, 7.7, 10.25], h: 1.25 }, // tủ bánh kính
      stove: { rect: [12.4, 11.0, 14.2, 11.9], h: 0.85 }, // bếp nấu trân châu
      back: { rect: [6.2, 12.25, 15.85, 12.85], h: 0.9 }, // kệ pha chế
      table: { rect: [13.7, 6.55, 14.5, 7.35], h: 0.75 },
      stoolA: { rect: [13.05, 6.75, 13.4, 7.1], h: 0.45 },
      stoolB: { rect: [14.85, 6.75, 15.2, 7.1], h: 0.45 },
      barrel: { rect: [15.1, 8.3, 15.85, 9.05], h: 1.0 },
    },
  },
  seven: {
    ceiling: 3.2, zh: "7-ELEVEN", py: "biànlì shāngdiàn", vi: "Cửa hàng tiện lợi",
    pieces: {
      fridge: { rect: [18.15, -14.85, 25.4, -14.1], h: 2.15 }, // tủ đồ uống
      chiller: { rect: [18.15, -13.1, 18.9, -8.9], h: 1.6 }, // tủ cơm nắm, cơm hộp
      shelfA: { rect: [20.3, -12.5, 21.15, -8.4], h: 1.8 }, // kệ đồ ăn vặt
      shelfB: { rect: [22.4, -12.5, 23.25, -8.4], h: 1.8 }, // kệ mì gói, đồ dùng
      counter: { rect: [24.35, -11.2, 25.1, -6.6], h: 1.0 }, // quầy tính tiền
      back: { rect: [26.3, -11.2, 26.85, -6.6], h: 0.95 }, // kệ sau quầy, máy cà phê
      gateN: { rect: [25.1, -11.2, 26.3, -11.1], h: 0.95 }, // cửa nhỏ chặn lối vào sau quầy
      gateS: { rect: [25.1, -6.7, 26.3, -6.6], h: 0.95 },
      ibon: { rect: [18.15, -7.9, 18.75, -7.25], h: 1.45 },
      atm: { rect: [18.15, -6.9, 18.85, -6.1], h: 1.55 },
      magazines: { rect: [19.4, -5.65, 21.1, -5.25], h: 1.15 },
    },
  },
  popmart: {
    ceiling: 3.3, zh: "POP MART", py: "mánghé diàn", vi: "Cửa hàng hộp mù",
    pieces: {
      statue: { rect: [-12.4, 10.1, -10.6, 11.9], h: 0.4 }, // mô hình khổng lồ giữa quán
      shelfW: { rect: [-17.86, 6.5, -17.4, 15.9], h: 2.0 }, // kệ hộp mù
      shelfS: { rect: [-16.7, 16.4, -9.7, 16.86], h: 2.0 }, // kệ trưng bày mô hình
      islandA: { rect: [-15.6, 8.2, -14.5, 10.8], h: 0.9 }, // bàn hộp mù
      islandB: { rect: [-15.6, 12.2, -14.5, 14.6], h: 0.9 },
      window: { rect: [-6.75, 10.7, -6.2, 13.5], h: 0.9 }, // tủ kính nhìn ra phố
      gacha: { rect: [-16.9, 5.3, -13.3, 5.85], h: 1.5 }, // dãy máy trứng đồ chơi
      counter: { rect: [-9.5, 14.3, -6.2, 14.95], h: 1.0 }, // quầy tính tiền
      gate: { rect: [-9.5, 14.95, -9.4, 16.4], h: 0.95 },
      back: { rect: [-9.2, 16.45, -6.2, 16.86], h: 0.95 },
    },
  },
  tiantianli: {
    ceiling: 3.3, zh: "天天利美食坊", py: "Tiāntiānlì Měishífāng", vi: "Quán cơm Đài Loan",
    pieces: {
      counter: { rect: [-24.95, -9.5, -24.25, -5.3], h: 1.0 }, // quầy bếp mở
      counterN: { rect: [-26.86, -10.2, -24.25, -9.5], h: 1.0 },
      stove: { rect: [-26.86, -9.4, -26.2, -5.5], h: 0.85 },
      fridge: { rect: [-26.86, -12.5, -26.15, -11.1], h: 1.95 }, // tủ nước tự lấy
      side: { rect: [-26.86, -14.86, -25.0, -14.25], h: 0.95 }, // kệ canh, đũa muỗng
      tableA: { rect: [-20.3, -8.0, -19.1, -7.25], h: 0.75 },
      tableB: { rect: [-20.3, -10.7, -19.1, -9.95], h: 0.75 },
      tableC: { rect: [-20.3, -13.4, -19.1, -12.65], h: 0.75 },
      tableD: { rect: [-23.9, -13.4, -22.7, -12.65], h: 0.75 },
    },
  },
};

// Ghế đẩu: mỗi bàn bốn cái, hai bên bàn
for (const t of ["A", "B", "C", "D"]) {
  const [x1, z1, x2, z2] = rooms.tiantianli.pieces[`table${t}`].rect;
  [[x1 + 0.3, z1 - 0.3], [x2 - 0.3, z1 - 0.3], [x1 + 0.3, z2 + 0.3], [x2 - 0.3, z2 + 0.3]].forEach(([x, z], i) => {
    rooms.tiantianli.pieces[`stool${t}${i}`] = { rect: [x - 0.15, z - 0.15, x + 0.15, z + 0.15], h: 0.45 };
  });
}
