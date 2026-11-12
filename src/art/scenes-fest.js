/* ================= TRANG TRÍ NGÀY LỄ (văn phòng lầu cao) =================
   Người dùng (12/11/2026): "trang trí lại cho thật đẹp, thật rực rỡ, đừng sơ sài". Trang trí treo theo CỬA SỔ DÀI
   (holidayDecor: Tết từ rằm tháng Chạp tới mùng 10, Noel cả tháng 12…) — người đi lại / thoại / hiệu ứng đặc biệt
   chỉ quanh đúng ngày (holiday() trong scenes-strip.js).
   2 lượt vẽ trong officeHigh:
     festBack  — ngay sau tường kính: dán kính, đèn bệ kính, vách + cửa (người / bàn / nội thất vẽ ĐÈ lên)
     festFront — cuối cảnh: dây treo trần + đồ treo, băng rôn giữa trần, đồ trên từng bàn
   Món lớn dưới sàn đi qua officeDecor: festFloor(ctx, id, "big" | "small", x, fy, f) thay bảng trắng / cây cảnh.
   Hình nhỏ vẽ bằng fArt (mỗi dòng một chuỗi, "." = trong suốt, ký tự → màu trong bảng pal). */

function fArt(ctx, x, y, rows, pal, flip) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    for (let i = 0; i < r.length;) {
      const c = r[i];
      if (c === "." || c === " ") { i++; continue; }
      let n = 1;
      while (i + n < r.length && r[i + n] === c) n++;
      px(ctx, flip ? x + r.length - i - n : x + i, y + j, n, 1, pal[c]);
      i += n;
    }
  }
}
// dây võng giữa 2 điểm treo; cols lặp theo từng 2px (kim tuyến)
function fSwag(ctx, x0, x1, y, sag, cols, th = 2) {
  const n = x1 - x0;
  for (let x = 0; x < n; x++) px(ctx, x0 + x, y + Math.round(sag * Math.sin(Math.PI * x / n)), 1, th, cols[(x >> 1) % cols.length]);
}
const fSwagY = (x, x0, x1, y, sag) => y + Math.round(sag * Math.sin(Math.PI * (x - x0) / (x1 - x0)));
function fStar(ctx, x, y, c) {                    // sao 5 cánh 5×5
  px(ctx, x + 2, y, 1, 1, c); px(ctx, x, y + 1, 5, 1, c); px(ctx, x + 1, y + 2, 3, 1, c);
  px(ctx, x + 1, y + 3, 1, 1, c); px(ctx, x + 3, y + 3, 1, 1, c);
}
function fFlower(ctx, x, y, petal, core) {        // bông hoa 3×3
  px(ctx, x + 1, y, 1, 3, petal); px(ctx, x, y + 1, 3, 1, petal); px(ctx, x + 1, y + 1, 1, 1, core);
}
function fFlag(ctx, x, y, w, h, f, wave = true) { // cờ đỏ sao vàng gợn sóng
  for (let i = 0; i < w; i++) px(ctx, x + i, y + (wave ? ((i + f * 2) % 8 < 4 ? 0 : 1) : 0), 1, h, i % 6 === 5 ? "#C42525" : "#DA2A2A");
  const sx = x + ((w - 5) >> 1), sy = y + ((h - 4) >> 1) + (wave ? ((sx - x + 2 + f * 2) % 8 < 4 ? 0 : 1) : 0);
  if (h >= 8) fStar(ctx, sx, sy, "#FFD84A");
  else { px(ctx, sx + 1, sy + 1, 3, 1, "#FFD84A"); px(ctx, sx + 2, sy, 1, 3, "#FFD84A"); }
}
const fGlow = (ctx, x, y, w, h, c) => dither(ctx, x, y, w, h, c, 2);

/* ---------- hình nhỏ ---------- */
const FA = {
  lantern: ["...k...", "..ggg..", ".RrhrR.", "RrhrrrR", "RrhryrR", "RrhrrrR", "RrrrrrR", ".RrrrR.", "..ggg..", "...g...", "..ggg..", "..g.g.."],
  lixi: ["RRRR", "RggR", "RrrR", "RyyR", "RrrR", "RRRR"],
  phuc: ["....g....", "...grg...", "..grrrg..", ".grryrrg.", "grryyyrrg", ".grryrrg.", "..grrrg..", "...grg...", "....g...."],
  bauble: ["..s..", ".rrr.", "rhrrr", "rhrrr", "rrrrR", ".rrR."],
  cane: [".rw.", "w..r", "r..w", "...r", "...w", "...r", "...w", "...r"],
  flake: ["...w...", ".w.w.w.", "..www..", "wwwwwww", "..www..", ".w.w.w.", "...w..."],
  bow: ["rr.rr", "rrrrr", ".r.r."],
  hat: ["........ww.", "......rrww.", ".....rrr...", "...rrrrr...", ".rrrrrrrr..", "wwwwwwwwwww"],
  pumpkin: ["...g...", ".ooooo.", "oyoooyo", "ooooooo", "oyyyyyo", ".ooooo."],
  bigPumpkin: ["......gg......", "....gggg......", "..oooOoooOoo..", ".ooOooOooOooo.", "oooOyyoOoyyOoo", "ooOyyyoOoyyyOo",
    "ooOooooOooooOo", "ooOyoyyyyyoyOo", "ooOoyyyyyyyoOo", ".ooOoooOooOoo.", "..oooOoooOoo.."],
  bat: [["k.......k", "kk.kkk.kk", ".kkkkkkk.", "...k.k..."], ["...kkk...", "kkkkkkkkk", "k..k.k..k", "........."]],
  spider: ["k.k.k", ".kkk.", "kkrkk", ".k.k."],
  ghost: ["..www..", ".wwwww.", "wwkwkww", "wwwwwww", "wwwkwww", "wwwwwww", "w.ww.ww"],
  heart: [".hh.hh.", "hlhhhhh", "hlhhhhh", ".hhhhh.", "..hhh..", "...h..."],
  starLantern: ["....y....", "...yyy...", "yyyyyyyyy", ".yyyryyy.", "..yyyyy..", ".yyy.yyy.", "yy.....yy"],
  roundLantern: ["..g..", ".ooo.", "oyooo", "oyooo", ".ooo.", "..g.."],
  carp: ["...rr.....", ".rrrrrr.y.", "rkrryrrryy", "rrrrrrrr.y", ".rrrrrr.y.", "...rr....."],
  crane: ["c....", "cc..c", ".cccc", "..cc."],
  gift: ["..r.r..", "gggrggg", "gggrggg", "rrrrrrr", "gggrggg", "gggrggg"],
  tag: [".yyy.", "yyyyy", "yryry", "yyryy", "yryry", "yyyyy"],
};
const PAL = {
  tet: { k: "#6B4A33", g: "#F2C14E", y: "#FBE79B", r: "#D62B2B", R: "#9E1B1B", h: "#FF7A6B" },
  xmas: { s: "#C9C4D4", r: "#D62B2B", R: "#9E1B1B", h: "#FF8F80", w: "#FFFFFF" },
  halloween: { g: "#3E7A4E", o: "#E07A1F", O: "#B5561A", y: "#FFD84A", k: "#1E1826", r: "#E0303A", w: "#F2EFE8" },
  love: { h: "#E0588A", l: "#FF9DBA" },
  moon: { y: "#FFD84A", r: "#D62B2B", o: "#F08A2B", g: "#F2C14E", k: "#1E1826" },
};

