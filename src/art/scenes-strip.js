/* ================= DẢI TASKBAR — SIDE-VIEW ================= */
const STRIP_W = 440, STRIP_H = 70;
const STRIP_FLOOR = 56;           // y mặt sàn
const CC = 205;                   // x nhân vật (giữa dải)
const CHY = STRIP_FLOOR - 36;     // y nhân vật (sprite cao 36)

// Sàn gạch + viền sáng đáy (vibe "sân khấu" như Task Bar Hero)
function stripGround(ctx, night) {
  for (let x = 0; x < STRIP_W; x += 8)
    px(ctx, x, STRIP_FLOOR, 8, 10, (x / 8) % 2 ? (night ? "#232032" : "#2E2A45") : (night ? "#1C1A2B" : "#282440"));
  px(ctx, 0, STRIP_FLOOR, STRIP_W, 1, "#3E3A58");
  px(ctx, 0, 66, STRIP_W, 4, night ? "#7D5BC4" : "#E0A23C");
}

// Đồ văn phòng lặp lại dọc dải: cửa sổ, kệ sách, chậu cây
function stripProps(ctx, night) {
  for (let gx = 10; gx < STRIP_W; gx += 150) {
    px(ctx, gx, 12, 26, 18, night ? "#1A2238" : "#9ED4E8");          // cửa sổ
    px(ctx, gx - 1, 11, 28, 1, "#3E3A58"); px(ctx, gx - 1, 30, 28, 1, "#3E3A58");
    if (night) px(ctx, gx + 16, 15, 5, 5, "#F4EBC3");                 // trăng
    const sx = gx + 60;                                               // kệ sách
    px(ctx, sx, 32, 22, 24, "#4E3A2C");
    px(ctx, sx + 2, 34, 4, 8, "#B5382F"); px(ctx, sx + 7, 34, 4, 8, "#3E8E7E");
    px(ctx, sx + 12, 34, 4, 8, "#E0A23C");
    px(ctx, sx + 2, 46, 6, 8, "#4F6BD8"); px(ctx, sx + 9, 46, 4, 8, "#7D5BC4");
    const p0 = gx + 110;                                              // chậu cây
    px(ctx, p0, 48, 10, 8, "#C8584E");
    px(ctx, p0 + 2, 38, 3, 10, "#3E7A4E"); px(ctx, p0 + 5, 36, 3, 12, "#4E9B6F");
  }
}

