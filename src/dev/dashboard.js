// Dashboard test sự kiện — ép từng sự kiện phát ngay, tua tiến độ, xem lịch tự nhiên.
const $ = (s) => document.querySelector(s);
const cv = $("#cv");
const ctx = cv.getContext("2d");
ctx.imageSmoothingEnabled = false;

const EVENTS = [
  ["🕷", "Người Nhện đu qua", 9000],
  ["✈", "Máy bay bay ngang", 9000],
  ["🧽", "Người lau kính", 20000],
  ["😤", "Sếp la ngủ gật", 13000],
  ["🚪", "Rời văn phòng", 11000],
  ["🥤", "Đứng uống nước", 12000],
  ["🚻", "Đi vệ sinh", 16000],
  ["📄", "Văn thư giao giấy", 18000],
  ["🕊", "Bồ câu đậu bệ kính", 12000],
  ["📦", "Drone giao hàng", 10000],
  ["🪧", "Máy bay kéo băng rôn", 14000],
  ["🌧", "Mưa + chớp + cầu vồng", 26000],
  ["🎆", "Pháo hoa (đêm)", 14000],
  ["🛸", "UFO (hiếm)", 9000],
  ["👔", "Sếp đi tuần", 18000],
  ["🧹", "Lao công đẩy xe", 18000],
  ["💡", "Mất điện", 8000],
  ["🧋", "Shipper trà sữa", 20000],
  ["🎂", "Sinh nhật đồng nghiệp", 16000],
  ["🔧", "IT sửa máy", 16000],
  ["🐈", "Mèo văn phòng", 16000],
];

let av = { gender: 0, skin: 0, hair: 0, hairColor: 0, shirt: 7, top: 6, bottom: 0, jacket: 0, jacketColor: 0, acc: -1 };
let night = false;
let playing = true;
let speed = 1;
let loopEvt = true;
let forced = null;          // { type, k, dur }
let lastTs = 0;

chrome.storage.local.get({ avatar: null }, (d) => { if (d.avatar) av = d.avatar; });

/* ---- nút sự kiện ---- */
const grid = $("#evGrid");
EVENTS.forEach(([icon, name, dur], i) => {
  const b = document.createElement("button");
  b.className = "chip";
  b.textContent = `${i}. ${name}`;
  b.onclick = () => {
    forced = { type: i, k: 0, dur };
    playing = true; refreshPlay();
    grid.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
  };
  grid.appendChild(b);
});
const natBtn = document.createElement("button");
natBtn.className = "chip natural";
natBtn.textContent = "Tự nhiên (lịch random thật)";
natBtn.onclick = () => {
  forced = null;
  grid.querySelectorAll("button").forEach((x) => x.classList.remove("on"));
};
grid.appendChild(natBtn);

