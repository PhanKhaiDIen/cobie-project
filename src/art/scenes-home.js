/* ================= TÀI SẢN: NHÀ + XE + NỘI THẤT (cảnh "home" và "off") =================
   Người dùng (12/11/2026): mua nhà, xe, nội thất bằng lương game (career.js HOUSES / VEHICLES / FURNITURE).
   bar.js bơm globalThis.CAREER.home = { house, houseLv, vehicle, furniture: [id…] } (homeForScene).
   - sceneHomeLife (trạng thái "home"): đứng trước NHÀ của mình (6 hạng), xe đậu cạnh; tân gia; pháo hoa tan đúng giờ.
   - sceneCommute: 20 giây ĐI LÀM (sáng) / TAN CA (chiều) — nhà → chạy xe trên phố (kẹt xe giờ cao điểm) → toà công ty,
     bar.js bật đúng lúc người dùng đang nhìn (checkCommute). spCommuteGear: mũ bảo hiểm / chìa khoá trên bàn làm việc.
   - bedroomDecor: phòng ngủ đổi tường / giường theo hạng nhà + bày nội thất đã mua (tối đa HOUSES[].room món).
   Nhà / xe ưu tiên ẢNH (taisan-v1.png), thiếu thì vẽ bằng code (px / fArt của scenes-fest.js). Lái xe = dáng ngồi BODY_SIT1. */

const homeOf = () => (globalThis.CAREER && globalThis.CAREER.home) || { house: "tro", houseLv: 0, vehicle: "bus", furniture: [] };
// tốc độ nền trôi (px logic / giây) theo xe
const RIDE_SPEED = { bus: 36, bike: 60, wave: 110, scooter: 120, sh: 130, ev: 150, sedan: 170, suv: 170, super: 240 };
const CARS = { ev: 1, sedan: 1, suv: 1, super: 1 };

/* ---------- ẢNH TÀI SẢN (người dùng vẽ bằng ChatGPT/Gemini, 12/11/2026) ----------
   design/forge/build-tai-san.py → src/art/assets/taisan-v1.png + src/art/taisan-meta.js (TAISAN_META, pixel thật).
   Món có ảnh thì vẽ ảnh (đáy chạm fy, đêm dùng bản nx/ny), chưa có thì rơi về hình vẽ bằng code bên dưới. */
const TAISAN = { img: null };
if (typeof TAISAN_META !== "undefined" && typeof loadImg === "function")
  loadImg("taisan-v1.png").then((im) => (TAISAN.img = im)).catch(() => {});
// vẽ món `id` với góc trái-đáy tại (x, bottom) logic → { w, h } logic, hoặc null nếu chưa có ảnh
function taisanDraw(ctx, id, x, bottom, night) {
  const m = TAISAN.img && typeof TAISAN_META !== "undefined" && TAISAN_META[id];
  if (!m || !ctx.__real) return null;
  const R = ctx.__real, nm = night && m.nx != null;
  R.imageSmoothingEnabled = false;
  R.drawImage(TAISAN.img, nm ? m.nx : m.x, nm ? m.ny : m.y, m.w, m.h, ctx.__X(x), ctx.__Y(bottom) - m.h, m.w, m.h);
  return { w: m.w / SCENE_SCALE, h: m.h / SCENE_SCALE };
}
const HOUSE_IDS = ["tro", "trogac", "ccmini", "canho", "nhapho", "bietthu"];
const HOUSE_DOOR = [0.43, 0.7, 0.5, 0.5, 0.72, 0.49];             // cửa chính (tỉ lệ bề rộng ảnh) — người đứng trước cửa

