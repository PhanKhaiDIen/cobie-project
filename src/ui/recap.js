// THẺ TỔNG KẾT (kiểu "Wrapped") + SỔ SƯU TẦM sự kiện — mở bằng nút 🏆 trên thanh.
// Thẻ vẽ trên canvas 1080×1920 (9:16) để lưu / sao chép đăng story. Mọi số liệu đọc từ
// chrome.storage.local (background.js + bar.js ghi) — KHÔNG gửi đi đâu.
const $ = (s) => document.querySelector(s);
const cv = $("#card"), g = cv.getContext("2d");
const U = 6;                       // 1 "pixel thẻ" = 6px thật → thẻ 180×320 pixel
let cfg = {}, mode = "day";

// Tên 31 mục trong sổ (index = type sự kiện trong scenes-strip.js; 21 = capybara, 22 = YEP, 23-27 = công sở VN, 28-30 tài sản)
const EVENT_NAMES = [
  "Người Nhện đu dây", "Máy bay bay ngang", "Người lau kính", "Sếp la ngủ gật", "Đồng nghiệp về sớm",
  "Giờ uống nước", "Đi WC", "Văn thư giao giấy", "Bồ câu đậu bệ kính", "Drone giao hàng",
  "Băng rôn tăng lương", "Mưa + cầu vồng", "Pháo hoa đêm", "UFO", "Sếp đi tuần",
  "Cô lao công lau nhà", "Mất điện", "Shipper trà sữa", "Sinh nhật", "IT sửa máy", "Mèo văn phòng", "Capybara thiền",
  "Tiệc tất niên",                                     // 22: bar.js ghi khi cảnh YEP công bố giải
  // 23-27: sự kiện công sở VN theo ngày giờ thật (scenes VN_EVENT_BOOK, bar.js trackVnEvent)
  "Cơm trưa chung", "Group chat 23h", "Cúng thần tài", "Team building", "Lương về trễ",
  // 28-30: tài sản (scenes-home.js / officeHigh) — tiệc tân gia, kẹt xe giờ tan, ngân hàng gọi khi trễ trả góp
  "Tiệc tân gia", "Kẹt xe giờ tan", "Ngân hàng gọi",
];
const RARE = new Set([13, 12, 21, 16, 22]);   // viền vàng

