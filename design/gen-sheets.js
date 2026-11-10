// ===== GENERATOR SPRITE SHEET v5 — chạy: node design/gen-sheets.js [thư-mục-preview] =====
// Khung 32×48. Body NAM/NỮ riêng (nữ nhỏ hơn: vai hẹp, có ngực, eo thắt, hông nở).
// 10 tư thế, 6 trang phục (×2 giới tính), 20 KIỂU TÓC, 8 khuôn mặt, 20 PHỤ KIỆN.
// Màu cờ 3 tông: da #FF00FF/#CC00CC/#FF66FF — áo #00FF00/#00CC00/#66FF66 — tóc #00FFFF/#00CCCC/#66FFFF
// (acc-sheet CŨNG được nhuộm cờ tóc: râu/ria dùng đúng màu tóc người chơi)

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

/* ---------- PNG encoder ---------- */
function crc32(buf) {
  if (!crc32.t) {
    crc32.t = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      crc32.t[n] = c >>> 0;
    }
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) crc = crc32.t[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function pngEncode(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    rgba.copy(raw, y * (1 + w * 4) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* ---------- Bảng màu ký tự ---------- */
const COLORS = {
  s: "#FF00FF", d: "#CC00CC", l: "#FF66FF",   // da
  t: "#00FF00", u: "#00CC00", v: "#66FF66",   // áo
  h: "#00FFFF", g: "#00CCCC", i: "#66FFFF",   // tóc
  K: "#1E1826",
  W: "#FFFFFF", w: "#C9C4D4",
  P: "#3A4466", p: "#2A324E",
  B: "#241F1C", c: "#3E3850",
  R: "#B5382F", r: "#8C2A24",
  M: "#3A4152", m: "#2A3040",
  Y: "#E0A23C", y: "#B87E24",
  T: "#3E8E7E", q: "#2C6A5E",                 // teal (khăn len)
  D: "#2A2435",                               // kính râm
  "9": "#9ED4E8",
  C: [227, 99, 124, 85],                      // má hồng
  "1": [0, 0, 0, 34],                         // bóng mũi
  e: [70, 50, 96, 80],                        // quầng mắt
  f: [150, 96, 56, 135],                      // tàn nhang
  o: [140, 70, 60, 220],                      // miệng mảnh (kiểu tham chiếu)
};
function hexRgb(hx) { return [parseInt(hx.slice(1, 3), 16), parseInt(hx.slice(3, 5), 16), parseInt(hx.slice(5, 7), 16)]; }
function colRgba(v) { return Array.isArray(v) ? v : [...hexRgb(v), 255]; }

/* ---------- Khung 32×48 ---------- */
const FW = 32, FH = 48;
function frame() { return Array.from({ length: FH }, () => Array(FW).fill(".")); }
function P_(g, r, c, str) {
  for (let i = 0; i < str.length; i++) {
    if (str[i] === ".") continue;
    if (r < 0 || r >= FH || c + i < 0 || c + i >= FW) throw new Error(`out of frame r=${r} c=${c + i}`);
    g[r][c + i] = str[i];
  }
}
function fill(g, r, c0, c1, ch) { for (let c = c0; c <= c1; c++) g[r][c] = ch; }
function vln(g, c, r0, r1, ch) { for (let r = r0; r <= r1; r++) g[r][c] = ch; }
function put(g, r, c, ch) { g[r][c] = ch; }

/* ================================================================
   ĐẦU — khối bo góc, da cột 6-25, hàng 3-19. CỐ ĐỊNH mọi tư thế.
   Mắt hàng 10-13 (trái cột 10-12, phải 19-21) · miệng 16-17 · cằm 19-20.
   ================================================================ */
function head(g) {
  fill(g, 2, 8, 23, "K");
  P_(g, 3, 6, "KK"); fill(g, 3, 8, 23, "s"); P_(g, 3, 24, "KK");
  for (let r = 4; r <= 18; r++) { put(g, r, 5, "K"); fill(g, r, 6, 25, "s"); put(g, r, 26, "K"); }
  put(g, 19, 6, "K"); fill(g, 19, 7, 24, "d"); put(g, 19, 25, "K");
  fill(g, 20, 8, 23, "K");
  fill(g, 3, 8, 13, "l"); fill(g, 4, 6, 11, "l"); fill(g, 5, 6, 8, "l");  // sáng trán trái
  for (let r = 4; r <= 18; r++) { put(g, r, 24, "d"); put(g, r, 25, "d"); }
  fill(g, 18, 6, 25, "s"); fill(g, 18, 20, 25, "d");                       // bo hàm
}

/* ================================================================
   THÂN — nam vạm, nữ nhỏ (vai hẹp, NGỰC hàng 24-27, EO 28-30, HÔNG 31-34)
   Tay = cột 6-7 & 24-25 (ngoài vùng outfit 8-23). Hàng 35 = viền đáy thân.
   ================================================================ */
function torsoM(g) {
  fill(g, 21, 8, 23, "K");
  P_(g, 22, 6, "KK"); fill(g, 22, 8, 23, "t"); P_(g, 22, 24, "KK");
  for (let r = 23; r <= 34; r++) { put(g, r, 5, "K"); fill(g, r, 6, 25, "t"); put(g, r, 26, "K"); }
  fill(g, 23, 8, 12, "v"); fill(g, 24, 8, 10, "v");
  for (let r = 24; r <= 34; r++) { put(g, r, 22, "u"); put(g, r, 23, "u"); }
  fill(g, 34, 6, 25, "u");
  fill(g, 35, 7, 24, "K");
}
function torsoF(g) {
  fill(g, 21, 10, 21, "K");
  P_(g, 22, 8, "KK"); fill(g, 22, 10, 21, "t"); P_(g, 22, 22, "KK");
  put(g, 23, 7, "K"); fill(g, 23, 8, 23, "t"); put(g, 23, 24, "K");
  // NGỰC: nhô 1px hai bên + bóng chân ngực
  for (let r = 24; r <= 26; r++) { put(g, r, 6, "K"); fill(g, r, 7, 24, "t"); put(g, r, 25, "K"); }
  fill(g, 24, 9, 11, "v"); fill(g, 24, 18, 20, "v");
  fill(g, 27, 9, 13, "u"); fill(g, 27, 18, 22, "u");
  put(g, 27, 7, "K"); fill(g, 27, 8, 23, "t"); put(g, 27, 24, "K");
  // EO thắt
  for (let r = 28; r <= 30; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "t"); put(g, r, 23, "K"); }
  // HÔNG nở
  put(g, 31, 7, "K"); fill(g, 31, 8, 23, "t"); put(g, 31, 24, "K");
  for (let r = 32; r <= 34; r++) { put(g, r, 6, "K"); fill(g, r, 7, 24, "t"); put(g, r, 25, "K"); }
  for (let r = 25; r <= 34; r++) { put(g, r, 21, "u"); put(g, r, 22, g[r][22] === "t" ? "u" : g[r][22]); }
  fill(g, 34, 7, 24, "u");
  fill(g, 35, 8, 23, "K");
}
function torso(g, fe) { (fe ? torsoF : torsoM)(g); }

function handsDown(g, fe) {
  const cl = fe ? 7 : 6, cr = fe ? 24 : 25;
  put(g, 31, cl, "W"); put(g, 31, cr, "W");   // cổ tay áo trắng (như ảnh tham chiếu)
  put(g, 32, cl, "s"); put(g, 33, cl, "s"); put(g, 34, cl, "d");
  put(g, 32, cr, "s"); put(g, 33, cr, "s"); put(g, 34, cr, "d");
}
function armsPhone(g) {
  fill(g, 27, 13, 18, "s");
  fill(g, 28, 12, 19, "s");
  fill(g, 29, 12, 19, "d");
}
function armCoffeeR(g, fe) {
  P_(g, 18, 25, "KK");
  fill(g, 19, 25, 26, "s"); fill(g, 20, 25, 26, "s"); put(g, 21, 25, "W");
  put(g, 22, 24, "t"); put(g, 22, 25, "t"); put(g, 23, 24, "t");
  put(g, 31, fe ? 7 : 6, "W");
  put(g, 32, fe ? 7 : 6, "s"); put(g, 33, fe ? 7 : 6, "s");
}
function armsDance(g) {
  fill(g, 16, 1, 3, "s"); fill(g, 17, 1, 3, "s");
  fill(g, 16, 28, 30, "s"); fill(g, 17, 28, 30, "s");
  put(g, 18, 3, "t"); put(g, 18, 4, "t"); put(g, 19, 4, "t"); put(g, 19, 5, "t"); put(g, 20, 5, "t"); put(g, 20, 6, "t");
  put(g, 18, 27, "t"); put(g, 18, 28, "t"); put(g, 19, 26, "t"); put(g, 19, 27, "t"); put(g, 20, 25, "t"); put(g, 20, 26, "t");
}
function armTypeR(g, fe, low, both) {
  const r0 = low ? 31 : 29;
  if (both) {                       // NGỒI nghiêng: cả hai tay đưa về bàn phím
    fill(g, r0, 26, 30, "s");
    fill(g, r0 + 1, 26, 29, "s");
    put(g, r0 - 1, 25, "t"); put(g, r0, 25, "W"); put(g, r0 - 1, 24, "t");
    return;
  }
  fill(g, r0, 26, 29, "s");
  fill(g, r0 + 1, 26, 28, "s");
  put(g, r0 - 1, 25, "t"); put(g, r0, 25, "W"); put(g, r0 - 1, 24, "t");
  put(g, 31, fe ? 7 : 6, "W");
  put(g, 32, fe ? 7 : 6, "s"); put(g, 33, fe ? 7 : 6, "s");
}
// Mũi nhô bên phải — chỉ dùng cho dáng ngồi nghiêng
function noseSide(g) {
  put(g, 11, 26, "K");
  put(g, 12, 26, "s"); put(g, 12, 27, "K");
  put(g, 13, 26, "s"); put(g, 13, 27, "K");
  put(g, 14, 26, "K");
}

/* ================================================================
   CHÂN — hàng 36-47. Nữ mảnh hơn, giày có gót.
   ================================================================ */
// Váy chữ A mặc định của model NỮ (outfit có váy riêng sẽ đè lên)
function femSkirt(g) {
  fill(g, 35, 8, 23, "P");
  put(g, 36, 7, "K"); fill(g, 36, 8, 23, "P"); put(g, 36, 24, "K");
  put(g, 37, 6, "K"); fill(g, 37, 7, 23, "P"); put(g, 37, 24, "p"); put(g, 37, 25, "K");
  put(g, 38, 6, "K"); fill(g, 38, 7, 24, "p"); put(g, 38, 25, "K");
  fill(g, 39, 7, 24, "K");
}
// Giày cao gót tại cặp cột (xl, xr) — mỗi giày 2px + gót nhọn
function femHeels(g, xl, xr) {
  P_(g, 44, xl - 1, "KBBK"); P_(g, 44, xr - 1, "KBBK");
  put(g, 44, xl, "c"); put(g, 44, xr, "c");
  P_(g, 45, xl - 1, "KBBK"); P_(g, 45, xr - 1, "KBBK");
  put(g, 46, xl, "B"); put(g, 46, xr, "B");                  // gót nhọn
}
function legsStand(g, fe) {
  if (fe) {
    femSkirt(g);
    for (let r = 40; r <= 43; r++) {                         // chân trần
      put(g, r, 9, "K"); put(g, r, 10, "s"); put(g, r, 11, "d"); put(g, r, 12, "K");
      put(g, r, 19, "K"); put(g, r, 20, "s"); put(g, r, 21, "d"); put(g, r, 22, "K");
    }
    femHeels(g, 10, 20);
    return;
  }
  put(g, 36, 8, "K"); fill(g, 36, 9, 22, "P"); put(g, 36, 23, "K");
  for (let r = 37; r <= 43; r++) { P_(g, r, 8, "KPPpK"); P_(g, r, 19, "KpPPK"); }
  P_(g, 44, 7, "KBBBBK"); P_(g, 44, 19, "KBBBBK");
  put(g, 44, 8, "c"); put(g, 44, 20, "c");
  P_(g, 45, 7, "KBBBBK"); P_(g, 45, 19, "KBBBBK");
  P_(g, 46, 7, "KBBBBK"); P_(g, 46, 19, "KBBBBK");
  fill(g, 47, 7, 12, "K"); fill(g, 47, 19, 24, "K");
}
function legsWalk1(g, fe) {
  if (fe) {                                                  // sải chân trần + gót
    femSkirt(g);
    for (let r = 40; r <= 43; r++) {
      const sh = r - 40;                                     // chân choãi dần
      put(g, r, 8 - sh, "K"); put(g, r, 9 - sh, "s"); put(g, r, 10 - sh, "d"); put(g, r, 11 - sh, "K");
      put(g, r, 20 + sh, "K"); put(g, r, 21 + sh, "s"); put(g, r, 22 + sh, "d"); put(g, r, 23 + sh, "K");
    }
    femHeels(g, 6, 24);
    return;
  }
  put(g, 36, 8, "K"); fill(g, 36, 9, 22, "P"); put(g, 36, 23, "K");
  P_(g, 37, 7, "KPPPK"); P_(g, 37, 20, "KPPPK");
  P_(g, 38, 6, "KPPPK"); P_(g, 38, 21, "KPPPK");
  P_(g, 39, 5, "KPPPK"); P_(g, 39, 22, "KPPPK");
  P_(g, 40, 4, "KPPPK"); P_(g, 40, 23, "KPPPK");
  P_(g, 41, 4, "KPpPK"); P_(g, 41, 23, "KPpPK");
  P_(g, 42, 4, "KPpPK"); P_(g, 42, 23, "KPpPK");
  P_(g, 43, 4, "KPpPK"); P_(g, 43, 23, "KPpPK");
  P_(g, 44, 3, "KBBBBK"); P_(g, 44, 22, "KBBBBK");
  put(g, 44, 4, "c"); put(g, 44, 23, "c");
  P_(g, 45, 3, "KBBBBK"); P_(g, 45, 22, "KBBBBK");
  fill(g, 46, 3, 8, "K"); fill(g, 46, 22, 27, "K");
}
function legsWalk2(g, fe) {
  if (fe) { legsStand(g, true); return; }                    // nhịp khép chân
  put(g, 36, 8, "K"); fill(g, 36, 9, 22, "P"); put(g, 36, 23, "K");
  P_(g, 37, 8, "KPPPK"); P_(g, 37, 19, "KPPPK");
  for (let r = 38; r <= 43; r++) { P_(g, r, 7, "KPPpK"); P_(g, r, 20, "KpPPK"); }
  P_(g, 44, 6, "KBBBBK"); P_(g, 44, 20, "KBBBBK");
  put(g, 44, 7, "c"); put(g, 44, 21, "c");
  P_(g, 45, 6, "KBBBBK"); P_(g, 45, 20, "KBBBBK");
  fill(g, 46, 6, 11, "K"); fill(g, 46, 20, 25, "K");
}
function legsSit(g, fe) {         // NGỒI NGHIÊNG PHẢI: đùi ngang, ống chân thả ở gối
  put(g, 36, 7, "K"); fill(g, 36, 8, 24, "P"); put(g, 36, 25, "K");
  put(g, 37, 7, "K"); fill(g, 37, 8, 23, "P"); put(g, 37, 24, "p"); put(g, 37, 25, "K");
  put(g, 38, 7, "K"); put(g, 38, 8, "p"); fill(g, 38, 9, 23, "P"); put(g, 38, 24, "K");
  put(g, 39, 8, "K"); fill(g, 39, 9, 23, "p"); put(g, 39, 24, "K");
  if (fe) {                                                  // ống chân trần + gót
    for (let r = 40; r <= 42; r++) { put(g, r, 20, "K"); put(g, r, 21, "s"); put(g, r, 22, "d"); put(g, r, 23, "K"); }
    P_(g, 43, 20, "KBBK"); put(g, 43, 21, "c");
    P_(g, 44, 20, "KBBK");
    put(g, 45, 21, "B");                                     // gót nhọn
    return;
  }
  P_(g, 40, 20, "KPpK");
  P_(g, 41, 20, "KPpK");
  P_(g, 42, 20, "KPpK");
  P_(g, 43, 19, "KBBBBK");
  put(g, 43, 20, "c");
  P_(g, 44, 19, "KBBBBK");
  fill(g, 45, 19, 24, "K");
}

/* ================================================================
   10 TƯ THẾ × 2 GIỚI TÍNH
   ================================================================ */
function makeBody(fe) {
  const mk = (arms, legs) => { const g = frame(); head(g); torso(g, fe); arms(g); legs(g); return g; };
  return [
    mk((g) => handsDown(g, fe), (g) => legsStand(g, fe)),
    mk((g) => { put(g, 31, fe ? 7 : 6, "s"); put(g, 31, fe ? 24 : 25, "s"); }, (g) => legsWalk1(g, fe)),
    mk((g) => handsDown(g, fe), (g) => legsWalk2(g, fe)),
    mk((g) => armTypeR(g, fe, false), (g) => legsStand(g, fe)),
    mk((g) => armTypeR(g, fe, true), (g) => legsStand(g, fe)),
    mk((g) => armsPhone(g), (g) => legsStand(g, fe)),
    mk((g) => armCoffeeR(g, fe), (g) => legsStand(g, fe)),
    mk((g) => armsDance(g), (g) => legsStand(g, fe)),
    mk((g) => { armTypeR(g, fe, false, true); noseSide(g); }, (g) => legsSit(g, fe)),
    mk((g) => { armTypeR(g, fe, true, true); noseSide(g); }, (g) => legsSit(g, fe)),
  ];
}
const BODY_M = makeBody(false);
const BODY_F = makeBody(true);

/* ================================================================
   6 TRANG PHỤC ×2 giới — overlay vùng tĩnh (cột 8-23, hàng 17-42)
   ================================================================ */
function tieR(g) {                // cà vạt đỏ
  put(g, 22, 15, "R"); put(g, 22, 16, "R");
  for (let r = 23; r <= 28; r++) { put(g, r, 15, "R"); put(g, r, 16, "r"); }
  put(g, 29, 15, "r"); put(g, 29, 16, "r");
}
function bowR(g) {                // nơ đỏ
  put(g, 22, 12, "R"); put(g, 22, 13, "R"); put(g, 23, 12, "r"); put(g, 23, 13, "R");
  put(g, 22, 18, "R"); put(g, 22, 19, "R"); put(g, 23, 18, "R"); put(g, 23, 19, "r");
  put(g, 22, 15, "r"); put(g, 22, 16, "r"); put(g, 23, 15, "r"); put(g, 23, 16, "r");
}
function skirt(g, ch, chD) {      // chân váy (hàng 33-40)
  fill(g, 33, 8, 23, ch);
  put(g, 34, 7, "K"); fill(g, 34, 8, 23, ch); put(g, 34, 24, "K");
  put(g, 35, 7, "K"); fill(g, 35, 8, 22, ch); put(g, 35, 23, chD); put(g, 35, 24, "K");
  put(g, 36, 6, "K"); fill(g, 36, 7, 23, ch); put(g, 36, 24, chD); put(g, 36, 25, "K");
  put(g, 37, 6, "K"); fill(g, 37, 7, 24, chD); put(g, 37, 25, "K");
  fill(g, 38, 7, 24, "K");
}
function outfitTee() { return frame(); }
function outfitShirt(fe) {
  const g = frame();
  P_(g, 21, 12, "WW"); P_(g, 21, 18, "WW");                 // cổ áo
  put(g, 22, 12, "W"); put(g, 22, 19, "W"); put(g, 23, 13, "W"); put(g, 23, 18, "W");
  if (fe) { bowR(g); skirt(g, "P", "p"); }
  else {
    tieR(g);
    vln(g, 12, 24, 32, "u");                                // nẹp khuy
    put(g, 25, 11, "W"); put(g, 28, 11, "W"); put(g, 31, 11, "W");
    P_(g, 25, 19, "uuu");                                   // túi ngực
  }
  return g;
}
function outfitVest(fe) {
  const g = frame();
  for (let r = 21; r <= (fe ? 32 : 34); r++) fill(g, r, 8, 23, "u");
  fill(g, 22, 8, 10, "t"); fill(g, 23, 8, 9, "t"); put(g, 24, 8, "t");  // ve sáng
  // cổ chữ V trắng
  fill(g, 22, 13, 18, "W"); fill(g, 23, 13, 18, "W");
  fill(g, 24, 14, 17, "W"); fill(g, 25, 14, 17, "W"); fill(g, 26, 15, 16, "W");
  vln(g, 12, 22, 25, "K"); put(g, 26, 13, "K"); put(g, 27, 14, "K");
  vln(g, 19, 22, 25, "K"); put(g, 26, 18, "K"); put(g, 27, 17, "K");
  if (fe) {
    bowR(g);
    skirt(g, "u", "u");
  } else {
    tieR(g);
    put(g, 29, 13, "K"); put(g, 31, 13, "K");               // khuy
    P_(g, 31, 9, "KKK"); P_(g, 31, 20, "KKK");              // nắp túi
  }
  return g;
}
function outfitHoodie() {
  const g = frame();
  fill(g, 18, 11, 20, "u");
  fill(g, 19, 10, 21, "u");
  fill(g, 20, 9, 22, "u");
  fill(g, 21, 8, 23, "u");
  vln(g, 12, 22, 27, "W"); vln(g, 19, 22, 27, "W");         // dây rút
  put(g, 28, 12, "K"); put(g, 28, 19, "K");
  fill(g, 29, 10, 21, "u");                                 // mép túi bụng
  vln(g, 10, 30, 33, "u"); vln(g, 21, 30, 33, "u");
  put(g, 30, 11, "K"); put(g, 31, 11, "K"); put(g, 30, 20, "K"); put(g, 31, 20, "K");
  return g;
}
function outfitSweater() {
  const g = frame();
  fill(g, 18, 12, 19, "t");
  fill(g, 19, 11, 20, "t"); [12, 15, 18].forEach((c) => put(g, 19, c, "u"));
  fill(g, 20, 11, 20, "t"); [13, 16, 19].forEach((c) => put(g, 20, c, "u"));
  fill(g, 21, 11, 20, "t"); [12, 15, 18].forEach((c) => put(g, 21, c, "u"));
  for (let r = 24; r <= 33; r++) [10, 13, 16, 19, 22].forEach((c) => put(g, r, c, "u"));
  return g;
}
function outfitDress() {
  const g = frame();
  fill(g, 33, 8, 23, "K");                                  // thắt lưng
  P_(g, 33, 15, "WW");
  fill(g, 34, 8, 23, "t");
  put(g, 35, 7, "K"); fill(g, 35, 8, 23, "t"); put(g, 35, 24, "K");
  put(g, 36, 6, "K"); fill(g, 36, 7, 24, "t"); put(g, 36, 25, "K");
  put(g, 37, 5, "K"); put(g, 37, 6, "v"); fill(g, 37, 7, 24, "t"); put(g, 37, 25, "u"); put(g, 37, 26, "K");
  put(g, 38, 5, "K"); put(g, 38, 6, "v"); fill(g, 38, 7, 24, "t"); put(g, 38, 25, "u"); put(g, 38, 26, "K");
  put(g, 39, 4, "K"); put(g, 39, 5, "v"); fill(g, 39, 6, 25, "t"); put(g, 39, 26, "u"); put(g, 39, 27, "K");
  put(g, 40, 4, "K"); put(g, 40, 5, "v"); fill(g, 40, 6, 24, "t"); fill(g, 40, 25, 26, "u"); put(g, 40, 27, "K");
  put(g, 41, 4, "K"); fill(g, 41, 5, 26, "u"); put(g, 41, 27, "K");
  fill(g, 42, 4, 27, "K");
  return g;
}
const OUTFIT_M = [outfitTee(), outfitShirt(false), outfitVest(false), outfitHoodie(), outfitSweater(), outfitDress()];
const OUTFIT_F = [outfitTee(), outfitShirt(true), outfitVest(true), outfitHoodie(), outfitSweater(), outfitDress()];

/* ================================================================
   20 KIỂU TÓC — mắt hàng 10-13 phải luôn hở. Tóc được phủ rộng hơn
   đầu 1px mỗi bên (cột 4-27) + có thể tràn xuống vai/sau lưng.
   ================================================================ */
function dome(g, lit = true) {    // vòm chuẩn hàng 1-7
  fill(g, 1, 8, 23, "K");
  P_(g, 2, 6, "KK"); fill(g, 2, 8, 23, "h"); P_(g, 2, 24, "KK");
  for (let r = 3; r <= 7; r++) { put(g, r, 4, "K"); fill(g, r, 5, 26, "h"); put(g, r, 27, "K"); }
  if (lit) { fill(g, 2, 10, 17, "i"); fill(g, 3, 7, 13, "i"); }
  for (let r = 3; r <= 7; r++) { put(g, r, 25, "g"); put(g, r, 26, "g"); }
}
function sideburns(g, r1) {
  for (let r = 8; r <= r1; r++) { put(g, r, 5, r === r1 ? "g" : "h"); put(g, r, 26, "g"); }
}
function hair00() {               // Ngắn — mái lệch gọn
  const g = frame(); dome(g);
  put(g, 8, 4, "K"); fill(g, 8, 5, 14, "h"); put(g, 8, 15, "g"); fill(g, 8, 24, 26, "g"); put(g, 8, 27, "K");
  put(g, 9, 5, "h"); put(g, 9, 6, "g"); put(g, 9, 26, "g");
  sideburns(g, 11);
  return g;
}
function hair01() {               // Vuốt ngược phồng
  const g = frame();
  fill(g, 0, 9, 22, "K");
  P_(g, 1, 7, "KK"); fill(g, 1, 9, 22, "h"); P_(g, 1, 23, "KK");
  for (let r = 2; r <= 6; r++) { put(g, r, 4, "K"); fill(g, r, 5, 26, "h"); put(g, r, 27, "K"); }
  [8, 12, 16, 20].forEach((c) => { for (let r = 1; r <= 5; r++) put(g, r, c, "g"); });
  fill(g, 1, 10, 11, "i"); fill(g, 2, 5, 7, "i");
  put(g, 7, 4, "K"); fill(g, 7, 5, 6, "h"); put(g, 7, 7, "g"); fill(g, 7, 24, 26, "g"); put(g, 7, 27, "K");
  sideburns(g, 10);
  return g;
}
function hair02() {               // Mái lật (quiff hất phải)
  const g = frame(); dome(g);
  fill(g, 0, 15, 21, "K");
  put(g, 1, 13, "K"); put(g, 1, 14, "K"); fill(g, 1, 15, 21, "h"); put(g, 1, 22, "K");
  put(g, 1, 16, "i"); put(g, 1, 17, "i");
  put(g, 8, 4, "K"); fill(g, 8, 5, 9, "h"); put(g, 8, 10, "g"); put(g, 8, 25, "g"); put(g, 8, 26, "g"); put(g, 8, 27, "K");
  sideburns(g, 10);
  return g;
}
function hair03() {               // Bổ luống (rẽ ngôi giữa)
  const g = frame(); dome(g);
  vln(g, 15, 2, 6, "g"); vln(g, 16, 2, 6, "g");
  put(g, 8, 4, "K"); fill(g, 8, 5, 11, "h"); put(g, 8, 12, "g"); put(g, 8, 19, "g"); fill(g, 8, 20, 26, "g"); put(g, 8, 27, "K");
  put(g, 9, 5, "h"); put(g, 9, 6, "g"); put(g, 9, 25, "g"); put(g, 9, 26, "g");
  sideburns(g, 11);
  return g;
}
function hair04() {               // Spiky
  const g = frame();
  [6, 11, 16, 21, 25].forEach((c) => { put(g, 0, c, "h"); put(g, 0, c + 1, "g"); });
  fill(g, 1, 5, 26, "h"); put(g, 1, 4, "K"); put(g, 1, 27, "K");
  [8, 14, 20].forEach((c) => put(g, 1, c, "g"));
  for (let r = 2; r <= 6; r++) { put(g, r, 4, "K"); fill(g, r, 5, 26, "h"); put(g, r, 27, "K"); }
  fill(g, 2, 6, 12, "i");
  put(g, 7, 5, "h"); put(g, 7, 7, "h"); put(g, 7, 9, "g"); put(g, 7, 22, "g"); put(g, 7, 24, "h"); put(g, 7, 26, "g");
  sideburns(g, 9);
  return g;
}
function hair05() {               // Xoăn ngắn
  const g = frame();
  fill(g, 0, 10, 21, "K");
  put(g, 1, 7, "K"); fill(g, 1, 8, 9, "h"); fill(g, 1, 10, 21, "h"); fill(g, 1, 22, 23, "h"); put(g, 1, 24, "K");
  for (let r = 2; r <= 7; r++) { put(g, r, 3, r < 4 ? "K" : "K"); fill(g, r, 4, 27, "h"); put(g, r, 28, "K"); }
  put(g, 8, 4, "h"); put(g, 8, 5, "g"); put(g, 8, 26, "g"); put(g, 8, 27, "g");
  put(g, 9, 4, "g"); put(g, 9, 27, "g");
  [[2, 7], [2, 13], [2, 19], [2, 25], [4, 5], [4, 10], [4, 16], [4, 22], [6, 7], [6, 13], [6, 19], [6, 25]]
    .forEach(([r, c]) => put(g, r, c, "g"));
  fill(g, 1, 12, 15, "i"); put(g, 2, 9, "i");
  return g;
}
function hair06() {               // Đầu đinh (buzz)
  const g = frame();
  fill(g, 2, 8, 23, "g");
  P_(g, 3, 6, "gg"); fill(g, 3, 8, 23, "h"); P_(g, 3, 24, "gg");
  for (let r = 4; r <= 5; r++) { fill(g, r, 6, 25, "h"); put(g, r, 24, "g"); put(g, r, 25, "g"); }
  fill(g, 6, 6, 25, "g");
  fill(g, 3, 9, 14, "i");
  return g;
}
function hair07() {               // Búi nam (man bun)
  const g = frame(); dome(g);
  P_(g, 0, 13, "KKKKK");
  put(g, 1, 12, "K"); put(g, 1, 13, "i"); fill(g, 1, 14, 16, "h"); put(g, 1, 17, "g"); put(g, 1, 18, "K");
  P_(g, 2, 13, "YggY");
  sideburns(g, 10);
  return g;
}
function hair08() {               // Wolf cut xù
  const g = frame(); dome(g);
  put(g, 8, 4, "K"); fill(g, 8, 5, 8, "h"); put(g, 8, 10, "g"); put(g, 8, 13, "g"); put(g, 8, 18, "g"); fill(g, 8, 21, 26, "g"); put(g, 8, 27, "K");
  for (let r = 9; r <= 14; r++) {
    put(g, r, 3, "K"); put(g, r, 4, "h"); put(g, r, 5, r % 2 ? "h" : "g");
    put(g, r, 26, "g"); put(g, r, 27, r % 2 ? "g" : "h"); put(g, r, 28, "K");
  }
  put(g, 15, 4, "g"); put(g, 15, 5, "g"); put(g, 15, 26, "g"); put(g, 15, 27, "g");
  put(g, 16, 4, "g"); put(g, 16, 27, "g"); put(g, 17, 5, "g"); put(g, 17, 26, "g");
  return g;
}
function hair09() {               // Mohawk
  const g = frame();
  [0, 1].forEach((r) => fill(g, r, 13, 18, r ? "h" : "K"));
  put(g, 1, 12, "K"); put(g, 1, 19, "K"); put(g, 1, 14, "i");
  for (let r = 2; r <= 6; r++) { put(g, r, 12, "K"); fill(g, r, 13, 18, "h"); put(g, r, 17, "g"); put(g, r, 19, "K"); }
  fill(g, 2, 6, 11, "g"); fill(g, 2, 20, 25, "g");           // hai bên cạo
  fill(g, 3, 5, 11, "g"); fill(g, 3, 20, 26, "g");
  return g;
}
function hair10() {               // Dài thẳng
  const g = frame(); dome(g);
  vln(g, 15, 2, 6, "g"); vln(g, 16, 2, 6, "g");
  put(g, 8, 4, "K"); fill(g, 8, 5, 10, "h"); put(g, 8, 11, "g"); put(g, 8, 20, "g"); fill(g, 8, 21, 26, "h"); put(g, 8, 27, "K");
  for (let r = 8; r <= 20; r++) {
    put(g, r, 2, "K"); put(g, r, 3, "h"); put(g, r, 4, "h");
    put(g, r, 27, "g"); put(g, r, 28, "g"); put(g, r, 29, "K");
  }
  for (let r = 9; r <= 13; r++) put(g, r, 3, "i");
  for (let r = 21; r <= 27; r++) {
    put(g, r, 2, "K"); put(g, r, 3, "h"); put(g, r, 4, "g");
    put(g, r, 27, "g"); put(g, r, 28, "g"); put(g, r, 29, "K");
  }
  P_(g, 28, 2, "Kgg"); P_(g, 28, 27, "ggK");
  put(g, 29, 3, "g"); put(g, 29, 28, "g");
  return g;
}
function hair11() {               // Dài gợn sóng
  const g = frame(); dome(g);
  put(g, 8, 4, "K"); fill(g, 8, 5, 12, "h"); put(g, 8, 13, "g"); put(g, 8, 18, "g"); fill(g, 8, 19, 26, "h"); put(g, 8, 27, "K");
  for (let r = 8; r <= 26; r++) {
    const wob = r % 4 < 2 ? 0 : 1;
    put(g, r, 1 + wob, "K"); put(g, r, 2 + wob, "h"); put(g, r, 3 + wob, "h"); if (!wob) put(g, r, 4, "g");
    put(g, r, 28 - wob, "g"); put(g, r, 29 - wob, "h"); put(g, r, 30 - wob, "K");
  }
  for (let r = 10; r <= 15; r += 2) { put(g, r, 2, "i"); put(g, r + 1, 29, "i"); }
  P_(g, 27, 2, "gg"); P_(g, 27, 28, "gg");
  put(g, 28, 3, "g"); put(g, 28, 28, "g");
  return g;
}
function hair12() {               // Bob
  const g = frame(); dome(g);
  put(g, 8, 3, "K"); put(g, 8, 4, "h"); fill(g, 8, 5, 26, "h"); put(g, 8, 27, "g"); put(g, 8, 28, "K");
  fill(g, 8, 6, 25, "g");                                   // mép mái bằng
  fill(g, 7, 5, 26, "h");
  for (let r = 9; r <= 15; r++) {
    put(g, r, 3, "K"); put(g, r, 4, "h"); put(g, r, 5, "h");
    put(g, r, 26, "g"); put(g, r, 27, "g"); put(g, r, 28, "K");
  }
  put(g, 11, 4, "i"); put(g, 12, 4, "i");
  P_(g, 16, 3, "Khh"); P_(g, 16, 26, "ggK");
  put(g, 17, 4, "g"); put(g, 17, 5, "g"); put(g, 17, 26, "g"); put(g, 17, 27, "g");
  return g;
}
function hair13() {               // Lob mái thưa
  const g = frame(); dome(g);
  // mái thưa: vài lọn buông, hở trán
  put(g, 8, 6, "h"); put(g, 8, 7, "g"); put(g, 8, 11, "h"); put(g, 8, 12, "g");
  put(g, 8, 19, "g"); put(g, 8, 24, "g"); put(g, 8, 25, "g");
  put(g, 9, 6, "g"); put(g, 9, 11, "g");
  for (let r = 8; r <= 19; r++) {
    put(g, r, 2, "K"); put(g, r, 3, "h"); put(g, r, 4, "h");
    put(g, r, 27, "g"); put(g, r, 28, "g"); put(g, r, 29, "K");
  }
  for (let r = 10; r <= 14; r++) put(g, r, 3, "i");
  P_(g, 20, 2, "Khh"); P_(g, 20, 27, "ggK");
  P_(g, 21, 3, "gg"); P_(g, 21, 27, "gg");
  return g;
}
function hair14() {               // Búi cao
  const g = frame(); dome(g);
  P_(g, 0, 12, "KKKKKKKK");
  put(g, 1, 11, "K"); put(g, 1, 12, "i"); put(g, 1, 13, "i"); fill(g, 1, 14, 18, "h"); put(g, 1, 19, "g"); put(g, 1, 20, "K");
  P_(g, 2, 12, "YggggY");                                   // dây buộc vàng
  sideburns(g, 10);
  return g;
}
function hair15() {               // Hai búi (space buns)
  const g = frame(); dome(g);
  P_(g, 0, 5, "KKKK"); P_(g, 0, 23, "KKKK");
  put(g, 1, 4, "K"); put(g, 1, 5, "i"); fill(g, 1, 6, 8, "h"); put(g, 1, 9, "K");
  put(g, 1, 22, "K"); put(g, 1, 23, "h"); fill(g, 1, 24, 26, "g"); put(g, 1, 27, "K");
  put(g, 2, 5, "Y"); put(g, 2, 8, "Y"); put(g, 2, 23, "Y"); put(g, 2, 26, "Y");
  put(g, 8, 5, "h"); put(g, 8, 6, "g"); put(g, 8, 25, "g"); put(g, 8, 26, "g");
  return g;
}
function hair16() {               // Đuôi ngựa cao
  const g = frame(); dome(g);
  put(g, 8, 5, "h"); put(g, 8, 6, "g"); put(g, 8, 25, "g"); put(g, 8, 26, "g");
  P_(g, 2, 25, "YY");
  put(g, 1, 26, "h"); put(g, 1, 27, "h");
  put(g, 2, 27, "h"); put(g, 2, 28, "h");
  for (let r = 3; r <= 12; r++) { put(g, r, 27, "h"); put(g, r, 28, "h"); put(g, r, 29, "g"); put(g, r, 30, "K"); }
  put(g, 4, 27, "i"); put(g, 5, 27, "i"); put(g, 6, 27, "i");
  put(g, 13, 28, "h"); put(g, 13, 29, "g");
  put(g, 14, 28, "g"); put(g, 14, 29, "g");
  put(g, 15, 29, "g"); put(g, 16, 29, "g");
  return g;
}
function hair17() {               // Đuôi ngựa lệch thấp (trái)
  const g = frame(); dome(g);
  put(g, 8, 5, "h"); put(g, 8, 6, "g"); put(g, 8, 25, "g"); put(g, 8, 26, "g");
  P_(g, 14, 3, "YY");
  for (let r = 10; r <= 13; r++) { put(g, r, 3, "h"); put(g, r, 4, "h"); }
  for (let r = 15; r <= 24; r++) { put(g, r, 1, "K"); put(g, r, 2, "h"); put(g, r, 3, "h"); put(g, r, 4, "g"); }
  put(g, 16, 2, "i"); put(g, 17, 2, "i");
  put(g, 25, 2, "g"); put(g, 25, 3, "g");
  put(g, 26, 3, "g");
  return g;
}
function hair18() {               // Tóc tết đuôi sam (phải)
  const g = frame(); dome(g);
  put(g, 8, 5, "h"); put(g, 8, 6, "g"); put(g, 8, 25, "g"); put(g, 8, 26, "g");
  for (let r = 8; r <= 23; r++) {
    const wob = (r % 4 < 2) ? 0 : 1;                        // vặn thừng
    put(g, r, 26 + wob, "h"); put(g, r, 27 + wob, "h"); put(g, r, 28 + wob, "g");
    if (r % 2 === 0) put(g, r, 27 + wob, "g");
  }
  put(g, 10, 27, "i"); put(g, 14, 27, "i"); put(g, 18, 27, "i");
  P_(g, 24, 27, "YY");
  put(g, 25, 27, "g"); put(g, 25, 28, "g"); put(g, 26, 28, "g");
  return g;
}
function hair19() {               // Twin tails (hai đuôi hai bên)
  const g = frame(); dome(g);
  put(g, 8, 5, "h"); put(g, 8, 6, "g"); put(g, 8, 25, "g"); put(g, 8, 26, "g");
  P_(g, 5, 2, "YY"); P_(g, 5, 28, "YY");
  for (let r = 6; r <= 19; r++) {
    const wob = (r % 4 < 2) ? 0 : 1;
    put(g, r, 1 + wob, "K"); put(g, r, 2 + wob, "h"); put(g, r, 3 + wob, "h");
    put(g, r, 28 - wob, "g"); put(g, r, 29 - wob, "h"); put(g, r, 30 - wob, "K");
  }
  put(g, 8, 2, "i"); put(g, 9, 2, "i"); put(g, 8, 29, "i");
  P_(g, 20, 2, "gg"); P_(g, 20, 28, "gg");
  put(g, 21, 3, "g"); put(g, 21, 28, "g");
  return g;
}
const HAIR_FRAMES = [
  hair00(), hair01(), hair02(), hair03(), hair04(), hair05(), hair06(), hair07(), hair08(), hair09(),
  hair10(), hair11(), hair12(), hair13(), hair14(), hair15(), hair16(), hair17(), hair18(), hair19(),
];

/* ================================================================
   8 KHUÔN MẶT — 4 chính diện + 4 nghiêng phải (KHÔNG nhuộm).
   Mắt 3×4 có 2 điểm sáng. Chính diện: mắt cột 10-12 & 19-21.
   Nghiêng: dồn +4 (cột 14-16 & 23-25).
   ================================================================ */
// Mắt kiểu ảnh tham chiếu: khối đặc 2×3, KHÔNG chấm sáng, đặt xa nhau
function eyeAt(g, r, c) {
  for (let rr = r; rr <= r + 2; rr++) { put(g, rr, c, "K"); put(g, rr, c + 1, "K"); }
}
function eyesFront(g) { eyeAt(g, 11, 9); eyeAt(g, 11, 21); }
function eyesSide(g) { eyeAt(g, 11, 12); eyeAt(g, 11, 24); }
function faceFocus() {
  const g = frame(); eyesFront(g);
  P_(g, 16, 15, "oo");                                      // miệng mảnh kín đáo
  return g;
}
function faceHappy() {
  const g = frame(); eyesFront(g);
  P_(g, 14, 7, "CC"); P_(g, 14, 23, "CC");
  P_(g, 16, 15, "RR"); P_(g, 17, 15, "rr");                 // miệng mở nhỏ
  return g;
}
function faceTired() {
  const g = frame();
  P_(g, 11, 9, "KK"); P_(g, 11, 21, "KK");                  // mí sụp
  P_(g, 12, 9, "KK"); P_(g, 12, 21, "KK");
  P_(g, 13, 9, "KK"); P_(g, 13, 21, "KK");
  P_(g, 14, 9, "ee"); P_(g, 14, 21, "ee");                  // quầng mắt
  P_(g, 16, 15, "KK");
  put(g, 7, 24, "9"); put(g, 8, 24, "9"); put(g, 8, 23, "9");
  return g;
}
function faceSneaky() {
  const g = frame();
  P_(g, 11, 9, "KK"); P_(g, 11, 21, "KK");                  // mắt lim dim
  P_(g, 12, 9, "KK"); P_(g, 12, 21, "KK");
  P_(g, 16, 17, "RR"); put(g, 15, 19, "R");                 // cười mỉm lệch
  return g;
}
function faceFocusR() {
  const g = frame(); eyesSide(g);
  P_(g, 16, 19, "oo");
  return g;
}
function faceHappyR() {
  const g = frame(); eyesSide(g);
  P_(g, 14, 10, "CC");
  P_(g, 16, 19, "RR"); P_(g, 17, 19, "rr");
  return g;
}
function faceTiredR() {
  const g = frame();
  P_(g, 11, 12, "KK"); P_(g, 11, 24, "KK");
  P_(g, 12, 12, "KK"); P_(g, 12, 24, "KK");
  P_(g, 13, 12, "KK"); P_(g, 13, 24, "KK");
  P_(g, 14, 12, "ee"); P_(g, 14, 24, "ee");
  P_(g, 16, 19, "KK");
  put(g, 7, 8, "9"); put(g, 8, 8, "9");
  return g;
}
function faceSneakyR() {
  const g = frame();
  P_(g, 11, 12, "KK"); P_(g, 11, 24, "KK");
  P_(g, 12, 12, "KK"); P_(g, 12, 24, "KK");
  P_(g, 16, 21, "RR"); put(g, 15, 23, "R");
  return g;
}
const FACE_FRAMES = [faceFocus(), faceHappy(), faceTired(), faceSneaky(),
                     faceFocusR(), faceHappyR(), faceTiredR(), faceSneakyR()];

/* ================================================================
   20 PHỤ KIỆN — acc-sheet ĐƯỢC nhuộm cờ tóc (râu/ria theo màu tóc).
   Kính (0-3) + ria mép (18) tự dịch +4 khi ngồi nghiêng (code).
   ================================================================ */
function glassesBox(g, dark) {
  fill(g, 9, 8, 23, "K");
  P_(g, 10, 6, "KK"); P_(g, 10, 24, "KK");                  // gọng cài tai
  for (let r = 10; r <= 13; r++) { put(g, r, 8, "K"); put(g, r, 13, "K"); put(g, r, 18, "K"); put(g, r, 23, "K"); }
  P_(g, 10, 14, "KKKK");                                    // cầu kính
  fill(g, 14, 8, 13, "K"); fill(g, 14, 18, 23, "K");
  if (dark) {
    for (let r = 10; r <= 13; r++) { fill(g, r, 9, 12, "D"); fill(g, r, 19, 22, "D"); }
    put(g, 10, 9, "w"); put(g, 10, 19, "w");
  } else { put(g, 13, 12, "w"); put(g, 13, 22, "w"); }
}
function acc00() { const g = frame(); glassesBox(g, false); return g; }       // kính vuông
function acc01() {                // kính tròn
  const g = frame();
  P_(g, 9, 9, "KKK"); P_(g, 9, 19, "KKK");
  P_(g, 10, 6, "KK"); P_(g, 10, 24, "KK");
  for (let r = 10; r <= 12; r++) { put(g, r, 8, "K"); put(g, r, 12, "K"); put(g, r, 19, "K"); put(g, r, 23, "K"); }
  P_(g, 10, 13, "KKKKKK");
  P_(g, 13, 9, "KKK"); P_(g, 13, 20, "KKK");
  put(g, 12, 11, "w"); put(g, 12, 22, "w");
  return g;
}
function acc02() { const g = frame(); glassesBox(g, true); return g; }        // kính râm
function acc03() {                // kính mắt mèo gọng đỏ
  const g = frame();
  fill(g, 9, 8, 23, "R");
  put(g, 8, 7, "R"); put(g, 8, 13, "R"); put(g, 8, 18, "R"); put(g, 8, 24, "R");
  P_(g, 10, 6, "RR"); P_(g, 10, 24, "RR");
  for (let r = 10; r <= 12; r++) { put(g, r, 8, "R"); put(g, r, 13, "R"); put(g, r, 18, "R"); put(g, r, 23, "R"); }
  fill(g, 13, 8, 13, "R"); fill(g, 13, 18, 23, "R");
  return g;
}
function acc04() {                // tai nghe chụp
  const g = frame();
  fill(g, 0, 11, 20, "K");
  P_(g, 1, 8, "KKK"); P_(g, 1, 21, "KKK");
  put(g, 2, 6, "K"); put(g, 2, 7, "K"); put(g, 2, 24, "K"); put(g, 2, 25, "K");
  put(g, 3, 4, "K"); put(g, 3, 5, "K"); put(g, 3, 26, "K"); put(g, 3, 27, "K");
  for (let r = 4; r <= 8; r++) { put(g, r, 3, "K"); put(g, r, 28, "K"); }
  for (let r = 9; r <= 16; r++) {
    put(g, r, 1, "K"); put(g, r, 2, "M"); put(g, r, 3, "M"); put(g, r, 4, "m");
    put(g, r, 27, "m"); put(g, r, 28, "M"); put(g, r, 29, "M"); put(g, r, 30, "K");
  }
  put(g, 10, 2, "w"); put(g, 10, 28, "w");
  put(g, 13, 3, "R"); put(g, 13, 28, "R");
  fill(g, 17, 1, 4, "K"); fill(g, 17, 27, 30, "K");
  return g;
}
function acc05() {                // AirPods
  const g = frame();
  put(g, 13, 4, "W"); put(g, 14, 4, "W"); put(g, 15, 4, "w"); put(g, 16, 4, "w");
  put(g, 13, 27, "W"); put(g, 14, 27, "W"); put(g, 15, 27, "w"); put(g, 16, 27, "w");
  return g;
}
function acc06() {                // khăn quàng đỏ
  const g = frame();
  fill(g, 20, 9, 22, "R");
  fill(g, 21, 8, 23, "R"); fill(g, 21, 17, 23, "r");
  fill(g, 22, 8, 23, "R"); fill(g, 22, 18, 23, "r");
  P_(g, 23, 10, "rr");
  for (let r = 24; r <= 30; r++) { put(g, r, 10, "R"); put(g, r, 11, "R"); put(g, r, 12, "r"); }
  put(g, 31, 10, "r"); put(g, 31, 12, "r");
  return g;
}
function acc07() {                // khăn len xanh
  const g = frame();
  fill(g, 20, 9, 22, "T");
  fill(g, 21, 8, 23, "T");
  fill(g, 22, 8, 23, "T"); fill(g, 22, 18, 23, "q");
  [9, 12, 15, 18, 21].forEach((c) => put(g, 21, c, "q"));
  P_(g, 23, 19, "qq");
  for (let r = 24; r <= 29; r++) { put(g, r, 19, "T"); put(g, r, 20, "T"); put(g, r, 21, "q"); }
  put(g, 30, 19, "q"); put(g, 30, 21, "q");
  return g;
}
function acc08() {                // nơ bướm
  const g = frame();
  P_(g, 21, 11, "RRR"); P_(g, 21, 18, "RRR");
  P_(g, 22, 11, "RrR"); P_(g, 22, 18, "RrR");
  P_(g, 23, 11, "rrr"); P_(g, 23, 18, "rrr");
  P_(g, 21, 15, "rr"); P_(g, 22, 15, "RR"); P_(g, 23, 15, "rr");
  return g;
}
function acc09() {                // thẻ nhân viên
  const g = frame();
  put(g, 21, 12, "K"); put(g, 21, 19, "K");
  put(g, 22, 13, "K"); put(g, 22, 18, "K");
  put(g, 23, 14, "K"); put(g, 23, 17, "K");
  put(g, 24, 15, "K"); put(g, 24, 16, "K");
  P_(g, 25, 14, "MMMM");
  for (let r = 26; r <= 31; r++) { put(g, r, 12, "K"); fill(g, r, 13, 18, "W"); put(g, r, 19, "K"); }
  fill(g, 27, 14, 15, "9");
  fill(g, 29, 14, 17, "w"); fill(g, 30, 14, 16, "w");
  fill(g, 32, 13, 18, "K");
  return g;
}
function acc10() {                // mũ beret đỏ lệch
  const g = frame();
  P_(g, 0, 12, "KK");
  fill(g, 1, 7, 18, "K");
  put(g, 2, 5, "K"); fill(g, 2, 6, 16, "R"); put(g, 2, 17, "r"); put(g, 2, 18, "K");
  put(g, 3, 4, "K"); fill(g, 3, 5, 15, "R"); fill(g, 3, 16, 18, "r"); put(g, 3, 19, "K");
  put(g, 4, 4, "K"); fill(g, 4, 5, 14, "r"); fill(g, 4, 15, 19, "K");
  fill(g, 2, 8, 11, "W"); put(g, 2, 8, "R"); put(g, 2, 9, "R");       // ánh nhẹ
  return g;
}
function acc11() {                // mũ len beanie vàng
  const g = frame();
  P_(g, 0, 14, "WW");
  fill(g, 1, 9, 22, "K");
  P_(g, 2, 7, "KK"); fill(g, 2, 9, 22, "Y"); P_(g, 2, 23, "KK");
  for (let r = 3; r <= 5; r++) { put(g, r, 5, "K"); fill(g, r, 6, 25, "Y"); put(g, r, 26, "K"); }
  [9, 13, 17, 21].forEach((c) => { put(g, 3, c, "y"); put(g, 4, c, "y"); });
  put(g, 6, 5, "K"); fill(g, 6, 6, 25, "y"); put(g, 6, 26, "K");
  put(g, 7, 5, "K"); fill(g, 7, 6, 25, "y"); put(g, 7, 26, "K");
  return g;
}
function acc12() {                // băng đô
  const g = frame();
  put(g, 5, 5, "K"); fill(g, 5, 6, 25, "R"); put(g, 5, 26, "K");
  put(g, 6, 5, "K"); fill(g, 6, 6, 25, "r"); put(g, 6, 26, "K");
  return g;
}
function acc13() {                // nơ cài tóc
  const g = frame();
  P_(g, 2, 19, "RR"); P_(g, 2, 23, "RR");
  P_(g, 3, 18, "RRR"); P_(g, 3, 22, "RRR");
  P_(g, 4, 19, "rr"); P_(g, 4, 23, "rr");
  put(g, 3, 21, "r");
  return g;
}
function acc14() {                // hoa cài tóc
  const g = frame();
  put(g, 3, 22, "W"); put(g, 3, 24, "W");
  put(g, 4, 21, "W"); put(g, 4, 23, "Y"); put(g, 4, 25, "W");
  put(g, 5, 22, "W"); put(g, 5, 24, "W");
  return g;
}
function acc15() {                // khuyên tai vàng
  const g = frame();
  put(g, 16, 5, "Y"); put(g, 17, 5, "y");
  put(g, 16, 26, "Y"); put(g, 17, 26, "y");
  return g;
}
function acc16() {                // vòng ngọc trai
  const g = frame();
  [[21, 11], [22, 13], [23, 15], [23, 16], [22, 18], [21, 20]].forEach(([r, c]) => {
    put(g, r, c, "W"); put(g, r + 1, c, "w");
  });
  return g;
}
function acc17() {                // râu quai nón (màu tóc)
  const g = frame();
  for (let r = 14; r <= 17; r++) { put(g, r, 6, "h"); put(g, r, 7, "g"); put(g, r, 24, "g"); put(g, r, 25, "g"); }
  fill(g, 17, 8, 12, "h"); fill(g, 17, 19, 23, "g");
  fill(g, 18, 6, 25, "h");
  fill(g, 19, 7, 24, "h"); fill(g, 19, 18, 24, "g");
  return g;
}
function acc18() {                // ria mép (màu tóc)
  const g = frame();
  fill(g, 15, 12, 19, "h");
  put(g, 15, 12, "g"); put(g, 15, 19, "g");
  put(g, 16, 11, "g"); put(g, 16, 20, "g");
  return g;
}
function acc19() {                // tàn nhang
  const g = frame();
  [[14, 9], [15, 11], [14, 13], [14, 18], [15, 20], [14, 22]].forEach(([r, c]) => put(g, r, c, "f"));
  return g;
}
const ACC_FRAMES = [acc00(), acc01(), acc02(), acc03(), acc04(), acc05(), acc06(), acc07(), acc08(), acc09(),
                    acc10(), acc11(), acc12(), acc13(), acc14(), acc15(), acc16(), acc17(), acc18(), acc19()];

/* ================================================================
   Ghép sheet & xuất PNG
   ================================================================ */
function sheetToRgba(rows) {
  const w = rows[0].length * FW, h = rows.length * FH;
  const buf = Buffer.alloc(w * h * 4);
  rows.forEach((frames, ri) => frames.forEach((g, fi) => {
    for (let r = 0; r < FH; r++) for (let c = 0; c < FW; c++) {
      const ch = g[r][c];
      if (ch === ".") continue;
      const col = COLORS[ch];
      if (!col) throw new Error(`ký tự lạ '${ch}' hàng ${ri} khung ${fi} r${r} c${c}`);
      const [R, G, B, A] = colRgba(col);
      const o = ((ri * FH + r) * w + fi * FW + c) * 4;
      buf[o] = R; buf[o + 1] = G; buf[o + 2] = B; buf[o + 3] = A;
    }
  }));
  return { w, h, buf };
}
const OUT = path.join(__dirname, "..", "src", "art", "assets");
const SHEETS = {
  "body-sheet.png": [BODY_M, BODY_F],
  "outfit-sheet.png": [OUTFIT_M, OUTFIT_F],
  "hair-sheet.png": [HAIR_FRAMES],
  "face-sheet.png": [FACE_FRAMES],
  "acc-sheet.png": [ACC_FRAMES],
};
for (const [name, rows] of Object.entries(SHEETS)) {
  const { w, h, buf } = sheetToRgba(rows);
  fs.writeFileSync(path.join(OUT, name), pngEncode(w, h, buf));
  console.log(`${name}: ${w}x${h} (${rows[0].length} khung × ${rows.length} hàng)`);
}

/* ================= Preview ================= */
const previewDir = process.argv[2];
if (previewDir) {
  const SKIN0 = ["#F8CBA6", "#D9A077", "#FFE8CE"], SKIN2 = ["#D29B6E", "#A96F48", "#E8BC94"];
  const DEN = ["#26222B", "#16141B", "#3D3847"], NAU = ["#8A5C3B", "#64402A", "#A97B52"],
        HONG = ["#D9718F", "#AE4E6C", "#ED9BB2"], XANH = ["#4E6BC4", "#39509B", "#7290DD"],
        VANGT = ["#D9A846", "#B07F2E", "#EFC96E"];
  const THAN = ["#34323F", "#232230", "#4A4758"], TEAL = ["#3E8E7E", "#2C6A5E", "#5BAE9A"],
        DO = ["#C8584E", "#A23E36", "#DE7A6C"], VANG = ["#E0A23C", "#B87E24", "#EFC06A"],
        TIM = ["#7D5BC4", "#5E429C", "#9B7FD8"], KEM = ["#E8E4DA", "#C4BFB2", "#F8F6EF"];
  function tint(ch, skin, shirt, hairc) {
    const m = { s: skin[0], d: skin[1], l: skin[2], t: shirt[0], u: shirt[1], v: shirt[2], h: hairc[0], g: hairc[1], i: hairc[2] };
    return m[ch] || COLORS[ch];
  }
  // [gender, body, outfit, hair, face, acc, skin, shirt, hairColor]
  const variants = [
    [0, 0, 2, 0, 0, -1, SKIN0, THAN, DEN],      // nam vest
    [1, 0, 2, 14, 1, -1, SKIN0, THAN, DEN],     // nữ búi cao + vest + váy
    [1, 0, 5, 10, 1, 16, SKIN0, DO, NAU],       // nữ đầm + tóc dài + ngọc trai
    [0, 0, 3, 4, 0, 0, SKIN2, TEAL, DEN],       // nam hoodie + spiky + kính
    [1, 0, 1, 12, 1, 1, SKIN0, VANG, HONG],     // nữ bob + sơ mi + kính tròn
    [0, 0, 4, 1, 0, 4, SKIN2, TIM, NAU],        // nam len cổ lọ + tai nghe
    [1, 7, 2, 19, 1, -1, SKIN0, DO, XANH],      // nữ twin tails nhảy
    [0, 8, 2, 7, 0, -1, SKIN0, THAN, DEN],      // nam búi ngồi làm
    [0, 0, 1, 6, 3, 17, SKIN2, KEM, NAU],       // nam đầu đinh + râu
    [1, 0, 0, 15, 1, 13, SKIN0, HONG, VANGT],   // nữ hai búi + nơ cài
    [0, 0, 0, 9, 0, 2, SKIN0, TEAL, XANH],      // nam mohawk + kính râm
    [1, 0, 4, 17, 1, 19, SKIN2, KEM, DEN],      // nữ đuôi lệch + tàn nhang
  ];
  const S = 7, PAD = 8;
  const W = variants.length * (FW * S + PAD) + PAD, H = FH * S + PAD * 2;
  const img = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { img[i * 4] = 235; img[i * 4 + 1] = 232; img[i * 4 + 2] = 240; img[i * 4 + 3] = 255; }
  function blend(o, R, G, B, A) {
    const a = A / 255;
    img[o] = R * a + img[o] * (1 - a);
    img[o + 1] = G * a + img[o + 1] * (1 - a);
    img[o + 2] = B * a + img[o + 2] * (1 - a);
  }
  function blit(grid, ox, oy, skin, shirt, hairc, shift = 0) {
    for (let r = 0; r < FH; r++) for (let c = 0; c < FW; c++) {
      const ch = grid[r][c]; if (ch === ".") continue;
      const [R, G, B, A] = colRgba(tint(ch, skin, shirt, hairc));
      for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) {
        const x = ox + (c + shift) * S + dx; if (x < 0 || x >= W) continue;
        blend(((oy + r * S + dy) * W + x) * 4, R, G, B, A);
      }
    }
  }
  variants.forEach(([ge, bi, oi, hi, fi, ai, skin, shirt, hairc], vi) => {
    const ox = PAD + vi * (FW * S + PAD), oy = PAD;
    const body = ge ? BODY_F : BODY_M, outfit = ge ? OUTFIT_F : OUTFIT_M;
    const side = bi >= 8;
    blit(body[bi], ox, oy, skin, shirt, hairc);
    blit(outfit[oi], ox, oy, skin, shirt, hairc);
    blit(HAIR_FRAMES[hi], ox, oy, skin, shirt, hairc);
    blit(FACE_FRAMES[(fi % 4) + (side ? 4 : 0)], ox, oy, skin, shirt, hairc);
    if (ai >= 0) blit(ACC_FRAMES[ai], ox, oy, skin, shirt, hairc, side && (ai <= 3 || ai === 18) ? 4 : 0);
  });
  const p = path.join(previewDir, "preview.png");
  fs.writeFileSync(p, pngEncode(W, H, img));
  console.log("preview:", p);
}

if (typeof module !== "undefined") {
  module.exports = {
    FW, FH, COLORS, hexRgb, colRgba, pngEncode,
    BODY_M, BODY_F, OUTFIT_M, OUTFIT_F, HAIR_FRAMES, FACE_FRAMES, ACC_FRAMES,
    BODY_FRAMES: BODY_M, OUTFIT_FRAMES: OUTFIT_M,
  };
}
