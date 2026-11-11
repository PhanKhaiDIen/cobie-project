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
  const rk = RANKS[rankIndex(cfg.careerMinutes)];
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

/* ---------- sổ sưu tầm ---------- */
function drawBook() {
  const seen = cfg.seenEvents || {};
  const got = EVENT_NAMES.filter((_, i) => seen[i]).length;
  $("#bookHead").textContent = `Đã gặp ${got}/${EVENT_NAMES.length} sự kiện`;
  $("#book").innerHTML = "";
  EVENT_NAMES.forEach((nm, i) => {
    const d = document.createElement("div");
    const n = seen[i] || 0;
    d.className = "px-paper " + (n ? "got " : "") + (RARE.has(i) ? "rare" : "");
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