/* ---------- lịch: dịp nào đang treo trang trí ---------- */
// TRANG TRÍ (cửa sổ DÀI): ngày lễ đúng hôm đó thắng; ngày thường lấy dịp có cửa sổ trang trí đang mở.
function holidayDecor() {
  const G = typeof globalThis !== "undefined" ? globalThis : {};
  if (G.FORCE_DECOR) return G.FORCE_DECOR;
  const hol = holiday();
  if (hol && hol !== "sale") return hol;
  if (G.FORCE_HOLIDAY) return hol;
  const d = realDate(), m = d.getMonth() + 1, day = d.getDate();
  const md = m * 100 + day, near = (dates, a, b) => dates.some((s) => {
    const diff = (d - new Date(s + "T00:00:00")) / 86400000;
    return diff >= a && diff < b + 1;
  });
  if (near(TET_DATES, -15, 10)) return "tet";                         // rằm tháng Chạp → mùng 10
  if (md >= 212 && md <= 215) return "valentine";
  if (md >= 306 && md <= 310) return "women83";                       // hoa còn trên bàn vài ngày
  if (md >= 423 && md <= 501) return "reunif";                        // cờ treo trước 1 tuần
  if (md >= 826 && md <= 903) return "national";
  if (near(MIDAUTUMN_DATES, -14, 1)) return "midautumn";              // mùng 1 → 16 tháng 8 âm
  if (md >= 1018 && md <= 1022) return "women2010";
  if (md >= 1023 && md <= 1101) return "halloween";
  if (md >= 1117 && md <= 1120) return "teacher";
  if (m === 12) return "xmas";                                        // cả tháng 12
  const tm = new Date(d.getTime() + 86400000);                        // băng rôn sale treo từ hôm trước
  if (hol === "sale" || (tm.getMonth() + 1 === tm.getDate() && tm.getMonth() >= 8)) return "sale";
  return null;
}
// CAN CHI năm âm lịch cho băng rôn Tết ("XUÂN BÍNH NGỌ")
function canChi(y) {
  return ["CANH", "TÂN", "NHÂM", "QUÝ", "GIÁP", "ẤT", "BÍNH", "ĐINH", "MẬU", "KỶ"][y % 10] + " " +
    ["THÂN", "DẬU", "TUẤT", "HỢI", "TÝ", "SỬU", "DẦN", "MÃO", "THÌN", "TỴ", "NGỌ", "MÙI"][y % 12];
}
function tetYear() {
  const d = realDate();
  for (const s of TET_DATES) if ((d - new Date(s + "T00:00:00")) / 86400000 < 30) return +s.slice(0, 4);
  return d.getFullYear();
}

/* ---------- bảng từng dịp ---------- */
// bulbs: màu đèn bệ kính · banner: [chữ…], [nền, viền, chữ, chữ nháy]
const FEST = {
  tet: { bulbs: ["#FF4A3D", "#FFD84A"], banner: () => ["CHÚC MỪNG NĂM MỚI", "XUÂN " + canChi(tetYear()), "AN KHANG THỊNH VƯỢNG"], bc: ["#C8202A", "#F2C14E", "#FFE58A", "#FFF7D6"] },
  xmas: { bulbs: ["#FF4A3D", "#3EDC7A", "#FFD84A", "#5AB8FF"], banner: () => ["MERRY CHRISTMAS", "GIÁNG SINH AN LÀNH"], bc: ["#1F6B45", "#D62B2B", "#FFFFFF", "#FFD84A"] },
  halloween: { bulbs: ["#FF8A1F", "#A35AE0"], banner: () => ["HAPPY HALLOWEEN", "TRICK OR TREAT!"], bc: ["#24182E", "#E07A1F", "#FF9A2E", "#8FE05A"] },
  valentine: { bulbs: ["#FF5C93", "#FF9DBA", "#FFFFFF"], banner: () => ["HAPPY VALENTINE", "LOVE IS IN THE AIR"], bc: ["#E0588A", "#FFFFFF", "#FFFFFF", "#FFE0EA"] },
  women83: { bulbs: ["#FF7AB0", "#FFD84A", "#B98AFF"], banner: () => ["CHÚC MỪNG NGÀY 8/3", "CHỊ EM LUÔN XINH ĐẸP"], bc: ["#B03C82", "#FFD84A", "#FFFFFF", "#FFE0EA"] },
  women2010: { bulbs: ["#FF7AB0", "#FFD84A", "#B98AFF"], banner: () => ["CHÚC MỪNG NGÀY 20/10", "PHỤ NỮ VIỆT NAM"], bc: ["#B03C82", "#FFD84A", "#FFFFFF", "#FFE0EA"] },
  teacher: { bulbs: ["#5AB8FF", "#FFD84A", "#FFFFFF"], banner: () => ["TRI ÂN NGÀY 20/11", "CẢM ƠN NGƯỜI DẪN DẮT"], bc: ["#2E5AA8", "#FFD84A", "#FFFFFF", "#FFE58A"] },
  midautumn: { bulbs: ["#FF8A1F", "#FFD84A", "#FF4A3D"], banner: () => ["VUI TẾT TRUNG THU", "RẰM THÁNG TÁM"], bc: ["#C8202A", "#F2C14E", "#FFE58A", "#FFF7D6"] },
  reunif: { bulbs: ["#FF4A3D", "#FFD84A"], banner: () => ["MỪNG 30/4 - 1/5", "NON SÔNG THỐNG NHẤT"], bc: ["#C8202A", "#F2C14E", "#FFE58A", "#FFF7D6"] },
  national: { bulbs: ["#FF4A3D", "#FFD84A"], banner: () => ["MỪNG QUỐC KHÁNH 2/9", "TỰ HÀO VIỆT NAM"], bc: ["#C8202A", "#F2C14E", "#FFE58A", "#FFF7D6"] },
  sale: { bulbs: ["#FF4A3D", "#FFD84A"], banner: null },
};
const FEST_FLOWERS = ["#FF7AB0", "#FFD84A", "#E0303A", "#FFFFFF", "#B98AFF", "#FF9A4A"];

