/* ================= DẢI TASKBAR — MỖI TRẠNG THÁI MỘT CẢNH RIÊNG (sprite 32×48) =================
   bar.js đặt canvas = 1/2 cửa sổ (STRIP_INNER 128 → canvas cao 64) và gọi
   renderStrip(ctx, av, state, t, W, H). Nhân vật 32×48 trên canvas (drawChar px=2).
   Sàn dày 10px: fy = H - 10; nhân vật đứng tại cy = fy - 48. */

/* ---------- đồng nghiệp NPC ---------- */
const NPC1 = { gender: 0, skin: 2, hair: 4, hairColor: 1, shirt: 0, outfit: 3, acc: -1 };  // nam spiky + hoodie
const NPC2 = { gender: 1, skin: 0, hair: 12, hairColor: 5, shirt: 3, outfit: 1, acc: 1 }; // nữ bob hồng + sơ mi + kính

/* ---------- helper chung ---------- */
function groundBand(ctx, W, H, a, b, line, accent) {
  const fy = H - 10;
  for (let x = 0; x < W; x += 10) px(ctx, x, fy, 10, 10, (x / 10) % 2 ? a : b);
  px(ctx, 0, fy, W, 1, line);
  px(ctx, 0, H - 2, W, 2, accent);
}
function spWindowP(ctx, x, y, night) {
  px(ctx, x - 1, y - 1, 36, 22, "#3E3A58");
  px(ctx, x, y, 34, 20, night ? "#1A2238" : "#9ED4E8");
  px(ctx, x + 16, y, 2, 20, "#3E3A58");
  px(ctx, x, y + 9, 34, 1, "#3E3A58");
  if (night) {
    px(ctx, x + 22, y + 3, 5, 5, "#F4EBC3");
    px(ctx, x + 5, y + 13, 1, 1, "#F4EBC3"); px(ctx, x + 11, y + 4, 1, 1, "#F4EBC3");
  } else {
    px(ctx, x + 4, y + 4, 9, 2, "#FFFFFF"); px(ctx, x + 9, y + 7, 8, 2, "#FFFFFF");
  }
}
function spPlant(ctx, x, fy) {
  px(ctx, x + 2, fy - 9, 13, 9, "#C8584E");
  px(ctx, x + 3, fy - 9, 11, 1, "#A23E36");
  px(ctx, x + 5, fy - 22, 4, 13, "#3E7A4E");
  px(ctx, x + 10, fy - 19, 4, 10, "#4E9B6F");
  px(ctx, x + 1, fy - 17, 4, 8, "#4E9B6F");
}
function spClock(ctx, x, y, f) {
  px(ctx, x - 1, y - 1, 13, 13, "#3E3A58");
  px(ctx, x, y, 11, 11, "#F5EFDD");
  px(ctx, x + 5, y + 2, 1, 4, "#1E1826");
  px(ctx, x + 6, y + 5, 3, 1, "#1E1826");
  if (f % 2) px(ctx, x + 5, y + 5, 1, 1, "#B5382F");
}
function spFicus(ctx, x, fy) {
  px(ctx, x + 4, fy - 10, 13, 10, "#8F5E31");
  px(ctx, x + 5, fy - 10, 11, 1, "#6B4425");
  px(ctx, x + 3, fy - 29, 15, 14, "#3E7A4E");
  px(ctx, x, fy - 25, 8, 8, "#4E9B6F"); px(ctx, x + 13, fy - 26, 8, 9, "#4E9B6F");
  px(ctx, x + 6, fy - 34, 9, 8, "#4E9B6F");
}

