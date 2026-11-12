// Dải taskbar + panel trạng thái trong CÙNG MỘT cửa sổ.
// Click vào dải → cửa sổ cao lên, panel hiện phía trên dải (vẫn dính đáy màn hình).
const $ = (s) => document.querySelector(s);
const cv = document.getElementById("stripCv");
const ctx = cv.getContext("2d");
ctx.imageSmoothingEnabled = false;

let cfg = null;
let demoState = null;
let currentState = null;
let speechTimer = 0;
let applying = false;   // đang tự chỉnh kích thước → bỏ qua sự kiện resize do chính mình gây ra

const STRIP_INNER = 128;  // chiều cao vùng dải (px hiển thị) — nhân vật v8 48×72 cần canvas cao ≥ 96

// PIXEL CHUẨN TUYỆT ĐỐI: tính theo pixel THIẾT BỊ (devicePixelRatio) và hiển thị
// đúng BỘI SỐ NGUYÊN — mỗi pixel game = đúng N pixel màn hình, hết pixel lệch
// trên máy có Windows scaling 125%/150%.
const SCENE_MIN_H = 96;   // chiều cao canvas tối thiểu (= 64 logic × SCENE_SCALE 1.5)
function fitCanvas() {
  const wrap = $("#stripWrap");
  const dpr = window.devicePixelRatio || 1;
  const r = wrap.getBoundingClientRect();
  const devW = Math.max(480, Math.round(r.width * dpr));
  const devH = Math.max(96, Math.round(r.height * dpr));
  const zoom = Math.max(1, Math.floor(devH / SCENE_MIN_H)); // pixel thiết bị / pixel game
  const w = Math.floor(devW / zoom);
  const h = Math.floor(devH / zoom);                        // ≥ 64, cảnh tự giãn theo
  if (cv.width !== w || cv.height !== h) {
    cv.width = w; cv.height = h;
    ctx.imageSmoothingEnabled = false;
  }
  // kích thước hiển thị = bội số nguyên chính xác của pixel thiết bị
  cv.style.width = (w * zoom / dpr) + "px";
  cv.style.height = (h * zoom / dpr) + "px";
}

// Bố cục KHOÁ CỨNG: panel + dải luôn hiển thị cùng nhau, cửa sổ luôn đúng
// kích thước và đậu sát đáy màn hình. Người dùng kéo giãn → tự nảy về.
async function applyWindow() {
  applying = true;
  const frame = Math.max(0, window.outerHeight - window.innerHeight); // viền + thanh tiêu đề
  const panelH = $("#panel").offsetHeight;                            // đo chiều cao thật
  const win = await chrome.windows.getCurrent();
  const W = Math.min(screen.availWidth - 60, 1160);
  const H = STRIP_INNER + panelH + frame;
  await chrome.windows.update(win.id, {
    width: W, height: H,
    left: Math.round((screen.availWidth - W) / 2),
    top: screen.availHeight - H
  });
  fitCanvas();
  setTimeout(() => { applying = false; }, 250);
}

// Khoá tỉ lệ: mọi thay đổi kích thước từ bên ngoài đều bị chỉnh lại
let relockTimer = 0;
window.addEventListener("resize", () => {
  if (applying) return;
  clearTimeout(relockTimer);
  relockTimer = setTimeout(applyWindow, 250);
});

