#!/usr/bin/env node
// ẢNH SOÁT NHỎ cho skill sprite-lean — chạy ĐÚNG code runtime (palette/charsheet/sprites/scenes-strip)
// trên canvas giả trong Node (không cần trình duyệt, không cần Python), xếp các key chồng nhau
// thành MỘT ảnh preview/peek.png.
//
//   node tools/peek.js working meeting                 2 cảnh, chồng dọc
//   node tools/peek.js ev:14 --k 0.25                  ép sự kiện 14 (sếp đi tuần) tại k = 0.25
//   node tools/peek.js working --hour 21 --h 160       tăng ca 21h, canvas thật cao 160
//   node tools/peek.js break --zoom 2 --out preview/break.png
// Tuỳ chọn: --w 640 (rộng thật) --h 128 (cao thật) --zoom 1 --t 5000 (ms) --k --hour --out --quiet
// Chữ (fillText) chỉ vẽ thành vạch xám — xem chữ thật trong dashboard 🧪.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");

const ROOT = path.join(__dirname, "..");

/* ---------------- PNG đọc / ghi (8-bit RGB/RGBA, không interlace) ---------------- */
function readPng(file) {
  const b = fs.readFileSync(file);
  let p = 8, w = 0, h = 0, type = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), tag = b.toString("ascii", p + 4, p + 8);
    const d = b.subarray(p + 8, p + 8 + len);
    if (tag === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; }
    else if (tag === "IDAT") idat.push(d);
    p += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(w * h * 4);
  const row = Buffer.alloc(w * bpp), prev = Buffer.alloc(w * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (w * bpp + 1)], s = y * (w * bpp + 1) + 1;
    for (let i = 0; i < w * bpp; i++) {
      const x = raw[s + i], a = i >= bpp ? row[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = x;
      if (f === 1) v = x + a; else if (f === 2) v = x + up; else if (f === 3) v = x + ((a + up) >> 1);
      else if (f === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c);
        v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? up : c); }
      row[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      out[o] = row[x * bpp]; out[o + 1] = row[x * bpp + 1]; out[o + 2] = row[x * bpp + 2];
      out[o + 3] = bpp === 4 ? row[x * bpp + 3] : 255;
    }
    row.copy(prev);
  }
  return { width: w, height: h, buf: out };
}
function writePng(file, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const chunk = (tag, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(tag), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}

/* ---------------- canvas giả: đủ API mà runtime dùng ---------------- */
function parseColor(v) {
  if (v[0] === "#") {
    const h = v.length === 4 ? [...v.slice(1)].map((c) => c + c).join("") : v.slice(1);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  const p = m ? m[1].split(",").map(Number) : [0, 0, 0, 1];
  return [p[0], p[1], p[2], p[3] ?? 1];
}
class FakeCanvas {
  constructor(w = 1, h = 1) { this.width = w; this.height = h; this.buf = Buffer.alloc(w * h * 4); this._ctx = null; }
  set width(v) { this._w = v; if (this._h) this.buf = Buffer.alloc(v * this._h * 4); }
  get width() { return this._w; }
  set height(v) { this._h = v; this.buf = Buffer.alloc(this._w * v * 4); }
  get height() { return this._h; }
  getContext() { return this._ctx || (this._ctx = new FakeCtx(this)); }
}
class FakeCtx {
  constructor(cv) { this.canvas = cv; this.fill = [0, 0, 0, 1]; this.font = "10px monospace";
    this.textAlign = "left"; this.imageSmoothingEnabled = false; this.m = [1, 1, 0, 0]; this.stack = []; }
  set fillStyle(v) { this.fill = parseColor(String(v)); this._fs = v; }
  get fillStyle() { return this._fs; }
  save() { this.stack.push([...this.m]); }
  restore() { this.m = this.stack.pop() || [1, 1, 0, 0]; }
  translate(x, y) { this.m[2] += x * this.m[0]; this.m[3] += y * this.m[1]; }
  scale(sx, sy) { this.m[0] *= sx; this.m[1] *= sy; }
  _put(i, j, r, g, b, a) {
    const cv = this.canvas;
    if (i < 0 || j < 0 || i >= cv.width || j >= cv.height || a <= 0) return;
    const o = (j * cv.width + i) * 4, B = cv.buf;
    if (a >= 1) { B[o] = r; B[o + 1] = g; B[o + 2] = b; B[o + 3] = 255; return; }
    const da = B[o + 3] / 255, oa = a + da * (1 - a);
    B[o] = Math.round((r * a + B[o] * da * (1 - a)) / oa); B[o + 1] = Math.round((g * a + B[o + 1] * da * (1 - a)) / oa);
    B[o + 2] = Math.round((b * a + B[o + 2] * da * (1 - a)) / oa); B[o + 3] = Math.round(oa * 255);
  }
  _rect(x, y, w, h) {   // hình chữ nhật thiết bị sau biến đổi
    const [a, d, e, f] = this.m;
    const x0 = a * x + e, x1 = a * (x + w) + e, y0 = d * y + f, y1 = d * (y + h) + f;
    return [Math.round(Math.min(x0, x1)), Math.round(Math.min(y0, y1)), Math.round(Math.max(x0, x1)), Math.round(Math.max(y0, y1))];
  }
  fillRect(x, y, w, h) {
    const [X0, Y0, X1, Y1] = this._rect(x, y, w, h), [r, g, b, a] = this.fill;
    for (let j = Y0; j < Y1; j++) for (let i = X0; i < X1; i++) this._put(i, j, r, g, b, a);
  }
  clearRect(x, y, w, h) {
    const [X0, Y0, X1, Y1] = this._rect(x, y, w, h), cv = this.canvas;
    for (let j = Math.max(0, Y0); j < Math.min(cv.height, Y1); j++)
      cv.buf.fill(0, (j * cv.width + Math.max(0, X0)) * 4, (j * cv.width + Math.min(cv.width, X1)) * 4);
  }
  fillText(s, x, y) {   // chỉ vạch xám đánh dấu chỗ có chữ
    const n = parseInt((this.font.match(/(\d+)px/) || [0, 10])[1], 10);
    let w = String(s).length * n * 0.6;
    if (this.textAlign === "center") x -= w / 2;
    const keep = this.fill; this.fill = [...keep.slice(0, 3), 0.6]; this.fillRect(x, y - n * 0.6, w, Math.max(1, n * 0.3)); this.fill = keep;
  }
  drawImage(img, ...a) {
    let sx = 0, sy = 0, sw = img.width, sh = img.height, dx, dy, dw, dh;
    if (a.length === 2) [dx, dy] = a, dw = sw, dh = sh;
    else if (a.length === 4) [dx, dy, dw, dh] = a;
    else [sx, sy, sw, sh, dx, dy, dw, dh] = a;
    const [ma, md, me, mf] = this.m, [X0, Y0, X1, Y1] = this._rect(dx, dy, dw, dh), S = img.buf, IW = img.width;
    for (let j = Y0; j < Y1; j++) for (let i = X0; i < X1; i++) {
      const u = ((i + 0.5 - me) / ma - dx) * sw / dw + sx, v = ((j + 0.5 - mf) / md - dy) * sh / dh + sy;
      const ux = Math.floor(u), vy = Math.floor(v);
      if (ux < 0 || vy < 0 || ux >= IW || vy >= img.height) continue;
      const o = (vy * IW + ux) * 4;
      if (S[o + 3]) this._put(i, j, S[o], S[o + 1], S[o + 2], S[o + 3] / 255);
    }
  }
  getImageData(x, y, w, h) {
    const cv = this.canvas, data = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) data.set(cv.buf.subarray(((y + j) * cv.width + x) * 4, ((y + j) * cv.width + x + w) * 4), j * w * 4);
    return { width: w, height: h, data };
  }
  putImageData(img, x, y) {
    const cv = this.canvas;
    for (let j = 0; j < img.height; j++) cv.buf.set(img.data.subarray(j * img.width * 4, (j + 1) * img.width * 4), ((y + j) * cv.width + x) * 4);
  }
}
class FakeImage {
  set src(url) {
    setImmediate(() => {
      try { Object.assign(this, readPng(path.join(ROOT, url))); this.onload && this.onload(); }
      catch (e) { this.onerror && this.onerror(e); }
    });
  }
}

/* ---------------- nạp runtime thật ---------------- */
globalThis.chrome = { runtime: { getURL: (p) => p } };
globalThis.document = { createElement: () => new FakeCanvas() };
globalThis.Image = FakeImage;
for (const f of ["palette.js", "charsheet.js", "sprites.js", "scenes-strip.js", "scenes-fest.js", "taisan-meta.js", "scenes-home.js", "scenes-company.js"])
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, "src/art", f), "utf8"), { filename: f });
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "src/shared/career.js"), "utf8"), { filename: "career.js" });

