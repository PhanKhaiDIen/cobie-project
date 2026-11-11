// ===== GENERATOR SPRITE SHEET v7 — chạy: node design/gen-sheets.js [thư-mục-preview] =====
// Khung 32×48, tỉ lệ bán thực kiểu RPG sheet (đầu ≈ 1/3, có cổ, chân dài).
// 10 tư thế × 2 giới, 12 áo + 10 quần/váy×4 dáng + 8 khoác, 30 KIỂU TÓC, 8 mặt, 30 PHỤ KIỆN.
// Màu cờ 3 tông: da #FF00FF/#CC00CC/#FF66FF — áo #00FF00/#00CC00/#66FF66 — tóc #00FFFF/#00CCCC/#66FFFF — khoác #FF8800/#CC6600/#FFAA55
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
  t: "#00FF00", u: "#00CC00", v: "#66FF66",   // áo (top)
  h: "#00FFFF", g: "#00CCCC", i: "#66FFFF",   // tóc
  J: "#FF8800", L: "#CC6600", Z: "#FFAA55",   // ÁO KHOÁC (cờ riêng, người chơi chọn màu)
  N: "#4A69A8", n: "#3A5488",                 // jeans
  A: "#C9B18C", a: "#A8916E",                 // kaki
  X: "#6E7284", x: "#565A6B",                 // xám jogger
  Q: "#2E2A38",                               // váy/quần đen (shade dùng p)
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
   v7 — TỈ LỆ BÁN THỰC kiểu RPG sheet (đầu ≈ 1/3 chiều cao):
   đầu NHỎ (da cột 10-21, hàng 2-13) + CÓ CỔ (15-16) + thân dài
   (17-31) + tay dọc thân (cột 6-7 / 24-25) + CHÂN DÀI (32-47).
   Đầu CỐ ĐỊNH mọi tư thế. Mắt hàng 7-9 (trái cột 12-13, phải 18-19).
   ================================================================ */
function head(g) {
  fill(g, 1, 11, 20, "K");
  put(g, 2, 10, "K"); fill(g, 2, 11, 20, "s"); put(g, 2, 21, "K");
  for (let r = 3; r <= 11; r++) { put(g, r, 9, "K"); fill(g, r, 10, 21, "s"); put(g, r, 22, "K"); }
  put(g, 12, 10, "K"); fill(g, 12, 11, 20, "s"); put(g, 12, 21, "K");   // hàm
  put(g, 13, 11, "K"); fill(g, 13, 12, 19, "s"); put(g, 13, 20, "K");   // cằm
  fill(g, 14, 12, 19, "K");
  fill(g, 2, 11, 15, "l"); fill(g, 3, 10, 13, "l");                     // sáng trán trái
  for (let r = 3; r <= 11; r++) { put(g, r, 20, "d"); put(g, r, 21, "d"); }
  fill(g, 13, 17, 19, "d");
  put(g, 6, 8, "K"); put(g, 7, 8, "s"); put(g, 8, 8, "K");              // tai nhỏ
  put(g, 6, 23, "K"); put(g, 7, 23, "d"); put(g, 8, 23, "K");
  // CỔ (cố định mọi tư thế)
  put(g, 15, 13, "K"); fill(g, 15, 14, 17, "d"); put(g, 15, 18, "K");   // bóng dưới cằm
  put(g, 16, 13, "K"); fill(g, 16, 14, 17, "s"); put(g, 16, 18, "K");
}
// Mũi nhô bên phải — chỉ dùng cho dáng ngồi nghiêng
function noseSide(g) {
  put(g, 7, 22, "K");
  put(g, 8, 22, "s"); put(g, 8, 23, "K");
  put(g, 9, 22, "s"); put(g, 9, 23, "K");
  put(g, 10, 22, "K");
}

/* ================================================================
   THÂN — nam thẳng 14 rộng; nữ KÍN ĐÁO: thân thẳng KHÔNG khối ngực,
   nữ tính từ EO THẮT (24-25) + HÔNG (27-29). Cả hai kết hàng 31,
   CHÂN bắt đầu hàng 32 (chân trần — quần/váy là LỚP riêng).
   Vùng áo tĩnh: cột 8-23 (lớp top/jacket chỉ vẽ trong vùng này).
   ================================================================ */
function torsoM(g) {
  fill(g, 17, 9, 22, "K");                                              // vai
  for (let r = 18; r <= 29; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "t"); put(g, r, 23, "K"); }
  fill(g, 18, 9, 12, "v"); fill(g, 19, 9, 10, "v");                     // sáng vai trái
  for (let r = 19; r <= 29; r++) { put(g, r, 21, "u"); put(g, r, 22, "u"); }
  put(g, 30, 8, "K"); fill(g, 30, 9, 22, "u"); put(g, 30, 23, "K");     // gấu áo gốc
  fill(g, 31, 9, 22, "K");                                              // viền đáy thân
}
function torsoF(g) {
  // DÁNG NỮ KÍN ĐÁO (kiểu RPG sheet tham chiếu): KHÔNG tạo khối ngực.
  fill(g, 17, 10, 21, "K");                                             // vai hẹp
  for (let r = 18; r <= 23; r++) { put(g, r, 9, "K"); fill(g, r, 10, 21, "t"); put(g, r, 22, "K"); }
  for (let r = 24; r <= 25; r++) { put(g, r, 10, "K"); fill(g, r, 11, 20, "t"); put(g, r, 21, "K"); } // eo thắt
  put(g, 26, 9, "K"); fill(g, 26, 10, 21, "t"); put(g, 26, 22, "K");
  for (let r = 27; r <= 29; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "t"); put(g, r, 23, "K"); }   // hông
  fill(g, 18, 10, 12, "v"); put(g, 19, 10, "v");
  for (let r = 19; r <= 23; r++) { put(g, r, 20, "u"); put(g, r, 21, "u"); }
  put(g, 24, 19, "u"); put(g, 24, 20, "u"); put(g, 25, 19, "u"); put(g, 25, 20, "u");
  for (let r = 27; r <= 29; r++) { put(g, r, 21, "u"); put(g, r, 22, "u"); }
  put(g, 30, 8, "K"); fill(g, 30, 9, 22, "u"); put(g, 30, 23, "K");
  fill(g, 31, 9, 22, "K");
}
function torso(g, fe) { (fe ? torsoF : torsoM)(g); }

/* ---- TAY: dọc thân, tay 2 cột; bàn tay thò khỏi tay áo + cổ tay trắng ---- */
function armDown(g, fe, side, swing = 0) {
  // side 0 = trái, 1 = phải; swing dịch bàn tay lên/xuống 1px (nhịp đi bộ)
  const a = side ? (fe ? 23 : 24) : (fe ? 7 : 6);
  const b = a + 1;
  put(g, 17, a, "K"); put(g, 17, b, "K");
  const cuff = 24 + swing;
  for (let r = 18; r < cuff; r++) { put(g, r, a - 1, "K"); put(g, r, a, "t"); put(g, r, b, side ? "u" : "t"); put(g, r, b + 1, "K"); }
  put(g, cuff, a - 1, "K"); put(g, cuff, a, "W"); put(g, cuff, b, "W"); put(g, cuff, b + 1, "K");
  for (let r = cuff + 1; r <= cuff + 3; r++) { put(g, r, a - 1, "K"); put(g, r, a, "s"); put(g, r, b, "d"); put(g, r, b + 1, "K"); }
  put(g, cuff + 4, a, "K"); put(g, cuff + 4, b, "K");
}
function armsDown(g, fe) { armDown(g, fe, 0); armDown(g, fe, 1); }
// tay phải vươn ra trước (gõ phím); both = cả hai tay (dáng ngồi)
function armTypeR(g, fe, low, both) {
  if (!both) armDown(g, fe, 0);
  const a = fe ? 23 : 24, b = a + 1;
  put(g, 17, a, "K"); put(g, 17, b, "K");
  for (let r = 18; r <= 21; r++) { put(g, r, a - 1, "K"); put(g, r, a, "t"); put(g, r, b, "u"); put(g, r, b + 1, "K"); }
  const r0 = low ? 24 : 23;
  fill(g, 22, a, b + 1, "t");                                           // cẳng tay vươn
  put(g, r0 - 1, b + 1, "t"); put(g, r0, b + 1, "W");                   // khuỷu + cổ tay
  fill(g, r0, b + 2, 29, "s");                                          // bàn tay về bàn phím
  fill(g, r0 + 1, b + 2, 28, "s");
  if (both) {                                                           // tay trái cũng đưa ra (bị thân che một phần)
    const l = fe ? 7 : 6;
    put(g, 17, l, "K"); put(g, 17, l + 1, "K");
    for (let r = 18; r <= 21; r++) { put(g, r, l - 1, "K"); put(g, r, l, "t"); put(g, r, l + 1, "t"); put(g, r, l + 2, "K"); }
    fill(g, 22, l, l + 2, "t");
  }
}
function armsPhone(g, fe) {
  const L = fe ? 7 : 6, R = fe ? 23 : 24;
  [[L], [R]].forEach(([a]) => {
    const b = a + 1;
    put(g, 17, a, "K"); put(g, 17, b, "K");
    for (let r = 18; r <= 20; r++) { put(g, r, a - 1, "K"); put(g, r, a, "t"); put(g, r, b, "t"); put(g, r, b + 1, "K"); }
  });
  put(g, 21, L, "t"); put(g, 21, L + 1, "t"); put(g, 22, L + 2, "t");   // cẳng tay gập vào giữa
  put(g, 21, R, "t"); put(g, 21, R + 1, "t"); put(g, 22, R - 1, "t");
  fill(g, 23, 13, 14, "s"); fill(g, 23, 17, 18, "s");                   // hai bàn tay đỡ máy
  put(g, 20, 15, "K"); put(g, 20, 16, "K");
  put(g, 21, 15, "9"); put(g, 21, 16, "M");                             // màn hình sáng
  fill(g, 22, 15, 16, "M");
  put(g, 23, 15, "K"); put(g, 23, 16, "K");
}
function armCoffeeR(g, fe) {
  armDown(g, fe, 0);
  const a = fe ? 23 : 24, b = a + 1;
  put(g, 17, a, "K"); put(g, 17, b, "K");
  for (let r = 18; r <= 20; r++) { put(g, r, a - 1, "K"); put(g, r, a, "t"); put(g, r, b, "u"); put(g, r, b + 1, "K"); }
  put(g, 20, b + 1, "t");                                               // khuỷu gập lên
  put(g, 19, b + 1, "W");
  put(g, 18, b + 1, "s"); put(g, 17, b + 1, "s");                       // bàn tay nâng cốc (cốc do scene vẽ phía trên)
}
function armsDance(g, fe) {
  const L = fe ? 7 : 6, R = fe ? 23 : 24;
  // hai tay vung chéo lên trời
  put(g, 17, L, "t"); put(g, 17, L + 1, "t"); put(g, 17, R, "t"); put(g, 17, R + 1, "t");
  put(g, 16, L - 1, "t"); put(g, 16, L, "t"); put(g, 16, R + 1, "t"); put(g, 16, R + 2, "t");
  put(g, 15, L - 2, "t"); put(g, 15, L - 1, "t"); put(g, 15, R + 2, "t"); put(g, 15, R + 3, "t");
  put(g, 14, L - 2, "W"); put(g, 14, R + 3, "W");                       // cổ tay
  fill(g, 12, L - 3, L - 2, "s"); fill(g, 13, L - 3, L - 2, "s");       // bàn tay
  fill(g, 12, R + 3, R + 4, "s"); fill(g, 13, R + 3, R + 4, "s");
}

/* ================================================================
   CHÂN DÀI 32-47 — HÌNH HỌC DÙNG CHUNG với bottom-sheet (legGeo):
   mỗi chân = dãy {r, [c0,c1] cột DA} (không gồm viền K).
   pose: 0 stand · 1 walk sải · 2 walk nhịp khép · 3 sit (xử riêng)
   ================================================================ */