/* ---- tab ĐẶC BIỆT: cảnh theo ngày giờ / số liệu thật (YEP, sếp gọi, KPI, sự kiện công sở VN…) ---- */
// state = cảnh renderStrip vẽ; flags = cờ toàn cục ép trong lúc xem (mọi cờ trong SPECIAL_FLAGS bị xoá khi đổi);
// dur = độ dài một vòng (thanh Tiến độ tua trong vòng đó); day = cần ban ngày (ép 10h nếu chưa kéo giờ).
const SPECIAL = [
  ["Tiệc cuối năm (YEP)", "working", { FORCE_YEP: true }, 60000, true],
  ["Sếp gọi lên phòng", "working", { BOSS_CALL: true }, 12000, false],
  ["Lướt mạng, sếp ghé", "slacking", { SLACK_SITE: "tiktok.com", SUSPICION: 80 }, 14000, true],
  ["Đủ KPI — hộp quà", "working", { PROMO: { msg: "ĐỦ KPI HÔM NAY! +300K", gift: true } }, 4000, false],
  ["Thăng chức", "working", { PROMO: { name: "Trưởng nhóm" } }, 4000, false],
  ["Cơm trưa chung", "working", { FORCE_VN: "lunch" }, 12000, true],
  ["Cúng thần tài", "working", { FORCE_VN: "altar" }, 12000, true],
  ["Team building", "working", { FORCE_VN: "teambuild" }, 12000, true],
  ["Group chat 23h", "off", { FORCE_VN: "groupchat" }, 12000, false],
  ["Lương về trễ", "salary", { FORCE_VN: "latepay" }, 12000, false],
  ["Lương đã về", "salary", { FORCE_HOUR: 15 }, 12000, false],
  ["Tiệc tân gia", "home", { FORCE_VN: "housewarm" }, 12000, false],
  ["Kẹt xe giờ tan", "home", { FORCE_VN: "traffic" }, 12000, false],
  ["Ngân hàng gọi (trễ trả góp)", "working", { FORCE_VN: "bankcall" }, 12000, true],
  ["Sáng đi làm (xe của mình)", "working", { COMMUTE: { dir: "in" }, FORCE_HOUR: 8.6 }, 20000, false],
  ["Tan ca về nhà", "home", { COMMUTE: { dir: "out" }, FORCE_HOUR: 18.3 }, 20000, false],
];
// NGÀY LỄ (scenes holiday()): mỗi dịp một nút "Lễ: …" — cảnh văn phòng ban ngày, vòng 24 giây của người đi lại
const HOLIDAY_NAMES = {
  tet: "Tết", xmas: "Noel", halloween: "Halloween", valentine: "Valentine 14/2", women83: "8/3",
  reunif: "30/4", national: "2/9", midautumn: "Trung thu", women2010: "20/10", teacher: "20/11", sale: "Sale ngày đôi",
};
Object.entries(HOLIDAY_NAMES).forEach(([id, nm]) => SPECIAL.push(["Lễ: " + nm, "working", { FORCE_HOLIDAY: id }, 24000, true]));
const SPECIAL_FLAGS = ["FORCE_YEP", "BOSS_CALL", "PROMO", "FORCE_VN", "SLACK_SITE", "SUSPICION", "FORCE_HOLIDAY", "FORCE_DECOR", "COMMUTE"];
// "Chỉ trang trí": nút Lễ ép FORCE_DECOR thay FORCE_HOLIDAY — xem những ngày treo trang trí mà chưa tới cao điểm
// (không người đi lại, không thoại, không tuyết / pháo hoa)
let decorOnly = false;
let special = null;          // { i, st } — st = đồng hồ riêng của cảnh (ms), tua / tạm dừng như sự kiện
let userHour = false;        // đã kéo thanh giờ → không tự ép 10h nữa
const spGrid = $("#spGrid");
SPECIAL.forEach(([name], i) => {
  const b = document.createElement("button");
  b.className = "chip";
  b.textContent = name;
  b.onclick = () => {
    special = { i, st: 0 };
    forced = null;
    playing = true; refreshPlay();
    document.querySelectorAll("#evGrid button, #spGrid button").forEach((x) => x.classList.toggle("on", x === b));
  };
  spGrid.appendChild(b);
});
const spOff = document.createElement("button");
spOff.className = "chip natural";
spOff.textContent = "Tắt (về cảnh văn phòng thường)";
spOff.onclick = () => {
  special = null;
  spGrid.querySelectorAll("button").forEach((x) => x.classList.remove("on"));
};
spGrid.appendChild(spOff);
const decoBtn = document.createElement("button");
decoBtn.className = "chip natural";
decoBtn.textContent = "Lễ: chỉ trang trí";
decoBtn.title = "Bật: các nút Lễ chỉ hiện trang trí (ngày trước / sau cao điểm), không có hoạt cảnh";
decoBtn.onclick = () => { decorOnly = !decorOnly; decoBtn.classList.toggle("on", decorOnly); };
spGrid.appendChild(decoBtn);
grid.addEventListener("click", () => {                  // bấm sự kiện văn phòng → tắt cảnh đặc biệt
  if (!forced) return;
  special = null;
  spGrid.querySelectorAll("button").forEach((x) => x.classList.remove("on"));
});
document.querySelectorAll("#evTabs button").forEach((tb) => (tb.onclick = () => {
  document.querySelectorAll("#evTabs button").forEach((x) => x.classList.toggle("on", x === tb));
  grid.hidden = tb.dataset.tab !== "office";
  spGrid.hidden = tb.dataset.tab !== "special";
}));
// Mốc t cho cảnh đặc biệt: bội số 60000 (YEP đọc t % 60000 = đồng hồ riêng) và cả quãng 60 giây sau đó KHÔNG có
// sự kiện văn phòng ngẫu nhiên (ngày lẫn đêm) — không thì người nhện / mất điện chen vào giữa cảnh đang thử.
const SPECIAL_T0 = (() => {
  const saved = globalThis.FORCE_EVENT;
  globalThis.FORCE_EVENT = null;
  let t0 = 0;
  for (let base = 60000; base < 60000 * 400; base += 60000) {
    let free = true;
    for (let dt = 0; dt <= 60000 && free; dt += 500)
      if (officeEvent(base + dt, false) || officeEvent(base + dt, true)) free = false;
    if (free) { t0 = base; break; }
  }
  globalThis.FORCE_EVENT = saved;
  return t0;
})();
function applySpecial() {
  SPECIAL_FLAGS.forEach((k) => (globalThis[k] = null));
  if (!special) { if (!userHour) globalThis.FORCE_HOUR = null; return null; }
  const [, state, flags, , day] = SPECIAL[special.i];
  Object.assign(globalThis, flags);
  if (decorOnly && flags.FORCE_HOLIDAY) { globalThis.FORCE_DECOR = flags.FORCE_HOLIDAY; globalThis.FORCE_HOLIDAY = null; }
  if (!userHour && !("FORCE_HOUR" in flags)) globalThis.FORCE_HOUR = day ? 10 : null;
  return state;
}