/* ================= LÀM VIỆC & TĂNG CA — văn phòng đèn vàng ấm (ngồi làm) ================= */
const WORK_DAY = {
  wall: "#3A3153", wallLn: "#453B63",
  wood: "#A9703E", woodLit: "#C98B52", woodDk: "#7A4C2B",
  crt: "#D9CBA8", crtDk: "#B8A888",
  floorA: "#C9A36B", floorB: "#B8905A", floorLn: "#8F6E42", accent: "#E0A23C",
};
const WORK_NIGHT = {
  wall: "#221C38", wallLn: "#2B2444",
  wood: "#6B4A33", woodLit: "#7E5B40", woodDk: "#4E3A2C",
  crt: "#8F897A", crtDk: "#726C5E",
  floorA: "#5C4A3E", floorB: "#4E3E33", floorLn: "#3A2E26", accent: "#7D5BC4",
};
function spBlindWin(ctx, x, y, P, lit) {
  px(ctx, x - 1, y - 1, 36, 24, P.woodDk);
  px(ctx, x, y, 34, 22, lit ? "#F5DFA6" : "#1A2238");
  for (let i = 3; i < 22; i += 4) px(ctx, x, y + i, 34, 1, lit ? "#E3C27E" : "#232C4A");
  if (!lit) px(ctx, x + 22, y + 4, 5, 5, "#F4EBC3");
}
function spBookshelfW(ctx, x, fy, P, night) {
  const books = night
    ? ["#6E2B26", "#2C5E52", "#3A4D8F", "#8F6B2E", "#55408A", "#7E423C", "#2C6A5E"]
    : ["#B5382F", "#3E8E7E", "#4F6BD8", "#E0A23C", "#7D5BC4", "#C8584E", "#4EC9A8"];
  px(ctx, x, fy - 48, 38, 48, P.wood);
  px(ctx, x, fy - 48, 38, 1, P.woodLit);
  [fy - 44, fy - 30, fy - 16].forEach((sy, si) => {
    px(ctx, x + 3, sy, 32, 11, P.woodDk);
    for (let b = 0; b < 8; b++) {
      const h = 6 + ((b + si) % 3);
      px(ctx, x + 4 + b * 4, sy + 11 - h, 3, h, books[(b + si) % books.length]);
    }
  });
}
function spSeatChair(ctx, x, fy) {            // ghế xoay nhìn nghiêng (x = toạ độ sprite)
  px(ctx, x - 2, fy - 34, 5, 23, "#2E2A3C");  // lưng tựa cao sau lưng
  px(ctx, x - 2, fy - 34, 5, 1, "#3E3A52");
  px(ctx, x + 2, fy - 12, 23, 3, "#2E2A3C");  // nệm
  px(ctx, x + 11, fy - 9, 4, 6, "#232035");   // trụ
  px(ctx, x + 3, fy - 4, 21, 2, "#232035");   // chân sao
  px(ctx, x + 2, fy - 3, 4, 3, "#1E1826"); px(ctx, x + 21, fy - 3, 4, 3, "#1E1826");
}
function spDeskLamp(ctx, x, deskTop, on) {
  px(ctx, x + 3, deskTop - 10, 2, 10, "#8A6510");
  px(ctx, x, deskTop - 14, 8, 5, "#E0A23C");
  px(ctx, x + 1, deskTop - 9, 6, 1, on ? "#FFE9A8" : "#B87E24");
  if (on) dither(ctx, x - 6, deskTop - 11, 20, 14, "#FFE9A8", 2);
}
function spWarmDesk(ctx, x, fy, P, on, f, lampOn) {
  px(ctx, x, fy - 26, 42, 4, P.wood);
  px(ctx, x, fy - 26, 42, 1, P.woodLit);
  px(ctx, x + 2, fy - 22, 4, 22, P.woodDk); px(ctx, x + 36, fy - 22, 4, 22, P.woodDk);
  px(ctx, x + 6, fy - 44, 22, 17, P.crt);
  px(ctx, x + 7, fy - 45, 20, 1, P.crt);
  px(ctx, x + 8, fy - 42, 18, 12, on ? "#142015" : "#10141A");
  if (on) {
    px(ctx, x + 10, fy - 40, 7 + (f % 2) * 5, 1, "#4EC96A");
    px(ctx, x + 10, fy - 37, 12 - (f % 2) * 4, 1, "#4EC96A");
    px(ctx, x + 10, fy - 34, 8, 1, "#2E7A42");
    px(ctx, x + 10 + (f % 2) * 8, fy - 32, 3, 1, "#4EC96A");
  }
  px(ctx, x + 12, fy - 27, 10, 1, P.crtDk);
  px(ctx, x + 2, fy - 28, 10, 2, P.crtDk);              // bàn phím
  spDeskLamp(ctx, x + 32, fy - 26, lampOn);
}
function officeWarm(ctx, av, f, W, H, night) {
  const P = night ? WORK_NIGHT : WORK_DAY;
  const fy = H - 10, cy = fy - 48;
  px(ctx, 0, 0, W, H, P.wall);
  px(ctx, 0, 17, W, 1, P.wallLn);
  const w1 = (W * 0.085) | 0, w2 = (W * 0.50) | 0;
  spBlindWin(ctx, w1, 4, P, !night);
  spBlindWin(ctx, w2, 4, P, !night);
  spClock(ctx, (W * 0.70) | 0, 5, f);
  const wb = (W * 0.73) | 0;                            // bảng trắng biểu đồ
  px(ctx, wb - 1, 4, 42, 24, "#9AA2B5");
  px(ctx, wb, 5, 40, 22, night ? "#C9C4D4" : "#F5F7FA");
  [6, 11, 9, 14].forEach((h, i) => px(ctx, wb + 4 + i * 5, 25 - h, 3, h, "#3E8E7E"));
  px(ctx, wb + 26, 9, 6, 6, "#E0A23C"); px(ctx, wb + 28, 11, 4, 4, night ? "#C9C4D4" : "#F5F7FA");
  px(ctx, wb + 25, 21, 13, 1, "#B5382F"); px(ctx, wb + 29, 17, 5, 1, "#B5382F");
  groundBand(ctx, W, H, P.floorA, P.floorB, P.floorLn, P.accent);
  if (!night) {
    dither(ctx, w1 - 2, 27, 40, fy - 27, "#F2D49B", 3);
    dither(ctx, w2 - 2, 27, 40, fy - 27, "#F2D49B", 3);
  }
  spBookshelfW(ctx, 4, fy, P, night);
  spBookshelfW(ctx, (W * 0.845) | 0, fy, P, night);
  if (W > 520) spFicus(ctx, (W * 0.945) | 0, fy);

  // --- 3 trạm làm việc: NPC — MÌNH — NPC (đêm: chỉ còn mình) ---
  const s1 = (W * 0.14) | 0, s2 = (W * 0.35) | 0, s3 = (W * 0.57) | 0;
  spSeatChair(ctx, s1, fy);
  if (!night) drawChar(ctx, NPC1, (f + 1) % 2 ? BODY_SIT1 : BODY_SIT2, "focus", s1, cy, 2.0);
  spWarmDesk(ctx, s1 + 30, fy, P, !night, f + 1, !night);
  spSeatChair(ctx, s3, fy);
  if (!night) drawChar(ctx, NPC2, f % 2 ? BODY_SIT2 : BODY_SIT1, "focus", s3, cy, 2.0);
  spWarmDesk(ctx, s3 + 30, fy, P, !night, f, !night);
  spSeatChair(ctx, s2, fy);
  drawChar(ctx, av, f % 2 ? BODY_SIT1 : BODY_SIT2, night ? "tired" : "focus", s2, cy, 2.0);
  spWarmDesk(ctx, s2 + 30, fy, P, true, f, true);

  if (night) {
    [0, 9].forEach((dx, i) => px(ctx, s2 - 16 + dx, fy - 8 + (i % 2), 6, 8, "#B5AE9C"));
    if (f % 4 >= 2) {
      ctx.fillStyle = "#8B93AD"; ctx.font = "8px monospace";
      ctx.fillText("z", s2 + 34, 12); ctx.fillText("Z", s2 + 40, 6);
    }
  }
}
function sceneWork(ctx, av, f, W, H) { officeWarm(ctx, av, f, W, H, false); }
function sceneOT(ctx, av, f, W, H) { officeWarm(ctx, av, f, W, H, true); }

