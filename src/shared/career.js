// THĂNG CHỨC + XU LƯƠNG + GÓC BÀN — dữ liệu dùng chung (bar, shop, scenes qua globalThis.CAREER).
// Nạp bằng <script> thường (không module). Mọi thứ tính từ storage, không gửi đi đâu.
//
// Storage (ai ghi):
//   careerMinutes  tổng phút làm + họp từ trước tới nay        — background.js
//   coinPoints     điểm xu: 1/phút làm, 2/phút tăng ca, × pay/10 của cấp — background.js
//   coinsBonus     xu thưởng (ngày lương +PAYDAY_BONUS × pay/10) — background.js
//   paydayBonusFor "YYYY-M" đã thưởng ngày lương               — background.js
//   coinsSpent     xu đã tiêu ở cửa hàng                        — shop.js
//   ownedDecor     ["lamp", …] đồ đã mua                        — shop.js
//   deskDecor      { left, right, floor } id đang bày ("" = trống) — shop.js
//   careerLevelSeen cấp đã ăn mừng                              — bar.js
// Số dư = floor(coinPoints / POINTS_PER_COIN) + coinsBonus - coinsSpent  (không trang nào ghi đè trang khác).

const POINTS_PER_COIN = 6;      // 1 giờ làm ≈ 10 xu, tăng ca ≈ 20 xu
const PAYDAY_BONUS = 150;

// h = số GIỜ làm + họp tích luỹ để lên cấp: nhịp công sở thật TUA NHANH ×3 (thật: thử việc 2 tháng,
// chuyên viên 1 năm … chủ tịch 15 năm). Extension ghi nhận ~6 giờ/ngày × 22 ngày ≈ 130 giờ/tháng.
// t = thời gian ước tính hiện trong cửa hàng. chair = màu ghế [tối, sáng], plate = màu bảng tên ("" = chưa có)
// card = màu dải bên trái THẺ NHÂN VIÊN trên thanh (lên cấp = "cấp thẻ mới")
// pay = LƯƠNG theo cấp, xu / giờ làm-họp (×XU_VND: 10 xu = 100.000đ). Lên cấp là tăng lương (người dùng 12/11/2026):
// background.js nhân phút làm với pay/10 của cấp ĐANG GIỮ lúc làm (không truy thu) — bảng RANK_PAY bên đó phải khớp.
const RANKS = [
  { name: "Thực tập sinh", h: 0,    pay: 10, t: "",           card: "#B5BAC8", chair: ["#22262F", "#3A3E50"], plate: "" },
  { name: "Nhân viên",     h: 88,   pay: 12, t: "≈ 3 tuần",   card: "#9ED4E8", chair: ["#22262F", "#3A3E50"], plate: "#B5BAC8" },
  { name: "Chuyên viên",   h: 520,  pay: 15, t: "≈ 4 tháng",  card: "#6FA8DC", chair: ["#2E5E8C", "#4F86B8"], plate: "#B5BAC8" },
  { name: "Trưởng nhóm",   h: 1300, pay: 20, t: "≈ 10 tháng", card: "#8FD16A", chair: ["#2C6A5E", "#4EC9A8"], plate: "#C98B52" },
  { name: "Trưởng phòng",  h: 2600, pay: 28, t: "≈ 20 tháng", card: "#D9A06A", chair: ["#6B3E26", "#9C6440"], plate: "#C98B52" },
  { name: "Giám đốc",      h: 4680, pay: 40, t: "≈ 3 năm",    card: "#E0606A", chair: ["#7A1F2B", "#B5382F"], plate: "#F2C14E", rug: true },
  { name: "Chủ tịch",      h: 7800, pay: 60, t: "≈ 5 năm",    card: "#E8B04A", chair: ["#9A6E08", "#F2C14E"], plate: "#F2C14E", rug: true },
];
// lương theo cấp để hiện: "150.000đ/giờ" · thưởng ngày lương cũng nhân theo cấp
const payText = (lvl) => fmtMoney(RANKS[lvl].pay) + "/giờ";
const paydayBonusOf = (lvl) => Math.round(PAYDAY_BONUS * RANKS[lvl].pay / 10);
// mã nhân viên cố định theo tên: "NV-0214"
function empCodeOf(name) {
  let h = 7;
  for (const ch of String(name || "")) h = (h * 31 + ch.codePointAt(0)) % 9973;
  return "NV-" + String(h).padStart(4, "0");
}
// điều mở ra ở mỗi cấp (hiện trong cửa hàng)
const RANK_PERKS = [
  "Bàn + ghế cơ bản, đèn bàn",
  "Hết thử việc: bảng tên trên bàn, mở cúp + corgi",
  "Ghế lưng xanh dương, mở mèo béo",
  "Ghế xanh ngọc, bảng tên đồng",
  "Ghế da nâu",
  "Ghế da đỏ đô, bảng tên vàng, thảm đỏ",
  "Ghế vàng ròng. Hết chỗ để lên.",
];