/* ---- ngày giả (FORCE_DATE) ---- */
$("#dateInput").onchange = (e) => {
  globalThis.FORCE_DATE = e.target.value ? e.target.value + "T12:00:00" : null;
  refreshDays();
};
$("#dateReal").onclick = () => {
  globalThis.FORCE_DATE = null;
  $("#dateInput").value = "";
  refreshDays();
};

/* ---- điều khiển ---- */
function refreshPlay() {
  $("#playBtn").textContent = playing ? "Tạm dừng" : "Chạy";
  $("#playBtn").classList.toggle("on", playing);
}
$("#playBtn").onclick = () => { playing = !playing; refreshPlay(); };
$("#speedSel").onchange = (e) => { speed = +e.target.value; };
$("#nightBtn").onclick = () => {
  night = !night;
  $("#nightBtn").classList.toggle("on", night);
  $("#nightBtn").textContent = night ? "Ngày" : "Đêm";
};
$("#loopBtn").onclick = () => {
  loopEvt = !loopEvt;
  $("#loopBtn").classList.toggle("on", loopEvt);
};
$("#kSlider").oninput = (e) => {
  if (forced) forced.k = +e.target.value / 1000;
  if (special) special.st = (+e.target.value / 1000) * SPECIAL[special.i][3];
};
$("#hourSlider").oninput = (e) => {
  const v = +e.target.value;
  globalThis.FORCE_HOUR = v; userHour = true;
  $("#hourVal").textContent = Math.floor(v) + "h" + String(Math.round((v % 1) * 60)).padStart(2, "0");
};
$("#hourReal").onclick = () => {
  globalThis.FORCE_HOUR = null; userHour = false;
  $("#hourVal").textContent = "thật";
};

/* ---- vòng lặp render ---- */
function fitCanvas() {
  // pixel chuẩn: bội số nguyên của pixel thiết bị (giống bar.js)
  const wrap = cv.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const r = wrap.getBoundingClientRect();
  const devW = Math.max(480, Math.round(r.width * dpr));
  const devH = Math.max(96, Math.round(r.height * dpr));
  const zoom = Math.max(1, Math.floor(devH / 96));   // canvas ≥ 96 = 64 logic × 1.5 (v8)
  const w = Math.floor(devW / zoom);
  const h = Math.floor(devH / zoom);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w; cv.height = h;
    ctx.imageSmoothingEnabled = false;
  }
  cv.style.width = (w * zoom / dpr) + "px";
  cv.style.height = (h * zoom / dpr) + "px";
}
let lastFrame = 0;
const FRAME_MS = 33;              // cap ~30fps như bar.js
function loop(ts) {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  if (ts - lastFrame < FRAME_MS) return;
  lastFrame = ts;
  fitCanvas();
  const dt = lastTs ? ts - lastTs : 0;
  lastTs = ts;
  if (forced) {
    if (playing) {
      forced.k += (dt * speed) / forced.dur;
      if (forced.k > 1) forced.k = loopEvt ? 0 : 1;
    }
    globalThis.FORCE_EVENT = forced;
    $("#kSlider").value = Math.round(forced.k * 1000);
    $("#kVal").textContent = forced.k.toFixed(2);
  } else {
    globalThis.FORCE_EVENT = null;
    if (!special) $("#kVal").textContent = "—";
  }
  const spState = applySpecial();
  if (special) {                                          // cảnh đặc biệt chạy theo đồng hồ riêng (tua được)
    const dur = SPECIAL[special.i][3];
    if (playing) special.st += dt * speed;
    if (special.st > dur) special.st = loopEvt ? special.st % dur : dur;
    $("#kSlider").value = Math.round((special.st / dur) * 1000);
    $("#kVal").textContent = (special.st / 1000).toFixed(0) + "s";
    renderStrip(ctx, av, spState, SPECIAL_T0 + special.st, cv.width, cv.height);
    return;
  }
  renderStrip(ctx, av, night ? "overtime" : "working", ts, cv.width, cv.height);
}
requestAnimationFrame(loop);