/* ---------------- panel: sếp nghi ngờ / số liệu ---------------- */
// SẾP NGHI NGỜ (background đếm): càng đầy càng đỏ
function updateSuspicion() {
  const v = Math.max(0, Math.min(100, cfg.suspicion || 0)), el = $("#suspBar");
  el.style.width = Math.round(v) + "%";
  el.className = v >= 70 ? "low" : v >= 40 ? "mid" : "";
  $("#suspMeter").title = v >= 70 ? "Sếp bắt đầu để ý rồi đó — làm việc chút đi!"
    : "Lướt mạng trong giờ làm thì tăng, làm việc thì giảm. Đầy là bị gọi lên phòng."
    + (cfg.bossCallsToday ? ` Hôm nay đã bị gọi ${cfg.bossCallsToday} lần.` : "");
}
// KPI NGÀY (background chốt nhiệm vụ + xu): 3 ô trên thẻ, rê chuột xem danh sách; chuỗi ngày = ngọn lửa
// Tên + tiến độ của MỘT nhiệm vụ hiện ngay cạnh 3 ô (tự xoay vòng 5 giây / bấm để chuyển), ô đang xem viền vàng.
let kpiIdx = 0, kpiTimer = 0;
const KPI_ROTATE_MS = 5000;
function kpiLine(q, withTip) {
  return q.text + (q.prog ? ": " + q.prog : "") + (q.done ? " ✓" : "") + (withTip && q.tip ? " (" + q.tip + ")" : "");
}
// Chưa có nhiệm vụ: chỉ nói "nghỉ" khi ĐÚNG là ngày nghỉ (CN, T7 không làm — cùng luật background). Ngày làm mà
// chưa có thì background chưa chạy bản mới / chưa chạy lại → nhờ nó detect ngay (tối đa 1 lần mỗi 20 giây).
let kpiAskedAt = -Infinity;
function noKpiText() {
  const dow = new Date().getDay();
  if (dow === 0 || (dow === 6 && !cfg.workSaturday)) return "Hôm nay nghỉ, không có KPI";
  if (performance.now() - kpiAskedAt > 20000) {
    kpiAskedAt = performance.now();
    try { chrome.runtime.sendMessage("detect-now").catch(() => {}); } catch { /* bar cũ sau reload */ }
  }
  return "Đang lấy KPI hôm nay…";
}
function updateKpi() {
  const qs = cfg.quests || [], boxes = document.querySelectorAll("#kpiRow .q");
  if (qs.length) kpiIdx %= qs.length;
  const empty = qs.length ? "" : noKpiText();
  boxes.forEach((el, i) => {
    const q = qs[i];
    el.classList.toggle("on", !!(q && q.done));
    el.classList.toggle("fail", !!(q && !q.done && q.fail));
    el.classList.toggle("cur", !!q && i === kpiIdx);
    el.innerHTML = q && q.done ? pxIcon("check") : q && q.fail ? pxIcon("x") : "";
    el.title = q ? kpiLine(q, true) : empty;
  });
  const cur = qs[kpiIdx], line = $("#kpiNext");
  line.textContent = cur ? kpiLine(cur) : empty;
  line.className = "kpi-next" + (cur && cur.done ? " done" : cur && cur.fail ? " fail" : "");
  const n = qs.filter((q) => q.done).length;
  $("#kpiRow").title = qs.length
    ? `KPI hôm nay ${n}/3 — mỗi việc +${fmtMoney(10)}, đủ 3 việc mở hộp quà +${fmtMoney(30)} (bấm để xem việc khác)\n`
      + qs.map((q) => (q.done ? "✓ " : q.fail ? "✗ " : "· ") + kpiLine(q, true)).join("\n")
    : empty + (empty.startsWith("Hôm nay nghỉ") ? " (chuỗi ngày vẫn giữ)"
      : " — nếu chờ quá 1 phút vẫn trống: chrome://extensions → reload extension rồi đóng/mở lại thanh");
  $("#kpiStreak").textContent = cfg.kpiStreak || 0;
  $("#kpiStreakBox").classList.toggle("cold", !cfg.kpiStreak);
  $("#kpiStreakBox").title = `Chuỗi ${cfg.kpiStreak || 0} ngày làm liên tiếp đủ KPI (ngày nghỉ không làm mất chuỗi)`;
}
$("#kpiRow").addEventListener("click", () => { kpiIdx++; kpiTimer = performance.now(); updateKpi(); });
const BOSS_CALL_MS = 25000;   // cảnh "lên phòng sếp" chiếu bao lâu sau khi bị gọi
function daysToSalary() {
  const now = new Date();
  const d = Number(cfg.salaryDay || 25);
  const clamp = (y, m) => Math.min(d, new Date(y, m + 1, 0).getDate());
  let target = new Date(now.getFullYear(), now.getMonth(), clamp(now.getFullYear(), now.getMonth()));
  if (now.getDate() > target.getDate()) {
    target = new Date(now.getFullYear(), now.getMonth() + 1, clamp(now.getFullYear(), now.getMonth() + 1));
  }
  return Math.round((target - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}
function updateStats() {
  $("#workMin").textContent = cfg.workMinutesToday || 0;
  $("#meetMin").textContent = cfg.meetingMinutesToday || 0;
  const slack = cfg.slackMinutesToday || 0;                // phút lướt mạng TRONG giờ làm hôm nay (background đếm)
  $("#slackMin").textContent = slack;
  $("#slackStat").classList.toggle("warn", slack > 20);
  $("#slackStat").title = "Phút lướt mạng trong giờ làm hôm nay (ngoài giờ không tính)" + (slack > 20 ? " — hơi nhiều rồi đó!" : "");
  const ds = daysToSalary();
  $("#salaryCount").textContent = ds === 0 ? "!!" : ds;
  updateCareer();
  updateSuspicion();
  updateKpi();
}

/* ---------------- thăng chức + xu (src/shared/career.js) ---------------- */
function updateCareer() {
  const pr = careerProgress(careerMin(cfg));
  $("#rankPill").textContent = pr.rank.name;
  $("#rankPill").title = companyOf(cfg).name + (cfg.jobHops ? ` · đã qua ${cfg.jobHops + 1} công ty` : "");
  $("#idSide").style.setProperty("--rank-col", pr.rank.card);
  $("#empCode").textContent = empCodeOf(cfg.name);
  $("#rankBar").style.width = Math.round(pr.pct) + "%";
  $("#rankMeter").title = pr.next
    ? `${pr.rank.name} → ${pr.next.name}: còn ${hoursLeftText(pr.hoursLeft)}`
    : "Đã lên tới đỉnh: " + pr.rank.name;
  $("#coinCount").textContent = fmtMoney(coinBalance(cfg), true);   // thẻ chật: "1,25tr"; rê chuột xem đủ số
  $("#coinCount").parentNode.title = "Lương ảo kiếm từ giờ làm thật: " + fmtMoney(coinBalance(cfg));
}
// ẢNH THẺ: cắt nửa người trên của sprite (khung 64×72, scale 1) vào canvas 40×36
let portraitKey = "";
function drawPortrait() {
  if (!Sheets.ready || !cfg) return;
  const key = JSON.stringify(cfg.avatar || {});
  if (key === portraitKey) return;
  portraitKey = key;
  const pc = $("#portrait"), g = pc.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, pc.width, pc.height);
  drawCharSprite(g, 0, 0, cfg.avatar || {}, -12, 0, 1, false);
}
// vừa lên cấp → băng rôn + pháo giấy ~12 giây trên dải cảnh, rồi ghi careerLevelSeen
let promoUntil = 0;
function checkPromo() {
  if (cfg.careerMinutes == null || cfg.careerMinutes < 0) return;   // background chưa khởi tạo
  const lvl = rankIndex(careerMin(cfg));
  const seen = cfg.careerLevelSeen;
  if (seen != null && lvl <= seen) return;
  if (lvl > 0) {
    globalThis.PROMO = { name: RANKS[lvl].name };
    promoUntil = performance.now() + 12000;
    const sp = $("#speech");
    sp.hidden = false; sp.textContent = "LÊN " + RANKS[lvl].name.toUpperCase() + " RỒI!! Lương mới " + payText(lvl, cfg.jobHops || 0) + "!";
    speechTimer = performance.now();
  }
  cfg.careerLevelSeen = lvl;
  chrome.storage.local.set({ careerLevelSeen: lvl });
}

/* ---------------- trạng thái + câu thoại ---------------- */
function setSpeech(state) {
  const info = STATE_LABELS[state] || STATE_LABELS.off;
  const sp = $("#speech");
  sp.hidden = false;
  // ngồi làm 50 phút liên tục → câu thoại chuyển sang nhắc nghỉ
  const needBreak = cfg && (cfg.continuousWork || 0) >= 50 && (state === "working" || state === "overtime");
  let lines = needBreak && Math.random() < 0.3 ? BREAK_LINES : info.lines;   // thỉnh thoảng mới nhắc nghỉ
  // câu riêng theo ngành (state.js JOB_LINES) xen vào lúc làm việc / tăng ca
  const jobLines = cfg && JOB_LINES[cfg.job];
  if (jobLines && lines === info.lines && (state === "working" || state === "overtime") && Math.random() < 0.4) lines = jobLines;
  sp.textContent = lines[Math.floor(Math.random() * lines.length)];
  sp.classList.remove("pop");
  void sp.offsetWidth;
  sp.classList.add("pop");
}
function setState(state) {
  currentState = state;
  const info = STATE_LABELS[state] || STATE_LABELS.off;
  $("#tagState").textContent = info.pill;
  $("#stateLabel").textContent = info.pill;
  // rê chuột vào nhãn trạng thái → biết VÌ SAO ra trạng thái này (background.js ghi cfg.reason)
  $("#stateLabel").title = demoState ? "Đang XEM THỬ — bấm lại nút để về trạng thái thật" : ((cfg && cfg.reason) || "");
  $("#stateLabel").dataset.state = state;
  setSpeech(state);
}

/* ---------------- vòng lặp ---------------- */
const BREAK_LINES = ["Ngồi 50' rồi, nghỉ chút đi!", "Đi rót nước đi sếp ơi ☕", "Duỗi lưng cái đã~", "Mắt mỏi rồi, nhìn xa 20 giây!"];

// Vệ sinh game-loop cho widget chạy 24/7: cap ~30fps (nhịp anim pixel là 280ms,
// 60fps là thừa) + không vẽ khi cửa sổ ẩn → tiết kiệm CPU/pin.
let lastFrame = 0;
const FRAME_MS = 33;
function loop(t) {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  if (t - lastFrame < FRAME_MS) return;
  lastFrame = t;
  fitCanvas();
  const state = demoState || (cfg && cfg.state) || "off";
  if (state !== currentState) setState(state);
  if (t - speechTimer > 6000) { speechTimer = t; setSpeech(state); }
  // bơm thống kê làm việc THẬT cho cảnh (nhắc nghỉ + deadline mode)
  globalThis.WORK_STATS = {
    workMin: (cfg && cfg.workMinutesToday) || 0,
    continuous: (cfg && cfg.continuousWork) || 0,
    tabs: (cfg && cfg.tabCount) || 0,                    // ≥ 30 tab → bốc khói
    meetMin: (cfg && cfg.meetingMinutesToday) || 0,      // đồng hồ "họp 5 phút"
    workEnd: cfg && cfg.workEnd != null ? Number(cfg.workEnd) : 18,   // tan đúng giờ → pháo hoa, cả phòng đi về
    workStart: cfg && cfg.workStart != null ? Number(cfg.workStart) : 9,   // cơm trưa / sự kiện theo giờ làm thật
  };
  globalThis.FRIENDS = (cfg && cfg.friends) || [];       // đồng nghiệp thêm bằng mã nhân vật
  // cảnh lướt mạng: laptop hiện giao diện trang đang xem (chỉ tên miền); XEM THỬ thì lần lượt mọi loại trang
  globalThis.SLACK_SITE = demoState ? "" : (cfg && cfg.slackHost) || "";
  globalThis.SLACK_DEMO = demoState === "slacking";
  if (cfg) globalThis.CAREER = careerForScene(cfg);      // ghế/bảng tên theo cấp + đồ bày bàn
  globalThis.SEEN_EVENTS = demoState ? null : (cfg && cfg.seenEvents) || {};   // sự kiện chưa gặp được ưu tiên bốc
  globalThis.BANK_CALL = !demoState && !!cfg && coinBalance(cfg) < 0;   // trễ hạn trả góp → ngân hàng gọi (officeHigh)
  checkFestNotice(t);                                    // ngày lễ / tất niên → chấm đỏ trên icon (background vẽ)
  checkCommute(t, state);                                // sáng đi làm / chiều tan ca bằng xe của mình (20 giây)
  drawPortrait();                                        // chỉ vẽ lại khi avatar đổi / sheet vừa nạp xong
  if (globalThis.PROMO && t > promoUntil) globalThis.PROMO = null;
  if (cfg && t - kpiTimer > KPI_ROTATE_MS) {               // xoay việc đang xem; chưa có KPI thì hỏi lại background
    kpiTimer = t;
    if ((cfg.quests || []).length > 1) kpiIdx++;
    updateKpi();
  }
  globalThis.SUSPICION = demoState ? 0 : (cfg && cfg.suspicion) || 0;   // sếp đi tuần dày hơn khi nghi
  // vừa bị gọi lên phòng → cảnh riêng đè trạng thái hiện tại (XEM THỬ thì không)
  globalThis.BOSS_CALL = !demoState && !!cfg && Date.now() - (cfg.bossCallAt || 0) < BOSS_CALL_MS;
  trackEvent(state, t);
  globalThis.PLAYER_NAME = (cfg && cfg.name) || "";                // giải tiệc cuối năm cố định theo tên
  renderStrip(ctx, (cfg && cfg.avatar) || {}, state, t, cv.width, cv.height);
  recordYepPrize();
  trackVnEvent();
  placeSpeech(t);
}

// BONG BÓNG THOẠI bám trên đầu nhân vật của mình (scenes ghi PLAYER_POS), hiện ~4.5 giây mỗi lượt 6 giây
// rồi tự ẩn, và nhường chỗ khi cảnh đang có bong bóng riêng (SCENE_BUBBLE: sếp nói, mẹ gọi, 17:00…).
// Trước đây bong bóng dính cứng giữa đỉnh dải cảnh và hiện suốt → che sự kiện ngoài kính, màn hình họp.
const SPEECH_SHOW_MS = 4500;
function placeSpeech(t) {
  const sp = $("#speech"), pos = globalThis.PLAYER_POS;
  const show = !!pos && !globalThis.SCENE_BUBBLE && t - speechTimer < SPEECH_SHOW_MS && !!sp.textContent;
  sp.style.visibility = show ? "visible" : "hidden";
  if (!show) return;
  const wrap = $("#stripWrap").getBoundingClientRect(), r = cv.getBoundingClientRect();
  const k = r.width / cv.width;                                    // pixel canvas → px CSS
  const half = sp.offsetWidth / 2;
  const x = Math.max(half + 4, Math.min(wrap.width - half - 4, r.left - wrap.left + (pos.x + 24) * k));  // giữa đầu (sprite rộng 48)
  const y = Math.max(sp.offsetHeight + 3, r.top - wrap.top + (pos.y + 2) * k);                          // đáy bong bóng chạm tóc
  sp.style.left = Math.round(x) + "px";
  sp.style.top = Math.round(y) + "px";
}

// SỔ SƯU TẦM: mỗi lần một sự kiện văn phòng BẮT ĐẦU thì ghi nhận (chỉ ở trạng thái thật, không tính XEM THỬ)
let lastEvKey = "";
function trackEvent(state, t) {
  if (demoState || !cfg || (state !== "working" && state !== "overtime" && state !== "slacking") || globalThis.FORCE_EVENT) return;   // lướt mạng cũng ở văn phòng
  const ev = officeEvent(t, state === "overtime");
  const cycle = Math.floor(t / 330000);
  const type = ev ? (ev.type === 20 && cycle % 2 === 1 ? 21 : ev.type) : -1;     // 21 = capybara
  const key = type + ":" + cycle;
  if (type < 0 || key === lastEvKey) return;
  lastEvKey = key;
  const seen = { ...(cfg.seenEvents || {}) };
  seen[type] = (seen[type] || 0) + 1;
  const upd = { seenEvents: seen };
  if (type === 3) upd.bossScoldToday = (cfg.bossScoldToday || 0) + 1;
  chrome.storage.local.set(upd);
}

// TIỆC CUỐI NĂM: cảnh công bố giải (globalThis.YEP_PRIZE) → ghi MỘT lần mỗi buổi tiệc: yepPrizes[ngày],
// xu thưởng vào yepCoins (key riêng của bar — background/shop không ghi), sổ sưu tầm mục 22
// SỰ KIỆN CÔNG SỞ VN (cơm trưa, group chat 23h, cúng thần tài, team building, lương về trễ): cảnh đặt
// globalThis.VN_EVENT → sổ sưu tầm mục VN_EVENT_BOOK[id], tối đa MỘT lần mỗi sự kiện mỗi ngày (vnSeen — key của bar)
function trackVnEvent() {
  const id = globalThis.VN_EVENT;
  if (!id || demoState || !cfg || globalThis.FORCE_VN) return;
  const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const got = cfg.vnSeen || {};
  if (got[id] === day || !(id in VN_EVENT_BOOK)) return;
  const seen = { ...(cfg.seenEvents || {}) };
  seen[VN_EVENT_BOOK[id]] = (seen[VN_EVENT_BOOK[id]] || 0) + 1;
  const upd = { vnSeen: { ...got, [id]: day }, seenEvents: seen };
  Object.assign(cfg, upd);                                         // chặn ghi lặp ở khung kế tiếp
  chrome.storage.local.set(upd);
}
function recordYepPrize() {
  const p = globalThis.YEP_PRIZE;
  if (!p || demoState || !cfg || p.day === "demo") return;
  const got = cfg.yepPrizes || {};
  if (got[p.day]) return;
  const seen = { ...(cfg.seenEvents || {}) };
  seen[22] = (seen[22] || 0) + 1;
  const upd = { yepPrizes: { ...got, [p.day]: { id: p.id, name: p.name } }, yepCoins: (cfg.yepCoins || 0) + p.coins, seenEvents: seen };
  Object.assign(cfg, upd);                                         // chặn ghi lặp ở khung kế tiếp
  chrome.storage.local.set(upd);
  const sp = $("#speech");
  sp.hidden = false; sp.textContent = `Trúng ${p.name.toLowerCase()}! (+${fmtMoney(p.coins)})`;
  speechTimer = performance.now();
}

// CHẤM ĐỎ TRÊN ICON khi văn phòng có lễ / tiệc tất niên / săn sale (12/11/2026): người chơi thôi để ý thanh nhưng
// extension vẫn chạy → ngày đặc biệt kéo họ ngó lại. Bar ghi festNotice {day, label} (scenes holiday() / yepDayKey);
// background vẽ badge "!" cho tới khi người dùng rê chuột / bấm vào thanh (festAckFor = ngày đó).
const FEST_LABEL = { tet: "Tết", xmas: "Noel", halloween: "Halloween", valentine: "Valentine", women83: "8/3",
  reunif: "lễ 30/4", national: "Quốc khánh 2/9", midautumn: "Trung thu", women2010: "20/10", teacher: "20/11", sale: "săn sale" };
let festCheckAt = -1e9;
function checkFestNotice(t) {
  if (!cfg || demoState || t - festCheckAt < 60000) return;
  festCheckAt = t;
  const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const hol = holiday(), label = yepDayKey(d) ? "tiệc tất niên" : hol ? FEST_LABEL[hol] : "";
  const cur = cfg.festNotice || {};
  if (cur.day === day && cur.label === label) return;
  const upd = { festNotice: label ? { day, label } : null };
  Object.assign(cfg, upd);
  chrome.storage.local.set(upd);
}
function ackFest() {
  const n = cfg && cfg.festNotice;
  if (!n || cfg.festAckFor === n.day) return;
  cfg.festAckFor = n.day;
  chrome.storage.local.set({ festAckFor: n.day });
}
document.addEventListener("mouseenter", ackFest);
document.addEventListener("pointerdown", ackFest);

// ĐI LÀM / TAN CA: nhà + xe mua được chỉ hiện ở cảnh "ở nhà" (thường lúc vắng máy) → chiếu đoạn đường đi làm / về nhà ĐÚNG
// lúc người dùng đang nhìn thanh (loop chỉ chạy khi trang hiện): lần đầu VÀO CA trong ngày làm (trước giờ vào + 4 giờ) ·
// lần đầu sang "ở nhà" sau giờ tan (tăng ca thì chưa). Mỗi chiều một lần / ngày — commuteInFor / commuteOutFor (key của bar).
// Về nhà: thanh vẫn hiện cả khi người dùng đã đứng dậy ("ở nhà" vì rời máy 5 phút) → hỏi chrome.idle, đang vắng thì GIỮ
// LẠI, chiếu khi người dùng quay lại (động chuột / phím) trong cùng ngày; qua ngày mới thì bỏ, sáng chiếu cảnh đi làm.
let commuteAskAt = -1e9;
function checkCommute(t, state) {
  const C = globalThis.COMMUTE;
  if (C && C.t0 != null && t - C.t0 >= COMMUTE_MS) globalThis.COMMUTE = null;
  if (!cfg || demoState || globalThis.COMMUTE || typeof sceneCommute !== "function") return;
  const d = new Date(), dow = d.getDay(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  if (!((dow > 0 && dow < 6) || (dow === 6 && cfg.workSaturday))) return;
  const hr = d.getHours() + d.getMinutes() / 60, ws = Number(cfg.workStart ?? 9), we = Number(cfg.workEnd ?? 18);
  const play = (dir) => {
    const key = dir === "in" ? "commuteInFor" : "commuteOutFor";
    cfg[key] = day;
    chrome.storage.local.set({ [key]: day });
    globalThis.COMMUTE = { dir, t0: performance.now() };
  };
  if (["working", "meeting", "slacking"].includes(state) && hr < ws + 4 && cfg.commuteInFor !== day) return play("in");
  // về nhà: sau giờ tan tới hết ngày, chưa chiếu hôm nay; hỏi idle tối đa 3 giây / lần
  if (state !== "home" || hr < we || cfg.commuteOutFor === day || t - commuteAskAt < 3000) return;
  commuteAskAt = t;
  chrome.idle.queryState(60, (s) => {                                   // "active" = có động máy trong 60 giây qua
    if (s === "active" && cfg.commuteOutFor !== day && !globalThis.COMMUTE) play("out");
  });
}

async function init() {
  cfg = await chrome.storage.local.get(null);
  $("#charName").textContent = $("#tagName").textContent = cfg.name || "Bé Na";
  updateStats();
  await applyWindow();
  requestAnimationFrame(loop);
  checkPromo();
}

/* ---------------- cập nhật từ background ---------------- */
chrome.storage.onChanged.addListener((changes) => {
  if (!cfg) return;
  for (const k in changes) cfg[k] = changes[k].newValue;
  if (changes.name || changes.avatar) {
    $("#charName").textContent = $("#tagName").textContent = cfg.name || "Bé Na";
    updateCareer();                                      // mã nhân viên theo tên
  }
  if (changes.workMinutesToday || changes.meetingMinutesToday || changes.slackMinutesToday || changes.salaryDay) {
    updateStats();
  }
  if (changes.suspicion || changes.bossCallsToday) updateSuspicion();
  if (changes.quests || changes.kpiStreak) {
    const was = (changes.quests && changes.quests.oldValue) || [], now = cfg.quests || [];
    if (now.length && (!was.length || was[0].id !== now[0].id) && !demoState) {   // sáng ra: báo KPI mới
      kpiIdx = 0;
      const sp = $("#speech");
      sp.hidden = false; sp.textContent = "KPI hôm nay: " + now.map((q) => q.text.toLowerCase()).join(" · ");
      speechTimer = performance.now();
    }
    updateKpi();
    const fresh = now.find((q, i) => q.done && !(was[i] && was[i].id === q.id && was[i].done));
    if (fresh && !demoState) {                                 // vừa xong một nhiệm vụ
      const sp = $("#speech");
      sp.hidden = false; sp.textContent = "Xong KPI: " + fresh.text + " (+" + fmtMoney(10) + ")";
      speechTimer = performance.now();
    }
  }
  if (changes.kpiGiftAt && cfg.kpiGiftAt && !demoState) {      // đủ 3 nhiệm vụ → hộp quà + pháo giấy
    globalThis.PROMO = { msg: "ĐỦ KPI HÔM NAY! +" + fmtMoney(30, true).toUpperCase(), gift: true };
    promoUntil = performance.now() + 12000;
  }
  if (changes.bossCallAt && cfg.bossCallAt && !demoState) {   // vừa bị gọi lên phòng
    const sp = $("#speech");
    sp.hidden = false; sp.textContent = "Dạ... em lên liền ạ";
    speechTimer = performance.now();
  }
  if (changes.reason && !demoState) $("#stateLabel").title = cfg.reason || "";
  if (changes.careerMinutes || changes.coinPoints || changes.coinsBonus || changes.coinsSpent || changes.yepCoins) {
    updateCareer();
    if (changes.careerMinutes) checkPromo();
  }
  // changes.state: vòng lặp tự nhận ở frame kế tiếp
});

/* ---------------- tương tác ---------------- */
// ✎ chỉ mở màn tạo nhân vật — KHÔNG đặt configured=false (lưu xong bật lại true sẽ kích
// windows.js mở thêm một dải mới). Dải này tự vẽ lại khi avatar trong storage đổi.
$("#editBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage("open-creator");
});

// 🏆 / 🛒 mở TRỰC TIẾP từ thanh (không nhờ background: service worker ngủ/đổi phiên là bấm không ra gì),
// cửa sổ vừa màn hình; đang mở sẵn thì chỉ đưa lên trước.
async function openPage(page, w, maxH) {
  const url = chrome.runtime.getURL("src/ui/" + page);
  try {
    const [tab] = await chrome.tabs.query({ url });
    if (tab) { await chrome.windows.update(tab.windowId, { focused: true }); return; }
  } catch { /* không tìm được thì mở mới */ }
  const h = Math.min(maxH, Math.max(480, screen.availHeight - 30));
  await chrome.windows.create({
    url, type: "popup", width: w, height: h, focused: true,
    left: Math.max(0, Math.round((screen.availWidth - w) / 2)), top: Math.max(0, Math.round((screen.availHeight - h) / 2)),
  });
}
$("#recapBtn").addEventListener("click", () => openPage("recap.html", 470, 860));
$("#shopBtn").addEventListener("click", () => openPage("shop.html", 520, 760));
// NHÀ TÔI: xem nhà + nội thất ngay trên dải cảnh (scenes-home.js sceneHouseTour) — ĐIỀU KHIỂN BẰNG NÚT, không hẹn giờ, không tự
// về: "Nhà tôi" → mặt tiền · "Vào nhà" → bên trong · "Về làm" → cảnh thật. Tính năng thật (không thuộc hàng "Xem thử").
// Bề rộng nút khoá theo nhãn dài nhất (bố cục thanh KHOÁ — đổi nhãn không được làm thẻ nhân viên co giãn).
const TOUR_STEPS = [null, "out", "in"];
const TOUR_LABEL = { null: "Nhà tôi", out: "Vào nhà", in: "Về làm" };
let tourStep = 0;
function lockHomeBtnWidth() {
  const b = $("#homeBtn"), keep = b.innerHTML;
  let w = 0;
  for (const v of TOUR_STEPS) { b.innerHTML = (typeof pxIcon === "function" ? pxIcon("house") : "") + TOUR_LABEL[v]; w = Math.max(w, b.offsetWidth); }
  b.innerHTML = keep;
  if (w) b.style.minWidth = w + "px";
}
document.fonts.ready.then(lockHomeBtnWidth);
$("#homeBtn").addEventListener("click", () => {
  tourStep = (tourStep + 1) % TOUR_STEPS.length;
  const view = TOUR_STEPS[tourStep];
  globalThis.HOUSE_TOUR = view ? { view } : null;
  const b = $("#homeBtn");
  b.innerHTML = (typeof pxIcon === "function" ? pxIcon("house") : "") + TOUR_LABEL[view];
  b.classList.toggle("leaf", !!view);
  b.title = view === "out" ? "Bấm để vào trong nhà" : view === "in" ? "Bấm để quay về văn phòng" : "Xem nhà và nội thất của mình";
});

$("#devBtn").addEventListener("click", async () => {
  // mở trực tiếp, không đi qua background (tránh trường hợp context cũ bị vô hiệu)
  await chrome.windows.create({
    url: chrome.runtime.getURL("src/dev/dashboard.html"),
    type: "popup", width: 1240, height: 480, focused: true,
  });
});

document.querySelectorAll(".demo-btns button").forEach((b) => {
  b.addEventListener("click", () => {
    const btns = document.querySelectorAll(".demo-btns button");
    if (demoState === b.dataset.demo) {      // bấm lại nút đang bật → về trạng thái thật
      demoState = null;
      btns.forEach((x) => x.classList.remove("on"));
    } else {
      demoState = b.dataset.demo;
      btns.forEach((x) => x.classList.toggle("on", x === b));
    }
  });
});

// xin background cập nhật trạng thái mới nhất rồi khởi động
chrome.runtime.sendMessage("detect-now", () => init());
