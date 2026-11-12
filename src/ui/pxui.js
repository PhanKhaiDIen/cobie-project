// GIAO DIỆN PIXEL dùng chung (thanh, tạo nhân vật, cửa hàng, tổng kết, dashboard). Nạp TRONG <head>.
// 1) Phông Tiny5 chỉ sắc nét khi mỗi "pixel chữ" (= 1/8 cỡ chữ) bằng số NGUYÊN pixel thiết bị → tính
//    cỡ chữ + độ dày viền theo devicePixelRatio, ghi vào biến CSS --f1/--f2/--f3/--u (Windows 125% vẫn sắc).
// 2) Icon pixel 8×8 vẽ bằng SVG thay emoji: <i data-ic="cart"></i> hoặc pxIcon("cart") trong JS.
(function () {
  const dpr = window.devicePixelRatio || 1;
  const fit = (cssPx) => (Math.max(2, Math.round((cssPx * dpr) / 8)) * 8) / dpr;   // cỡ chữ sắc gần nhất
  const root = document.documentElement.style;
  root.setProperty("--f1", fit(12.8) + "px");                    // chữ thường
  root.setProperty("--f2", fit(20) + "px");                      // số liệu, tên
  root.setProperty("--f3", fit(28) + "px");                      // tiêu đề lớn
  root.setProperty("--u", Math.max(2, Math.round(dpr * 2.5)) / dpr + "px");   // 1 "gạch" viền khung
  root.setProperty("--p", 1 / dpr + "px");                       // đúng 1 pixel thiết bị

  // '#' = tô màu chữ hiện tại, '+' = tô màu nhấn (--ic2), '.' = trống
  const ICONS = {
    pencil: ["......##", ".....#+#", "....#+#.", "...#+#..", "..#+#...", ".###....", "##......", "#......."],
    cart:   ["#.......", "##......", ".#######", ".#+++++#", ".#+++++#", ".######.", "..#..#..", "..#..#.."],
    trophy: ["########", "#.####.#", "#.#++#.#", ".######.", "..####..", "...##...", "..####..", ".######."],
    flask:  ["..####..", "...##...", "...##...", "..#..#..", ".#....#.", "#++++++#", "#++++++#", ".######."],
    play:   ["#.......", "###.....", "#####...", "#######.", "#####...", "###.....", "#.......", "........"],
    down:   ["...##...", "...##...", "...##...", ".######.", "..####..", "...##...", "........", "########"],
    up:     ["########", "........", "...##...", "..####..", ".######.", "...##...", "...##...", "...##..."],
    copy:   ["#####...", "#...#...", "#.######", "#.#....#", "###.++.#", "..#....#", "..#.++.#", "..######"],
    plus:   ["...##...", "...##...", "...##...", "########", "########", "...##...", "...##...", "...##..."],
    save:   ["#######.", "#.+++.##", "#.+++..#", "#......#", "#.####.#", "#.#..#.#", "#.####.#", "########"],
    coin:   ["..####..", ".#++++#.", "#++##++#", "#+#++++#", "#++##++#", "#++++#+#", ".#++++#.", "..####.."],
    check:  ["........", ".......#", "......##", "#....##.", "##..##..", ".####...", "..##....", "........"],
    lock:   ["..####..", ".#....#.", ".#....#.", "########", "##++++##", "##+##+##", "##++++##", "########"],
    book:   ["######..", "#++++#..", "#+##+###", "#++++#+#", "#+##+#+#", "######+#", "..#++++#", "..######"],
    flame:  ["...#....", "...##...", "..#+#...", "..#++#.#", ".#+++#.#", "#++#++##", "#+###+#.", ".######."],
    x:      ["##....##", "###..###", ".######.", "..####..", "..####..", ".######.", "###..###", "##....##"],
    house:  ["...##...", "..####..", ".######.", "########", ".#++++#.", ".#+##+#.", ".#+##+#.", ".######."],
  };
  function pxIcon(name) {
    const rows = ICONS[name];
    if (!rows) return "";
    let a = "", b = "";
    rows.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === "#") a += `M${x} ${y}h1v1h-1z`;
      else if (c === "+") b += `M${x} ${y}h1v1h-1z`;
    }));
    return `<svg class="ic" viewBox="0 0 8 8" aria-hidden="true" shape-rendering="crispEdges">` +
           `<path d="${a}" fill="currentColor"/>${b ? `<path d="${b}" fill="var(--ic2, currentColor)" opacity=".55"/>` : ""}</svg>`;
  }
  window.pxIcon = pxIcon;
  const fill = () => document.querySelectorAll("i[data-ic]").forEach((el) => {
    if (!el.firstChild) el.innerHTML = pxIcon(el.dataset.ic);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill);
  else fill();
})();