function legGeo(pose, fe) {
  // mỗi chân = cột dọc {x0,x1 cột DA, rEnd hàng cổ chân}; chân nhấc có rEnd 41
  if (pose === 3) return null;
  const w = fe ? 1 : 2;                                                 // x1 = x0 + w
  const L0 = fe ? 12 : 11, R0 = 18;
  if (pose === 1) return [{ x0: L0 - 1, x1: L0 - 1 + w, rEnd: 41 },     // chân trái nhấc bước
                          { x0: R0 + 1, x1: R0 + 1 + w, rEnd: 44 }];
  if (pose === 2) return [{ x0: L0, x1: L0 + w, rEnd: 44 },             // chân phải nhấc
                          { x0: R0, x1: R0 + w, rEnd: 41 }];
  return [{ x0: L0, x1: L0 + w, rEnd: 44 }, { x0: R0, x1: R0 + w, rEnd: 44 }];
}
// Giày cao gót pumps tại cổ chân (xl, xr = cột TRÁI của bàn chân)
function femHeels(g, xl, xr) {
  [xl, xr].forEach((x) => {
    put(g, 45, x - 1, "K"); fill(g, 45, x, x + 2, "B"); put(g, 45, x + 3, "K");
    put(g, 45, x, "c");
    put(g, 46, x, "B"); put(g, 46, x + 1, "B");
    put(g, 47, x + 1, "B");                                             // gót nhọn
  });
}
function paintLegs(g, fe, pose) {
  if (pose === 3) { legsSit(g, fe); return; }
  legGeo(pose, fe).forEach(({ x0, x1, rEnd }, i) => {
    for (let r = 32; r <= rEnd; r++) {
      put(g, r, x0 - 1, "K");
      for (let c = x0; c <= x1; c++) put(g, r, c, (i ? c === x0 : c === x1) ? "d" : "s");
      put(g, r, x1 + 1, "K");
    }
    if (fe) {                                                           // pumps gót nhọn
      put(g, rEnd + 1, x0 - 1, "K"); fill(g, rEnd + 1, x0, x1 + 1, "B"); put(g, rEnd + 1, x1 + 2, "K");
      put(g, rEnd + 1, x0, "c");
      put(g, rEnd + 2, x0, "B"); put(g, rEnd + 2, x0 + 1, "B");
      put(g, rEnd + 3, x0 + 1, "B");
    } else {                                                            // giày nam
      put(g, rEnd + 1, x0 - 1, "K"); fill(g, rEnd + 1, x0, x1 + 1, "B"); put(g, rEnd + 1, x1 + 2, "K");
      put(g, rEnd + 1, x0, "c");
      put(g, rEnd + 2, x0 - 1, "K"); fill(g, rEnd + 2, x0, x1 + 1, "B"); put(g, rEnd + 2, x1 + 2, "K");
      fill(g, rEnd + 3, x0 - 1, x1 + 2, "K");
    }
  });
}
function legsSit(g, fe) {         // NGỒI NGHIÊNG PHẢI: đùi ngang → ống chân dọc → bàn chân
  if (fe) {
    for (let r = 31; r <= 33; r++) { put(g, r, 8, "K"); fill(g, r, 9, 23, "s"); put(g, r, 24, "K"); }
    fill(g, 34, 9, 23, "d"); put(g, 34, 8, "K"); put(g, 34, 24, "K");
    for (let r = 35; r <= 43; r++) { put(g, r, 20, "K"); put(g, r, 21, "s"); put(g, r, 22, "d"); put(g, r, 23, "K"); }
    put(g, 44, 20, "K"); fill(g, 44, 21, 23, "B"); put(g, 44, 24, "K"); // pumps nghiêng
    put(g, 44, 21, "c");
    put(g, 45, 21, "B"); put(g, 45, 22, "B");
    put(g, 46, 22, "B");                                                // gót nhọn
    return;
  }
  for (let r = 32; r <= 35; r++) { put(g, r, 8, "K"); fill(g, r, 9, 24, "s"); put(g, r, 25, "K"); }
  fill(g, 36, 9, 24, "d"); put(g, 36, 8, "K"); put(g, 36, 25, "K");
  for (let r = 37; r <= 43; r++) { put(g, r, 20, "K"); fill(g, r, 21, 23, "s"); put(g, r, 23, "d"); put(g, r, 24, "K"); }
  put(g, 44, 20, "K"); fill(g, 44, 21, 26, "B"); put(g, 44, 27, "K");   // giày mũi dài
  put(g, 44, 21, "c");
  put(g, 45, 20, "K"); fill(g, 45, 21, 26, "B"); put(g, 45, 27, "K");
  fill(g, 46, 20, 27, "K");
}

/* ================================================================
   10 TƯ THẾ × 2 GIỚI TÍNH
   ================================================================ */
function makeBody(fe) {
  const mk = (arms, pose) => { const g = frame(); head(g); torso(g, fe); arms(g); paintLegs(g, fe, pose); return g; };
  return [
    mk((g) => armsDown(g, fe), 0),                                       // stand
    mk((g) => { armDown(g, fe, 0, -1); armDown(g, fe, 1, 1); }, 1),      // walk1 (tay vung)
    mk((g) => { armDown(g, fe, 0, 1); armDown(g, fe, 1, -1); }, 2),      // walk2
    mk((g) => armTypeR(g, fe, false), 0),                                // type1 đứng
    mk((g) => armTypeR(g, fe, true), 0),                                 // type2 đứng
    mk((g) => armsPhone(g, fe), 0),                                      // phone
    mk((g) => armCoffeeR(g, fe), 0),                                     // coffee
    mk((g) => armsDance(g, fe), 0),                                      // dance
    mk((g) => { armTypeR(g, fe, false, true); noseSide(g); }, 3),        // sit1
    mk((g) => { armTypeR(g, fe, true, true); noseSide(g); }, 3),         // sit2
  ];
}
const BODY_M = makeBody(false);
const BODY_F = makeBody(true);

/* ================================================================
   TỦ ĐỒ v7 — 3 LỚP RIÊNG: QUẦN/VÁY (bottom) → ÁO (top) → KHOÁC (jacket)
   Neo theo thân v7: cổ 15-16 · vai 17 · ngực 18-30 · viền đáy thân 31
   · chân từ 32 (legGeo dùng chung với body) · nữ eo 24-25, hông 27-29.
   - ÁO: 12 kiểu ×2 giới, màu cờ áo (t/u/v)
   - KHOÁC: 8 kiểu ×2 giới, cờ khoác (J/L/Z), có TAY ÁO phủ tay
   - QUẦN/VÁY: 10 kiểu × 4 dáng chân (stand/walk1/walk2/sit) ×2 giới,
     màu cố định theo món (quần âu P, jeans N, kaki A, jogger X...)
   ================================================================ */
function tieR(g) {                // cà vạt đỏ
  put(g, 18, 15, "R"); put(g, 18, 16, "R");
  for (let r = 19; r <= 24; r++) { put(g, r, 15, "R"); put(g, r, 16, "r"); }
  put(g, 25, 15, "r"); put(g, 25, 16, "r");
}
function bowR(g) {                // nơ đỏ
  put(g, 18, 12, "R"); put(g, 18, 13, "R"); put(g, 19, 12, "r"); put(g, 19, 13, "R");
  put(g, 18, 18, "R"); put(g, 18, 19, "R"); put(g, 19, 18, "R"); put(g, 19, 19, "r");
  put(g, 18, 15, "r"); put(g, 18, 16, "r"); put(g, 19, 15, "r"); put(g, 19, 16, "r");
}
// gấu áo: hàng cuối của áo (ngắn = trên hông, dài = sát đáy thân)
const hemOf = (fe, kind) => (kind === "short" ? (fe ? 26 : 27) : (fe ? 29 : 30));
// bề ngang thân tại hàng r (để gấu/sọc không lòi khỏi eo nữ)
function chestSpan(fe, r) {
  if (!fe) return [9, 22];
  if (r >= 24 && r <= 25) return [11, 20];
  if (r >= 27) return [9, 22];
  return [10, 21];
}
function hemFill(g, fe, r) {
  const [c0, c1] = chestSpan(fe, r);
  fill(g, r, c0, c1, "u");
}
function collarShirt(g) {         // cổ sơ mi trắng quanh cổ
  P_(g, 17, 12, "WW"); P_(g, 17, 18, "WW");
  put(g, 18, 12, "W"); put(g, 18, 19, "W"); put(g, 19, 13, "W"); put(g, 19, 18, "W");
}

/* ---------------- 12 ÁO ---------------- */
function topTee(fe) {             // 0 Áo thun trơn
  const g = frame();
  fill(g, 18, 14, 17, "u");                                  // cổ tròn
  hemFill(g, fe, hemOf(fe, "short"));
  return g;
}
function topPolo(fe) {            // 1 Polo cổ trắng
  const g = frame();
  collarShirt(g);
  put(g, 19, 15, "W"); put(g, 21, 15, "W");                  // nút
  hemFill(g, fe, hemOf(fe, "short"));
  return g;
}
function topSomiNgan(fe) {        // 2 Sơ mi ngắn tay + túi ngực
  const g = frame();
  collarShirt(g);
  vln(g, 15, 19, hemOf(fe, "short") - 1, "u");               // nẹp khuy
  put(g, 20, 14, "W"); put(g, 23, 14, "W"); put(g, 26, 14, "W");
  P_(g, 21, 10, "uuu");                                      // túi ngực
  hemFill(g, fe, hemOf(fe, "short"));
  return g;
}
function topPeplum(fe) {          // 3 Peplum: bo eo + vạt xoè
  const g = frame();
  fill(g, 18, 13, 18, "u");                                  // cổ thuyền
  const w = fe ? 24 : 26;
  const [c0, c1] = chestSpan(fe, w);
  fill(g, w, c0, c1, "K");                                   // đường bo eo
  fill(g, w + 1, c0 - 1, c1 + 1, "v");                       // vạt xoè
  fill(g, w + 2, c0 - 1, c1 + 1, "t");
  fill(g, w + 3, c0 - 1, c1 + 1, "u");
  return g;
}
function topGile(fe) {            // 4 Gile len hoạ tiết trám (mặc ngoài sơ mi trắng)
  const g = frame();
  collarShirt(g);
  fill(g, 18, 13, 18, "W"); fill(g, 19, 14, 17, "W");        // chữ V trắng
  put(g, 18, 12, "u"); put(g, 18, 19, "u");
  put(g, 19, 12, "u"); put(g, 19, 19, "u");
  for (let r = 20; r <= hemOf(fe, "short") - 1; r++) {       // thân gile + trám
    const [c0, c1] = chestSpan(fe, r);
    for (let c = c0 + 1; c <= c1 - 1; c++) if ((r + c) % 6 === 0) put(g, r, c, "u");
  }
  hemFill(g, fe, hemOf(fe, "short"));
  return g;
}
function topKe(fe) {              // 5 Thun kẻ ngang
  const g = frame();
  fill(g, 18, 14, 17, "u");
  for (let r = 20; r <= hemOf(fe, "short"); r += 3) {
    const [c0, c1] = chestSpan(fe, r);
    fill(g, r, c0, c1, "u");
  }
  return g;
}
function topSomiDai(fe) {         // 6 Sơ mi dài + cà vạt (nam) / nơ (nữ)
  const g = frame();
  collarShirt(g);
  if (fe) { bowR(g); } else {
    tieR(g);
    vln(g, 12, 20, 28, "u");                                 // nẹp khuy
    put(g, 21, 11, "W"); put(g, 24, 11, "W"); put(g, 27, 11, "W");
  }
  hemFill(g, fe, hemOf(fe, "long"));
  return g;
}
function topLen(fe) {             // 7 Len cổ lọ
  const g = frame();
  fill(g, 15, 13, 18, "t");                                  // cổ lọ cao che cổ
  fill(g, 16, 12, 19, "t"); [13, 16].forEach((c) => put(g, 16, c, "u"));
  fill(g, 17, 12, 19, "t"); [14, 17].forEach((c) => put(g, 17, c, "u"));
  for (let r = 20; r <= hemOf(fe, "long") - 1; r += 2)       // gân len dọc
    [11, 14, 17, 20].forEach((c) => put(g, r, c, "u"));
  hemFill(g, fe, hemOf(fe, "long"));
  return g;
}
function topHoodie(fe) {          // 8 Hoodie
  const g = frame();
  fill(g, 15, 11, 12, "u"); fill(g, 15, 19, 20, "u");        // mũ trùm sau gáy
  fill(g, 16, 10, 12, "u"); fill(g, 16, 19, 21, "u");
  fill(g, 17, 10, 21, "u");
  vln(g, 12, 18, 22, "W"); vln(g, 19, 18, 22, "W");          // dây rút
  put(g, 23, 12, "K"); put(g, 23, 19, "K");
  fill(g, 25, 11, 20, "u");                                  // túi kangaroo
  vln(g, 11, 26, 28, "u"); vln(g, 20, 26, 28, "u");
  hemFill(g, fe, hemOf(fe, "long"));
  return g;
}
function topAoDaiVN(fe) {         // 9 Áo dài Việt Nam: cổ cao, tà dài xẻ hông, hoa
  const g = frame();
  fill(g, 15, 13, 18, "t"); fill(g, 16, 13, 18, "t");        // cổ cao
  put(g, 15, 14, "u"); put(g, 16, 15, "u");
  put(g, 18, 17, "Y"); put(g, 20, 18, "Y");                  // hàng nút bấm chéo
  // hoa văn ngực trái
  put(g, 21, 11, "W"); put(g, 22, 10, "W"); put(g, 22, 12, "W"); put(g, 23, 11, "W"); put(g, 22, 11, "Y");
  // tà áo (xẻ hai bên hông từ eo) — dài gần mắt cá
  const w = fe ? 25 : 27;
  for (let r = w; r <= 41; r++) {
    put(g, r, 10, "K"); fill(g, r, 11, 19, "t"); put(g, r, 20, "u"); put(g, r, 21, "K");
  }
  fill(g, 42, 11, 20, "K");                                  // viền tà
  fill(g, w, 11, 19, "v");
  return g;
}
function topDamCongSo(fe) {       // 10 Đầm công sở: thắt lưng + váy ôm
  const g = frame();
  fill(g, 18, 13, 18, "u");
  const w = fe ? 26 : 28;
  fill(g, w, 8, 23, "K"); P_(g, w, 15, "WW");                // thắt lưng + khoá
  for (let r = w + 1; r <= 40; r++) {
    put(g, r, 8, "K"); fill(g, r, 9, 21, "t"); put(g, r, 22, "u"); put(g, r, 23, "K");
  }
  fill(g, 41, 9, 22, "K");
  return g;
}
function topDamMaxi(fe) {         // 11 Đầm maxi dài chấm gót
  const g = frame();
  fill(g, 18, 13, 18, "u");
  const w = fe ? 25 : 27;
  fill(g, w, 9, 22, "v");                                    // đường ngấn eo cao
  for (let r = w + 1; r <= 44; r++) {
    put(g, r, 8, "K"); fill(g, r, 9, 22, "t"); put(g, r, 21, "u"); put(g, r, 22, "u"); put(g, r, 23, "K");
  }
  for (let c = 9; c <= 22; c += 3) put(g, 44, c, "u");       // sóng gấu
  fill(g, 45, 9, 22, "K");
  return g;
}
const TOP_BUILDERS = [topTee, topPolo, topSomiNgan, topPeplum, topGile, topKe,
                      topSomiDai, topLen, topHoodie, topAoDaiVN, topDamCongSo, topDamMaxi];
