/* ===== QUẢN LÝ CỬA SỔ: DẢI (kèm panel mở rộng) + MÀN TẠO NHÂN VẬT + DASHBOARD =====
   KHÔNG nhớ id cửa sổ trong biến: service worker MV3 bị Chrome tắt sau ~30s rảnh → biến mất →
   lần sau tưởng chưa có cửa sổ và mở THÊM một thanh mới. Luôn tìm cửa sổ đang mở theo URL trang. */

const PAGES = {
  bar: { path: "src/ui/bar.html", w: 1000, h: 170 },
  creator: { path: "src/ui/detail.html", w: 400, h: 700 },
  dash: { path: "src/dev/dashboard.html", w: 1240, h: 460 },
  recap: { path: "src/ui/recap.html", w: 470, h: 860 },
};

// Có cửa sổ của trang này rồi → focus (và đóng bản trùng nếu lỡ có nhiều); chưa có → tạo mới
async function openOrFocus(key) {
  const p = PAGES[key];
  const url = chrome.runtime.getURL(p.path);
  const tabs = await chrome.tabs.query({ url });
  if (tabs.length) {
    const [keep, ...dupes] = tabs;
    for (const t of dupes) chrome.windows.remove(t.windowId).catch(() => {});
    await chrome.windows.update(keep.windowId, { focused: true }).catch(() => {});
    return;
  }
  await chrome.windows.create({ url, type: "popup", width: p.w, height: p.h, focused: true });
}

// Click icon: chưa tạo nhân vật → mở màn tạo; rồi → mở dải (panel mở rộng nằm trong dải)
chrome.action.onClicked.addListener(async () => {
  const { configured } = await chrome.storage.local.get({ configured: false });
  openOrFocus(configured ? "bar" : "creator");
});

// Nút ✎ trên panel của dải → mở màn tạo nhân vật; 🧪 → dashboard
chrome.runtime.onMessage.addListener((msg) => {
  if (msg === "open-creator") openOrFocus("creator");
  if (msg === "open-dashboard") openOrFocus("dash");
  if (msg === "open-recap") openOrFocus("recap");
});

// Tạo nhân vật LẦN ĐẦU xong (configured false → true) → tự mở dải.
// Sửa nhân vật khi dải đang mở: configured vẫn true nên không mở gì thêm — dải tự vẽ lại
// theo storage.onChanged(avatar); nếu có sự kiện thì openOrFocus cũng chỉ focus dải cũ.
chrome.storage.onChanged.addListener((ch) => {
  if (ch.configured && ch.configured.newValue === true) openOrFocus("bar");
});
