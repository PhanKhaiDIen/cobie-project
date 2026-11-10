/* ===== QUẢN LÝ CỬA SỔ: DẢI (kèm panel mở rộng) + MÀN TẠO NHÂN VẬT ===== */
let stripId = null, creatorId = null, dashId = null;

async function openOrFocus(curId, url, w, h) {
  if (curId !== null) {
    try { await chrome.windows.update(curId, { focused: true }); return curId; }
    catch { /* đã bị đóng */ }
  }
  const win = await chrome.windows.create({ url, type: "popup", width: w, height: h, focused: true });
  return win.id;
}

// Click icon: chưa tạo nhân vật → mở màn tạo; rồi → mở dải (panel mở rộng nằm trong dải)
chrome.action.onClicked.addListener(async () => {
  const { configured } = await chrome.storage.local.get({ configured: false });
  if (!configured) creatorId = await openOrFocus(creatorId, "src/ui/detail.html", 400, 700);
  else stripId = await openOrFocus(stripId, "src/ui/bar.html", 1000, 170);
});

// Nút ✎ trên panel của dải → mở màn tạo nhân vật
chrome.runtime.onMessage.addListener((msg) => {
  if (msg === "open-creator") {
    (async () => { creatorId = await openOrFocus(creatorId, "src/ui/detail.html", 400, 700); })();
  }
  if (msg === "open-dashboard") {
    (async () => { dashId = await openOrFocus(dashId, "src/dev/dashboard.html", 1240, 460); })();
  }
});

// Tạo nhân vật xong (configured bật) → tự mở/focus dải
chrome.storage.onChanged.addListener((ch) => {
  if (ch.configured && ch.configured.newValue === true) {
    (async () => { stripId = await openOrFocus(stripId, "src/ui/bar.html", 1000, 170); })();
  }
});

chrome.windows.onRemoved.addListener((id) => {
  if (id === stripId) stripId = null;
  if (id === creatorId) creatorId = null;
  if (id === dashId) dashId = null;
});
