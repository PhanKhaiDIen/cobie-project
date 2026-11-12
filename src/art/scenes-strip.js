/* ================= DẢI TASKBAR — MỖI TRẠNG THÁI MỘT CẢNH RIÊNG (sprite 32×48) =================
   bar.js đặt canvas = 1/2 cửa sổ (STRIP_INNER 128 → canvas cao 64) và gọi
   renderStrip(ctx, av, state, t, W, H). Nhân vật 32×48 trên canvas (drawChar px=2).
   Sàn dày 10px: fy = H - 10; nhân vật đứng tại cy = fy - 48. */

let CUR_H = 64; // chiều cao canvas hiện tại — renderStrip cập nhật, các sự kiện ngoài trời bám theo
// hướng đi của walker theo x frame trước (để lật khung đi ngang) — key = object nhân vật
const WALK_LAST_X = new Map(), WALK_LEFT = new Map();

/* ---------- đội ngũ đồng nghiệp NPC ---------- */
const STAFF = [
  { gender: 0, skin: 2, hair: 4, wear: 3, hairColor: 1, shirt: 0, top: 8, bottom: 1, jacket: -1, jacketColor: 0, acc: -1 },  // nam spiky + hoodie (v9)
  { gender: 1, skin: 0, hair: 8, wear: 0, hairColor: 5, shirt: 3, top: 6, bottom: 6, jacket: -1, jacketColor: 0, acc: 1 },  // nữ hime hồng + sơ mi váy bút chì (v9)
  { gender: 0, skin: 1, hair: 2, wear: 4, hairColor: 0, shirt: 7, top: 6, bottom: 0, jacket: 0, jacketColor: 0, acc: 0 },    // nam undercut + vest công sở (v9)
  { gender: 1, skin: 3, hair: 2, wear: 2, hairColor: 3, shirt: 4, top: 7, bottom: 7, jacket: -1, jacketColor: 0, acc: 16 }, // nữ đuôi ngựa + len váy xếp ly (v9)
];
const NPC1 = STAFF[0], NPC2 = STAFF[1];
// GIỜ LÀM của người dùng (tab Thông tin → bar.js bơm WORK_STATS.workStart/workEnd) — mỗi công ty một giờ,
// sự kiện "đến giờ về", cơm trưa, team building… đều neo theo đây chứ không gắn cứng 9h-17h.
function workHours() {
  const ws = (typeof globalThis !== "undefined" && globalThis.WORK_STATS) || {};
  const start = ws.workStart != null && !isNaN(ws.workStart) ? Number(ws.workStart) : 9;
  const end = ws.workEnd != null && !isNaN(ws.workEnd) ? Number(ws.workEnd) : 18;
  return { start, end };
}
function fmtHour(h) {                           // 17.5 → "17:30"
  const m = Math.round((h % 1) * 60);
  return Math.floor(h) + ":" + String(m).padStart(2, "0");
}
// NGÀY ÂM LỊCH (chỉ cần mùng 1 / rằm để cúng thần tài) — thuật toán tuần trăng mới của Hồ Ngọc Đức, múi giờ +7.
function jdFromDate(dd, mm, yy) {
  const a = Math.floor((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3;
  return dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}
function newMoonDay(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180;
  let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let c = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  c += -0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr) - 0.0004 * Math.sin(dr * 3 * Mpr);
  c += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr)) - 0.0074 * Math.sin(dr * (M - Mpr));
  c += 0.0004 * Math.sin(dr * (2 * F + M)) - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  c += 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
                     : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Math.floor(jd1 + c - dt + 0.5 + 7 / 24);
}
function lunarDay(d) {                          // 1..30
  const jd = jdFromDate(d.getDate(), d.getMonth() + 1, d.getFullYear());
  const k = Math.floor((jd - 2415021.076998695) / 29.530588853);
  let start = newMoonDay(k + 1);
  if (start > jd) start = newMoonDay(k);
  return jd - start + 1;
}
// SỰ KIỆN CÔNG SỞ VN trong văn phòng theo ngày giờ thật + giờ làm của mình (FORCE_VN ép khi thử):
// "altar" cúng thần tài mùng 1/rằm, giờ đầu ca · "lunch" 11:45 gọi cơm trưa chung (ca có giờ trưa) ·
// "teambuild" thứ 6 cuối tháng, 1.5 giờ trước giờ tan — mặc áo đồng phục, sếp cầm loa dặn lịch đi.
// Ngoài văn phòng: "groupchat" (sceneSleep 23h-23h45) · "latepay" (sceneSalaryDay, 2 giờ đầu ca).
// bar.js ghi sổ sưu tầm theo VN_EVENT_BOOK (index trong EVENT_NAMES của recap.js).
// 28-30 (lộ trình bước 5, scenes-home.js + officeHigh): tiệc tân gia · kẹt xe giờ cao điểm · ngân hàng gọi (trễ trả góp)
const VN_EVENT_BOOK = { lunch: 23, groupchat: 24, altar: 25, teambuild: 26, latepay: 27, housewarm: 28, traffic: 29, bankcall: 30 };
function vnOfficeEvent() {
  const fv = typeof globalThis !== "undefined" && globalThis.FORCE_VN;
  if (fv) return ["altar", "lunch", "teambuild"].includes(fv) ? fv : null;
  const d = realDate(), hr = realHour(), { start, end } = workHours();
  const dow = d.getDay();
  if (dow === 0 || dow === 6) return null;
  const ld = lunarDay(d);
  if ((ld === 1 || ld === 15) && hr >= start && hr < start + 1) return "altar";
  if (start < 11.5 && end > 12.5 && hr >= 11.75 && hr < 12) return "lunch";
  const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  if (dow === 5 && d.getDate() + 7 > dim && !yepDayKey(d) && hr >= end - 1.5 && hr < end) return "teambuild";
  return null;
}
const UNIFORM = { shirt: 3, wear: 1 };          // áo thun cam đồng phục team building
// Hành vi của mỗi nhân viên — đổi ngẫu nhiên (deterministic) mỗi ~9 giây, lệch pha nhau.
// Bám GIỜ THẬT: 12-13h nghỉ trưa đa số rời bàn; chiều thứ 6 cả phòng lười hẳn.
function staffMood(idx, f) {
  const hr = realHour();
  const block = ((f / 32) | 0) + idx * 13;
  const r = ((block * 2654435761) ^ (idx * 97)) >>> 0;
  const roll = r % 8;
  if (hr >= 12 && hr < 13) return idx % 3 === 0 ? "type" : "away";            // giờ ăn trưa
  const wEnd = workHours().end;
  if (hr >= wEnd && hr < wEnd + 0.25) return "away";                          // đến giờ tan — cả phòng đứng dậy đi về
  if (saleDay()) return roll < 2 ? "type" : roll < 6 ? "shop" : roll === 6 ? "stretch" : "away";   // săn sale
  if (realDate().getDay() === 1 && hr < 12)                                   // sáng thứ Hai: zombie
    return roll < 2 ? "type" : roll < 5 ? "sleep" : roll === 5 ? "coffee" : roll === 6 ? "stretch" : "away";
  const friday = realDate().getDay() === 5 && hr >= 15;
  if (friday) {                                                               // chiều thứ 6
    return roll < 2 ? "type" : roll < 4 ? "slack" : roll === 4 ? "sleep"
         : roll === 5 ? "stretch" : "away";
  }
  return roll < 4 ? "type" : roll === 4 ? "sleep" : roll === 5 ? "slack" : roll === 6 ? "stretch" : "away";
}

/* ---------- NGÀY THẬT: sale ngày đôi, mùa lễ (dashboard ép qua globalThis.FORCE_DATE = "2026-12-12") ---------- */
function realDate() {
  return typeof globalThis !== "undefined" && globalThis.FORCE_DATE ? new Date(globalThis.FORCE_DATE) : new Date();
}
// globalThis.FORCE_HOLIDAY (dashboard / peek HOL=) ép một dịp lễ: saleDay / season / holiday đều nghe theo
// FORCE_DECOR (chỉ ép trang trí, scenes-fest.js) → coi như không phải ngày lễ để xem riêng lớp trang trí
const forcedHoliday = () => (typeof globalThis !== "undefined" && (globalThis.FORCE_HOLIDAY || (globalThis.FORCE_DECOR && "__decor"))) || null;
function saleDay() {                            // 9.9 · 10.10 · 11.11 · 12.12 → "11.11", ngày khác → null
  const fh = forcedHoliday();
  if (fh) return fh === "sale" ? "11.11" : null;
  const d = realDate(), m = d.getMonth() + 1;
  return m === d.getDate() && m >= 9 ? m + "." + m : null;
}
const TET_DATES = ["2026-02-17", "2027-02-06", "2028-01-26", "2029-02-13", "2030-02-03"];   // mùng 1 Tết
const MIDAUTUMN_DATES = ["2026-09-25", "2027-09-15", "2028-10-03", "2029-09-22", "2030-09-12"];   // rằm tháng 8 âm
// CAO ĐIỂM của mùa (hoạt cảnh); trang trí treo lâu hơn — xem holidayDecor() trong scenes-fest.js
function season() {                             // "tet" | "xmas" | "halloween" | null
  const fh = forcedHoliday();
  if (fh) return ["tet", "xmas", "halloween"].includes(fh) ? fh : null;
  const d = realDate(), m = d.getMonth() + 1, day = d.getDate();
  if (m === 12 && day >= 18 && day <= 26) return "xmas";
  if ((m === 10 && day >= 28) || (m === 11 && day === 1)) return "halloween";
  for (const s of TET_DATES) {
    const diff = (d - new Date(s + "T00:00:00")) / 86400000;
    if (diff >= -5 && diff < 9) return "tet";                      // tuần cuối trước nghỉ + tuần đầu đi làm lại
  }
  return null;
}
// NGÀY LỄ có HOẠT CẢNH RIÊNG (người đi lại + hiệu ứng + lời thoại) — ngày cụ thể ưu tiên hơn mùa, trừ Tết.
// "reunif" = 28-30/4 (trước nghỉ 30/4-1/5), "national" = 31/8-2/9: cả phòng xách vali về quê.
function holiday() {
  const fh = forcedHoliday();
  if (fh) return fh === "__decor" ? null : fh;
  const d = realDate(), m = d.getMonth() + 1, day = d.getDate();
  if (season() === "tet") return "tet";                            // Valentine trùng Tết → Tết
  if (m === 2 && day === 14) return "valentine";
  if (m === 3 && day === 8) return "women83";
  if (m === 4 && day >= 28 && day <= 30) return "reunif";
  if ((m === 8 && day === 31) || (m === 9 && day <= 2)) return "national";
  if (m === 10 && day === 20) return "women2010";
  if (m === 11 && day === 20) return "teacher";
  for (const s of MIDAUTUMN_DATES) {
    const diff = (d - new Date(s + "T00:00:00")) / 86400000;
    if (diff >= -4 && diff < 1) return "midautumn";
  }
  return season() || (saleDay() ? "sale" : null);
}
const HOLIDAY_LINES = {
  tet: ["CHÚC MỪNG NĂM MỚI!", "AN KHANG THỊNH VƯỢNG!", "LÌ XÌ ĐÂU SẾP ƠI?"],
  xmas: ["MERRY CHRISTMAS CẢ NHÀ!", "HO HO HO! QUÀ NÈ!", "SECRET SANTA CỦA AI ĐÂY?"],
  halloween: ["TRICK OR TREAT!", "BOO! SỢ CHƯA?", "AI TẮT ĐÈN ĐÓ?!"],
  valentine: ["CÓ AI TẶNG SÔ-CÔ-LA KHÔNG?", "F.A VẪN ĐI LÀM ĐỦ CÔNG", "HOA CỦA AI GIAO TỚI NÈ!"],
  women83: ["CHÚC CHỊ EM 8/3 VUI VẺ!", "HOA CHO CÁC CHỊ ĐÂY!", "HÔM NAY CHỊ EM NGHỈ TAY!"],
  women2010: ["CHÚC CHỊ EM 20/10 HẠNH PHÚC!", "HOA CHO CÁC CHỊ ĐÂY!", "TỐI NAY CÔNG TY BAO ĂN!"],
  teacher: ["20/11 TRI ÂN NGƯỜI DẪN DẮT!", "CẢM ƠN SẾP CẦM TAY CHỈ VIỆC!", "HOA CHO MENTOR NÈ!"],
  midautumn: ["BÁNH TRUNG THU CÔNG TY TẶNG!", "THẬP CẨM HAY ĐẬU XANH?", "TỐI NAY RƯỚC ĐÈN KHÔNG?"],
  sale: ["ĐƠN CỦA AI ĐÂY?", "CHỐT ĐƠN XONG RỒI LÀM TIẾP", "SHIPPER LẠI TỚI KÌA!"],
  reunif: ["SẮP NGHỈ LỄ 30/4 RỒI!", "VÉ XE VỀ QUÊ CÓ CHƯA?", "CHIỀU NAY CHO VỀ SỚM ĐI SẾP!"],
  national: ["MỪNG QUỐC KHÁNH 2/9!", "NGHỈ LỄ ĐI ĐÂU CẢ NHÀ?", "VỀ QUÊ THÔI!"],
};
function spHeart(ctx, x, y, c) {                // trái tim 5×4
  px(ctx, x, y, 2, 2, c); px(ctx, x + 3, y, 2, 2, c); px(ctx, x, y + 1, 5, 2, c); px(ctx, x + 1, y + 3, 3, 1, c); px(ctx, x + 2, y + 4, 1, 1, c);
}
function spStarLantern(ctx, x, y, c) {          // đèn ông sao 7×7
  px(ctx, x + 3, y, 1, 7, c); px(ctx, x, y + 3, 7, 1, c); px(ctx, x + 1, y + 1, 5, 5, c);
  px(ctx, x + 3, y + 3, 1, 1, "#FBE79B");
}
function spBouquet(ctx, x, y) {                 // bó hoa cầm tay ~8×10
  px(ctx, x + 3, y + 5, 2, 5, "#3E7A4E"); px(ctx, x + 1, y + 6, 6, 2, "#F5EFDD");
  [["#E0588A", 0, 1], ["#F2C14E", 3, 0], ["#C8322B", 5, 2], ["#FF8FA8", 2, 3]].forEach(([c, dx, dy]) => px(ctx, x + dx, y + dy, 3, 3, c));
}
// NGỦ GỤC XUỐNG BÀN (BODY_SLEEP1/2): chữ Z to dần bay lên, bóng mũi phồng rồi vỡ, thỉnh thoảng "khò khò".
// (sx, cy) = chỗ ngồi; vẽ SAU bàn để không bị màn hình che. seed lệch nhịp giữa các bàn.
function spSnore(ctx, sx, cy, t, seed) {
  const T = t + seed * 911;
  const hx = sx + 36, hy = cy + 21;                                // mũi của đầu úp trên bàn (charsheet SLEEP_HEAD)
  const ph = (T % 2400) / 2400;                                    // bóng mũi theo nhịp thở 2.4 giây
  if (ph < 0.75) {                                                 // phồng từ mũi lên, đáy chạm mặt bàn
    const r = 1 + Math.floor(ph * 4.5), by = hy - r * 2;
    px(ctx, hx, by + 1, r * 2 + 1, r * 2 - 1, "#7FC4E8"); px(ctx, hx + 1, by, r * 2 - 1, r * 2 + 1, "#7FC4E8");
    px(ctx, hx + 1, by + 1, r * 2 - 1, r * 2 - 1, "#B8E4F8"); px(ctx, hx + 1, by + 1, 1, 1, "#FFFFFF");
  } else if (ph < 0.83) {                                          // vỡ "bụp"
    [[-3, -2], [2, -3], [3, 1], [-2, 2]].forEach(([dx, dy]) => px(ctx, hx + dx, hy + dy, 1, 1, "#C9E8F5"));
  }
  for (let i = 0; i < 3; i++) {                                    // 3 chữ Z nối đuôi nhau bay chéo lên
    const q = ((T / 2200) + i / 3) % 1, n = 3 + Math.round(q * 3);
    const zx = (sx + 26 + q * 16 + Math.sin(q * 7) * 2) | 0, zy = (cy + 8 - q * 26) | 0;
    if (zy < 2) continue;
    const zee = (ox, oy, c) => {
      px(ctx, ox, oy, n, 1, c); px(ctx, ox, oy + n - 1, n, 1, c);
      for (let k = 1; k < n - 1; k++) px(ctx, ox + n - 1 - k, oy + k, 1, 1, c);
    };
    zee(zx + 1, zy + 1, "#3A4466");                                // bóng đổ cho nổi trên trời sáng
    zee(zx, zy, q < 0.7 ? "#FFFFFF" : "#DDE4F2");
  }
  if (Math.floor(T / 4800) % 2 === 0 && (T % 4800) < 1600) {       // "KHÒ… KHÒ…"
    ctx.fillStyle = "#F2C14E"; ctx.font = "bold 7px monospace"; ctx.fillText("KHÒ KHÒ", sx + 30, cy + 2);
  }
}
// NGƯỜI ĐI LẠI NGÀY LỄ (sau dãy bàn, chu kỳ 24 giây): từ cửa đi tới chỗ ngồi → đứng làm "việc của dịp" → quay ra.
// Dùng NPC KHÔNG ngồi bàn (sếp, shipper, IT) để không trùng người đang ngồi. leave = đi một chiều từ bàn ra cửa (về quê).
const HOLIDAY_ACTOR = {   // [người, chỗ đích (slot), đạo cụ, đội đầu, đi về]
  tet: ["BOSS", 2, "lixi"], xmas: ["BOSS", 2, "sack", "santa"], halloween: ["ITGUY", 1, "candy", "pumpkin"],
  valentine: ["SHIPPER", 1, "flower"], women83: ["BOSS", 1, "flower"], women2010: ["BOSS", 1, "flower"],
  teacher: ["ITGUY", -1, "flower"], midautumn: ["BOSS", 2, "mooncake"], sale: ["SHIPPER", 3, "parcel"],
  reunif: ["ITGUY", 2, "suitcase", null, true], national: ["ITGUY", 2, "suitcase", null, true],
};
function holidayActor(ctx, hol, W, fy, cy, t, f, doorX, SLOTS) {
  const cfg = HOLIDAY_ACTOR[hol];
  if (!cfg) return;
  const [whoName, slot, prop, head, leave] = cfg;
  const who = { BOSS, SHIPPER, ITGUY }[whoName];
  const lerp = (a, b, p) => (a + (b - a) * Math.max(0, Math.min(1, p))) | 0;
  const ph = (t % 24000) / 24000;
  // 20/11: sếp đứng ở cửa nhận hoa, IT ôm hoa đi tới
  if (hol === "teacher") drawChar(ctx, BOSS, ph >= 0.3 && ph < 0.6 ? ((t / 400) % 2 < 1 ? BODY_CLAP1 : BODY_CLAP2) : BODY_STAND,
    "happy", doorX - 4, cy, 2.0, true);                            // sếp đứng cửa, vỗ tay nhận hoa
  const target = slot < 0 ? doorX - 30 : ((W * SLOTS[slot]) | 0) - 34;
  let x, flip, pose = walkSide(t), standing = false, sp = 0;
  if (leave) {                                                      // xách vali từ bàn ra cửa
    if (ph >= 0.8) return;
    x = lerp(target, doorX - 4, ph / 0.8); flip = false;
  } else if (ph < 0.3) { x = lerp(doorX - 4, target, ph / 0.3); flip = true; }
  else if (ph < 0.6) {                                              // đứng ở bàn: trao tận tay (IT thì ôm đồ trước ngực)
    // đứng bên trái chỗ ngồi (hay bên trái sếp ở cửa ngày 20/11) → quay PHẢI về phía người nhận
    x = target; flip = false; standing = true; sp = (ph - 0.3) / 0.3;
    pose = whoName === "ITGUY" ? (sp < 0.5 ? BODY_CARRY1 : BODY_CARRY2) : (sp < 0.35 ? BODY_GIVE1 : BODY_GIVE2);
  }
  else if (ph < 0.9) { x = lerp(target, doorX - 4, (ph - 0.6) / 0.3); flip = false; }
  else return;
  if (prop === "sack") {                                            // bao quà ông già Noel đeo sau lưng
    const bx = flip ? x + 20 : x + 2;
    spSil(ctx, bx, cy + 14, [[0, 2, 10, 12, "#8C5A30"], [2, 0, 6, 3, "#C9C4D4"]]);
  }
  drawChar(ctx, who, pose, "happy", x, cy, 2.0, flip);
  if (head === "santa") {                                           // mũ + râu ông già Noel
    px(ctx, x + 9, cy - 1, 14, 4, "#D62B2B"); px(ctx, flip ? x + 6 : x + 20, cy - 4, 5, 4, "#D62B2B");
    px(ctx, flip ? x + 4 : x + 24, cy - 5, 3, 3, "#FFFFFF"); px(ctx, x + 8, cy + 3, 16, 2, "#FFFFFF");
    px(ctx, x + 10, cy + 12, 12, 5, "#FFFFFF"); px(ctx, x + 12, cy + 17, 8, 2, "#FFFFFF");
  } else if (head === "pumpkin") {                                  // đầu bí ngô
    spSil(ctx, x + 8, cy, [[0, 1, 16, 14, "#E07A1F"], [7, -2, 2, 3, "#3E7A4E"]]);
    px(ctx, x + 11, cy + 5, 3, 3, "#1E1826"); px(ctx, x + 18, cy + 5, 3, 3, "#1E1826");
    px(ctx, x + 12, cy + 10, 8, 2, f % 2 ? "#F2C14E" : "#1E1826");
  }
  // tay cầm đạo cụ: lúc TRAO (có ảnh động tác) tay vươn xa hơn, cao ngang ngực
  const giving = standing && whoName !== "ITGUY" && npcHasAct(who.model, "give");
  const hx = giving ? (flip ? x - 6 : x + 30) : flip ? x + 2 : x + 22, hy = giving ? cy + 18 : cy + 22;
  if (prop === "lixi") { px(ctx, hx, hy, 5, 7, "#D62B2B"); px(ctx, hx + 1, hy + 2, 3, 2, "#F2C14E"); }
  else if (prop === "candy") { px(ctx, hx, hy + 2, 7, 6, "#E07A1F"); px(ctx, hx + 1, hy + 1, 5, 1, "#1E1826"); px(ctx, hx + 2, hy, 3, 1, "#E0588A"); }
  else if (prop === "flower") spBouquet(ctx, hx - 1, hy - 6);
  else if (prop === "mooncake") { px(ctx, hx - 1, hy + 1, 9, 7, "#C8322B"); px(ctx, hx - 1, hy + 1, 9, 2, "#F2C14E"); px(ctx, hx + 2, hy + 4, 3, 2, "#F2C14E"); }
  else if (prop === "parcel") { px(ctx, hx - 2, hy, 11, 8, "#C98B52"); px(ctx, hx + 3, hy, 1, 8, "#8C5A30"); px(ctx, hx - 2, hy + 3, 11, 1, "#8C5A30"); }
  else if (prop === "suitcase") { px(ctx, hx - 1, hy + 3, 8, 11, "#3A4466"); px(ctx, hx + 1, hy + 1, 4, 2, "#1E1826"); px(ctx, hx, hy + 13, 2, 2, "#1E1826"); px(ctx, hx + 5, hy + 13, 2, 2, "#1E1826"); }
  if (!standing) return;
  // việc của dịp lúc đứng ở bàn: quà / lì xì bay lên, tim, "BOO!"
  const rx = flip ? x - 6 : x + 30, ry = (cy + 6 - sp * 14) | 0;
  if (hol === "tet") { px(ctx, rx, ry, 5, 7, "#D62B2B"); px(ctx, rx + 1, ry + 2, 3, 2, "#F2C14E"); }
  else if (hol === "xmas") spSil(ctx, rx, ry, [[0, 2, 8, 6, "#3ECF7A"], [3, 2, 2, 6, "#D62B2B"], [0, 0, 8, 2, "#D62B2B"]]);
  else if (hol === "halloween") { ctx.fillStyle = "#E0303A"; ctx.font = "bold 9px monospace"; ctx.fillText("BOO!", rx - 4, cy - 2); }
  else if (["valentine", "women83", "women2010"].includes(hol)) for (let i = 0; i < 3; i++) spHeart(ctx, rx - 4 + i * 6, ry - i * 3, i % 2 ? "#FF8FA8" : "#E0588A");
  else if (hol === "midautumn") { px(ctx, rx, ry, 8, 6, "#C8322B"); px(ctx, rx, ry, 8, 2, "#F2C14E"); }
  else if (hol === "sale" && sp > 0.5) { px(ctx, target + 30, fy - 8, 10, 8, "#C98B52"); px(ctx, target + 34, fy - 8, 1, 8, "#8C5A30"); }
}
// hiệu ứng TRONG PHÒNG theo dịp (vẽ đè trên dãy bàn): cánh mai đào rơi, tim bay, đèn chập chờn, hộp hàng chất đống
function holidayRoom(ctx, hol, W, H, fy, t, f, doorX) {
  if (hol === "tet") {
    for (let i = 0; i < Math.ceil(W / 22); i++) {
      const x = ((i * 47 + Math.sin(t / 700 + i) * 6) % W + W) % W, y = 4 + ((t / (55 + (i % 5) * 7) + i * 29) % (fy - 4));
      px(ctx, x | 0, y | 0, 2, 2, i % 3 ? "#F2C14E" : "#FF8FA8");
    }
  } else if (hol === "valentine") {
    for (let i = 0; i < Math.ceil(W / 70); i++) {
      const x = (i * 83 + 20) % W, y = fy - ((t / 60 + i * 41) % (fy - 6));
      spHeart(ctx, (x + Math.sin(t / 500 + i) * 3) | 0, y | 0, i % 2 ? "#FF8FA8" : "#E0588A");
    }
  } else if (hol === "halloween") {             // đèn chập chờn 2 lần mỗi 9 giây
    const k = t % 9000;
    if (k < 250 || (k > 450 && k < 650)) dither(ctx, 0, 0, W, H, "#0E0B18", 2);
  } else if (hol === "sale") {                  // hộp hàng chất đống gần cửa, nhiều dần theo giờ
    const n = Math.max(1, Math.min(7, Math.floor(realHour() - 8)));
    for (let i = 0; i < n; i++) {
      const bx = doorX - 28 + (i % 3) * 9, by = fy - 8 - Math.floor(i / 3) * 7;
      px(ctx, bx, by, 9, 7, i % 2 ? "#C98B52" : "#B5793F"); px(ctx, bx + 4, by, 1, 7, "#8C5A30");
    }
  }
}
// HOẠT CẢNH NGOÀI KÍNH theo dịp (vẽ ngay sau bầu trời, trước khung kính): tuyết, trăng rằm, ma bay, pháo hoa Tết
function holidaySky(ctx, hol, W, skyB, t, night) {
  if (hol === "xmas") {                         // tuyết rơi ngoài kính
    for (let i = 0; i < Math.ceil(W / 9); i++) {
      const x = ((i * 53 + Math.sin(t / 900 + i) * 5) % W + W) % W, y = 4 + ((t / (40 + (i % 4) * 9) + i * 17) % (skyB - 6));
      px(ctx, x | 0, y | 0, i % 3 ? 1 : 2, i % 3 ? 1 : 2, "#FFFFFF");
    }
  } else if (hol === "midautumn") {             // trăng rằm to + đèn lồng bay
    const mx = (W * 0.66) | 0;
    px(ctx, mx, 6, 14, 14, night ? "#FBE79B" : "#F5EFDD"); px(ctx, mx + 2, 4, 10, 18, night ? "#FBE79B" : "#F5EFDD");
    px(ctx, mx - 2, 8, 18, 10, night ? "#FBE79B" : "#F5EFDD"); px(ctx, mx + 4, 10, 3, 2, "#E8D58A"); px(ctx, mx + 8, 14, 2, 2, "#E8D58A");
    for (let i = 0; i < 3; i++) {
      const lx = ((t / 70 + i * 140) % (W + 20)) - 10, ly = skyB - 10 - ((t / 90 + i * 30) % (skyB - 14));
      px(ctx, lx | 0, ly | 0, 4, 5, "#E0602B"); px(ctx, (lx | 0) + 1, (ly | 0) + 1, 2, 3, "#F2C14E");
    }
  } else if (hol === "halloween") {             // con ma trắng bay ngang kính
    const gx = ((t / 45) % (W + 40)) - 20, gy = 8 + Math.sin(t / 400) * 4;
    spSil(ctx, gx | 0, gy | 0, [[0, 0, 10, 9, "#F2EFE8"], [0, 9, 3, 3, "#F2EFE8"], [4, 9, 2, 2, "#F2EFE8"], [7, 9, 3, 3, "#F2EFE8"]]);
    px(ctx, (gx | 0) + 2, (gy | 0) + 3, 2, 2, "#1E1826"); px(ctx, (gx | 0) + 6, (gy | 0) + 3, 2, 2, "#1E1826");
  } else if (hol === "tet" && night) {          // pháo hoa giao thừa
    for (let b = 0; b < 2; b++) {
      const ph = ((t / 1600) + b * 0.5) % 1, cx = (W * (0.3 + b * 0.35)) | 0, cy0 = 10 + b * 4, r = ph * 12;
      for (let a = 0; a < 10; a++) px(ctx, cx + Math.cos(a * 0.63) * r | 0, cy0 + Math.sin(a * 0.63) * r | 0, 2, 2, b ? "#F2C14E" : "#E0588A");
    }
  }
}