/* ---------- xe (nhìn nghiêng, đầu xe bên PHẢI). (x, fy) = góc trái đáy; trả vị trí đặt người ngồi ---------- */
function wheel(ctx, cx, cy, r, t, rim) {
  for (let a = 0; a < 16; a++) {
    const ang = a / 16 * Math.PI * 2;
    px(ctx, cx + Math.round(Math.cos(ang) * r), cy + Math.round(Math.sin(ang) * r), 1, 1, "#14121F");
  }
  px(ctx, cx - r + 1, cy - 1, r * 2 - 1, 3, "#14121F"); px(ctx, cx - 1, cy - r + 1, 3, r * 2 - 1, "#14121F");
  px(ctx, cx - 1, cy - 1, 3, 3, rim || "#B5BAC8");
  const s = Math.floor(t / 90) % 2;                                  // nan hoa quay
  px(ctx, cx + (s ? -r + 2 : 0), cy + (s ? 0 : -r + 2), s ? r * 2 - 3 : 1, s ? 1 : r * 2 - 3, "#5A5F70");
}
// xe 2 bánh: yên cao NGANG ĐÙI dáng ngồi (fy-28), chân đặt sàn / bàn đạp fy-10 → người vẽ tại (x-4, fy-58) TRƯỚC xe
const BIKE_RIDER = { dx: -4, dy: -58 };
// xe 2 bánh ẢNH: [x giữa yên, độ cao mặt yên] theo tỉ lệ ảnh → hông người ngồi đặt đúng lên yên
const BIKE_SEAT = { bike: [0.3, 0.7], wave: [0.32, 0.6], scooter: [0.3, 0.6], sh: [0.3, 0.58] };
function bikeRider(id, x, fy) {                                     // góc hộp nhân vật dáng ngồi trên xe
  const m = TAISAN.img && typeof TAISAN_META !== "undefined" && TAISAN_META[id];
  if (!m || !BIKE_SEAT[id]) return { sx: x + BIKE_RIDER.dx, sy: fy + BIKE_RIDER.dy, img: false };
  const w = m.w / SCENE_SCALE, h = m.h / SCENE_SCALE, [fx, fh] = BIKE_SEAT[id];
  return { sx: (x + w * fx - 12) | 0, sy: (fy - h * fh - 30) | 0, img: true };   // đùi dáng ngồi ở hàng 30
}
function drawBike(ctx, id, x, fy, t) {
  if (taisanDraw(ctx, id, x, fy, false)) return;                   // ảnh vẽ bằng app (build-tai-san.py)
  const wy = fy - 7;
  if (id === "bike") {
    wheel(ctx, x + 6, wy, 7, t); wheel(ctx, x + 36, wy, 7, t);
    const c = "#2E7FD0";
    for (let i = 0; i < 18; i++) px(ctx, x + 8 + i, wy - Math.round(i * 0.9), 2, 1, c);       // khung chéo
    px(ctx, x + 10, fy - 25, 18, 2, c); px(ctx, x + 18, fy - 25, 2, 18, c);                       // ống trên · cọc yên
    for (let i = 0; i < 20; i++) px(ctx, x + 28 + Math.round(i * 0.4), fy - 32 + i, 2, 1, c);    // càng trước
    px(ctx, x + 26, fy - 33, 7, 2, "#1E1826"); px(ctx, x + 12, fy - 28, 10, 2, "#1E1826");      // ghi đông · yên
    px(ctx, x + 17, fy - 9, 5, 2, "#5A5F70");                                                     // bàn đạp
    return;
  }
  const P = {
    wave:    { body: "#C8322B", dk: "#8C1F1A", trim: "#E8EDF2", len: 46 },
    scooter: { body: "#E8EDF2", dk: "#9AA2B5", trim: "#4F6BD8", len: 48 },
    sh:      { body: "#1E1826", dk: "#0E0B14", trim: "#C9972F", len: 52 },
  }[id] || { body: "#C8322B", dk: "#8C1F1A", trim: "#E8EDF2", len: 46 };
  const L = P.len;
  wheel(ctx, x + 8, wy, 7, t); wheel(ctx, x + L - 8, wy, 7, t);
  if (id === "wave") {                                              // xe số: thân gầy, động cơ lộ, sàn để chân trống
    px(ctx, x + 2, fy - 28, 22, 2, "#1E1826");                                                   // yên
    px(ctx, x + 2, fy - 26, 24, 6, P.body); px(ctx, x + 2, fy - 26, 24, 1, P.trim);
    px(ctx, x + 18, fy - 20, 14, 8, P.dk); px(ctx, x + 20, fy - 18, 9, 3, "#8A8FA0");          // động cơ
    px(ctx, x + 6, fy - 12, 14, 2, "#5A5F70");                                                   // ống xả
    for (let i = 0; i < 22; i++) px(ctx, x + 30 + Math.round(i * 0.45), fy - 32 + i, 3, 1, P.body);   // càng trước
    px(ctx, x + 30, fy - 36, 8, 5, P.body); px(ctx, x + 38, fy - 35, 2, 3, "#FFF3B0");           // đầu đèn
    px(ctx, x + 28, fy - 37, 10, 1, "#1E1826");                                                   // ghi đông
  } else {                                                          // tay ga: đuôi bầu, sàn để chân, yếm trước cao
    px(ctx, x + 1, fy - 27, 24, 14, P.body); px(ctx, x + 1, fy - 27, 24, 2, P.trim);            // đuôi
    px(ctx, x + 3, fy - 29, 20, 2, "#1E1826");                                                   // yên
    px(ctx, x + 22, fy - 13, 14, 4, P.dk);                                                        // sàn để chân
    px(ctx, x + L - 18, fy - 36, 9, 27, P.body); px(ctx, x + L - 16, fy - 36, 2, 27, P.trim);    // yếm trước
    px(ctx, x + L - 15, fy - 42, 7, 6, P.body); px(ctx, x + L - 9, fy - 40, 2, 3, "#FFF3B0");   // đầu đèn
    px(ctx, x + L - 19, fy - 43, 11, 1, "#1E1826");                                               // ghi đông
    if (id === "sh") { px(ctx, x + 2, fy - 21, 22, 1, P.trim); px(ctx, x + L - 18, fy - 24, 9, 1, P.trim); }
    px(ctx, x, fy - 24, 2, 3, Math.floor(t / 400) % 2 ? "#FF4A3D" : "#8C1F1A");                // đèn hậu
  }
}
// chỉ vẽ PHẦN TRÊN nhân vật (h dòng logic từ đỉnh hộp) — người ngồi trong ô tô không lộ chân dưới gầm.
// scaledCtx không có clip → vẽ sprite vào canvas phụ 64×72 rồi chép phần trên ra canvas thật.
let TOP_CAN = null;
function drawCharTop(ctx, av, body, x, y, h) {
  const R = ctx.__real;
  if (!R || typeof drawCharSprite !== "function" || !Sheets.ready) return drawChar(ctx, av, body, "happy", x, y, 2.0);
  if (!TOP_CAN) { TOP_CAN = document.createElement("canvas"); TOP_CAN.width = SHEET_W; TOP_CAN.height = SHEET_H; }
  const c = TOP_CAN.getContext("2d");
  c.clearRect(0, 0, SHEET_W, SHEET_H);
  drawCharSprite(c, FRAME_OF.get(body) ?? 8, 1, av, (SHEET_W - BODY_W) / 2, 0, 1, false);
  const X = ctx.__X(x) - (SHEET_W - BODY_W) / 2, Y = ctx.__Y(y), hr = Math.min(SHEET_H, ctx.__Y(y + h) - Y);
  R.imageSmoothingEnabled = false;
  R.drawImage(TOP_CAN, 0, 0, SHEET_W, hr, X, Y, SHEET_W, hr);
}
// ô tô: vẽ THÂN SAU người ngồi (ghế, kính) rồi THÂN TRƯỚC đè lên nửa người dưới
// ô tô ẢNH: [x ghế lái, mép dưới cửa kính] theo tỉ lệ ảnh — người lái chỉ hiện phần trên, cắt ngang mép kính
const CAR_SEAT = { ev: [0.3, 0.5], sedan: [0.36, 0.52], suv: [0.36, 0.52], super: [0.4, 0.55] };
function drawCar(ctx, id, x, fy, t, av, night) {
  const im = taisanDraw(ctx, id, x, fy, false);
  if (im) {
    if (av && Sheets.ready) {
      const [fx, fb] = CAR_SEAT[id], belt = fy - im.h * fb, sx = x + im.w * fx - 12;
      drawCharTop(ctx, av, BODY_SIT1, sx, belt - 24, 24);
    }
    return;
  }
  const S = {
    ev:    { len: 58, h: 16, roof: 22, c: "#7FD1C8", dk: "#4E9C94", glass: 30 },
    sedan: { len: 76, h: 15, roof: 20, c: "#E8EDF2", dk: "#9AA2B5", glass: 34 },
    suv:   { len: 80, h: 20, roof: 22, c: "#2E3A55", dk: "#1E263A", glass: 40 },
    super: { len: 82, h: 13, roof: 0,  c: "#E0303A", dk: "#9C1C24", glass: 0 },
  }[id];
  const L = S.len, top = fy - 7 - S.h, mid = x + (L >> 1);
  // kính + mui (sau người)
  if (S.roof) {
    px(ctx, mid - S.glass / 2 - 4, top - S.roof, S.glass + 8, S.roof, S.dk);
    px(ctx, mid - S.glass / 2 - 2, top - S.roof + 2, S.glass + 4, S.roof - 2, night ? "#2A3350" : "#9ED4E8");
  }
  // người lái: dáng ngồi nghiêng, đầu ló trên mép cửa
  const sx = mid - 20, sy = top - 22;                              // hông chìm dưới mép cửa, đầu nằm trong kính
  if (av && Sheets.ready) drawCharTop(ctx, av, BODY_SIT1, sx, sy, top + 3 - sy);   // cắt ngang mép cửa
  if (S.roof) {                                                      // khung cửa đè lên người (thấy qua kính)
    px(ctx, mid - S.glass / 2 - 4, top - S.roof, 2, S.roof, S.dk); px(ctx, mid + S.glass / 2 + 2, top - S.roof, 2, S.roof, S.dk);
    px(ctx, mid + 10, top - S.roof + 2, 2, S.roof - 2, S.dk);              // cột giữa sau đầu người lái
    px(ctx, mid - S.glass / 2 - 4, top - S.roof, S.glass + 8, 2, S.dk);
  } else {                                                           // mui trần: kính chắn gió
    px(ctx, mid + 10, top - 7, 2, 7, "#9ED4E8"); px(ctx, mid + 12, top - 9, 2, 3, "#9ED4E8");
  }
  // thân trước (che nửa dưới người)
  px(ctx, x, top, L, S.h, S.c);
  px(ctx, x + 2, top + 1, L - 4, 1, "rgba(255,255,255,0.45)");
  px(ctx, x, top + S.h - 4, L, 4, S.dk);
  px(ctx, x + L - 4, top + 3, 4, 4, "#FFF3B0"); px(ctx, x, top + 3, 3, 4, Math.floor(t / 500) % 2 ? "#FF4A3D" : "#B51E1E");
  px(ctx, mid - 2, top + 5, 6, 1, S.dk);                             // tay nắm cửa
  if (id === "super") { px(ctx, x + 4, top + 8, L - 8, 1, "#1E1826"); px(ctx, x - 2, top - 2, 8, 2, "#1E1826"); }   // cánh gió
  wheel(ctx, x + 13, fy - 7, 7, t, "#C9C4D4"); wheel(ctx, x + L - 13, fy - 7, 7, t, "#C9C4D4");
}
// mũ bảo hiểm (xe máy) đè lên tóc — (sx, sy) hộp nhân vật dáng ngồi
function helmet(ctx, sx, sy, col) {
  px(ctx, sx + 9, sy - 1, 16, 4, col); px(ctx, sx + 8, sy + 3, 18, 3, col); px(ctx, sx + 8, sy + 6, 4, 6, col);
  px(ctx, sx + 11, sy, 6, 1, "rgba(255,255,255,0.5)"); px(ctx, sx + 20, sy + 12, 6, 1, "#1E1826");
}

