// Tự định vị cửa sổ: đậu sát đáy màn hình (ngay trên taskbar),
// hoặc phóng to dạng dọc khi đang ở màn tạo nhân vật.
async function dockWindow() {
  const { configured } = await chrome.storage.local.get({ configured: false });
  const win = await chrome.windows.getCurrent();

  if (!configured) {
    // Màn tạo nhân vật: cửa sổ dọc, giữa màn hình
    const W = 380, H = 580;
    await chrome.windows.update(win.id, {
      width: W, height: H,
      left: Math.round((screen.availWidth - W) / 2),
      top: Math.round((screen.availHeight - H) / 2)
    });
    document.body.classList.add("creator-mode");
    document.body.classList.remove("bar-mode");
  } else {
    // Thanh ngang: đáy màn hình, chính giữa.
    // screen.availHeight đã TRỪ sẵn taskbar → top = availHeight - cao là đậu ngay trên taskbar
    const W = 660, H = 150;
    await chrome.windows.update(win.id, {
      width: W, height: H,
      left: Math.round((screen.availWidth - W) / 2),
      top: Math.round((screen.availHeight - H) / 2)
    });
    document.body.classList.add("bar-mode");
    document.body.classList.remove("creator-mode");
  }
}

dockWindow();
// Tạo nhân vật xong (configured đổi) → tự co lại thành thanh
chrome.storage.onChanged.addListener((ch) => {
  if (ch.configured) dockWindow();
});