/* ---------- số liệu ---------- */
function statsOf(mode) {
  const today = { work: cfg.workMinutesToday || 0, meet: cfg.meetingMinutesToday || 0, slack: cfg.slackMinutesToday || 0,
                  ot: cfg.overtimeMinutesToday || 0, tabs: cfg.maxTabsToday || 0, streak: cfg.longestStreakToday || 0,
                  scold: cfg.bossScoldToday || 0, days: 1 };
  if (mode === "day") return today;
  const hist = Object.values(cfg.history || {}).slice(-6);
  const sum = { ...today };
  for (const h of hist) {
    for (const k of ["work", "meet", "slack", "ot", "scold"]) sum[k] += h[k] || 0;
    sum.tabs = Math.max(sum.tabs, h.tabs || 0); sum.streak = Math.max(sum.streak, h.streak || 0);
  }
  sum.days = hist.length + 1;
  return sum;
}
// Danh hiệu: mục đầu tiên khớp (ngưỡng nhân theo số ngày ở bảng tuần)
function titleOf(s) {
  const d = s.days, hr = new Date().getHours();
  if (s.ot >= 120 * d) return ["VUA TĂNG CA", "Công ty là nhà, sếp là… thôi"];
  if (s.slack >= 60 * d && s.slack > s.work * 0.3) return ["THÁNH LƯỚT GIỜ HÀNH CHÍNH", "Research thị trường rất có tâm"];
  if (s.meet >= 180 * d) return ["NGƯỜI SỐNG TRONG PHÒNG HỌP", "\"Cái này gửi mail được mà…\""];
  if (s.scold >= 3 * d) return ["BAO CÁT CỦA SẾP", "Bị la nhiều nhưng vẫn chưa nghỉ"];
  if (s.tabs >= 40) return ["NHÀ SƯU TẦM TAB", "RAM khóc nhưng mình không tắt"];
  if (s.streak >= 120) return ["CHIẾN THẦN DEADLINE", "Ngồi lì không rời ghế"];
  if (s.work >= 420 * d) return ["CON ONG CHĂM CHỈ", "KPI nhìn là thấy thương"];
  if (s.work < 60 * d && hr >= 15) return ["NGHỆ SĨ GIẢ VỜ BẬN", "Mở Excel cho có không khí"];
  return ["NHÂN VIÊN GƯƠNG MẪU", "Đi làm đúng giờ, về đúng giờ"];
}
const hm = (m) => (m >= 60 ? Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0") : m + "'");

/* ---------- vẽ thẻ: THẺ NHÂN VIÊN đeo dây (cùng ngôn ngữ với thanh dưới) ---------- */
// toạ độ theo "pixel thẻ" (×U = 6px thật); cỡ chữ tính bằng px THẬT, luôn bội số của 8 để Tiny5 sắc nét
const C = { wood: "#4A3826", plank: "#3E2E1F", line: "#120C07", paper: "#F6E7C8", paperLt: "#FFF6DE", paperDk: "#C9B48A",
            ink: "#2B2118", mid: "#7A6448", gold: "#B27E22", stamp: "#C8322B", sky: "#9ED4E8", skyLo: "#B9DCEA" };
function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x * U), Math.round(y * U), Math.round(w * U), Math.round(h * U)); }
function T(s, x, y, px, c, align = "left") {
  g.fillStyle = c; g.font = `${px}px "Tiny5", monospace`; g.textAlign = align;
  g.fillText(s, Math.round(x * U), Math.round(y * U));
}
function box(x, y, w, h, fill, lt, dk) {                 // khối nổi: viền đen 1 + sáng trên-trái + tối dưới-phải
  R(x - 1, y - 1, w + 2, h + 2, C.line); R(x, y, w, h, fill);
  if (lt) { R(x, y, w, 1, lt); R(x, y, 1, h, lt); }
  if (dk) { R(x, y + h - 1, w, 1, dk); R(x + w - 1, y, 1, h, dk); }
}
function drawCard() {
  const s = statsOf(mode), [title, sub] = titleOf(s);
  const rk = RANKS[rankIndex(careerMin(cfg))];
  g.imageSmoothingEnabled = false;
  // nền gỗ + vân ván
  R(0, 0, 180, 320, C.wood);
  for (let y = 18; y < 320; y += 22) R(0, y, 180, 1, C.plank);
  // dây đeo + kẹp
  R(84, 0, 12, 17, rk.card); R(84, 0, 2, 17, "rgba(255,255,255,.35)");
  box(79, 15, 22, 6, "#8A8FA0", "#B5BAC8", "#565C6B");
  // thân thẻ
  box(10, 22, 160, 290, C.paper, C.paperLt, C.paperDk);
  R(10, 22, 160, 24, rk.card); R(10, 45, 160, 1, C.line);
  R(80, 25, 20, 3, C.wood);                                   // lỗ xỏ dây
  T("ĐỒNG NGHIỆP ẢO", 90, 41, 48, C.ink, "center");
  const now = new Date();
  T(mode === "day" ? `Tổng kết ngày ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}` : `Tổng kết ${s.days} ngày qua`,
    90, 57, 32, C.mid, "center");

  // cảnh văn phòng thật (đúng nhân vật, góc bàn, cấp bậc)
  box(18, 63, 144, 56, "#14121F");
  try {                                                        // cảnh lỗi cũng không được làm hỏng cả thẻ
    globalThis.CAREER = careerForScene(cfg);
    const strip = document.createElement("canvas");
    strip.width = 384; strip.height = 150;
    renderStrip(strip.getContext("2d"), cfg.avatar || {}, "working", 4000, 384, 150);
    g.drawImage(strip, 18 * U, 63 * U, 144 * U, 56 * U);
  } catch (e) { fail(e); }

  // ảnh thẻ + danh tính
  box(18, 126, 50, 60, C.sky);
  R(18, 172, 50, 14, C.skyLo);
  if (Sheets.ready) drawCharSprite(g, 7, 0, cfg.avatar || {}, 18 * U + 44, 128 * U, 4);
  const name = cfg.name || "Bé Na";
  T(name, 76, 140, name.length > 9 ? 48 : 64, C.ink);
  T(rk.name, 76, 153, 40, C.gold);
  T(empCodeOf(name), 76, 165, 32, C.mid);
  for (let i = 0, x = 76; x < 160; i++) {                     // mã vạch
    const w = [1, 2, 1, 3, 1, 1, 2][(i * 5 + name.length) % 7] * 0.6;
    R(x, 171, w, 14, C.ink); x += w + 0.9;
  }

  // danh hiệu = con dấu đỏ
  box(18, 194, 144, 40, C.paperLt);
  R(21, 197, 138, 34, C.stamp); R(22.5, 198.5, 135, 31, C.paperLt);
  T("DANH HIỆU", 90, 207, 32, C.stamp, "center");
  T(title, 90, 223, title.length > 20 ? 40 : 48, C.stamp, "center");
  T(sub, 90, 245, 32, C.mid, "center");

  // 6 ô số liệu
  const cells = [
    [hm(s.work), "làm việc", "#3E7A2E"], [hm(s.meet), "họp", "#2F6A9C"], [hm(s.slack), "lướt mạng", "#B0476A"],
    [hm(s.ot), "tăng ca", "#6B4FB0"], [s.tabs + " tab", "nhiều nhất", "#9A6E08"], [s.scold + " lần", "bị sếp la", "#B5382F"],
  ];
  cells.forEach(([v, lb, c], i) => {
    const x = 18 + (i % 3) * 49, y = 252 + ((i / 3) | 0) * 26;
    box(x, y, 46, 22, C.paperLt, null, C.paperDk); R(x, y, 46, 2, c);
    T(v, x + 23, y + 13, 48, c, "center");
    T(lb, x + 23, y + 20, 32, C.mid, "center");
  });
  T(`chuỗi tập trung dài nhất: ${hm(s.streak)}`, 90, 307, 32, C.mid, "center");
  g.textAlign = "left";
}