const TOP_M = TOP_BUILDERS.map((f) => f(false));
const TOP_F = TOP_BUILDERS.map((f) => f(true));

/* ---------------- 8 ÁO KHOÁC (cờ J/L/Z, mở trước lộ áo trong, CÓ TAY ÁO) ---------------- */
function jkSleeves(g, fe, c = "J", cd = "L") {    // phủ tay áo tới trên cổ tay
  const L = fe ? 7 : 6, R = fe ? 23 : 24;
  [L, R].forEach((a) => {
    for (let r = 18; r <= 22; r++) { put(g, r, a, c); put(g, r, a + 1, r >= 22 ? cd : c); }
  });
}
function jkPanels(g, fe, toR, c = "J", cd = "L") { // 2 vạt trước + vai + tay
  jkSleeves(g, fe, c, cd);
  fill(g, 17, fe ? 10 : 9, fe ? 21 : 22, c);                 // vai
  const [l0, l1, r0, r1] = fe ? [10, 12, 19, 21] : [9, 11, 20, 22];
  for (let r = 18; r <= toR; r++) {
    fill(g, r, l0, l1, c); put(g, r, l1, cd);
    fill(g, r, r0, r1, c); put(g, r, r0, cd);
  }
  fill(g, toR, l0, l1, cd); fill(g, toR, r0, r1, cd);        // gấu vạt
}
function jkBlazer(fe) {           // 0 Blazer
  const g = frame();
  const toR = fe ? 28 : 29;
  jkPanels(g, fe, toR);
  put(g, 18, fe ? 12 : 11, "K"); put(g, 19, fe ? 12 : 12, "K");  // ve áo
  put(g, 18, fe ? 19 : 20, "K"); put(g, 19, 19, "K");
  put(g, 25, fe ? 12 : 12, "K");                              // nút
  P_(g, toR - 2, fe ? 10 : 9, "KK"); P_(g, toR - 2, 20, "KK"); // nắp túi
  fill(g, 17, fe ? 10 : 9, fe ? 12 : 11, "Z");
  return g;
}
function jkGile(fe) {             // 1 Gile vest (kín thân, chữ V)
  const g = frame();
  const toR = fe ? 27 : 28;
  jkSleeves(g, fe, "t", "u");                                 // gile không tay → tay = màu áo trong
  fill(g, 17, fe ? 10 : 9, fe ? 21 : 22, "J");
  for (let r = 18; r <= toR; r++) {
    const [c0, c1] = chestSpan(fe, r);
    fill(g, r, c0, c1, "J");
    put(g, r, c1 - 1, "L"); put(g, r, c1, "L");
  }
  fill(g, 18, 13, 18, "t"); fill(g, 19, 14, 17, "t"); fill(g, 20, 15, 16, "t"); // V lộ áo trong
  put(g, 18, 12, "K"); put(g, 19, 13, "K"); put(g, 20, 14, "K");
  put(g, 18, 19, "K"); put(g, 19, 18, "K"); put(g, 20, 17, "K");
  put(g, 22, 15, "K"); put(g, 24, 15, "K");                   // nút
  const [c0, c1] = chestSpan(fe, toR);
  fill(g, toR, c0, c1, "L");
  return g;
}
function jkCardigan(fe) {         // 2 Cardigan dài mềm
  const g = frame();
  const toR = fe ? 30 : 31;
  jkPanels(g, fe, toR);
  const bc = fe ? 12 : 11;
  put(g, 20, bc, "W"); put(g, 23, bc, "W"); put(g, 26, bc, "W"); // nút gỗ
  for (let r = 19; r <= toR - 1; r += 2) { put(g, r, fe ? 10 : 9, "L"); put(g, r, fe ? 21 : 22, "L"); } // gân len
  return g;
}
function jkHoodieKhoac(fe) {      // 3 Khoác hoodie mở khoá
  const g = frame();
  const toR = fe ? 29 : 30;
  fill(g, 15, 11, 12, "L"); fill(g, 15, 19, 20, "L");         // mũ sau gáy
  fill(g, 16, 10, 12, "L"); fill(g, 16, 19, 21, "L");
  jkPanels(g, fe, toR);
  const dc = fe ? 12 : 11;
  put(g, 19, dc, "W"); put(g, 20, dc, "W");                   // dây rút
  put(g, 19, fe ? 19 : 20, "W"); put(g, 20, fe ? 19 : 20, "W");
  return g;
}
function jkBomber(fe) {           // 4 Bomber bo gấu
  const g = frame();
  const toR = fe ? 26 : 27;
  jkPanels(g, fe, toR);
  fill(g, 17, fe ? 10 : 9, fe ? 21 : 22, "L");                // bo cổ
  const [l0, l1, r0, r1] = fe ? [10, 12, 19, 21] : [9, 11, 20, 22];
  fill(g, toR, l0, l1, "L"); fill(g, toR, r0, r1, "L");
  [l0 + 1, r0 + 1].forEach((c) => put(g, toR, c, "Z"));       // gân bo
  put(g, 21, l1, "M"); put(g, 23, l1, "M");                   // khoá kéo
  return g;
}
function jkMangTo(fe) {           // 5 Măng tô dài
  const g = frame();
  jkPanels(g, fe, 38);
  put(g, 18, fe ? 12 : 11, "K"); put(g, 19, 12, "K");         // ve áo
  put(g, 18, fe ? 19 : 20, "K"); put(g, 19, 19, "K");
  const belt = fe ? 26 : 27;
  const [l0, l1, r0, r1] = fe ? [10, 12, 19, 21] : [9, 11, 20, 22];
  fill(g, belt, l0, l1, "L"); fill(g, belt, r0, r1, "L");     // đai eo
  fill(g, 39, l0, l1, "K"); fill(g, 39, r0, r1, "K");
  return g;
}
function jkJean(fe) {             // 6 Khoác jean (màu cố định denim)
  const g = frame();
  const toR = fe ? 26 : 27;
  jkPanels(g, fe, toR, "N", "n");
  const [l0, l1, r0, r1] = fe ? [10, 12, 19, 21] : [9, 11, 20, 22];
  P_(g, 20, l0, "nn"); P_(g, 20, r1 - 1, "nn");               // nắp túi ngực
  put(g, 21, l0 + 1, "Y"); put(g, 21, r1 - 1, "Y");           // nút đồng
  fill(g, toR, l0, l1, "n"); fill(g, toR, r0, r1, "n");
  return g;
}
function jkDa(fe) {               // 7 Khoác da (zip chéo kiểu biker)
  const g = frame();
  const toR = fe ? 27 : 28;
  jkPanels(g, fe, toR);
  put(g, 19, fe ? 12 : 11, "M"); put(g, 21, 12, "M"); put(g, 23, 13, "M"); // zip chéo
  put(g, 18, fe ? 11 : 10, "Z"); put(g, 20, fe ? 11 : 10, "Z"); put(g, 22, fe ? 11 : 10, "Z"); // bóng da
  fill(g, 17, fe ? 10 : 9, fe ? 21 : 22, "L");
  return g;
}
const JK_BUILDERS = [jkBlazer, jkGile, jkCardigan, jkHoodieKhoac, jkBomber, jkMangTo, jkJean, jkDa];
const JK_M = JK_BUILDERS.map((f) => f(false));
const JK_F = JK_BUILDERS.map((f) => f(true));

/* ---------------- 10 QUẦN/VÁY × 4 dáng chân × 2 giới ----------------
   pose: 0 stand · 1 walk1 · 2 walk2 · 3 sit. Quần ôm đúng chân nhờ
   legGeo (hình học dùng chung với body). Cạp tại hàng 31. ---------------- */
function waistBand(g, fe, C) { put(g, 31, 8, "K"); fill(g, 31, 9, 22, C); put(g, 31, 23, "K"); }
function pantsLong(g, pose, fe, C, Cd) {
  if (pose === 3) {                                          // NGỒI: đùi ngang + ống dọc
    const lapEnd = fe ? 34 : 36;
    for (let r = 31; r <= lapEnd; r++) { put(g, r, 8, "K"); fill(g, r, 9, fe ? 23 : 24, C); put(g, r, fe ? 24 : 25, "K"); }
    fill(g, lapEnd, 9, fe ? 23 : 24, Cd);
    const sc = fe ? [20, 23] : [20, 24];
    for (let r = lapEnd + 1; r <= 43; r++) {
      put(g, r, sc[0], "K"); fill(g, r, sc[0] + 1, sc[1] - 1, C); put(g, r, sc[1] - 1, Cd); put(g, r, sc[1], "K");
    }
    return;
  }
  waistBand(g, fe, C);
  legGeo(pose, fe).forEach(({ x0, x1, rEnd }) => {
    for (let r = 32; r <= rEnd; r++) { put(g, r, x0 - 1, "K"); fill(g, r, x0, x1, C); put(g, r, x1, Cd); put(g, r, x1 + 1, "K"); }
  });
}
function shorts(g, pose, fe, C, Cd) {
  if (pose === 3) {                                          // ngồi: che đùi, gối trần
    const lapEnd = fe ? 34 : 36;
    for (let r = 31; r <= lapEnd; r++) { put(g, r, 8, "K"); fill(g, r, 9, fe ? 23 : 24, C); put(g, r, fe ? 24 : 25, "K"); }
    fill(g, lapEnd, 9, fe ? 23 : 24, Cd);
    return;
  }
  waistBand(g, fe, C);
  legGeo(pose, fe).forEach(({ x0, x1 }) => {
    for (let r = 32; r <= 36; r++) { put(g, r, x0 - 1, "K"); fill(g, r, x0, x1, C); put(g, r, x1 + 1, "K"); }
    fill(g, 36, x0, x1, Cd);                                 // gấu
  });
}
function skirtB(g, pose, fe, kind) {
  const C = kind === "tennis" ? "W" : kind === "aline" ? "Q" : "P";
  const Cd = kind === "tennis" ? "w" : "p";
  if (pose === 3) {                                          // ngồi: phủ lòng đùi
    for (let r = 31; r <= 35; r++) { put(g, r, 7, "K"); fill(g, r, 8, 24, C); put(g, r, 25, "K"); }
    fill(g, 35, 9, 23, Cd);
    if (kind === "maxi") for (let r = 36; r <= 44; r++) { put(g, r, 7, "K"); fill(g, r, 8, 13, C); put(g, r, 13, Cd); put(g, r, 14, "K"); }
    if (kind === "tennis") for (let c = 9; c <= 23; c += 3) vln(g, c, 32, 34, "w");
    return;
  }
  const w0 = fe ? 30 : 31;                                   // cạp
  if (kind === "pencil") {
    put(g, w0, 7, "K"); fill(g, w0, 8, 23, C); put(g, w0, 24, "K");
    for (let r = w0 + 1; r <= w0 + 5; r++) { put(g, r, 7, "K"); fill(g, r, 8, 21, C); put(g, r, 22, Cd); put(g, r, 23, Cd); put(g, r, 24, "K"); }
    put(g, w0 + 6, 8, "K"); fill(g, w0 + 6, 9, 22, Cd); put(g, w0 + 6, 23, "K");
    fill(g, w0 + 7, 9, 22, "K");
  } else if (kind === "aline") {
    put(g, w0, 7, "K"); fill(g, w0, 8, 23, C); put(g, w0, 24, "K");
    for (let r = w0 + 1; r <= w0 + 6; r++) {
      const f2 = Math.min(r - w0, 3);
      put(g, r, 7 - f2, "K"); fill(g, r, 8 - f2, 23 + f2, C); put(g, r, 22 + f2, Cd); put(g, r, 23 + f2, Cd); put(g, r, 24 + f2, "K");
    }
    fill(g, w0 + 7, 5, 26, "K");
  } else if (kind === "maxi") {
    put(g, w0, 7, "K"); fill(g, w0, 8, 23, C); put(g, w0, 24, "K");
    for (let r = w0 + 1; r <= 44; r++) {
      const f2 = Math.min(((r - w0) / 4) | 0, 3);
      put(g, r, 7 - f2, "K"); fill(g, r, 8 - f2, 23 + f2, C); put(g, r, 23 + f2, Cd); put(g, r, 24 + f2, "K");
    }
    for (let c = 6; c <= 25; c += 3) put(g, 44, c, Cd);      // sóng gấu
    fill(g, 45, 4, 27, "K");
  } else {                                                   // tennis xếp ly
    put(g, w0, 7, "K"); fill(g, w0, 8, 23, "P"); put(g, w0, 24, "K"); // cạp navy
    for (let r = w0 + 1; r <= w0 + 5; r++) {
      const f2 = Math.min(r - w0, 2);
      put(g, r, 7 - f2, "K"); fill(g, r, 8 - f2, 23 + f2, C); put(g, r, 24 + f2, "K");
      for (let c = 9 - f2; c <= 23 + f2; c += 3) put(g, r, c, "w");  // nếp ly
    }
    for (let c = 6; c <= 25; c += 2) put(g, w0 + 6, c, "K"); // gấu răng cưa
  }
}
const BOTTOM_DEFS = [
  (g, p, fe) => pantsLong(g, p, fe, "P", "p"),   // 0 Quần âu
  (g, p, fe) => { pantsLong(g, p, fe, "N", "n"); if (p !== 3) put(g, 31, 15, "Y"); }, // 1 Jeans (nút đồng)
  (g, p, fe) => pantsLong(g, p, fe, "A", "a"),   // 2 Kaki
  (g, p, fe) => {                                 // 3 Jogger bo gấu
    pantsLong(g, p, fe, "X", "x");
    if (p !== 3) legGeo(p, fe).forEach(({ x0, x1, rEnd }) => fill(g, rEnd, x0, x1, "x"));
  },
  (g, p, fe) => shorts(g, p, fe, "N", "n"),      // 4 Short jeans
  (g, p, fe) => shorts(g, p, fe, "A", "a"),      // 5 Short kaki
  (g, p, fe) => skirtB(g, p, fe, "pencil"),      // 6 Váy bút chì
  (g, p, fe) => skirtB(g, p, fe, "aline"),       // 7 Váy chữ A
  (g, p, fe) => skirtB(g, p, fe, "maxi"),        // 8 Váy maxi
  (g, p, fe) => skirtB(g, p, fe, "tennis"),      // 9 Váy xếp ly
];
function buildBottoms(fe) {
  const out = [];
  for (const def of BOTTOM_DEFS)
    for (let pose = 0; pose < 4; pose++) { const g = frame(); def(g, pose, fe); out.push(g); }
  return out;
}
const BOTTOM_M = buildBottoms(false);
const BOTTOM_F = buildBottoms(true);

