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
};