/* ---------- helper chung ---------- */
function groundBand(ctx, W, H, a, b, line, accent) {
  const fy = H - 10;
  for (let x = 0; x < W; x += 10) px(ctx, x, fy, 10, 10, (x / 10) % 2 ? a : b);
  px(ctx, 0, fy, W, 1, line);
  px(ctx, 0, H - 2, W, 2, accent);
}
function spWindowP(ctx, x, y, night) {
  px(ctx, x - 1, y - 1, 36, 22, "#3E3A58");
  px(ctx, x, y, 34, 20, night ? "#1A2238" : "#9ED4E8");
  px(ctx, x + 16, y, 2, 20, "#3E3A58");
  px(ctx, x, y + 9, 34, 1, "#3E3A58");
  if (night) {
    px(ctx, x + 22, y + 3, 5, 5, "#F4EBC3");
    px(ctx, x + 5, y + 13, 1, 1, "#F4EBC3"); px(ctx, x + 11, y + 4, 1, 1, "#F4EBC3");
  } else {
    px(ctx, x + 4, y + 4, 9, 2, "#FFFFFF"); px(ctx, x + 9, y + 7, 8, 2, "#FFFFFF");
  }
}
function spPlant(ctx, x, fy) {
  px(ctx, x + 2, fy - 9, 13, 9, "#C8584E");
  px(ctx, x + 3, fy - 9, 11, 1, "#A23E36");
  px(ctx, x + 5, fy - 22, 4, 13, "#3E7A4E");
  px(ctx, x + 10, fy - 19, 4, 10, "#4E9B6F");
  px(ctx, x + 1, fy - 17, 4, 8, "#4E9B6F");
}
// Giờ NGOÀI ĐỜI THẬT — dashboard có thể ép bằng globalThis.FORCE_HOUR (0-24)
function realHour() {
  if (typeof globalThis !== "undefined" && globalThis.FORCE_HOUR != null) return globalThis.FORCE_HOUR;
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}
function spClock(ctx, x, y, f) {              // đồng hồ treo tường chạy GIỜ THẬT
  px(ctx, x - 1, y - 1, 13, 13, "#3E3A58");
  px(ctx, x, y, 11, 11, "#F5EFDD");
  const hr = realHour();
  const ha = ((hr % 12) / 12) * Math.PI * 2;
  const ma = ((hr % 1) * 60 / 60) * Math.PI * 2;
  for (let i = 1; i <= 2; i++)                // kim giờ
    px(ctx, x + 5 + Math.round(Math.sin(ha) * i), y + 5 - Math.round(Math.cos(ha) * i), 1, 1, "#1E1826");
  for (let i = 1; i <= 4; i++)                // kim phút
    px(ctx, x + 5 + Math.round(Math.sin(ma) * i * 0.9), y + 5 - Math.round(Math.cos(ma) * i * 0.9), 1, 1, "#565C6B");
  if (f % 2) px(ctx, x + 5, y + 5, 1, 1, "#B5382F");
}
function spFicus(ctx, x, fy) {
  px(ctx, x + 4, fy - 10, 13, 10, "#8F5E31");
  px(ctx, x + 5, fy - 10, 11, 1, "#6B4425");
  px(ctx, x + 3, fy - 29, 15, 14, "#3E7A4E");
  px(ctx, x, fy - 25, 8, 8, "#4E9B6F"); px(ctx, x + 13, fy - 26, 8, 9, "#4E9B6F");
  px(ctx, x + 6, fy - 34, 9, 8, "#4E9B6F");
}

/* ================= LÀM VIỆC & TĂNG CA — VĂN PHÒNG LẦU CAO, TƯỜNG KÍNH =================
   Nội thất hiện đại tông xám (bàn xám, màn hình phẳng, ghế đen tựa đầu, tủ hồ sơ be,
   cây nước, cửa thang máy). Tường kính nhìn ra trời: ngày mây trôi + nóc cao ốc,
   đêm sao + trăng + thành phố sáng đèn. */
const HI_DAY = {
  frame: "#2E3242", sill: "#565C6B", ceil: "#2E3242",
  wallR: "#4A4F62", wallLn: "#565C6B", skirt: "#3A3E50",
  floorA: "#4E5468", floorB: "#464C5E", floorLn: "#5E6478", accent: "#4F6BD8",
  desk: "#9AA2B5", deskLit: "#C3C9D8", deskDk: "#565C6B",
  cab: "#B5B0A4", cabDk: "#A8A398", door: "#C9C4B8",
};
const HI_NIGHT = {
  frame: "#232736", sill: "#3A3E50", ceil: "#1C202E",
  wallR: "#262A3A", wallLn: "#32364A", skirt: "#1E2230",
  floorA: "#2E3242", floorB: "#282C3C", floorLn: "#3A3E52", accent: "#7D5BC4",
  desk: "#565C6B", deskLit: "#6B7184", deskDk: "#3A3E50",
  cab: "#6B6860", cabDk: "#5E5C55", door: "#8F8B80",
};
// Chân trời thành phố bên dưới cửa kính (văn phòng ở lầu cao)
function skyline(ctx, W, yb, night, f) {
  for (let i = 0; i < Math.ceil(W / 70); i++) {               // lớp xa
    const bx = i * 73 + 20, h = 8 + (i % 3) * 2;
    px(ctx, bx, yb - h, 26, h, night ? "#181D33" : "#A8C6DD");
  }
  for (let i = 0; i < Math.ceil(W / 56); i++) {               // lớp gần: tháp có cửa sổ
    const bx = i * 59 + 4, h = 12 + (i * 7) % 9;
    px(ctx, bx, yb - h, 20, h, night ? "#1C2238" : "#7FA8C9");
    for (let wy = 2; wy < h - 2; wy += 4)
      for (let wx = 2; wx < 17; wx += 5)
        px(ctx, bx + wx, yb - h + wy, 2, 2,
           night ? ((i + wy + wx) % 3 ? "#F2C14E" : "#1C2238") : "#C9E2F0");
    if (i % 4 === 1) {                                        // ăng-ten + đèn báo không
      px(ctx, bx + 9, yb - h - 4, 1, 4, night ? "#3A3E50" : "#6B8FB5");
      if (f % 2) px(ctx, bx + 9, yb - h - 5, 1, 1, "#E0588A");
    }
  }
}
// BẦU TRỜI THEO GIỜ THẬT: đêm → bình minh → ngày → hoàng hôn → chạng vạng → đêm
const SKY_PHASES = {
  night:  { top: "#10142A", mid: "#141A33", cloud: null,      lit: true,  stars: true,  moon: true },
  dawn:   { top: "#F2B5A0", mid: "#E8909E", cloud: "#FBE9D8", lit: true,  stars: false, sun: [0.16, 26, "#FBE79B"] },
  day:    { top: "#9EDCF2", mid: "#8FD0EC", cloud: "#FFFFFF", lit: false, stars: false },
  sunset: { top: "#F2A65E", mid: "#E8778A", cloud: "#FBD9C0", lit: false, stars: false, sun: [0.80, 24, "#F2C14E"] },
  dusk:   { top: "#6E5A9E", mid: "#4A4580", cloud: "#8E7FB5", lit: true,  stars: true },
};
function dayPhase(hr) {
  if (hr < 5.5 || hr >= 19.5) return "night";
  if (hr < 7.5) return "dawn";
  if (hr < 16) return "day";
  if (hr < 18.3) return "sunset";
  return "dusk";
}
function skyReal(ctx, W, y0, y1, f) {
  const P = SKY_PHASES[dayPhase(realHour())];
  px(ctx, 0, y0, W, y1 - y0, P.mid);
  px(ctx, 0, y0, W, 7, P.top);
  if (P.stars)
    for (let i = 0; i < Math.ceil(W / 40); i++)
      px(ctx, (i * 41 + 13) % W, y0 + (i * 7) % 16 + 2, 1, 1, "#F4EBC3");
  if (P.moon) {
    px(ctx, (W * 0.72) | 0, y0 + 3, 9, 9, "#F4EBC3");
    px(ctx, (W * 0.72 + 3) | 0, y0 + 5, 5, 5, P.mid);         // trăng khuyết
  }
  if (P.sun) {                                                // mặt trời thấp (bình minh/hoàng hôn)
    const [sp, sy, sc] = P.sun;
    px(ctx, (W * sp) | 0, y0 + sy - 4, 8, 8, sc);
    dither(ctx, (W * sp - 4) | 0, y0 + sy - 8, 16, 14, sc, 2);
  }
  if (P.cloud)
    [[0.08, 7, 16], [0.38, 11, 20], [0.66, 5, 14], [0.90, 12, 18]].forEach(([p, yy, w]) => {
      const cx = ((W * p + f) % (W + w)) - w;                 // mây trôi chậm
      px(ctx, cx, y0 + yy, w, 3, P.cloud); px(ctx, cx + 3, y0 + yy - 2, w - 8, 2, P.cloud);
    });
  if (!P.stars && !P.sun) {                                   // chim chỉ bay ban ngày
    const bx = (W * 0.55 + f * 2) % W;
    px(ctx, bx, y0 + 8, 2, 1, "#3A4152"); px(ctx, bx + 3, y0 + 7, 2, 1, "#3A4152");
  }
  skyline(ctx, W, y1, P.lit, f);
}
/* ---------- SỰ KIỆN NGẪU NHIÊN (mỗi ~5-10 phút một lần) ----------
   0 Người Nhện đu qua · 1 máy bay bay ngang · 2 người lau kính (ngoài cửa kính)
   3 sếp la nhân viên ngủ gật · 4 người rời văn phòng · 5 đứng uống nước
   6 đi vệ sinh (ra cửa rồi quay lại) — ban đêm chỉ còn sự kiện ngoài trời. */
const BOSS = { model: "boss", gender: 0, skin: 1, hair: 9, wear: 7, hairColor: 0, shirt: 7, top: 6, bottom: 0, jacket: 1, jacketColor: 0, acc: 18 };    // sếp quiff + gile sơ mi (v9)
const COURIER = { model: "courier", gender: 1, skin: 1, hair: 4, wear: 7, hairColor: 2, shirt: 7, top: 2, bottom: 2, jacket: -1, jacketColor: 0, acc: 9 }; // chị văn thư búi cao + cardigan (v9)
const CLEANER = { model: "cleaner", gender: 1, skin: 2, hair: 5, wear: 3, hairColor: 7, shirt: 0, top: 0, bottom: 3, jacket: -1, jacketColor: 0, acc: 12 }; // cô lao công pixie + hoodie (v9)
const SHIPPER = { model: "shipper", gender: 0, skin: 1, hair: 1, wear: 3, hairColor: 4, shirt: 3, top: 8, bottom: 5, jacket: -1, jacketColor: 0, acc: 20 }; // shipper đầu đinh + hoodie vàng (v9)
const ITGUY   = { model: "it", gender: 0, skin: 0, hair: 3, wear: 2, hairColor: 1, shirt: 1, top: 1, bottom: 1, jacket: -1, jacketColor: 0, acc: 0 };  // anh IT xoăn ngắn + polo (v9)

/* 21 sự kiện:
   NGOÀI KÍNH: 0 Người Nhện · 1 máy bay · 2 lau kính · 8 bồ câu đậu bệ · 9 drone giao hàng
               10 máy bay kéo băng rôn · 11 mưa+chớp+cầu vồng · 12 pháo hoa (đêm) · 13 UFO (hiếm)
   TRONG VP:   3 sếp la ngủ gật · 4 rời văn phòng · 5 uống nước · 6 đi WC · 7 văn thư giao giấy
               14 sếp đi tuần (ai lười vội cày) · 15 lao công đẩy xe · 16 mất điện
               17 shipper trà sữa · 18 sinh nhật · 19 IT sửa máy · 20 mèo văn phòng */
// văn thư (sự kiện 7): chỗ đứng trao giấy ở từng bàn còn vừa màn hình, từ phải (cửa) sang trái — đứng ở ĐẦU BÀN bên
// phải, ĐỐI DIỆN người ngồi (người ngồi quay phải nhìn màn hình), quay TRÁI đưa giấy qua mặt bàn. Không đứng sau lưng
// ghế (người dùng: "phải đưa trước mặt"), không đứng sát màn hình (bị che). Trả về [{x, sx}] (sx = chỗ ngồi).
function COURIER_STOPS(W, SLOTS, wr) {
  return SLOTS.map((p) => ({ sx: (W * p) | 0 })).filter((s) => s.sx + 66 < wr)
    .map((s) => ({ x: s.sx + 62, sx: s.sx })).sort((a, b) => b.x - a.x);
}
// (7 văn thư 30 giây: dừng giao giấy ở TỪNG bàn)
const EVT_DUR = [9000, 9000, 20000, 13000, 11000, 12000, 16000, 30000,
                 12000, 10000, 14000, 26000, 14000, 9000,
                 18000, 18000, 8000, 20000, 16000, 16000, 16000];
const POOL_DAY = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 19, 20];
const POOL_NIGHT = [0, 1, 2, 8, 9, 10, 11, 12];
// ƯU TIÊN SỰ KIỆN CHƯA GẶP (12/11/2026 — người chơi thường chỉ ở ~2 tháng, phải kịp thấy gần đủ sổ sưu tầm):
// bar.js bơm globalThis.SEEN_EVENTS = seenEvents. Loại bốc được đã gặp mà pool còn loại chưa gặp → 70% đổi sang loại
// chưa gặp. UFO (13) chưa từng gặp: 1/8 thay vì 1/29 (bảo hiểm sự kiện hiếm). Mèo (20) chỉ tính "đã gặp" khi gặp cả
// capybara (21, chu kỳ lẻ). Chốt MỘT lần cho cả chu kỳ (EVT_PICK) — không thì vừa gặp (sổ ghi) lại đổi loại giữa chừng.
// Chưa có sổ (dashboard, peek, recap) → bốc thuần như cũ.
const EVT_PICK = new Map();
function pickEventType(cycle, r, night) {
  const key = cycle * 2 + (night ? 1 : 0);
  if (EVT_PICK.has(key)) return EVT_PICK.get(key);
  const pool = night ? POOL_NIGHT : POOL_DAY;
  const seen = typeof globalThis !== "undefined" ? globalThis.SEEN_EVENTS : null;
  let type = pool[r % pool.length];
  if (((r >>> 12) % (seen && !seen[13] ? 8 : 29)) === 0) type = 13;   // UFO — hiếm, gặp là hên
  else if (seen) {
    const had = (ty) => (ty === 20 ? seen[20] && seen[21] : seen[ty]);
    const fresh = pool.filter((ty) => !had(ty));
    if (fresh.length && had(type) && (r >>> 5) % 10 < 7) type = fresh[(r >>> 16) % fresh.length];
  }
  if (seen) {
    if (EVT_PICK.size > 400) EVT_PICK.clear();
    EVT_PICK.set(key, type);
  }
  return type;
}
function officeEvent(t, night) {
  // Dashboard test có thể ép sự kiện qua globalThis.FORCE_EVENT = { type, k }
  if (typeof globalThis !== "undefined" && globalThis.FORCE_EVENT) {
    const fe = globalThis.FORCE_EVENT;
    return { type: fe.type, k: Math.max(0, Math.min(1, fe.k)), ms: 0 };
  }
  const PERIOD = 330000;                                     // mỗi chu kỳ ~5.5 phút có 1 sự kiện
  const cycle = Math.floor(t / PERIOD);
  const r = ((cycle * 2654435761) ^ 0x9E37) >>> 0;
  const type = pickEventType(cycle, r, night);
  const dur = EVT_DUR[type];
  const start = 10000 + ((r >>> 8) % (PERIOD - dur - 20000));
  const local = t - cycle * PERIOD - start;
  if (local < 0 || local > dur) return null;
  return { type, k: local / dur, ms: local };
}
// Hình ghép nhiều khối có VIỀN NGOÀI 1px (chuẩn pixel art): parts = [[dx, dy, w, h, màu], …].
// Lượt 1 vẽ viền (mỗi khối nở 1px), lượt 2 tô màu → viền chỉ còn ở mép ngoài cả hình.
function spSil(ctx, x, y, parts, oc = "#1E1826") {
  for (const p of parts) px(ctx, x + p[0] - 1, y + p[1] - 1, p[2] + 2, p[3] + 2, oc);
  for (const p of parts) px(ctx, x + p[0], y + p[1], p[2], p[3], p[4]);
}
// lật ngang danh sách khối trong hộp rộng bw (dùng khi hình đi sang trái)
const spFlip = (parts, bw) => parts.map(([dx, dy, w, h, c]) => [bw - dx - w, dy, w, h, c]);

