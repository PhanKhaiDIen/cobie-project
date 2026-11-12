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
//   careerLevelSeen cấp đã ăn mừng                              — bar.js (shop đặt về 0 lúc nhảy việc)
//   careerOffset / jobHops / company  NHẢY VIỆC: phút đã làm ở các công ty cũ, số lần nhảy, công ty hiện tại — shop.js
// Số dư = floor(coinPoints / POINTS_PER_COIN) + coinsBonus - coinsSpent  (không trang nào ghi đè trang khác).

const POINTS_PER_COIN = 6;      // 1 giờ làm ≈ 10 xu, tăng ca ≈ 20 xu
const PAYDAY_BONUS = 150;

// h = số GIỜ làm + họp tích luỹ để lên cấp. NHỊP 2 THÁNG (người dùng 12/11/2026: người chơi thường chỉ gắn bó ~2 tháng)
// → Chủ tịch sau ~45 ngày làm. Extension ghi nhận ~6 giờ / ngày làm.
// t = thời gian ước tính hiện trong cửa hàng. chair = màu ghế [tối, sáng], plate = màu bảng tên ("" = chưa có)
// card = màu dải bên trái THẺ NHÂN VIÊN trên thanh (lên cấp = "cấp thẻ mới")
// pay = LƯƠNG theo cấp, xu / giờ làm-họp (×XU_VND: 10 xu = 1 triệu). Lên cấp là tăng lương (người dùng 12/11/2026):
// background.js nhân phút làm với pay/10 của cấp ĐANG GIỮ lúc làm (không truy thu) — bảng RANK_PAY bên đó phải khớp.
const RANKS = [
  { name: "Thực tập sinh", h: 0,   pay: 10, t: "",            card: "#B5BAC8", chair: ["#22262F", "#3A3E50"], plate: "" },
  { name: "Nhân viên",     h: 18,  pay: 12, t: "≈ 3 ngày",    card: "#9ED4E8", chair: ["#22262F", "#3A3E50"], plate: "#B5BAC8" },
  { name: "Chuyên viên",   h: 42,  pay: 15, t: "≈ 1,5 tuần",  card: "#6FA8DC", chair: ["#2E5E8C", "#4F86B8"], plate: "#B5BAC8" },
  { name: "Trưởng nhóm",   h: 72,  pay: 20, t: "≈ 2,5 tuần",  card: "#8FD16A", chair: ["#2C6A5E", "#4EC9A8"], plate: "#C98B52" },
  { name: "Trưởng phòng",  h: 120, pay: 28, t: "≈ 1 tháng",   card: "#D9A06A", chair: ["#6B3E26", "#9C6440"], plate: "#C98B52" },
  { name: "Giám đốc",      h: 180, pay: 40, t: "≈ 6 tuần",    card: "#E0606A", chair: ["#7A1F2B", "#B5382F"], plate: "#F2C14E", rug: true },
  { name: "Chủ tịch",      h: 270, pay: 60, t: "≈ 2 tháng",   card: "#E8B04A", chair: ["#9A6E08", "#F2C14E"], plate: "#F2C14E", rug: true },
];
// NHẢY VIỆC (12/11/2026, lộ trình nhịp 2 tháng bước 3): lên Chủ tịch xong được nghỉ sang công ty khác — về lại thực
// tập (cấp tính từ careerMin = careerMinutes − careerOffset) nhưng lương ×HOP_PAY mỗi lần nhảy; GIỮ tiền, nhà, xe, sổ.
// Mỗi công ty một văn phòng riêng (scenes-strip.js COMPANY_THEME). background.js đọc careerOffset + jobHops để tính lương.
const HOP_PAY = 1.5;
const COMPANIES = [
  { id: "office",  name: "Công ty Văn Phòng Xanh", desc: "Văn phòng kính lầu cao — nơi mọi chuyện bắt đầu" },
  { id: "startup", name: "Startup Tên Lửa",        desc: "Ghế lười, bàn bóng bàn, máy arcade, logo neon hồng" },
  { id: "bank",    name: "Ngân hàng Kim Long",     desc: "Sàn đá, két sắt, cây ATM, cả phòng vest chỉnh tề" },
];
const careerMin = (cfg) => Math.max(0, (cfg.careerMinutes || 0) - (cfg.careerOffset || 0));
const hopFactor = (cfg) => Math.pow(HOP_PAY, cfg.jobHops || 0);
const companyOf = (cfg) => COMPANIES.find((c) => c.id === cfg.company) || COMPANIES[0];
// lương theo cấp để hiện: "1.500.000đ/giờ" · thưởng ngày lương cũng nhân theo cấp (và số lần nhảy việc)
const payText = (lvl, hops = 0) => fmtMoney(RANKS[lvl].pay * Math.pow(HOP_PAY, hops)) + "/giờ";
const paydayBonusOf = (lvl, hops = 0) => Math.round(PAYDAY_BONUS * RANKS[lvl].pay / 10 * Math.pow(HOP_PAY, hops));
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