/* ---------- 6 hạng nhà (mặt tiền). (x, fy) = góc trái đáy; trả {w, door} ---------- */
function drawHouse(ctx, lv, x, fy, night, f) {
  const im = taisanDraw(ctx, HOUSE_IDS[lv], x, fy, night);
  if (im) return { w: im.w, door: x + im.w * HOUSE_DOOR[lv] };
  const win = (wx, wy, w, h, on) => {
    px(ctx, wx - 1, wy - 1, w + 2, h + 2, "#1E1826");
    px(ctx, wx, wy, w, h, on ? (night ? "#F2C14E" : "#9ED4E8") : night ? "#2A2E44" : "#7FB6CC");
    if (on && night) px(ctx, wx, wy, w, 1, "#FBE79B");
  };
  if (lv === 0) {                                                   // DÃY TRỌ 1 tầng: 3 cửa, mái tôn, dây phơi đồ
    const w = 126, y = fy - 50;
    px(ctx, x, y, w, 50, "#B8A88A"); px(ctx, x, y + 14, w, 1, "#A09070"); px(ctx, x - 3, y - 5, w + 6, 5, "#7A8494");
    for (let i = 0; i < w + 6; i += 4) px(ctx, x - 3 + i, y - 5, 1, 5, "#5A6474");                    // sóng tôn
    for (let i = 0; i < 3; i++) {
      const dx = x + 8 + i * 40;
      px(ctx, dx, fy - 32, 16, 32, i === 1 ? "#4F6BD8" : "#6A7088"); win(dx + 20, fy - 28, 12, 10, i === 1 || f % 7 === i);
      ctx.fillStyle = "#1E1826"; ctx.font = "6px monospace"; ctx.fillText("P." + (i + 1), dx + 3, fy - 34);
    }
    px(ctx, x + 2, y + 4, w - 4, 1, "#5A5F70");                                                      // dây phơi
    [["#E0588A", 10], ["#F2C14E", 30], ["#6FA8DC", 70], ["#FFFFFF", 92]].forEach(([c, dx], i) =>
      px(ctx, x + dx, y + 5, 6, 7 + (i % 2) * 2, c));
    return { w, door: x + 48 + 8 };
  }
  if (lv === 1) {                                                   // TRỌ CÓ GÁC: 2 tầng, máy lạnh, cửa sắt kéo
    const w = 76, y = fy - 68;
    px(ctx, x, y, w, 68, "#D8C8A8"); px(ctx, x - 3, y - 4, w + 6, 4, "#A0543A");
    win(x + 8, y + 10, 20, 16, true); win(x + 46, y + 10, 20, 16, f % 9 < 6);
    px(ctx, x + 48, y + 30, 16, 7, "#E8EDF2"); px(ctx, x + 50, y + 32, 12, 1, "#9AA2B5");        // cục nóng máy lạnh
    px(ctx, x + 6, fy - 32, 32, 32, "#5A5F70");
    for (let i = 0; i < 32; i += 3) px(ctx, x + 6 + i, fy - 32, 1, 32, "#3A3E50");                 // cửa xếp
    win(x + 46, fy - 26, 18, 14, true);
    px(ctx, x, y + 40, w, 2, "#A08868");
    return { w, door: x + 22 };
  }
  if (lv === 2) {                                                   // CHUNG CƯ MINI 6 tầng hẹp, tầng trệt để xe
    const w = 58, y = 2;
    px(ctx, x, y, w, fy - y, "#E8E0D0"); px(ctx, x, y, w, 2, "#B5A88E");
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) win(x + 6 + c * 18, y + 6 + r * 12, 10, 7, (r * 3 + c + (f >> 3)) % 4 !== 0);
    px(ctx, x + 2, fy - 14, w - 4, 14, "#3A3E50");
    for (let i = 0; i < 4; i++) { px(ctx, x + 6 + i * 13, fy - 8, 9, 4, ["#C8322B", "#E8EDF2", "#4F6BD8", "#1E1826"][i]); }
    px(ctx, x + w - 22, fy - 20, 20, 5, "#4F6BD8"); ctx.fillStyle = "#FFFFFF"; ctx.font = "5px monospace"; ctx.fillText("CCMN", x + w - 20, fy - 16);
    return { w, door: x + w / 2 };
  }
  if (lv === 3) {                                                   // CĂN HỘ: tháp kính cao, ban công cây, sảnh kính
    const w = 84, y = 0;
    px(ctx, x, y, w, fy, "#5A6A88"); px(ctx, x + w - 10, y, 10, fy, "#4A5878");
    for (let r = 0; r < 6; r++) {
      const ry = y + 4 + r * 10;
      for (let c = 0; c < 5; c++) win(x + 4 + c * 15, ry, 11, 6, (r * 5 + c + (f >> 4)) % 5 !== 1);
      px(ctx, x + 2, ry + 7, w - 14, 1, "#8A9AB8");
      if (r % 2) px(ctx, x + 6 + (r * 13) % 50, ry + 4, 4, 3, "#3E8E5E");                           // cây ban công
    }
    px(ctx, x + 10, fy - 12, w - 20, 12, night ? "#F2C14E" : "#9ED4E8"); px(ctx, x + w / 2 - 1, fy - 12, 2, 12, "#3A4466");
    px(ctx, x + 6, fy - 15, w - 12, 3, "#2E3A55");
    return { w, door: x + w / 2 };
  }
  if (lv === 4) {                                                   // NHÀ PHỐ 3 TẦNG: ban công hoa, cửa cuốn gara
    const w = 64, y = fy - 70;
    px(ctx, x, y, w, 70, "#F2E6C8"); px(ctx, x - 2, y - 3, w + 4, 3, "#C8322B"); px(ctx, x + 4, y - 7, w - 8, 4, "#A0543A");
    [y + 6, y + 28].forEach((ry, i) => {
      win(x + 8, ry, 22, 14, true); win(x + 36, ry, 20, 14, i === 0 || f % 11 < 7);
      px(ctx, x + 4, ry + 16, w - 8, 2, "#5A5F70");                                                   // lan can
      for (let k = 0; k < 6; k++) fFlower(ctx, x + 6 + k * 9, ry + 13, ["#E0588A", "#F2C14E", "#E0303A"][k % 3], "#FFF3A0");
    });
    px(ctx, x + 4, fy - 22, 34, 22, "#8A8FA0");
    for (let i = 0; i < 22; i += 3) px(ctx, x + 4, fy - 22 + i, 34, 1, "#6A7088");                   // cửa cuốn
    px(ctx, x + 42, fy - 22, 16, 22, "#8C5A30"); px(ctx, x + 54, fy - 12, 2, 2, "#F2C14E");
    win(x + 44, fy - 34, 12, 8, true);
    return { w, door: x + 50 };
  }
  // BIỆT THỰ: 2 tầng rộng, mái ngói đỏ, cột trắng, cây cọ, hàng rào, hồ bơi nhỏ
  const w = 160, y = fy - 58;
  px(ctx, x + 2, fy - 4, w - 4, 4, "#3E8E5E");
  px(ctx, x + 10, y, w - 20, 58, "#FBF5E6");
  for (let i = 0; i < 12; i++) px(ctx, x + 4 + i, y - 1 - i, w - 8 - i * 2, 1, i % 3 ? "#C8322B" : "#A82620");   // mái ngói
  [x + 22, x + w / 2 - 2, x + w - 26].forEach((cx) => px(ctx, cx, y + 28, 4, 30, "#FFFFFF"));               // cột
  px(ctx, x + 14, y + 26, w - 28, 3, "#E0D6C0");
  for (let c = 0; c < 4; c++) win(x + 22 + c * 32, y + 7, 20, 14, (c + (f >> 4)) % 3 !== 2);
  win(x + 34, fy - 22, 20, 16, true); win(x + w - 56, fy - 22, 20, 16, true);
  px(ctx, x + w / 2 - 8, fy - 24, 16, 24, "#8C5A30"); px(ctx, x + w / 2, fy - 24, 1, 24, "#6B4426");
  px(ctx, x + w / 2 + 4, fy - 13, 2, 2, "#F2C14E");
  for (let i = 0; i < w; i += 8) px(ctx, x + i, fy - 8, 6, 8, "#2C7A3E");                                 // bụi cây
  px(ctx, x + w + 4, fy - 4, 30, 4, "#5AB8E8"); px(ctx, x + w + 4, fy - 5, 30, 1, "#E8EDF2");             // hồ bơi
  px(ctx, x - 12, fy - 40, 3, 40, "#8C5A30");                                                                 // cây cọ
  [[-22, -44, 10], [-12, -46, 12], [-8, -42, 10], [-20, -40, 8]].forEach(([dx, dy, l]) => px(ctx, x + dx, fy + dy, l, 2, "#3E8E5E"));
  return { w, door: x + w / 2 };
}

