// Cửa sổ tạo nhân vật: dọc, giữa màn hình.
// (Thanh ngang tự quản lý kích thước trong bar.js — không liên quan file này.)
async function dockWindow() {
  const win = await chrome.windows.getCurrent();
  const W = 400, H = 680;
  await chrome.windows.update(win.id, {
    width: W, height: H,
    left: Math.round((screen.availWidth - W) / 2),
    top: Math.round((screen.availHeight - H) / 2)
  });
  document.body.classList.add("creator-mode");
}
dockWindow();