function renderStrip(ctx, av, state, t) {
  ctx.clearRect(0, 0, STRIP_W, STRIP_H);
  const f = Math.floor(t / 280);
  const night = state === "overtime";

  if (state === "home") {                                 // phố đêm cuộn ngang
    px(ctx, 0, 0, STRIP_W, STRIP_H, "#14121F");
    const off = Math.floor(t / 30) % 80;
    for (let i = -1; i < 7; i++) {
      const bx = i * 80 - off;
      px(ctx, bx, 22, 50, 34, "#232746");
      px(ctx, bx + 6, 28, 7, 7, "#F2C14E"); px(ctx, bx + 22, 40, 7, 7, "#F2C14E");
    }
    stripGround(ctx, true);
    drawChar(ctx, av, f % 2 ? BODY_WALK1 : BODY_WALK2, "happy", CC, CHY, 2.0);
    return;
  }
  if (state === "off") {
    px(ctx, 0, 0, STRIP_W, STRIP_H, "#14121F");
    stripGround(ctx, true);
    ctx.fillStyle = "#4C556B"; ctx.font = "10px monospace"; ctx.textAlign = "center";
    ctx.fillText("z Z z . . .", CC + 12, 30); ctx.textAlign = "left";
    return;
  }

  px(ctx, 0, 0, STRIP_W, STRIP_H, night ? "#14121F" : "#1B1830");
  stripProps(ctx, night);
  stripGround(ctx, night);

  switch (state) {
    case "working": case "overtime": {
      // bàn đứng + laptop bên phải nhân vật
      px(ctx, CC + 16, 34, 24, 3, "#9C6239");
      px(ctx, CC + 18, 37, 3, 19, "#7A4C2B"); px(ctx, CC + 35, 37, 3, 19, "#7A4C2B");
      px(ctx, CC + 20, 24, 16, 10, "#3A4152");
      px(ctx, CC + 22, 26, 12, 6, night ? "#F4EBC3" : "#9ED4E8");
      px(ctx, CC + 23, 27, 5 + (f % 2) * 4, 1, "#3E8E7E");
      drawChar(ctx, av, f % 2 ? BODY_TYPE1 : BODY_TYPE2, night ? "tired" : "focus", CC, CHY, 2.0);
      if (night && f % 4 >= 2) {
        ctx.fillStyle = "#8B93AD"; ctx.font = "8px monospace";
        ctx.fillText("z", CC + 28, 14); ctx.fillText("Z", CC + 34, 8);
      }
      break;
    }
    case "meeting": {
      px(ctx, CC + 22, 14, 36, 24, "#FFFFFF");            // màn chiếu
      px(ctx, CC + 21, 13, 38, 1, "#3E3A58"); px(ctx, CC + 21, 38, 38, 1, "#3E3A58");
      [5, 9, 7, f % 2 ? 13 : 8].forEach((h, i) =>
        px(ctx, CC + 25 + i * 8, 36 - h, 5, h, i === 3 ? "#B5382F" : "#3E8E7E"));
      drawChar(ctx, av, BODY_STAND, "focus", CC, CHY, 2.0);
      px(ctx, CC + 3, CHY - 1, 18, 2, "#3A4152");          // tai nghe
      px(ctx, CC + 1, CHY + 8, 4, 8, "#241F1C"); px(ctx, CC + 19, CHY + 8, 4, 8, "#241F1C");
      px(ctx, CC + 21, CHY + 15, 4, 2, "#3A4152"); px(ctx, CC + 24, CHY + 13, 2, 3, "#B5382F");
      break;
    }
    case "break": {
      px(ctx, CC + 26, 26, 12, 30, "#E8EDF2");             // máy nước
      px(ctx, CC + 28, 20, 8, 7, "#9ED4E8");
      drawChar(ctx, av, BODY_COFFEE, "happy", CC, CHY, 2.0);
      px(ctx, CC + 18, CHY + 14, 7, 7, "#FFFFFF"); px(ctx, CC + 25, CHY + 16, 2, 3, "#FFFFFF");
      if (f % 2) px(ctx, CC + 20, CHY + 8, 2, 4, "#C9D8D2");
      break;
    }
    case "slacking": {
      drawChar(ctx, av, BODY_PHONE, "sneaky", CC, CHY, 2.0);
      px(ctx, CC + 8, CHY + 20, 8, 12, "#241F1C");
      px(ctx, CC + 9, CHY + 21, 6, 10, "#F8C8DC");
      if (f % 2) px(ctx, CC + 10, CHY + 24, 4, 3, "#E0588A");
      break;
    }
    case "salary": {
      for (let i = 0; i < 16; i++) {                       // mưa xu dọc cả dải
        const cx = (i * 29 + 8) % STRIP_W;
        const cy = ((t / 14 + i * 37) % (STRIP_H + 20)) - 10;
        px(ctx, cx, cy, 4, 4, "#F2C14E"); px(ctx, cx + 1, cy + 1, 2, 2, "#FBE79B");
      }
      ctx.fillStyle = "#F2C14E"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
      ctx.fillText("★ LƯƠNG ĐÃ VỀ! ★", CC + 12, 12); ctx.textAlign = "left";
      drawChar(ctx, av, f % 2 ? BODY_DANCE1 : BODY_DANCE2, "happy", CC, CHY, 2.0);
      break;
    }
  }
}