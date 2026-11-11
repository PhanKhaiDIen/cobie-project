// THẺ TỔNG KẾT (kiểu "Wrapped") + SỔ SƯU TẦM sự kiện — mở bằng nút 🏆 trên thanh.
// Thẻ vẽ trên canvas 1080×1920 (9:16) để lưu / sao chép đăng story. Mọi số liệu đọc từ
// chrome.storage.local (background.js + bar.js ghi) — KHÔNG gửi đi đâu.
const $ = (s) => document.querySelector(s);
const cv = $("#card"), g = cv.getContext("2d");
const U = 6;                       // 1 "pixel thẻ" = 6px thật → thẻ 180×320 pixel
let cfg = {}, mode = "day";

// Tên 22 mục trong sổ (index = type sự kiện trong scenes-strip.js; 21 = capybara)
const EVENT_NAMES = [
  "Người Nhện đu dây", "Máy bay bay ngang", "Người lau kính", "Sếp la ngủ gật", "Đồng nghiệp về sớm",
  "Giờ uống nước", "Đi WC", "Văn thư giao giấy", "Bồ câu đậu bệ kính", "Drone giao hàng",
  "Băng rôn tăng lương", "Mưa + cầu vồng", "Pháo hoa đêm", "UFO", "Sếp đi tuần",
  "Cô lao công lau nhà", "Mất điện", "Shipper trà sữa", "Sinh nhật", "IT sửa máy", "Mèo văn phòng", "Capybara thiền",
];
const RARE = new Set([13, 12, 21, 16]);   // viền vàng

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
  if (s.ot >= 120 * d) return ["VUA TĂNG CA", "🌙", "Công ty là nhà, sếp là… thôi"];
  if (s.slack >= 60 * d && s.slack > s.work * 0.3) return ["THÁNH LƯỚT GIỜ HÀNH CHÍNH", "👀", "Research thị trường rất có tâm"];
  if (s.meet >= 180 * d) return ["NGƯỜI SỐNG TRONG PHÒNG HỌP", "🎧", "\"Cái này gửi mail được mà…\""];
  if (s.scold >= 3 * d) return ["BAO CÁT CỦA SẾP", "🥊", "Bị la nhiều nhưng vẫn chưa nghỉ"];
  if (s.tabs >= 40) return ["NHÀ SƯU TẦM TAB", "🗂️", "RAM khóc nhưng mình không tắt"];
  if (s.streak >= 120) return ["CHIẾN THẦN DEADLINE", "⚔️", "Ngồi lì không rời ghế"];
  if (s.work >= 420 * d) return ["CON ONG CHĂM CHỈ", "🐝", "KPI nhìn là thấy thương"];
  if (s.work < 60 * d && hr >= 15) return ["NGHỆ SĨ GIẢ VỜ BẬN", "🎭", "Mở Excel cho có không khí"];
  return ["NHÂN VIÊN GƯƠNG MẪU", "✨", "Đi làm đúng giờ, về đúng giờ"];
}
const hm = (m) => (m >= 60 ? Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0") : m + "'");

/* ---------- vẽ thẻ ---------- */
function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x * U, y * U, w * U, h * U); }
function T(s, x, y, size, c, align = "left", weight = "bold") {
  g.fillStyle = c; g.font = `${weight} ${size * U}px "Courier New", monospace`; g.textAlign = align;
  g.fillText(s, x * U, y * U);
}
function drawCard() {
  const s = statsOf(mode), [title, emoji, sub] = titleOf(s);
  g.imageSmoothingEnabled = false;
  R(0, 0, 180, 320, "#191528");
  for (let y = 0; y < 320; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < 180; x += 16) R(x, y, 8, 8, "#1D1930");   // nền caro mờ
  R(6, 6, 168, 308, "#232035"); R(6, 6, 168, 2, "#F2C14E"); R(6, 312, 168, 2, "#F2C14E");
  R(6, 6, 2, 308, "#3E3A58"); R(172, 6, 2, 308, "#3E3A58");

  T("ĐỒNG NGHIỆP ẢO", 90, 24, 9, "#F2C14E", "center");
  const now = new Date();
  T(mode === "day" ? `TỔNG KẾT ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}` : `TỔNG KẾT ${s.days} NGÀY QUA`,
    90, 35, 5.2, "#8B86A8", "center");

  // khung cảnh văn phòng thật (đúng nhân vật + trạng thái hiện tại)
  R(13, 43, 154, 61, "#3E3A58");
  try {                                        // cảnh lỗi cũng không được làm hỏng cả thẻ
    const strip = document.createElement("canvas");
    strip.width = 336; strip.height = 128;
    renderStrip(strip.getContext("2d"), cfg.avatar || {}, "working", 4000, 336, 128);
    g.drawImage(strip, 15 * U, 45 * U, 150 * U, 57 * U);
  } catch (e) { fail(e); }

  // nhân vật to + tên
  R(60, 110, 60, 78, "#2E2A45"); R(60, 186, 60, 2, "#F2C14E");
  if (Sheets.ready) drawCharSprite(g, 7, 0, cfg.avatar || {}, 66 * U, 114 * U, U);
  T((cfg.name || "Bé Na").toUpperCase(), 90, 200, 7, "#EDEAF7", "center");

  // danh hiệu
  R(14, 206, 152, 30, "#F2C14E"); R(16, 208, 148, 26, "#3A2B00");
  T("DANH HIỆU", 90, 215, 3.6, "#F2C14E", "center");
  const tsz = title.length > 22 ? 5.4 : title.length > 16 ? 6.4 : 7.6;
  T(title + " " + emoji, 90, 227, tsz, "#FBE79B", "center");
  T(sub, 90, 244, 4.4, "#8B86A8", "center", "normal");

  // 6 ô số liệu
  const cells = [
    [hm(s.work), "LÀM VIỆC", "#4EC9A8"], [hm(s.meet), "HỌP", "#6FA8DC"], [hm(s.slack), "LƯỚT MẠNG", "#E0588A"],
    [hm(s.ot), "TĂNG CA", "#9B7FD8"], [s.tabs + " tab", "NHIỀU NHẤT", "#F2C14E"], [s.scold + " lần", "BỊ SẾP LA", "#C8584E"],
  ];
  cells.forEach(([v, lb, c], i) => {
    const x = 14 + (i % 3) * 52, y = 252 + ((i / 3) | 0) * 26;
    R(x, y, 48, 22, "#191528"); R(x, y, 48, 1, c);
    T(v, x + 24, y + 11, 6.4, c, "center");
    T(lb, x + 24, y + 18.5, 3.4, "#8B86A8", "center");
  });
  T(`chuỗi tập trung dài nhất: ${hm(s.streak)}`, 90, 309, 3.6, "#8B86A8", "center", "normal");
  g.textAlign = "left";
}