/* ---------- cảnh VỀ NHÀ ---------- */
// bong bóng chữ nhỏ trên cao (cảnh nhà không có bubble của officeHigh)
function homeBubble(ctx, msg, x, W, col) {
  globalThis.SCENE_BUBBLE = true;
  const bw = msg.length * 5 + 8, x0 = Math.max(2, Math.min(x, W - bw - 2));
  px(ctx, x0 - 1, 1, bw + 2, 13, "#1E1826"); px(ctx, x0, 2, bw, 11, "#FFFFFF");
  ctx.fillStyle = col; ctx.font = "bold 8px monospace"; ctx.fillText(msg, x0 + 4, 10);
}
// KẸT XE GIỜ CAO ĐIỂM (lộ trình bước 5): tan ca (giờ tan → +1.5 giờ, ngày thường) đường về chật xe máy, mình nhích từng chút
function trafficJam(ctx, W, fy, t, f, front) {
  const lane = front ? fy + 2 : fy - 5, n = front ? 2 : 5;
  for (let i = 0; i < n; i++) {
    const base = front ? [W * 0.08, W * 0.82][i] : (W / n) * i + 14;
    const x = (base + Math.sin(t / 900 + i * 2) * 2) | 0;
    if (!front && x > W / 2 - 100 && x < W / 2 + 70) continue;        // chừa chỗ cho xe mình ở giữa (ô tô dài 80)
    const who = STAFF[(i + (front ? 2 : 0)) % STAFF.length], kind = ["wave", "scooter", "sh"][(i + (front ? 1 : 0)) % 3];
    const r = bikeRider(kind, x, lane);
    if (r.img) drawBike(ctx, kind, x, lane, 0);                      // xe ảnh: xe trước, người ngồi lên yên
    drawChar(ctx, who, BODY_SIT1, "tired", r.sx, r.sy, 2.0);
    helmet(ctx, r.sx, r.sy, ["#E8EDF2", "#3ECF7A", "#E0303A", "#F2C14E", "#4F6BD8"][i % 5]);
    if (!r.img) drawBike(ctx, kind, x, lane, 0);
    if ((Math.floor(t / 700) + i * 3) % 5 === 0) { ctx.fillStyle = "#F2C14E"; ctx.font = "bold 7px monospace"; ctx.fillText("BÍP!", x + 20, lane - 62); }
  }
}
// TIỆC TÂN GIA (lộ trình bước 5): 24 giờ sau khi dọn nhà mới — băng rôn, bóng bay, đồng nghiệp tới vỗ tay
function housewarmParty(ctx, door, fy, cy, t, f) {
  const bx = door - 26;
  px(ctx, bx - 1, fy - 61, 54, 11, "#1E1826"); px(ctx, bx, fy - 60, 52, 9, "#C8202A"); px(ctx, bx, fy - 60, 52, 1, "#F2C14E");
  ctx.fillStyle = f % 2 ? "#FFE58A" : "#FFF7D6"; ctx.font = "bold 7px monospace"; ctx.textAlign = "center";
  ctx.fillText("TÂN GIA", door, fy - 53); ctx.textAlign = "left";
  [[bx - 8, "#E0588A"], [bx - 3, "#F2C14E"], [bx + 56, "#5AB8FF"], [bx + 61, "#3ECF7A"]].forEach(([x, c], i) => {
    const y = fy - 66 + Math.round(Math.sin(t / 500 + i) * 2);
    px(ctx, x + 2, y + 7, 1, 20, "#C9C4D4"); px(ctx, x, y, 5, 7, c); px(ctx, x + 1, y + 1, 1, 2, "#FFFFFF");
  });
  [[-84, 0], [-62, 1], [30, 3]].forEach(([dx, s], i) =>
    drawChar(ctx, STAFF[s], (Math.floor(t / 300) + i) % 2 ? BODY_CLAP1 : BODY_CLAP2, "happy", door + dx, cy, 2.0));
  for (let i = 0; i < 14; i++) {                                      // pháo giấy
    const x = (door - 70 + ((i * 37 + t / 30) % 150)) | 0, y = (4 + ((t / 40 + i * 23) % (fy - 10))) | 0;
    px(ctx, x, y, 2, 2, ["#E0588A", "#F2C14E", "#5AB8FF", "#3ECF7A"][i % 4]);
  }
}
// ---- các khối dùng chung của cảnh ngoài phố: nền phố (trôi khi đang chạy), đoạn chạy xe, trước nhà, trước toà công ty ----
function streetBg(ctx, W, H, t, speed, night, moving) {
  const fy = H - 10;
  px(ctx, 0, 0, W, H, night ? "#14121F" : "#9ED4E8");
  if (night) {
    for (let i = 0; i < Math.ceil(W / 60); i++) px(ctx, (i * 61 + 17) % W, (i * 13) % 20 + 2, 1, 1, "#F4EBC3");
    px(ctx, W - 52, 5, 10, 10, "#F4EBC3"); px(ctx, W - 48, 7, 6, 6, "#14121F");
  }
  const off = Math.floor((t / 1000) * speed) % 100;
  for (let i = -1; i <= Math.ceil(W / 100); i++) {
    const bx = i * 100 - off, tall = (i % 2 + 2) % 2;
    // đứng yên (trước nhà / công ty): phố phía sau tối + thưa đèn cho toà nhà chính nổi lên
    px(ctx, bx, 16 - tall * 5, 62, fy - 16 + tall * 5, night ? (moving ? "#232746" : "#1A1D33") : moving ? "#B8C4D8" : "#C8D2E2");
    for (let wy = 0; wy < 3 + tall; wy++) for (let wx = 0; wx < 2; wx++)
      px(ctx, bx + 10 + wx * 30, 23 + wy * 11 - tall * 5, 9, 6,
         night ? ((i + wx + wy) % (moving ? 3 : 5) ? (moving ? "#F2C14E" : "#22253C") : "#2C3154") : moving ? "#E8F2F8" : "#D8E2EE");
  }
  groundBand(ctx, W, H, night ? "#232032" : "#5A5F70", night ? "#1C1A2B" : "#4E5364", night ? "#2E2A45" : "#6A7088", "#4F6BD8");
  for (let i = 0; i < W; i += 24) px(ctx, ((i - (t / 1000 * speed * 1.4) % 24) | 0), fy + 5, 10, 1, "#E8EDF2");   // vạch đường
  [0.22, 0.78].forEach((p) => {
    const lx = (W * p) | 0;
    px(ctx, lx, fy - 36, 3, 36, "#3A4152"); px(ctx, lx - 4, fy - 41, 11, 5, "#F2C14E");
    if (night) dither(ctx, lx - 7, fy - 35, 17, 16, "#F5E3C0", 2);
  });
}
const HELMET_COL = { wave: "#C8322B", scooter: "#4F6BD8", sh: "#F2C14E" };
// mình đang chạy xe (giữa màn hình); rush = kẹt xe giờ cao điểm
function rideMe(ctx, av, t, f, W, fy, v, night, rush, lineRush) {
  const x = (W / 2 - 30) | 0, car = !!CARS[v];
  if (rush) { globalThis.VN_EVENT = "traffic"; trafficJam(ctx, W, fy, t, f, false); }
  if (v === "bus") drawChar(ctx, av, walkSide(t), "happy", x + 10, fy - 48, 2.0);
  else if (car) drawCar(ctx, v, x - 10, fy, t, av, night);
  else {
    // xe vẽ code: người trước, xe sau (thân xe đè chân) · xe ẢNH: xe trước, người ngồi lên yên
    const { sx, sy, img } = bikeRider(v, x, fy);
    if (img) drawBike(ctx, v, x, fy, t);
    drawChar(ctx, av, BODY_SIT1, "happy", sx, sy, 2.0);
    if (v !== "bike") helmet(ctx, sx, sy, HELMET_COL[v] || "#C8322B");
    if (!img) drawBike(ctx, v, x, fy, t);
  }
  if (rush) {
    trafficJam(ctx, W, fy, t, f, true);
    homeBubble(ctx, car ? "KẸT CỨNG... MAY MÀ CÓ MÁY LẠNH" : v === "bus" ? "ĐI BỘ CÒN NHANH HƠN XE!" : lineRush, x - 40, W, "#3A4466");
  }
}
// xe của mình đậu (không người) cạnh toà nhà, góc trái đáy x
function parkMine(ctx, v, x, fy, t, night) {
  if (CARS[v]) drawCar(ctx, v, x, fy, t, null, night);
  else if (v !== "bus") drawBike(ctx, v, x, fy, 0);
}
// TOÀ CÔNG TY (cảnh đi làm / tan ca): tháp kính, sảnh sáng, biển màu theo công ty đang làm (scenes-company.js)
function drawOfficeTower(ctx, x, fy, night, f) {
  const w = 96, co = typeof companyId === "function" ? companyId() : "office";
  const [sign, glass] = co === "startup" ? ["#FF5C93", "#3A2E8C"] : co === "bank" ? ["#C9972F", "#5A4A3A"] : ["#4F6BD8", "#3A5A88"];
  px(ctx, x, 0, w, fy, glass); px(ctx, x + w - 12, 0, 12, fy, "#2A3A5A");
  for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++)
    px(ctx, x + 5 + c * 16, 4 + r * 9, 12, 6, night ? ((r + c + (f >> 4)) % 4 ? "#F2C14E" : "#2C3154") : (r + c) % 3 ? "#9ED4E8" : "#C9E8F5");
  px(ctx, x + 14, fy - 22, w - 28, 4, sign);                                         // biển công ty
  px(ctx, x + 18, fy - 17, w - 36, 17, night ? "#F2C14E" : "#C9E8F5"); px(ctx, x + w / 2 - 1, fy - 17, 2, 17, "#2A3A5A");
  px(ctx, x + 8, fy - 6, 8, 6, "#3E8E5E"); px(ctx, x + w - 16, fy - 6, 8, 6, "#3E8E5E");   // chậu cây sảnh
  return { w, door: x + w / 2 };
}
// trước một toà nhà (nhà mình / công ty): toà + xe đậu + mình đứng ở cửa, hoặc đi giữa xe và cửa (walk 0 = ở xe, 1 = tới cửa)
function frontOf(ctx, av, t, f, W, fy, night, building, v, pose, walk, toDoor) {
  const bx = Math.max(8, ((W * 0.42) | 0) - 60);
  const b = building === "office" ? drawOfficeTower(ctx, bx, fy, night, f) : drawHouse(ctx, homeOf().houseLv, bx, fy, night, f);
  const carX = bx + b.w + 14;
  parkMine(ctx, v, carX, fy, t, night);
  if (walk != null) {
    const w = Math.max(0, Math.min(1, walk)), x = (carX + 4 + (b.door - 16 - carX - 4) * w) | 0, moving = w > 0 && w < 1;
    drawChar(ctx, av, moving ? walkSide(t) : BODY_STAND, "happy", x, fy - 48, 2.0, moving && toDoor);   // cửa bên trái xe: vào cửa quay trái, ra xe quay phải
  } else drawChar(ctx, av, pose, "happy", b.door - 16, fy - 48, 2.0);
  return b;
}