/* ================= HỌP — phòng họp bàn dài ================= */
function sceneMeet(ctx, av, f, W, H) {
  const fy = H - 10, cy = fy - 48;
  px(ctx, 0, 0, W, H, "#2A2340");
  for (let x = 8, k = 0; x < W - 56; x += 68, k++) {       // rèm lá dọc
    px(ctx, x, 3, 50, 32, "#343052");
    for (let i = 0; i < 50; i += 6) px(ctx, x + i, 3, 1, 32, "#2A2744");
    px(ctx, x, 2, 50, 1, "#3E3A58");
  }
  px(ctx, 12, 7, 36, 14, "#8C2A24");                        // biển ON AIR
  px(ctx, 16, 11, 28, 6, f % 2 ? "#E0588A" : "#B5382F");
  groundBand(ctx, W, H, "#24323B", "#1F2B33", "#31424E", "#3E8E7E");

  // đồng nghiệp ngồi sau bàn dài (bàn có mặt trước che chân)
  const t0 = (W * 0.10) | 0, t1 = (W * 0.54) | 0;
  drawChar(ctx, NPC1, BODY_STAND, "focus", (W * 0.16) | 0, cy + 8, 2.0);
  drawChar(ctx, NPC2, BODY_STAND, f % 4 >= 2 ? "happy" : "focus", (W * 0.33) | 0, cy + 8, 2.0);
  px(ctx, t0, fy - 22, t1 - t0, 4, "#9C6239");              // mặt bàn
  px(ctx, t0, fy - 22, t1 - t0, 1, "#C98B52");
  px(ctx, t0 + 2, fy - 18, t1 - t0 - 4, 18, "#7A4C2B");     // tấm chắn trước
  for (let x = t0 + 16; x < t1 - 28; x += 84) {             // laptop + ly
    px(ctx, x, fy - 29, 12, 7, "#3A4152"); px(ctx, x + 1, fy - 28, 10, 5, "#9ED4E8");
    px(ctx, x + 19, fy - 27, 5, 5, "#F5EFDD");
  }

  // màn chiếu + người trình bày
  const sx = (W * 0.62) | 0;
  px(ctx, sx - 2, 4, 60, 38, "#3E3A58");
  px(ctx, sx, 6, 56, 34, "#FFFFFF");
  [9, 16, 12, f % 2 ? 24 : 15].forEach((h, i) =>
    px(ctx, sx + 6 + i * 13, 36 - h, 9, h, i === 3 ? "#B5382F" : "#3E8E7E"));
  const pxr = (W * 0.52) | 0;
  drawChar(ctx, av, BODY_STAND, "focus", pxr, cy, 2.0);
  px(ctx, pxr + 29, cy + 31, 12, 2, "#E0A23C");             // que chỉ
  px(ctx, pxr + 41, cy + 30, 3, 3, "#B5382F");
}