// alias tương thích script cũ (6 outfit cũ ~ top tương đương)
const OUTFIT_M = [TOP_M[0], TOP_M[6], TOP_M[6], TOP_M[8], TOP_M[7], TOP_M[10]];
const OUTFIT_F = [TOP_F[0], TOP_F[6], TOP_F[6], TOP_F[8], TOP_F[7], TOP_F[10]];

/* ================================================================
   30 KIỂU TÓC v7 — neo theo đầu nhỏ (da cột 10-21, đỉnh hàng 1,
   mắt hàng 7-9 PHẢI luôn hở). Tóc phủ rộng hơn đầu 1px (cột 8-23),
   kiểu dài tràn xuống vai (vai ở hàng 17).
   Hàng 0 chính diện · hàng 1 NHÌN NGHIÊNG PHẢI (dùng khi ngồi).
   ================================================================ */
function dome(g, lit = true) {    // vòm chuẩn hàng 0-5
  fill(g, 0, 10, 21, "K");
  P_(g, 1, 8, "KK"); fill(g, 1, 10, 21, "h"); P_(g, 1, 22, "KK");
  for (let r = 2; r <= 5; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "h"); put(g, r, 23, "K"); }
  if (lit) { fill(g, 1, 12, 17, "i"); fill(g, 2, 10, 14, "i"); }
  for (let r = 2; r <= 5; r++) { put(g, r, 21, "g"); put(g, r, 22, "g"); }
}
function sideburns(g, r1) {       // tóc mai hai bên
  for (let r = 6; r <= r1; r++) { put(g, r, 9, r === r1 ? "g" : "h"); put(g, r, 22, "g"); }
}
function backLong(g, r1, wob = false) { // tóc dài buông hai bên vai, tới hàng r1
  for (let r = 6; r <= r1; r++) {
    const w = wob ? (r % 4 < 2 ? 0 : 1) : 0;
    put(g, r, 7 - w, "K"); put(g, r, 8 - w, "h");
    put(g, r, 23 + w, "g"); put(g, r, 24 + w, "K");
  }
  put(g, r1 + 1, 8, "g"); put(g, r1 + 1, 23, "g");
}
function hair00() {               // Ngắn — mái lệch gọn
  const g = frame(); dome(g);
  put(g, 6, 8, "K"); fill(g, 6, 9, 13, "h"); put(g, 6, 14, "g"); fill(g, 6, 20, 22, "g"); put(g, 6, 23, "K");
  sideburns(g, 8);
  return g;
}
function hair01() {               // Vuốt ngược phồng
  const g = frame();
  fill(g, 0, 9, 22, "K");
  put(g, 1, 8, "K"); fill(g, 1, 9, 22, "h"); put(g, 1, 23, "K");
  for (let r = 2; r <= 4; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "h"); put(g, r, 23, "K"); }
  [11, 14, 17, 20].forEach((c) => { put(g, 1, c, "g"); put(g, 2, c, "g"); }); // vệt vuốt
  fill(g, 5, 9, 22, "g"); put(g, 5, 8, "K"); put(g, 5, 23, "K");
  sideburns(g, 7);
  return g;
}
function hair02() {               // Mái lật sang phải
  const g = frame(); dome(g);
  fill(g, 0, 16, 21, "K");
  put(g, 1, 15, "g"); fill(g, 2, 16, 20, "i");               // sóng lật
  put(g, 6, 8, "K"); fill(g, 6, 9, 11, "h"); fill(g, 6, 18, 22, "g"); put(g, 6, 23, "K");
  sideburns(g, 8);
  return g;
}
function hair03() {               // Bổ luống (rẽ ngôi giữa)
  const g = frame(); dome(g);
  vln(g, 15, 1, 4, "g"); vln(g, 16, 1, 4, "g");              // ngôi giữa
  for (let r = 6; r <= 8; r++) { put(g, r, 9, "h"); put(g, r, 10, "g"); put(g, r, 21, "g"); put(g, r, 22, "g"); }
  put(g, 9, 9, "g"); put(g, 9, 22, "g");
  return g;
}
function hair04() {               // Spiky
  const g = frame();
  [10, 13, 16, 19].forEach((c) => { put(g, 0, c, "K"); put(g, 0, c + 1, "K"); }); // gai so le
  put(g, 1, 8, "K"); fill(g, 1, 9, 22, "h"); put(g, 1, 23, "K");
  [10, 13, 16, 19].forEach((c) => put(g, 1, c, "i"));
  for (let r = 2; r <= 5; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "h"); put(g, r, 23, "K"); }
  for (let r = 2; r <= 5; r++) { put(g, r, 21, "g"); put(g, r, 22, "g"); }
  put(g, 6, 9, "g"); put(g, 6, 22, "g");
  return g;
}
function hair05() {               // Xoăn ngắn
  const g = frame(); dome(g, false);
  [[0, 10], [0, 14], [0, 18], [1, 12], [1, 16], [1, 20], [2, 9], [3, 22], [4, 9], [5, 22]]
    .forEach(([r, c]) => put(g, r, c, "g"));                 // lọn xoăn lấm tấm
  put(g, 6, 9, "h"); put(g, 6, 10, "g"); put(g, 6, 21, "g"); put(g, 6, 22, "g");
  sideburns(g, 8);
  return g;
}
function hair06() {               // Đầu đinh (buzz)
  const g = frame();
  fill(g, 0, 11, 20, "K");
  put(g, 1, 9, "K"); fill(g, 1, 10, 21, "g"); put(g, 1, 22, "K");
  put(g, 2, 9, "K"); fill(g, 2, 10, 21, "g"); put(g, 2, 22, "K");
  for (let c = 10; c <= 21; c += 2) put(g, 2, c, "h");       // chân tóc lởm chởm
  put(g, 3, 9, "g"); put(g, 3, 22, "g");
  return g;
}
function hair07() {               // Búi nam (man bun)
  const g = frame();
  P_(g, 0, 13, "KKKKK"); put(g, 1, 12, "K"); fill(g, 1, 13, 16, "h"); put(g, 1, 17, "K"); // búi
  put(g, 1, 13, "i");
  P_(g, 2, 8, "KK"); fill(g, 2, 10, 21, "h"); P_(g, 2, 22, "KK");
  for (let r = 3; r <= 5; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "h"); put(g, r, 23, "K"); }
  fill(g, 3, 10, 15, "i");
  for (let r = 3; r <= 5; r++) { put(g, r, 21, "g"); put(g, r, 22, "g"); }
  sideburns(g, 7);
  return g;
}
function hair08() {               // Wolf cut — tỉa lởm chởm + tóc gáy dài
  const g = frame(); dome(g, false);
  fill(g, 1, 11, 16, "i");
  put(g, 6, 8, "K"); fill(g, 6, 9, 12, "h"); put(g, 6, 13, "g"); fill(g, 6, 19, 22, "g"); put(g, 6, 23, "K");
  for (let r = 7; r <= 11; r++) {                            // lọn so le hai bên
    const w = r % 2;
    put(g, r, 8 + w, "h"); put(g, r, 9 + w, "g");
    put(g, r, 22 - w, "g"); put(g, r, 23 - w, "g");
  }
  P_(g, 12, 9, "gg"); P_(g, 12, 21, "gg");
  return g;
}
function hair09() {               // Mohawk
  const g = frame();
  for (let r = 0; r <= 4; r++) { put(g, r, 13, "K"); fill(g, r, 14, 17, "h"); put(g, r, 18, "K"); }
  fill(g, 0, 14, 17, "i"); put(g, 1, 14, "i");
  put(g, 2, 9, "K"); fill(g, 2, 10, 13, "g"); fill(g, 2, 18, 21, "g"); put(g, 2, 22, "K"); // hai bên cạo
  [[3, 11], [3, 19], [2, 12], [2, 20]].forEach(([r, c]) => put(g, r, c, "g"));
  return g;
}
function hair10() {               // Dài thẳng
  const g = frame(); dome(g);
  put(g, 6, 8, "K"); fill(g, 6, 9, 11, "h"); put(g, 6, 12, "g"); fill(g, 6, 20, 22, "g"); put(g, 6, 23, "K");
  backLong(g, 19);
  for (let r = 7; r <= 12; r++) put(g, r, 8, "i");           // ánh sáng lọn trái
  return g;
}
function hair11() {               // Dài gợn sóng
  const g = frame(); dome(g);
  put(g, 6, 8, "K"); fill(g, 6, 9, 11, "h"); fill(g, 6, 20, 22, "g"); put(g, 6, 23, "K");
  backLong(g, 19, true);
  [[8, 8], [11, 7], [14, 8], [17, 7]].forEach(([r, c]) => put(g, r, c, "i"));
  return g;
}
function hair12() {               // Bob ôm má
  const g = frame(); dome(g);
  for (let r = 6; r <= 10; r++) {                            // ôm hai má
    put(g, r, 7, "K"); put(g, r, 8, "h"); put(g, r, 9, "h");
    put(g, r, 22, "g"); put(g, r, 23, "g"); put(g, r, 24, "K");
  }
  P_(g, 11, 8, "hg"); P_(g, 11, 22, "gg");                   // bo tròn đuôi
  fill(g, 5, 9, 22, "h"); put(g, 5, 8, "K"); put(g, 5, 23, "K");
  put(g, 5, 21, "g"); put(g, 5, 22, "g");
  return g;
}
function hair13() {               // Lob mái thưa
  const g = frame(); dome(g);
  [11, 14, 17, 20].forEach((c) => put(g, 6, c, "h"));        // mái thưa sợi
  for (let r = 6; r <= 13; r++) {
    put(g, r, 7, "K"); put(g, r, 8, "h"); put(g, r, 9, "g");
    put(g, r, 22, "g"); put(g, r, 23, "g"); put(g, r, 24, "K");
  }
  P_(g, 14, 8, "gg"); P_(g, 14, 22, "gg");
  return g;
}
function hair14() {               // Búi cao
  const g = frame();
  P_(g, 0, 12, "KKKKKKK");
  put(g, 1, 11, "K"); put(g, 1, 12, "i"); fill(g, 1, 13, 17, "h"); put(g, 1, 18, "K"); // búi to
  P_(g, 2, 12, "YY");                                        // dây buộc
  P_(g, 2, 8, "KK"); fill(g, 2, 10, 21, "h"); P_(g, 2, 22, "KK");
  for (let r = 3; r <= 5; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "h"); put(g, r, 23, "K"); }
  fill(g, 3, 10, 14, "i");
  for (let r = 3; r <= 5; r++) { put(g, r, 21, "g"); put(g, r, 22, "g"); }
  sideburns(g, 7);
  return g;
}
function hair15() {               // Hai búi
  const g = frame(); dome(g);
  [[9, 10], [20, 21]].forEach(([c0, c1]) => {                // 2 búi tròn góc đầu
    put(g, 0, c0 - 1, "K"); P_(g, 0, c0, "hh"); put(g, 0, c1 + 1, "K");
    put(g, 1, c0 - 1, "K"); put(g, 1, c0, "i"); put(g, 1, c1, "h"); put(g, 1, c1 + 1, "K");
  });
  sideburns(g, 7);
  return g;
}
function hair16() {               // Đuôi ngựa
  const g = frame(); dome(g);
  P_(g, 1, 20, "YY");                                        // dây buộc
  for (let r = 2; r <= 13; r++) {                            // đuôi vắt bên phải
    const w = r >= 8 ? 1 : 0;
    put(g, r, 23 + w, "h"); put(g, r, 24 + w, "g"); put(g, r, 25 + w, "K");
  }
  P_(g, 14, 24, "gg");
  sideburns(g, 7);
  return g;
}
function hair17() {               // Đuôi lệch (side ponytail trái)
  const g = frame(); dome(g);
  P_(g, 4, 7, "YY");                                         // dây buộc thấp bên trái
  for (let r = 5; r <= 16; r++) {
    const w = r % 4 < 2 ? 0 : 1;
    put(g, r, 5 + w, "K"); put(g, r, 6 + w, "h"); put(g, r, 7 + w, "g");
  }
  P_(g, 17, 6, "gg");
  sideburns(g, 7);
  return g;
}
function hair18() {               // Tóc tết một bím sau vai phải
  const g = frame(); dome(g);
  sideburns(g, 7);
  for (let r = 6; r <= 17; r++) {                            // bím vặn thừng
    const w = r % 4 < 2 ? 0 : 1;
    put(g, r, 22 + w, "h"); put(g, r, 23 + w, r % 2 ? "g" : "h"); put(g, r, 24 + w, "g");
  }
  P_(g, 18, 23, "YY"); put(g, 19, 23, "g");
  return g;
}
function hair19() {               // Twin tails
  const g = frame(); dome(g);
  put(g, 1, 8, "Y"); put(g, 1, 23, "Y");                     // 2 dây buộc
  for (let r = 2; r <= 14; r++) {                            // 2 đuôi gợn
    const w = r % 4 < 2 ? 0 : 1;
    put(g, r, 5 + w, "K"); put(g, r, 6 + w, "h"); put(g, r, 7 + w, "g");
    put(g, r, 24 - w, "h"); put(g, r, 25 - w, "g"); put(g, r, 26 - w, "K");
  }
  P_(g, 15, 6, "gg"); P_(g, 15, 24, "gg");
  return g;
}
function hair20() {               // Hime cut
  const g = frame(); dome(g);
  fill(g, 5, 9, 22, "g");                                    // mép mái bằng
  for (let r = 6; r <= 9; r++) {                             // lọn má vuông
    put(g, r, 7, "K"); put(g, r, 8, "h");
    put(g, r, 23, "g"); put(g, r, 24, "K");
  }
  P_(g, 10, 8, "K"); P_(g, 10, 23, "K");                     // cắt phẳng
  for (let r = 6; r <= 18; r++) { put(g, r, 6, "h"); put(g, r, 25, "g"); } // tóc sau dài
  put(g, 19, 6, "g"); put(g, 19, 25, "g");
  return g;
}
function hair21() {               // Mái ngố (bowl)
  const g = frame();
  fill(g, 0, 10, 21, "K");
  P_(g, 1, 8, "KK"); fill(g, 1, 10, 21, "h"); P_(g, 1, 22, "KK");
  for (let r = 2; r <= 4; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "h"); put(g, r, 23, "K"); }
  put(g, 5, 8, "K"); fill(g, 5, 9, 22, "g"); put(g, 5, 23, "K"); // viền bát úp
  fill(g, 1, 12, 17, "i");
  put(g, 6, 9, "g"); put(g, 6, 22, "g");
  return g;
}
function hair22() {               // Bob xoăn phồng
  const g = frame(); dome(g, false);
  for (let r = 3; r <= 10; r++) {
    const b = r % 3 === 0 ? 1 : 0;                           // mép phồng nhấp nhô
    put(g, r, 7 - b, "K"); put(g, r, 8 - b, "h");
    put(g, r, 23 + b, "g"); put(g, r, 24 + b, "K");
  }
  P_(g, 11, 8, "gg"); P_(g, 11, 22, "gg");
  [[1, 11], [1, 16], [2, 20], [5, 9], [8, 8], [8, 23]].forEach(([r, c]) => put(g, r, c, "g"));
  fill(g, 1, 12, 15, "i");
  return g;
}
function hair23() {               // Dài xoăn đuôi cuộn
  const g = frame(); dome(g);
  backLong(g, 15);
  for (let r = 16; r <= 20; r++) {                           // đuôi cuộn sóng
    const w = r % 2;
    put(g, r, 7 + w, "h"); put(g, r, 8 + w, "g");
    put(g, r, 23 - w, "g"); put(g, r, 24 - w, "h");
  }
  P_(g, 21, 8, "gg"); P_(g, 21, 22, "gg");
  for (let r = 7; r <= 11; r++) put(g, r, 8, "i");
  return g;
}
function hair24() {               // Half-bun
  const g = frame(); dome(g);
  put(g, 1, 12, "K"); put(g, 1, 13, "i"); fill(g, 1, 14, 16, "h"); put(g, 1, 17, "K"); // búi nhỏ
  P_(g, 0, 14, "YY");
  for (let r = 6; r <= 12; r++) {                            // xoã ngang vai
    put(g, r, 7, "K"); put(g, r, 8, "h");
    put(g, r, 23, "g"); put(g, r, 24, "K");
  }
  P_(g, 13, 8, "hg"); P_(g, 13, 22, "gg");
  return g;
}
function hair25() {               // Tết hai bên
  const g = frame(); dome(g);
  for (let r = 5; r <= 15; r++) {                            // 2 bím vặn thừng trước vai
    const w = r % 4 < 2 ? 0 : 1;
    put(g, r, 7 + w, "h"); put(g, r, 8 + w, r % 2 ? "g" : "h");
    put(g, r, 22 - w, r % 2 ? "h" : "g"); put(g, r, 23 - w, "h");
  }
  P_(g, 16, 7, "YY"); P_(g, 16, 22, "YY");
  put(g, 17, 8, "g"); put(g, 17, 22, "g");
  return g;
}
function hair26() {               // Dreadlocks ngắn
  const g = frame(); dome(g, false);
  for (let c = 9; c <= 21; c += 3) {                         // lọn dọc
    vln(g, c, 0, 4, c % 2 ? "g" : "h");
    put(g, 5 + (c % 3), c, "g");
  }
  put(g, 7, 9, "g"); put(g, 7, 22, "h"); put(g, 8, 22, "g");
  return g;
}
function hair27() {               // Side-shave: trái cạo, phải lệch dài
  const g = frame();
  fill(g, 0, 11, 20, "K");
  P_(g, 1, 9, "K"); fill(g, 1, 10, 21, "h"); put(g, 1, 22, "K");
  fill(g, 1, 10, 13, "g");                                   // bên trái cạo (tông tối)
  put(g, 2, 9, "K"); fill(g, 2, 10, 13, "g"); fill(g, 2, 14, 21, "h"); put(g, 2, 22, "K");
  [[2, 11], [2, 13]].forEach(([r, c]) => put(g, r, c, "d")); // da ánh qua phần cạo
  put(g, 3, 9, "K"); fill(g, 3, 10, 22, "h"); put(g, 3, 23, "K"); // mái lệch đổ phải
  put(g, 4, 11, "g"); fill(g, 4, 12, 22, "h"); put(g, 4, 23, "K");
  for (let r = 5; r <= 11; r++) { put(g, r, 22, "h"); put(g, r, 23, "g"); put(g, r, 24, "K"); }
  P_(g, 12, 22, "gg");
  fill(g, 1, 15, 19, "i");
  return g;
}
function hair28() {               // Curtain rẽ giữa, lọn ôm má
  const g = frame(); dome(g);
  vln(g, 15, 0, 4, "g"); vln(g, 16, 0, 4, "g");              // ngôi giữa
  for (let r = 5; r <= 9; r++) {
    put(g, r, 8, "K"); put(g, r, 9, "h"); put(g, r, 10, "g");
    put(g, r, 21, "g"); put(g, r, 22, "g"); put(g, r, 23, "K");
  }
  put(g, 10, 9, "g"); put(g, 10, 22, "g");
  return g;
}
function hair29() {               // Afro to tròn
  const g = frame();
  fill(g, 0, 9, 22, "K");
  put(g, 1, 7, "K"); P_(g, 1, 8, "h"); fill(g, 1, 9, 22, "h"); put(g, 1, 23, "h"); put(g, 1, 24, "K");
  for (let r = 2; r <= 5; r++) { put(g, r, 6, "K"); fill(g, r, 7, 24, "h"); put(g, r, 25, "K"); }
  put(g, 6, 7, "K"); fill(g, 6, 8, 11, "h"); put(g, 6, 12, "g"); fill(g, 6, 19, 23, "g"); put(g, 6, 24, "K");
  P_(g, 7, 8, "hg"); P_(g, 7, 21, "gg");
  [[1, 10], [1, 15], [1, 20], [3, 8], [3, 13], [3, 18], [3, 23], [5, 10], [5, 16], [5, 22], [6, 15]]
    .forEach(([r, c]) => put(g, r, c, "g"));
  fill(g, 1, 12, 16, "i");
  return g;
}
const HAIR_FRAMES = [hair00(), hair01(), hair02(), hair03(), hair04(), hair05(), hair06(), hair07(),
                     hair08(), hair09(), hair10(), hair11(), hair12(), hair13(), hair14(), hair15(),
                     hair16(), hair17(), hair18(), hair19(), hair20(), hair21(), hair22(), hair23(),
                     hair24(), hair25(), hair26(), hair27(), hair28(), hair29()];