/* ---------- cảnh Ở NHÀ (trạng thái "home"): đứng trước nhà mình, xe đậu cạnh — không còn chạy xe lặp lại ----------
   (đoạn chạy xe chỉ chiếu đúng lúc người dùng đang nhìn: sceneCommute sáng đi làm / chiều tan ca, bar.js kích hoạt) */
function sceneHomeLife(ctx, av, t, f, W, H) {
  const fy = H - 10, hr = realHour(), night = hr >= 18 || hr < 6;
  const home = homeOf(), fv = globalThis.FORCE_VN, ws = globalThis.WORK_STATS || {};
  if (fv === "traffic") {                                          // rạp chiếu / dashboard: kẹt xe giờ tan
    streetBg(ctx, W, H, t, (RIDE_SPEED[home.vehicle] || 40) * 0.12, night, true);
    rideMe(ctx, av, t, f, W, fy, home.vehicle, night, true, "KẸT XE RỒI... BAO GIỜ MỚI VỀ");
    return;
  }
  const party = fv === "housewarm" || (!fv && home.housewarm);
  streetBg(ctx, W, H, t, 0, night, false);
  const b = frontOf(ctx, av, t, f, W, fy, night, "house", home.vehicle,
    party ? ((t / 300 | 0) % 2 ? BODY_CLAP1 : BODY_CLAP2) : (t / 600 | 0) % 6 === 0 ? BODY_WAVE : BODY_STAND);
  if (party) { globalThis.VN_EVENT = "housewarm"; housewarmParty(ctx, b.door, fy, fy - 48, t, f); }
  // tan làm ĐÚNG GIỜ (trong 30 phút sau giờ tan) → pháo hoa ăn mừng
  if (ws.workEnd != null && hr >= ws.workEnd && hr < ws.workEnd + 0.5) {
    evFireworks(ctx, W, (t % 14000) / 14000, t);
    ctx.fillStyle = f % 2 ? "#F2C14E" : "#FFF3D6"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
    ctx.fillText("TAN LÀM ĐÚNG GIỜ!", W / 2, 12); ctx.textAlign = "left";
  }
}