/* ---------- sổ sưu tầm ---------- */
function drawBook() {
  const seen = cfg.seenEvents || {};
  const got = EVENT_NAMES.filter((_, i) => seen[i]).length;
  $("#bookHead").textContent = `ĐÃ GẶP ${got}/${EVENT_NAMES.length} SỰ KIỆN`;
  $("#book").innerHTML = "";
  EVENT_NAMES.forEach((nm, i) => {
    const d = document.createElement("div");
    const n = seen[i] || 0;
    d.className = (n ? "got " : "") + (RARE.has(i) ? "rare" : "");
    d.innerHTML = `<b>${n ? nm : "???"}</b><span>${n ? "gặp " + n + " lần" : RARE.has(i) ? "hiếm — chưa gặp" : "chưa gặp"}</span>`;
    $("#book").appendChild(d);
  });
}

// lỗi hiện NGAY TRÊN TRANG (trang trắng trơn thì không biết đường nào sửa)
function fail(e) { $("#err").textContent = "Lỗi: " + (e && (e.stack || e.message) || e); console.error(e); }
window.addEventListener("error", (ev) => fail(ev.error || ev.message));
window.addEventListener("unhandledrejection", (ev) => fail(ev.reason));

function show(tab) {
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  $("#cardPane").hidden = tab === "book";
  $("#bookPane").hidden = tab !== "book";
  try { if (tab === "book") drawBook(); else { mode = tab; drawCard(); } } catch (e) { fail(e); }
}
document.querySelectorAll("#tabs button").forEach((b) => (b.onclick = () => show(b.dataset.tab)));

$("#saveBtn").onclick = () => cv.toBlob((blob) => {
  const a = document.createElement("a");
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `dong-nghiep-ao-${mode === "day" ? "hom-nay" : "7-ngay"}-${d.getFullYear()}${d.getMonth() + 1}${d.getDate()}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  $("#hint").textContent = "Đã lưu ảnh vào thư mục Tải xuống.";
}, "image/png");
$("#copyBtn").onclick = () => cv.toBlob(async (blob) => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    $("#hint").textContent = "Đã sao chép — dán thẳng vào bài đăng.";
  } catch { $("#hint").textContent = "Không sao chép được, hãy dùng LƯU ẢNH."; }
}, "image/png");

(async () => {
  try { cfg = (await chrome.storage.local.get(null)) || {}; } catch (e) { fail(e); }
  show("day");                                  // vẽ ngay phần chữ + số liệu
  // sprite sheet nạp xong (tối đa ~3 giây) thì vẽ lại để có nhân vật + cảnh
  for (let i = 0; i < 60 && !Sheets.ready; i++) await new Promise((r) => setTimeout(r, 50));
  globalThis.FRIENDS = cfg.friends || [];
  show(mode);
  chrome.storage.onChanged.addListener((ch) => { for (const k in ch) cfg[k] = ch[k].newValue; });
})();