/* ================================================================
   TÓC NHÌN NGHIÊNG PHẢI (hàng 2 của hair-sheet) — dùng khi NGỒI.
   Đầu nghiêng: sau gáy cột 8-10, mũi nhô cột 22-23, mắt cột 17-19.
   ================================================================ */
function sideCap(g, o = {}) {
  const frontTip = o.frontTip != null ? o.frontTip : 21;  // hàng 4 phủ tới cột này
  const backRow = o.backRow != null ? o.backRow : 9;      // sau gáy phủ tới hàng này
  const lit = o.lit !== false;
  fill(g, 0, 10, 20, "K");
  P_(g, 1, 8, "KK"); fill(g, 1, 10, 20, "h"); put(g, 1, 21, "K");
  for (let r = 2; r <= 3; r++) { put(g, r, 8, "K"); fill(g, r, 9, 21, "h"); put(g, r, 22, "K"); }
  put(g, 4, 8, "K"); fill(g, 4, 9, Math.min(frontTip, 21), "h");
  if (frontTip <= 20) put(g, 4, frontTip + 1, "g");
  put(g, 5, 8, "K"); fill(g, 5, 9, 12, "h"); put(g, 5, 13, "g");
  for (let r = 6; r <= backRow; r++) { put(g, r, 7, "K"); put(g, r, 8, "h"); put(g, r, 9, "g"); }
  put(g, backRow + 1, 8, "g");
  if (lit) fill(g, 1, 12, 16, "i");
}
function sHair(fn) { const g = frame(); fn(g); return g; }
const HAIR_SIDE = [
  /* 0 Ngắn */ sHair((g) => { sideCap(g, { backRow: 9 }); put(g, 4, 22, "g"); }),
  /* 1 Vuốt ngược */ sHair((g) => {
    fill(g, 0, 9, 19, "K");
    put(g, 1, 8, "K"); fill(g, 1, 9, 20, "h"); put(g, 1, 21, "K");
    sideCap(g, { frontTip: 19 });
    [11, 14, 17].forEach((c) => put(g, 1, c, "g"));
  }),
  /* 2 Mái lật */ sHair((g) => {
    sideCap(g);
    fill(g, 0, 15, 20, "K");
    put(g, 1, 14, "g"); fill(g, 1, 15, 20, "h"); put(g, 1, 21, "K");
  }),
  /* 3 Bổ luống */ sHair((g) => {
    sideCap(g, { backRow: 10 });
    vln(g, 14, 0, 3, "g");                                   // ngôi
    put(g, 5, 20, "h"); put(g, 6, 20, "g"); put(g, 6, 21, "g");
  }),
  /* 4 Spiky */ sHair((g) => {
    sideCap(g, { lit: false });
    [10, 13, 16, 19].forEach((c, i) => { if (i % 2 === 0) { put(g, 0, c, "h"); put(g, 0, c + 1, "g"); } });
  }),
  /* 5 Xoăn ngắn */ sHair((g) => {
    sideCap(g, { lit: false, backRow: 10 });
    [[0, 11], [0, 15], [0, 19], [1, 13], [1, 17], [3, 8], [5, 8]].forEach(([r, c]) => put(g, r, c, "g"));
  }),
  /* 6 Đầu đinh */ sHair((g) => {
    fill(g, 0, 11, 19, "K");
    put(g, 1, 9, "K"); fill(g, 1, 10, 20, "g"); put(g, 1, 21, "K");
    put(g, 2, 9, "K"); fill(g, 2, 10, 20, "g"); put(g, 2, 21, "K");
    for (let c = 10; c <= 20; c += 2) put(g, 2, c, "h");
  }),
  /* 7 Búi nam */ sHair((g) => {
    sideCap(g, { backRow: 8 });
    P_(g, 0, 9, "KKKK"); put(g, 1, 8, "K"); put(g, 1, 9, "i"); P_(g, 1, 10, "hh"); put(g, 1, 12, "K"); // búi sau đầu
  }),
  /* 8 Wolf cut */ sHair((g) => {
    sideCap(g, { lit: false, backRow: 11 });
    for (let r = 7; r <= 11; r++) { const w = r % 2; put(g, r, 8 + w, "h"); put(g, r, 9 + w, "g"); }
    P_(g, 12, 9, "gg");
    put(g, 5, 20, "g");
  }),
  /* 9 Mohawk */ sHair((g) => {
    for (let c = 10; c <= 20; c++) { put(g, 0, c, "K"); }
    for (let r = 1; r <= 3; r++) { put(g, r, 9, "K"); fill(g, r, 10, 20, "h"); put(g, r, 21, "K"); }
    fill(g, 1, 11, 15, "i");
    put(g, 4, 10, "g"); put(g, 4, 19, "g");                  // hai bên cạo
  }),
  /* 10 Dài thẳng */ sHair((g) => {
    sideCap(g, { backRow: 7 });
    for (let r = 6; r <= 18; r++) { put(g, r, 6, "K"); put(g, r, 7, "h"); put(g, r, 8, "h"); put(g, r, 9, "g"); }
    P_(g, 19, 7, "gg");
    for (let r = 8; r <= 12; r++) put(g, r, 7, "i");
    put(g, 4, 22, "g");
  }),
  /* 11 Dài gợn sóng */ sHair((g) => {
    sideCap(g, { backRow: 7 });
    for (let r = 6; r <= 18; r++) {
      const w = r % 4 < 2 ? 0 : 1;
      put(g, r, 6 + w, "K"); put(g, r, 7 + w, "h"); put(g, r, 8 + w, "g");
    }
    P_(g, 19, 7, "gg");
    put(g, 4, 22, "g");
  }),
  /* 12 Bob */ sHair((g) => {
    sideCap(g, { backRow: 10, frontTip: 21 });
    for (let r = 6; r <= 9; r++) { put(g, r, 20, "h"); put(g, r, 21, "h"); put(g, r, 22, "g"); } // ôm má
    P_(g, 10, 20, "gg");
    P_(g, 10, 8, "gg");
  }),
  /* 13 Lob mái thưa */ sHair((g) => {
    sideCap(g, { backRow: 12 });
    [17, 19, 21].forEach((c) => put(g, 5, c, "h"));          // mái thưa
    for (let r = 7; r <= 12; r++) { put(g, r, 7, "K"); put(g, r, 8, "h"); put(g, r, 9, "g"); }
    P_(g, 13, 8, "gg");
  }),
  /* 14 Búi cao */ sHair((g) => {
    sideCap(g, { backRow: 8 });
    P_(g, 0, 10, "KKKKK");
    put(g, 1, 9, "K"); put(g, 1, 10, "i"); fill(g, 1, 11, 13, "h"); put(g, 1, 14, "K");
    P_(g, 2, 11, "YY");
  }),
  /* 15 Hai búi */ sHair((g) => {
    sideCap(g, { backRow: 8 });
    put(g, 0, 9, "K"); P_(g, 0, 10, "hh"); put(g, 0, 12, "K"); // búi gần
    put(g, 1, 10, "i");
    put(g, 1, 18, "g");                                      // búi xa thấp thoáng
  }),
  /* 16 Đuôi ngựa */ sHair((g) => {
    sideCap(g, { backRow: 7 });
    P_(g, 2, 8, "YY");                                       // dây buộc sau đầu
    for (let r = 3; r <= 13; r++) {
      const w = r >= 9 ? 1 : 0;
      put(g, r, 5 + w, "K"); put(g, r, 6 + w, "h"); put(g, r, 7 + w, "g");
    }
    P_(g, 14, 6, "gg");
  }),
  /* 17 Đuôi lệch */ sHair((g) => {
    sideCap(g, { backRow: 8 });
    P_(g, 4, 6, "YY");
    for (let r = 5; r <= 15; r++) {
      const w = r % 4 < 2 ? 0 : 1;
      put(g, r, 4 + w, "K"); put(g, r, 5 + w, "h"); put(g, r, 6 + w, "g");
    }
    P_(g, 16, 5, "gg");
  }),
  /* 18 Tóc tết */ sHair((g) => {
    sideCap(g, { backRow: 8 });
    for (let r = 6; r <= 16; r++) {
      const w = r % 4 < 2 ? 0 : 1;
      put(g, r, 5 + w, "h"); put(g, r, 6 + w, r % 2 ? "g" : "h"); put(g, r, 7 + w, "g");
    }
    P_(g, 17, 6, "YY"); put(g, 18, 6, "g");
  }),
  /* 19 Twin tails */ sHair((g) => {
    sideCap(g, { backRow: 8 });
    put(g, 1, 7, "Y");
    for (let r = 2; r <= 13; r++) {
      const w = r % 4 < 2 ? 0 : 1;
      put(g, r, 4 + w, "K"); put(g, r, 5 + w, "h"); put(g, r, 6 + w, "g");
    }
    P_(g, 14, 5, "gg");
    put(g, 1, 19, "g");                                      // đuôi xa thấp thoáng
  }),
  /* 20 Hime */ sHair((g) => {
    sideCap(g, { backRow: 7, frontTip: 21 });
    fill(g, 5, 9, 20, "g");
    for (let r = 5; r <= 9; r++) { put(g, r, 20, "h"); put(g, r, 21, "h"); put(g, r, 22, "g"); } // lọn má
    P_(g, 10, 20, "KKK");
    for (let r = 6; r <= 18; r++) { put(g, r, 6, "K"); put(g, r, 7, "h"); put(g, r, 8, "g"); }   // tóc sau dài
    P_(g, 19, 7, "gg");
  }),
  /* 21 Bowl */ sHair((g) => {
    sideCap(g, { backRow: 8, frontTip: 21 });
    put(g, 5, 8, "K"); fill(g, 5, 9, 20, "g"); put(g, 5, 21, "K");
  }),
  /* 22 Bob xoăn */ sHair((g) => {
    sideCap(g, { backRow: 10, lit: false });
    for (let r = 4; r <= 10; r++) { const b = r % 3 === 0 ? 1 : 0; put(g, r, 7 - b, "K"); put(g, r, 8 - b, "h"); put(g, r, 9, "g"); }
    P_(g, 11, 8, "gg");
    [[1, 12], [1, 17], [4, 20], [8, 8]].forEach(([r, c]) => put(g, r, c, "g"));
    put(g, 4, 22, "g");
  }),
  /* 23 Dài xoăn */ sHair((g) => {
    sideCap(g, { backRow: 7 });
    for (let r = 6; r <= 15; r++) { put(g, r, 6, "K"); put(g, r, 7, "h"); put(g, r, 8, "g"); }
    for (let r = 16; r <= 20; r++) { const w = r % 2; put(g, r, 7 + w, "h"); put(g, r, 8 + w, "g"); }
    P_(g, 21, 8, "gg");
    for (let r = 8; r <= 12; r++) put(g, r, 7, "i");
    put(g, 4, 22, "g");
  }),
  /* 24 Half-bun */ sHair((g) => {
    sideCap(g, { backRow: 7 });
    P_(g, 0, 9, "KKKK");
    put(g, 1, 8, "K"); put(g, 1, 9, "i"); P_(g, 1, 10, "hh"); put(g, 1, 12, "K");
    P_(g, 0, 10, "YY");
    for (let r = 6; r <= 12; r++) { put(g, r, 6, "K"); put(g, r, 7, "h"); put(g, r, 8, "g"); }
    P_(g, 13, 7, "gg");
  }),
  /* 25 Tết hai bên */ sHair((g) => {
    sideCap(g, { backRow: 8 });
    for (let r = 6; r <= 15; r++) {                          // bím buông sau gáy
      const w = r % 4 < 2 ? 0 : 1;
      put(g, r, 5 + w, "h"); put(g, r, 6 + w, r % 2 ? "g" : "h"); put(g, r, 7 + w, "g");
    }
    P_(g, 16, 6, "YY"); put(g, 17, 6, "g");
  }),
  /* 26 Dreads */ sHair((g) => {
    sideCap(g, { backRow: 9, lit: false });
    for (let c = 10; c <= 20; c += 3) { vln(g, c, 0, 3, c % 2 ? "g" : "h"); put(g, 4 + (c % 3), c, "g"); }
    put(g, 10, 8, "g");
  }),
  /* 27 Side-shave */ sHair((g) => {
    sideCap(g, { backRow: 6, frontTip: 21 });
    fill(g, 2, 10, 14, "g");                                 // phần cạo phía sau
    put(g, 2, 12, "d");
    for (let r = 4; r <= 11; r++) { put(g, r, 20, "h"); put(g, r, 21, "h"); put(g, r, 22, "g"); } // lọn dài đổ trước
    P_(g, 12, 20, "gg");
  }),
  /* 28 Curtain */ sHair((g) => {
    sideCap(g, { backRow: 9 });
    vln(g, 14, 0, 3, "g");
    for (let r = 4; r <= 9; r++) { put(g, r, 20, "h"); put(g, r, 21, "g"); put(g, r, 22, "g"); }
    put(g, 10, 21, "g");
  }),
  /* 29 Afro */ sHair((g) => {
    fill(g, 0, 8, 21, "K");
    put(g, 1, 6, "K"); fill(g, 1, 7, 22, "h"); put(g, 1, 23, "K");
    for (let r = 2; r <= 5; r++) { put(g, r, 5, "K"); fill(g, r, 6, 23, "h"); put(g, r, 24, "K"); }
    put(g, 6, 6, "K"); fill(g, 6, 7, 11, "h"); put(g, 6, 12, "g");
    P_(g, 7, 7, "hgg");
    [[1, 9], [1, 14], [1, 19], [3, 7], [3, 12], [3, 17], [3, 22], [5, 9], [5, 15], [5, 21]]
      .forEach(([r, c]) => put(g, r, c, "g"));
    fill(g, 1, 11, 15, "i");
  }),
];

