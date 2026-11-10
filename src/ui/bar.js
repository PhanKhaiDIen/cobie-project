// Dải taskbar: dock đáy màn hình, render side-view, click → mở trang chi tiết
const cv = document.getElementById("stripCv");
const ctx = cv.getContext("2d");
ctx.imageSmoothingEnabled = false;

let cfg = null;

async function dockStrip() {
  const win = await chrome.windows.getCurrent();
  const W = Math.min(screen.availWidth - 60, 1160), H = 96;
  await chrome.windows.update(win.id, {
    width: W, height: H,
    left: Math.round((screen.availWidth - W) / 2),
    top: screen.availHeight - H          // đậu ngay trên taskbar
  });
}

async function init() {
  cfg = await chrome.storage.local.get(null);
  await dockStrip();
  document.getElementById("tagName").textContent = cfg.name || "Bé Na";
  requestAnimationFrame(loop);
}

function loop(t) {
  const state = (cfg && cfg.state) || "off";
  renderStrip(ctx, cfg.avatar, state, t);
  const info = STATE_LABELS[state] || STATE_LABELS.off;
  document.getElementById("tagState").textContent = info.pill;
  requestAnimationFrame(loop);
}

// trạng thái đổi ở background → dải tự cập nhật
chrome.storage.onChanged.addListener((changes) => {
  if (!cfg) return;
  for (const k in changes) cfg[k] = changes[k].newValue;
  if (changes.name) document.getElementById("tagName").textContent = cfg.name;
});

// click bất kỳ đâu trên dải → mở trang chi tiết
document.body.addEventListener("click", () => chrome.runtime.sendMessage("open-detail"));

init();