function evSpidey(ctx, W, k, t, f) {           // Người Nhện đu tơ qua toà nhà: lượn theo vòng cung, bắn tơ "thwip!"
  const R = "#D0342C", Rd = "#8C2A24", B = "#2E4A9E", E = "#F5F7FA";
  const x = (-26 + k * (W + 52)) | 0;
  const sw = Math.sin(k * Math.PI * 6);                      // 3 nhịp đu
  const y = (9 + (1 - Math.abs(sw)) * 9) | 0;                // đáy cung thấp, hai đầu cao
  const lean = sw > 0 ? 1 : 0;
  px(ctx, x + 11, 3, 1, Math.max(1, y - 7), E);               // sợi tơ lên mái
  px(ctx, x + 12, 3, 1, Math.max(1, y - 7), "#C9CEDB");
  spSil(ctx, x, y, [
    [10, -5, 3, 9, R],                                       // tay phải giơ nắm tơ
    [2, 0, 9, 8, R],                                         // đầu
    [3, 8, 8, 6, R],                                         // thân
    [-3 + lean, 8, 6, 2, B], [-4 + lean, 7, 2, 2, R],        // tay trái duỗi sau (găng đỏ)
    [3, 14, 8, 3, B],                                        // hông
    [3, 17, 3, 5, B], [8, 17, 3, 3, B], [10, 19, 3, 2, B],   // chân co lượn
    [3, 22, 3, 2, R], [12, 19, 2, 3, R],                     // giày
  ]);
  px(ctx, x + 3, y + 2, 3, 2, E); px(ctx, x + 4, y + 4, 2, 1, E);   // mắt trắng hình giọt
  px(ctx, x + 8, y + 2, 3, 2, E); px(ctx, x + 8, y + 4, 2, 1, E);
  px(ctx, x + 6, y + 1, 1, 7, Rd); px(ctx, x + 3, y + 6, 7, 1, Rd); // vân lưới đầu
  px(ctx, x + 6, y + 9, 2, 3, "#1E1826"); px(ctx, x + 5, y + 10, 4, 1, "#1E1826"); // nhện trên ngực
  px(ctx, x + 3, y + 12, 8, 1, Rd);
  if (k > 0.35 && k < 0.65 && f % 6 < 3) {                   // bắn tơ ra phía trước
    px(ctx, x + 14, y + 4, 10, 1, E); px(ctx, x + 24, y + 2, 1, 5, E); px(ctx, x + 22, y + 3, 5, 1, E);
    ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 6px monospace"; ctx.fillText("thwip!", x + 18, y - 2);
  }
}
function evPlane(ctx, W, k, night, f) {       // máy bay chở khách bay ngang (phải → trái), vệt khói dài tan dần
  const x = (W + 30 - k * (W + 110)) | 0, y = 7;
  const body = night ? "#3A3E50" : "#F5F7FA", fin = night ? "#232736" : "#2E8A8A";
  for (let i = 0; i < 12; i++) {                             // vệt khói: đậm gần đuôi, thưa dần
    if (night) break;
    const cx = x + 40 + i * 6;
    if (i < 5 || i % 2 === 0) px(ctx, cx, y + 4 + (i > 6 ? 1 : 0), 5, 1, i < 4 ? "#FFFFFF" : "#E8F2F8");
  }
  spSil(ctx, x, y, [
    [0, 3, 3, 4, body],                                      // mũi
    [2, 2, 34, 6, body],                                     // thân
    [31, -4, 5, 7, fin], [34, -6, 3, 3, fin],                // đuôi đứng
    [33, 5, 7, 2, fin],                                      // cánh đuôi ngang
    [13, 7, 12, 3, night ? "#2E3242" : "#C9CEDB"],           // cánh chính
    [15, 9, 5, 3, night ? "#232736" : "#8A8FA0"],            // động cơ
  ], night ? "#14121F" : "#3A4152");
  px(ctx, x + 1, y + 4, 2, 1, night ? "#565C6B" : "#1E2230");          // kính buồng lái
  px(ctx, x + 4, y + 6, 30, 1, night ? "#2E3242" : "#2E8A8A");         // sọc thân
  for (let d = 6; d < 30; d += 3) px(ctx, x + d, y + 4, 1, 1, night ? "#FBE79B" : "#4F6BD8");  // cửa sổ (đêm sáng đèn)
  if (night) {                                               // đèn hàng không nhấp nháy
    if (f % 2) px(ctx, x + 18, y + 10, 1, 1, "#E0303A");
    if (!(f % 2)) px(ctx, x + 35, y - 6, 1, 1, "#FFFFFF");
  } else px(ctx, x + 33, y - 3, 2, 2, "#F2C14E");             // logo vàng trên đuôi
}
function evWasher(ctx, W, k, t) {             // người lau kính trên giàn treo: lau vòng tròn, bọt xà phòng, vệt kính sạch bóng
  const gx = (W * 0.30) | 0, gy = (5 + k * (CUR_H - 50)) | 0;  // tụt dần theo chiều cao kính
  for (let yy = 6; yy < gy - 8; yy += 7) {                   // phần kính đã lau: vệt sáng chéo
    px(ctx, gx + 6 + ((yy * 3) % 18), yy, 6, 1, "rgba(255,255,255,0.55)");
    px(ctx, gx + 8 + ((yy * 3) % 18), yy + 1, 3, 1, "rgba(255,255,255,0.35)");
  }
  px(ctx, gx + 2, 3, 1, gy + 8, "#565C6B"); px(ctx, gx + 33, 3, 1, gy + 8, "#565C6B");   // cáp treo
  const a = (t / 260) % (Math.PI * 2);                       // tay lau xoay tròn
  const hx = (gx + 20 + Math.cos(a) * 3) | 0, hy = (gy - 2 + Math.sin(a) * 3) | 0;
  dither(ctx, gx + 15, gy - 7, 12, 10, "#F5FBFF", 2);         // vùng đang lau loáng nước
  spSil(ctx, gx, gy, [
    [7, -6, 7, 3, "#E0A23C"],                                // mũ bảo hộ
    [7, -3, 7, 5, "#D9A077"],                                // mặt
    [6, 2, 9, 8, "#2F6FB5"],                                 // áo liền quần
    [hx - gx, hy - gy, 4, 2, "#D9A077"],                     // tay
    [0, 10, 36, 3, "#8A8FA0"],                               // sàn giàn
    [0, 4, 2, 6, "#8A8FA0"], [34, 4, 2, 6, "#8A8FA0"],       // lan can
    [25, 5, 7, 5, "#C8322B"],                                // xô nước
  ]);
  px(ctx, hx + 3, hy - 3, 2, 7, "#3A4152");                   // cây gạt kính
  px(ctx, gx + 8, gy - 1, 1, 1, "#241F1C"); px(ctx, gx + 12, gy - 1, 1, 1, "#241F1C");
  px(ctx, gx + 7, gy - 6, 7, 1, "#F5D27A");                   // viền sáng mũ
  px(ctx, gx + 9, gy + 3, 3, 3, "#F2C14E");                   // logo áo
  px(ctx, gx + 0, gy + 10, 36, 1, "#B5BAC8");
  px(ctx, gx + 26, gy + 5, 5, 1, "#9ED4E8");                  // nước trong xô
  for (let i = 0; i < 4; i++) {                              // bọt xà phòng bay lên
    const by = gy - 4 - ((t / 70 + i * 9) % 22), bx = gx + 22 + i * 3 + Math.sin(t / 300 + i) * 2;
    if (by > 4) px(ctx, bx | 0, by | 0, i % 2 ? 2 : 1, i % 2 ? 2 : 1, "#FFFFFF");
  }
}
function evPigeon(ctx, W, k, t) {             // đôi bồ câu đậu bệ kính: bay tới, gật gù mổ, rỉa lông rồi bay đi
  const sx = (W * 0.565) | 0, sill = CUR_H - 39;
  const bird = (bx, by, fly, peck, flap, face) => {
    const G = "#9AA2B5", Gd = "#7A8296", Wt = "#E8EDF2";
    let parts = [[0, 3, 4, 3, Gd], [3, 2, 11, 7, G], [12, -2, 6, 6, G], [17, 0, 3, 2, "#E0A23C"]];
    if (!fly) parts.push([5, 9, 2, 3, "#E0A23C"], [10, 9, 2, 3, "#E0A23C"]);
    if (peck) parts = parts.map((p) => (p[0] >= 12 ? [p[0], p[1] + 3, p[2], p[3], p[4]] : p));
    if (!face) parts = spFlip(parts, 20);
    spSil(ctx, bx, by, parts, "#3A3E50");
    const hx = face ? 14 : 4, hy = peck ? 2 : -1;
    px(ctx, bx + hx, by + hy, 2, 2, "#1E1826");                       // mắt
    px(ctx, bx + (face ? 12 : 6), by + 3, 3, 2, "#5FA88A");           // cổ óng ánh xanh
    px(ctx, bx + (face ? 13 : 5), by + 5, 2, 1, "#A275B8");
    px(ctx, bx + (face ? 5 : 6), by + 6, 7, 2, Wt);                   // bụng
    if (fly) {                                                        // cánh vỗ
      const up = flap ? -6 : 1;
      spSil(ctx, bx + 5, by + up, [[0, 0, 9, 3, "#B5BAC8"], [2, flap ? -2 : 3, 6, 2, "#C9CEDB"]], "#3A3E50");
    } else px(ctx, bx + (face ? 5 : 6), by + 3, 7, 3, Gd);            // cánh xếp
  };
  const pose = (k0, k1, x0) => {                             // bay vào [k0] → đậu → bay đi [k1]
    if (k < k0 || k > k1) return null;
    const a = (k - k0) / (k1 - k0);
    if (a < 0.18) { const p = a / 0.18; return { x: (x0 - 70 + 70 * p) | 0, y: (8 + (sill - 8) * p) | 0, fly: true, face: true }; }
    if (a > 0.86) { const p = (a - 0.86) / 0.14; return { x: (x0 + 80 * p) | 0, y: (sill - 22 * p) | 0, fly: true, face: true }; }
    return { x: x0, y: sill, fly: false, face: a < 0.5 };
  };
  const flap = Math.floor(t / 110) % 2;
  const p1 = pose(0, 1, sx), p2 = pose(0.22, 0.96, sx + 24);
  if (p1) bird(p1.x, p1.y, p1.fly, !p1.fly && Math.floor(t / 480) % 2, flap, p1.face);
  if (p2) bird(p2.x, p2.y, p2.fly, !p2.fly && Math.floor(t / 520 + 1) % 2, 1 - flap, p2.face);
  if (p1 && p2 && !p1.fly && !p2.fly && Math.floor(t / 900) % 3 === 0)   // tim nhỏ giữa đôi chim
    px(ctx, sx + 21, sill - 8, 3, 2, "#E0588A"), px(ctx, sx + 22, sill - 6, 1, 1, "#E0588A");
}
function evDrone(ctx, W, k, t, f) {           // drone 4 cánh giao hàng: cánh quạt quay, đèn chớp, thùng hàng đung đưa
  const x = (W + 20 - k * (W + 60)) | 0;
  const y = (8 + Math.sin(t / 380) * 2) | 0;
  const sway = Math.sin(t / 260) * 2;
  px(ctx, x + 12, y + 5, 1, 5, "#565C6B");                    // dây treo
  spSil(ctx, (x + 7 + sway) | 0, y + 10, [[0, 0, 12, 8, "#C98B52"], [-1, -1, 14, 2, "#B5793F"]]);   // thùng hàng
  px(ctx, (x + 12 + sway) | 0, y + 9, 2, 9, "#E0C080");         // băng keo
  px(ctx, (x + 9 + sway) | 0, y + 13, 2, 2, "#C8322B");          // tem đỏ
  spSil(ctx, x, y, [
    [0, 1, 24, 2, "#3A4152"],                                // khung tay
    [7, -1, 11, 5, "#565C6B"],                               // thân
    [10, 4, 5, 2, "#3A4152"],                                // camera dưới bụng
    [1, -1, 2, 2, "#3A4152"], [21, -1, 2, 2, "#3A4152"],     // trục motor
  ]);
  const blur = f % 2 ? 7 : 5;                                 // cánh quạt quay = vệt mờ đổi dài
  px(ctx, x + 2 - (blur >> 1), y - 2, blur, 1, "rgba(220,226,236,0.9)");
  px(ctx, x + 22 - (blur >> 1), y - 2, blur, 1, "rgba(220,226,236,0.9)");
  px(ctx, x + 9, y, 7, 1, "#8A8FA0");
  px(ctx, x + 16, y + 1, 1, 1, f % 2 ? "#4EC9A8" : "#E0303A");  // đèn chớp
}
// băng rôn đổi câu theo chu kỳ — kéo bằng máy bay cánh kép, vải gợn sóng
const BANNER_LINES = ["TĂNG LƯƠNG ĐI SẾP ƠI!", "THỨ 6 RỒI, VỀ SỚM THÔI!", "DEADLINE? KHÔNG QUEN!", "AI CHƯA ĂN TRƯA GIƠ TAY", "KPI LÀ GÌ, ĂN ĐƯỢC KHÔNG?"];
function evBanner(ctx, W, k, f, t) {
  const msg = BANNER_LINES[Math.floor((t || 0) / 330000) % BANNER_LINES.length];
  const bw = msg.length * 5 + 10;
  const x = (W + 20 - k * (W + bw + 60)) | 0, y = 7;
  for (let c = 0; c < bw; c += 2) {                          // vải băng rôn gợn sóng
    const wv = Math.round(Math.sin((c + (t || 0) / 40) / 6) * 1.5);
    px(ctx, x + 28 + c, y - 2 + wv, 2, 12, (c / 2) % 2 ? "#FFFFFF" : "#F4F1EA");
    px(ctx, x + 28 + c, y - 3 + wv, 2, 1, "#3A3E50"); px(ctx, x + 28 + c, y + 10 + wv, 2, 1, "#3A3E50");
  }
  px(ctx, x + 18, y + 3, 10, 1, "#565C6B");                   // dây kéo
  spSil(ctx, x, y, [
    [0, 2, 16, 4, "#E0A23C"],                                // thân máy bay nhỏ
    [3, -1, 9, 2, "#C8322B"], [3, 6, 9, 2, "#C8322B"],       // 2 tầng cánh
    [14, -2, 3, 5, "#E0A23C"],                               // đuôi
    [6, 1, 2, 2, "#9ED4E8"],                                 // buồng lái
  ]);
  px(ctx, x - 2, y + (f % 2 ? 0 : 3), 1, 6, "#C9CEDB");        // cánh quạt quay
  ctx.fillStyle = "#B5382F"; ctx.font = "bold 7px monospace";
  ctx.fillText(msg, x + 33, y + 6);
}
function evRain(ctx, W, k, t) {               // mưa trên kính + chớp + cầu vồng cuối mưa
  const glassH = CUR_H - 29;                  // chiều cao vùng kính
  if (k < 0.82) {
    ctx.fillStyle = "rgba(70,80,105,0.45)";                  // trời xám
    ctx.fillRect(0, 3, W, glassH);
    for (let i = 0; i < Math.ceil(W / 14); i++) {            // giọt mưa chảy dọc kính
      const rx = (i * 15 + 6) % W;
      const ry = 4 + ((t / 6 + i * 29) % (glassH - 4));
      px(ctx, rx, ry, 1, 4, "#C9E8F5");
      px(ctx, rx, ry + 5, 1, 1, "#9ED4E8");
    }
    const cycle = t % 6500;                                  // chớp loé
    if (cycle < 140) {
      ctx.fillStyle = cycle < 70 ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.3)";
      ctx.fillRect(0, 3, W, glassH);
      const lx = (W * 0.3) | 0;
      px(ctx, lx, 4, 2, 8, "#FFF3D6"); px(ctx, lx - 3, 11, 3, 2, "#FFF3D6");
      px(ctx, lx - 4, 13, 2, 9, "#FFF3D6");
    }
  } else {                                                   // cầu vồng VÒM LỚN sau mưa
    const colors = ["#C8584E", "#E0A23C", "#F2C14E", "#3E8E7E", "#4F6BD8", "#7D5BC4"];
    const cx = (W * 0.45) | 0, base = CUR_H - 27;            // chân vòm chạm chân trời
    colors.forEach((c, i) => {
      const rr = 33 - i * 2;
      for (let a = 0; a <= 60; a++) {
        const ang = (a / 60) * Math.PI;
        const yy = (base - Math.sin(ang) * rr) | 0;
        if (yy < 4) continue;
        px(ctx, (cx + Math.cos(ang) * rr * 1.6) | 0, yy, 3, 2, c);
      }
    });
  }
}
function evFireworks(ctx, W, k, t) {          // pháo hoa đêm: đuôi lửa bay lên → nổ 2 lớp toả tròn → kim tuyến rơi lấp lánh
  const PAL = [["#E0588A", "#FFB3C8"], ["#F2C14E", "#FFF3D6"], ["#4EC9A8", "#C8F7E6"], ["#7290DD", "#D0DCFF"], ["#F0622B", "#FFD0B0"]];
  [[0.22, 0], [0.42, 1100], [0.63, 500], [0.82, 1700]].forEach(([p, off], bi) => {
    const cyc = (t + off) % 2600, bx = (W * p) | 0, by = 9 + (bi % 2) * 7;
    const base = CUR_H - 30;
    const [c1, c2] = PAL[(bi + Math.floor((t + off) / 2600)) % PAL.length];
    if (cyc < 650) {                                         // pháo bay lên, đuôi lửa lắc nhẹ
      const yy = (base - (cyc / 650) * (base - by)) | 0, sx = bx + (Math.floor(cyc / 90) % 2);
      px(ctx, sx, yy, 1, 2, "#FFF3D6"); px(ctx, sx, yy + 2, 1, 3, "#F2C14E"); px(ctx, bx, yy + 6, 1, 2, "#8A5A2E");
      return;
    }
    const q = (cyc - 650) / 1950;                            // 0 → 1: nổ, nở, rơi, tắt
    const pr = Math.min(1, q * 1.7) * 13, drop = q * q * 6;
    if (q < 0.12) { px(ctx, bx - 2, by - 2, 5, 5, "#FFFFFF"); dither(ctx, bx - 6, by - 6, 13, 13, c2, 2); }   // chớp nổ
    const n = 16;
    for (let a = 0; a < n; a++) {
      if (q > 0.7 && (a + Math.floor(t / 120)) % 3 === 0) continue;  // cuối: tia lấp lánh tắt dần
      const ang = (a / n) * Math.PI * 2;
      const ex = bx + Math.cos(ang) * pr, ey = by + Math.sin(ang) * pr * 0.75 + drop;
      px(ctx, ex | 0, ey | 0, 2, 2, q < 0.55 ? c2 : c1);       // đầu tia
      const tx = bx + Math.cos(ang) * pr * 0.7, ty = by + Math.sin(ang) * pr * 0.52 + drop * 0.8;
      if (q < 0.75) px(ctx, tx | 0, ty | 0, 1, 1, c1);          // vệt đuôi
      if (a % 2 === 0 && q > 0.25) {                          // lớp trong nhỏ hơn
        const ix = bx + Math.cos(ang + 0.2) * pr * 0.45, iy = by + Math.sin(ang + 0.2) * pr * 0.34 + drop;
        px(ctx, ix | 0, iy | 0, 1, 1, "#FFFFFF");
      }
    }
    if (q > 0.45) for (let i = 0; i < 5; i++) {               // kim tuyến rơi
      const gy = by + 4 + (q - 0.45) * 30 + i * 3, gx = bx - 8 + i * 4 + Math.sin(t / 200 + i) * 1.5;
      if ((Math.floor(t / 100) + i) % 2) px(ctx, gx | 0, gy | 0, 1, 1, "#FBE79B");
    }
  });
}
function evUFO(ctx, W, k, t, f) {             // UFO — easter egg hiếm: đĩa bay dừng giữa trời, tia sáng HÚT BÒ lên rồi vụt đi
  // đi vào 0-0.3 · dừng hút bò 0.3-0.75 · tăng tốc biến mất 0.75-1
  const stopX = (W * 0.545) | 0;                         // tia rơi vào khoảng kính trống giữa 2 bàn
  let x;
  if (k < 0.3) x = (W + 30 - (k / 0.3) * (W + 30 - stopX)) | 0;
  else if (k < 0.75) x = stopX;
  else x = (stopX - ((k - 0.75) / 0.25) ** 2 * (stopX + 60)) | 0;
  const y = (8 + Math.sin(t / 250) * 2) | 0;
  const beamOn = k >= 0.33 && k < 0.73;
  if (beamOn) {                                              // tia hút: hình thang toả xuống, dither nhấp nháy
    const bot = CUR_H - 30;
    for (let yy = y + 8; yy < bot; yy += 2) {
      const half = 4 + ((yy - y - 8) / (bot - y - 8)) * 9;
      px(ctx, (x + 15 - half) | 0, yy, 1, 2, "#7CF0C0");
      px(ctx, (x + 15 + half) | 0, yy, 1, 2, "#7CF0C0");
      if ((yy / 2 + f) % 2 === 0) dither(ctx, (x + 16 - half) | 0, yy, (half * 2 - 1) | 0, 2, "#C8FFE6", 3);
    }
    const lift = (k - 0.33) / 0.4;                           // bò bay lên dần, xoay chân
    const cx = x + 10, cyw = (bot - 7 - lift * (bot - 7 - y - 9)) | 0;
    if (lift < 0.97) {
      spSil(ctx, cx, cyw, [[0, 1, 9, 5, "#F5F7FA"], [8, 0, 4, 4, "#F5F7FA"], [1, 6, 2, 2, "#F5F7FA"], [6, 6, 2, 2, "#F5F7FA"]], "#3A3E50");
      px(ctx, cx + 2, cyw + 2, 3, 2, "#1E1826"); px(ctx, cx + 6, cyw + 4, 2, 1, "#1E1826");   // đốm bò
      px(ctx, cx + 10, cyw + 2, 2, 2, "#F2A7B5");                                           // mõm hồng
      if (f % 4 < 2) { ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 6px monospace"; ctx.fillText("ò ó?!", cx - 4, cyw - 2); }
    }
  }
  spSil(ctx, x, y, [
    [9, -8, 12, 4, "#C9E8F5"], [7, -5, 16, 5, "#9ED4E8"],   // vòm kính
    [3, 0, 24, 2, "#C9CEDB"], [0, 2, 30, 3, "#9AA2B5"], [3, 5, 24, 2, "#5E6478"],   // đĩa bạc 3 tầng
    [12, 7, 6, 2, "#3A3E50"],                                // ống phát tia
  ], "#14121F");
  px(ctx, x + 12, y - 4, 6, 4, "#5FD18A");                    // người ngoài hành tinh
  px(ctx, x + 13, y - 3, 1, 2, "#1E1826"); px(ctx, x + 16, y - 3, 1, 2, "#1E1826");
  px(ctx, x + 13, y - 7, 1, 3, "#5FD18A"); px(ctx, x + 16, y - 7, 1, 3, "#5FD18A");
  px(ctx, x + 18 + (f % 2), y - 4, 1, 2, "#5FD18A");          // vẫy tay
  px(ctx, x + 10, y - 7, 3, 1, "#FFFFFF");                    // ánh kính
  [3, 8, 13, 18, 23, 27].forEach((d, i) =>                    // dàn đèn chạy vòng
    px(ctx, x + d, y + 3, 2, 1, ["#FFF3D6", "#E0588A", "#F2C14E"][(f + i) % 3]));
  if (k >= 0.75) for (let i = 1; i <= 3; i++)                 // vệt tốc độ khi vụt đi
    px(ctx, x + 30 + i * 5, y + 2 + (i % 2), 4, 1, "rgba(200,255,230,0.7)");
}
// ghế xoay có tựa đầu (kiểu asset pack); col = [màu bọc, viền sáng] — ghế player đổi theo cấp bậc
function spSeatChair(ctx, x, fy, col) {
  const [c0, c1] = col || ["#22262F", "#3A3E50"];
  px(ctx, x - 2, fy - 38, 6, 3, c0);          // tựa đầu
  px(ctx, x - 2, fy - 34, 6, 23, c0);
  px(ctx, x - 2, fy - 34, 6, 1, c1);
  px(ctx, x + 3, fy - 12, 23, 3, c0);         // nệm
  if (col) px(ctx, x + 3, fy - 12, 23, 1, c1);
  px(ctx, x + 13, fy - 9, 4, 6, "#1A1D26");   // trụ — khớp trọng tâm người ngồi
  px(ctx, x + 5, fy - 4, 21, 2, "#1A1D26");   // chân sao
  px(ctx, x + 4, fy - 3, 4, 3, "#14161E"); px(ctx, x + 23, fy - 3, 4, 3, "#14161E");
}
function spDeskLamp(ctx, x, deskTop, on) {
  px(ctx, x + 3, deskTop - 10, 2, 10, "#8A6510");
  px(ctx, x, deskTop - 14, 8, 5, "#E0A23C");
  px(ctx, x + 1, deskTop - 9, 6, 1, on ? "#FFE9A8" : "#B87E24");
  if (on) dither(ctx, x - 6, deskTop - 11, 20, 14, "#FFE9A8", 2);
}
// Bàn xám hiện đại + màn hình phẳng + hộc tủ. deco: 1 = sách đỏ, 2 = giấy tờ, 3 = đèn bàn
function spModernDesk(ctx, x, fy, P, on, f, deco, lampOn) {
  px(ctx, x, fy - 26, 42, 3, P.desk);
  px(ctx, x, fy - 26, 42, 1, P.deskLit);
  px(ctx, x + 2, fy - 23, 3, 23, P.deskDk);
  px(ctx, x + 30, fy - 23, 10, 23, P.deskDk);           // hộc tủ 3 ngăn
  [0, 7, 14].forEach((d) => px(ctx, x + 33, fy - 20 + d, 4, 1, P.deskLit));
  px(ctx, x + 6, fy - 43, 20, 13, "#1E2230");           // màn hình phẳng
  px(ctx, x + 8, fy - 41, 16, 9, on ? "#10141E" : "#0C0F18");
  if (on) {
    px(ctx, x + 9, fy - 40, 6 + (f % 2) * 4, 1, "#6FA8DC");
    px(ctx, x + 9, fy - 38, 10 - (f % 2) * 3, 1, "#6FA8DC");
    px(ctx, x + 9, fy - 36, 7, 1, "#3E6E9E");
    px(ctx, x + 9 + (f % 2) * 7, fy - 34, 2, 1, "#E8F6FB");
  }
  px(ctx, x + 14, fy - 30, 4, 4, "#1E2230");            // chân màn
  px(ctx, x + 2, fy - 28, 9, 2, "#2A2E3E");             // bàn phím
  px(ctx, x + 13, fy - 28, 3, 2, "#2A2E3E");            // chuột
  if (deco === 1) { px(ctx, x + 33, fy - 30, 4, 4, "#B5382F"); px(ctx, x + 34, fy - 29, 2, 1, "#E8EDF2"); }
  if (deco === 2) { px(ctx, x + 31, fy - 28, 7, 2, "#E8EDF2"); px(ctx, x + 32, fy - 29, 6, 1, "#FFFFFF"); }
  if (deco === 3) spDeskLamp(ctx, x + 32, fy - 26, lampOn);
}

/* ---- GÓC BÀN CỦA PLAYER (đồ mua bằng xu, src/shared/career.js) ----
   x = mép trái bàn (deskX). Ô: left = sau bàn phím, sát trái màn hình (rộng ≤ 5) ·
   right = bên phải màn hình x+29..x+41 · floor = gầm bàn x+6..x+29 (giữa chân bàn và hộc tủ). */
function spDecorLeft(ctx, id, x, fy, f) {
  const b = fy - 28, l = x + 1;                                       // đáy = sau bàn phím
  if (id === "pens") {                                                 // cốc bút
    px(ctx, l + 1, b - 9, 1, 4, "#C8322B"); px(ctx, l + 3, b - 10, 1, 5, "#F2C14E"); px(ctx, l + 2, b - 8, 1, 3, "#2A2E3E");
    px(ctx, l, b - 5, 5, 5, "#4F6BD8"); px(ctx, l, b - 5, 5, 1, "#7290DD");
  } else if (id === "cactus") {                                        // xương rồng mini
    px(ctx, l + 1, b - 10, 3, 7, "#3E8E5E"); px(ctx, l + 1, b - 10, 1, 7, "#62B87E");
    px(ctx, l + 4, b - 8, 1, 3, "#3E8E5E"); px(ctx, l, b - 7, 1, 2, "#3E8E5E");
    px(ctx, l + 2, b - 11, 1, 1, "#E0588A");
    px(ctx, l, b - 3, 5, 3, "#C98B52"); px(ctx, l, b - 3, 5, 1, "#E0B070");
  } else if (id === "duck") {                                          // vịt cao su gỡ bug
    px(ctx, l, b - 3, 5, 3, "#F2C14E"); px(ctx, l + 2, b - 6, 3, 3, "#F2C14E");
    px(ctx, l + 5, b - 5, 1, 1, "#F0622B"); px(ctx, l + 3, b - 5, 1, 1, "#1E1826");
    px(ctx, l, b - 3, 2, 1, "#FBE79B");
  } else if (id === "figure") {                                        // mô hình robot, mắt nháy
    px(ctx, l + 1, b - 3, 1, 3, "#8A8FA0"); px(ctx, l + 3, b - 3, 1, 3, "#8A8FA0");
    px(ctx, l, b - 7, 5, 4, "#C8322B"); px(ctx, l + 2, b - 6, 1, 2, "#F2C14E");
    px(ctx, l + 1, b - 10, 3, 3, "#B5BAC8"); px(ctx, l + 2, b - 9, 1, 1, f % 2 ? "#4EC9A8" : "#2C6A5E");
    px(ctx, l + 2, b - 12, 1, 2, "#8A8FA0");
  }
}
function spDecorRight(ctx, id, x, fy, f, lampOn) {
  const r = x + 29, d = fy - 26;                                      // d = mặt bàn
  if (id === "lamp") spDeskLamp(ctx, x + 32, d, lampOn);
  else if (id === "photo") {                                           // khung ảnh gia đình
    px(ctx, r + 2, d - 11, 9, 11, "#8F5E31"); px(ctx, r + 3, d - 10, 7, 8, "#9ED4E8");
    px(ctx, r + 3, d - 4, 7, 2, "#62B87E");
    px(ctx, r + 4, d - 7, 2, 3, "#E0588A"); px(ctx, r + 7, d - 8, 2, 4, "#4F6BD8");
    px(ctx, r + 4, d - 9, 2, 2, "#F5D4A8"); px(ctx, r + 7, d - 10, 2, 2, "#F5D4A8");
  } else if (id === "bonsai") {                                        // cây bonsai
    px(ctx, r + 1, d - 18, 6, 4, "#3E8E5E"); px(ctx, r + 6, d - 16, 6, 4, "#3E8E5E");
    px(ctx, r + 2, d - 18, 3, 1, "#62B87E"); px(ctx, r + 7, d - 16, 3, 1, "#62B87E");
    px(ctx, r + 5, d - 13, 2, 7, "#5C4332"); px(ctx, r + 3, d - 14, 3, 1, "#5C4332");
    px(ctx, r + 1, d - 6, 11, 2, "#C98B52"); px(ctx, r + 2, d - 4, 9, 4, "#B5793F");
  } else if (id === "coffee") {                                        // máy pha cà phê, hơi nóng bốc
    px(ctx, r + 1, d - 17, 10, 17, "#2A2E3E"); px(ctx, r + 1, d - 17, 10, 2, "#3A3E50");
    px(ctx, r + 3, d - 13, 6, 5, "#10141E");
    px(ctx, r + 4, d - 5, 4, 4, "#F5F7FA"); px(ctx, r + 5, d - 5, 2, 1, "#5C4332");
    px(ctx, r + 8, d - 16, 2, 1, f % 2 ? "#4EC9A8" : "#2C6A5E");
    px(ctx, r + 5, d - 8 - (f % 3), 1, 2, "#C9D8D2");
  } else if (id === "luckycat") {                                      // mèo thần tài vẫy tay
    px(ctx, r + 2, d - 10, 9, 10, "#F5F7FA"); px(ctx, r + 2, d - 16, 9, 7, "#F5F7FA");
    px(ctx, r + 1, d - 16, 1, 16, "#B5BAC8");
    px(ctx, r + 2, d - 18, 2, 2, "#F5F7FA"); px(ctx, r + 9, d - 18, 2, 2, "#F5F7FA");
    px(ctx, r + 3, d - 17, 1, 1, "#E0588A"); px(ctx, r + 9, d - 17, 1, 1, "#E0588A");
    px(ctx, r + 4, d - 13, 1, 1, "#1E1826"); px(ctx, r + 8, d - 13, 1, 1, "#1E1826");
    px(ctx, r + 2, d - 9, 9, 1, "#C8322B"); px(ctx, r + 6, d - 8, 1, 2, "#F2C14E");
    px(ctx, r + 4, d - 5, 5, 3, "#F2C14E");                            // đồng xu ôm trước bụng
    px(ctx, r + 11, d - 18 + (f % 2) * 2, 2, 5, "#F5F7FA");             // tay vẫy
  } else if (id === "trophy") {                                        // cúp nhân viên của tháng
    px(ctx, r + 3, d - 15, 7, 6, "#F2C14E"); px(ctx, r + 4, d - 14, 1, 3, "#FBE79B");
    px(ctx, r + 1, d - 14, 2, 3, "#E0A23C"); px(ctx, r + 10, d - 14, 2, 3, "#E0A23C");
    px(ctx, r + 5, d - 9, 3, 3, "#C98B52");
    px(ctx, r + 3, d - 6, 7, 6, "#5C4332"); px(ctx, r + 4, d - 4, 5, 1, "#F2C14E");
    if (f % 4 === 0) px(ctx, r + 11, d - 17, 1, 1, "#FFFFFF");
  } else if (id === "tank") {                                          // bể cá mini, cá bơi qua lại
    px(ctx, r, d - 13, 12, 13, "#2A2E3E"); px(ctx, r + 1, d - 12, 10, 10, "#7FB8D8");
    px(ctx, r + 1, d - 12, 10, 1, "#C9E8F5"); px(ctx, r + 1, d - 3, 10, 1, "#E0C080");
    px(ctx, r + 2, d - 8, 1, 5, "#3E8E5E"); px(ctx, r + 9, d - 7, 1, 4, "#3E8E5E");
    const sw = f % 8, fx = r + 2 + (sw < 4 ? sw : 8 - sw) * 1.5;
    px(ctx, fx | 0, d - 8, 3, 2, "#F0622B"); px(ctx, (fx | 0) + (sw < 4 ? -1 : 3), d - 8, 1, 2, "#E0A23C");
    px(ctx, r + 8, d - 6 - (f % 4) * 1.5, 1, 1, "#E8F6FB");
  } else if (id === "cat") {                                           // mèo cam béo ngủ, đuôi thò khỏi bàn
    const br = f % 4 < 2 ? 1 : 0;
    px(ctx, r - 1, d - 7 - br, 13, 7 + br, "#E0A23C");
    px(ctx, r + 2, d - 7 - br, 1, 3, "#B87E24"); px(ctx, r + 5, d - 7 - br, 1, 3, "#B87E24");
    px(ctx, r + 9, d - 9, 6, 6, "#E0A23C");
    px(ctx, r + 9, d - 11, 2, 2, "#E0A23C"); px(ctx, r + 13, d - 11, 2, 2, "#E0A23C");
    px(ctx, r + 10, d - 6, 2, 1, "#5C4332"); px(ctx, r + 13, d - 6, 1, 1, "#5C4332");
    px(ctx, r + 11, d - 4, 3, 1, "#F5F7FA");
    px(ctx, r - 2, d, 2, 5, "#E0A23C");                                // đuôi buông xuống mép bàn
    if (f % 4 >= 2) { ctx.fillStyle = "#8B93AD"; ctx.font = "6px monospace"; ctx.fillText("z", r + 15, d - 11); }
  }
}
function spDecorFloor(ctx, id, x, fy, f) {
  const u = x + 6;                                                    // gầm bàn: u..u+23
  if (id === "slippers") {                                             // dép tổ ong
    [2, 11].forEach((o) => {
      px(ctx, u + o, fy - 2, 8, 2, "#E8EDF2"); px(ctx, u + o + 1, fy - 3, 4, 1, "#4F6BD8");
      px(ctx, u + o + 2, fy - 1, 1, 1, "#B5BAC8"); px(ctx, u + o + 5, fy - 1, 1, 1, "#B5BAC8");
    });
  } else if (id === "noodles") {                                       // thùng mì tôm dự trữ
    px(ctx, u + 3, fy - 11, 17, 11, "#C98B52"); px(ctx, u + 3, fy - 11, 17, 1, "#E0B070");
    px(ctx, u + 10, fy - 11, 3, 3, "#E8DCC0");
    px(ctx, u + 5, fy - 7, 13, 5, "#C8322B"); px(ctx, u + 7, fy - 6, 9, 1, "#F2C14E"); px(ctx, u + 7, fy - 4, 6, 1, "#F5F7FA");
  } else if (id === "fan") {                                           // quạt mini, cánh quay
    px(ctx, u + 6, fy - 2, 11, 2, "#3A3E50"); px(ctx, u + 10, fy - 6, 3, 4, "#565C6B");
    px(ctx, u + 6, fy - 16, 11, 10, "#B5BAC8"); px(ctx, u + 7, fy - 15, 9, 8, "#E8EDF2");
    if (f % 2) px(ctx, u + 7, fy - 11, 9, 1, "#8A8FA0"); else px(ctx, u + 11, fy - 15, 1, 8, "#8A8FA0");
    px(ctx, u + 10, fy - 12, 3, 3, "#3A3E50");
  } else if (id === "pillow") {                                        // gối ôm ngủ trưa
    px(ctx, u, fy - 7, 22, 7, "#F8E3E8"); px(ctx, u, fy - 1, 22, 1, "#E0B8C4");
    px(ctx, u - 1, fy - 6, 1, 5, "#E0B8C4"); px(ctx, u + 22, fy - 6, 1, 5, "#E0B8C4");
    [3, 9, 15].forEach((o) => px(ctx, u + o, fy - 5 + (o % 2), 2, 2, "#E0588A"));
  } else if (id === "corgi") {                                         // corgi nằm ngủ, thở phập phồng
    const br = f % 4 < 2 ? 1 : 0;
    px(ctx, u + 2, fy - 7 - br, 16, 7 + br, "#E0A23C"); px(ctx, u + 4, fy - 2, 12, 2, "#F5F7FA");
    px(ctx, u, fy - 6, 2, 2, "#E0A23C");
    px(ctx, u + 16, fy - 9, 7, 7, "#E0A23C");
    px(ctx, u + 16, fy - 12, 2, 3, "#C47F22"); px(ctx, u + 21, fy - 12, 2, 3, "#C47F22");
    px(ctx, u + 20, fy - 5, 3, 3, "#F5F7FA"); px(ctx, u + 22, fy - 5, 1, 1, "#1E1826");
    px(ctx, u + 18, fy - 7, 2, 1, "#5C4332");
  }
}
// đặc quyền cấp bậc quanh chỗ player: thảm đỏ (vẽ TRƯỚC ghế) / bảng tên treo mép bàn (vẽ SAU bàn)
function spRankRug(ctx, sx, fy) {
  px(ctx, sx - 8, fy, 86, 3, "#8C1F2B"); px(ctx, sx - 8, fy, 86, 1, "#F2C14E"); px(ctx, sx - 8, fy + 2, 86, 1, "#5E1520");
}
function spNamePlate(ctx, x, fy, col) {
  px(ctx, x + 9, fy - 23, 16, 5, "#1E2230"); px(ctx, x + 10, fy - 22, 14, 3, col);
  px(ctx, x + 12, fy - 21, 10, 1, "#3A3E50");
}
// MÀN ĂN MỪNG THĂNG CHỨC (mọi cảnh): pháo giấy rơi + băng rôn giữa trần. p = { name, k 0..1 }
function spGiftBox(ctx, cx, fy, t) {            // hộp quà KPI: nắp bật lên, xu bay ra
  const open = Math.min(1, (t % 4000) / 1200), lid = (open * 8) | 0;
  px(ctx, cx - 9, fy - 14, 18, 14, "#C8322B"); px(ctx, cx - 9, fy - 14, 18, 1, "#F0622B");
  px(ctx, cx - 1, fy - 14, 3, 14, "#F2C14E");
  px(ctx, cx - 11, fy - 18 - lid, 22, 5, "#D9443C"); px(ctx, cx - 1, fy - 18 - lid, 3, 5, "#F2C14E");
  px(ctx, cx - 4, fy - 21 - lid, 3, 3, "#F2C14E"); px(ctx, cx + 2, fy - 21 - lid, 3, 3, "#F2C14E");
  if (open >= 1) for (let i = 0; i < 5; i++) {
    const k = ((t / 30 + i * 13) % 26) | 0;
    px(ctx, cx - 8 + i * 4, fy - 18 - k, 3, 3, k % 6 < 3 ? "#F2C14E" : "#FBE79B");
  }
}
function spPromo(ctx, W, H, t, p) {
  const cols = ["#F2C14E", "#E0588A", "#4EC9A8", "#6FA8DC", "#F0622B", "#FFFFFF"];
  for (let i = 0; i < 46; i++) {
    const x = ((i * 97) % W + Math.sin(t / 400 + i) * 4) | 0;
    const y = ((t / (14 + (i % 5) * 3) + i * 23) % (H + 10)) - 6;
    px(ctx, x, y | 0, i % 3 ? 2 : 1, i % 2 ? 2 : 1, cols[i % cols.length]);
  }
  const msg = p.msg || "THĂNG CHỨC: " + String(p.name || "").toUpperCase() + "!";   // msg: KPI, tiệc cuối năm…
  if (p.gift) {                                                      // hộp quà đặt sàn, ngay bên trái nhân vật mình
    const pp = globalThis.PLAYER_POS;
    spGiftBox(ctx, pp ? Math.max(12, (pp.x / SCENE_SCALE - 6) | 0) : (W * 0.5) | 0, H - 10, t);
  }
  const bw = msg.length * 5 + 16, bx = ((W - bw) / 2) | 0, by = 6 + (Math.floor(t / 300) % 2);
  px(ctx, bx - 1, by - 1, bw + 2, 15, "#5E1520"); px(ctx, bx, by, bw, 13, "#C8322B"); px(ctx, bx, by, bw, 1, "#F0622B");
  px(ctx, bx - 5, by + 3, 5, 9, "#8C1F2B"); px(ctx, bx + bw, by + 3, 5, 9, "#8C1F2B");
  ctx.fillStyle = Math.floor(t / 200) % 2 ? "#FBE79B" : "#FFFFFF"; ctx.font = "bold 8px monospace"; ctx.textAlign = "center";
  ctx.fillText(msg, W / 2, by + 10); ctx.textAlign = "left";
}
function spCabinetM(ctx, x, fy, P) {          // tủ hồ sơ be 3 ngăn
  px(ctx, x, fy - 32, 20, 32, P.cab);
  px(ctx, x, fy - 32, 20, 1, "#D8D4C8");
  for (let i = 0; i < 3; i++) {
    px(ctx, x + 2, fy - 28 + i * 10, 16, 8, P.cabDk);
    px(ctx, x + 7, fy - 25 + i * 10, 6, 1, "#565C6B");
  }
  px(ctx, x + 3, fy - 36, 4, 4, "#B5382F");   // sách đỏ trên nóc
  px(ctx, x + 10, fy - 36, 7, 4, "#4E9B6F"); px(ctx, x + 12, fy - 33, 3, 1, "#8F5E31");
}
function spCoolerM(ctx, x, fy, f) {           // cây nước hiện đại
  px(ctx, x + 1, fy - 22, 14, 22, "#2A2E3E");
  px(ctx, x + 2, fy - 21, 12, 2, "#3A3E50");
  px(ctx, x + 2, fy - 33, 12, 11, "#9ED4E8");
  px(ctx, x + 3, fy - 32, 3, 8, "#C9E8F5");
  if (f % 4 === 0) px(ctx, x + 7, fy - 30, 2, 2, "#E8F6FB");
  px(ctx, x + 4, fy - 17, 3, 2, "#9ED4E8"); px(ctx, x + 9, fy - 17, 3, 2, "#B5382F");
}
/* ---------- NỘI THẤT VĂN PHÒNG (v9) — đồ đặt sát vách kính, SAU dãy bàn ---------- */
function spPrinterStand(ctx, x, fy, f) {       // máy in trên kệ thấp (24 rộng)
  px(ctx, x, fy - 14, 24, 14, "#8F7A66"); px(ctx, x, fy - 14, 24, 1, "#B39A82");       // kệ gỗ
  px(ctx, x + 2, fy - 10, 9, 8, "#7A6756"); px(ctx, x + 13, fy - 10, 9, 8, "#7A6756");  // 2 cánh tủ
  px(ctx, x + 9, fy - 7, 1, 2, "#D9C9B0"); px(ctx, x + 14, fy - 7, 1, 2, "#D9C9B0");
  px(ctx, x + 3, fy - 23, 18, 9, "#E3E0D8"); px(ctx, x + 3, fy - 23, 18, 2, "#F5F3EE"); // thân máy in
  px(ctx, x + 5, fy - 17, 14, 2, "#3A3E50");                                            // khe giấy ra
  px(ctx, x + 7, fy - 16, 10, 3, "#FFFFFF");                                            // tờ giấy vừa in
  px(ctx, x + 6, fy - 27, 12, 4, "#F5EFDD"); px(ctx, x + 6, fy - 27, 12, 1, "#FFFFFF"); // khay giấy trên
  px(ctx, x + 18, fy - 21, 2, 1, f % 4 < 2 ? "#4EC9A8" : "#2C6A5E");                    // đèn nháy
}
function spBookshelf(ctx, x, fy) {             // kệ sách hồ sơ 4 tầng (26 rộng)
  px(ctx, x, fy - 42, 26, 42, "#6B4A33"); px(ctx, x + 1, fy - 41, 24, 40, "#3A2B20");
  const BK = ["#C8584E", "#4F6BD8", "#E0A23C", "#3E8E7E", "#7D5BC4", "#E8E4DA", "#D9718F"];
  for (let r = 0; r < 4; r++) {
    const by = fy - 41 + r * 10;
    px(ctx, x + 1, by + 9, 24, 1, "#8F6A4B");                                           // đợt kệ
    let bx = x + 2;
    for (let i = 0; bx < x + 22; i++) {
      const w = 2 + ((i + r) % 2), h = 6 + ((i * 3 + r) % 3);
      px(ctx, bx, by + 9 - h, w, h, BK[(i + r * 2) % BK.length]);
      bx += w + ((i + r) % 4 === 3 ? 2 : 0);
    }
  }
  px(ctx, x + 17, fy - 37, 6, 5, "#B5AE9C"); px(ctx, x + 18, fy - 36, 4, 3, "#F5EFDD"); // hộp hồ sơ tầng trên
}
function spWhiteboard(ctx, x, fy, f) {         // bảng trắng có chân (36 rộng)
  px(ctx, x + 3, fy - 20, 2, 20, "#8A8FA0"); px(ctx, x + 31, fy - 20, 2, 20, "#8A8FA0"); // chân
  px(ctx, x, fy - 2, 8, 2, "#565C6B"); px(ctx, x + 28, fy - 2, 8, 2, "#565C6B");
  px(ctx, x, fy - 46, 36, 27, "#8A8FA0"); px(ctx, x + 1, fy - 45, 34, 25, "#F5F7FA");    // mặt bảng
  px(ctx, x + 3, fy - 42, 12, 1, "#3A4466"); px(ctx, x + 3, fy - 39, 9, 1, "#8B93AD");   // tiêu đề + gạch đầu dòng
  px(ctx, x + 3, fy - 36, 11, 1, "#8B93AD"); px(ctx, x + 3, fy - 33, 7, 1, "#8B93AD");
  [[18, 5, "#4EC9A8"], [22, 9, "#4F6BD8"], [26, 7, "#E0A23C"], [30, 12, "#C8584E"]]      // biểu đồ cột
    .forEach(([dx, h, c]) => px(ctx, x + dx, fy - 24 - h, 3, h, c));
  px(ctx, x + 17, fy - 24, 17, 1, "#3A4466");
  px(ctx, x + 4, fy - 29, 5, 5, "#F2C14E"); px(ctx, x + 10, fy - 29, 5, 5, "#F8A8C0");   // giấy nhớ
  px(ctx, x + 2, fy - 20, 32, 2, "#B5BAC8");                                             // khay bút
  px(ctx, x + 6, fy - 21, 5, 1, "#C8584E"); px(ctx, x + 13, fy - 21, 5, 1, "#3A4466");
  if (f % 8 < 4) px(ctx, x + 31, fy - 43, 2, 2, "#C8584E");                              // nam châm đỏ nháy
}
function spCopier(ctx, x, fy, f) {             // máy photocopy đứng (24 rộng)
  px(ctx, x, fy - 30, 24, 30, "#D8D4CC"); px(ctx, x, fy - 30, 24, 2, "#F2EFE8");
  px(ctx, x + 1, fy - 34, 22, 4, "#B5B0A4"); px(ctx, x + 1, fy - 34, 22, 1, "#C9C4B8");  // nắp kính
  px(ctx, x + 15, fy - 26, 7, 4, "#2A2E3E"); px(ctx, x + 16, fy - 25, 3, 2, f % 6 < 3 ? "#6FA8DC" : "#3E6E9E"); // màn điều khiển
  px(ctx, x + 2, fy - 26, 10, 2, "#3A3E50");                                             // khe giấy
  px(ctx, x + 2, fy - 20, 20, 1, "#A8A398"); px(ctx, x + 2, fy - 12, 20, 1, "#A8A398");  // 2 khay giấy
  px(ctx, x + 9, fy - 17, 6, 1, "#8A8FA0"); px(ctx, x + 9, fy - 9, 6, 1, "#8A8FA0");
  px(ctx, x - 3, fy - 22, 4, 2, "#C9C4B8"); px(ctx, x - 3, fy - 23, 4, 1, "#FFFFFF");    // khay ra giấy bên hông
  px(ctx, x + 1, fy - 2, 3, 2, "#3A3E50"); px(ctx, x + 20, fy - 2, 3, 2, "#3A3E50");     // bánh xe
}
function spPalm(ctx, x, fy) {                  // chậu cây cao lá xoè (20 rộng)
  px(ctx, x + 5, fy - 11, 10, 11, "#E8E4DA"); px(ctx, x + 5, fy - 11, 10, 2, "#C4BFB2"); // chậu trắng
  px(ctx, x + 9, fy - 30, 2, 19, "#6B4A33");                                             // thân
  [[0, -34, 9, 3], [11, -36, 9, 3], [2, -40, 7, 3], [10, -42, 8, 3], [6, -46, 8, 4],
   [-1, -29, 8, 3], [13, -30, 8, 3]].forEach(([dx, dy, w, h], i) =>
    px(ctx, x + dx, fy + dy, w, h, i % 2 ? "#4E9B6F" : "#3E7A4E"));
  px(ctx, x + 8, fy - 38, 4, 5, "#3E7A4E");
}
function spBin(ctx, x, fy) {                   // thùng rác lưới (9 rộng)
  px(ctx, x, fy - 10, 9, 10, "#565C6B"); px(ctx, x, fy - 10, 9, 1, "#8A8FA0");
  px(ctx, x + 2, fy - 8, 1, 7, "#3A3E50"); px(ctx, x + 5, fy - 8, 1, 7, "#3A3E50");
  px(ctx, x + 2, fy - 12, 4, 3, "#F5EFDD");                                              // giấy vo tròn
}
function spCeilingAC(ctx, x, night) {          // máy lạnh âm trần (28 rộng)
  px(ctx, x, 0, 28, 5, night ? "#3A3E50" : "#C9CEDA");
  px(ctx, x + 2, 3, 24, 1, night ? "#232736" : "#8A8FA0");
  px(ctx, x + 2, 5, 24, 1, night ? "#2A2E3E" : "#AEB4C2");
  px(ctx, x + 24, 1, 2, 1, "#4EC9A8");
}
function spExitSign(ctx, x, y, f) {            // biển EXIT xanh trên cửa
  px(ctx, x, y, 16, 7, "#1E5E3A"); px(ctx, x + 1, y + 1, 14, 5, f % 6 ? "#3ECF7A" : "#2FA85F");
  px(ctx, x + 3, y + 2, 2, 3, "#FFFFFF"); px(ctx, x + 6, y + 3, 5, 1, "#FFFFFF");        // người chạy + mũi tên
  px(ctx, x + 10, y + 2, 1, 3, "#FFFFFF"); px(ctx, x + 11, y + 3, 2, 1, "#FFFFFF");
}
function spVending(ctx, x, fy, body) {          // máy bán nước/snack tự động (26 rộng) — body = màu vỏ
  px(ctx, x, fy - 44, 26, 44, body);
  px(ctx, x + 3, fy - 40, 15, 26, "#1A2238");
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    px(ctx, x + 4 + c * 5, fy - 38 + r * 6, 4, 5, ["#E0588A", "#F2C14E", "#4EC9A8"][(r + c) % 3]);
  px(ctx, x + 20, fy - 38, 4, 9, "#9ED4E8");
  px(ctx, x + 4, fy - 10, 13, 5, "#10141E");                                             // khay lấy hàng
}
function spArcade(ctx, x, fy, f) {             // máy game thùng (22 rộng)
  px(ctx, x, fy - 46, 22, 46, "#7D5BC4"); px(ctx, x, fy - 46, 22, 2, "#9B7FD8");
  px(ctx, x + 2, fy - 43, 18, 6, "#F2C14E"); px(ctx, x + 4, fy - 41, 14, 2, "#B5382F");  // biển tên
  px(ctx, x + 3, fy - 35, 16, 13, "#10141E");                                            // màn hình
  const c = ["#4EC9A8", "#E0588A", "#F2C14E", "#6FA8DC"][f % 4];
  px(ctx, x + 5 + (f % 3) * 3, fy - 32, 3, 3, c); px(ctx, x + 12, fy - 28 + (f % 2), 4, 2, "#E8F6FB");
  px(ctx, x + 5, fy - 25, 10, 1, "#3E6E9E");
  px(ctx, x - 1, fy - 22, 24, 5, "#5E429C");                                             // bàn điều khiển
  px(ctx, x + 4, fy - 25, 2, 4, "#1E1826"); px(ctx, x + 3, fy - 26, 4, 2, "#C8584E");    // cần gạt
  px(ctx, x + 12, fy - 21, 2, 2, "#F2C14E"); px(ctx, x + 16, fy - 21, 2, 2, "#4EC9A8");  // nút
  px(ctx, x + 6, fy - 12, 10, 8, "#5E429C"); px(ctx, x + 9, fy - 9, 4, 1, "#F2C14E");    // khe xu
}
function spBeanbag(ctx, x, fy, c, cDk) {       // ghế lười (26 rộng)
  px(ctx, x + 3, fy - 15, 20, 4, c); px(ctx, x + 1, fy - 12, 24, 9, c); px(ctx, x, fy - 6, 26, 6, cDk);
  px(ctx, x + 6, fy - 18, 12, 4, c); px(ctx, x + 8, fy - 11, 10, 3, cDk);
}
function spFloorLamp(ctx, x, fy, on) {         // đèn cây (14 rộng)
  px(ctx, x + 6, fy - 36, 2, 34, "#8A8FA0"); px(ctx, x + 2, fy - 2, 10, 2, "#565C6B");
  px(ctx, x, fy - 46, 14, 10, on ? "#F8E3A8" : "#B5AE9C"); px(ctx, x + 1, fy - 46, 12, 1, "#FFFFFF");
  if (on) dither(ctx, x - 6, fy - 36, 26, 22, "#F8E3A8", 3);
}
function spFrame(ctx, x, y, a, b) {            // tranh treo tường (16×12)
  px(ctx, x, y, 16, 12, "#1E1826"); px(ctx, x + 1, y + 1, 14, 10, a);
  px(ctx, x + 2, y + 6, 12, 5, b); px(ctx, x + 10, y + 2, 3, 3, "#FFF3D6");
}
// Bày đồ vào các KHOẢNG TRỐNG giữa 2 bàn liền nhau: bề rộng khoảng trống thay đổi theo W nên chỉ đặt
// những món còn vừa (canvas hẹp → ít đồ, không bao giờ đè lên bàn/ghế). Ban đêm phủ lớp tối lên đồ.
function officeDecor(ctx, W, fy, P, night, f, SLOTS, deco, t) {
  const fest = deco && typeof festFloor === "function";      // ngày lễ: món lớn thay bảng trắng + cây cảnh cạnh cửa
  let SETS = [
    [["cab", 20], ["printer", 24]],
    [["cooler", 16], ["bin", 9], ["palm", 20]],
    [["board", 36], ["bin", 9]],
    [["shelf", 26], ["bin", 9]],
    [["copier", 24], ["ficus", 21]],                         // sau bàn cuối, trước mảng tường có cửa
  ];
  if (typeof companySets === "function") SETS = companySets(SETS);   // nhảy việc: nội thất của công ty mới
  if (fest) { SETS[2][0] = ["festBig", 36]; SETS[4] = [["festSmall", 21], SETS[4][0]]; }
  const DRAW = {
    cab: (x) => spCabinetM(ctx, x, fy, P), printer: (x) => spPrinterStand(ctx, x, fy, f),
    cooler: (x) => spCoolerM(ctx, x, fy, f), bin: (x) => spBin(ctx, x, fy), palm: (x) => spPalm(ctx, x, fy),
    shelf: (x) => spBookshelf(ctx, x, fy), board: (x) => spWhiteboard(ctx, x, fy, f),
    copier: (x) => spCopier(ctx, x, fy, f), ficus: (x) => spFicus(ctx, x, fy),
    festBig: (x) => festFloor(ctx, deco, "big", x, fy, f, t, night), festSmall: (x) => festFloor(ctx, deco, "small", x, fy, f, t, night),
  };
  for (let i = 0; i < SETS.length; i++) {
    const x0 = ((W * SLOTS[i]) | 0) + 78;                                      // sau mép bàn → trước ghế kế
    const x1 = i + 1 < SLOTS.length ? ((W * SLOTS[i + 1]) | 0) - 8 : W - 52;
    const fit = []; let need = 0;
    for (const it of SETS[i]) {
      const add = it[1] + (fit.length ? 5 : 0);
      if (need + add <= x1 - x0) { fit.push(it); need += add; }
    }
    let x = x0 + ((x1 - x0 - need) >> 1);
    for (const [k, w] of fit) {
      (DRAW[k] || ((x0) => COMPANY_DRAW[k](ctx, x0, fy, f)))(x);
      if (night && !k.startsWith("fest")) { ctx.fillStyle = "rgba(16,18,34,0.5)"; ctx.fillRect(x - 3, fy - 47, w + 6, 47); }
      x += w + 5;
    }
  }
}

function officeHigh(ctx, av, f, W, H, night, t, mode) {
  const P = typeof companyPalette === "function" ? companyPalette(night ? HI_NIGHT : HI_DAY, night) : night ? HI_NIGHT : HI_DAY;
  const fy = H - 10, cy = fy - 48;
  const evt = officeEvent(t, night);
  // cấp bậc + đồ bày bàn của player (bar.js bơm globalThis.CAREER từ src/shared/career.js)
  const CR = globalThis.CAREER || {};
  const myDecor = { left: "", right: "lamp", floor: "", ...(CR.decor || {}) };
  const myRank = typeof RANKS !== "undefined" ? RANKS[Math.max(0, Math.min(CR.level | 0, RANKS.length - 1))] : null;
  // trần + đèn tuýp
  px(ctx, 0, 0, W, 3, P.ceil);
  [0.18, 0.46, 0.72].forEach((p) => {
    const lx = (W * p) | 0;
    px(ctx, lx, 2, 22, 2, night ? "#3A3E50" : "#F5F7FA");
    if (!night) dither(ctx, lx - 2, 4, 26, 8, "#F5F7FA", 3);
  });
  // TƯỜNG KÍNH nhìn ra trời THEO GIỜ THẬT (+ sự kiện ngoài trời)
  // skyB = đáy khung kính, co giãn theo chiều cao canvas → mọi DPI đều cân đối
  const skyB = H - 26;
  skyReal(ctx, W, 3, skyB, f);
  if (evt) {
    if (evt.type === 0) evSpidey(ctx, W, evt.k, t, f);
    else if (evt.type === 1) evPlane(ctx, W, evt.k, night, f);
    else if (evt.type === 2) evWasher(ctx, W, evt.k, t);
    else if (evt.type === 8) evPigeon(ctx, W, evt.k, t);
    else if (evt.type === 9) evDrone(ctx, W, evt.k, t, f);
    else if (evt.type === 10) evBanner(ctx, W, evt.k, f, t);
    else if (evt.type === 11) evRain(ctx, W, evt.k, t);
    else if (evt.type === 12) evFireworks(ctx, W, evt.k, t);
    else if (evt.type === 13) evUFO(ctx, W, evt.k, t, f);
  }
  const hol = holiday();                                            // ngày lễ: hoạt cảnh ngoài kính / người đi lại / thoại
  const deco = holidayDecor();                                      // trang trí treo lâu hơn (scenes-fest.js)
  holidaySky(ctx, hol, W, skyB, t, night);
  for (let x = 0; x <= W; x += 52) px(ctx, x, 3, 2, skyB - 3, P.frame);  // đố kính
  px(ctx, 0, 3, W, 1, P.frame);
  px(ctx, 0, skyB, W, 3, P.sill);                                  // bệ kính
  px(ctx, 0, skyB + 3, W, fy - skyB - 3, P.skirt);                 // vách thấp dưới kính
  px(ctx, 0, skyB + 3, W, 1, P.wallLn);
  // mảng tường đặc bên phải (hẹp): đồng hồ nhỏ + cửa ra thang máy
  const wr = W - 48;
  px(ctx, wr, 0, 48, fy, P.wallR);
  px(ctx, wr, 0, 1, fy, P.wallLn); px(ctx, wr, 14, 48, 1, P.wallLn);
  spClock(ctx, wr + 4, 2, f);
  if (typeof companyLogo === "function") companyLogo(ctx, wr, f);   // logo công ty mới sau khi nhảy việc
  px(ctx, W - 30, fy - 40, 24, 40, "#565C6B");
  px(ctx, W - 28, fy - 38, 20, 38, P.door);
  px(ctx, W - 25, fy - 34, 14, 10, night ? "#2A2E3E" : "#9ED4E8");
  px(ctx, W - 12, fy - 20, 3, 4, "#565C6B");
  groundBand(ctx, W, H, P.floorA, P.floorB, P.floorLn, P.accent);
  spPlant(ctx, 2, fy);                                              // cây xanh góc trái
  festBack(ctx, deco, W, fy, skyB, f, t, night);                    // dán kính, đèn bệ kính, câu đối / vòng hoa ở cửa

  // --- 5 chỗ ngồi: 4 đồng nghiệp + MÌNH ở giữa. Mỗi NPC có hành vi riêng:
  //     gõ phím / ngủ gật / làm việc riêng / vươn vai / rời bàn ---
  const SLOTS = [0.045, 0.235, 0.425, 0.615, 0.785], PLAYER = 2;
  // đồng nghiệp thêm bằng MÃ NHÂN VẬT (globalThis.FRIENDS do bar.js bơm) ngồi thay NPC theo thứ tự
  const FR = (typeof globalThis !== "undefined" && globalThis.FRIENDS) || [];
  const friendOf = (idx) => FR[idx > PLAYER ? idx - 1 : idx] || null;
  const staffOf = (idx) => (friendOf(idx) && friendOf(idx).av) || STAFF[(idx > PLAYER ? idx - 1 : idx) % STAFF.length];
  // sự kiện trong văn phòng nhắm vào một chỗ ngồi NPC (3-6 + IT 19); còn lại không cần slot
  const evIn = evt && evt.type >= 3 ? evt : null;
  // LƯỚT MẠNG ngay tại bàn (mode "slack"): màn hình player hiện trang đang xem; ~22s một lần sếp đi từ cửa
  // vào đứng sau lưng ~3s (mình alt-tab sang Excel) rồi đi ra. Không chồng lên sự kiện có sếp (3, 14).
  const slack = mode === "slack";
  // sếp càng nghi (SUSPICION ≥ 70) càng ghé dày: ~14 giây thay vì ~22 giây
  const vk = f % ((globalThis.SUSPICION || 0) >= 70 ? 50 : 80), bossVisit = slack && !(evIn && (evIn.type === 3 || evIn.type === 14)) && vk < 36;
  const caught = bossVisit && vk >= 12 && vk < 26;
  const slackSkin = !slack ? "" : caught ? "excel" : siteSkin(globalThis.SLACK_SITE || (globalThis.SLACK_DEMO ? SITE_DEMO[Math.floor(f / 22) % SITE_DEMO.length] : ""));
  // chỗ ngồi bị sự kiện nhắm tới (sếp la ngủ gật, rời VP, uống nước, WC, IT sửa máy): chọn NGẪU NHIÊN một đồng
  // nghiệp còn vừa màn hình — cố định trong cả lượt (băm theo chu kỳ sự kiện + loại), lượt sau người khác
  const SLOT_EVENTS = [3, 4, 5, 6, 19];
  const npcSlots = [0, 1, 3, 4].filter((i) => ((W * SLOTS[i]) | 0) + 66 < wr);
  const evSlot = evIn && SLOT_EVENTS.indexOf(evIn.type) >= 0 ? (() => {
    const FE = globalThis.FORCE_EVENT;
    if (FE && FE.slot != null && npcSlots.includes(FE.slot)) return FE.slot;        // dashboard / peek ép chỗ
    let h = (Math.floor(t / 330000) * 2654435761 + evIn.type * 40503) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 16;
    return npcSlots[(h >>> 0) % npcSlots.length];                   // ^ trả số CÓ DẤU → >>> 0 kẻo chỉ số âm
  })() : -1;
  const doorX = W - 46;
  officeDecor(ctx, W, fy, P, night, f, SLOTS, deco, t);             // nội thất sát vách kính, sau dãy bàn
  spExitSign(ctx, W - 26, fy - 49, f);
  [0.32, 0.60].forEach((q) => { if (W > 500) spCeilingAC(ctx, (W * q) | 0, night); });

  // --- thống kê làm việc THẬT của người chơi (bar.js bơm vào) ---
  const stats = (typeof globalThis !== "undefined" && globalThis.WORK_STATS) || {};
  // ngồi 50' liên tục → nhắc nghỉ: đứng dậy vươn vai 10 GIÂY mỗi 3 phút rồi ngồi làm tiếp
  // (trước đây vươn vai suốt cho tới khi nghỉ thật → nhân vật đứng mãi không làm việc)
  const needBreak = !night && (stats.continuous || 0) >= 50 && (t % 180000) < 10000;
  const crunch = (stats.workMin || 0) > 360;                        // deadline mode: gõ gấp đôi
  const typeF = crunch ? Math.floor(t / 140) : f;

  // --- NGƯỜI ĐI LẠI: vẽ TRƯỚC dãy bàn → đi lần lượt phía sau từng bàn ---
  const lerp = (a, b, p) => (a + (b - a) * Math.max(0, Math.min(1, p))) | 0;
  let walker = null;
  if (evIn && !night) {
    const k = evIn.k;
    const sxT = evSlot >= 0 ? (W * SLOTS[evSlot]) | 0 : 0;
    const leftX = 6;
    if (evIn.type === 4 && k < 0.92) {                              // rời văn phòng
      walker = { who: staffOf(evSlot), x: lerp(sxT, doorX, k) };
    } else if (evIn.type === 6) {                                   // đi WC rồi quay lại
      if (k < 0.35) walker = { who: staffOf(evSlot), x: lerp(sxT, doorX, k / 0.35) };
      else if (k > 0.65) walker = { who: staffOf(evSlot), x: lerp(doorX, sxT, (k - 0.65) / 0.35) };
    } else if (evIn.type === 7) {                                   // văn thư giao giấy TỪNG BÀN (cả bàn mình)
      // đi từ cửa sang trái, dừng ở mỗi bàn: 40% quãng đi + 60% đứng trao; 25% cuối quay ra cửa
      const stops = COURIER_STOPS(W, SLOTS, wr), per = 0.75 / stops.length;
      if (k < 0.75) {
        const i = Math.min(stops.length - 1, Math.floor(k / per)), q = (k - i * per) / per;
        const from = i === 0 ? doorX : stops[i - 1].x, to = stops[i].x;
        walker = q < 0.4 ? { who: COURIER, x: lerp(from, to, q / 0.4), papers: true }
                         : { who: COURIER, x: to, papers: true, stand: true, give: true };
      } else walker = { who: COURIER, x: lerp(stops[stops.length - 1].x, doorX, (k - 0.75) / 0.25), papers: true };
    } else if (evIn.type === 14) {                                  // sếp đi tuần
      if (k < 0.45) walker = { who: BOSS, x: lerp(doorX, leftX, k / 0.45) };
      else if (k < 0.55) walker = { who: BOSS, x: leftX, stand: true };
      else walker = { who: BOSS, x: lerp(leftX, doorX, (k - 0.55) / 0.45) };
    } else if (evIn.type === 15) {                                  // lao công đẩy xe
      // cô lao công đi lối TRƯỚC (thấy rõ), dừng LAU ở 2 chỗ rồi quay ra
      const m1 = ((W * SLOTS[2]) | 0) + 46, m2 = ((W * SLOTS[0]) | 0) + 46, C = { who: CLEANER, cart: true, front: true };
      if (k < 0.2) walker = { ...C, x: lerp(doorX, m1, k / 0.2) };
      else if (k < 0.38) walker = { ...C, x: m1, stand: true };
      else if (k < 0.52) walker = { ...C, x: lerp(m1, m2, (k - 0.38) / 0.14) };
      else if (k < 0.72) walker = { ...C, x: m2, stand: true };
      else walker = { ...C, x: lerp(m2, doorX, (k - 0.72) / 0.28) };
    } else if (evIn.type === 17) {                                  // shipper trà sữa
      const midX = (W * 0.44) | 0;
      if (k < 0.3) walker = { who: SHIPPER, x: lerp(doorX, midX, k / 0.3), box: true };
      else if (k < 0.4) walker = { who: SHIPPER, x: midX, stand: true, box: true };
      else if (k < 0.6) walker = { who: SHIPPER, x: lerp(midX, doorX, (k - 0.4) / 0.2) };
    } else if (evIn.type === 19) {                                  // IT tới sửa máy THẬT SỰ
      // IT đi LỐI TRƯỚC (front: true) và đứng ngay trước máy → thấy rõ toàn bộ cảnh sửa
      const itX = sxT + 18;
      if (k < 0.25) walker = null;                                  // pha 1: máy hỏng, chưa ai đến
      else if (k < 0.45) walker = { who: ITGUY, x: lerp(doorX, itX, (k - 0.25) / 0.2), tool: true, front: true };
      else if (k < 0.78) walker = { who: ITGUY, x: itX, fix: true, tool: true, front: true };  // pha 3: hì hục sửa
      else if (k < 0.86) walker = { who: ITGUY, x: itX, cheer: true, front: true };            // pha 4: xong! ăn mừng
      else walker = { who: ITGUY, x: lerp(itX, doorX, (k - 0.86) / 0.14), front: true };
    }
  }
  const drawWalkerNow = () => {
    if (!walker || Math.abs(walker.x - doorX) <= 8) return;
    let wPose, wMood = "focus";
    const wm = walker.who.model;
    if (walker.fix) wPose = npcHasAct(wm, "fix") ? (Math.floor(t / 300) % 2 ? BODY_FIX1 : BODY_FIX2)   // ngồi xổm vặn vít
                                                 : Math.floor(t / 200) % 2 ? BODY_TYPE1 : BODY_TYPE2;
    else if (walker.cheer && wm) wPose = BODY_STAND;                // model riêng không có dáng nhảy → nhún tại chỗ
    else if (walker.cheer) { wPose = Math.floor(t / 250) % 2 ? BODY_DANCE1 : BODY_DANCE2; wMood = "happy"; }
    else if (walker.stand && walker.cart) wPose = Math.floor(t / 320) % 2 ? BODY_ACT1 : BODY_ACT2;  // lao công dừng lại LAU
    else if (walker.give && npcHasAct(wm, "give")) wPose = Math.floor(t / 500) % 2 ? BODY_GIVE1 : BODY_GIVE2;   // trao tận tay
    else if (walker.stand && (walker.box || walker.papers) && npcHasAct(wm, "carry")) wPose = Math.floor(t / 400) % 2 ? BODY_CARRY1 : BODY_CARRY2;
    else if (walker.stand) wPose = BODY_STAND;
    else wPose = walkSide(t);                                       // đi NGANG, chu kỳ 4 khung
    // hướng đi suy từ vị trí frame trước (khung nghiêng nhìn PHẢI → đi trái thì lật);
    // chưa có lịch sử = vừa ra khỏi cửa bên phải → đang đi sang trái
    const lastX = WALK_LAST_X.get(walker.who);
    if (lastX != null && walker.x !== lastX) WALK_LEFT.set(walker.who, walker.x < lastX);
    WALK_LAST_X.set(walker.who, walker.x);
    const goLeft = WALK_LEFT.has(walker.who) ? WALK_LEFT.get(walker.who) : true;
    // quỳ sửa máy: máy tính ở bàn BÊN PHẢI chỗ quỳ → luôn quay phải (không theo hướng vừa đi vào)
    const turn = WALK_SIDE.includes(wPose) || [BODY_ACT1, BODY_ACT2, BODY_CARRY1, BODY_CARRY2].includes(wPose);
    const hop = walker.cheer && wm ? (Math.floor(t / 180) % 2) * 3 : 0;   // nhún nhảy ăn mừng
    // trao giấy: đứng đầu bàn ĐỐI DIỆN người ngồi, người nhận ở BÊN TRÁI → luôn quay trái
    drawChar(ctx, walker.who, wPose, wMood, walker.x, cy - hop, 2.0, walker.give ? true : turn ? goLeft : false);
    if (walker.papers && walker.give) {                             // tờ giấy trên tay đưa ra
      px(ctx, walker.x - 6, cy + 18, 9, 6, "#E8EDF2"); px(ctx, walker.x - 6, cy + 18, 9, 1, "#C9C4D4");
      px(ctx, walker.x - 5, cy + 20, 7, 1, "#9AA2B5");
    } else if (walker.papers) {                                     // chồng tài liệu
      px(ctx, walker.x + 9, cy + 26, 13, 7, "#E8EDF2");
      px(ctx, walker.x + 9, cy + 26, 13, 1, "#C9C4D4");
      px(ctx, walker.x + 10, cy + 28, 11, 1, "#FFFFFF");
      px(ctx, walker.x + 10, cy + 30, 8, 1, "#9AA2B5");
    }
    if (walker.box) {                                               // thùng trà sữa
      px(ctx, walker.x + 8, cy + 24, 14, 10, "#C98B52");
      px(ctx, walker.x + 8, cy + 28, 14, 1, "#8F5E31");
      px(ctx, walker.x + 13, cy + 24, 3, 10, "#E0A23C");
    }
    // tuốc-nơ-vít vẽ tay — ảnh quỳ sửa máy đã cầm sẵn thì thôi
    if (walker.tool && !(wPose === BODY_FIX1 || wPose === BODY_FIX2)) px(ctx, walker.x + 22, cy + 28, 3, 8, "#3A4152");
    if (walker.cart) {                                              // xe lau nhà
      px(ctx, walker.x + 24, fy - 16, 16, 10, "#9AA2B5");
      px(ctx, walker.x + 26, fy - 14, 6, 6, "#4F6BD8");             // xô
      px(ctx, walker.x + 36, fy - 30, 2, 16, "#8F5E31");            // cán chổi
      px(ctx, walker.x + 34, fy - 32, 6, 3, "#C9C4D4");
      px(ctx, walker.x + 25, fy - 6, 4, 3, "#1E1826"); px(ctx, walker.x + 35, fy - 6, 4, 3, "#1E1826");
    }
    if (walker.cart && walker.stand) {                              // sàn vừa lau: vệt nước lấp lánh
      const sp = Math.floor(t / 160) % 4;
      for (let i = 0; i < 4; i++) px(ctx, walker.x - 14 + i * 7, fy + 2 + (i % 2) * 3, i === sp ? 4 : 2, 1, i === sp ? "#FFFFFF" : "#9ED4E8");
    }
  };
  if (walker && !walker.front) drawWalkerNow();                     // đi sau dãy bàn
  const hrNow = realHour();
  const wEndNow = workHours().end;
  const goHome = hrNow >= wEndNow && hrNow < wEndNow + 0.25;        // đến giờ tan (theo giờ làm của mình) — cả phòng xách cặp đi về
  // SỰ KIỆN CÔNG SỞ VN (vnOfficeEvent): người đứng gần cửa, sau dãy bàn như walker; lời thoại vẽ ở cuối hàm
  const vnEv = !night && !goHome ? vnOfficeEvent() : null;
  if (vnEv) globalThis.VN_EVENT = vnEv;
  if (vnEv === "lunch") {                                           // shipper ôm chồng cơm hộp đứng ở cửa
    const shx = doorX - 4;                                          // đứng ngay khung cửa
    drawChar(ctx, SHIPPER, Math.floor(t / 500) % 2 ? BODY_CARRY1 : BODY_CARRY2, "happy", shx, cy, 2.0, true);   // ôm cơm, gọi to
    for (let i = 0; i < 3; i++) {                                   // 3 hộp ôm ngang ngực (không che mặt)
      px(ctx, shx + 2, cy + 30 - i * 4, 14, 4, i % 2 ? "#F5EFDD" : "#E8E3D6");
      px(ctx, shx + 2, cy + 30 - i * 4, 14, 1, "#C9C4D4");
    }
    px(ctx, shx + 7, cy + 33, 4, 2, "#E0A23C");                     // dây buộc
    if (f % 6 < 3) for (let i = 0; i < 2; i++) px(ctx, shx - 4 + i * 4, cy + 18 - (f % 3) * 2, 1, 3, "#C9C4D4");   // hơi nóng
  } else if (vnEv === "altar") {                                    // bàn thờ thần tài: nhang khói, mâm trái cây, sếp vái
    const ax = doorX - 40;
    px(ctx, ax, fy - 22, 26, 22, "#8C1F2B"); px(ctx, ax, fy - 22, 26, 2, "#C8322B");
    px(ctx, ax + 2, fy - 20, 22, 10, "#5E1520"); px(ctx, ax + 2, fy - 20, 22, 1, "#F2C14E");
    px(ctx, ax + 5, fy - 18, 5, 7, "#F2C14E"); px(ctx, ax + 16, fy - 18, 5, 7, "#E0A23C");   // ông Địa, thần Tài
    px(ctx, ax + 6, fy - 19, 3, 2, "#FBE79B"); px(ctx, ax + 17, fy - 19, 3, 2, "#FBE79B");
    px(ctx, ax + 11, fy - 14, 4, 3, "#C9972F");                     // bát nhang
    for (let i = 0; i < 3; i++) {
      px(ctx, ax + 11 + i, fy - 18, 1, 4, "#C8322B");
      const sm = (f + i * 2) % 6;
      px(ctx, ax + 11 + i + (sm % 2), fy - 21 - sm * 2, 1, 2, "#C9C4D4");
    }
    px(ctx, ax + 3, fy - 9, 20, 2, "#C9972F");                      // mâm ngũ quả
    [["#4E9B6F", 4], ["#F0902B", 9], ["#E0588A", 14], ["#F2C14E", 18]].forEach(([c, dx]) => px(ctx, ax + dx, fy - 12, 4, 3, c));
    if (npcHasAct("boss", "bow")) drawChar(ctx, BOSS, (f % 10) < 5 ? BODY_BOW1 : BODY_BOW2, "happy", doorX - 6, cy, 2.0, true);   // vái 2 nhịp
    else drawChar(ctx, BOSS, BODY_STAND, "happy", doorX - 6, cy + ((f % 8) < 4 ? 1 : 0), 2.0, true);    // chưa có ảnh: nhún
  } else if (vnEv === "teambuild") {                                // sếp cầm loa dặn lịch đi team building
    const lx = doorX - 4;                                           // đứng ở khung cửa
    drawChar(ctx, BOSS, f % 6 < 3 ? BODY_SCOLD1 : BODY_STAND, "happy", lx, cy, 2.0, true);
    spSil(ctx, lx - 6, cy + 14, [[0, 2, 4, 4, "#F2EFE8"], [4, 0, 6, 8, "#E8E3D6"], [3, 3, 2, 2, "#C8322B"]]);   // loa
    const bxs = Math.max(4, (W * 0.25 - 60) | 0);                   // băng rôn trần (bên trái, chừa chỗ bong bóng)
    px(ctx, bxs, 4, 120, 11, "#E0A23C"); px(ctx, bxs, 4, 120, 1, "#FBE79B");
    ctx.fillStyle = "#4A2E1E"; ctx.font = "bold 7px monospace"; ctx.textAlign = "center";
    ctx.fillText("TEAM BUILDING " + realDate().getFullYear(), bxs + 60, 12); ctx.textAlign = "left";
  }
  // người đi lại NGÀY LỄ — nhường cho sự kiện văn phòng có người đi, sự kiện VN, giờ về
  if (hol && !night && !goHome && !vnEv && !walker) holidayActor(ctx, hol, W, fy, cy, t, f, doorX, SLOTS);
  if (goHome) {
    for (let i = 0; i < 4; i++) {
      const q = ((t / 9000) + i * 0.25) % 1;
      const gx = lerp(((W * SLOTS[i > 1 ? i + 1 : i]) | 0), doorX, q);
      // đầu mỗi lượt: đứng dậy vẫy tay chào rồi mới xách cặp đi
      if (q < 0.12) drawChar(ctx, STAFF[i], BODY_WAVE, "happy", (W * SLOTS[i > 1 ? i + 1 : i]) | 0, cy, 2.0, false);
      else if (doorX - gx > 10) drawChar(ctx, STAFF[i], walkSide(t + i * 90), "happy", gx, cy, 2.0, false);
    }
  }

  const blackout = evIn && evIn.type === 16 && evIn.k > 0.15 && evIn.k < 0.72;
  const birthday = evIn && evIn.type === 18;
  const milktea = evIn && evIn.type === 17 && evIn.k >= 0.4;
  const occupied = [];                                              // chỗ có người (cho "!?" lúc mất điện)
  if (bossVisit) {                                                  // SẾP đi từ cửa (sau dãy bàn) tới đứng sau lưng mình
    const standX = ((W * SLOTS[PLAYER]) | 0) - 34;
    let bxv = standX, pose = BODY_STAND, flip = false;
    if (vk < 12) { bxv = lerp(doorX, standX, vk / 12); pose = walkSide(t); flip = true; }
    else if (vk >= 26) { bxv = lerp(standX, doorX, (vk - 26) / 10); pose = walkSide(t); }
    drawChar(ctx, BOSS, pose, caught ? "sneaky" : "focus", bxv, cy, 2.0, flip);
    if (caught) {
      ctx.fillStyle = "#E0303A"; ctx.font = "bold 10px monospace"; ctx.fillText("?!", bxv + 10, cy - 4);
      ctx.fillStyle = "#F2C14E"; ctx.font = "bold 9px monospace"; ctx.fillText("!", standX + 48, cy - 4);
    }
  }
  const snores = [];                                                // chỗ đang ngủ gục → Z + bóng mũi vẽ SAU bàn
  SLOTS.forEach((p, idx) => {
    const sx = (W * p) | 0;
    if (sx + 66 > wr) return;                                       // màn hẹp → bớt bàn
    const deskX = sx + 28;
    if (idx === PLAYER && myRank && myRank.rug) spRankRug(ctx, sx, fy);
    spSeatChair(ctx, sx, fy, idx === PLAYER && myRank ? myRank.chair : null);
    let screenOn = !night, lampOn = false, shopping = false;
    const zzz = () => {
      if (f % 4 >= 2) {
        ctx.fillStyle = "#8B93AD"; ctx.font = "8px monospace";
        ctx.fillText("z", sx + 36, 12); ctx.fillText("Z", sx + 42, 6);
      }
    };
    const cupTraSua = (x0) => {                                     // ly trà sữa trân châu
      px(ctx, x0, cy + 20, 8, 9, "#F5D4A8");
      px(ctx, x0 + 1, cy + 26, 6, 3, "#5C4332");                    // trân châu
      px(ctx, x0 + 3, cy + 14, 2, 7, "#E0588A");                    // ống hút
    };
    if (idx === PLAYER) {
      occupied.push(sx);
      if (needBreak) {                                              // nhắc nghỉ: vươn vai ngay trên ghế
        drawChar(ctx, av, f % 8 < 6 ? BODY_STRETCH : BODY_SIT1, "tired", sx, cy, 2.0);
        ctx.fillStyle = "#F2C14E"; ctx.font = "bold 9px monospace";
        ctx.fillText("☕!", sx + 30, 10);
      } else if (birthday) {                                        // sinh nhật: đứng vỗ tay + reo
        drawChar(ctx, av, f % 2 ? BODY_CLAP1 : BODY_CLAP2, "happy", sx - 4, cy, 2.0);
      } else if (slack) {                                           // lướt mạng: mặt lén lút, cuộn chậm; bị bắt thì gõ lia lịa
        drawChar(ctx, av, caught ? (Math.floor(t / 120) % 2 ? BODY_SIT1 : BODY_SIT2) : (f % 4 < 2 ? BODY_SIT1 : BODY_SIT2), caught ? "focus" : "sneaky", sx, cy, 2.0);
      } else {
        drawChar(ctx, av, typeF % 2 ? BODY_SIT1 : BODY_SIT2, night ? "tired" : "focus", sx, cy, 2.0);
      }
      screenOn = true; lampOn = night;
      if (night) {
        [0, 9].forEach((dx, i) => px(ctx, sx - 16 + dx, fy - 8 + (i % 2), 6, 8, "#B5AE9C"));
        zzz();
      }
    } else if (!night) {
      const who = staffOf(idx);
      if (birthday) {                                               // sinh nhật: tất cả đứng dậy quẩy
        occupied.push(sx);
        drawChar(ctx, who, (f + idx) % 2 ? BODY_CLAP1 : BODY_CLAP2, "happy", sx - 4, cy, 2.0);
      } else if (milktea) {                                         // cả phòng uống trà sữa
        occupied.push(sx);
        drawChar(ctx, who, BODY_COFFEE, "happy", sx - 6, cy, 2.0);
        cupTraSua(sx - 1);                                          // đè lên cốc trắng trong tay sprite v8
      } else if (evIn && evIn.type === 14 && walker) {              // sếp đi tuần: gần sếp là cày gấp
        occupied.push(sx);
        if (Math.abs(walker.x - sx) < 80) {
          drawChar(ctx, who, Math.floor(t / 120) % 2 ? BODY_SIT1 : BODY_SIT2, "focus", sx, cy, 2.0);
        } else {
          drawChar(ctx, who, BODY_SIT1, "sneaky", sx, cy, 2.0);     // sếp đi xa lại lười
        }
      } else if (idx === evSlot) {
        const k = evIn.k;
        if (evIn.type === 3) {                                      // bị sếp bắt gặp ngủ gật
          occupied.push(sx);
          if (k < 0.40) { drawChar(ctx, who, (t % 2400) < 1200 ? BODY_SLEEP1 : BODY_SLEEP2, "tired", sx, cy, 2.0); snores.push([sx, idx]); }
          else if (k < 0.46) {                                      // giật bắn người tỉnh dậy
            drawChar(ctx, who, BODY_SIT1, "tired", sx, cy - 3, 2.0);
            ctx.fillStyle = "#E0588A"; ctx.font = "bold 10px monospace"; ctx.fillText("!?", sx + 34, 10);
          } else {                                                  // cắm mặt gõ như điên + toát mồ hôi
            const ff = Math.floor(t / 90);
            drawChar(ctx, who, ff % 2 ? BODY_SIT1 : BODY_SIT2, "focus", sx + (k < 0.85 ? ff % 2 : 0), cy, 2.0);
            const dy = Math.floor(t / 120) % 6;
            px(ctx, sx + 30, cy + 4 + dy, 1, 2, "#9ED4E8"); px(ctx, sx + 9, cy + 7 + (dy + 3) % 6, 1, 2, "#9ED4E8");
          }
        } else if (evIn.type === 4) {                               // rời văn phòng (walker sau bàn)
          screenOn = false;
        } else if (evIn.type === 5) {                               // đứng uống nước
          occupied.push(sx);
          drawChar(ctx, who, BODY_COFFEE, "happy", sx - 6, cy, 2.0);
          px(ctx, sx + 18, cy + 20, 8, 8, "#9ED4E8");
          px(ctx, sx + 19, cy + 21, 3, 3, "#C9E8F5");
        } else if (evIn.type === 19) {                              // IT sửa máy: chủ bàn LÙI HẲN sang bên xem
          occupied.push(sx);
          drawChar(ctx, who, BODY_STAND, k > 0.8 ? "happy" : "tired", sx - 34, cy, 2.0);
          if (k < 0.25 && f % 2) {                                  // hoảng loạn lúc máy bốc khói
            ctx.fillStyle = "#E0588A"; ctx.font = "bold 10px monospace";
            ctx.fillText("!!", sx - 24, 10);
          }
          screenOn = k >= 0.78;                                     // sửa xong mới sáng lại
        }
        // type 6 (đi WC): ghế trống, walker đã vẽ phía sau dãy bàn
      } else {
        const mood = staffMood(idx, f);
        if (mood !== "away") occupied.push(sx);
        if (mood === "type") {
          drawChar(ctx, who, (typeF + idx) % 2 ? BODY_SIT1 : BODY_SIT2, "focus", sx, cy, 2.0);
        } else if (mood === "sleep") {                            // gục xuống bàn ngáy khò khò
          drawChar(ctx, who, (t + idx * 700) % 2400 < 1200 ? BODY_SLEEP1 : BODY_SLEEP2, "tired", sx, cy, 2.0);
          snores.push([sx, idx]);
        } else if (mood === "slack") {
          drawChar(ctx, who, BODY_SIT1, "sneaky", sx, cy, 2.0);
        } else if (mood === "shop") {                               // ngày sale: lén săn deal (sếp tới gần là giả vờ làm)
          drawChar(ctx, who, BODY_SIT1, "sneaky", sx, cy, 2.0);
          shopping = !(walker && walker.who === BOSS && Math.abs(walker.x - sx) < 80);
        } else if (mood === "coffee") {                             // thứ Hai: ngồi ôm ly cà phê cho tỉnh
          drawChar(ctx, who, BODY_SIT2, "tired", sx, cy, 2.0);
          px(ctx, sx + 33, fy - 31, 5, 5, "#F5EFDD"); if (f % 2) px(ctx, sx + 35, fy - 35, 1, 3, "#C9D8D2");
        } else if (mood === "stretch") {                            // vươn vai ngay trên ghế, thỉnh thoảng hạ tay
          drawChar(ctx, who, (f + idx * 3) % 8 < 6 ? BODY_STRETCH : BODY_SIT1, "happy", sx, cy, 2.0);
        } else {
          screenOn = false;                                         // rời bàn
        }
      }
    } else {
      screenOn = false;                                             // đêm: về hết
    }
    if (blackout) screenOn = false;                                 // mất điện: màn hình tắt hết
    // máy bàn IT đang hỏng: cảnh báo đỏ + KHÓI, lúc sửa thì màn chớp khởi động + tia lửa
    if (evIn && evIn.type === 19 && idx === evSlot && evIn.k < 0.78 && !blackout) {
      spModernDesk(ctx, deskX, fy, P, false, f + idx, 0, false);
      const scrX = deskX + 8, scrY = fy - 41;
      if (evIn.k < 0.45) {                                          // màn hình cảnh báo đỏ nhấp nháy
        px(ctx, scrX, scrY, 16, 9, f % 2 ? "#3A0E0E" : "#1A0505");
        if (f % 2) {
          px(ctx, scrX, scrY, 16, 1, "#C8322B"); px(ctx, scrX, scrY + 8, 16, 1, "#C8322B");
          px(ctx, scrX + 7, scrY + 2, 2, 4, "#E0588A");             // dấu chấm than
          px(ctx, scrX + 7, scrY + 7, 2, 1, "#E0588A");
        }
      } else {                                                      // đang sửa: màn chớp dòng khởi động
        px(ctx, scrX, scrY, 16, 9, "#10141E");
        if (f % 3 === 0) px(ctx, scrX + 1, scrY + 1, 7, 1, "#6FA8DC");
        if (f % 3 === 1) px(ctx, scrX + 1, scrY + 3, 10, 1, "#3E6E9E");
        if (Math.floor(t / 180) % 4 === 0) px(ctx, scrX + 13, scrY + 7, 3, 2, "#F2C14E"); // tia lửa
      }
      // KHÓI bốc từ máy lên trời, loãng dần khi IT sửa
      const puffs = evIn.k < 0.25 ? 3 : evIn.k < 0.6 ? 2 : 1;
      for (let i = 0; i < puffs; i++) {
        const rise = (t / 140 + i * 8) % 23;
        const sy = (fy - 28 - rise) | 0;                            // từ mặt bàn bốc lên
        if (sy < 5) continue;
        const sx2 = (deskX + 15 + Math.sin(t / 300 + i * 2) * 2) | 0;
        const sizeP = rise < 8 ? 2 : rise < 16 ? 3 : 4;
        px(ctx, sx2, sy, sizeP, 2, rise < 12 ? "#8A8FA0" : "#B5BAC8");
      }
    } else {
      spModernDesk(ctx, deskX, fy, P, screenOn, f + idx, idx === PLAYER ? 0 : (idx % 2 ? 1 : 2), lampOn);
      if (idx === PLAYER) {                                         // góc bàn của tôi: đồ mua bằng xu + bảng tên
        spDecorLeft(ctx, myDecor.left, deskX, fy, f);
        spDecorRight(ctx, myDecor.right, deskX, fy, f, lampOn);
        spDecorFloor(ctx, myDecor.floor, deskX, fy, f);
        if (myRank && myRank.plate) spNamePlate(ctx, deskX, fy, myRank.plate);
        // xe của mình hiện cả ngày làm: mũ bảo hiểm / chìa khoá ô tô / thẻ xe buýt trên mặt bàn (scenes-home.js)
        if (typeof spCommuteGear === "function") spCommuteGear(ctx, (CR.home || {}).vehicle, deskX, fy, f);
        if (slack) spSitePage(ctx, slackSkin, deskX + 8, fy - 41, 16, 9, f);   // màn hình bàn mình = trang đang lướt
      }
      if (idx !== PLAYER && friendOf(idx) && occupied.includes(sx)) {   // tên bạn bè trên đầu
        const nm = String(friendOf(idx).name || "").slice(0, 9);
        px(ctx, sx - 1, cy - 9, nm.length * 4 + 5, 8, "rgba(20,18,36,0.75)");
        ctx.fillStyle = "#FBE79B"; ctx.font = "bold 7px monospace"; ctx.fillText(nm, sx + 2, cy - 3);
      }
      if (shopping && screenOn) {                                   // màn hình săn sale: nền cam + giỏ hàng + % nháy
        px(ctx, deskX + 8, fy - 41, 16, 9, "#F0622B");
        px(ctx, deskX + 10, fy - 38, 6, 4, "#FFFFFF"); px(ctx, deskX + 9, fy - 39, 2, 1, "#FFFFFF");
        px(ctx, deskX + 11, fy - 34, 1, 1, "#FFFFFF"); px(ctx, deskX + 14, fy - 34, 1, 1, "#FFFFFF");
        px(ctx, deskX + 18, fy - 39, 4, 5, (f + idx) % 2 ? "#F2C14E" : "#FFFFFF");
      }
    }
    // bánh sinh nhật trên bàn đầu tiên
    if (birthday && idx === 0) {
      px(ctx, deskX + 6, fy - 36, 12, 8, "#F8E3E8");
      px(ctx, deskX + 6, fy - 33, 12, 2, "#E0588A");
      px(ctx, deskX + 11, fy - 40, 2, 4, "#F2C14E");
      if (f % 2) px(ctx, deskX + 11, fy - 42, 2, 2, "#FBE79B");     // lửa nến
    }
  });
  snores.forEach(([sx, idx]) => spSnore(ctx, sx, cy, t, idx));

  // --- lớp sự kiện phủ trong văn phòng ---
  if (walker && walker.front) drawWalkerNow();                      // IT đi lối trước, thấy rõ cảnh sửa
  if (evIn && evIn.type === 7 && !night) {                          // văn thư: xấp giấy để lại trên bàn đã giao
    const stops = COURIER_STOPS(W, SLOTS, wr), per = 0.75 / stops.length;
    stops.forEach((s, i) => {
      if (evIn.k < i * per + per * 0.7) return;                     // chưa giao tới bàn này
      const gx = s.sx + 36, gy = fy - 29;                           // góc trái mặt bàn, cạnh bàn phím
      px(ctx, gx, gy, 10, 3, "#E8EDF2"); px(ctx, gx + 1, gy - 1, 9, 1, "#FFFFFF"); px(ctx, gx, gy + 2, 10, 1, "#C9C4D4");
    });
  }
  if (birthday) {                                                   // confetti + HPBD
    const flags = ["#E0588A", "#F2C14E", "#4EC9A8", "#7290DD"];
    for (let i = 0; i < Math.ceil(W / 30); i++) {
      const mx = (i * 37 + 11) % W;
      const my = ((t / 10 + i * 53) % (fy - 8)) + 4;
      px(ctx, mx, my, 2, 2, flags[i % 4]);
    }
    ctx.fillStyle = "#F2C14E"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
    ctx.fillText("♪ HAPPY BIRTHDAY! ♪", W / 2, 14); ctx.textAlign = "left";
  }
  if (evIn && evIn.type === 20) {                                   // mèo văn phòng / capybara
    const k = evIn.k;
    const s3 = (W * SLOTS[3]) | 0, deskX3 = s3 + 28;
    const deskTopY = fy - 26, targetX = deskX3 + 1;                // nằm đúng lên BÀN PHÍM bàn số 3
    // chu kỳ lẻ = CAPYBARA (đội quả quýt, thong thả ra giữa phòng ngồi thiền) — dashboard: FORCE_EVENT.capy
    const FE = globalThis.FORCE_EVENT;
    const capy = FE ? !!FE.capy : Math.floor(t / 330000) % 2 === 1;
    const O = "#E8A040", Od = "#B8732A", Ol = "#F5C988", INK = "#3A2410";
    if (capy) {
      const C = "#9C7A54", Cl = "#B08C62", Cd = "#7A5C3E";
      const stopX = (W * 0.5) | 0, mx = lerp(-26, stopX, Math.min(1, k / 0.5)) | 0, my = fy - 11, st = k < 0.5 ? f % 2 : 0;
      spSil(ctx, mx, my, [
        [0, 0, 19, 9, C], [1, -1, 16, 1, C],                       // thân tròn
        [15, -4, 9, 8, Cl], [22, -1, 3, 5, Cd],                    // đầu vuông + mõm
        [16, -6, 2, 2, Cd],                                        // tai
        [2 + st, 9, 3, 2, Cd], [13 - st, 9, 3, 2, Cd],             // chân
      ], INK);
      px(ctx, mx + 18, my - 2, 2, 1, INK);                          // mắt lim dim
      px(ctx, mx + 23, my, 1, 1, INK);                              // mũi
      px(ctx, mx + 2, my + 6, 15, 2, Cd);                           // bóng bụng
      spSil(ctx, mx + 17, my - 10, [[0, 0, 5, 5, "#F0902B"]], INK); // quả quýt trên đầu
      px(ctx, mx + 19, my - 11, 2, 1, "#3E7A4E"); px(ctx, mx + 18, my - 9, 1, 1, "#FFC07A");
      if (k >= 0.5) {                                              // ngồi thiền: bong bóng ~ chill ~ + nốt nhạc bay
        if (f % 6 < 4) { ctx.fillStyle = "#4EC9A8"; ctx.font = "bold 8px monospace"; ctx.fillText("~ chill ~", mx - 2, my - 14); }
        const n = Math.floor(t / 600) % 3;
        px(ctx, mx + 26 + n * 2, my - 6 - n * 3, 2, 2, "#7290DD"); px(ctx, mx + 27 + n * 2, my - 10 - n * 3, 1, 4, "#7290DD");
      }
    } else if (k < 0.5) {                                          // đi bộ phía trước các bàn, đuôi dựng ve vẩy
      const mx = lerp(-18, targetX - 8, k / 0.5) | 0, my = fy - 10, st = f % 2;
      spSil(ctx, mx, my, [
        [0, 2, 13, 6, O],                                          // thân
        [11, -2, 7, 7, O], [11, -4, 2, 2, O], [16, -4, 2, 2, O],  // đầu + tai
        [-2, -4 + st, 2, 7, O], [-3, -5 + st, 2, 2, O],            // đuôi dựng
        [1 + st, 8, 2, 2, Od], [4 - st, 8, 2, 2, O], [8 + st, 8, 2, 2, Od], [11 - st, 8, 2, 2, O],   // 4 chân bước
      ], INK);
      px(ctx, mx + 3, my + 2, 1, 3, Od); px(ctx, mx + 6, my + 2, 1, 3, Od); px(ctx, mx + 9, my + 2, 1, 3, Od);  // vằn
      px(ctx, mx + 2, my + 6, 9, 2, Ol);                            // bụng sáng
      px(ctx, mx + 15, my + 1, 1, 1, INK); px(ctx, mx + 17, my + 3, 1, 1, "#E0588A");   // mắt + mũi hồng
      px(ctx, mx + 12, my + 3, 2, 1, Ol);                           // má
    } else {                                                        // nhảy lên bàn → nằm ườn trên bàn phím → ngủ
      const jump = Math.min((k - 0.5) / 0.08, 1);
      const arc = Math.sin(jump * Math.PI) * 8;
      const mx = lerp(targetX - 8, targetX, jump) | 0, my = (lerp(fy - 10, deskTopY - 7, jump) - arc) | 0;
      const br = f % 4 < 2 ? 1 : 0;                                 // thở phập phồng
      spSil(ctx, mx, my, [
        [0, 1 - br, 14, 6 + br, O],                                // ổ bánh mì cuộn tròn
        [11, -2, 7, 7, O], [11, -4, 2, 2, O], [16, -4, 2, 2, O],
        [-3, 4, 5, 3, O],                                          // đuôi quấn quanh người
      ], INK);
      px(ctx, mx + 3, my + 1 - br, 1, 3, Od); px(ctx, mx + 6, my + 1 - br, 1, 3, Od);
      px(ctx, mx + 13, my + 1, 2, 1, INK); px(ctx, mx + 16, my + 1, 2, 1, INK);   // mắt nhắm
      px(ctx, mx + 17, my + 3, 1, 1, "#E0588A");
      if (k > 0.6 && !blackout) {                                   // mèo đè bàn phím: màn hình bàn 3 chạy chữ loạn
        const scrX = deskX3 + 8, scrY = fy - 41;
        px(ctx, scrX, scrY, 16, 9, "#10141E");
        for (let r = 0; r < 4; r++) px(ctx, scrX + 1, scrY + 1 + r * 2, ((t / 60 + r * 5) % 14 + 1) | 0, 1, r % 2 ? "#6FA8DC" : "#E8F6FB");
      }
      if (k > 0.7 && f % 4 >= 2) {                                  // ngủ say
        ctx.fillStyle = "#8B93AD"; ctx.font = "7px monospace";
        ctx.fillText("z", mx + 19, my - 5); if (f % 8 >= 6) ctx.fillText("Z", mx + 23, my - 10);
      }
    }
  }
  // CHUYỆN LẠ NGOÀI KÍNH (Người Nhện, drone, băng rôn, UFO): đồng nghiệp đang ngồi giật mình "!"
  if (evt && [0, 9, 10, 13].includes(evt.type) && evt.k > 0.2 && evt.k < 0.8 && !blackout) {
    const me = (W * SLOTS[PLAYER]) | 0;
    occupied.forEach((ox, i) => {
      if (ox === me || (i + Math.floor(t / 700)) % 3 === 0) return;  // lệch nhịp, không ai cùng lúc
      const bx = ox + 13, by = cy - 12 - (f % 2);
      spSil(ctx, bx, by, [[0, 0, 5, 8, "#FFFFFF"], [1, 8, 2, 1, "#FFFFFF"]]);
      px(ctx, bx + 2, by + 1, 1, 4, "#C8322B"); px(ctx, bx + 2, by + 6, 1, 1, "#C8322B");
    });
  }
  festFront(ctx, deco, W, fy, f, t, night,                          // dây treo trần, băng rôn, đồ trên từng bàn
    SLOTS.map((p) => (W * p) | 0).filter((sx) => sx + 66 <= wr).map((sx) => sx + 28), !night && !!saleDay());
  holidayRoom(ctx, hol, W, H, fy, t, f, doorX);
  const sale = !night && saleDay();
  if (sale) {                                                       // băng rôn SALE treo trần
    const bxs = (W * 0.5 - 34) | 0;
    px(ctx, bxs, 5, 68, 12, "#D62B2B"); px(ctx, bxs, 5, 68, 1, "#FF6B5E"); px(ctx, bxs + 2, 3, 1, 2, "#8A8FA0"); px(ctx, bxs + 65, 3, 1, 2, "#8A8FA0");
    ctx.fillStyle = f % 2 ? "#FFF3D6" : "#F2C14E"; ctx.font = "bold 8px monospace"; ctx.textAlign = "center";
    ctx.fillText("SALE " + sale + " -50%", W * 0.5, 14); ctx.textAlign = "left";
  }
  const pxs = (W * SLOTS[PLAYER]) | 0;
  const bubble = (msg, bx, col) => {                                // bong bóng chữ nhỏ phía trên chỗ ngồi
    globalThis.SCENE_BUBBLE = true;
    const bw = msg.length * 5 + 8, x0 = Math.max(2, Math.min(bx, W - bw - 2));
    px(ctx, x0 - 1, 1, bw + 2, 13, "#1E1826"); px(ctx, x0, 2, bw, 11, "#FFFFFF");
    px(ctx, x0 + 6, 13, 4, 2, "#1E1826"); px(ctx, x0 + 7, 13, 2, 1, "#FFFFFF");
    ctx.fillStyle = col; ctx.font = "bold 8px monospace"; ctx.fillText(msg, x0 + 4, 10);
  };
  if (goHome) bubble(fmtHour(wEndNow) + " RỒI... MỌI NGƯỜI VỀ HẾT?", pxs + 20, "#3A4466");
  else if (vnEv) {
    const VN_LINES = {
      lunch: ["AI ĂN CƠM GÀ KHÔNG? 35K NHA!", "CƠM TẤM SƯỜN TỚI RỒI NÈ!", "AI ĐẶT TRÀ ĐÁ LẤY LUÔN!"],
      altar: ["MÙNG 1 CẦU CÔNG TY ĐẮT HÀNG!", "THẦN TÀI PHÙ HỘ CHỐT ĐƠN!", "NHANG ĐÈN ĐỦ RỒI NHA!"],
      teambuild: ["6H SÁNG MAI CÓ MẶT NHA CẢ NHÀ!", "NHỚ MẶC ÁO ĐỒNG PHỤC!", "AI SAY XE LẤY THUỐC NHA!"],
    };
    const ls = VN_LINES[vnEv];
    let msg = ls[Math.floor(t / 4000) % ls.length];
    if (vnEv === "altar" && lunarDay(realDate()) === 15) msg = msg.replace("MÙNG 1", "RẰM");
    bubble(msg, doorX - 150, vnEv === "teambuild" ? "#B5382F" : "#3A4466");
  } else if ((globalThis.BANK_CALL || globalThis.FORCE_VN === "bankcall") && (globalThis.FORCE_VN || t % 40000 < 9000)) {
    // TRỄ HẠN TRẢ GÓP (số dư âm — bar.js BANK_CALL): điện thoại trên bàn mình rung, ngân hàng gọi ~9 giây mỗi 40 giây
    globalThis.VN_EVENT = "bankcall";
    const phx = pxs + 28 + 22 + (f % 2), phy = fy - 30;
    dither(ctx, phx - 4, phy - 3, 14, 8, "#E0303A", 2);
    px(ctx, phx, phy, 6, 3, "#1E1826"); px(ctx, phx + 1, phy, 4, 2, f % 2 ? "#FF8F80" : "#9ED4E8");
    if (f % 2) { px(ctx, phx - 3, phy, 2, 1, "#F2C14E"); px(ctx, phx + 7, phy, 2, 1, "#F2C14E"); }
    const BANK_LINES = ["NGÂN HÀNG: ANH/CHỊ TRỄ HẠN TRẢ GÓP!", "NGÂN HÀNG: VUI LÒNG THANH TOÁN KỲ NÀY", "LƯƠNG CHƯA VỀ MÀ NỢ ĐÃ TỚI..."];
    bubble(BANK_LINES[Math.floor(t / 3000) % BANK_LINES.length], pxs - 20, "#C8322B");
  } else if (hol && !night && HOLIDAY_LINES[hol] && Math.floor(t / 5000) % 3 !== 2) {   // thoại ngày lễ (nghỉ 1/3 thời gian)
    const ls = HOLIDAY_LINES[hol];
    bubble(ls[Math.floor(t / 15000) % ls.length], (W * 0.06) | 0, "#B5382F");   // lệch trái, nhường băng rôn giữa trần
  }
  if ((stats.tabs || 0) >= 30 && !needBreak) {                      // mở ≥ 30 tab → bốc khói đầu
    for (let i = 0; i < 3; i++) {
      const d = (Math.floor(t / 90) + i * 6) % 18;
      px(ctx, pxs + 8 + i * 5 + (d % 3) - 1, cy - 2 - d, 3 + (d > 9 ? 1 : 0), 2, d > 11 ? "#DDE2EA" : "#B5BAC8");
    }
    if (f % 6 < 4) bubble(stats.tabs + " TAB! MÁY SẮP NỔ", pxs + 22, "#C8322B");
  }
  if (night && (hrNow >= 22 || hrNow < 5)) {                        // OT quá 22h → mẹ gọi
    const ring = Math.floor(t / 150) % 2;
    px(ctx, pxs + 62 + ring, fy - 31, 5, 8, "#1E1826"); px(ctx, pxs + 63 + ring, fy - 30, 3, 5, "#4EC9A8");   // điện thoại rung trên bàn
    if (f % 8 < 6) bubble("MẸ: VỀ CHƯA CON?", pxs + 40, "#C8322B");
  }
  if (blackout) {                                                   // MẤT ĐIỆN: tối sầm + "!?"
    ctx.fillStyle = "rgba(8,6,20,0.55)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#F5F7FA"; ctx.font = "bold 9px monospace";
    occupied.forEach((sx, i) => { if (f % 2 === i % 2) ctx.fillText("!?", sx + 10, 12); });
  }

  if (slack) {                                                      // khung PHÓNG TO màn hình mình, ngay trên bàn
    const pdx = ((W * SLOTS[PLAYER]) | 0) + 28;
    const py0 = 3, ph = Math.max(18, Math.min(40, fy - 47 - py0)), pw = Math.round(ph * 1.8);
    const px0 = Math.max(2, Math.min(W - pw - 2, pdx - 6));
    for (let d = py0 + ph + 2; d < fy - 44; d += 2) if (((d >> 1) + f) % 2 === 0) px(ctx, pdx + 16, d, 1, 1, "#C9A0E8");
    spBrowser(ctx, px0, py0, pw, ph, slackSkin, caught ? "bao-cao-Q4.xlsx" : (globalThis.SLACK_SITE || slackSkin + ".com"), f);
    if (!caught && ["tiktok", "youtube", "insta"].includes(slackSkin) && f % 12 < 4) {   // thả tim
      const hx = ((W * SLOTS[PLAYER]) | 0) + 2, hy = cy - 6 - (f % 4) * 2;
      px(ctx, hx, hy, 2, 2, "#E0588A"); px(ctx, hx + 3, hy, 2, 2, "#E0588A"); px(ctx, hx, hy + 2, 5, 2, "#E0588A"); px(ctx, hx + 1, hy + 4, 3, 1, "#E0588A");
    }
  }
  // --- lớp trước: cửa mở + sếp ---
  if (walker && Math.abs(walker.x - doorX) < 30) {                  // cửa hé mở
    px(ctx, W - 27, fy - 37, 18, 37, "#23262F");
  }
  if (evIn && evIn.type === 3) {                                    // sếp đi tới la
    const sx = (W * SLOTS[evSlot]) | 0, k = evIn.k;
    const standX = sx + 40;
    let bx = standX;
    if (k < 0.35) bx = (doorX + (standX - doorX) * (k / 0.35)) | 0;
    else if (k > 0.85) bx = (standX + (doorX - standX) * ((k - 0.85) / 0.15)) | 0;
    const walking = k < 0.35 || k > 0.85;
    // đi ngang: vào (cửa → bàn) là sang trái → lật; ra (bàn → cửa) sang phải
    const scold = k >= 0.40 && k < 0.85;
    const beat = Math.floor(t / 180);                                // nhịp quát
    if (walking) drawChar(ctx, BOSS, walkSide(t), "focus", bx, cy, 2.0, k < 0.35);
    else if (!scold) {                                               // vừa tới: khựng lại, phát hiện ngủ gật
      drawChar(ctx, BOSS, BODY_STAND, "focus", bx, cy, 2.0);
      ctx.fillStyle = "#F2C14E"; ctx.font = "bold 11px monospace"; ctx.fillText("?!", bx + 22, 9);
    } else {
      // LA UM SÙM: đổi 2 dáng quát (quay TRÁI về phía nhân viên), người rung, nhún theo nhịp
      const jx = beat % 2 ? 1 : -1, jy = beat % 4 === 0 ? -1 : 0;
      drawChar(ctx, BOSS, beat % 4 < 2 ? BODY_SCOLD1 : BODY_SCOLD2, "sneaky", bx + jx, cy + jy, 2.0, true);
      // gân giận nhấp nháy + khói bốc trên đầu
      const vx = bx + 20, vy = cy + 1;
      if (beat % 2) { px(ctx, vx, vy, 4, 1, "#E0303A"); px(ctx, vx, vy + 3, 4, 1, "#E0303A");
                      px(ctx, vx, vy, 1, 4, "#E0303A"); px(ctx, vx + 3, vy, 1, 4, "#E0303A"); }
      const sm = Math.floor(t / 110) % 8;
      px(ctx, bx + 6, cy - 2 - sm, 3, 2, "#C9D0DC"); px(ctx, bx + 15, cy - 1 - (sm + 4) % 8, 2, 2, "#DDE2EA");
      // sóng âm bay về phía nhân viên
      for (let i = 0; i < 3; i++) {
        const d = (Math.floor(t / 70) + i * 5) % 15;
        px(ctx, bx - 3 - d, cy + 12 + i * 4 - (d >> 2), 3, 1, i === 1 ? "#E0303A" : "#F2C14E");
      }
      // bong bóng quát: chữ đổi liên tục, to nhỏ theo nhịp
      const SHOUT = ["NGỦ HẢ?!", "#@!%&*", "DEADLINE!!", "TRỪ LƯƠNG!", "LÀM ĐI!!", "$%#@!!"];
      const msg = SHOUT[Math.floor(t / 900) % SHOUT.length];
      const big = beat % 2 ? 1 : 0, bw = msg.length * 5 + 8 + big * 2, bxl = Math.min(bx + 14, W - bw - 2), by = 1 - big;
      px(ctx, bxl - 1, by, bw + 2, 13 + big, "#1E1826"); px(ctx, bxl, by + 1, bw, 11 + big, "#FFFFFF");
      px(ctx, bxl + 4, by + 12 + big, 5, 3, "#1E1826"); px(ctx, bxl + 5, by + 12 + big, 3, 2, "#FFFFFF");  // đuôi
      ctx.fillStyle = "#C8322B"; ctx.font = "bold 8px monospace"; ctx.fillText(msg, bxl + 4, by + 9 + big);
    }
    if (k < 0.1 || k > 0.92) px(ctx, W - 27, fy - 37, 18, 37, "#23262F");        // cửa mở
  }
}
function sceneWork(ctx, av, f, t, W, H) { officeHigh(ctx, av, f, W, H, false, t); }
function sceneOT(ctx, av, f, t, W, H) { officeHigh(ctx, av, f, W, H, true, t); }
// lướt mạng trong giờ = vẫn ngồi ở văn phòng, chỉ là màn hình đang mở trang giải trí
function sceneSlack(ctx, av, f, t, W, H) { officeHigh(ctx, av, f, W, H, false, t, "slack"); }

/* ================= HỌP — phòng họp bàn dài ================= */
// PHÒNG HỌP tông xanh (vibe ảnh mẫu người dùng gửi 11/2026): cửa sổ lớn hắt nắng xiên, màn hình to phát sáng
// đổi slide, SẾP đứng thuyết trình cầm que chỉ, cả team (có player) ngồi quanh bàn gỗ dài với laptop + cà phê.
const MEET_LINES = ["Q4 phải tăng gấp đôi!", "Ai có ý kiến không?", "Slide tiếp theo nha", "Họp nhanh 5 phút thôi", "Cái này ai làm?", "KPI phải xanh!"];
function spMeetScreen(ctx, x, y, w, h, f) {    // màn hình treo tường phát sáng + 3 slide luân phiên
  dither(ctx, x - 5, y - 5, w + 10, h + 10, "#9FF0FA", 2);   // quầng sáng
  px(ctx, x - 3, y - 3, w + 6, h + 6, "#14121F");
  px(ctx, x - 2, y - 2, w + 4, h + 4, "#2A2F44");
  px(ctx, x, y, w, h, "#C4F5FF");
  px(ctx, x, y, w, 3, "#6FD3EA");                            // thanh tiêu đề slide
  px(ctx, x + 3, y + 1, 18, 1, "#FFFFFF");
  const slide = Math.floor(f / 14) % 3, ix = x + 4, iy = y + 6, iw = w - 8, ih = h - 10;
  if (slide === 0) {                                         // biểu đồ cột mọc dần, cột cuối đỏ nhấp nháy
    const n = Math.max(3, Math.min(6, (iw / 14) | 0)), grow = Math.min(1, (f % 14) / 6);
    for (let i = 0; i < n; i++) {
      const bh = Math.max(2, (ih * (0.3 + 0.12 * i) * grow) | 0), last = i === n - 1;
      px(ctx, ix + 2 + i * ((iw - 4) / n | 0), iy + ih - bh, ((iw - 4) / n | 0) - 3, bh, last ? (f % 2 ? "#E0303A" : "#B5382F") : "#2E8AA8");
    }
    px(ctx, ix, iy + ih, iw, 1, "#1E6A80");
  } else if (slide === 1) {                                  // ảnh + gạch đầu dòng (giống ảnh mẫu)
    const pw = (iw * 0.38) | 0;
    px(ctx, ix, iy, pw, ih, "#E8FBFF"); px(ctx, ix + 2, iy + ih - 7, pw - 4, 5, "#7FD8B0"); px(ctx, ix + pw - 9, iy + 3, 5, 5, "#F2C14E");
    for (let r = 0; r < 5; r++) {
      const ly = iy + 1 + r * ((ih / 5) | 0);
      if (ly > iy + ih - 2) break;
      px(ctx, ix + pw + 5, ly, 2, 2, "#1E6A80");
      px(ctx, ix + pw + 9, ly, Math.max(6, iw - pw - 12 - ((r * 7) % 13)), 2, "#5AAFC8");
    }
  } else {                                                   // "KPI" + mũi tên vọt lên
    const ax = ix + iw - 18;
    px(ctx, ax + 4, iy + 6, 4, ih - 6, "#3E8E5E");
    px(ctx, ax, iy + 6, 12, 2, "#3E8E5E"); px(ctx, ax + 2, iy + 3, 8, 3, "#3E8E5E"); px(ctx, ax + 4, iy, 4, 3, "#3E8E5E");
    ctx.fillStyle = "#1E6A80"; ctx.font = "bold 12px monospace"; ctx.fillText("KPI", ix + 3, iy + ih - 4);
    px(ctx, ix + 3, iy + 3, Math.min(30, iw - 30), 2, "#5AAFC8");
  }
  px(ctx, x + w - 14, y + 4, 2, h - 8, "rgba(255,255,255,0.45)");   // vệt bóng kính chéo
  px(ctx, x + w - 10, y + 4, 1, h - 8, "rgba(255,255,255,0.3)");
}
function sceneMeet(ctx, av, f, W, H) {
  const fy = H - 10, cy = fy - 48, skyB = fy - 16, wide = W > 560;
  const stats = (typeof globalThis !== "undefined" && globalThis.WORK_STATS) || {};
  const night = !!SKY_PHASES[dayPhase(realHour())].stars;
  // MẢNG KÍNH LỚN sau lưng cả team: trời + toà nhà theo GIỜ THẬT (dùng chung skyReal với văn phòng)
  const winL = 3, winR = (W * (wide ? 0.505 : 0.53)) | 0;
  skyReal(ctx, W, 3, skyB, f);
  px(ctx, winR, 0, W - winR, fy, "#9DAEDB");                     // tường phải (phủ phần trời thừa)
  px(ctx, 0, 0, winL, fy, "#9DAEDB");
  px(ctx, 0, 0, W, 3, "#4A5A96");                                // trần
  px(ctx, 0, skyB, winR, fy - skyB, "#8396CC");                  // tường thấp dưới kính
  px(ctx, 0, skyB - 1, winR, 2, "#E8EEFA"); px(ctx, 0, skyB + 1, winR, 1, "#B5C2E0");   // bệ kính
  px(ctx, winR, fy - 15, W - winR, 15, "#8396CC"); px(ctx, winR, fy - 16, W - winR, 1, "#C9D4F0");
  const panes = Math.max(2, Math.round((winR - winL) / 58)), pw = (winR - winL) / panes;
  for (let i = 0; i <= panes; i++) {                             // khung nhôm + bóng đổ
    const x = (winL + i * pw) | 0;
    px(ctx, x - 1, 3, 3, skyB - 3, "#E8EEFA"); px(ctx, x + 2, 3, 1, skyB - 3, "#B5C2E0");
    if (i < panes) {                                             // vệt phản chiếu chéo trên kính
      for (let s = 0; s < 6; s++) px(ctx, (x + 8 + s * 2) | 0, 8 + s * 3, 2, 2, night ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.35)");
      px(ctx, (x + 18) | 0, 8, 1, 10, night ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.25)");
    }
  }
  px(ctx, winL, 3, winR - winL, 2, "#E8EEFA");
  px(ctx, winL, ((skyB * 0.42) | 0), winR - winL, 1, "#D5DEF2");  // thanh ngang mảnh
  [0.3, 0.52, 0.74].forEach((p) => {                             // đèn trần
    const lx = (W * p) | 0;
    px(ctx, lx, 3, 26, 2, "#F5F7FA"); if (!night || p > 0.5) dither(ctx, lx - 3, 5, 32, 6, "#DCE6FA", 3);
  });
  if (wide) spCeilingAC(ctx, (W * 0.66) | 0, night);
  groundBand(ctx, W, H, "#34448A", "#2E3C7A", "#6A7BC0", "#7FA0E8");
  if (!night) for (let i = 0; i < panes; i++) {                  // nắng hắt qua kính thành vệt sáng trên sàn
    const x = (winL + i * pw + 10) | 0;
    for (let y = fy + 1; y < H - 2; y += 2) px(ctx, x + (y - fy) * 2, y, (pw * 0.5) | 0, 2, "rgba(255,255,240,0.10)");
  }
  // màn hình + tủ thấp + góc phải
  const bx = (W * (wide ? 0.535 : 0.58)) | 0;                    // chỗ sếp đứng, sát đầu bàn
  const scX = bx + 36, scW = Math.max(60, Math.min(wide ? 150 : 120, (W * (wide ? 0.78 : 0.98) | 0) - scX)), scY = 9, scH = fy - 38;
  spMeetScreen(ctx, scX, scY, scW, scH, f);
  spSil(ctx, scX + ((scW / 2) | 0) - 5, scY - 7, [[0, 0, 10, 4, "#2A2F44"]], "#14121F");   // camera họp trên màn
  px(ctx, scX + ((scW / 2) | 0) - 1, scY - 6, 2, 2, "#4F6BD8");
  if (f % 4 < 2) px(ctx, scX + ((scW / 2) | 0) + 3, scY - 6, 1, 1, "#E0303A");                 // đèn ghi hình
  const cdX = scX + 8, cdW = scW - 16;                           // tủ thấp gỗ dưới màn hình
  spSil(ctx, cdX, fy - 14, [[0, 0, cdW, 14, "#8A5A30"], [-1, -1, cdW + 2, 2, "#B07A44"]], "#3A2410");
  for (let d = 0; d < 3; d++) {
    const dx = cdX + 2 + d * ((cdW - 4) / 3) | 0;
    px(ctx, dx, fy - 11, (((cdW - 4) / 3) | 0) - 2, 9, "#7A4C2B"); px(ctx, dx + 3, fy - 7, 4, 1, "#D49A5E");
  }
  px(ctx, cdX + 4, fy - 22, 6, 7, "#C98B52"); px(ctx, cdX + 3, fy - 28, 8, 7, "#4E9B6F"); px(ctx, cdX + 5, fy - 30, 4, 3, "#62B87E");   // chậu cây nhỏ
  [["#C8584E", 6], ["#4F6BD8", 7], ["#E0A23C", 5]].forEach(([c, h], i) =>                       // hồ sơ dựng
    px(ctx, cdX + cdW - 16 + i * 4, fy - 15 - h, 3, h, c));
  px(ctx, scX, fy, scW, 2, "rgba(159,240,250,0.25)");            // ánh màn hình hắt xuống sàn
  if (wide) {
    const rx = scX + scW + 10;
    spSil(ctx, rx, 9, [[0, 0, 24, 19, "#F2C14E"]], "#2A2F44");  // poster TEAMWORK
    px(ctx, rx + 2, 20, 20, 6, "#3E8E7E"); px(ctx, rx + 6, 15, 6, 5, "#4E9B6F"); px(ctx, rx + 12, 13, 6, 7, "#3E8E7E");
    px(ctx, rx + 16, 10, 4, 3, "#FFF3D6");                        // mặt trời trên đỉnh núi
    px(ctx, rx + 3, 11, 9, 1, "#8A5A30");
    if (rx + 30 + 26 < (W * 0.865) | 0) spBookshelf(ctx, rx + 30, fy);
    spCoolerM(ctx, (W * 0.865) | 0, fy, f);
    spPalm(ctx, (W * 0.925) | 0, fy);
    spClock(ctx, (W * 0.885) | 0, 6, f);
  }
  spFicus(ctx, 0, fy);
  // cả team ngồi nghe — player ở ghế gần sếp nhất
  const seats = wide ? [0.115, 0.21, 0.305, 0.4] : [0.13, 0.33];
  const people = wide ? [STAFF[0], STAFF[1], STAFF[2], av] : [STAFF[1], av];
  const mm = Math.max(5, stats.meetMin || 0);
  const t0 = ((W * seats[0]) | 0) + 20, t1 = ((W * seats[seats.length - 1]) | 0) + 74;
  px(ctx, t0 - 14, fy + 1, t1 - t0 + 28, 6, "#5A4A8C"); px(ctx, t0 - 12, fy + 2, t1 - t0 + 24, 4, "#6A5AA0");   // thảm dưới bàn
  const dozers = [];
  seats.forEach((p, i) => {
    const sx = (W * p) | 0, me = people[i] === av;
    spSeatChair(ctx, sx, fy, me ? null : ["#2E3242", "#4A5068"]);
    const doze = !me && i === 1 && f % 16 >= 9;                  // một người ngủ gật (gục xuống bàn)
    const mood = me ? (mm > 45 ? "tired" : "focus") : doze ? "tired" : "focus";
    drawChar(ctx, people[i], doze ? (f % 8 < 4 ? BODY_SLEEP1 : BODY_SLEEP2) : (f + i) % 6 < 3 ? BODY_SIT1 : BODY_SIT2, mood, sx, cy, 2.0);
    if (doze) dozers.push(sx);                                     // gục xuống bàn họp — Z + bóng mũi vẽ sau bàn
  });
  // bàn gỗ dài
  px(ctx, t0, fy - 26, t1 - t0, 4, "#B07A44"); px(ctx, t0, fy - 26, t1 - t0, 1, "#D49A5E");
  for (let g = t0 + 6; g < t1 - 8; g += 17) px(ctx, g, fy - 24, 9, 1, "#9C6A38");              // vân gỗ
  px(ctx, t0 + 2, fy - 22, t1 - t0 - 4, 6, "#8A5A30"); px(ctx, t0 + 2, fy - 17, t1 - t0 - 4, 1, "#6B4426");
  px(ctx, t0 + 5, fy - 16, 3, 16, "#6B4426"); px(ctx, t1 - 8, fy - 16, 3, 16, "#6B4426");
  // đồ trên bàn: mỗi chỗ laptop + cà phê, thêm 1 món riêng (bánh / loa hội nghị / bình nước / sổ tay)
  const extra = wide ? ["snack", "speaker", "jug", "note"] : ["speaker", "note"];
  seats.forEach((p, i) => {
    const sx = (W * p) | 0;
    if (dozers.includes(sx)) spSnore(ctx, sx, cy, f * 280, i);    // cảnh họp không có t (f = t/280); đầu úp chỗ laptop → bỏ laptop
    else {
      spSil(ctx, sx + 33, fy - 37, [[0, 0, 11, 8, "#3A4152"], [-2, 8, 15, 2, "#8A8FA0"]], "#1E1826");   // laptop
      px(ctx, sx + 34, fy - 36, 9, 6, (f + i) % 5 === 0 ? "#B8F4FF" : "#5FD4F0");
      px(ctx, sx + 35, fy - 35, 4, 1, "#E8FBFF");
    }
    const cx = sx + 50;                                          // tách cà phê + đĩa
    px(ctx, cx - 1, fy - 27, 8, 1, "#E0E4EC"); px(ctx, cx, fy - 31, 6, 4, "#F5F7FA"); px(ctx, cx + 6, fy - 30, 2, 2, "#F5F7FA");
    px(ctx, cx + 1, fy - 31, 4, 1, "#6B4226");
    if ((f + i) % 3 === 0) px(ctx, cx + 2, fy - 35 - (f % 2), 1, 3, "rgba(255,255,255,0.7)");
    const ex = sx + 60;
    if (extra[i] === "snack") {                                  // đĩa bánh quy
      px(ctx, ex - 1, fy - 27, 11, 1, "#E8EDF2");
      px(ctx, ex, fy - 29, 3, 2, "#C98B52"); px(ctx, ex + 4, fy - 30, 3, 3, "#B5793F"); px(ctx, ex + 7, fy - 29, 3, 2, "#C98B52");
      px(ctx, ex + 5, fy - 29, 1, 1, "#5C4332");
    } else if (extra[i] === "speaker") {                         // loa hội nghị tam giác, đèn xanh
      spSil(ctx, ex, fy - 29, [[0, 1, 11, 2, "#2A2F44"], [3, 0, 5, 1, "#3A3E50"]], "#14121F");
      px(ctx, ex + 5, fy - 28, 1, 1, f % 3 ? "#4EC9A8" : "#2C6A5E");
    } else if (extra[i] === "jug") {                             // bình nước thuỷ tinh + ly
      spSil(ctx, ex, fy - 35, [[0, 0, 6, 9, "#C9E8F5"], [6, 2, 2, 3, "#C9E8F5"], [9, 5, 3, 4, "#C9E8F5"]], "#3A5A7A");   // có viền: không chìm vào nền kính
      px(ctx, ex + 1, fy - 31, 4, 5, "#5FA8D8"); px(ctx, ex + 9, fy - 28, 3, 2, "#5FA8D8");
      px(ctx, ex, fy - 36, 6, 1, "#9AA2B5"); px(ctx, ex + 1, fy - 34, 1, 3, "#FFFFFF");
    } else if (extra[i] === "note") {                            // sổ tay + bút
      px(ctx, ex, fy - 27, 10, 1, "#F5F7FA"); px(ctx, ex, fy - 28, 10, 1, "#E8E4DA");
      px(ctx, ex + 1, fy - 29, 8, 1, "#4F6BD8");
    }
  });
  if (wide) spBin(ctx, t1 + 6, fy);
  // SẾP thuyết trình: phần lớn đứng chỉ que vào màn hình, thỉnh thoảng quay sang khua tay
  const gesture = f % 12 >= 9;
  drawChar(ctx, BOSS, gesture ? BODY_SCOLD1 : BODY_STAND, "happy", bx, cy, 2.0, gesture);
  if (!gesture) {                                                // que chỉ từ tay phải lên màn hình
    const hx = bx + 26, hy = cy + 25, tx = scX + 10 + (f % 4 < 2 ? 0 : 6), ty = scY + scH - 10;
    for (let s = 0; s <= 10; s++) px(ctx, (hx + (tx - hx) * s / 10) | 0, (hy + (ty - hy) * s / 10) | 0, 2, 2, "#5C4332");
    px(ctx, tx - 1, ty - 1, 3, 3, "#E0303A");
  }
  if (f % 18 < 7) {                                              // sếp nói
    const msg = MEET_LINES[Math.floor(f / 18) % MEET_LINES.length], bw = msg.length * 5 + 8;
    globalThis.SCENE_BUBBLE = true;
    const x0 = Math.max(2, Math.min(bx - bw + 30, W - bw - 2));
    px(ctx, x0 - 1, 1, bw + 2, 13, "#1E1826"); px(ctx, x0, 2, bw, 11, "#FFFFFF");
    px(ctx, bx + 20, 13, 4, 3, "#1E1826"); px(ctx, bx + 21, 13, 2, 2, "#FFFFFF");
    ctx.fillStyle = "#2A3A7A"; ctx.font = "bold 8px monospace"; ctx.fillText(msg, x0 + 4, 10);
  } else {                                                       // đồng hồ họp: hẹn 5 phút, thực tế…
    const tx = (W * (wide ? 0.2 : 0.3)) | 0;
    px(ctx, tx, 6, 78, 15, "#1E1826"); px(ctx, tx + 1, 7, 76, 13, "#10141E");
    ctx.font = "bold 8px monospace"; ctx.fillStyle = "#8B93AD"; ctx.fillText("HỌP 5'", tx + 4, 16);
    px(ctx, tx + 3, 13, 30, 1, "#C8322B");
    ctx.fillStyle = f % 2 ? "#F2C14E" : "#E0A23C"; ctx.fillText("→ " + mm + "'", tx + 40, 16);
  }
}

/* ================= GIẢI LAO — pantry ================= */
function sceneBreakRoom(ctx, av, f, W, H) {
  const fy = H - 10, cy = fy - 48, cx = (W / 2 - 18) | 0;
  px(ctx, 0, 0, W, H, "#332B3E");
  for (let y = 26; y < fy; y += 5)                          // gạch ốp
    for (let x = (y / 5) % 2 ? 0 : 5; x < W; x += 10)
      px(ctx, x, y, 5, 5, "#3E3550");
  px(ctx, 0, 25, W, 1, "#4A4160");
  groundBand(ctx, W, H, "#44405E", "#3A3652", "#55506E", "#E0A23C");

  // quầy bếp trái
  const q0 = (W * 0.06) | 0, qw = (W * 0.27) | 0;
  px(ctx, q0, fy - 24, qw, 4, "#9C6239");
  px(ctx, q0, fy - 24, qw, 1, "#C98B52");
  px(ctx, q0, fy - 20, qw, 20, "#7A4C2B");
  for (let x = q0 + 5; x < q0 + qw - 14; x += 18) px(ctx, x, fy - 15, 12, 11, "#8F5E31");
  px(ctx, q0 + 5, fy - 46, 18, 22, "#B5382F");              // máy cà phê
  px(ctx, q0 + 8, fy - 42, 12, 7, "#1E1826");
  px(ctx, q0 + 11, fy - 32, 6, 4, "#F5EFDD");
  if (f % 2) px(ctx, q0 + 13, fy - 36, 1, 4, "#6B4A33");
  px(ctx, q0 + 30, fy - 34, 13, 10, "#C9D2DC");             // ấm nước
  [0, 9, 18].forEach((dx) => px(ctx, q0 + 50 + dx, fy - 32, 6, 8, "#F2C14E")); // ly trên quầy
  const wide = W > 560;
  if (wide) {
    if (qw > 118) {                                         // lò vi sóng trên quầy
      px(ctx, q0 + 84, fy - 37, 24, 13, "#C9D2DC"); px(ctx, q0 + 86, fy - 35, 14, 9, "#1E1826");
      px(ctx, q0 + 87, fy - 34, 12, 7, f % 8 < 4 ? "#3A2E22" : "#5C4332"); px(ctx, q0 + 102, fy - 34, 4, 2, "#4EC9A8");
      px(ctx, q0 + 102, fy - 30, 4, 4, "#8B93AD");
    }
    px(ctx, q0, 4, qw, 17, "#7A4C2B"); px(ctx, q0, 4, qw, 1, "#9C6239");               // tủ bếp treo
    for (let x = q0 + 2; x < q0 + qw - 20; x += 24) { px(ctx, x, 6, 22, 13, "#8F5E31"); px(ctx, x + 18, 12, 2, 3, "#D9C49A"); }
    spFrame(ctx, (W * 0.585) | 0, 7, "#F5EFDD", "#C98B52");                              // tranh cà phê
    spVending(ctx, (W * 0.575) | 0, fy, "#C8584E");                                      // máy bán snack
    spBin(ctx, (W * 0.455) | 0, fy);
    spPalm(ctx, (W * 0.955) | 0, fy);
  }

  // tủ lạnh + cây nước + bàn donut
  const fx = (W * 0.40) | 0;
  px(ctx, fx, fy - 42, 20, 42, "#C9D2DC");
  px(ctx, fx, fy - 26, 20, 1, "#8B93AD");
  px(ctx, fx + 15, fy - 38, 2, 8, "#8B93AD");
  px(ctx, fx + 4, fy - 39, 4, 4, "#E0588A"); px(ctx, fx + 10, fy - 34, 4, 4, "#4EC9A8");
  const wx = (W * 0.67) | 0;
  px(ctx, wx, fy - 30, 15, 30, "#E8EDF2");                  // cây nước
  px(ctx, wx + 2, fy - 39, 11, 9, "#9ED4E8");
  if (f % 4 === 0) px(ctx, wx + 5, fy - 37, 3, 3, "#E8F6FB");
  const bx = (W * 0.82) | 0;
  px(ctx, bx, fy - 20, 32, 3, "#9C6239"); px(ctx, bx + 14, fy - 17, 5, 17, "#7A4C2B");
  px(ctx, bx + 9, fy - 26, 11, 5, "#F2C14E"); px(ctx, bx + 13, fy - 24, 3, 2, "#B5382F"); // donut
  if (wide) {                                               // 2 đồng nghiệp đứng tám chuyện cạnh bàn donut
    drawChar(ctx, STAFF[1], BODY_COFFEE, "happy", bx + 36, cy, 2.0);
    drawChar(ctx, STAFF[0], BODY_PHONE, "happy", bx - 34, cy, 2.0);
    if (f % 6 < 3) { ctx.fillStyle = "#F2C14E"; ctx.font = "bold 8px monospace"; ctx.fillText("♪", bx + 14, fy - 34); }
  }

  drawChar(ctx, av, BODY_COFFEE, "happy", cx, cy, 2.0);
  // sprite v8 tự cầm cốc (bên trái thân, logic cột 7-12 hàng 21-29) → chỉ vẽ hơi nóng
  if (f % 2) { px(ctx, cx + 7, cy + 15, 1, 3, "#C9D8D2"); px(ctx, cx + 10, cy + 12, 1, 3, "#C9D8D2"); }
  else px(ctx, cx + 9, cy + 14, 1, 3, "#C9D8D2");
}

/* ================= LƯỚT MẠNG — góc chill ================= */
// ===== LƯỚT MẠNG: màn hình laptop vẽ lại GIAO DIỆN (pixel) của trang người dùng đang xem =====
// background.js chỉ lưu TÊN MIỀN (cfg.slackHost) → bar.js bơm globalThis.SLACK_SITE. Không chụp màn hình thật.
const SITE_SKINS = [
  ["youtube", ["youtube.com"]], ["tiktok", ["tiktok.com"]], ["facebook", ["facebook.com"]],
  ["insta", ["instagram.com", "threads.net"]], ["shop", ["shopee.vn", "lazada.vn", "tiki.vn", "sendo.vn", "dienmayxanh.com", "thegioididong.com"]],
  ["movie", ["netflix.com", "fptplay.vn", "vieon.vn", "tv360.vn"]], ["twitch", ["twitch.tv", "bilibili.com"]],
  ["music", ["spotify.com", "zingmp3.vn", "nhaccuatui.com"]], ["social", ["x.com", "twitter.com", "reddit.com", "9gag.com", "pinterest.com"]],
];
const SITE_DEMO = ["youtube", "tiktok", "facebook", "shop", "news", "movie", "insta", "music", "twitch", "social"];
function siteSkin(host) {
  if (!host) return "news";
  for (const [k, list] of SITE_SKINS) if (list.some((d) => host === d || host.endsWith("." + d))) return k;
  return "news";                                               // báo, diễn đàn, trang lạ: trang tin
}
// vẽ nội dung trang vào khung (x, y, w, h). f = nhịp hình (280ms)
function spSitePage(ctx, skin, x, y, w, h, f) {
  const R = (a, b, c, d, col) => {                           // cắt gọn trong khung: không tràn ra ngoài màn
    const x0 = Math.max(0, a), y0 = Math.max(0, b), x1 = Math.min(w, a + c), y1 = Math.min(h, b + d);
    if (x1 > x0 && y1 > y0) px(ctx, x + x0, y + y0, x1 - x0, y1 - y0, col);
  };
  if (skin === "youtube") {
    R(0, 0, w, h, "#FFFFFF"); R(0, 0, w, 5, "#F5F5F5");
    R(2, 1, 6, 3, "#FF0033"); R(4, 2, 2, 1, "#FFFFFF");          // logo nút play đỏ
    R(12, 1, w - 26, 3, "#E8E8E8");                            // ô tìm kiếm
    const vw = (w * 0.64) | 0, vh = h - 12;
    R(2, 7, vw, vh, "#14121F");
    R(4, 9, vw - 4, vh - 6, ["#3E6FD8", "#C8584E", "#3E8E5E"][Math.floor(f / 20) % 3]);   // khung video đổi cảnh
    R(vw / 2 - 2 | 0, 7 + vh / 2 - 3 | 0, 5, 6, "rgba(255,255,255,0.0)");
    R(2, 7 + vh - 2, vw, 1, "#5A5A5A"); R(2, 7 + vh - 2, ((f % 40) / 40 * vw) | 0, 1, "#FF0033");   // thanh tiến độ
    for (let i = 0; i < 3; i++) {                              // cột video đề xuất
      const ty = 7 + i * ((vh / 3) | 0);
      R(vw + 4, ty, 8, 5, ["#E0A23C", "#7D5BC4", "#4EC9A8"][i]); R(vw + 13, ty, w - vw - 15, 1, "#606060"); R(vw + 13, ty + 2, w - vw - 19, 1, "#B0B0B0");
    }
  } else if (skin === "tiktok") {
    R(0, 0, w, h, "#000000");
    const vw = (h * 0.62) | 0, vx = ((w - vw) / 2) | 0;
    const sw = (f % 18) < 2 ? ((f % 18) * h / 2) | 0 : 0;      // vuốt lên clip mới
    const cols = [["#FE2C55", "#25F4EE"], ["#7D5BC4", "#F2C14E"], ["#3E8E5E", "#E0588A"]][Math.floor(f / 18) % 3];
    R(vx, 0 - sw, vw, h, cols[0]); R(vx + 2, h * 0.45 - sw | 0, vw - 4, (h * 0.3) | 0, cols[1]);
    R(vx + vw / 2 - 3 | 0, h * 0.25 - sw | 0, 6, 6, "#FFF3D6");                               // "người" trong clip nhún nhảy
    R(vx + vw / 2 - 2 + (f % 2 ? 1 : -1) | 0, h * 0.25 + 6 - sw | 0, 4, 7, "#1E1826");
    [[0, "#FE2C55"], [7, "#FFFFFF"], [14, "#FFFFFF"]].forEach(([dy, c]) => R(vx + vw + 3, 8 + dy, 3, 3, c));   // tim / bình luận / chia sẻ
    R(vx + 2, h - 7, vw - 10, 1, "#FFFFFF"); R(vx + 2, h - 5, vw - 16, 1, "#B0B0B0");
  } else if (skin === "facebook" || skin === "social") {
    const top = skin === "facebook" ? "#1877F2" : "#1E1E1E", bg = skin === "facebook" ? "#F0F2F5" : "#FFFFFF";
    R(0, 0, w, h, bg); R(0, 0, w, 5, top); R(2, 1, 3, 3, "#FFFFFF"); R(8, 1, 20, 3, skin === "facebook" ? "#4A93F5" : "#3A3A3A");
    const off = (f * 2) % 26;                                  // feed cuộn liên tục
    for (let p = 0; p < 3; p++) {
      const py = 7 + p * 26 - off;
      if (py > h - 3 || py < -24) continue;
      const card = (a, b, c, d, col) => { const yy = Math.max(6, py + b), hh = Math.min(py + b + d, h - 1) - yy; if (hh > 0) R(a, yy, c, hh, col); };
      card(4, 0, w - 8, 23, "#FFFFFF");
      card(6, 2, 4, 4, ["#E0A23C", "#7D5BC4", "#3E8E5E"][p]); card(12, 3, 20, 1, "#606060");
      card(6, 8, w - 12, 10, ["#9ED4E8", "#F2C14E", "#E0588A"][(p + Math.floor(f / 26)) % 3]);
      card(6, 20, 6, 1, skin === "facebook" ? "#1877F2" : "#E0303A"); card(15, 20, 8, 1, "#B0B0B0");
    }
  } else if (skin === "insta") {
    R(0, 0, w, h, "#FFFFFF"); R(0, 0, w, 5, "#FAFAFA"); R(2, 1, 14, 3, "#1E1E1E");
    for (let i = 0; i < 5 && 4 + i * 11 < w - 8; i++) {        // story vòng gradient
      R(3 + i * 11, 7, 8, 8, i % 2 ? "#F58529" : "#DD2A7B"); R(4 + i * 11, 8, 6, 6, "#FFFFFF"); R(5 + i * 11, 9, 4, 4, ["#E0A23C", "#4F6BD8", "#3E8E5E", "#C8584E", "#7D5BC4"][i]);
    }
    R(3, 18, w - 6, h - 24, "#8134AF"); R(3, 18, ((w - 6) / 2) | 0, h - 24, "#DD2A7B"); R(w / 2 | 0, 18 + ((h - 24) / 2 | 0), (w - 6) / 2 | 0, ((h - 24) / 2) | 0, "#F58529");
    if (f % 10 < 4) { R(w / 2 - 3 | 0, 18 + (h - 24) / 2 - 3 | 0, 7, 5, "#FFFFFF"); }    // thả tim
    R(3, h - 4, 4, 3, "#E0303A"); R(9, h - 4, 4, 3, "#1E1E1E");
  } else if (skin === "shop") {
    R(0, 0, w, h, "#F5F5F5"); R(0, 0, w, 6, "#EE4D2D"); R(2, 1, 5, 4, "#FFFFFF"); R(10, 2, w - 22, 2, "#FFFFFF");
    R(w - 9, 1, 6, 4, "#FFFFFF"); R(w - 8, 2, 4, 2, "#EE4D2D");                               // giỏ hàng
    const cw = ((w - 8) / 3) | 0, chh = ((h - 9) / 2) | 0;
    for (let i = 0; i < 6; i++) {
      const gx = 2 + (i % 3) * (cw + 2), gy = 8 + ((i / 3) | 0) * (chh + 1);
      R(gx, gy, cw, chh - 1, "#FFFFFF"); R(gx + 1, gy + 1, cw - 2, chh - 6, ["#9ED4E8", "#F2C14E", "#E0588A", "#7FD8B0", "#C9A0E8", "#F0A060"][i]);
      R(gx + 1, gy + chh - 4, cw - 6, 1, "#606060"); R(gx + 1, gy + chh - 3, 6, 1, "#EE4D2D");
      if (i === (Math.floor(f / 6) % 6)) R(gx + cw - 6, gy + 1, 5, 3, "#EE4D2D");          // nhãn SALE chạy
    }
  } else if (skin === "movie") {
    R(0, 0, w, h, "#141414"); R(2, 1, 6, 4, "#E50914");
    R(0, 6, w, (h * 0.5) | 0, "#3A1418"); R(4, 9, (w * 0.4) | 0, 2, "#FFFFFF"); R(4, 13, (w * 0.3) | 0, 1, "#B0B0B0");
    R(4, 16, 10, 3, "#FFFFFF"); R(16, 16, 10, 3, "#6D6D6E");
    const pyy = 8 + ((h * 0.5) | 0), off = (f % 30);
    for (let i = 0; i < 6; i++) { const xx = 2 + i * 13 - off / 3 | 0; if (xx > -10 && xx < w - 4) R(xx, pyy, 11, h - pyy - 2, ["#C8584E", "#4F6BD8", "#E0A23C", "#3E8E5E", "#7D5BC4", "#D9718F"][i]); }
  } else if (skin === "twitch") {
    R(0, 0, w, h, "#0E0E10"); R(0, 0, w, 5, "#18181B"); R(2, 1, 5, 3, "#9146FF");
    const vw = (w * 0.68) | 0;
    R(2, 7, vw, h - 10, "#2A2F44"); R(5, 10, vw - 6, h - 16, ["#3E6FD8", "#3E8E5E"][Math.floor(f / 25) % 2]);
    R(4, 9, 6, 2, "#E91916");                                  // nhãn LIVE
    for (let i = 0; i < 6; i++) {                              // khung chat chạy
      const cy2 = 8 + ((i * 5 + f) % (h - 10));
      R(vw + 4, cy2, 3, 1, ["#9146FF", "#00C8AF", "#FF7F50"][i % 3]); R(vw + 8, cy2, w - vw - 11 - (i % 3) * 3, 1, "#ADADB8");
    }
  } else if (skin === "music") {
    R(0, 0, w, h, "#121212"); R(2, 1, 5, 4, "#1DB954");
    const aw = Math.min(h - 14, (w * 0.4) | 0);
    R(4, 7, aw, aw, "#7D5BC4"); R(6, 9, aw - 4, aw - 4, "#E0588A"); R(4 + aw / 2 - 2 | 0, 7 + aw / 2 - 2 | 0, 4, 4, "#121212");
    for (let b = 0; b < 7; b++) {                              // cột sóng nhạc nhảy
      const bh = 3 + ((b * 5 + f * 3) % 11);
      R(aw + 10 + b * 4, 7 + aw - bh, 3, bh, "#1DB954");
    }
    R(4, h - 5, w - 8, 1, "#535353"); R(4, h - 5, ((f % 50) / 50 * (w - 8)) | 0, 1, "#FFFFFF");
  } else if (skin === "excel") {                               // giả vờ làm việc khi sếp tới
    R(0, 0, w, h, "#FFFFFF"); R(0, 0, w, 5, "#1D6F42"); R(2, 1, 6, 3, "#FFFFFF");
    for (let gx = 0; gx < w; gx += 9) R(gx, 6, 1, h - 6, "#D0D7DE");
    for (let gy = 6; gy < h; gy += 4) R(0, gy, w, 1, "#D0D7DE");
    for (let r = 0; r < 5; r++) R(10, 8 + r * 4, 6 + (r * 5) % 12, 2, "#1D6F42");
  } else {                                                     // "news": báo / diễn đàn
    R(0, 0, w, h, "#FFFFFF"); R(0, 0, w, 6, "#9F224E"); R(2, 1, 14, 4, "#FFFFFF");
    const off = (f % 40) / 4 | 0;
    R(3, 8 - off, (w * 0.55) | 0, 13, "#B5C2E0"); R((w * 0.55 + 6) | 0, 8 - off, (w * 0.4) | 0, 2, "#1E1E1E"); R((w * 0.55 + 6) | 0, 12 - off, (w * 0.35) | 0, 1, "#808080");
    for (let i = 0; i < 4; i++) { const ly = 24 + i * 4 - off; if (ly > 6 && ly < h - 1) R(3, ly, w - 10 - (i % 2) * 8, 1, i % 2 ? "#B0B0B0" : "#404040"); }
  }
}
// khung PHÓNG TO màn hình: cửa sổ trình duyệt pixel (3 nút, thanh địa chỉ ghi tên miền) + nội dung trang
function spBrowser(ctx, x, y, w, h, skin, title, f) {
  spSil(ctx, x, y, [[0, 0, w, h, "#D8D4E8"]], "#14121F");
  px(ctx, x, y, w, 5, "#B8B2CC");
  px(ctx, x + 2, y + 2, 1, 1, "#E0303A"); px(ctx, x + 4, y + 2, 1, 1, "#F2C14E"); px(ctx, x + 6, y + 2, 1, 1, "#3E8E5E");
  px(ctx, x + 9, y + 1, w - 11, 3, "#F5F3FA");
  ctx.fillStyle = "#3A3458"; ctx.font = "5px monospace";
  ctx.fillText(String(title).slice(0, Math.max(6, ((w - 12) / 3) | 0)), x + 10, y + 4);
  spSitePage(ctx, skin, x + 1, y + 5, w - 2, h - 6, f);
}

/* ================= NGÀY LƯƠNG — sân khấu ăn mừng ================= */
// LƯƠNG VỀ TRỄ: 2 giờ đầu ca ngày lương chưa thấy "ting ting" — mình đứng F5 app ngân hàng, số dư vẫn trơ trơ
function sceneLatePay(ctx, av, f, t, W, H) {
  const fy = H - 10, cy = fy - 48, cx = (W / 2 - 40) | 0;
  globalThis.VN_EVENT = "latepay";
  px(ctx, 0, 0, W, H, "#1B1830");
  groundBand(ctx, W, H, "#2E2A45", "#282440", "#3E3A58", "#8A8FA0");
  px(ctx, (W / 2 - 70) | 0, 6, 140, 13, "#3E3A58");                 // băng rôn xám: chưa về
  ctx.fillStyle = "#C9C4D4"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
  ctx.fillText("HÔM NAY LƯƠNG VỀ... CHỨ?", W / 2, 15); ctx.textAlign = "left";
  drawChar(ctx, av, BODY_PHONE, "tired", cx, cy, 2.0);
  // màn hình app ngân hàng phóng to bên phải
  const ax = cx + 44, ay = Math.max(20, fy - 46), aw = 40, ah = 44;
  px(ctx, ax - 1, ay - 1, aw + 2, ah + 2, "#1E1826"); px(ctx, ax, ay, aw, ah, "#F5EFDD");
  px(ctx, ax, ay, aw, 8, "#2F6A9C");
  ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 6px monospace"; ctx.fillText("NGÂN HÀNG", ax + 3, ay + 6);
  ctx.fillStyle = "#7A6448"; ctx.font = "6px monospace"; ctx.fillText("SỐ DƯ", ax + 3, ay + 16);
  ctx.fillStyle = "#2B2118"; ctx.font = "bold 8px monospace"; ctx.fillText("1.204đ", ax + 3, ay + 26);
  const spin = f % 4;                                                // vòng xoay đang tải (F5)
  [[0, 0], [4, 0], [4, 4], [0, 4]].forEach(([dx, dy], i) => px(ctx, ax + 16 + dx, ay + 32 + dy, 3, 3, i === spin ? "#2F6A9C" : "#C9C4D4"));
  globalThis.SCENE_BUBBLE = true;
  const lines = ["F5 LẦN THỨ " + (37 + (f >> 3) % 50) + "...", "CHƯA THẤY TING TING...", "KẾ TOÁN ƠI CHUYỂN CHƯA?"];
  const msg = lines[Math.floor(f / 12) % lines.length], bw = msg.length * 5 + 8;
  const x0 = Math.max(2, Math.min(cx - bw + 34, W - bw - 2));
  px(ctx, x0 - 1, 21, bw + 2, 13, "#1E1826"); px(ctx, x0, 22, bw, 11, "#FFFFFF");
  ctx.fillStyle = "#3A4466"; ctx.font = "bold 8px monospace"; ctx.fillText(msg, x0 + 4, 30);
}
function sceneSalaryDay(ctx, av, f, t, W, H) {
  const fy = H - 10, cy = fy - 48, cx = (W / 2 - 16) | 0;
  const hr = realHour(), st = workHours().start;
  if (globalThis.FORCE_VN === "latepay" || (!globalThis.FORCE_VN && hr >= st && hr < st + 2))
    return sceneLatePay(ctx, av, f, t, W, H);
  px(ctx, 0, 0, W, H, "#1B1830");
  const flags = ["#E0588A", "#F2C14E", "#4EC9A8", "#4F6BD8"];
  px(ctx, 0, 2, W, 1, "#3E3A58");
  for (let x = 5, k = 0; x < W; x += 20, k++) {
    const c = flags[k % 4];
    px(ctx, x, 3, 9, 4, c); px(ctx, x + 1, 7, 7, 2, c); px(ctx, x + 2, 9, 5, 2, c); px(ctx, x + 3, 11, 3, 1, c);
  }
  dither(ctx, cx - 30, 13, 92, fy - 13, "#F5E3C0", 2);      // đèn rọi
  groundBand(ctx, W, H, "#2E2A45", "#282440", "#3E3A58", "#F2C14E");
  for (let i = 0; i < Math.ceil(W / 24); i++) {             // mưa xu
    const mx = (i * 29 + 8) % W;
    const my = ((t / 13 + i * 37) % (H + 24)) - 12;
    px(ctx, mx, my, 5, 5, "#F2C14E"); px(ctx, mx + 1, my + 1, 3, 3, "#FBE79B");
  }
  for (let i = 0; i < Math.ceil(W / 36); i++) {             // confetti
    const mx = (i * 53 + 21) % W;
    const my = ((t / 9 + i * 61) % (H + 12)) - 6;
    px(ctx, mx, my, 2, 3, flags[i % 4]);
  }
  px(ctx, (W / 2 - 70) | 0, 14, 140, 15, "#B5382F");        // băng rôn
  px(ctx, (W / 2 - 75) | 0, 13, 5, 17, "#8C2A24"); px(ctx, (W / 2 + 70) | 0, 13, 5, 17, "#8C2A24");
  ctx.fillStyle = "#FFF3D6"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
  ctx.fillText("★ LƯƠNG ĐÃ VỀ! ★", W / 2, 25); ctx.textAlign = "left";
  px(ctx, cx + 42, fy - 18, 20, 18, "#E6B84C");             // bao tiền
  px(ctx, cx + 47, fy - 23, 10, 5, "#C9972F");
  ctx.fillStyle = "#8A6510"; ctx.font = "bold 11px monospace"; ctx.fillText("₫", cx + 48, fy - 5);
  drawChar(ctx, av, f % 2 ? BODY_DANCE1 : BODY_DANCE2, "happy", cx, cy, 2.0);
  // …và bay đi ngay: từng tờ tiền mọc cánh bay khỏi bao, mỗi tờ một nơi đến
  const OUT = ["TIỀN NHÀ", "TRẢ NỢ", "TRÀ SỮA", "SHOPEE", "ĐIỆN NƯỚC"];
  const span = Math.max(60, W - cx - 70);
  OUT.forEach((lb, i) => {
    const q = ((t / 5200) + i / OUT.length) % 1;
    const mx = (cx + 56 + q * span) | 0, my = (fy - 24 - Math.sin(q * 3.14) * 22 - (i % 2) * 6) | 0;
    px(ctx, mx, my, 10, 6, "#4EC9A8"); px(ctx, mx + 1, my + 1, 8, 4, "#7EE0C4"); px(ctx, mx + 4, my + 2, 2, 2, "#2C6A5E");
    const fl = Math.floor(t / 110 + i) % 2;
    px(ctx, mx - 3, my - 1 - fl, 3, 2, "#FFFFFF"); px(ctx, mx + 10, my - 1 - fl, 3, 2, "#FFFFFF");   // cánh
    if (q > 0.15 && q < 0.9) { ctx.fillStyle = "#F8A8C0"; ctx.font = "bold 7px monospace"; ctx.fillText(lb, mx - 6, my - 4); }
  });
}

/* ================= VỀ NHÀ — phố đêm cuộn ================= */
function sceneStreet(ctx, av, t, f, W, H) {
  const fy = H - 10, cy = fy - 48;
  px(ctx, 0, 0, W, H, "#14121F");
  for (let i = 0; i < Math.ceil(W / 60); i++)
    px(ctx, (i * 61 + 17) % W, (i * 13) % 20 + 2, 1, 1, "#F4EBC3");
  px(ctx, W - 52, 5, 10, 10, "#F4EBC3"); px(ctx, W - 48, 7, 6, 6, "#14121F");
  const off = Math.floor(t / 28) % 100;
  for (let i = -1; i <= Math.ceil(W / 100); i++) {
    const bx = i * 100 - off, tall = (i % 2 + 2) % 2;
    px(ctx, bx, 16 - tall * 5, 62, fy - 16 + tall * 5, "#232746");
    for (let wy = 0; wy < 3 + tall; wy++)
      for (let wx = 0; wx < 2; wx++)
        px(ctx, bx + 10 + wx * 30, 23 + wy * 11 - tall * 5, 9, 6,
           (i + wx + wy) % 3 ? "#F2C14E" : "#2C3154");
    px(ctx, bx + 70, fy - 28, 18, 28, "#1C2038");
    px(ctx, bx + 75, fy - 22, 8, 6, "#F2C14E");
  }
  groundBand(ctx, W, H, "#232032", "#1C1A2B", "#2E2A45", "#4F6BD8");
  [0.22, 0.78].forEach((p) => {
    const lx = (W * p) | 0;
    px(ctx, lx, fy - 36, 3, 36, "#3A4152");
    px(ctx, lx - 4, fy - 41, 11, 5, "#F2C14E");
    dither(ctx, lx - 7, fy - 35, 17, 16, "#F5E3C0", 2);
  });
  // tan làm ĐÚNG GIỜ (trong 30 phút sau giờ tan) → pháo hoa ăn mừng
  const ws = (typeof globalThis !== "undefined" && globalThis.WORK_STATS) || {};
  const hr = realHour();
  if (ws.workEnd != null && hr >= ws.workEnd && hr < ws.workEnd + 0.5) {
    evFireworks(ctx, W, (t % 14000) / 14000, t);
    ctx.fillStyle = f % 2 ? "#F2C14E" : "#FFF3D6"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
    ctx.fillText("TAN LÀM ĐÚNG GIỜ!", W / 2, 12); ctx.textAlign = "left";
  }
  drawChar(ctx, av, walkSide(t), "happy", (W / 2 - 16) | 0, cy, 2.0);  // đi ngang về nhà
}

/* ================= NGỦ — phòng ngủ ================= */
function sceneSleep(ctx, f, W, H) {
  const fy = H - 10;
  px(ctx, 0, 0, W, H, "#120F20");
  spWindowP(ctx, (W * 0.74) | 0, 6, true);
  for (let i = 0; i < 4; i++) px(ctx, (i * 97 + 30) % W, (i * 11) % 15 + 4, 1, 1, "#4A4160");
  groundBand(ctx, W, H, "#231B2E", "#1D1626", "#30253E", "#4F6BD8");

  const bx = (W / 2 - 44) | 0;
  // nhà to hơn → tường / sàn khác + nội thất đã mua (scenes-home.js); mèo chỉ có khi đã "mua" mèo cưng
  const ownPet = typeof bedroomDecor === "function" ? bedroomDecor(ctx, W, H, fy, f, bx) : true;
  px(ctx, bx, fy - 32, 5, 32, "#4E3A2C");                   // đầu giường
  px(ctx, bx + 1, fy - 29, 3, 13, "#6B4F39");
  px(ctx, bx + 5, fy - 16, 74, 9, "#C9C4D4");               // nệm
  px(ctx, bx + 79, fy - 13, 5, 13, "#4E3A2C");              // chân giường
  px(ctx, bx, fy - 7, 5, 7, "#4E3A2C");
  px(ctx, bx + 7, fy - 20, 15, 7, "#FFFFFF");               // gối
  px(ctx, bx + 24, fy - 21, 52, 12, "#4F6BD8");             // chăn
  px(ctx, bx + 24, fy - 21, 52, 3, "#3A50A8");
  px(ctx, bx + 32, fy - 26, 13, 7, "#D6A87E");              // đầu nhân vật
  px(ctx, bx + 32, fy - 28, 13, 4, "#241F1C");              // tóc
  if (ownPet) {                                              // mèo ngủ trên chăn
    px(ctx, bx + 62, fy - 27, 11, 6, "#E0A23C");
    px(ctx, bx + 60, fy - 24, 3, 3, "#E0A23C"); px(ctx, bx + 70, fy - 30, 3, 3, "#E0A23C");
  }
  px(ctx, bx - 26, fy - 18, 16, 18, "#4E3A2C"); px(ctx, bx - 23, fy - 15, 10, 5, "#3A2B20"); // tủ
  px(ctx, bx + 88, fy - 4, 8, 4, "#B5382F"); px(ctx, bx + 98, fy - 4, 8, 4, "#B5382F");     // dép
  ctx.fillStyle = "#4C556B"; ctx.font = "11px monospace"; ctx.textAlign = "center";
  const dots = [". . .", "z . .", "z Z .", "z Z z"][f % 4];
  ctx.fillText(dots, W / 2 + 4, fy - 36); ctx.textAlign = "left";
  // 23h: GROUP CHAT CÔNG TY réo — điện thoại trên tủ đầu giường sáng lên, rung bần bật
  const hr = realHour();
  if (globalThis.FORCE_VN === "groupchat" || (!globalThis.FORCE_VN && hr >= 23 && hr < 23.75)) {
    globalThis.VN_EVENT = "groupchat";
    const shake = f % 2 ? 1 : 0, phx = bx - 23 + shake, phy = fy - 24;
    dither(ctx, phx - 6, phy - 6, 20, 10, "#4F6BD8", 2);            // quầng sáng màn hình
    px(ctx, phx, phy, 8, 5, "#1E1826"); px(ctx, phx + 1, phy + 1, 6, 3, "#9ED4E8");
    if (f % 2) { px(ctx, phx - 3, phy + 1, 2, 1, "#F2C14E"); px(ctx, phx + 9, phy + 1, 2, 1, "#F2C14E"); }   // rung
    const lines = ["GROUP CÔNG TY (37): MỌI NGƯỜI ƠI...", "SẾP: MAI 7H HỌP GẤP NHA", "SẾP: AI CÒN THỨC KHÔNG?"];
    const msg = lines[Math.floor(f / 14) % lines.length], bw = msg.length * 5 + 8;
    globalThis.SCENE_BUBBLE = true;
    const x0 = Math.max(2, Math.min(phx - 10, W - bw - 2));
    px(ctx, x0 - 1, 3, bw + 2, 13, "#1E1826"); px(ctx, x0, 4, bw, 11, "#FFFFFF");
    px(ctx, phx + 2, 16, 3, phy - 16 > 0 ? 2 : 0, "#1E1826");
    ctx.fillStyle = "#2A3A7A"; ctx.font = "bold 8px monospace"; ctx.fillText(msg, x0 + 4, 12);
  }
}

/* ================= DISPATCH ================= */
/* ---------- lớp co giãn v8 ----------
   Nhân vật v8 là 48×72 nhưng toàn bộ cảnh viết theo hộp nhân vật 32×48 → cảnh vẽ bằng
   toạ độ LOGIC rồi nhân SCENE_SCALE khi ra canvas. Mỗi cạnh hình chữ nhật được làm tròn
   riêng nên khối vẫn khít lưới pixel (nét 1px logic thành 1-2px thật). Đáy cảnh neo
   đúng đáy canvas; drawChar (sprites.js) nhận ra proxy qua __real và vẽ sprite 1:1. */
const SCENE_SCALE = 1.5;
function scaledCtx(ctx, S, Wl, Hl, Wr, Hr) {
  const oy = Hr - Math.round(Hl * S);
  const X = (x) => (x >= Wl ? Wr : Math.round(x * S));
  const Y = (y) => (y <= 0 ? 0 : y >= Hl ? Hr : Math.round(y * S) + oy);
  return {
    __real: ctx, __X: X, __Y: Y,
    get fillStyle() { return ctx.fillStyle; }, set fillStyle(v) { ctx.fillStyle = v; },
    get textAlign() { return ctx.textAlign; }, set textAlign(v) { ctx.textAlign = v; },
    get font() { return ctx.font; },
    set font(v) { ctx.font = v.replace(/(\d+(?:\.\d+)?)px/, (m, n) => Math.round(n * S) + "px"); },
    get imageSmoothingEnabled() { return ctx.imageSmoothingEnabled; },
    set imageSmoothingEnabled(v) { ctx.imageSmoothingEnabled = v; },
    fillRect(x, y, w, h) {
      if (w <= 0 || h <= 0) return;
      const x0 = X(x), y0 = Y(y);
      ctx.fillRect(x0, y0, Math.max(1, X(x + w) - x0), Math.max(1, Y(y + h) - y0));
    },
    clearRect() { ctx.clearRect(0, 0, Wr, Hr); },
    fillText(s, x, y) { ctx.fillText(s, Math.round(x * S), Y(y)); },
  };
}

// PHÒNG GIÁM ĐỐC: thanh "Sếp nghi ngờ" đầy → bị gọi lên (bar.js bật globalThis.BOSS_CALL ~25 giây).
// Sếp đứng sau bàn gỗ lớn khua tay la, mình đứng cúi đầu trước bàn, mồ hôi nhỏ giọt.
const BOSS_ROOM_LINES = ["EM LƯỚT GÌ MÀ CẢ BUỔI VẬY?", "DEADLINE TỚI ĐÂU RỒI EM?", "ANH THẤY HẾT ĐÓ NHA!",
  "LẦN SAU ANH TRỪ LƯƠNG ĐÓ!", "5H NỘP BÁO CÁO CHO ANH!"];
function sceneBossRoom(ctx, av, f, t, W, H) {
  const fy = H - 10, cy = fy - 48;
  px(ctx, 0, 0, W, H, "#3B2A22");                                   // tường ốp gỗ tối
  for (let x = 0; x < W; x += 24) px(ctx, x, 0, 1, fy, "#2E2019");
  px(ctx, 0, fy - 20, W, 1, "#5C4332");                             // nẹp ngang chân tường
  const wx = (W * 0.5 - 50) | 0, wy = 4, ww = 100, wh = Math.max(16, fy - 34);
  px(ctx, wx - 2, wy - 2, ww + 4, wh + 4, "#1E1510");               // cửa sổ lớn sau lưng sếp
  const SP = SKY_PHASES[dayPhase(realHour())], dark = dayPhase(realHour()) === "night";
  px(ctx, wx, wy, ww, wh, SP.mid); px(ctx, wx, wy, ww, 5, SP.top);  // trời theo giờ thật (ctx co giãn không clip được)
  for (let i = 0; i < 5; i++) {                                    // toà nhà phía xa
    const h = 6 + ((i * 7) % 4) * 3;
    px(ctx, wx + i * 20 + 2, wy + wh - h, 15, h, dark ? "#181D33" : "#A8C6DD");
    if (dark) px(ctx, wx + i * 20 + 6, wy + wh - h + 2, 2, 2, "#F2C14E");
  }
  for (let i = 1; i < 4; i++) px(ctx, wx + i * 25, wy, 1, wh, "#1E1510");
  groundBand(ctx, W, H, "#5A2A2A", "#4E2424", "#7A3A34", "#C8322B"); // thảm đỏ
  spRankRug(ctx, (W * 0.5 - 40) | 0, fy);
  spBookshelf(ctx, (W * 0.12) | 0, fy);
  spPlant(ctx, (W * 0.5 - 92) | 0, fy);
  spPalm(ctx, wx + ww + 10, fy);
  spClock(ctx, (W * 0.84) | 0, 6, f);
  spFrame(ctx, (W * 0.84) | 0, 24, "#6FA8DC", "#3E7A4E");
  // cờ + bằng khen
  px(ctx, wx + ww + 30, 8, 14, 10, "#C8322B"); px(ctx, wx + ww + 35, 11, 4, 4, "#F2C14E"); px(ctx, wx + ww + 29, 8, 1, fy - 8, "#8A8FA0");

  // SẾP sau bàn: khua tay xen kẽ, quay mặt sang trái (về phía mình)
  const bx = (W * 0.5 + 4) | 0, beat = Math.floor(t / 260);
  drawChar(ctx, BOSS, beat % 4 < 2 ? BODY_SCOLD1 : BODY_SCOLD2, "sneaky", bx, cy, 2.0, true);
  // bàn giám đốc che nửa dưới sếp
  const dx = (W * 0.5 - 30) | 0, dw = 76, dy = fy - 22;
  px(ctx, dx, dy, dw, 3, "#7A5236"); px(ctx, dx, dy, dw, 1, "#9C6E48");
  px(ctx, dx + 2, dy + 3, dw - 4, 19, "#5C3A26"); px(ctx, dx + 6, dy + 7, dw - 12, 11, "#4A2E1E");
  px(ctx, dx + 30, dy - 4, 16, 4, "#2A2A33"); px(ctx, dx + 31, dy - 3, 14, 2, "#F2C14E");   // bảng tên vàng
  px(ctx, dx + 8, dy - 6, 10, 6, "#E8E3D6"); px(ctx, dx + 9, dy - 7, 8, 1, "#F5EFDD");     // chồng hồ sơ
  px(ctx, dx + 60, dy - 5, 4, 5, "#E0A23C");                         // cốc trà
  // MÌNH đứng trước bàn, bên trái, cúi đầu
  const mx = (W * 0.5 - 62) | 0;
  drawChar(ctx, av, BODY_STAND, "tired", mx, cy + 1, 2.0, false);
  for (let i = 0; i < 2; i++) {                                     // giọt mồ hôi rơi
    const d = (Math.floor(t / 120) + i * 5) % 10;
    px(ctx, mx + 24 + i * 4, cy + 6 + d, 2, 2, "#8FD3F0");
  }
  // bong bóng của sếp (lời la đổi mỗi ~3 giây)
  globalThis.SCENE_BUBBLE = true;
  const msg = BOSS_ROOM_LINES[Math.floor(t / 3000) % BOSS_ROOM_LINES.length], bw = msg.length * 5 + 8;
  const x0 = Math.max(2, Math.min(bx - bw + 24, W - bw - 2));
  px(ctx, x0 - 1, 1, bw + 2, 13, "#1E1826"); px(ctx, x0, 2, bw, 11, "#FFFFFF");
  px(ctx, bx + 8, 13, 4, 3, "#1E1826"); px(ctx, bx + 9, 13, 2, 2, "#FFFFFF");
  ctx.fillStyle = "#C8322B"; ctx.font = "bold 8px monospace"; ctx.fillText(msg, x0 + 4, 10);
}

// TIỆC CUỐI NĂM (YEP): thứ 6 cuối cùng của tháng 12 + thứ 6 cách Tết 7-13 ngày, 16h-22h, đè cảnh văn phòng.
// Vòng 60 giây: sếp phát biểu (0-18s) → bốc thăm hộp may mắn (18-32s) → công bố giải của MÌNH (32-60s).
// Giải cố định theo ngày tiệc + tên (globalThis.PLAYER_NAME do bar bơm) — mở lại vẫn ra đúng giải đó.
const YEP_PRIZES = [   // [id, tên, trọng số / 100, xu thưởng]
  ["moto", "XE MÁY", 2, 300], ["phone", "ĐIỆN THOẠI ĐỜI MỚI", 4, 200], ["rice", "NỒI CƠM ĐIỆN", 14, 60],
  ["voucher", "VOUCHER 500K", 14, 60], ["fan", "QUẠT MÁY", 14, 40], ["flask", "BÌNH GIỮ NHIỆT", 18, 30],
  ["noodle", "THÙNG MÌ TÔM", 16, 30], ["pan", "CHẢO CHỐNG DÍNH", 18, 30],
];
function yepDayKey(d) {                         // "YYYY-MM-DD" nếu d là ngày tiệc, không thì null
  if (d.getDay() !== 5) return null;
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (d.getMonth() === 11 && d.getDate() + 7 > 31) return key;                 // thứ 6 cuối cùng tháng 12
  const day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  for (const s of TET_DATES) {
    const before = (new Date(s + "T00:00:00") - day0) / 86400000;
    if (before >= 7 && before <= 13) return key;                               // thứ 6 trước Tết ~1-2 tuần
  }
  return null;
}
function yepNow() {
  if (globalThis.FORCE_YEP) return true;
  const hr = realHour();
  return hr >= 16 && hr < 22 && !!yepDayKey(realDate());
}
function yepPrize() {
  const seed = (yepDayKey(realDate()) || "demo") + "|" + (globalThis.PLAYER_NAME || "");
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  let r = (h >>> 0) % 100;
  for (const p of YEP_PRIZES) { if (r < p[2]) return p; r -= p[2]; }
  return YEP_PRIZES[YEP_PRIZES.length - 1];
}
function spPrize(ctx, id, x, y) {               // biểu tượng giải ~16×12, (x,y) = góc trên-trái
  const O = "#1E1826";
  if (id === "moto") spSil(ctx, x, y, [[2, 6, 12, 3, "#C8322B"], [9, 3, 4, 3, "#C8322B"], [0, 8, 5, 5, "#2A2A33"], [11, 8, 5, 5, "#2A2A33"], [4, 4, 5, 2, "#3A3A46"]], O);
  else if (id === "phone") spSil(ctx, x + 4, y, [[0, 0, 8, 13, "#2A2A33"], [1, 1, 6, 10, "#6FA8DC"]], O);
  else if (id === "rice") spSil(ctx, x + 1, y + 2, [[0, 3, 14, 9, "#F2EFE8"], [1, 0, 12, 3, "#D8D4CC"], [6, -1, 2, 1, "#2A2A33"], [3, 6, 8, 2, "#E0588A"]], O);
  else if (id === "voucher") spSil(ctx, x, y + 3, [[0, 0, 16, 8, "#F2C14E"], [5, 0, 1, 8, "#C8322B"], [8, 2, 6, 1, "#8A6510"], [8, 5, 4, 1, "#8A6510"]], O);
  else if (id === "fan") spSil(ctx, x + 2, y, [[2, 0, 8, 8, "#BCD8F0"], [5, 3, 2, 2, "#4F6BD8"], [5, 8, 2, 4, "#8A8FA0"], [2, 12, 8, 1, "#8A8FA0"]], O);
  else if (id === "flask") spSil(ctx, x + 5, y, [[0, 2, 6, 11, "#4EC9A8"], [1, 0, 4, 2, "#2A2A33"], [1, 5, 4, 1, "#7EE0C4"]], O);
  else if (id === "noodle") spSil(ctx, x, y + 2, [[0, 0, 16, 10, "#E0A23C"], [2, 2, 12, 4, "#C8322B"], [4, 7, 8, 1, "#8A6510"]], O);
  else spSil(ctx, x, y + 5, [[0, 0, 11, 5, "#2A2A33"], [1, 1, 9, 2, "#4A4A55"], [11, 1, 6, 2, "#5C4332"]], O);   // chảo
}
function sceneYEP(ctx, av, f, t, W, H) {
  const fy = H - 10, cy = fy - 48, wide = W > 560;
  const ph = (t % 60000) / 1000;
  px(ctx, 0, 0, W, H, "#1B1424");                                  // hội trường tối
  const sL = (W * 0.5 - 70) | 0, sW = 140, sY = fy - 8;            // sân khấu
  for (let x = sL; x < sL + sW; x += 6) px(ctx, x, 0, 4, sY, x % 12 ? "#8C1F2B" : "#A8283A");   // rèm đỏ
  px(ctx, sL - 4, 0, sW + 8, 4, "#5E1520");
  // băng rôn: tên tiệc; lúc công bố đổi thành giải của mình (nhấp nháy, giải đặc biệt nền vàng)
  const prize = yepPrize(), revealing = ph >= 32, special = prize[2] <= 4;
  const banner = revealing ? (special ? "GIẢI ĐẶC BIỆT: " : "TRÚNG: ") + prize[1] + "!" : "TIỆC TẤT NIÊN " + realDate().getFullYear();
  const bnW = Math.max(sW - 28, banner.length * 5 + 12), bnX = ((W - bnW) / 2) | 0;
  px(ctx, bnX, 6, bnW, 14, "#F2C14E"); px(ctx, bnX + 1, 7, bnW - 2, 12, revealing && special && f % 2 ? "#F2C14E" : "#C8322B");
  ctx.fillStyle = revealing && f % 2 ? "#FBE79B" : "#FFF3D6"; ctx.font = "bold 8px monospace"; ctx.textAlign = "center";
  ctx.fillText(banner, W / 2, 16); ctx.textAlign = "left";
  dither(ctx, sL + 30, 20, 80, sY - 20, "#F5E3C0", 2);             // đèn rọi
  px(ctx, sL - 6, sY, sW + 12, 8, "#4A2E1E"); px(ctx, sL - 6, sY, sW + 12, 1, "#9C6E48");
  for (let i = 0; i < 8; i++) px(ctx, sL + i * 18 + 4, sY + 3, 3, 2, f % 2 === i % 2 ? "#F2C14E" : "#8A6510");   // đèn viền
  groundBand(ctx, W, H, "#2E2240", "#281E38", "#3E3058", "#C8322B");
  const flags = ["#E0588A", "#F2C14E", "#4EC9A8", "#4F6BD8"];       // dây cờ hai bên
  for (let x = 4, k = 0; x < W; x += 16, k++) if (x < sL - 6 || x > sL + sW + 6) px(ctx, x, 4 + (k % 2), 7, 6, flags[k % 4]);
  // bàn tròn khăn trắng phía sau khán giả
  const tables = wide ? [0.08, 0.22, 0.78, 0.92] : [0.1, 0.9];
  tables.forEach((r) => {
    const tx = (W * r - 14) | 0;
    px(ctx, tx, fy - 20, 28, 4, "#F5EFDD"); px(ctx, tx + 2, fy - 16, 24, 6, "#E8E3D6");
    px(ctx, tx + 5, fy - 24, 3, 4, "#F2C14E"); px(ctx, tx + 13, fy - 25, 4, 5, "#6FA8DC"); px(ctx, tx + 21, fy - 24, 3, 4, "#E0588A");
  });
  // SẾP trên sân khấu cầm mic
  const bx = sL + 30, by = sY - 48;
  const talking = ph < 18, drawing = ph >= 18 && ph < 32, reveal = ph >= 32;
  if (talking && npcHasAct("boss", "mic")) drawChar(ctx, BOSS, f % 8 < 4 ? BODY_MIC1 : BODY_MIC2, "happy", bx, by, 2.0, false);
  else if (reveal && npcHasAct("boss", "clap")) drawChar(ctx, BOSS, f % 2 ? BODY_CLAP1 : BODY_CLAP2, "happy", bx, by, 2.0, false);
  else {                                                           // chưa có ảnh động tác: đứng / khua tay + mic vẽ tay
    drawChar(ctx, BOSS, talking && f % 6 < 3 ? BODY_SCOLD1 : BODY_STAND, "happy", bx, by, 2.0, false);
    px(ctx, bx + 24, by + 18, 2, 6, "#2A2A33"); px(ctx, bx + 23, by + 16, 4, 3, "#4A4A55");
  }
  // hộp bốc thăm: lắc khi đang bốc
  const shake = drawing ? (f % 2 ? 1 : -1) : 0, hx = sL + 92 + shake, hy = sY - 18;
  spSil(ctx, hx, hy, [[0, 4, 20, 14, "#C8322B"], [-1, 0, 22, 4, "#E0588A"], [8, 6, 4, 8, "#F2C14E"]]);
  if (!reveal) { ctx.fillStyle = "#FFF3D6"; ctx.font = "bold 8px monospace"; ctx.fillText("?", hx + 8, hy + 16); }
  // khán giả: đồng nghiệp đứng vỗ tay / nhảy khi công bố
  const crowd = wide ? [0.12, 0.26, 0.74, 0.88] : [0.08, 0.84];
  crowd.forEach((r, i) => {
    const who = (globalThis.FRIENDS && globalThis.FRIENDS[i] && globalThis.FRIENDS[i].av) || STAFF[i % STAFF.length];
    // công bố giải: vỗ tay xen reo · bốc thăm: đứng chờ · sếp phát biểu: vỗ tay lác đác / cầm ly
    const pose = reveal ? ((f + i) % 2 ? BODY_CLAP1 : BODY_CLAP2) : drawing ? BODY_STAND
      : (f + i) % 8 < 2 ? BODY_CLAP1 : (f + i) % 8 < 5 ? BODY_STAND : BODY_COFFEE;
    drawChar(ctx, who, pose, "happy", (W * r - 16) | 0, cy, 2.0, r > 0.5);
  });
  // MÌNH đứng trước sân khấu bên trái; trúng giải thì nhảy + giải bay trên đầu
  const mx = sL - 38;
  drawChar(ctx, av, reveal ? (f % 2 ? BODY_DANCE1 : BODY_DANCE2) : BODY_STAND, reveal ? "happy" : "focus", mx, cy, 2.0, false);
  globalThis.YEP_PRIZE = reveal ? { day: yepDayKey(realDate()) || "demo", id: prize[0], name: prize[1], coins: prize[3] } : null;
  if (drawing) {                                                   // trống dồn: số nhảy loạn trên hộp
    ctx.fillStyle = f % 2 ? "#F2C14E" : "#FFFFFF"; ctx.font = "bold 8px monospace";
    ctx.fillText(String((f * 37) % 90 + 10), hx + 3, hy - 4);
  }
  if (reveal) {
    const k = Math.min(1, (ph - 32) / 2.5);                         // giải bay từ hộp xuống tay mình
    const gx = (hx + 2 + (mx + 8 - hx - 2) * k) | 0, gy = (hy - 14 - Math.sin(k * 3.14) * 16 + (k >= 1 ? 0 : 0)) | 0;
    if (k >= 1) for (let i = 0; i < 6; i++) {                       // lấp lánh
      const a = f + i * 2;
      px(ctx, gx + 8 + Math.round(Math.cos(a) * 12), gy + 6 + Math.round(Math.sin(a) * 8), 2, 2, i % 2 ? "#FBE79B" : "#FFFFFF");
    }
    spPrize(ctx, prize[0], gx, k >= 1 ? cy - 16 + (f % 2) : gy);
    globalThis.SCENE_BUBBLE = true;                                 // lời công bố nằm trên băng rôn
    for (let i = 0; i < Math.ceil(W / 30); i++) {                   // pháo giấy
      const cx2 = (i * 47 + 11) % W, cy2 = ((t / 11 + i * 53) % (H + 10)) - 5;
      px(ctx, cx2, cy2 | 0, 2, 3, flags[i % 4]);
    }
  } else if (talking) {
    globalThis.SCENE_BUBBLE = true;
    const lines = ["CẢM ƠN CẢ NHÀ MỘT NĂM VẤT VẢ!", "NĂM SAU KPI GẤP ĐÔI NHA!", "GIỜ LÀ PHẦN BỐC THĂM!!"];
    const msg = lines[Math.min(2, Math.floor(ph / 6))], bw = msg.length * 5 + 8;
    const x0 = Math.max(2, Math.min(bx + 34, W - bw - 2)), y0 = by + 4;   // cạnh đầu sếp, không che mặt
    px(ctx, x0 - 1, y0 - 1, bw + 2, 13, "#1E1826"); px(ctx, x0, y0, bw, 11, "#FFFFFF");
    px(ctx, x0 - 3, y0 + 4, 3, 3, "#1E1826");
    ctx.fillStyle = "#2A3A7A"; ctx.font = "bold 8px monospace"; ctx.fillText(msg, x0 + 4, y0 + 8);
  } else {
    globalThis.SCENE_BUBBLE = true;
    const msg = "BỐC THĂM" + ".".repeat(1 + (f % 3)), bw = 58;
    px(ctx, hx + 22, hy - 14, bw + 2, 13, "#1E1826"); px(ctx, hx + 23, hy - 13, bw, 11, "#FFFFFF");
    ctx.fillStyle = "#C8322B"; ctx.font = "bold 8px monospace"; ctx.fillText(msg, hx + 27, hy - 5);
  }
}

function renderStrip(ctxReal, av, state, t, Wr, Hr) {
  Wr = Wr | 0; Hr = Hr | 0;
  const W = Math.floor(Wr / SCENE_SCALE), H = Math.floor(Hr / SCENE_SCALE);
  const ctx = scaledCtx(ctxReal, SCENE_SCALE, W, H, Wr, Hr);
  CUR_H = H;
  // bar.js đọc sau mỗi khung: PLAYER_POS (drawChar ghi) để đặt bong bóng thoại; SCENE_BUBBLE = cảnh đang có
  // bong bóng riêng (sếp nói, mẹ gọi…) → bong bóng của player nhường chỗ
  globalThis.__PLAYER_AV = av; globalThis.PLAYER_POS = null; globalThis.SCENE_BUBBLE = false;
  const f = Math.floor(t / 280);
  ctx.clearRect(0, 0, W, H);
  if (globalThis.BOSS_CALL) state = "bosscall";                     // bị gọi lên phòng: đè mọi cảnh
  else if ((state === "working" || state === "overtime" || state === "slacking") && yepNow()) state = "yep";
  // ĐI LÀM / TAN CA (scenes-home.js sceneCommute): bar.js bật COMMUTE {dir, t0} đúng lúc người dùng đang nhìn; dashboard /
  // truyện 4 khung ép {dir, k} hoặc {dir} (lặp). Chỉ nhường phòng giám đốc.
  const CM = globalThis.COMMUTE;
  const cmK = CM && typeof sceneCommute === "function"
    ? (CM.k != null ? CM.k : CM.t0 != null ? (t - CM.t0) / COMMUTE_MS : (t % COMMUTE_MS) / COMMUTE_MS) : 1;
  if (state !== "bosscall" && cmK >= 0 && cmK < 1) state = "commute";
  // THAM QUAN NHÀ (nút "Nhà tôi" — bar.js bật HOUSE_TOUR {t0}; peek / dashboard ép {k} hoặc {}): đè cả đi làm / tan ca
  const HT = globalThis.HOUSE_TOUR;
  const htK = HT && typeof sceneHouseTour === "function"
    ? (HT.k != null ? HT.k : HT.t0 != null ? (t - HT.t0) / TOUR_MS : (t % TOUR_MS) / TOUR_MS) : 1;
  if (state !== "bosscall" && htK >= 0 && htK < 1) state = "tour";
  globalThis.YEP_PRIZE = null; globalThis.VN_EVENT = null;
  // TEAM BUILDING: cả phòng (và mình) mặc áo đồng phục — đổi tạm áo của STAFF trong khung này rồi trả lại
  const office = state === "working" || state === "overtime" || state === "slacking";
  // + đồng phục của công ty sau khi nhảy việc (scenes-company.js: ngân hàng mặc vest)
  const uniform = office && (vnOfficeEvent() === "teambuild" ? UNIFORM
    : typeof COMPANY_UNIFORM !== "undefined" ? COMPANY_UNIFORM[companyId()] : null);
  const savedStaff = uniform ? STAFF.map((s) => ({ shirt: s.shirt, wear: s.wear })) : null;
  if (uniform) { av = { ...av, ...uniform }; globalThis.__PLAYER_AV = av; STAFF.forEach((s) => Object.assign(s, uniform)); }
  try {
  switch (state) {
    case "yep":      sceneYEP(ctx, av, f, t, W, H); break;
    case "bosscall": sceneBossRoom(ctx, av, f, t, W, H); break;
    case "commute":  sceneCommute(ctx, av, t, f, W, H, CM.dir, cmK); break;
    case "tour":     sceneHouseTour(ctx, av, t, f, W, H, htK); break;
    case "working":  sceneWork(ctx, av, f, t, W, H); break;
    case "overtime": sceneOT(ctx, av, f, t, W, H); break;
    case "meeting":  sceneMeet(ctx, av, f, W, H); break;
    case "break":    sceneBreakRoom(ctx, av, f, W, H); break;
    case "slacking": sceneSlack(ctx, av, f, t, W, H); break;
    case "salary":   sceneSalaryDay(ctx, av, f, t, W, H); break;
    case "home":     (typeof sceneHomeLife === "function" ? sceneHomeLife : sceneStreet)(ctx, av, t, f, W, H); break;
    case "off":
    default:         sceneSleep(ctx, f, W, H); break;
  }
  } finally {
    if (savedStaff) STAFF.forEach((s, i) => Object.assign(s, savedStaff[i]));
  }
  const promo = globalThis.PROMO;                                     // bar.js bật khi vừa lên cấp
  if (promo && (promo.name || promo.msg)) spPromo(ctx, W, H, t, promo);
}