/* ================= GIẢI LAO — pantry ================= */
function sceneBreakRoom(ctx, av, f, W, H) {
  const fy = H - 10, cy = fy - 48, cx = (W / 2 - 18) | 0;
  px(ctx, 0, 0, W, H, "#332B3E");
  for (let y = 26; y < fy; y += 5)                          // gạch ốp
    for (let x = (y / 5) % 2 ? 0 : 5; x < W; x += 10)
      px(ctx, x, y, 5, 5, "#3E3550");
  px(ctx, 0, 25, W, 1, "#4A4160");
  groundBand(ctx, W, H, "#44405E", "#3A3652", "#55506E", "#E0A23C");

  // quầy bếp trái
  const q0 = (W * 0.06) | 0, qw = (W * 0.27) | 0;
  px(ctx, q0, fy - 24, qw, 4, "#9C6239");
  px(ctx, q0, fy - 24, qw, 1, "#C98B52");
  px(ctx, q0, fy - 20, qw, 20, "#7A4C2B");
  for (let x = q0 + 5; x < q0 + qw - 14; x += 18) px(ctx, x, fy - 15, 12, 11, "#8F5E31");
  px(ctx, q0 + 5, fy - 46, 18, 22, "#B5382F");              // máy cà phê
  px(ctx, q0 + 8, fy - 42, 12, 7, "#1E1826");
  px(ctx, q0 + 11, fy - 32, 6, 4, "#F5EFDD");
  if (f % 2) px(ctx, q0 + 13, fy - 36, 1, 4, "#6B4A33");
  px(ctx, q0 + 30, fy - 34, 13, 10, "#C9D2DC");             // ấm nước
  [0, 9, 18].forEach((dx) => px(ctx, q0 + 50 + dx, fy - 32, 6, 8, "#F2C14E")); // ly trên quầy

  // tủ lạnh + cây nước + bàn donut
  const fx = (W * 0.40) | 0;
  px(ctx, fx, fy - 42, 20, 42, "#C9D2DC");
  px(ctx, fx, fy - 26, 20, 1, "#8B93AD");
  px(ctx, fx + 15, fy - 38, 2, 8, "#8B93AD");
  px(ctx, fx + 4, fy - 39, 4, 4, "#E0588A"); px(ctx, fx + 10, fy - 34, 4, 4, "#4EC9A8");
  const wx = (W * 0.67) | 0;
  px(ctx, wx, fy - 30, 15, 30, "#E8EDF2");                  // cây nước
  px(ctx, wx + 2, fy - 39, 11, 9, "#9ED4E8");
  if (f % 4 === 0) px(ctx, wx + 5, fy - 37, 3, 3, "#E8F6FB");
  const bx = (W * 0.82) | 0;
  px(ctx, bx, fy - 20, 32, 3, "#9C6239"); px(ctx, bx + 14, fy - 17, 5, 17, "#7A4C2B");
  px(ctx, bx + 9, fy - 26, 11, 5, "#F2C14E"); px(ctx, bx + 13, fy - 24, 3, 2, "#B5382F"); // donut

  drawChar(ctx, av, BODY_COFFEE, "happy", cx, cy, 2.0);
  px(ctx, cx + 24, cy + 20, 8, 8, "#FFFFFF"); px(ctx, cx + 32, cy + 22, 3, 4, "#FFFFFF");
  if (f % 2) { px(ctx, cx + 25, cy + 14, 2, 4, "#C9D8D2"); px(ctx, cx + 29, cy + 10, 2, 4, "#C9D8D2"); }
  else px(ctx, cx + 27, cy + 12, 2, 4, "#C9D8D2");
}