/* ================= LƯỢT SAU: dán kính · đèn bệ kính · vách + cửa ================= */
function festBack(ctx, d, W, fy, skyB, f, t, night) {
  const F = FEST[d];
  if (!F) return;
  const wr = W - 48;
  // --- dán kính: giữa mỗi ô kính (đố kính cách 52px), xen kẽ 2 kiểu ---
  for (let k = 0; k * 52 + 40 < wr; k++) {
    const cx = k * 52 + 14, alt = k % 2, y = 17;                     // 1/4 ô: giữa ô đã có đồ treo trần
    if (d === "tet") alt ? fArt(ctx, cx - 4, y, FA.phuc, PAL.tet) : maiSprig(ctx, cx - 5, y, f + k);
    else if (d === "xmas") {
      fArt(ctx, cx - 3, y + (alt ? 4 : 0), FA.flake, PAL.xmas);
      px(ctx, k * 52 + 2, 4, 50, 1, "rgba(255,255,255,0.55)");       // sương giá mép trên ô kính
      dither(ctx, k * 52 + 2, 5, 50, 3, "#FFFFFF", 2);
    } else if (d === "halloween") {
      web(ctx, k * 52 + 2, 4, alt);                                   // mạng nhện góc ô kính
      if (alt) fArt(ctx, cx - 4, y + 2, FA.bat[0], PAL.halloween);
      else fArt(ctx, cx - 3, y, FA.ghost, PAL.halloween);
    } else if (d === "valentine") {
      fArt(ctx, cx - 3, y + alt * 3, FA.heart, PAL.love);
      spHeart(ctx, cx + 6, y + 8 - alt * 3, "#FF9DBA");
    } else if (["women83", "women2010", "teacher"].includes(d)) {
      for (let i = 0; i < 3; i++) fFlower(ctx, cx - 5 + i * 4, y + (i % 2) * 3, FEST_FLOWERS[(i + k) % 6], "#FFF3A0");
    } else if (d === "midautumn") fArt(ctx, cx - 4, y + alt * 3, FA.starLantern, { y: alt ? "#FFD84A" : "#FF6B3D", r: "#D62B2B" });
    else if (d === "reunif" || d === "national") { if (alt) fFlag(ctx, cx - 7, y - 1, 14, 9, f + k); else fStar(ctx, cx - 2, y + 2, "#FFD84A"); }
    else if (d === "sale") fArt(ctx, cx - 2, y + alt * 3, FA.tag, { y: "#FFD84A", r: "#D62B2B" });
  }
  // --- đèn nháy dọc bệ kính (bàn / nội thất vẽ đè lên → chỉ thấy ở khe trống) ---
  if (d === "xmas") { px(ctx, 0, skyB - 1, wr, 1, "#FFFFFF"); for (let x = 3; x < wr; x += 7) px(ctx, x, skyB - 2, 3, 1, "#FFFFFF"); }
  px(ctx, 0, skyB + 1, wr, 1, "#3A3F52");
  for (let x = 2, i = 0; x < wr; x += 6, i++) {
    const on = (i + Math.floor(t / 400)) % 3 !== 0;
    const c = F.bulbs[i % F.bulbs.length];
    px(ctx, x, skyB + 2, 2, 2, on ? c : "#4A4E60");
    if (on && night) px(ctx, x - 1, skyB + 1, 4, 1, c);
  }
  // --- vách phải + cửa (W-48 … W): giữa vách và cửa còn 16px, cửa x W-30…W-6 ---
  const vx = wr + 3, doorY = fy - 40;
  if (d === "tet") {                                                  // câu đối 2 bên cửa + chữ Phúc trên cửa
    [vx + 9, W - 5].forEach((cx2) => {
      px(ctx, cx2, doorY - 2, 4, 30, "#C8202A"); px(ctx, cx2, doorY - 2, 4, 1, "#F2C14E");
      for (let j = 0; j < 6; j++) px(ctx, cx2 + 1, doorY + 2 + j * 4, 2, 2, "#F2C14E");
    });
    fArt(ctx, W - 22, fy - 21, FA.phuc, PAL.tet);
    fArt(ctx, vx, doorY + 6, FA.lantern, PAL.tet);
  } else if (d === "xmas") {                                          // vòng nguyệt quế trên cửa + tất treo
    wreath(ctx, W - 24, fy - 23, ["#1F6B45", "#2C8A55", "#3EA866"], f, ["#D62B2B", "#FFD84A"]);
    fArt(ctx, W - 21, fy - 25, FA.bow, PAL.xmas);
    px(ctx, vx + 3, doorY + 4, 5, 1, "#8A6A48");
    fArt(ctx, vx + 2, doorY + 5, ["wwwww", "rrrrr", "rrrrr", "rrrrr", "rrrrr", "rrrrrrr", ".rrrrrr"], PAL.xmas);
    fArt(ctx, vx + 6, doorY + 16, FA.cane, PAL.xmas);
  } else if (d === "halloween") {                                     // ma dán cửa + nhện thả từ trần vách
    fArt(ctx, W - 22, fy - 22, FA.ghost, PAL.halloween);
    web(ctx, wr + 1, 15, 0);
    const sy = doorY + 4 + Math.round(Math.sin(t / 600) * 4);
    px(ctx, vx + 6, 15, 1, sy - 15, "#C9C4D4"); fArt(ctx, vx + 4, sy, FA.spider, PAL.halloween);
  } else if (["valentine", "women83", "women2010", "teacher"].includes(d)) {   // vòng hoa / tim trên cửa
    const cols = d === "valentine" ? ["#E0588A", "#FF9DBA", "#C8322B"] : d === "teacher" ? ["#3E7A4E", "#5AAA5E"] : ["#3E7A4E", "#5AAA5E"];
    wreath(ctx, W - 24, fy - 23, cols, f, d === "valentine" ? ["#FFFFFF"] : FEST_FLOWERS);
    if (d === "valentine") fArt(ctx, W - 21, fy - 19, FA.heart, PAL.love);
    else fArt(ctx, W - 20, fy - 24, FA.bow, { r: d === "teacher" ? "#2E5AA8" : "#E0588A" });
  } else if (d === "midautumn") {
    const sw = Math.round(Math.sin(t / 700) * 1.5);
    if (night) fGlow(ctx, vx - 2, 18, 15, 12, "#8A5A1E");
    px(ctx, vx + 5, 15, 1, 6, "#6B4A33"); fArt(ctx, vx + 1 + sw, 21, FA.starLantern, { y: "#FFD84A", r: "#D62B2B" });
    fArt(ctx, W - 23, fy - 21, FA.carp, PAL.moon);
  } else if (d === "reunif" || d === "national") {                    // cờ cắm chéo trên vách
    for (let i = 0; i < 14; i++) px(ctx, vx + 1 + (i >> 1), doorY + 18 - i, 1, 1, "#C9C4D4");
    fFlag(ctx, vx + 7, doorY + 2, 12, 8, f);
    fArt(ctx, W - 21, fy - 20, ["....g....", "...ggg...", "ggggggggg", ".ggggggg.", "..ggggg..", ".gg...gg."], { g: "#FFD84A" });
  } else if (d === "sale") {                                          // áp phích SALE
    px(ctx, vx, doorY + 2, 13, 17, "#D62B2B"); px(ctx, vx + 1, doorY + 3, 11, 15, "#FF4A3D");
    px(ctx, vx + 2, doorY + 5, 9, 4, "#FFD84A"); px(ctx, vx + 3, doorY + 11, 7, 1, "#FFFFFF"); px(ctx, vx + 3, doorY + 13, 5, 1, "#FFFFFF");
  }
}
function web(ctx, x, y, flip) {                     // mạng nhện góc 10×10
  const c = "rgba(240,236,250,0.85)", s = flip ? -1 : 1, ox = flip ? x + 49 : x;
  for (let i = 0; i < 10; i++) { px(ctx, ox + s * i, y, 1, 1, c); px(ctx, ox, y + i, 1, 1, c); px(ctx, ox + s * i, y + i, 1, 1, c); }
  [3, 6, 9].forEach((r) => { for (let i = 0; i <= r; i++) px(ctx, ox + s * i, y + r - (i * i) / (r * 1.4) | 0, 1, 1, c); });
}
function wreath(ctx, x, y, greens, f, dots) {       // vòng tròn 12×12 lá + điểm màu
  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2, rx = x + 6 + Math.cos(ang) * 5 | 0, ry = y + 6 + Math.sin(ang) * 5 | 0;
    px(ctx, rx - 1, ry - 1, 2, 2, greens[a % greens.length]);
  }
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2 + 0.4, rx = x + 6 + Math.cos(ang) * 5 | 0, ry = y + 6 + Math.sin(ang) * 5 | 0;
    px(ctx, rx, ry, 1, 1, dots[(a + (f >> 1)) % dots.length]);
  }
}
function maiSprig(ctx, x, y, f) {                   // cành mai vàng dán kính
  px(ctx, x, y + 9, 3, 1, "#6B4A33"); px(ctx, x + 3, y + 8, 3, 1, "#6B4A33"); px(ctx, x + 6, y + 6, 2, 2, "#6B4A33"); px(ctx, x + 8, y + 4, 2, 2, "#6B4A33");
  px(ctx, x + 4, y + 4, 1, 4, "#6B4A33");
  [[0, 6], [3, 1], [7, 1], [9, 6], [5, 4]].forEach(([dx, dy], i) => fFlower(ctx, x + dx, y + dy, (i + f) % 4 ? "#FFD23E" : "#FFE98A", "#E8892B"));
}