/* ---------------- tham số ---------------- */
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf("--" + k); if (i < 0) return d; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const flag = (k) => { const i = argv.indexOf("--" + k); if (i < 0) return false; argv.splice(i, 1); return true; };
const W = +opt("w", 640), H = +opt("h", 128), Z = +opt("zoom", 1), T = +opt("t", 5000);
const K = opt("k", null), HOUR = opt("hour", null), OUT = path.join(ROOT, opt("out", "preview/peek.png")), quiet = flag("quiet");
if (!argv.length) { console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 12).join("\n")); process.exit(0); }

const AV = process.env.AV ? JSON.parse(process.env.AV) : { gender: 0, skin: 1, hairColor: 1, shirt: 1, hair: 3, wear: 1 };   // AV={"gender":1,…} đổi nhân vật mình
// biến môi trường để thử phản ứng: CONT (phút liên tục) TABS MEET (phút họp) WEND (giờ tan) DATE=2026-12-24 CAPY=1 FRIEND=Tên
// góc bàn / thăng chức: LEVEL=0-6  DECOR=trái,phải,gầm (vd DECOR=duck,cat,corgi)  PROMO=1 (băng rôn lên chức)
const E = process.env;
if (E.LEVEL || E.DECOR) {
  const [left = "", right = "lamp", floor = ""] = (E.DECOR || "").split(",");
  globalThis.CAREER = { level: +(E.LEVEL || 0), decor: { left, right: right || "lamp", floor } };
}
// tài sản (scenes-home.js): HOUSE=tro|trogac|ccmini|canho|nhapho|bietthu VEH=bus|bike|wave|scooter|sh|ev|sedan|suv|super
// FURN=tv,sofa,pet… (cảnh home / off)
if (E.HOUSE || E.VEH || E.FURN) {
  const cfg = { ownedAssets: [E.HOUSE, E.VEH, ...(E.FURN || "").split(",")].filter(Boolean), house: E.HOUSE, vehicle: E.VEH };
  globalThis.CAREER = { ...(globalThis.CAREER || { level: 0, decor: {} }), home: homeForScene(cfg) };
}
if (E.COMPANY) globalThis.CAREER = { ...(globalThis.CAREER || { level: 0, decor: {} }), company: E.COMPANY };   // nhảy việc: office|startup|bank
if (E.SITE) globalThis.SLACK_SITE = E.SITE;   // cảnh lướt mạng: SITE=youtube.com | tiktok.com | shopee.vn …
if (E.PROMO) globalThis.PROMO = { name: RANKS[Math.max(1, +(E.LEVEL || 1))].name };
if (E.KPIGIFT) globalThis.PROMO = { msg: "ĐỦ KPI HÔM NAY! +300K", gift: true };   // hộp quà KPI
if (E.HOL) globalThis.FORCE_HOLIDAY = E.HOL;   // ngày lễ: tet|xmas|halloween|valentine|women83|women2010|teacher|midautumn|sale|reunif|national
if (E.DECO) globalThis.FORCE_DECOR = E.DECO;  // chỉ trang trí (cửa sổ dài, không hoạt cảnh) — cùng tên dịp như HOL
if (E.VN) globalThis.FORCE_VN = E.VN;   // sự kiện công sở VN: lunch|altar|teambuild (working) · groupchat (off) · latepay (salary)
if (E.COMMUTE) globalThis.COMMUTE = { dir: E.COMMUTE, k: +(E.CK || 0.5) };   // đi làm / tan ca: COMMUTE=in|out CK=0..1
if (E.TOUR) globalThis.HOUSE_TOUR = { view: E.TOUR };   // tham quan nhà: TOUR=out (mặt tiền) | in (bên trong)
if (E.YEP) globalThis.FORCE_YEP = true;   // tiệc cuối năm (--t: 5000 phát biểu, 25000 bốc thăm, 40000 trúng giải)
if (E.PNAME) globalThis.PLAYER_NAME = E.PNAME;   // tên mình → đổi giải YEP
if (E.BOSSCALL) globalThis.BOSS_CALL = true;   // phòng giám đốc (thanh Sếp nghi ngờ đầy)
if (E.SUSP) globalThis.SUSPICION = +E.SUSP;    // ≥ 70 → sếp ghé bàn dày hơn khi lướt mạng
globalThis.WORK_STATS = { workMin: 120, continuous: +(E.CONT || 10), tabs: +(E.TABS || 8), meetMin: +(E.MEET || 0),
                          workEnd: E.WEND != null ? +E.WEND : 18,
                          workStart: E.WSTART != null ? +E.WSTART : 9 };