/* ---------- ĐI LÀM / TAN CA (người dùng: "khi làm thực tế thì đâu có phần xem cảnh") ----------
   bar.js bật globalThis.COMMUTE = { dir: "in" | "out", t0 } đúng lúc người dùng ĐANG nhìn: lần đầu vào ca trong ngày làm
   (sáng) · lần đầu chuyển sang "ở nhà" sau giờ tan. COMMUTE_MS 20 giây, k = 0..1:
     in : 0-0.2 trước nhà đi ra xe · 0.2-0.8 chạy trên phố (kẹt xe nếu giờ cao điểm sáng) · 0.8-1 tới toà công ty, bước vào
     out: 0-0.2 ra khỏi toà công ty tới xe · 0.2-0.8 chạy về (kẹt xe giờ tan) · 0.8-1 về tới nhà (+ tân gia nếu có)
   Dashboard / truyện 4 khung ép { dir, k } (k cố định) hoặc { dir } (lặp theo t). */
const COMMUTE_MS = 20000;
function sceneCommute(ctx, av, t, f, W, H, dir, k) {
  const fy = H - 10, hr = realHour(), night = hr >= 18 || hr < 6, home = homeOf(), v = home.vehicle;
  const ws = globalThis.WORK_STATS || {}, dow = realDate().getDay(), weekday = dow > 0 && dow < 6;
  const start = dir === "in" ? "house" : "office", end = dir === "in" ? "office" : "house";
  if (k < 0.2 || k >= 0.8) {
    const atStart = k < 0.2, q = atStart ? k / 0.2 : (k - 0.8) / 0.2;
    streetBg(ctx, W, H, t, 0, night, false);
    // đầu đoạn: từ cửa đi ra xe (walk 1 → 0) · cuối đoạn: từ xe đi vào cửa (walk 0 → 1), rồi đứng ở cửa
    const b = frontOf(ctx, av, t, f, W, fy, night, atStart ? start : end, v, BODY_STAND, atStart ? 1 - q * 1.3 : q * 1.3, !atStart);
    const party = !atStart && end === "house" && home.housewarm;
    if (party) { globalThis.VN_EVENT = "housewarm"; housewarmParty(ctx, b.door, fy, fy - 48, t, f); }
    const line = atStart ? (dir === "in" ? "ĐI LÀM THÔI!" : "TAN CA! VỀ NHÀ THÔI!") : (dir === "in" ? "TỚI CÔNG TY RỒI!" : "VỀ TỚI NHÀ RỒI!");
    if (!party) homeBubble(ctx, line, b.door - 30, W, "#3A4466");
    return;
  }
  // giờ cao điểm: sáng quanh giờ vào ca, chiều 1.5 giờ sau giờ tan (ngày thường)
  const rush = globalThis.FORCE_VN === "traffic" || (weekday && (dir === "in"
    ? ws.workStart != null && hr >= ws.workStart - 0.75 && hr < ws.workStart + 0.25
    : ws.workEnd != null && hr >= ws.workEnd && hr < ws.workEnd + 1.5));
  streetBg(ctx, W, H, t, (RIDE_SPEED[v] || 40) * (rush ? 0.12 : 1), night, true);
  rideMe(ctx, av, t, f, W, fy, v, night, rush, dir === "in" ? "KẸT XE... SẮP TRỄ GIỜ RỒI!" : "KẸT XE RỒI... BAO GIỜ MỚI VỀ");
}

