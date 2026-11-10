// Dải taskbar + panel trạng thái trong CÙNG MỘT cửa sổ.
// Click vào dải → cửa sổ cao lên, panel hiện phía trên dải (vẫn dính đáy màn hình).
const $ = (s) => document.querySelector(s);
const cv = document.getElementById("stripCv");
const ctx = cv.getContext("2d");
ctx.imageSmoothingEnabled = false;

let cfg = null;
let expanded = false;
let demoState = null;
let currentState = null;
let speechTimer = 0;

const STRIP_INNER = 128;  // chiều cao vùng dải (px hiển thị) — nhân vật 32×48 cần canvas cao 64

// Canvas = 1/2 kích thước vùng dải → pixel vuông, không méo
function fitCanvas() {
  const wrap = $("#stripWrap");
  const w = Math.max(240, Math.floor(wrap.clientWidth / 2));
  const h = Math.max(40, Math.floor(wrap.clientHeight / 2));
  if (cv.width !== w || cv.height !== h) {
    cv.width = w; cv.height = h;
    ctx.imageSmoothingEnabled = false;
  }
}

// Đặt kích thước cửa sổ theo trạng thái mở rộng; luôn đậu sát đáy màn hình
async function applyWindow() {
  const frame = Math.max(0, window.outerHeight - window.innerHeight); // viền + thanh tiêu đề
  $("#panel").hidden = !expanded;
  const panelH = expanded ? $("#panel").offsetHeight : 0; // đo chiều cao thật của panel
  const win = await chrome.windows.getCurrent();
  const W = Math.min(screen.availWidth - 60, 1160);
  const H = STRIP_INNER + panelH + frame;
  await chrome.windows.update(win.id, {
    width: W, height: H,
    left: Math.round((screen.availWidth - W) / 2),
    top: screen.availHeight - H
  });
  $("#hint").textContent = expanded ? "▼ THU GỌN" : "CLICK ĐỂ MỞ ▲";
  if (!expanded && demoState) { // đóng panel → bỏ chế độ xem thử, về trạng thái thật
    demoState = null;
    document.querySelectorAll(".demo-btns button").forEach((x) => x.classList.remove("on"));
  }
  fitCanvas();
}

/* ---------------- panel: tâm trạng / năng lượng / số liệu ---------------- */
const MOOD_OF = { working: 65, meeting: 45, break: 90, slacking: 85, overtime: 25, salary: 100, home: 80, off: 60 };

function setBar(el, v) {
  el.style.width = Math.round(v) + "%";
  el.className = v < 30 ? "low" : v < 60 ? "mid" : "";
}
function updateMeters() {
  setBar($("#moodBar"), MOOD_OF[currentState] ?? 60);
  setBar($("#energyBar"), Math.max(8, Math.min(100,
    100 - (cfg.workMinutesToday || 0) * 0.18 - (cfg.meetingMinutesToday || 0) * 0.3)));
}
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
  const ds = daysToSalary();
  $("#salaryCount").textContent = ds === 0 ? "!!" : ds;
}

/* ---------------- trạng thái + câu thoại ---------------- */
function setSpeech(state) {
  const info = STATE_LABELS[state] || STATE_LABELS.off;
  const sp = $("#speech");
  sp.hidden = false;
  sp.textContent = info.lines[Math.floor(Math.random() * info.lines.length)];
  sp.classList.remove("pop");
  void sp.offsetWidth;
  sp.classList.add("pop");
}
function setState(state) {
  currentState = state;
  const info = STATE_LABELS[state] || STATE_LABELS.off;
  $("#tagState").textContent = info.pill;
  $("#stateLabel").textContent = info.pill;
  $("#stateLabel").dataset.state = state;
  setSpeech(state);
  updateMeters();
}

/* ---------------- vòng lặp ---------------- */
function loop(t) {
  fitCanvas();
  const state = demoState || (cfg && cfg.state) || "off";
  if (state !== currentState) setState(state);
  if (t - speechTimer > 6000) { speechTimer = t; setSpeech(state); }
  renderStrip(ctx, (cfg && cfg.avatar) || {}, state, t, cv.width, cv.height);
  requestAnimationFrame(loop);
}

async function init() {
  cfg = await chrome.storage.local.get(null);
  $("#charName").textContent = $("#tagName").textContent = cfg.name || "Bé Na";
  updateStats();
  await applyWindow();
  requestAnimationFrame(loop);
}

/* ---------------- cập nhật từ background ---------------- */
chrome.storage.onChanged.addListener((changes) => {
  if (!cfg) return;
  for (const k in changes) cfg[k] = changes[k].newValue;
  if (changes.name || changes.avatar) {
    $("#charName").textContent = $("#tagName").textContent = cfg.name || "Bé Na";
  }
  if (changes.workMinutesToday || changes.meetingMinutesToday || changes.salaryDay) {
    updateStats();
    if (currentState) updateMeters();
  }
  // changes.state: vòng lặp tự nhận ở frame kế tiếp
});

/* ---------------- tương tác ---------------- */
$("#stripWrap").addEventListener("click", () => { expanded = !expanded; applyWindow(); });

$("#editBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ configured: false });
  chrome.runtime.sendMessage("open-creator");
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