/* ---------- TRUYỆN 4 KHUNG: một ngày của mình kể bằng 4 cảnh thật ---------- */
// Mỗi khung = renderStrip với giờ / sự kiện / cờ ép (FORCE_HOUR, FORCE_EVENT, BOSS_CALL, PROMO…) chọn theo
// số liệu hôm nay. Cảnh vẽ vào canvas 480×192 rồi phóng đúng ×2 (= 160×64 pixel thẻ) để giữ pixel sắc.
const PANEL_FLAGS = ["FORCE_HOUR", "FORCE_EVENT", "BOSS_CALL", "PROMO", "SLACK_SITE", "SLACK_DEMO", "SUSPICION", "WORK_STATS", "COMMUTE"];
function comicPanels() {
  const work = cfg.workMinutesToday || 0, meet = cfg.meetingMinutesToday || 0, slack = cfg.slackMinutesToday || 0;
  const ot = cfg.overtimeMinutesToday || 0, calls = cfg.bossCallsToday || 0, scold = cfg.bossScoldToday || 0;
  const qs = cfg.quests || [], kpiAll = qs.length && qs.every((q) => q.done);
  const ws = Number(cfg.workStart ?? 9), we = Number(cfg.workEnd ?? 18);
  const monday = new Date().getDay() === 1;
  const p = [];
  // 1. buổi sáng: chạy xe của mình đi làm (cảnh đi làm — nhà / xe mua được có mặt trong truyện); thứ Hai vẫn ly cà phê
  const veh = VEHICLES.find((v) => v.id === homeForScene(cfg).vehicle) || VEHICLES[0];
  if (monday) p.push({ state: "working", hour: ws - 0.3, t: 4000, cap: "Sáng thứ Hai. Cà phê là chân ái." });
  else p.push({ state: "working", hour: ws - 0.5, t: 4000, commute: { dir: "in", k: 0.5 },
    cap: veh.id === "bus" ? `${ws}h kém — bắt xe buýt đi làm.` : `${ws}h kém — ${veh.name.toLowerCase()} lăn bánh đi làm.` });
  // 2. giữa buổi
  if (meet >= 30) p.push({ state: "meeting", hour: ws + 1.5, t: 4000, cap: `Họp ${hm(meet)}. "5 phút thôi mà…"` });
  else if ((cfg.breaksToday || 0) > 0) p.push({ state: "break", hour: 10.5, t: 4000, cap: "Đứng dậy pha ly cà phê." });
  else p.push({ state: "working", hour: 11, t: 4000, ev: { type: 17, k: 0.55 }, cap: "Trà sữa tới! Cả phòng sống lại." });
  // 3. cao trào
  if (calls > 0) p.push({ state: "working", hour: 14.5, t: 4000, call: true, cap: `Bị sếp gọi lên phòng${calls > 1 ? " " + calls + " lần" : ""}…` });
  else if (slack >= 10) p.push({ state: "slacking", hour: 14.5, t: 5600, site: cfg.slackHost || "youtube.com", cap: `Lướt mạng ${hm(slack)}… sếp đi ngang.` });
  else if (scold > 0) p.push({ state: "working", hour: 14.5, t: 4000, ev: { type: 3, k: 0.5 }, cap: "Có người ngủ gật. Sếp nổi giận." });
  else p.push({ state: "working", hour: 15, t: 4000, deadline: true, cap: `Cày ${hm(cfg.longestStreakToday || work)} không rời ghế.` });
  // 4. kết
  if (ot >= 30) p.push({ state: "overtime", hour: 21.5, t: 4000, cap: `Tăng ca ${hm(ot)}. Văn phòng chỉ còn mình.` });
  else if (kpiAll) p.push({ state: "working", hour: we - 0.5, t: 3000, gift: true, cap: "Đủ KPI — mở hộp quà!" });
  else p.push({ state: "home", hour: we + 1, t: 4000, commute: { dir: "out", k: 0.92 }, cap: "Tan làm. Về tới nhà mình rồi!" });
  return p;
}
function drawComic() {
  g.imageSmoothingEnabled = false;
  R(0, 0, 180, 320, C.wood);
  for (let y = 18; y < 320; y += 22) R(0, y, 180, 1, C.plank);
  const name = cfg.name || "Bé Na", now = new Date();
  box(10, 5, 160, 27, C.paper, C.paperLt, C.paperDk);
  T("MỘT NGÀY CỦA " + name.toUpperCase(), 90, 18, name.length > 10 ? 40 : 48, C.ink, "center");
  T(`${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()} · ${RANKS[rankIndex(careerMin(cfg))].name}`, 90, 28, 32, C.mid, "center");
  const saved = {};
  PANEL_FLAGS.forEach((k) => (saved[k] = globalThis[k]));
  globalThis.CAREER = careerForScene(cfg);
  comicPanels().forEach((pn, i) => {
    const y = 38 + i * 68;
    box(10, y, 160, 64, "#14121F");
    try {
      globalThis.FORCE_HOUR = pn.hour; globalThis.FORCE_EVENT = pn.ev || null;
      globalThis.BOSS_CALL = !!pn.call; globalThis.PROMO = pn.gift ? { msg: "ĐỦ KPI! +" + fmtMoney(30, true).toUpperCase(), gift: true } : null;
      globalThis.SLACK_SITE = pn.site || ""; globalThis.SLACK_DEMO = false; globalThis.SUSPICION = 0; globalThis.COMMUTE = pn.commute || null;
      globalThis.WORK_STATS = { workMin: pn.deadline ? 400 : 120, continuous: 10, tabs: cfg.maxTabsToday || 8,
                                meetMin: cfg.meetingMinutesToday || 0, workEnd: Number(cfg.workEnd ?? 18),
                                workStart: Number(cfg.workStart ?? 9) };
      const strip = document.createElement("canvas");
      strip.width = 480; strip.height = 192;
      renderStrip(strip.getContext("2d"), cfg.avatar || {}, pn.state, pn.t, 480, 192);
      g.drawImage(strip, 10 * U, y * U, 160 * U, 64 * U);
    } catch (e) { fail(e); }
    // ô lời dẫn kiểu truyện tranh: giấy kem góc dưới-trái + số khung
    const cw = Math.min(150, pn.cap.length * 3.3 + 8);
    box(12, y + 53, cw, 9, C.paperLt, null, C.paperDk);
    T(pn.cap, 15, y + 60, 32, C.ink);
    box(160, y + 2, 8, 8, C.stamp);
    T(String(i + 1), 164, y + 8.5, 32, C.paperLt, "center");
  });
  PANEL_FLAGS.forEach((k) => (globalThis[k] = saved[k]));
  T("đồng nghiệp ảo — một ngày công sở pixel", 90, 316, 32, C.paperDk, "center");
  g.textAlign = "left";
}

