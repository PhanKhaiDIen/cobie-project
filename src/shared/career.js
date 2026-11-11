// THĂNG CHỨC + XU LƯƠNG + GÓC BÀN — dữ liệu dùng chung (bar, shop, scenes qua globalThis.CAREER).
// Nạp bằng <script> thường (không module). Mọi thứ tính từ storage, không gửi đi đâu.
//
// Storage (ai ghi):
//   careerMinutes  tổng phút làm + họp từ trước tới nay        — background.js
//   coinPoints     điểm xu: 1/phút làm, 2/phút tăng ca         — background.js
//   coinsBonus     xu thưởng (ngày lương +PAYDAY_BONUS)        — background.js
//   paydayBonusFor "YYYY-M" đã thưởng ngày lương               — background.js
//   coinsSpent     xu đã tiêu ở cửa hàng                        — shop.js
//   ownedDecor     ["lamp", …] đồ đã mua                        — shop.js
//   deskDecor      { left, right, floor } id đang bày ("" = trống) — shop.js
//   careerLevelSeen cấp đã ăn mừng                              — bar.js
// Số dư = floor(coinPoints / POINTS_PER_COIN) + coinsBonus - coinsSpent  (không trang nào ghi đè trang khác).

const POINTS_PER_COIN = 6;      // 1 giờ làm ≈ 10 xu, tăng ca ≈ 20 xu
const PAYDAY_BONUS = 150;

// h = số GIỜ làm tích luỹ để lên cấp. chair = màu ghế [tối, sáng], plate = màu bảng tên ("" = chưa có)
const RANKS = [
  { name: "Thực tập sinh", h: 0,    chair: ["#22262F", "#3A3E50"], plate: "" },
  { name: "Nhân viên",     h: 8,    chair: ["#22262F", "#3A3E50"], plate: "#B5BAC8" },
  { name: "Chuyên viên",   h: 40,   chair: ["#2E5E8C", "#4F86B8"], plate: "#B5BAC8" },
  { name: "Trưởng nhóm",   h: 160,  chair: ["#2C6A5E", "#4EC9A8"], plate: "#C98B52" },
  { name: "Trưởng phòng",  h: 480,  chair: ["#6B3E26", "#9C6440"], plate: "#C98B52" },
  { name: "Giám đốc",      h: 960,  chair: ["#7A1F2B", "#B5382F"], plate: "#F2C14E", rug: true },
  { name: "Chủ tịch",      h: 1920, chair: ["#9A6E08", "#F2C14E"], plate: "#F2C14E", rug: true },
];
// điều mở ra ở mỗi cấp (hiện trong cửa hàng)
const RANK_PERKS = [
  "Bàn + ghế cơ bản, đèn bàn",
  "Có bảng tên trên bàn",
  "Ghế lưng xanh dương, mở cúp + corgi",
  "Ghế xanh ngọc, bảng tên đồng, mở mèo béo",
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
  { id: "trophy",   slot: "right", name: "Cúp nhân viên của tháng",  price: 250, lv: 2 },
  { id: "tank",     slot: "right", name: "Bể cá mini",               price: 260 },
  { id: "cat",      slot: "right", name: "Mèo béo ngủ trên bàn",     price: 400, lv: 3 },
  { id: "pens",     slot: "left",  name: "Cốc bút",                  price: 30 },
  { id: "cactus",   slot: "left",  name: "Xương rồng mini",          price: 50 },
  { id: "duck",     slot: "left",  name: "Vịt cao su gỡ bug",        price: 80 },
  { id: "figure",   slot: "left",  name: "Mô hình robot",            price: 180 },
  { id: "slippers", slot: "floor", name: "Dép tổ ong",               price: 40 },
  { id: "noodles",  slot: "floor", name: "Thùng mì tôm dự trữ",      price: 70 },
  { id: "fan",      slot: "floor", name: "Quạt mini",                price: 90 },
  { id: "pillow",   slot: "floor", name: "Gối ôm ngủ trưa",          price: 120 },
  { id: "corgi",    slot: "floor", name: "Corgi nằm ngủ",            price: 500, lv: 2 },
];
const DECOR_SLOTS = { left: "GÓC TRÁI BÀN", right: "GÓC PHẢI BÀN", floor: "DƯỚI GẦM BÀN" };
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
function coinBalance(cfg) {
  return Math.floor((cfg.coinPoints || 0) / POINTS_PER_COIN) + (cfg.coinsBonus || 0) - (cfg.coinsSpent || 0);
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