if (E.DATE) globalThis.FORCE_DATE = E.DATE;
if (E.FRIEND) globalThis.FRIENDS = [{ name: E.FRIEND, av: { gender: 1, skin: 0, hairColor: 4, shirt: 2, hair: 6, wear: 6 } }];   // thử bạn bè thay NPC

(async () => {
  await new Promise((r) => setTimeout(r, 400));                // chờ initCharSheets nạp PNG (+ sheet sếp nạp sau)
  if (!Sheets.ready) { console.error("không nạp được sprite sheet"); process.exit(1); }
  const frames = [];
  for (const key of argv) {
    let state = key, ev = null;
    if (/^ev:\d+$/.test(key)) { state = "working"; ev = { type: +key.slice(3), k: K != null ? +K : 0.5, capy: !!E.CAPY, slot: E.SLOT != null ? +E.SLOT : undefined }; }
    globalThis.FORCE_EVENT = ev;
    globalThis.FORCE_HOUR = HOUR != null ? +HOUR : (state === "overtime" ? 21 : 10);
    const cv = new FakeCanvas(W, H);
    renderStrip(cv.getContext(), AV, state, T, W, H);
    frames.push(cv);
  }
  const gap = 4, OH = frames.length * (H + gap) - gap;
  const out = Buffer.alloc(W * Z * OH * Z * 4);
  frames.forEach((cv, n) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const s = (y * W + x) * 4;
      for (let zy = 0; zy < Z; zy++) for (let zx = 0; zx < Z; zx++) {
        const o = (((n * (H + gap) + y) * Z + zy) * W * Z + x * Z + zx) * 4;
        out[o] = cv.buf[s]; out[o + 1] = cv.buf[s + 1]; out[o + 2] = cv.buf[s + 2]; out[o + 3] = cv.buf[s + 3] || 255;
      }
    }
  });
  writePng(OUT, W * Z, OH * Z, out);
  if (!quiet) console.log(path.relative(ROOT, OUT), `${W * Z}x${OH * Z}`, argv.join(" "));
})();