/* ---------- phòng ngủ theo hạng nhà + nội thất ---------- */
const ROOM_STYLE = [   // [tường, chân tường, sàn A, sàn B]
  ["#120F20", "#1D1626", "#231B2E", "#1D1626"],
  ["#1A1626", "#241D30", "#2A2032", "#231B2B"],
  ["#1C2030", "#262B3E", "#2E2A3A", "#262230"],
  ["#202638", "#2C3448", "#3A2E28", "#322822"],
  ["#2A2230", "#3A2E40", "#4A3626", "#3E2E20"],
  ["#2C2438", "#3C3250", "#5A4028", "#4A3420"],
];
// trả về true khi đã bày mèo cưng (cảnh bỏ con mèo mặc định)
function bedroomDecor(ctx, W, H, fy, f, bx) {
  const home = homeOf(), lv = home.houseLv || 0, st = ROOM_STYLE[lv];
  if (lv > 0) {                                                     // giấy dán tường / ốp gỗ chân tường
    px(ctx, 0, 0, W, fy, st[0]);
    for (let x = 0; x < W; x += 12) px(ctx, x, 0, 1, fy - 14, st[1]);
    px(ctx, 0, fy - 14, W, 14, st[1]);
    spWindowP(ctx, (W * 0.74) | 0, 6, true);
    if (lv >= 3) for (let i = 0; i < 5; i++) px(ctx, ((W * 0.74) | 0) + 3 + i * 6, 14 - (i % 3) * 3, 3, 10 + (i % 3) * 3, "#2A3350");   // toà nhà ngoài cửa sổ
    for (let x = 0; x < W; x += 10) px(ctx, x, fy, 10, 10, (x / 10) % 2 ? st[2] : st[3]);
    px(ctx, 0, fy, W, 1, "#3A2E40");
  }
  // chỗ bày: trái giường (xa → gần) rồi phải giường
  const slots = [bx - 60, bx - 90, bx + 112, bx + 140, bx - 120, bx + 170, bx - 150, bx + 200, bx - 180, bx + 230]
    .filter((x) => x > 4 && x < W - 40);
  let pet = false;
  home.furniture.forEach((id, i) => {
    const x = slots[i];
    if (x == null) return;
    if (id === "pet") pet = true;
    FURN_DRAW[id] && FURN_DRAW[id](ctx, x, fy, f);
  });
  return pet;
}
const FURN_DRAW = {
  // đồ theo mùa (career.js SEASONAL): dùng lại món dưới sàn của trang trí lễ (scenes-fest.js), t = f × 280
  s_quat: (ctx, x, fy, f) => kumquat(ctx, x, fy, f),
  s_teddy: (ctx, x, fy, f) => teddy(ctx, x, fy, f, f * 280),
  s_flowers: (ctx, x, fy, f) => flowerStand(ctx, x - 4, fy, f, "women83"),
  s_flag: (ctx, x, fy, f) => flagPole(ctx, x - 4, fy, f),
  s_lantern: (ctx, x, fy, f) => lanternRack(ctx, x, fy, f, f * 280, true),
  s_cauldron: (ctx, x, fy, f) => cauldron(ctx, x, fy, f, f * 280),
  s_xmas: (ctx, x, fy, f) => xmasTree(ctx, x - 6, fy, f, f * 280, true),
  poster: (ctx, x, fy) => { px(ctx, x, fy - 44, 14, 18, "#1E1826"); px(ctx, x + 1, fy - 43, 12, 16, "#E07A1F"); px(ctx, x + 3, fy - 38, 8, 8, "#F2C14E"); },
  plant: (ctx, x, fy) => { px(ctx, x + 3, fy - 8, 8, 8, "#C98B52"); [[0, -16], [5, -20], [9, -15], [3, -12], [8, -11]].forEach(([dx, dy]) => px(ctx, x + dx, fy + dy, 5, 5, "#3E8E5E")); },
  nlamp: (ctx, x, fy, f) => { px(ctx, x + 4, fy - 14, 2, 14, "#8A8FA0"); px(ctx, x, fy - 20, 10, 6, "#F2C14E"); dither(ctx, x - 4, fy - 16, 18, 14, "#F5E3C0", 2); },
  rug: (ctx, x, fy) => { px(ctx, x - 6, fy + 2, 34, 4, "#B03C82"); px(ctx, x - 4, fy + 3, 30, 2, "#E0588A"); },
  shelf: (ctx, x, fy) => { px(ctx, x, fy - 34, 18, 34, "#6B4A33"); for (let r = 0; r < 3; r++) { px(ctx, x + 2, fy - 31 + r * 11, 14, 8, "#3A2B20"); for (let b = 0; b < 4; b++) px(ctx, x + 3 + b * 3, fy - 30 + r * 11, 2, 7, ["#C8322B", "#4F6BD8", "#F2C14E", "#3E8E5E"][(b + r) % 4]); } },
  tv: (ctx, x, fy, f) => { px(ctx, x, fy - 10, 26, 10, "#4E3A2C"); px(ctx, x + 1, fy - 30, 24, 16, "#1E1826"); px(ctx, x + 2, fy - 29, 22, 14, f % 4 < 2 ? "#4F6BD8" : "#6FA8DC"); px(ctx, x + 12, fy - 14, 2, 4, "#1E1826"); },
  sofa: (ctx, x, fy) => { px(ctx, x, fy - 14, 34, 10, "#C8322B"); px(ctx, x, fy - 20, 34, 7, "#A82620"); px(ctx, x - 2, fy - 16, 4, 12, "#A82620"); px(ctx, x + 32, fy - 16, 4, 12, "#A82620"); px(ctx, x + 2, fy - 4, 3, 4, "#3A2B20"); px(ctx, x + 29, fy - 4, 3, 4, "#3A2B20"); },
  fishtank: (ctx, x, fy, f) => { px(ctx, x, fy - 10, 22, 10, "#4E3A2C"); px(ctx, x, fy - 26, 22, 16, "#5AB8E8"); px(ctx, x, fy - 26, 22, 2, "#9ED4E8"); px(ctx, x + 4 + (f % 10), fy - 19, 4, 2, "#FF9A1F"); px(ctx, x + 14 - (f % 8), fy - 15, 3, 2, "#E0303A"); px(ctx, x + 2, fy - 12, 18, 2, "#C9972F"); },
  pet: (ctx, x, fy) => { px(ctx, x, fy - 5, 16, 5, "#B03C82"); px(ctx, x + 2, fy - 4, 12, 2, "#E0588A"); px(ctx, x + 19, fy - 3, 6, 3, "#4F6BD8"); px(ctx, x + 20, fy - 4, 4, 1, "#C98B52"); },   // ổ mèo + bát (mèo nằm trên giường)
  gaming: (ctx, x, fy, f) => { px(ctx, x, fy - 18, 30, 3, "#2A2E3E"); px(ctx, x + 2, fy - 15, 2, 15, "#2A2E3E"); px(ctx, x + 26, fy - 15, 2, 15, "#2A2E3E"); px(ctx, x + 6, fy - 32, 18, 12, "#1E1826"); px(ctx, x + 7, fy - 31, 16, 10, ["#E0303A", "#3ECF7A", "#5AB8FF", "#B98AFF"][f % 4]); px(ctx, x + 22, fy - 26, 5, 8, "#1E1826"); px(ctx, x + 23, fy - 25, 3, 1, ["#3ECF7A", "#E0303A"][f % 2]); },
  piano: (ctx, x, fy) => { px(ctx, x, fy - 26, 30, 20, "#1E1826"); px(ctx, x + 2, fy - 14, 26, 3, "#FFFFFF"); for (let k = 0; k < 8; k++) px(ctx, x + 3 + k * 3, fy - 14, 1, 2, "#1E1826"); px(ctx, x + 2, fy - 6, 3, 6, "#1E1826"); px(ctx, x + 25, fy - 6, 3, 6, "#1E1826"); },
  massage: (ctx, x, fy, f) => { px(ctx, x, fy - 28, 10, 22, "#3A2B20"); px(ctx, x + 8, fy - 14, 18, 8, "#3A2B20"); px(ctx, x + 24, fy - 10, 8, 6, "#3A2B20"); px(ctx, x + 2, fy - 26, 6, 18, "#6B4A33"); px(ctx, x + 4, fy - 6, 20, 6, "#2A2E3E"); if (f % 2) px(ctx, x + 1, fy - 22, 1, 4, "#F2C14E"); },
};