/* ================= LƯỚT MẠNG — góc chill ================= */
function sceneChill(ctx, av, f, W, H) {
  const fy = H - 10, cy = fy - 48, cx = (W / 2 - 16) | 0;
  px(ctx, 0, 0, W, H, "#2E2540");
  px(ctx, 0, 6, W, 1, "#1E1826");                           // dây đèn
  const bulbs = ["#E0588A", "#F2C14E", "#4EC9A8", "#4F6BD8"];
  for (let x = 8, k = 0; x < W; x += 15, k++)
    px(ctx, x, 7, 3, 4, (k + f) % 4 === 0 ? "#FFF3D6" : bulbs[k % 4]);
  px(ctx, (W * 0.38) | 0, 15, 42, 15, "#1E1826");           // biển neon CHILL
  px(ctx, (W * 0.38 + 4) | 0, 19, 34, 7, f % 2 ? "#E0588A" : "#B04468");
  groundBand(ctx, W, H, "#35284A", "#2D2240", "#453358", "#E0588A");

  // sofa trái
  const sx = (W * 0.10) | 0;
  px(ctx, sx, fy - 26, 8, 21, "#2C6A5E");
  px(ctx, sx + 50, fy - 26, 8, 21, "#2C6A5E");
  px(ctx, sx + 5, fy - 29, 48, 13, "#3E8E7E");
  px(ctx, sx + 5, fy - 16, 48, 11, "#2C6A5E");
  px(ctx, sx + 10, fy - 25, 13, 8, "#F2C14E");              // gối
  px(ctx, cx - 22, fy - 3, 76, 3, "#4A3458"); px(ctx, cx - 15, fy - 5, 62, 2, "#4A3458"); // thảm
  // máy bán nước
  const vx = (W * 0.76) | 0;
  px(ctx, vx, fy - 44, 26, 44, "#4F6BD8");
  px(ctx, vx + 3, fy - 40, 15, 26, "#1A2238");
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    px(ctx, vx + 4 + c * 5, fy - 38 + r * 6, 4, 5, ["#E0588A", "#F2C14E", "#4EC9A8"][(r + c) % 3]);
  px(ctx, vx + 20, fy - 38, 4, 9, "#9ED4E8");
  dither(ctx, vx - 5, fy - 38, 36, 30, "#AFC6FF", 2);
  if ((W * 0.60) | 0 > sx + 70) spFicus(ctx, (W * 0.60) | 0, fy);

  drawChar(ctx, av, BODY_PHONE, "sneaky", cx, cy, 2.0);
  px(ctx, cx + 11, cy + 27, 10, 14, "#241F1C");             // điện thoại
  px(ctx, cx + 12, cy + 28, 8, 12, "#F8C8DC");
  if (f % 2) px(ctx, cx + 13, cy + 31, 6, 4, "#E0588A");
}