/* ================= LƯỢT TRƯỚC: dây treo trần · băng rôn · đồ trên bàn ================= */
function festFront(ctx, d, W, fy, f, t, night, desks, saleOn) {
  const F = FEST[d];
  if (!F) return;
  const wr = W - 48, seg = 52;
  // --- dây treo trần: võng giữa các đố kính, đồ treo ở điểm neo (đố) và giữa nhịp ---
  for (let k = 0, x = 0; x + 8 < wr; k++, x += seg) {
    const x1 = Math.min(x + seg, wr), mid = (x + x1) >> 1;
    if (d === "tet") {
      fSwag(ctx, x, x1, 4, 6, ["#D62B2B", "#F2C14E", "#D62B2B", "#FF6B5E"], 2);
      fSwag(ctx, x, x1, 4, 3, ["#FBE79B", "#F2C14E"], 1);
      if (k % 2) firecracker(ctx, mid - 1, fSwagY(mid, x, x1, 4, 6) + 2, 10, f + k);
      else { px(ctx, mid, fSwagY(mid, x, x1, 4, 6) + 2, 1, 3, "#F2C14E"); fArt(ctx, mid - 2, fSwagY(mid, x, x1, 4, 6) + 5, FA.lixi, PAL.tet); }
    } else if (d === "xmas") {
      fSwag(ctx, x, x1, 4, 6, ["#1F6B45", "#2C8A55", "#164E33", "#3EA866"], 3);
      for (let bx = x + 3, i = 0; bx < x1 - 1; bx += 5, i++) {          // đèn nháy trên dây
        const on = (i + k + Math.floor(t / 350)) % 3 !== 0;
        px(ctx, bx, fSwagY(bx, x, x1, 4, 6) + 3, 2, 2, on ? F.bulbs[(i + k) % 4] : "#3A3F52");
      }
      const by = fSwagY(mid, x, x1, 4, 6) + 3, len = 3 + (k % 3) * 3;
      px(ctx, mid, by, 1, len, "#C9C4D4");
      if (k % 3 === 2) fArt(ctx, mid - 1, by + len, FA.cane, PAL.xmas);
      else fArt(ctx, mid - 2, by + len, FA.bauble, k % 3 ? { ...PAL.xmas, r: "#F2C14E", R: "#B8862A", h: "#FFF3B0" } : PAL.xmas);
    } else if (d === "halloween") {
      fSwag(ctx, x, x1, 4, 5, ["#1E1826"], 1);
      for (let bx = x + 2, i = 0; bx < x1 - 4; bx += 7, i++) {           // cờ đuôi nheo tam giác
        const by = fSwagY(bx + 2, x, x1, 4, 5) + 1, c = ["#E07A1F", "#7A3EA8", "#1E1826", "#6FBF3E"][(i + k) % 4];
        px(ctx, bx, by, 5, 2, c); px(ctx, bx + 1, by + 2, 3, 2, c); px(ctx, bx + 2, by + 4, 1, 1, c);
      }
      if (k % 2) {                                                     // nhện thả tơ lên xuống
        const sy = 12 + Math.round(Math.sin(t / 500 + k) * 4);
        px(ctx, mid + 2, 9, 1, sy - 9, "#C9C4D4"); fArt(ctx, mid, sy, FA.spider, PAL.halloween);
      } else fArt(ctx, mid - 4, 13 + ((f + k) % 3), FA.bat[(f + k) % 2], PAL.halloween);
    } else if (d === "valentine") {
      fSwag(ctx, x, x1, 4, 5, ["#E0588A"], 1);
      for (let bx = x + 3, i = 0; bx < x1 - 4; bx += 8, i++) spHeart(ctx, bx, fSwagY(bx + 2, x, x1, 4, 5) + 1, i % 2 ? "#FF9DBA" : "#E0588A");
      const by = fSwagY(mid, x, x1, 4, 5) + 1, len = 4 + (k % 2) * 4;
      px(ctx, mid, by, 1, len, "#F5D0DC"); fArt(ctx, mid - 3, by + len + ((f + k) % 2), FA.heart, k % 2 ? PAL.love : { h: "#C8322B", l: "#FF6B6B" });
    } else if (d === "women83" || d === "women2010" || d === "teacher") {
      const vine = d === "teacher" ? ["#2E5AA8", "#FFD84A", "#FFFFFF"] : ["#3E7A4E", "#5AAA5E"];
      fSwag(ctx, x, x1, 4, 5, vine, 1);
      for (let bx = x + 2, i = 0; bx < x1 - 2; bx += 5, i++) fFlower(ctx, bx, fSwagY(bx + 1, x, x1, 4, 5), FEST_FLOWERS[(i + k) % 6], "#FFF3A0");
      const by = fSwagY(mid, x, x1, 4, 5) + 3, len = 3 + (k % 2) * 3;
      px(ctx, mid, by, 1, len, "#C9C4D4");
      if (d === "teacher") fArt(ctx, mid - 2, by + len + ((f + k) % 2), FA.crane, { c: ["#FFFFFF", "#FFD84A", "#5AB8FF"][k % 3] });
      else {                                                          // quả cầu hoa
        const cx = mid - 3, cy = by + len;
        for (let i = 0; i < 7; i++) fFlower(ctx, cx + [2, 0, 4, 2, 0, 4, 2][i], cy + [0, 2, 2, 4, 5, 5, 7][i], FEST_FLOWERS[(i + k) % 3 === 0 ? 0 : (i + k) % 6], "#FFF3A0");
      }
    } else if (d === "midautumn") {
      fSwag(ctx, x, x1, 4, 5, ["#6B4A33"], 1);
      for (let bx = x + 4, i = 0; bx < x1 - 5; bx += 12, i++) {          // đèn lồng tròn trên dây
        const by = fSwagY(bx + 2, x, x1, 4, 5) + 1;
        if (night) fGlow(ctx, bx - 2, by - 1, 9, 9, "#8A5A1E");
        fArt(ctx, bx, by, FA.roundLantern, { ...PAL.moon, o: ["#D62B2B", "#F08A2B", "#FFD84A"][(i + k) % 3] });
      }
      const sw = Math.round(Math.sin(t / 600 + k) * 2), by = fSwagY(mid, x, x1, 4, 5) + 1;
      px(ctx, mid, by, 1, 4, "#6B4A33");
      if (night) fGlow(ctx, mid - 6, by + 2, 13, 11, "#8A5A1E");
      if (k % 2) fArt(ctx, mid - 4 + sw, by + 4, FA.starLantern, { y: k % 4 === 1 ? "#FFD84A" : "#FF6B3D", r: "#D62B2B" });
      else fArt(ctx, mid - 5 + sw, by + 4, FA.carp, PAL.moon, sw > 0);
    } else if (d === "reunif" || d === "national") {
      fSwag(ctx, x, x1, 4, 5, ["#8A8FA0"], 1);
      for (let bx = x + 2, i = 0; bx < x1 - 6; bx += 8, i++) {           // dây cờ nhỏ xen cờ đuôi nheo vàng
        const by = fSwagY(bx + 3, x, x1, 4, 5) + 1;
        if (i % 2) fFlag(ctx, bx, by, 7, 5, f + i, false);
        else { px(ctx, bx + 1, by, 5, 2, "#FFD84A"); px(ctx, bx + 2, by + 2, 3, 2, "#FFD84A"); px(ctx, bx + 3, by + 4, 1, 1, "#FFD84A"); }
      }
    } else if (d === "sale") {
      fSwag(ctx, x, x1, 4, 4, ["#8A8FA0"], 1);
      for (let bx = x + 2, i = 0; bx < x1 - 4; bx += 6, i++) {
        const by = fSwagY(bx + 2, x, x1, 4, 4) + 1, c = i % 2 ? "#FFD84A" : "#D62B2B";
        px(ctx, bx, by, 5, 2, c); px(ctx, bx + 1, by + 2, 3, 2, c); px(ctx, bx + 2, by + 4, 1, 1, c);
      }
      if (k % 2) { const by = fSwagY(mid, x, x1, 4, 4) + 1; px(ctx, mid + 2, by, 1, 4, "#C9C4D4"); fArt(ctx, mid, by + 4 + (f + k) % 2, FA.tag, { y: "#FFD84A", r: "#D62B2B" }); }
    }
    // điểm neo: đèn lồng đỏ (Tết) / nơ (Noel) / bóng bay
    if (d === "tet") {
      const sw = Math.round(Math.sin(t / 650 + k) * 1.2);
      if (night) fGlow(ctx, x - 5, 5, 13, 14, "#8A3A1E");
      fArt(ctx, x - 3 + sw, 3 + (k % 2) * 2, FA.lantern, PAL.tet);
    } else if (d === "xmas") fArt(ctx, x - 2, 3, FA.bow, PAL.xmas);
  }
  // --- băng rôn giữa trần (ngày sale đã có băng rôn SALE riêng) ---
  if (F.banner && !saleOn) {
    const lines = F.banner(), msg = lines[Math.floor(t / 6000) % lines.length];
    const [bg, bd, fg, fg2] = F.bc, bw = Math.max(...lines.map((s) => s.length)) * 5 + 16, bx = ((W * 0.5) | 0) - (bw >> 1), by = 6;
    px(ctx, bx + 4, 3, 1, 3, "#8A8FA0"); px(ctx, bx + bw - 5, 3, 1, 3, "#8A8FA0");
    px(ctx, bx - 1, by - 1, bw + 2, 14, bd); px(ctx, bx, by, bw, 12, bg);
    px(ctx, bx, by + 1, bw, 1, bd); px(ctx, bx, by + 10, bw, 1, bd);
    for (let i = 0; i < bw; i += 4) px(ctx, bx + i + 1, by + 13, 2, 1, bd);    // mép răng cưa
    if (d === "xmas") for (let i = 0; i < bw; i += 5) px(ctx, bx + i, by - 2, 4, 2, "#FFFFFF");   // tuyết đọng
    ctx.fillStyle = Math.floor(t / 500) % 4 === 0 ? fg2 : fg; ctx.font = "bold 8px monospace"; ctx.textAlign = "center";
    ctx.fillText(msg, W * 0.5, by + 9); ctx.textAlign = "left";
    const deco = (cx) => {                                             // hoa văn 2 đầu băng rôn
      if (d === "tet" || d === "midautumn") fFlower(ctx, cx - 1, by + 4, "#FFD23E", "#E8892B");
      else if (d === "xmas") fStar(ctx, cx - 2, by + 3, "#FFD84A");
      else if (d === "halloween") fArt(ctx, cx - 3, by + 3, FA.pumpkin, PAL.halloween);
      else if (d === "reunif" || d === "national") fStar(ctx, cx - 2, by + 3, "#FFD84A");
      else spHeart(ctx, cx - 2, by + 4, "#FFFFFF");
    };
    deco(bx + 6); deco(bx + bw - 6);
  }
  // --- đồ trên từng bàn: trên nóc màn hình (x+6…x+26, đỉnh fy-43) + góc phải mặt bàn (x+27…x+30) ---
  desks.forEach((dx, i) => {
    const top = fy - 43, desk = fy - 26;
    if (d === "tet") {
      px(ctx, dx + 24, top, 1, 3, "#F2C14E"); fArt(ctx, dx + 22, top + 3, ["..g..", ".rrr.", "rhrrr", "rrrrr", ".rrr.", "..g.."], PAL.tet);
      fArt(ctx, dx + 27, desk - 6, FA.lixi, PAL.tet);
    } else if (d === "xmas") {
      fArt(ctx, dx + 5, top - 6, FA.hat, PAL.xmas);
      fArt(ctx, dx + 26, desk - 6, i % 2 ? FA.gift : FA.gift, i % 2 ? { r: "#FFD84A", g: "#D62B2B" } : { r: "#D62B2B", g: "#2C8A55" });
    } else if (d === "halloween") {
      fArt(ctx, dx + 13, top - 6, FA.pumpkin, PAL.halloween);
      px(ctx, dx + 28, desk - 4, 2, 4, "#F2EFE8"); px(ctx, dx + 28, desk - 6, 2, 2, Math.floor(t / 200) % 3 ? "#FFD84A" : "#FF8A1F");   // nến
    } else if (d === "valentine") {
      spHeart(ctx, dx + 20, top - 4, "#E0588A");
      fArt(ctx, dx + 26, desk - 4, [".hh.hh", "hhhhhh", ".hhhh.", "..hh.."], { h: "#8C2A24" });   // hộp sô-cô-la
    } else if (d === "women83" || d === "women2010" || d === "teacher") {
      px(ctx, dx + 28, desk - 5, 2, 5, "#BFE3F0"); px(ctx, dx + 29, desk - 10, 1, 5, "#3E7A4E");     // lọ thuỷ tinh + cành
      fFlower(ctx, dx + 28, desk - 12, d === "teacher" ? "#FFD84A" : i % 2 ? "#FF7AB0" : "#E0303A", "#FFF3A0");
    } else if (d === "midautumn") {
      const sw = Math.round(Math.sin(t / 600 + i) * 1);
      px(ctx, dx + 24, top, 1, 2, "#6B4A33"); fArt(ctx, dx + 22 + sw, top + 2, FA.roundLantern, { ...PAL.moon, o: i % 2 ? "#F08A2B" : "#D62B2B" });
      px(ctx, dx + 26, desk - 4, 5, 4, "#C8202A"); px(ctx, dx + 26, desk - 4, 5, 1, "#F2C14E"); px(ctx, dx + 28, desk - 3, 1, 2, "#F2C14E");
    } else if (d === "reunif" || d === "national") {
      px(ctx, dx + 28, desk - 9, 1, 9, "#C9C4D4"); fFlag(ctx, dx + 29, desk - 9, 6, 4, f + i, false);
    } else if (d === "sale") {
      px(ctx, dx + 26, desk - 5, 5, 5, "#C98B52"); px(ctx, dx + 28, desk - 5, 1, 5, "#8C5A30");
    }
  });
}
function firecracker(ctx, x, y, n, f) {            // dây pháo đỏ treo dọc
  px(ctx, x + 1, y, 1, 2, "#F2C14E");
  for (let i = 0; i < n; i++) {
    const ox = i % 2 ? 2 : -1, yy = y + 2 + i * 2;
    px(ctx, x + ox, yy, 3, 2, i % 3 === 2 ? "#B31E22" : "#D62B2B"); px(ctx, x + ox, yy, 3, 1, "#FF6B5E");
    px(ctx, x + ox + (i % 2 ? 2 : 0), yy + 1, 1, 1, "#F2C14E");
  }
  px(ctx, x, y + 2 + n * 2, 3, 2, "#F2C14E"); px(ctx, x + 1, y + 4 + n * 2, 1, 2 + (f % 2), "#D62B2B");
}