/* ================================================================
   8 KHUÔN MẶT v7 — 4 chính diện + 4 nghiêng phải (KHÔNG nhuộm).
   Đầu nhỏ: mắt hàng 7-9 (trái cột 12-13, phải 18-19), miệng 11-12.
   Nghiêng phải: MỘT mắt gần mũi (cột 18-19), miệng cột 20-21.
   ================================================================ */
function eyeAt(g, r, c) {
  for (let rr = r; rr <= r + 2; rr++) { put(g, rr, c, "K"); put(g, rr, c + 1, "K"); }
}
function eyesFront(g) { eyeAt(g, 7, 12); eyeAt(g, 7, 18); }
function faceFocus() {
  const g = frame(); eyesFront(g);
  P_(g, 11, 15, "oo");                                      // miệng mảnh kín đáo
  return g;
}
function faceHappy() {
  const g = frame(); eyesFront(g);
  P_(g, 10, 10, "CC"); P_(g, 10, 20, "CC");
  P_(g, 11, 15, "RR"); P_(g, 12, 15, "rr");                 // miệng mở nhỏ
  return g;
}
function faceTired() {
  const g = frame();
  P_(g, 8, 12, "KK"); P_(g, 8, 18, "KK");                   // mí sụp
  P_(g, 9, 12, "KK"); P_(g, 9, 18, "KK");
  P_(g, 10, 12, "ee"); P_(g, 10, 18, "ee");                 // quầng mắt
  P_(g, 11, 15, "KK");
  put(g, 4, 22, "9"); put(g, 5, 22, "9");                   // giọt mồ hôi
  return g;
}
function faceSneaky() {
  const g = frame();
  P_(g, 8, 12, "KK"); P_(g, 8, 18, "KK");                   // mắt lim dim
  P_(g, 9, 12, "KK"); P_(g, 9, 18, "KK");
  P_(g, 11, 17, "RR"); put(g, 10, 19, "R");                 // cười mỉm lệch
  return g;
}
function faceFocusR() {
  const g = frame(); eyeAt(g, 7, 18);
  P_(g, 11, 20, "oo");
  return g;
}
function faceHappyR() {
  const g = frame(); eyeAt(g, 7, 18);
  P_(g, 10, 15, "CC");
  P_(g, 11, 20, "RR"); put(g, 12, 20, "r");
  return g;
}
function faceTiredR() {
  const g = frame();
  P_(g, 8, 18, "KK"); P_(g, 9, 18, "KK");
  P_(g, 10, 18, "ee");
  P_(g, 11, 20, "KK");
  put(g, 4, 11, "9"); put(g, 5, 11, "9");
  return g;
}
function faceSneakyR() {
  const g = frame();
  P_(g, 8, 18, "KK"); P_(g, 9, 18, "KK");
  P_(g, 11, 20, "RR"); put(g, 10, 21, "R");
  return g;
}
const FACE_FRAMES = [faceFocus(), faceHappy(), faceTired(), faceSneaky(),
                     faceFocusR(), faceHappyR(), faceTiredR(), faceSneakyR()];