// slot: left = góc trái bàn (hẹp) · right = góc phải bàn · floor = gầm bàn
// lv = cấp tối thiểu mới được mua
const DECOR_ITEMS = [
  { id: "lamp",     slot: "right", name: "Đèn bàn",                  price: 0 },
  { id: "photo",    slot: "right", name: "Khung ảnh gia đình",       price: 60 },
  { id: "bonsai",   slot: "right", name: "Cây bonsai",               price: 150 },
  { id: "coffee",   slot: "right", name: "Máy pha cà phê",           price: 200 },
  { id: "luckycat", slot: "right", name: "Mèo thần tài vẫy tay",     price: 220 },
  { id: "trophy",   slot: "right", name: "Cúp nhân viên của tháng",  price: 250, lv: 1 },
  { id: "tank",     slot: "right", name: "Bể cá mini",               price: 260 },
  { id: "cat",      slot: "right", name: "Mèo béo ngủ trên bàn",     price: 400, lv: 2 },
  { id: "pens",     slot: "left",  name: "Cốc bút",                  price: 30 },
  { id: "cactus",   slot: "left",  name: "Xương rồng mini",          price: 50 },
  { id: "duck",     slot: "left",  name: "Vịt cao su gỡ bug",        price: 80 },
  { id: "figure",   slot: "left",  name: "Mô hình robot",            price: 180 },
  { id: "slippers", slot: "floor", name: "Dép tổ ong",               price: 40 },
  { id: "noodles",  slot: "floor", name: "Thùng mì tôm dự trữ",      price: 70 },
  { id: "fan",      slot: "floor", name: "Quạt mini",                price: 90 },
  { id: "pillow",   slot: "floor", name: "Gối ôm ngủ trưa",          price: 120 },
  { id: "corgi",    slot: "floor", name: "Corgi nằm ngủ",            price: 500, lv: 1 },
];
const DECOR_SLOTS = { left: "Góc trái bàn", right: "Góc phải bàn", floor: "Dưới gầm bàn" };
const DEFAULT_DECOR = { left: "", right: "lamp", floor: "" };

function rankIndex(minutes) {
  const h = (minutes || 0) / 60;
  let i = 0;
  while (i + 1 < RANKS.length && h >= RANKS[i + 1].h) i++;
  return i;
}
// tiến độ tới cấp kế: { idx, rank, next, pct 0-100, hoursLeft }
function careerProgress(minutes) {
  const idx = rankIndex(minutes), rank = RANKS[idx], next = RANKS[idx + 1] || null;
  const h = (minutes || 0) / 60;
  if (!next) return { idx, rank, next, pct: 100, hoursLeft: 0 };
  const pct = Math.max(0, Math.min(100, ((h - rank.h) / (next.h - rank.h)) * 100));
  return { idx, rank, next, pct, hoursLeft: Math.max(0, next.h - h) };
}
// "còn 120 giờ (~20 ngày làm)" — ~6 giờ ghi nhận mỗi ngày làm
function hoursLeftText(hoursLeft) {
  const h = Math.ceil(hoursLeft), d = Math.ceil(hoursLeft / 6);
  return d > 44 ? `${h} giờ (~${Math.round(d / 22)} tháng)` : `${h} giờ (~${d} ngày làm)`;
}
// HIỂN THỊ TIỀN (12/11/2026): dữ liệu vẫn tính bằng XU (key storage giữ nguyên), giao diện hiện ĐỒNG — 1 xu =
// XU_VND đồng → 1 giờ làm ≈ 100.000đ (lương công sở ~20 triệu/tháng). Chỉ ghi "đ", không ghi "VNĐ" (tiền trong game).
const XU_VND = 10000;
// fmtMoney(125) → "1.250.000đ" · fmtMoney(125, true) → "1,25tr" (chỗ chật: thẻ nhân viên, băng rôn)
function fmtMoney(xu, short) {
  const d = Math.round(xu) * XU_VND, sign = d < 0 ? "−" : "", a = Math.abs(d);
  const dec = (v, n) => String(+v.toFixed(n)).replace(".", ",");
  if (!short || a < 1000) return sign + String(a).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "đ";
  if (a >= 1e9) return sign + dec(a / 1e9, 2) + " tỷ";
  if (a >= 1e6) return sign + dec(a / 1e6, a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2) + "tr";
  return sign + Math.round(a / 1e3) + "k";
}

function coinBalance(cfg) {
  return Math.floor((cfg.coinPoints || 0) / POINTS_PER_COIN) + (cfg.coinsBonus || 0) + (cfg.yepCoins || 0) - (cfg.coinsSpent || 0);
}
function ownedDecorOf(cfg) {
  const own = new Set(cfg.ownedDecor || []);
  DECOR_ITEMS.forEach((it) => { if (!it.price) own.add(it.id); });   // đồ 0 xu = có sẵn
  return own;
}
function deskDecorOf(cfg) {
  return { ...DEFAULT_DECOR, ...(cfg.deskDecor || {}) };
}
// gói gọn cho scenes: globalThis.CAREER = careerForScene(cfg)
function careerForScene(cfg) {
  return { level: rankIndex(cfg.careerMinutes), decor: deskDecorOf(cfg), name: cfg.name || "" };
}