/* ================= NGÀY LƯƠNG — sân khấu ăn mừng ================= */
function sceneSalaryDay(ctx, av, f, t, W, H) {
  const fy = H - 10, cy = fy - 48, cx = (W / 2 - 16) | 0;
  px(ctx, 0, 0, W, H, "#1B1830");
  const flags = ["#E0588A", "#F2C14E", "#4EC9A8", "#4F6BD8"];
  px(ctx, 0, 2, W, 1, "#3E3A58");
  for (let x = 5, k = 0; x < W; x += 20, k++) {
    const c = flags[k % 4];
    px(ctx, x, 3, 9, 4, c); px(ctx, x + 1, 7, 7, 2, c); px(ctx, x + 2, 9, 5, 2, c); px(ctx, x + 3, 11, 3, 1, c);
  }
  dither(ctx, cx - 30, 13, 92, fy - 13, "#F5E3C0", 2);      // đèn rọi
  groundBand(ctx, W, H, "#2E2A45", "#282440", "#3E3A58", "#F2C14E");
  for (let i = 0; i < Math.ceil(W / 24); i++) {             // mưa xu
    const mx = (i * 29 + 8) % W;
    const my = ((t / 13 + i * 37) % (H + 24)) - 12;
    px(ctx, mx, my, 5, 5, "#F2C14E"); px(ctx, mx + 1, my + 1, 3, 3, "#FBE79B");
  }
  for (let i = 0; i < Math.ceil(W / 36); i++) {             // confetti
    const mx = (i * 53 + 21) % W;
    const my = ((t / 9 + i * 61) % (H + 12)) - 6;
    px(ctx, mx, my, 2, 3, flags[i % 4]);
  }
  px(ctx, (W / 2 - 70) | 0, 14, 140, 15, "#B5382F");        // băng rôn
  px(ctx, (W / 2 - 75) | 0, 13, 5, 17, "#8C2A24"); px(ctx, (W / 2 + 70) | 0, 13, 5, 17, "#8C2A24");
  ctx.fillStyle = "#FFF3D6"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
  ctx.fillText("★ LƯƠNG ĐÃ VỀ! ★", W / 2, 25); ctx.textAlign = "left";
  px(ctx, cx + 42, fy - 18, 20, 18, "#E6B84C");             // bao tiền
  px(ctx, cx + 47, fy - 23, 10, 5, "#C9972F");
  ctx.fillStyle = "#8A6510"; ctx.font = "bold 11px monospace"; ctx.fillText("₫", cx + 48, fy - 5);
  drawChar(ctx, av, f % 2 ? BODY_DANCE1 : BODY_DANCE2, "happy", cx, cy, 2.0);
}

/* ================= VỀ NHÀ — phố đêm cuộn ================= */
function sceneStreet(ctx, av, t, f, W, H) {
  const fy = H - 10, cy = fy - 48;
  px(ctx, 0, 0, W, H, "#14121F");
  for (let i = 0; i < Math.ceil(W / 60); i++)
    px(ctx, (i * 61 + 17) % W, (i * 13) % 20 + 2, 1, 1, "#F4EBC3");
  px(ctx, W - 52, 5, 10, 10, "#F4EBC3"); px(ctx, W - 48, 7, 6, 6, "#14121F");
  const off = Math.floor(t / 28) % 100;
  for (let i = -1; i <= Math.ceil(W / 100); i++) {
    const bx = i * 100 - off, tall = (i % 2 + 2) % 2;
    px(ctx, bx, 16 - tall * 5, 62, fy - 16 + tall * 5, "#232746");
    for (let wy = 0; wy < 3 + tall; wy++)
      for (let wx = 0; wx < 2; wx++)
        px(ctx, bx + 10 + wx * 30, 23 + wy * 11 - tall * 5, 9, 6,
           (i + wx + wy) % 3 ? "#F2C14E" : "#2C3154");
    px(ctx, bx + 70, fy - 28, 18, 28, "#1C2038");
    px(ctx, bx + 75, fy - 22, 8, 6, "#F2C14E");
  }
  groundBand(ctx, W, H, "#232032", "#1C1A2B", "#2E2A45", "#4F6BD8");
  [0.22, 0.78].forEach((p) => {
    const lx = (W * p) | 0;
    px(ctx, lx, fy - 36, 3, 36, "#3A4152");
    px(ctx, lx - 4, fy - 41, 11, 5, "#F2C14E");
    dither(ctx, lx - 7, fy - 35, 17, 16, "#F5E3C0", 2);
  });
  drawChar(ctx, av, f % 2 ? BODY_WALK1 : BODY_WALK2, "happy", (W / 2 - 16) | 0, cy, 2.0);
}