/* ---- lịch sự kiện tự nhiên sắp tới (quét officeEvent) ---- */
function refreshSchedule() {
  const saved = globalThis.FORCE_EVENT;
  globalThis.FORCE_EVENT = null;
  const t0 = performance.now();
  const found = [];
  let inEvt = officeEvent(t0, night) !== null;
  for (let dt = 0; dt < 40 * 60000 && found.length < 5; dt += 1000) {
    const ev = officeEvent(t0 + dt, night);
    if (ev && !inEvt) found.push({ dt, ev });
    inEvt = ev !== null;
  }
  globalThis.FORCE_EVENT = saved;
  $("#schedList").innerHTML = found.map(({ dt, ev }) => {
    const m = Math.floor(dt / 60000), s = Math.floor((dt % 60000) / 1000);
    const [icon, name] = EVENTS[ev.type];
    return `<div><em>${m}p${String(s).padStart(2, "0")}</em> — ${name}</div>`;
  }).join("") || "<div>…</div>";
}
refreshSchedule();
setInterval(refreshSchedule, 2000);

/* ---- ngày đặc biệt sắp tới (tính từ ngày giả nếu có): YEP, mùng 1 / rằm, team building, sale, mùa lễ ---- */
function refreshDays() {
  const from = globalThis.FORCE_DATE ? new Date(globalThis.FORCE_DATE) : new Date();
  const out = [];
  const saved = globalThis.FORCE_DATE;
  const savedHol = globalThis.FORCE_HOLIDAY, savedDeco = globalThis.FORCE_DECOR;
  globalThis.FORCE_HOLIDAY = globalThis.FORCE_DECOR = null;   // lịch tính theo ngày thật, không theo nút ép lễ
  let prevHol = null, prevDeco = null;
  for (let i = 0; i < 200 && out.length < 10; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12);
    const dow = d.getDay(), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const tags = [];
    if (yepDayKey(d)) tags.push("tiệc cuối năm 16h");
    const ld = lunarDay(d);
    if ((ld === 1 || ld === 15) && dow !== 0 && dow !== 6) tags.push((ld === 1 ? "mùng 1" : "rằm") + " — cúng thần tài đầu ca");
    if (dow === 5 && d.getDate() + 7 > dim && !yepDayKey(d)) tags.push("team building chiều");
    globalThis.FORCE_DATE = d.toISOString();
    const sale = saleDay(), hl = holiday(), dc = holidayDecor();
    globalThis.FORCE_DATE = saved;
    if (dc && dc !== "sale" && dc !== prevDeco && dc !== hl) tags.push("treo trang trí " + HOLIDAY_NAMES[dc]);
    prevDeco = dc;
    if (sale) tags.push("săn sale " + sale);
    const multiDay = ["tet", "xmas", "halloween", "midautumn", "reunif", "national"].includes(hl);
    if (hl && hl !== "sale" && hl !== prevHol) tags.push((multiDay ? "bắt đầu " : "ngày ") + HOLIDAY_NAMES[hl]);
    prevHol = hl;
    if (tags.length) out.push(`<div><em>${d.getDate()}/${d.getMonth() + 1}</em> — ${tags.join(" · ")}</div>`);
  }
  globalThis.FORCE_HOLIDAY = savedHol; globalThis.FORCE_DECOR = savedDeco;
  $("#daysList").innerHTML = out.join("") || "<div>…</div>";
}
refreshDays();