// TÀI SẢN (12/11/2026): nhà + xe + nội thất, giá theo NHỊP 2 THÁNG (thu nhập 2 tháng ≈ 7000 xu ≈ 700 triệu).
// Storage (chỉ shop.js ghi): ownedAssets [id…] · house id đang ở · vehicle id đang đi. Món giá 0 = có sẵn.
// Cảnh (scenes-home.js) đọc qua globalThis.CAREER.home = homeForScene(cfg). room = số món nội thất bày được.
const HOUSES = [
  { id: "tro",     name: "Phòng trọ 15m²",         price: 0,    room: 2 },
  { id: "trogac",  name: "Phòng trọ có gác",       price: 200,  room: 3 },
  { id: "ccmini",  name: "Chung cư mini",          price: 800,  room: 4 },
  { id: "canho",   name: "Căn hộ 2 phòng ngủ",     price: 2500, room: 6 },
  { id: "nhapho",  name: "Nhà phố 3 tầng",         price: 4000, room: 8 },
  { id: "bietthu", name: "Biệt thự sân vườn",      price: 7000, room: 10 },
];
const VEHICLES = [
  { id: "bus",     name: "Xe buýt (đi bộ ra trạm)", price: 0 },
  { id: "bike",    name: "Xe đạp",                  price: 30 },
  { id: "wave",    name: "Xe số",                   price: 150 },
  { id: "scooter", name: "Xe tay ga",               price: 400 },
  { id: "sh",      name: "Tay ga cao cấp",          price: 1000 },
  { id: "ev",      name: "Ô tô điện mini",          price: 2000 },
  { id: "sedan",   name: "Sedan",                   price: 3500 },
  { id: "suv",     name: "SUV 7 chỗ",               price: 5000 },
  { id: "super",   name: "Siêu xe mui trần",        price: 9000 },
];
// nội thất: bày theo thứ tự mua, tối đa HOUSES[].room món (nhà to bày được nhiều hơn)
const FURNITURE = [
  { id: "poster",  name: "Tranh treo tường",  price: 5 },
  { id: "plant",   name: "Chậu cây lá",       price: 8 },
  { id: "nlamp",   name: "Đèn ngủ",           price: 10 },
  { id: "rug",     name: "Thảm lông",         price: 15 },
  { id: "shelf",   name: "Kệ sách",           price: 25 },
  { id: "tv",      name: "TV màn phẳng",      price: 40 },
  { id: "sofa",    name: "Sofa",              price: 60 },
  { id: "fishtank", name: "Bể cá",            price: 80 },
  { id: "pet",     name: "Mèo cưng",          price: 120 },
  { id: "gaming",  name: "Góc PC gaming",     price: 200 },
  { id: "piano",   name: "Đàn piano",         price: 350 },
  { id: "massage", name: "Ghế massage",       price: 500 },
];
// ĐỒ THEO MÙA (lộ trình bước 4): chỉ BÁN khi đang treo trang trí dịp đó (holidayDecor() trong scenes-fest.js), mua rồi
// giữ mãi và bày trong phòng như nội thất (tính vào số chỗ bày). Người đã "đi hết" vẫn có lý do mở cửa hàng mỗi dịp lễ.
// Hình dùng lại món dưới sàn của trang trí lễ (scenes-home.js FURN_DRAW → scenes-fest.js).
const SEASONAL = [
  { id: "s_quat",    name: "Cây quất Tết",         price: 30, season: ["tet"] },
  { id: "s_teddy",   name: "Gấu bông ôm tim",      price: 25, season: ["valentine"] },
  { id: "s_flowers", name: "Kệ hoa chúc mừng",     price: 25, season: ["women83", "women2010", "teacher"] },
  { id: "s_flag",    name: "Cột cờ đỏ sao vàng",   price: 20, season: ["reunif", "national"] },
  { id: "s_lantern", name: "Giá đèn Trung thu",    price: 20, season: ["midautumn"] },
  { id: "s_cauldron", name: "Vạc phù thuỷ",        price: 25, season: ["halloween"] },
  { id: "s_xmas",    name: "Cây thông Noel",       price: 40, season: ["xmas"] },
];
const SEASON_NAME = { tet: "Tết", valentine: "Valentine", women83: "8/3", women2010: "20/10", teacher: "20/11",
  reunif: "30/4", national: "2/9", midautumn: "Trung thu", halloween: "Halloween", xmas: "Noel" };
