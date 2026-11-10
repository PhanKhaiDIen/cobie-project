/* ===== QUẢN LÝ 2 CỬA SỔ: DẢI MỎNG + TRANG CHI TIẾT ===== */
let stripId = null, detailId = null;

async function openOrFocus(curId, url, w, h) {
  if (curId !== null) {
    try { await chrome.windows.update(curId, { focused: true }); return curId; }
    catch { /* đã bị đóng */ }
  }
  const win = await chrome.windows.create({ url, type: "popup", width: w, height: h, focused: true });
  return win.id;
}

// Click icon: chưa tạo nhân vật → mở trang chi tiết (có màn creator); rồi → mở dải
chrome.action.onClicked.addListener(async () => {
  const { configured } = await chrome.storage.local.get({ configured: false });
  if (!configured) detailId = await openOrFocus(detailId, "src/ui/detail.html", 400, 600);
  else stripId = await openOrFocus(stripId, "src/ui/bar.html", 1000, 96);
});

// Dải gửi tin khi bị click → mở trang chi tiết
chrome.runtime.onMessage.addListener((msg) => {
  if (msg === "open-detail") {
    (async () => { detailId = await openOrFocus(detailId, "src/ui/detail.html", 660, 150); })();
  }
});

chrome.windows.onRemoved.addListener((id) => {
  if (id === stripId) stripId = null;
  if (id === detailId) detailId = null;
});