/* --- MẶT NỮ (hàng 2 của face-sheet) — kiểu avatar pixel cute:
       mắt to 3×3 đặc + lông mi, má hồng thường trực, miệng cười "‿" --- */
function femEyes(g, c1, c2) {
  for (let r = 7; r <= 9; r++) {
    fill(g, r, c1, c1 + 2, "K");
    fill(g, r, c2, c2 + 2, "K");
  }
  put(g, 6, c1, "K"); put(g, 6, c2 + 2, "K");               // lông mi
}
function femBlush(g, c1, c2) {
  P_(g, 10, c1, "CC"); P_(g, 10, c2, "CC");
}
function femSmile(g, c) {         // miệng cười "‿"
  put(g, 11, c, "o"); put(g, 11, c + 3, "o");
  put(g, 12, c + 1, "o"); put(g, 12, c + 2, "o");
}
function femFocus() {
  const g = frame(); femEyes(g, 11, 18); femBlush(g, 10, 20); femSmile(g, 14);
  return g;
}
function femHappy() {
  const g = frame(); femEyes(g, 11, 18); femBlush(g, 10, 20);
  fill(g, 11, 14, 17, "R"); P_(g, 12, 15, "rr");            // cười mở
  return g;
}
function femTired() {
  const g = frame();
  fill(g, 8, 11, 13, "K"); fill(g, 8, 18, 20, "K");         // mí sụp
  fill(g, 9, 11, 13, "K"); fill(g, 9, 18, 20, "K");
  P_(g, 10, 11, "ee"); P_(g, 10, 19, "ee");
  P_(g, 11, 15, "KK");
  put(g, 4, 22, "9"); put(g, 5, 22, "9");
  return g;
}
function femSneaky() {
  const g = frame();
  fill(g, 8, 11, 13, "K"); fill(g, 8, 18, 20, "K");
  fill(g, 9, 12, 13, "K"); fill(g, 9, 18, 19, "K");
  femBlush(g, 10, 20);
  P_(g, 11, 17, "RR"); put(g, 10, 19, "R");
  return g;
}
function femFocusR() {
  const g = frame(); femEyeR(g); femBlush(g, 15, 15); femSmile(g, 18);
  return g;
}
function femEyeR(g) {             // một mắt to nhìn nghiêng
  for (let r = 7; r <= 9; r++) fill(g, r, 17, 19, "K");
  put(g, 6, 19, "K");                                       // lông mi
}
function femHappyR() {
  const g = frame(); femEyeR(g); P_(g, 10, 15, "CC");
  fill(g, 11, 19, 21, "R"); put(g, 12, 20, "r");
  return g;
}
function femTiredR() {
  const g = frame();
  fill(g, 8, 17, 19, "K"); fill(g, 9, 17, 19, "K");
  P_(g, 10, 17, "ee");
  P_(g, 11, 20, "KK");
  put(g, 4, 11, "9"); put(g, 5, 11, "9");
  return g;
}
function femSneakyR() {
  const g = frame();
  fill(g, 8, 17, 19, "K"); fill(g, 9, 18, 19, "K");
  P_(g, 10, 15, "CC");
  P_(g, 11, 20, "RR"); put(g, 10, 21, "R");
  return g;
}
const FACE_F = [femFocus(), femHappy(), femTired(), femSneaky(),
                femFocusR(), femHappyR(), femTiredR(), femSneakyR()];

/* ================================================================
   30 PHỤ KIỆN v7 — acc-sheet ĐƯỢC nhuộm cờ tóc (râu/ria theo màu tóc).
   Neo đầu nhỏ: mắt hàng 7-9 · tai cột 8/23 hàng 6-8 · cổ 15-16 · ngực từ 18.
   Kính (0-3, 25) + ria (18) + khẩu trang (22) tự dịch +3 khi ngồi nghiêng (code).
   ================================================================ */