// ĐỒ ĐI ĐƯỜNG TRÊN BÀN LÀM VIỆC (văn phòng thấy xe của mình cả ngày): mặt bàn trống dưới màn hình x+19…28, đáy fy-26.
// xe máy → mũ bảo hiểm đúng màu · xe đạp → mũ xe đạp có khe · ô tô → chìa khoá + móc · xe buýt → thẻ xe buýt
function spCommuteGear(ctx, v, deskX, fy, f) {
  const x = deskX + 19, b = fy - 26;
  if (!v || v === "bus") { px(ctx, x + 2, b - 3, 6, 3, "#3E8E5E"); px(ctx, x + 3, b - 2, 2, 1, "#FFFFFF"); return; }
  if (CARS[v]) {
    px(ctx, x + 2, b - 2, 4, 2, "#1E1826"); px(ctx, x + 6, b - 1, 3, 1, "#B5BAC8");             // chìa khoá
    px(ctx, x + 1, b - 4, 2, 2, v === "super" ? "#E0303A" : "#C9972F");                            // móc khoá
    return;
  }
  const c = v === "bike" ? "#3ECF7A" : HELMET_COL[v] || "#C8322B";
  px(ctx, x + 1, b - 5, 8, 4, c); px(ctx, x, b - 2, 10, 2, c); px(ctx, x + 2, b - 4, 3, 1, "rgba(255,255,255,0.55)");
  if (v === "bike") { px(ctx, x + 3, b - 5, 1, 2, "#1E1826"); px(ctx, x + 6, b - 5, 1, 2, "#1E1826"); }
  else px(ctx, x + 6, b - 3, 3, 2, "#2A3350");                                                      // kính chắn
}

/* ---------- THAM QUAN NHÀ (nút "Nhà tôi" trên thanh — người dùng 12/11/2026: đang ở văn phòng vẫn xem được nhà + nội thất).
   Không phải nút "Xem thử" (sẽ bỏ khi phát hành) mà là tính năng thật: bar.js bật globalThis.HOUSE_TOUR = { t0 } (bấm lại để
   tắt), renderStrip vẽ đè mọi cảnh trừ phòng giám đốc. TOUR_MS 30 giây, k = 0..1:
     0-0.3 đứng trước nhà vẫy tay (bong bóng tên nhà) · 0.3-1 vào trong: đi dạo qua phòng có nội thất đã mua. ---------- */
const TOUR_MS = 30000;
function sceneHouseTour(ctx, av, t, f, W, H, k) {
  const fy = H - 10, hr = realHour(), night = hr >= 18 || hr < 6, home = homeOf();
  const house = (typeof HOUSES !== "undefined" && HOUSES[home.houseLv]) || { name: "Nhà mình", room: 2 };
  if (k < 0.3) {
    streetBg(ctx, W, H, t, 0, night, false);
    const b = frontOf(ctx, av, t, f, W, fy, night, "house", home.vehicle, (t / 500 | 0) % 2 ? BODY_WAVE : BODY_STAND);
    homeBubble(ctx, "NHÀ CỦA TÔI: " + house.name.toUpperCase(), b.door - 40, W, "#3A4466");
    return;
  }
  sceneHomeInside(ctx, av, t, f, W, H, (k - 0.3) / 0.7);
  homeBubble(ctx, `NỘI THẤT: ${home.furniture.length}/${house.room} CHỖ BÀY`, (W * 0.3) | 0, W, "#3A4466");   // tránh nhãn tên góc trái
}
// TRONG NHÀ (ban ngày / đêm theo giờ thật): tường + sàn theo hạng nhà, nội thất đã mua, giường đã dọn gọn, mèo cưng nếu có;
// mình đi dạo từ trái sang phải (q = 0..1), dừng ngắm giữa phòng
function sceneHomeInside(ctx, av, t, f, W, H, q) {
  const fy = H - 10, hr = realHour(), night = hr >= 18 || hr < 6;
  px(ctx, 0, 0, W, H, "#120F20");
  groundBand(ctx, W, H, "#231B2E", "#1D1626", "#30253E", "#4F6BD8");
  const bx = (W / 2 - 44) | 0;
  const pet = bedroomDecor(ctx, W, H, fy, f, bx);
  spWindowP(ctx, (W * 0.74) | 0, 6, night);                         // cửa sổ theo giờ thật (phòng ngủ luôn vẽ đêm)
  if (!night) {                                                     // ban ngày: nắng qua cửa sổ, phòng sáng hơn
    px(ctx, 0, 0, W, fy, "rgba(255,243,214,0.13)");
    const wx = (W * 0.74) | 0;
    for (let i = 0; i < 10; i++) px(ctx, wx - 6 - i * 3, 28 + i * 4, 30, 2, "rgba(255,243,214,0.18)");
  }
  // giường đã dọn: chăn gấp, gối ngay ngắn
  px(ctx, bx, fy - 32, 5, 32, "#4E3A2C"); px(ctx, bx + 1, fy - 29, 3, 13, "#6B4F39");
  px(ctx, bx + 5, fy - 16, 74, 9, "#C9C4D4"); px(ctx, bx + 79, fy - 13, 5, 13, "#4E3A2C"); px(ctx, bx, fy - 7, 5, 7, "#4E3A2C");
  px(ctx, bx + 7, fy - 20, 15, 5, "#FFFFFF");
  px(ctx, bx + 56, fy - 20, 20, 5, "#4F6BD8"); px(ctx, bx + 56, fy - 20, 20, 1, "#3A50A8");
  if (pet) {                                                        // mèo cưng nằm trên giường
    px(ctx, bx + 34, fy - 21, 11, 6, "#E0A23C"); px(ctx, bx + 32, fy - 18, 3, 3, "#E0A23C"); px(ctx, bx + 42, fy - 24, 3, 3, "#E0A23C");
  }
  // đi dạo: 0-0.45 đi sang giữa · 0.45-0.65 đứng ngắm (vẫy tay) · 0.65-1 đi tiếp sang phải
  const x0 = 8, xm = (W / 2 - 16) | 0, x1 = W - 60;
  const x = q < 0.45 ? x0 + (xm - x0) * (q / 0.45) : q < 0.65 ? xm : xm + (x1 - xm) * ((q - 0.65) / 0.35);
  const still = q >= 0.45 && q < 0.65;
  drawChar(ctx, av, still ? ((t / 500 | 0) % 2 ? BODY_WAVE : BODY_STAND) : walkSide(t), "happy", x | 0, fy - 48, 2.0);
}
