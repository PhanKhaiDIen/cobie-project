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
};
$("#hourSlider").oninput = (e) => {
  const v = +e.target.value;
  globalThis.FORCE_HOUR = v;
  $("#hourVal").textContent = Math.floor(v) + "h" + String(Math.round((v % 1) * 60)).padStart(2, "0");
};
$("#hourReal").onclick = () => {
  globalThis.FORCE_HOUR = null;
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
    $("#kVal").textContent = "—";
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
