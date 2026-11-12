/* ================= CÔNG TY KHÁC NHAU — VĂN PHÒNG RIÊNG KHI NHẢY VIỆC =================
   Lộ trình nhịp 2 tháng bước 3 (12/11/2026): lên Chủ tịch → nhảy việc (shop.js) → globalThis.CAREER.company.
   officeHigh (scenes-strip.js) gọi: companyPalette(P, night) đổi màu sàn / vách / bàn · companySets(sets) thay nội thất
   sau dãy bàn · companyLogo(ctx, wr, f) vẽ logo trên vách phải · COMPANY_UNIFORM đồng phục (renderStrip).
   "office" = văn phòng gốc, không đổi gì. Vẽ bằng code (px) — không dùng Codex. */

const companyId = () => (globalThis.CAREER && globalThis.CAREER.company) || "office";
const COMPANY_PAL = {
  startup: [
    { frame: "#1E1826", sill: "#3A2E40", wallR: "#2E2440", wallLn: "#3E3254", skirt: "#3A2E40",
      floorA: "#8C6A4A", floorB: "#7E5E40", floorLn: "#A07A56", accent: "#FF5C93",
      desk: "#E8E4DA", deskLit: "#FFFFFF", deskDk: "#B5B0A4", door: "#FF8FA8" },
    { frame: "#16121E", sill: "#2A2232", wallR: "#1E1830", wallLn: "#2A2240", skirt: "#241E2E",
      floorA: "#4A3828", floorB: "#423222", floorLn: "#5A4430", accent: "#FF5C93",
      desk: "#8A8680", deskLit: "#A09C94", deskDk: "#5E5A54", door: "#8C5068" },
  ],
  bank: [
    { frame: "#3A2E26", sill: "#6B5A48", wallR: "#5A4A3A", wallLn: "#6B5A48", skirt: "#4A3C30",
      floorA: "#D8D4CC", floorB: "#CCC8BE", floorLn: "#E8E4DA", accent: "#C9972F",
      desk: "#6B4A33", deskLit: "#8C6A4A", deskDk: "#4A3426", door: "#8C6A4A" },
    { frame: "#241C16", sill: "#3E3428", wallR: "#32281E", wallLn: "#3E3428", skirt: "#2A221A",
      floorA: "#6E6A64", floorB: "#64605A", floorLn: "#7A7670", accent: "#C9972F",
      desk: "#4A3426", deskLit: "#5E4432", deskDk: "#32241A", door: "#5E4432" },
  ],
};
function companyPalette(P, night) {
  const c = COMPANY_PAL[companyId()];
  return c ? { ...P, ...c[night ? 1 : 0] } : P;
}
// 5 nhóm đồ sau dãy bàn (giống SETS của officeDecor: [tên, bề rộng]); nhóm 2 / nhóm 4 vẫn nhường món ngày lễ
const COMPANY_SETS = {
  startup: [
    [["beanbag", 18], ["arcade", 16]],
    [["fridge", 14], ["bin", 9], ["palm", 20]],
    [["pingpong", 36], ["bin", 9]],
    [["kickscooter", 16], ["beanbag", 18]],
    [["arcade", 16], ["ficus", 21]],
  ],
  bank: [
    [["atm", 16], ["orchid", 10]],
    [["vault", 28], ["orchid", 10]],
    [["queue", 36], ["bin", 9]],
    [["cab", 20], ["flagstand", 10]],
    [["atm", 16], ["orchid", 10]],
  ],
};
function companySets(sets) {
  const c = COMPANY_SETS[companyId()];
  return c ? c.map((g) => g.map((it) => [...it])) : sets;
}
// đồ riêng của công ty (x = mép trái, đứng trên sàn fy)
const COMPANY_DRAW = {
  beanbag: (ctx, x, fy) => { px(ctx, x + 1, fy - 9, 16, 9, "#FF8A1F"); px(ctx, x + 3, fy - 12, 11, 4, "#FF8A1F"); px(ctx, x + 4, fy - 11, 6, 2, "#FFB060"); px(ctx, x + 1, fy - 2, 16, 2, "#C8601A"); },
  arcade: (ctx, x, fy, f) => { px(ctx, x, fy - 36, 16, 36, "#3A2E8C"); px(ctx, x + 2, fy - 32, 12, 9, "#1E1826"); px(ctx, x + 3, fy - 31, 10, 7, ["#3ECF7A", "#FF5C93", "#5AB8FF"][f % 3]); px(ctx, x + 1, fy - 22, 14, 3, "#5A4AB8"); px(ctx, x + 4, fy - 21, 2, 1, "#E0303A"); px(ctx, x + 9, fy - 21, 2, 1, "#FFD84A"); px(ctx, x, fy - 38, 16, 3, "#FF5C93"); },
  fridge: (ctx, x, fy) => { px(ctx, x, fy - 30, 14, 30, "#E8EDF2"); px(ctx, x + 1, fy - 29, 12, 26, "#9ED4E8"); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) px(ctx, x + 2 + c * 4, fy - 27 + r * 6, 2, 4, ["#FF5C93", "#3ECF7A", "#FFD84A"][(r + c) % 3]); },
  pingpong: (ctx, x, fy, f) => { px(ctx, x, fy - 14, 36, 3, "#2E7A4E"); px(ctx, x, fy - 14, 36, 1, "#3EA866"); px(ctx, x + 17, fy - 18, 2, 4, "#E8EDF2"); px(ctx, x + 3, fy - 11, 2, 11, "#3A3E50"); px(ctx, x + 31, fy - 11, 2, 11, "#3A3E50"); px(ctx, x + 6 + Math.abs((f % 12) - 6) * 4, fy - 19 - (f % 3), 2, 2, "#FFFFFF"); },
  kickscooter: (ctx, x, fy) => { px(ctx, x + 1, fy - 3, 3, 3, "#1E1826"); px(ctx, x + 12, fy - 3, 3, 3, "#1E1826"); px(ctx, x + 2, fy - 5, 12, 2, "#FF5C93"); px(ctx, x + 12, fy - 20, 2, 16, "#8A8FA0"); px(ctx, x + 9, fy - 21, 7, 2, "#1E1826"); },
  atm: (ctx, x, fy, f) => { px(ctx, x, fy - 34, 16, 34, "#2E3A55"); px(ctx, x, fy - 34, 16, 4, "#C9972F"); px(ctx, x + 3, fy - 27, 10, 7, f % 6 ? "#5AB8E8" : "#9ED4E8"); px(ctx, x + 3, fy - 17, 10, 4, "#1E263A"); for (let i = 0; i < 6; i++) px(ctx, x + 4 + (i % 3) * 3, fy - 16 + Math.floor(i / 3) * 2, 2, 1, "#B5BAC8"); px(ctx, x + 4, fy - 10, 8, 1, "#1E1826"); },
  orchid: (ctx, x, fy) => { px(ctx, x + 2, fy - 7, 6, 7, "#E8EDF2"); px(ctx, x + 4, fy - 20, 1, 13, "#3E7A4E"); [[0, -21], [5, -23], [2, -17], [6, -15]].forEach(([dx, dy]) => fFlower(ctx, x + dx, fy + dy, "#E0A0E8", "#FFD84A")); },
  vault: (ctx, x, fy, f) => { px(ctx, x, fy - 30, 28, 30, "#8A8FA0"); px(ctx, x + 1, fy - 29, 26, 28, "#6A7088"); px(ctx, x + 6, fy - 24, 16, 16, "#B5BAC8"); px(ctx, x + 8, fy - 22, 12, 12, "#8A8FA0"); const a = f % 4; px(ctx, x + 13, fy - 21 + (a === 1 ? 2 : 0), 2, a === 1 ? 8 : 10, "#C9972F"); px(ctx, x + 9 + (a === 2 ? 2 : 0), fy - 17, a === 2 ? 8 : 10, 2, "#C9972F"); px(ctx, x + 23, fy - 18, 2, 6, "#C9972F"); },
  queue: (ctx, x, fy) => { for (let i = 0; i < 3; i++) { const cx = x + i * 12; px(ctx, cx, fy - 9, 10, 3, "#4A3426"); px(ctx, cx, fy - 16, 2, 7, "#4A3426"); px(ctx, cx + 1, fy - 6, 1, 6, "#3A2B20"); px(ctx, cx + 8, fy - 6, 1, 6, "#3A2B20"); } px(ctx, x + 26, fy - 20, 10, 6, "#E0303A"); ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 5px monospace"; ctx.fillText("A12", x + 27, fy - 15); },
  flagstand: (ctx, x, fy, f) => { px(ctx, x + 4, fy - 34, 1, 34, "#C9C4D4"); px(ctx, x + 1, fy - 2, 7, 2, "#8A8FA0"); px(ctx, x + 5, fy - 33, 7, 5, "#C9972F"); px(ctx, x + 7, fy - 31, 3, 1, "#FFF3B0"); },
};
// logo công ty trên vách phải (giữa đồng hồ và biển lối thoát)
function companyLogo(ctx, wr, f) {
  const id = companyId();
  if (id === "office") return;
  const [bg, fg, txt] = id === "startup" ? ["#FF5C93", "#FFFFFF", "TÊN LỬA"] : ["#C9972F", "#2E2418", "KIM LONG"];
  px(ctx, wr + 3, 16, 42, 9, "#1E1826"); px(ctx, wr + 4, 17, 40, 7, bg);
  ctx.fillStyle = fg; ctx.font = "bold 6px monospace"; ctx.textAlign = "center"; ctx.fillText(txt, wr + 24, 23); ctx.textAlign = "left";
  if (id === "startup" && f % 6 === 0) px(ctx, wr + 4, 17, 40, 7, "rgba(255,255,255,0.25)");      // neon chớp
}
// đồng phục theo công ty (renderStrip đổi tạm áo của STAFF + mình như team building): ngân hàng = vest tối
const COMPANY_UNIFORM = { bank: { wear: 4, shirt: 6 } };