/* ---------- sổ sưu tầm + RẠP CHIẾU (lộ trình nhịp 2 tháng bước 4) ----------
   Mục đã gặp (DẤU VÀNG) bấm để chiếu lại. Mục chưa gặp mua VÉ XEM TRƯỚC (TICKET xu, hiếm ×3) → DẤU BẠC (previewEvents —
   key của trang này, cùng coinsSpent với shop: đọc lại storage mới nhất trước khi trừ). Gặp thật mới thành dấu vàng.
   Chiếu = renderStrip lên #stage với cờ ép như dashboard (FORCE_EVENT / FORCE_YEP / FORCE_VN), trả cờ lại sau mỗi khung. */
const TICKET = 20;
const VN_OF = { 23: "lunch", 24: "groupchat", 25: "altar", 26: "teambuild", 27: "latepay", 28: "housewarm", 29: "traffic", 30: "bankcall" };
const STAGE_FLAGS = [...PANEL_FLAGS, "FORCE_YEP", "FORCE_VN"];
let playing = null;                          // { i, t0 }
function stageSetup(i, el) {
  if (i <= 21) {                             // sự kiện văn phòng (21 = capybara = mèo chu kỳ lẻ)
    const type = i === 21 ? 20 : i, dur = EVT_DUR[type];
    globalThis.FORCE_EVENT = { type, k: Math.min(1, (el % (dur + 1500)) / dur), capy: i === 21 };
    globalThis.FORCE_HOUR = i === 12 ? 21 : 10;
    return [i === 12 ? "overtime" : "working", 4000 + el];
  }
  if (i === 22) { globalThis.FORCE_YEP = true; globalThis.FORCE_HOUR = 18; return ["working", el % 60000]; }
  const vn = VN_OF[i];
  globalThis.FORCE_VN = vn;
  globalThis.FORCE_HOUR = vn === "groupchat" ? 23.2 : vn === "latepay" ? null : 10;
  if (vn === "housewarm" || vn === "traffic") { globalThis.FORCE_HOUR = 19; return ["home", 4000 + el]; }
  return [vn === "groupchat" ? "off" : vn === "latepay" ? "salary" : "working", 4000 + el];
}
function stageLoop(now) {
  if (!playing) return;
  requestAnimationFrame(stageLoop);
  const sc = $("#stage"), saved = {};
  STAGE_FLAGS.forEach((k) => (saved[k] = globalThis[k]));
  try {
    STAGE_FLAGS.forEach((k) => (globalThis[k] = null));
    globalThis.CAREER = careerForScene(cfg);
    const [state, t] = stageSetup(playing.i, now - playing.t0);
    renderStrip(sc.getContext("2d"), cfg.avatar || {}, state, t, sc.width, sc.height);
  } catch (e) { fail(e); playing = null; }
  finally { STAGE_FLAGS.forEach((k) => (globalThis[k] = saved[k])); }
}
function play(i, silver) {
  playing = { i, t0: performance.now() };
  $("#theater").hidden = false;
  $("#stageTitle").textContent = (silver ? "Xem trước: " : "Chiếu lại: ") + EVENT_NAMES[i];
  $("#theater").scrollIntoView({ block: "nearest" });
  requestAnimationFrame(stageLoop);
}
$("#stageClose").onclick = () => { playing = null; $("#theater").hidden = true; };
async function buyTicket(i) {
  const cur = await chrome.storage.local.get(null);               // số dư MỚI NHẤT
  const price = TICKET * (RARE.has(i) ? 3 : 1);
  if (coinBalance(cur) < price) { $("#bookHead").textContent = `Chưa đủ tiền mua vé: cần ${fmtMoney(price)}.`; return; }
  const upd = { coinsSpent: (cur.coinsSpent || 0) + price, previewEvents: { ...(cur.previewEvents || {}), [i]: true } };
  await chrome.storage.local.set(upd);
  Object.assign(cfg, upd);
  drawBook();
  play(i, true);
}
function drawBook() {
  const seen = cfg.seenEvents || {}, pre = cfg.previewEvents || {};
  const got = EVENT_NAMES.filter((_, i) => seen[i]).length, silver = EVENT_NAMES.filter((_, i) => !seen[i] && pre[i]).length;
  $("#bookHead").textContent = `Đã gặp ${got}/${EVENT_NAMES.length} sự kiện` + (silver ? ` · ${silver} dấu bạc` : "") +
    " — bấm mục để chiếu lại";
  $("#book").innerHTML = "";
  EVENT_NAMES.forEach((nm, i) => {
    const d = document.createElement("div");
    const n = seen[i] || 0, sv = !n && pre[i];
    d.className = "px-paper " + (n ? "got " : sv ? "silver " : "") + (RARE.has(i) ? "rare" : "");
    d.innerHTML = `<b></b><span></span>`;
    d.querySelector("b").textContent = n || sv ? nm : "???";
    d.querySelector("span").textContent = n ? "gặp " + n + " lần" : sv ? "dấu bạc — gặp thật để lấy dấu vàng"
      : RARE.has(i) ? "hiếm — chưa gặp" : "chưa gặp";
    if (n || sv) d.onclick = () => play(i, sv);
    else {
      const b = document.createElement("button");
      b.className = "key plain";
      b.innerHTML = pxIcon("coin") + "Vé xem trước " + fmtMoney(TICKET * (RARE.has(i) ? 3 : 1));
      b.onclick = () => buyTicket(i);
      d.appendChild(b);
    }
    $("#book").appendChild(d);
  });
}