/* ================= MÓN LỚN DƯỚI SÀN (thay đồ trong officeDecor) ================= */
// size "big" ≤ 36 rộng (thay bảng trắng sau bàn mình), "small" ≤ 21 (thay cây cảnh cạnh cửa). Cao ≤ 47.
const FEST_FLOOR_W = { big: 36, small: 21 };
function festFloor(ctx, d, size, x, fy, f, t, night) {
  const big = size === "big";
  if (d === "tet") big ? maiTree(ctx, x, fy, f, night) : kumquat(ctx, x, fy, f);
  else if (d === "xmas") big ? xmasTree(ctx, x, fy, f, t, night) : snowman(ctx, x + 3, fy, f);
  else if (d === "halloween") big ? pumpkinPile(ctx, x, fy, f, t, night) : cauldron(ctx, x + 1, fy, f, t);
  else if (d === "valentine") big ? teddy(ctx, x + 5, fy, f, t) : roseBucket(ctx, x + 3, fy, ["#E0303A", "#FF7AB0", "#C8322B"]);
  else if (d === "women83" || d === "women2010" || d === "teacher") big ? flowerStand(ctx, x + 4, fy, f, d) : roseBucket(ctx, x + 3, fy, d === "teacher" ? ["#FFD84A", "#FFFFFF", "#5AB8FF"] : FEST_FLOWERS);
  else if (d === "midautumn") big ? lionHead(ctx, x + 2, fy, f, t) : lanternRack(ctx, x, fy, f, t, night);
  else if (d === "reunif" || d === "national") big ? flagPole(ctx, x + 4, fy, f) : roseBucket(ctx, x + 3, fy, ["#E0303A", "#FFD84A", "#FFD84A"]);
  else if (d === "sale") big ? saleStack(ctx, x + 3, fy, f) : saleStack(ctx, x, fy, f, true);
}
function pot(ctx, x, y, w, h, a, b) { px(ctx, x, y, w, h, a); px(ctx, x - 1, y, w + 2, 2, b); px(ctx, x + 1, y + h - 1, w - 2, 1, b); }
function maiTree(ctx, x, fy, f, night) {            // chậu mai vàng lớn: tán hoa dày + lì xì treo cành
  if (night) fGlow(ctx, x - 1, fy - 48, 38, 34, "#8A6A1E");                  // quầng sáng SAU tán (vẽ trước)
  pot(ctx, x + 11, fy - 10, 14, 10, "#2E5AA8", "#E8EDF2");
  px(ctx, x + 14, fy - 7, 8, 1, "#E8EDF2"); px(ctx, x + 13, fy - 5, 10, 1, "#7FA6E0"); px(ctx, x + 17, fy - 8, 2, 4, "#E8EDF2");
  const K = "#4A2E1E", K2 = "#6B4A33";
  px(ctx, x + 16, fy - 24, 3, 14, K); px(ctx, x + 17, fy - 24, 1, 14, K2);   // thân
  const branch = (sx, sy, ex, ey) => {                               // cành cong nhẹ
    const n = Math.max(Math.abs(ex - sx), Math.abs(ey - sy));
    for (let i = 0; i <= n; i++) px(ctx, x + Math.round(sx + (ex - sx) * i / n), fy + Math.round(sy + (ey - sy) * i / n + Math.sin(i / 2) * 0.6), i < n / 2 ? 2 : 1, 1, K);
  };
  branch(17, -24, 2, -32); branch(17, -24, 33, -31); branch(17, -26, 9, -42); branch(18, -26, 26, -43); branch(17, -22, 0, -20); branch(18, -21, 35, -19); branch(17, -26, 17, -46);
  let h = 7;
  for (let i = 0; i < 120; i++) {                                    // 120 bông rải trong tán bầu dục (băm cố định)
    h = (h * 1103515245 + 12345) & 0x7fffffff;
    const a = (h % 628) / 100, r = Math.sqrt(((h >> 10) % 100) / 100);
    const bx = x + 18 + Math.cos(a) * 17 * r, by = fy - 32 + Math.sin(a) * 14 * r;
    const c = (i + (f >> 2)) % 9 === 0 ? "#FFF3B0" : i % 3 ? "#FFD23E" : "#F7B92A";
    if (i % 4 === 0) fFlower(ctx, bx | 0, by | 0, c, "#C25A12");
    else px(ctx, bx | 0, by | 0, 2, 2, c);
  }
  [[4, -27], [29, -29], [12, -38], [23, -40], [33, -22]].forEach(([dx, dy]) => { px(ctx, x + dx + 1, fy + dy, 1, 2, "#F2C14E"); fArt(ctx, x + dx, fy + dy + 2, FA.lixi, PAL.tet); });
}
function kumquat(ctx, x, fy, f) {                   // cây quất tròn trái cam
  pot(ctx, x + 5, fy - 8, 11, 8, "#B5561A", "#E07A1F");
  px(ctx, x + 10, fy - 14, 1, 6, "#5A3A26");
  for (let j = 0; j < 18; j++) {
    const hw = Math.round(Math.sqrt(81 - (j - 9) * (j - 9)));
    px(ctx, x + 10 - hw, fy - 32 + j, hw * 2 + 1, 1, j % 3 ? "#2C7A3E" : "#3E9A4E");
  }
  [[4, -29], [9, -30], [14, -27], [3, -23], [8, -24], [13, -22], [16, -19], [5, -18], [10, -17]].forEach(([dx, dy], i) => px(ctx, x + dx, fy + dy, 2, 2, i % 3 ? "#FF9A1F" : "#FFB84A"));
  fArt(ctx, x + 1, fy - 25, FA.lixi, PAL.tet); fArt(ctx, x + 15, fy - 30, FA.lixi, PAL.tet);
}
function xmasTree(ctx, x, fy, f, t, night) {        // thông 4 tầng + kim tuyến + đèn nháy + quà
  px(ctx, x + 16, fy - 9, 4, 6, "#6B4A33");
  const tiers = [[fy - 14, 34, 9], [fy - 22, 28, 9], [fy - 30, 22, 9], [fy - 38, 14, 9]];
  tiers.forEach(([ty, w, h], k) => {
    for (let j = 0; j < h; j++) {
      const ww = Math.round(w * (0.35 + 0.65 * j / (h - 1)));
      px(ctx, x + 18 - (ww >> 1), ty + j, ww, 1, j % 3 === 2 ? "#1F6B45" : k % 2 ? "#2C8A55" : "#257A4C");
    }
  });
  for (let i = 0; i < 26; i++) px(ctx, x + 6 + i, fy - 13 - Math.round(i * 0.7), 1, 1, "#FFD84A");   // kim tuyến chéo
  for (let i = 0; i < 18; i++) px(ctx, x + 10 + i, fy - 30 + Math.round(i * 0.5), 1, 1, "#E8EDF2");
  [[9, -16], [26, -17], [14, -24], [22, -25], [18, -33], [12, -31], [24, -32], [17, -40], [5, -12], [30, -11], [20, -19], [15, -15]].forEach(([dx, dy], i) => {
    const on = (i + Math.floor(t / 300)) % 4 !== 0;
    px(ctx, x + dx, fy + dy, 2, 2, on ? ["#FF4A3D", "#FFD84A", "#5AB8FF", "#FFFFFF", "#FF7AB0"][i % 5] : "#164E33");
  });
  const st = Math.floor(t / 400) % 2;
  fStar(ctx, x + 16, fy - 45, st ? "#FFD84A" : "#FFF3B0");
  if (night) fGlow(ctx, x + 13, fy - 47, 11, 8, "#8A7A3E");
  fArt(ctx, x + 1, fy - 6, FA.gift, { r: "#FFD84A", g: "#D62B2B" });
  fArt(ctx, x + 22, fy - 6, FA.gift, { r: "#D62B2B", g: "#5AB8FF" });
  fArt(ctx, x + 28, fy - 6, FA.gift, { r: "#FFFFFF", g: "#2C8A55" });
}
function snowman(ctx, x, fy, f) {
  fArt(ctx, x, fy - 27, [
    "...kkkk....", "...kkkk....", "..kkkkkk...", "...wwww....", "..wwkwkw...", "..wwwwoo...", "..rrrrrr...", "...wwwwr...",
    "..wwwwww...", ".wwwkwwww..", ".wwwwwwww..", ".wwwkwwww..", "..wwwwww...", ".wwwwwwww..", "wwwwwwwwww.", "wwwwwwwwww.",
    "wwwwwwwwww.", "wwwwwwwwww.", ".wwwwwwww..", "..wwwwww..."], { k: "#1E1826", w: "#F4F8FF", o: "#FF8A1F", r: "#D62B2B" });
  px(ctx, x - 3, fy - 18 + (f % 2), 4, 1, "#6B4A33"); px(ctx, x + 9, fy - 19, 4, 1, "#6B4A33");
}
function pumpkinPile(ctx, x, fy, f, t, night) {     // bia mộ "RIP" + tháp bí ngô phát sáng + mèo đen + nến
  fArt(ctx, x + 22, fy - 26, ["...ssss...", ".ssssssss.", "ssssssssss", "ssssSSssss", "ssSSSSSSss", "ssssSSssss", "ssssSSssss", "ssssssssss",
    "sSSsSSsSss", "sSsssSsSss", "sSSssSsSSs", "sSssSSsSss", "ssssssssss", "ssssssssss", "ssssssssss", "ssssssssss", "ssssssssss",
    "ssssssssss", "ssssssssss", "ssssssssss"], { s: "#9AA0B0", S: "#5A5F70" });
  px(ctx, x + 20, fy - 6, 14, 6, "#3A5A2E"); dither(ctx, x + 20, fy - 7, 14, 2, "#5A8A3E", 2);
  const glow = Math.floor(t / 300) % 3 ? "#FFD84A" : "#FFB020", P2 = { ...PAL.halloween, y: glow };
  if (night) fGlow(ctx, x - 1, fy - 24, 24, 24, "#6A3A12");
  fArt(ctx, x + 0, fy - 11, FA.bigPumpkin, P2);
  fArt(ctx, x + 10, fy - 11, FA.bigPumpkin, P2);
  fArt(ctx, x + 5, fy - 21, FA.bigPumpkin, P2);
  fArt(ctx, x + 9, fy - 27, ["k.....k", "kk...kk", "kkkkkkk", "kykkkyk", "kkkkkkk", ".kkkkk.", ".kkkkkk", "..kkkkkk"], { k: "#1E1826", y: "#8FE05A" });   // mèo đen trên đỉnh
  fArt(ctx, x + 27, fy - 6, FA.pumpkin, P2);
  [[24, -4], [34, -5]].forEach(([dx, dy]) => { px(ctx, x + dx, fy + dy, 2, -dy, "#F2EFE8"); px(ctx, x + dx, fy + dy - 2, 2, 2, (t / 150 | 0) % 2 ? "#FFD84A" : "#FF8A1F"); });
}
function cauldron(ctx, x, fy, f, t) {               // vạc phù thuỷ sủi bọt + chổi
  for (let i = 0; i < 22; i++) px(ctx, x + 14 + (i >> 2), fy - 1 - i, 1, 1, "#8C5A30");
  px(ctx, x + 17, fy - 4, 4, 4, "#C9972F");
  fArt(ctx, x, fy - 11, [".gggggggggg.", "kkkkkkkkkkkk", ".kkkkkkkkkk.", "kkkkkkkkkkkk", "kkkkkkkkkkkk", "kkkkkkkkkkkk", ".kkkkkkkkkk.", "..kkkkkkkk..",
    "..k......k..", ".kk......kk."], { g: "#6FE05A", k: "#2A2436" });
  for (let i = 0; i < 3; i++) {
    const r = (t / 120 + i * 7) % 14;
    px(ctx, x + 3 + i * 3 + (r > 7 ? 1 : 0), fy - 12 - r, r < 8 ? 2 : 1, r < 8 ? 2 : 1, "#8FE05A");
  }
}
function teddy(ctx, x, fy, f, t) {                  // gấu bông ôm tim + chùm bóng bay tim
  const hand = [x + 13, fy - 12];
  [[-2, -46, "#E0588A"], [6, -49, "#FF9DBA"], [14, -45, "#C8322B"], [2, -39, "#FF7AB0"], [11, -38, "#E0588A"]].forEach(([dx, dy, c], i) => {
    const sw = Math.round(Math.sin(t / 700 + i) * 1), bx = x + dx + sw + 3, by = fy + dy + 6;
    const n = hand[1] - by;
    for (let j = 0; j < n; j++) px(ctx, Math.round(bx + (hand[0] - bx) * j / n), by + j, 1, 1, "rgba(240,236,250,0.8)");
  });
  [[-2, -46, "#E0588A"], [6, -49, "#FF9DBA"], [14, -45, "#C8322B"], [2, -39, "#FF7AB0"], [11, -38, "#E0588A"]].forEach(([dx, dy, c], i) => {
    const sw = Math.round(Math.sin(t / 700 + i) * 1);
    fArt(ctx, x + dx + sw, fy + dy, FA.heart, { h: c, l: "#FFD0E0" });
  });
  fArt(ctx, x + 2, fy - 20, [
    ".bb......bb.", "bBBb....bBBb", "bbbbbbbbbbbb", ".bbbbbbbbbb.", ".bbkbbbbkbb.", ".bbbbllbbbb.", ".bbbblklbbb.", "..bbbbbbbb..",
    "..bbhhhhbb..", ".bbhhhhhhbb.", "bbbhhhhhhbbb", "bbbbhhhhbbbb", ".bbbbhhbbbb.", ".bbbbbbbbbb.", "bbllb..bllbb", "bbllb..bllbb",
    ".bbb....bbb."], { b: "#B07A4A", B: "#E8A0A0", k: "#1E1826", l: "#E8C8A0", h: "#E0303A" });
  px(ctx, x + 1, fy - 3, 14, 3, "#E0588A"); px(ctx, x + 1, fy - 3, 14, 1, "#FF9DBA");
}
function roseBucket(ctx, x, fy, cols) {             // xô hoa
  pot(ctx, x + 2, fy - 9, 11, 9, "#8A8FA0", "#B5BAC8");
  for (let i = 0; i < 9; i++) px(ctx, x + 3 + i, fy - 17 + (i % 3), 1, 8, "#3E7A4E");
  [[0, -20], [4, -22], [8, -21], [12, -19], [2, -16], [6, -18], [10, -16], [5, -25], [9, -24], [1, -23], [13, -23]].forEach(([dx, dy], i) => fFlower(ctx, x + dx, fy + dy, cols[i % cols.length], "#FFF3A0"));
}
function flowerStand(ctx, x, fy, f, d) {            // kệ hoa chúc mừng (vòng hoa trên 3 chân + dải băng)
  px(ctx, x + 6, fy - 22, 1, 22, "#6B4A33"); px(ctx, x + 21, fy - 22, 1, 22, "#6B4A33"); px(ctx, x + 13, fy - 20, 2, 20, "#5A3A26");
  const cx = x + 14, cy = fy - 32;
  for (let a = 0; a < 26; a++) {
    const ang = (a / 26) * Math.PI * 2;
    fFlower(ctx, cx - 1 + Math.round(Math.cos(ang) * 11), cy - 1 + Math.round(Math.sin(ang) * 11), FEST_FLOWERS[a % 6], "#FFF3A0");
  }
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    fFlower(ctx, cx - 1 + Math.round(Math.cos(ang) * 6), cy - 1 + Math.round(Math.sin(ang) * 6), a % 2 ? "#FFFFFF" : FEST_FLOWERS[(a + 2) % 6], "#FFD84A");
  }
  fFlower(ctx, cx - 1, cy - 1, "#E0303A", "#FFD84A");
  const rib = d === "teacher" ? "#2E5AA8" : "#E0303A";
  px(ctx, cx - 3, cy + 8, 7, 3, rib); px(ctx, cx - 4, cy + 11, 2, 9, rib); px(ctx, cx + 3, cy + 11, 2, 9, rib);
  px(ctx, cx - 4, cy + 13, 2, 4, "#FFD84A"); px(ctx, cx + 3, cy + 13, 2, 4, "#FFD84A");
}
function lionHead(ctx, x, fy, f, t) {               // đầu lân trên giá + trống
  px(ctx, x + 6, fy - 16, 2, 16, "#6B4A33"); px(ctx, x + 22, fy - 16, 2, 16, "#6B4A33"); px(ctx, x + 4, fy - 2, 22, 2, "#6B4A33");
  const blink = Math.floor(t / 2500) % 5 === 0;
  fArt(ctx, x + 2, fy - 38 + (f % 2), [
    "...gg..........gg...", "..gyyg........gyyg..", "..rrrrrrrrrrrrrrrr..", ".rryyyyyyyyyyyyyyrr.", "rryyrrrryyyyrrrryyrr", "rryywwww.yy.wwwwyyrr",
    "rryyw" + (blink ? "rrr" : "wkk") + ".yy.w" + (blink ? "rrr" : "kkw") + "yyrr", "rryywwww.yy.wwwwyyrr", "wrryyyyyyyyyyyyyyrrw", "wwrrryyyrrrryyyrrrww",
    "wwwrrrrrrrrrrrrrrwww", ".wwyyyyyyyyyyyyyyww.", ".wwyrrrrrrrrrrrryww.", "..wwyyyyyyyyyyyyww..", "...wwwwwwwwwwwwww...", ".....w.w.w.w.w.w...."], { g: "#3EA866", y: "#FFD84A", r: "#D62B2B", w: "#FFFFFF", k: "#1E1826" });
  fArt(ctx, x + 26, fy - 9, [".rrrrrr.", "yyyyyyyy", "rrrrrrrr", "rrrrrrrr", "rrrrrrrr", "yyyyyyyy", ".k....k.", "k......k", "k......k"], { r: "#C8202A", y: "#F2C14E", k: "#6B4A33" });
}
function lanternRack(ctx, x, fy, f, t, night) {     // giá treo đèn: ông sao · lồng tròn · cá chép
  if (night) fGlow(ctx, x, fy - 32, 21, 18, "#8A5A1E");
  px(ctx, x + 2, fy - 34, 1, 34, "#6B4A33"); px(ctx, x + 18, fy - 34, 1, 34, "#6B4A33"); px(ctx, x + 1, fy - 35, 19, 2, "#8C5A30");
  const sw = Math.round(Math.sin(t / 600) * 1);
  px(ctx, x + 6, fy - 33, 1, 3, "#6B4A33"); fArt(ctx, x + 2 + sw, fy - 30, FA.starLantern, { y: "#FFD84A", r: "#D62B2B" });
  px(ctx, x + 15, fy - 33, 1, 5, "#6B4A33"); fArt(ctx, x + 13 - sw, fy - 28, FA.roundLantern, { ...PAL.moon, o: "#D62B2B" });
  px(ctx, x + 10, fy - 33, 1, 12, "#6B4A33"); fArt(ctx, x + 5 + sw, fy - 21, FA.carp, PAL.moon);
}
function flagPole(ctx, x, fy, f) {                  // cột cờ + chậu hoa đỏ vàng
  px(ctx, x + 3, fy - 46, 1, 40, "#C9C4D4"); px(ctx, x + 2, fy - 47, 3, 2, "#FFD84A");
  fFlag(ctx, x + 4, fy - 45, 20, 13, f);
  pot(ctx, x + 10, fy - 8, 16, 8, "#8C2A24", "#C8322B");
  [[9, -12], [13, -14], [17, -15], [21, -13], [25, -11], [11, -10], [15, -11], [19, -11], [23, -10]].forEach(([dx, dy], i) => fFlower(ctx, x + dx, fy + dy, i % 2 ? "#FFD84A" : "#E0303A", "#FFF3A0"));
  px(ctx, x, fy - 6, 7, 6, "#8A8FA0");
}
function saleStack(ctx, x, fy, f, small) {          // chồng hộp hàng + biển SALE
  const boxes = small ? [[0, -8], [9, -8], [4, -15]] : [[0, -8], [10, -8], [20, -8], [5, -16], [15, -16], [10, -24]];
  boxes.forEach(([dx, dy], i) => { px(ctx, x + dx, fy + dy, 10, 8, i % 2 ? "#C98B52" : "#B5793F"); px(ctx, x + dx + 4, fy + dy, 2, 8, "#E8D5A8"); });
  if (!small) { px(ctx, x + 22, fy - 30, 10, 22, "#8A8FA0"); px(ctx, x + 20, fy - 32, 14, 9, f % 2 ? "#D62B2B" : "#FF4A3D"); px(ctx, x + 22, fy - 29, 10, 2, "#FFD84A"); }
}