const ASSET_GROUPS = { house: ["Nhà ở", HOUSES], vehicle: ["Xe", VEHICLES], furniture: ["Nội thất", FURNITURE],
                       seasonal: ["Đồ theo mùa — chỉ bán trong dịp lễ", SEASONAL] };
const ROOM_ITEMS = [...FURNITURE, ...SEASONAL];                     // mọi món bày trong phòng ngủ
function ownedAssetsOf(cfg) {
  const own = new Set(cfg.ownedAssets || []);
  [...HOUSES, ...VEHICLES].forEach((it) => { if (!it.price) own.add(it.id); });
  return own;
}
// { house, vehicle, furniture: [id…] đang bày, houseLv 0-5 } — id lạ / chưa mua → mặc định
function homeForScene(cfg) {
  const own = ownedAssetsOf(cfg);
  const house = HOUSES.find((h) => h.id === cfg.house && own.has(h.id)) || HOUSES[0];
  const vehicle = VEHICLES.find((v) => v.id === cfg.vehicle && own.has(v.id)) || VEHICLES[0];
  const furniture = (cfg.ownedAssets || []).filter((id) => ROOM_ITEMS.some((it) => it.id === id)).slice(0, house.room);
  // TÂN GIA: 24 giờ sau khi dọn về nhà mới (shop ghi houseMovedAt) — cảnh về nhà có tiệc
  const housewarm = house.id !== "tro" && cfg.houseMovedAt && Date.now() - cfg.houseMovedAt < 86400000;
  return { house: house.id, houseLv: HOUSES.indexOf(house), vehicle: vehicle.id, furniture, housewarm: !!housewarm };
}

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
// XU_VND đồng. LƯƠNG GAME cho sướng mắt (nhịp 2 tháng): thực tập 1 triệu/giờ → 2 tháng ≈ 700 triệu, đủ chạm biệt thự /
// siêu xe. Chỉ ghi "đ", không ghi "VNĐ" (tiền trong game).
const XU_VND = 100000;
// fmtMoney(125) → "1.250.000đ" · fmtMoney(125, true) → "1,25tr" (chỗ chật: thẻ nhân viên, băng rôn)
function fmtMoney(xu, short) {
  const d = Math.round(xu) * XU_VND, sign = d < 0 ? "−" : "", a = Math.abs(d);
  const dec = (v, n) => String(+v.toFixed(n)).replace(".", ",");
  if (!short || a < 1000) return sign + String(a).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "đ";
  if (a >= 1e9) return sign + dec(a / 1e9, 2) + " tỷ";
  if (a >= 1e6) return sign + dec(a / 1e6, a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2) + "tr";
  return sign + Math.round(a / 1e3) + "k";
}

// TRẢ GÓP (lộ trình bước 5): nhà / xe ≥ LOAN_MIN xu mua được bằng cách trả trước LOAN_DOWN, phần còn lại + lãi LOAN_RATE
// chia LOAN_DAYS kỳ, TỰ TRỪ MỖI NGÀY kể từ hôm sau. Chỉ shop ghi `loans` [{id, start: ms đầu ngày mua, per, n}];
// số đã trừ TÍNH theo lịch (loanDue) → không trang nào phải ghi thêm. Số dư âm = trễ hạn → ngân hàng gọi (bar BANK_CALL).
const LOAN_MIN = 500, LOAN_DOWN = 0.3, LOAN_RATE = 0.1, LOAN_DAYS = 10;
const loanPlan = (price) => {
  const down = Math.ceil(price * LOAN_DOWN);
  return { down, per: Math.ceil((price - down) * (1 + LOAN_RATE) / LOAN_DAYS), n: LOAN_DAYS };
};
const dayStart = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const loanKy = (l, now = Date.now()) => Math.max(0, Math.min(l.n, Math.round((dayStart(now) - l.start) / 86400000)));
const loanDue = (cfg, now) => (cfg.loans || []).reduce((s, l) => s + l.per * loanKy(l, now), 0);       // đã trừ tới hôm nay
const loanLeft = (cfg, now) => (cfg.loans || []).reduce((s, l) => s + l.per * (l.n - loanKy(l, now)), 0);   // còn nợ
const loanToday = (cfg, now) => (cfg.loans || []).reduce((s, l) => s + (loanKy(l, now) < l.n ? l.per : 0), 0); // kỳ ngày mai

function coinBalance(cfg) {
  return Math.floor((cfg.coinPoints || 0) / POINTS_PER_COIN) + (cfg.coinsBonus || 0) + (cfg.yepCoins || 0) -
    (cfg.coinsSpent || 0) - loanDue(cfg);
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
  return { level: rankIndex(careerMin(cfg)), decor: deskDecorOf(cfg), name: cfg.name || "", home: homeForScene(cfg),
           company: companyOf(cfg).id };
}