/* ================= NGỦ — phòng ngủ ================= */
function sceneSleep(ctx, f, W, H) {
  const fy = H - 10;
  px(ctx, 0, 0, W, H, "#120F20");
  spWindowP(ctx, (W * 0.74) | 0, 6, true);
  for (let i = 0; i < 4; i++) px(ctx, (i * 97 + 30) % W, (i * 11) % 15 + 4, 1, 1, "#4A4160");
  groundBand(ctx, W, H, "#231B2E", "#1D1626", "#30253E", "#4F6BD8");

  const bx = (W / 2 - 44) | 0;
  px(ctx, bx, fy - 32, 5, 32, "#4E3A2C");                   // đầu giường
  px(ctx, bx + 1, fy - 29, 3, 13, "#6B4F39");
  px(ctx, bx + 5, fy - 16, 74, 9, "#C9C4D4");               // nệm
  px(ctx, bx + 79, fy - 13, 5, 13, "#4E3A2C");              // chân giường
  px(ctx, bx, fy - 7, 5, 7, "#4E3A2C");
  px(ctx, bx + 7, fy - 20, 15, 7, "#FFFFFF");               // gối
  px(ctx, bx + 24, fy - 21, 52, 12, "#4F6BD8");             // chăn
  px(ctx, bx + 24, fy - 21, 52, 3, "#3A50A8");
  px(ctx, bx + 32, fy - 26, 13, 7, "#D6A87E");              // đầu nhân vật
  px(ctx, bx + 32, fy - 28, 13, 4, "#241F1C");              // tóc
  px(ctx, bx + 62, fy - 27, 11, 6, "#E0A23C");              // mèo
  px(ctx, bx + 60, fy - 24, 3, 3, "#E0A23C"); px(ctx, bx + 70, fy - 30, 3, 3, "#E0A23C");
  px(ctx, bx - 26, fy - 18, 16, 18, "#4E3A2C"); px(ctx, bx - 23, fy - 15, 10, 5, "#3A2B20"); // tủ
  px(ctx, bx + 88, fy - 4, 8, 4, "#B5382F"); px(ctx, bx + 98, fy - 4, 8, 4, "#B5382F");     // dép
  ctx.fillStyle = "#4C556B"; ctx.font = "11px monospace"; ctx.textAlign = "center";
  const dots = [". . .", "z . .", "z Z .", "z Z z"][f % 4];
  ctx.fillText(dots, W / 2 + 4, fy - 36); ctx.textAlign = "left";
}

/* ================= DISPATCH ================= */
function renderStrip(ctx, av, state, t, W, H) {
  W = W | 0; H = H | 0;
  const f = Math.floor(t / 280);
  ctx.clearRect(0, 0, W, H);
  switch (state) {
    case "working":  sceneWork(ctx, av, f, W, H); break;
    case "overtime": sceneOT(ctx, av, f, W, H); break;
    case "meeting":  sceneMeet(ctx, av, f, W, H); break;
    case "break":    sceneBreakRoom(ctx, av, f, W, H); break;
    case "slacking": sceneChill(ctx, av, f, W, H); break;
    case "salary":   sceneSalaryDay(ctx, av, f, t, W, H); break;
    case "home":     sceneStreet(ctx, av, t, f, W, H); break;
    case "off":
    default:         sceneSleep(ctx, f, W, H); break;
  }
}