// lỗi hiện NGAY TRÊN TRANG (trang trắng trơn thì không biết đường nào sửa)
function fail(e) { $("#err").textContent = "Lỗi: " + (e && (e.stack || e.message) || e); console.error(e); }
window.addEventListener("error", (ev) => fail(ev.error || ev.message));
window.addEventListener("unhandledrejection", (ev) => fail(ev.reason));

function show(tab) {
  if (tab !== "book") { playing = null; $("#theater").hidden = true; }   // rời sổ → tắt rạp chiếu
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  $("#cardPane").hidden = tab === "book";
  $("#bookPane").hidden = tab !== "book";
  try {
    if (tab === "book") drawBook();
    else { mode = tab; if (tab === "comic") drawComic(); else drawCard(); }
  } catch (e) { fail(e); }
}
document.querySelectorAll("#tabs button").forEach((b) => (b.onclick = () => show(b.dataset.tab)));

$("#saveBtn").onclick = () => cv.toBlob((blob) => {
  const a = document.createElement("a");
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `dong-nghiep-ao-${mode === "day" ? "hom-nay" : mode === "comic" ? "truyen" : "7-ngay"}-${d.getFullYear()}${d.getMonth() + 1}${d.getDate()}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  $("#hint").textContent = "Đã lưu ảnh vào thư mục Tải xuống.";
}, "image/png");
$("#copyBtn").onclick = () => cv.toBlob(async (blob) => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    $("#hint").textContent = "Đã sao chép — dán thẳng vào bài đăng.";
  } catch { $("#hint").textContent = "Không sao chép được, hãy dùng Lưu ảnh."; }
}, "image/png");

(async () => {
  try { cfg = (await chrome.storage.local.get(null)) || {}; } catch (e) { fail(e); }
  try { await document.fonts.load("32px Tiny5"); } catch { /* thiếu phông vẫn vẽ */ }
  show("day");                                  // vẽ ngay phần chữ + số liệu
  // sprite sheet nạp xong (tối đa ~3 giây) thì vẽ lại để có nhân vật + cảnh
  for (let i = 0; i < 60 && !Sheets.ready; i++) await new Promise((r) => setTimeout(r, 50));
  globalThis.FRIENDS = cfg.friends || [];
  show(mode);
  chrome.storage.onChanged.addListener((ch) => { for (const k in ch) cfg[k] = ch[k].newValue; });
})();