function glassesBox(g, dark) {
  fill(g, 7, 9, 22, "K");                                   // gọng trên + cầu kính
  put(g, 7, 8, "K"); put(g, 7, 23, "K");                    // gọng cài tai
  for (let r = 8; r <= 9; r++) { put(g, r, 10, "K"); put(g, r, 14, "K"); put(g, r, 17, "K"); put(g, r, 21, "K"); }
  fill(g, 10, 10, 14, "K"); fill(g, 10, 17, 21, "K");
  if (dark) {
    for (let r = 8; r <= 9; r++) { fill(g, r, 11, 13, "D"); fill(g, r, 18, 20, "D"); }
    put(g, 8, 11, "w"); put(g, 8, 18, "w");
  } else { put(g, 9, 13, "w"); put(g, 9, 20, "w"); }
}
function acc00() { const g = frame(); glassesBox(g, false); return g; }       // kính vuông
function acc01() {                // kính tròn
  const g = frame();
  P_(g, 6, 11, "KKK"); P_(g, 6, 18, "KKK");
  put(g, 7, 8, "K"); put(g, 7, 9, "K"); put(g, 7, 22, "K"); put(g, 7, 23, "K");
  for (let r = 7; r <= 9; r++) { put(g, r, 10, "K"); put(g, r, 14, "K"); put(g, r, 17, "K"); put(g, r, 21, "K"); }
  P_(g, 7, 15, "KK");
  P_(g, 10, 11, "KKK"); P_(g, 10, 18, "KKK");
  put(g, 9, 13, "w"); put(g, 9, 20, "w");
  return g;
}
function acc02() { const g = frame(); glassesBox(g, true); return g; }        // kính râm
function acc03() {                // kính mắt mèo gọng đỏ
  const g = frame();
  fill(g, 7, 9, 22, "R");
  put(g, 6, 9, "R"); put(g, 6, 14, "R"); put(g, 6, 17, "R"); put(g, 6, 22, "R"); // cánh mèo
  put(g, 7, 8, "R"); put(g, 7, 23, "R");
  for (let r = 8; r <= 9; r++) { put(g, r, 10, "R"); put(g, r, 14, "R"); put(g, r, 17, "R"); put(g, r, 21, "R"); }
  fill(g, 10, 10, 14, "R"); fill(g, 10, 17, 21, "R");
  return g;
}
function acc04() {                // tai nghe chụp
  const g = frame();
  fill(g, 0, 12, 19, "K");                                  // vòng chụp
  P_(g, 1, 10, "KK"); P_(g, 1, 20, "KK");
  put(g, 2, 9, "K"); put(g, 2, 22, "K");
  for (let r = 3; r <= 5; r++) { put(g, r, 8, "K"); put(g, r, 23, "K"); }
  for (let r = 6; r <= 9; r++) {                            // 2 củ tai
    put(g, r, 6, "K"); put(g, r, 7, "M"); put(g, r, 8, "m");
    put(g, r, 23, "m"); put(g, r, 24, "M"); put(g, r, 25, "K");
  }
  put(g, 7, 7, "w"); put(g, 7, 24, "w");
  fill(g, 10, 6, 8, "K"); fill(g, 10, 23, 25, "K");
  return g;
}
function acc05() {                // AirPods
  const g = frame();
  put(g, 8, 8, "W"); put(g, 9, 8, "W"); put(g, 10, 8, "w");
  put(g, 8, 23, "W"); put(g, 9, 23, "W"); put(g, 10, 23, "w");
  return g;
}
function acc06() {                // khăn quàng đỏ
  const g = frame();
  put(g, 15, 12, "K"); fill(g, 15, 13, 18, "R"); put(g, 15, 19, "K");
  put(g, 16, 12, "K"); fill(g, 16, 13, 18, "R"); put(g, 16, 19, "K");
  put(g, 16, 14, "r"); put(g, 16, 17, "r");
  for (let r = 17; r <= 20; r++) { put(g, r, 17, "R"); put(g, r, 18, "r"); } // đuôi khăn
  put(g, 21, 17, "r");
  return g;
}
function acc07() {                // khăn len teal
  const g = frame();
  put(g, 14, 12, "K"); fill(g, 14, 13, 18, "T"); put(g, 14, 19, "K");
  put(g, 15, 11, "K"); fill(g, 15, 12, 19, "T"); put(g, 15, 20, "K");
  put(g, 16, 11, "K"); fill(g, 16, 12, 19, "q"); put(g, 16, 20, "K");
  [13, 16].forEach((c) => { put(g, 14, c, "q"); put(g, 15, c + 1, "q"); });
  for (let r = 17; r <= 19; r++) { put(g, r, 12, "T"); put(g, r, 13, "q"); } // đuôi rủ
  put(g, 20, 12, "q");
  return g;
}
function acc08() {                // nơ bướm
  const g = frame();
  P_(g, 17, 12, "RR"); P_(g, 17, 18, "RR");
  P_(g, 18, 12, "rR"); P_(g, 18, 18, "Rr");
  P_(g, 17, 15, "rr"); P_(g, 18, 15, "rr");
  return g;
}
function acc09() {                // thẻ nhân viên
  const g = frame();
  put(g, 17, 13, "w"); put(g, 18, 14, "w"); put(g, 17, 18, "w"); put(g, 18, 17, "w"); // dây
  put(g, 19, 15, "w"); put(g, 19, 16, "w");
  put(g, 20, 14, "K"); fill(g, 20, 15, 16, "W"); put(g, 20, 17, "K");                 // thẻ
  put(g, 21, 14, "K"); put(g, 21, 15, "9"); put(g, 21, 16, "W"); put(g, 21, 17, "K");
  put(g, 22, 14, "K"); fill(g, 22, 15, 16, "w"); put(g, 22, 17, "K");
  fill(g, 23, 14, 17, "K");
  return g;
}
function acc10() {                // beret đỏ lệch
  const g = frame();
  put(g, 0, 15, "K"); put(g, 0, 16, "K");                   // cuống
  put(g, 1, 9, "K"); fill(g, 1, 10, 20, "R"); put(g, 1, 21, "K");
  put(g, 2, 8, "K"); fill(g, 2, 9, 19, "R"); put(g, 2, 20, "r"); put(g, 2, 21, "r"); put(g, 2, 22, "K");
  put(g, 3, 9, "K"); fill(g, 3, 10, 13, "r"); put(g, 3, 14, "K");  // vành lệch trái
  fill(g, 1, 11, 14, "W");
  return g;
}
function acc11() {                // mũ len
  const g = frame();
  P_(g, 0, 14, "ww"); put(g, 0, 13, "K"); put(g, 0, 16, "K"); // bông trắng
  put(g, 1, 9, "K"); fill(g, 1, 10, 21, "M"); put(g, 1, 22, "K");
  put(g, 2, 8, "K"); fill(g, 2, 9, 22, "M"); put(g, 2, 23, "K");
  put(g, 3, 8, "K"); fill(g, 3, 9, 22, "m"); put(g, 3, 23, "K"); // vành gập
  put(g, 4, 8, "K"); fill(g, 4, 9, 22, "m"); put(g, 4, 23, "K");
  [11, 14, 17, 20].forEach((c) => put(g, 2, c, "m"));
  return g;
}
function acc12() {                // băng đô
  const g = frame();
  put(g, 2, 8, "K"); fill(g, 2, 9, 22, "R"); put(g, 2, 23, "K");
  put(g, 2, 11, "r"); put(g, 2, 16, "r"); put(g, 2, 20, "r");
  return g;
}
function acc13() {                // nơ cài tóc
  const g = frame();
  P_(g, 2, 17, "RR"); P_(g, 2, 20, "RR");
  P_(g, 3, 17, "rR"); P_(g, 3, 20, "Rr");
  put(g, 2, 19, "r"); put(g, 3, 19, "r");
  return g;
}
function acc14() {                // hoa cài
  const g = frame();
  put(g, 2, 19, "W"); put(g, 2, 21, "W");
  put(g, 3, 20, "Y");
  put(g, 4, 19, "W"); put(g, 4, 21, "W");
  put(g, 3, 19, "W"); put(g, 3, 21, "W");
  return g;
}
function acc15() {                // khuyên tai
  const g = frame();
  put(g, 9, 8, "Y"); put(g, 9, 23, "Y");
  return g;
}
function acc16() {                // vòng ngọc trai
  const g = frame();
  put(g, 16, 13, "W"); put(g, 17, 14, "W"); put(g, 17, 15, "w"); put(g, 17, 16, "W"); put(g, 17, 17, "w"); put(g, 16, 18, "W");
  return g;
}
function acc17() {                // râu quai nón (màu tóc)
  const g = frame();
  for (let r = 9; r <= 11; r++) { put(g, r, 9, "h"); put(g, r, 10, "h"); put(g, r, 21, "g"); put(g, r, 22, "g"); }
  fill(g, 12, 10, 21, "h"); fill(g, 12, 14, 17, "g");
  fill(g, 13, 11, 20, "h");
  fill(g, 14, 12, 19, "g");                                 // viền cằm
  return g;
}
function acc18() {                // ria mép (màu tóc)
  const g = frame();
  fill(g, 10, 13, 18, "h");
  put(g, 10, 13, "g"); put(g, 10, 18, "g");
  put(g, 11, 12, "g"); put(g, 11, 19, "g");
  return g;
}
function acc19() {                // tàn nhang
  const g = frame();
  [[10, 11], [11, 12], [10, 13], [10, 18], [11, 19], [10, 20]].forEach(([r, c]) => put(g, r, c, "f"));
  return g;
}
function acc20() {                // mũ lưỡi trai đỏ
  const g = frame();
  fill(g, 0, 11, 20, "K");
  put(g, 1, 9, "K"); fill(g, 1, 10, 21, "R"); put(g, 1, 22, "K");
  for (let r = 2; r <= 3; r++) { put(g, r, 8, "K"); fill(g, r, 9, 22, "R"); put(g, r, 23, "K"); }
  fill(g, 2, 18, 22, "r"); fill(g, 3, 17, 22, "r");         // bóng bên phải
  put(g, 0, 15, "Y"); put(g, 0, 16, "Y");                   // nút đỉnh
  fill(g, 4, 6, 25, "K");                                   // lưỡi trai
  put(g, 5, 6, "K"); fill(g, 5, 7, 24, "r"); put(g, 5, 25, "K");
  fill(g, 6, 8, 23, "K");
  return g;
}
function acc21() {                // mũ bucket kaki
  const g = frame();
  fill(g, 0, 12, 19, "K");
  put(g, 1, 10, "K"); fill(g, 1, 11, 20, "A"); put(g, 1, 21, "K");
  put(g, 2, 9, "K"); fill(g, 2, 10, 21, "A"); put(g, 2, 22, "K");
  put(g, 3, 8, "K"); fill(g, 3, 9, 22, "a"); put(g, 3, 23, "K");   // băng mũ tối
  put(g, 4, 6, "K"); fill(g, 4, 7, 24, "A"); put(g, 4, 25, "K");   // vành xoè
  put(g, 5, 6, "K"); fill(g, 5, 7, 24, "a"); put(g, 5, 25, "K");
  fill(g, 6, 7, 24, "K");
  return g;
}
function acc22() {                // khẩu trang trắng
  const g = frame();
  fill(g, 9, 11, 20, "W");
  for (let r = 10; r <= 11; r++) { put(g, r, 10, "K"); fill(g, r, 11, 19, "W"); put(g, r, 20, "w"); put(g, r, 21, "K"); }
  put(g, 12, 11, "K"); fill(g, 12, 12, 19, "w"); put(g, 12, 20, "K");
  fill(g, 13, 13, 18, "K");
  put(g, 10, 13, "w"); put(g, 10, 16, "w");                 // nếp gấp
  P_(g, 9, 8, "ww"); P_(g, 9, 21, "ww");                    // quai tai
  return g;
}
function acc23() {                // tai nghe gaming LED
  const g = frame();
  fill(g, 0, 12, 19, "K");
  P_(g, 1, 10, "KK"); P_(g, 1, 20, "KK");
  put(g, 2, 9, "K"); put(g, 2, 22, "K");
  for (let r = 3; r <= 5; r++) { put(g, r, 8, "K"); put(g, r, 23, "K"); }
  for (let r = 6; r <= 10; r++) {                           // cup to bản
    put(g, r, 5, "K"); put(g, r, 6, "M"); put(g, r, 7, "M"); put(g, r, 8, "m");
    put(g, r, 23, "m"); put(g, r, 24, "M"); put(g, r, 25, "M"); put(g, r, 26, "K");
  }
  [[7, 6], [9, 6], [7, 25], [9, 25]].forEach(([r, c]) => put(g, r, c, "T")); // LED
  put(g, 8, 7, "9"); put(g, 8, 24, "9");
  fill(g, 11, 5, 8, "K"); fill(g, 11, 23, 26, "K");
  P_(g, 12, 24, "KK"); P_(g, 13, 22, "KK");                 // cần mic
  put(g, 13, 21, "R");                                      // đầu mic đỏ
  return g;
}
function acc24() {                // headphone quàng cổ
  const g = frame();
  P_(g, 16, 11, "KK"); P_(g, 16, 19, "KK");
  fill(g, 17, 12, 19, "K"); fill(g, 18, 13, 18, "M");       // band vòng sau gáy
  for (let r = 17; r <= 20; r++) {                          // 2 củ tai chụm trước ngực
    put(g, r, 9, "K"); put(g, r, 10, "M"); put(g, r, 11, "K");
    put(g, r, 20, "K"); put(g, r, 21, "M"); put(g, r, 22, "K");
  }
  put(g, 18, 10, "w"); put(g, 18, 21, "w");
  put(g, 21, 10, "K"); put(g, 21, 21, "K");
  return g;
}
function acc25() {                // kính gọng trong suốt
  const g = frame();
  fill(g, 7, 9, 22, "w");
  put(g, 7, 8, "w"); put(g, 7, 23, "w");
  for (let r = 8; r <= 9; r++) { put(g, r, 10, "w"); put(g, r, 14, "w"); put(g, r, 17, "w"); put(g, r, 21, "w"); }
  fill(g, 10, 10, 14, "w"); fill(g, 10, 17, 21, "w");
  put(g, 8, 11, "W"); put(g, 8, 18, "W");                   // glint
  return g;
}
function acc26() {                // bờm tai thỏ
  const g = frame();
  put(g, 3, 8, "K"); fill(g, 3, 9, 22, "R"); put(g, 3, 23, "K"); // băng đô
  for (let r = 0; r <= 2; r++) {                            // 2 tai thỏ đè lên tóc
    put(g, r, 10, "K"); P_(g, r, 11, "WW"); put(g, r, 13, "K");
    put(g, r, 18, "K"); P_(g, r, 19, "WW"); put(g, r, 21, "K");
  }
  put(g, 1, 11, "C"); put(g, 2, 11, "C"); put(g, 1, 19, "C"); put(g, 2, 19, "C"); // lòng tai hồng
  return g;
}
function acc27() {                // kẹp tóc ngôi sao
  const g = frame();
  put(g, 2, 20, "Y"); P_(g, 3, 19, "YYY"); put(g, 4, 20, "Y"); // sao lớn
  put(g, 3, 20, "W");
  put(g, 1, 17, "Y");                                        // sao nhỏ
  return g;
}
function acc28() {                // dây chuyền mặt trăng
  const g = frame();
  put(g, 16, 13, "w"); put(g, 16, 18, "w");
  put(g, 17, 14, "w"); put(g, 17, 17, "w");
  P_(g, 18, 15, "ww");
  P_(g, 19, 15, "YY"); put(g, 20, 15, "y");                 // mặt trăng vàng
  return g;
}
function acc29() {                // túi đeo chéo
  const g = frame();
  for (let i = 0; i <= 9; i++) put(g, 18 + i, 10 + i, "K"); // quai chéo vai trái → hông phải
  for (let i = 0; i <= 8; i++) put(g, 18 + i, 11 + i, "c");
  fill(g, 26, 16, 21, "K");                                 // túi kaki
  for (let r = 27; r <= 29; r++) { put(g, r, 15, "K"); fill(g, r, 16, 20, "A"); put(g, r, 21, "K"); }
  fill(g, 27, 16, 20, "a");                                 // nắp túi
  put(g, 28, 17, "Y"); put(g, 28, 18, "Y");                 // khoá vàng
  fill(g, 30, 16, 20, "K");
  return g;
}
const ACC_FRAMES = [acc00(), acc01(), acc02(), acc03(), acc04(), acc05(), acc06(), acc07(), acc08(), acc09(),
                    acc10(), acc11(), acc12(), acc13(), acc14(), acc15(), acc16(), acc17(), acc18(), acc19(),
                    acc20(), acc21(), acc22(), acc23(), acc24(), acc25(), acc26(), acc27(), acc28(), acc29()];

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
  "top-sheet.png": [TOP_M, TOP_F],
  "bottom-sheet.png": [BOTTOM_M, BOTTOM_F],      // mỗi món 4 khung: stand/walk1/walk2/sit
  "jacket-sheet.png": [JK_M, JK_F],
  "hair-sheet.png": [HAIR_FRAMES, HAIR_SIDE],
  "face-sheet.png": [FACE_FRAMES, FACE_F],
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
        TIM = ["#7D5BC4", "#5E429C", "#9B7FD8"], KEM = ["#E8E4DA", "#C4BFB2", "#F8F6EF"],
        NAU2 = ["#8A5C3B", "#64402A", "#A97B52"], DODO = ["#8E3A4A", "#6B2A38", "#AE5668"];
  function tint(ch, skin, shirt, hairc, jk) {
    const m = { s: skin[0], d: skin[1], l: skin[2], t: shirt[0], u: shirt[1], v: shirt[2],
                h: hairc[0], g: hairc[1], i: hairc[2],
                J: (jk || THAN)[0], L: (jk || THAN)[1], Z: (jk || THAN)[2] };
    return m[ch] || COLORS[ch];
  }
  // [gender, body, top, bottom, jacket, hair, face, acc, skin, shirt, jkColor, hairColor]
  const variants = [
    [0, 0, 6, 0, 0, 0, 0, -1, SKIN0, KEM, THAN, DEN],     // nam sơ mi + blazer đen + quần âu
    [1, 0, 6, 6, 0, 14, 1, -1, SKIN0, KEM, THAN, DEN],    // nữ sơ mi + blazer + váy bút chì
    [1, 0, 11, 0, -1, 10, 1, 16, SKIN0, DO, THAN, NAU],   // nữ đầm maxi + ngọc trai
    [0, 1, 8, 1, -1, 4, 0, 0, SKIN2, TEAL, THAN, DEN],    // nam hoodie + jeans đi bộ
    [1, 0, 1, 9, -1, 12, 1, 1, SKIN0, VANG, THAN, HONG],  // nữ polo + váy xếp ly + kính tròn
    [0, 0, 7, 2, 2, 1, 0, 4, SKIN2, TIM, NAU2, NAU],      // nam len cổ lọ + cardigan + kaki
    [1, 7, 0, 7, -1, 19, 1, -1, SKIN0, DO, THAN, XANH],   // nữ thun + váy chữ A nhảy
    [0, 8, 6, 0, 1, 7, 0, -1, SKIN0, KEM, THAN, DEN],     // nam gile + sơ mi NGỒI
    [1, 8, 9, 6, -1, 14, 1, -1, SKIN0, DO, THAN, DEN],    // nữ ÁO DÀI VN ngồi
    [0, 0, 0, 4, 6, 6, 3, 17, SKIN2, KEM, THAN, NAU],     // nam thun + khoác jean + SHORT + râu
    [1, 0, 5, 4, -1, 15, 1, 13, SKIN0, HONG, THAN, VANGT],// nữ thun kẻ + short jeans + hai búi
    [0, 0, 2, 3, 4, 9, 0, 2, SKIN0, TEAL, DODO, XANH],    // nam sơ mi ngắn + bomber + jogger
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
  function blit(grid, ox, oy, skin, shirt, hairc, jk, shift = 0) {
    for (let r = 0; r < FH; r++) for (let c = 0; c < FW; c++) {
      const ch = grid[r][c]; if (ch === ".") continue;
      const [R, G, B, A] = colRgba(tint(ch, skin, shirt, hairc, jk));
      for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) {
        const x = ox + (c + shift) * S + dx; if (x < 0 || x >= W) continue;
        blend(((oy + r * S + dy) * W + x) * 4, R, G, B, A);
      }
    }
  }
  const LEGPOSE_PV = [0, 1, 2, 0, 0, 0, 0, 0, 3, 3];
  variants.forEach(([ge, bi, ti, boi, ji, hi, fi, ai, skin, shirt, jk, hairc], vi) => {
    const ox = PAD + vi * (FW * S + PAD), oy = PAD;
    const body = ge ? BODY_F : BODY_M, tops = ge ? TOP_F : TOP_M;
    const bots = ge ? BOTTOM_F : BOTTOM_M, jks = ge ? JK_F : JK_M;
    const side = bi >= 8;
    blit(body[bi], ox, oy, skin, shirt, hairc, jk);
    blit(bots[boi * 4 + LEGPOSE_PV[bi]], ox, oy, skin, shirt, hairc, jk);
    blit(tops[ti], ox, oy, skin, shirt, hairc, jk);
    if (ji >= 0) blit(jks[ji], ox, oy, skin, shirt, hairc, jk);
    blit(side ? HAIR_SIDE[hi] : HAIR_FRAMES[hi], ox, oy, skin, shirt, hairc, jk);
    blit((ge ? FACE_F : FACE_FRAMES)[(fi % 4) + (side ? 4 : 0)], ox, oy, skin, shirt, hairc, jk);
    if (ai >= 0) blit(ACC_FRAMES[ai], ox, oy, skin, shirt, hairc, jk, side && (ai <= 3 || ai === 18 || ai === 22 || ai === 25) ? 4 : 0);
  });
  const p = path.join(previewDir, "preview.png");
  fs.writeFileSync(p, pngEncode(W, H, img));
  console.log("preview:", p);
}

if (typeof module !== "undefined") {
  module.exports = {
    FW, FH, COLORS, hexRgb, colRgba, pngEncode,
    BODY_M, BODY_F, TOP_M, TOP_F, BOTTOM_M, BOTTOM_F, JK_M, JK_F,
    OUTFIT_M, OUTFIT_F, HAIR_FRAMES, HAIR_SIDE, FACE_FRAMES, FACE_F, ACC_FRAMES,
    BODY_FRAMES: BODY_M, OUTFIT_FRAMES: OUTFIT_M,
    LEGPOSE: [0, 1, 2, 0, 0, 0, 0, 0, 3, 3],   // body frame → dáng chân (cho bottom)
  };
}
