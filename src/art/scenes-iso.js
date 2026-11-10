
/* ================= CẢNH VĂN PHÒNG — ISOMETRIC DIORAMA ================= */

const SCENE_W = 220, SCENE_H = 170;
const CX = 110;          // trục giữa phòng (góc tường)
const WALL_TOP = 14;     // y đỉnh góc tường
const WALL_H = 62;       // chiều cao tường
const HALF = 84;         // nửa bề rộng phòng
const FLOOR_TOP = WALL_TOP + WALL_H;   // góc trên của sàn
const VR = HALF / 2;                   // bán kính dọc hình thoi sàn


function drawWalls(ctx, P) {
  for (let x = CX - HALF; x <= CX + HALF; x++) {
    const top = WALL_TOP + Math.abs(CX - x) * 0.5;
    const col = Math.floor(x / 5) % 3 === 0 ? P.wallB : P.wallA; // vân gỗ
    px(ctx, x, top, 1, WALL_H, col);
    if (x % 5 === 0) px(ctx, x, top, 1, WALL_H, P.wallLine);     // khe ván
    px(ctx, x, top + WALL_H - 4, 1, 4, P.base);                  // chân tường
    px(ctx, x, top, 1, 1, P.wallLine);                           // viền đỉnh
  }
}

function drawFloor(ctx, P) {
  for (let dy = 0; dy <= VR * 2; dy++) {
    const hw = dy <= VR ? dy * 2 : (VR * 2 - dy) * 2;
    if (hw <= 0) continue;
    px(ctx, CX - hw, FLOOR_TOP + dy, hw * 2, 1, dy % 10 < 5 ? P.floorA : P.floorB);
    if (dy % 5 === 0) px(ctx, CX - hw, FLOOR_TOP + dy, hw * 2, 1, P.floorLine);
  }
  // thảm: hình thoi nhỏ, dùng lại đúng công thức trên
  const rcx = CX + 14, rty = FLOOR_TOP + 46, rvr = 13;
  for (let dy = 0; dy <= rvr * 2; dy++) {
    const hw = dy <= rvr ? dy * 2 : (rvr * 2 - dy) * 2;
    if (hw <= 0) continue;
    const edge = dy <= 2 || dy >= rvr * 2 - 2;
    px(ctx, rcx - hw, rty + dy, hw * 2, 1, edge ? P.rugC : (dy % 4 < 2 ? P.rugA : P.rugB));
  }
  px(ctx, rcx - 8, rty + rvr - 2, 16, 4, P.rugC); // hoạ tiết giữa thảm
}
function drawCorkboard(ctx, P) {
  for (let x = CX - HALF + 12; x <= CX - HALF + 46; x++) {
    const top = WALL_TOP + Math.abs(CX - x) * 0.5 + 8;
    px(ctx, x, top, 1, 26, P.cork);
    if (x === CX - HALF + 12 || x === CX - HALF + 46) px(ctx, x, top, 1, 26, P.corkDk);
    px(ctx, x, top, 1, 2, P.corkDk); px(ctx, x, top + 24, 1, 2, P.corkDk);
  }
  // 3 tờ giấy note ghim trên bảng
  [[16, 4, 8, 10], [28, 6, 7, 8], [38, 3, 8, 11]].forEach(([dx, dy, w, h]) => {
    const x0 = CX - HALF + dx;
    const top = WALL_TOP + Math.abs(CX - x0) * 0.5 + 10 + dy;
    px(ctx, x0, top, w, h, P.paper);
    px(ctx, x0 + 1, top + 2, w - 2, 1, "#B5382F");
    px(ctx, x0 + 1, top + 4, w - 3, 1, "#8B86A8");
    px(ctx, x0 + w / 2 - 1, top - 1, 2, 2, "#E0A23C"); // đinh ghim
  });
  const x1 = CX - HALF + 20;
  px(ctx, x1, WALL_TOP + Math.abs(CX - x1) * 0.5 + 38, 6, 6, "#F2C14E"); // note vàng lẻ
}

function drawWindow(ctx, P, night) {
  for (let x = CX + 38; x <= CX + 66; x++) {
    const top = WALL_TOP + Math.abs(CX - x) * 0.5 + 8;
    px(ctx, x, top, 1, 24, P.glass);
    if ((x - (CX + 38)) % 14 < 1 || x === CX + 66) px(ctx, x, top, 1, 24, P.wallLine);
    px(ctx, x, top + 11, 1, 2, P.wallLine); // song ngang
    px(ctx, x, top - 2, 1, 2, P.base);      // khung
    px(ctx, x, top + 24, 1, 2, P.base);
  }
  if (night) {
    const mx = CX + 50, mty = WALL_TOP + Math.abs(CX - mx) * 0.5 + 12;
    px(ctx, mx, mty, 6, 6, "#F4EBC3"); px(ctx, mx + 2, mty + 1, 4, 4, P.glass); // trăng
    px(ctx, CX + 42, mty + 10, 1, 1, "#F4EBC3"); px(ctx, CX + 60, mty + 4, 1, 1, "#F4EBC3");
  } else {
    dither(ctx, CX + 20, FLOOR_TOP + 10, 46, 26, "#F5E3C0", 2); // vệt nắng xuống sàn
  }
  for (let x = CX + 34; x <= CX + 37; x++)
    px(ctx, x, WALL_TOP + Math.abs(CX - x) * 0.5 + 6, 1, 30, P.curtain); // rèm trái
  for (let x = CX + 67; x <= CX + 70; x++)
    px(ctx, x, WALL_TOP + Math.abs(CX - x) * 0.5 + 6, 1, 30, P.curtain); // rèm phải
}

function drawLamp(ctx, P, on) {
  const lx = CX + 62, baseY = FLOOR_TOP + 56;
  px(ctx, lx - 5, baseY, 10, 3, P.lampDk);
  px(ctx, lx - 1, baseY - 34, 2, 34, P.lamp);
  px(ctx, lx - 1, baseY - 38, 8, 4, P.lamp);
  px(ctx, lx + 5, baseY - 36, 8, 7, P.lampDk);
  px(ctx, lx + 6, baseY - 30, 6, 2, on ? "#F2C14E" : P.lamp);
  if (on) dither(ctx, lx - 2, baseY - 28, 20, 26, "#F5E3C0", 2); // quầng sáng
}
// Hộp iso chuẩn 2:1. (cx, topY) = TÂM mặt trên; hw = nửa rộng; h = chiều cao.
// Mặt trái bám cạnh dưới-trái của hình thoi: tại cột i, y = topY + i*0.5
// Mặt phải bám cạnh dưới-phải: y = topY + vr - i*0.5
function isoBox(ctx, cx, topY, hw, h, cTop, cL, cR) {
  const vr = hw / 2;
  for (let i = 0; i <= hw; i++) px(ctx, cx - hw + i, topY + i * 0.5, 1, h, cL);
  for (let i = 0; i <= hw; i++) px(ctx, cx + i, topY + vr - i * 0.5, 1, h, cR);
  for (let dy = -vr; dy <= vr; dy++) {
    const hwx = (vr - Math.abs(dy)) * 2;
    if (hwx > 0) px(ctx, cx - hwx, topY + dy, hwx * 2, 1, cTop);
  }
}

const DESK = { cx: CX - 36, top: FLOOR_TOP + 22, hw: 26, h: 18 };

function drawDesk(ctx, P, screenOn, f) {
  const { cx: dcx, top: dty, hw, h } = DESK;
  isoBox(ctx, dcx, dty, hw, h, P.woodLit, P.woodDk, P.wood);
  px(ctx, dcx + 6, dty + 10, 14, 5, P.woodDk);        // ngăn kéo
  px(ctx, dcx + 16, dty + 12, 3, 1, "#E0A23C");       // tay nắm
  // máy tính retro: ĐÁY phải chạm mặt thoi → pcy = dty - cao - 3
  const pcw = 22, pch = 17;
  const pcx = dcx - pcw / 2 - 2, pcy = dty - pch - 3;
  px(ctx, pcx + 3, pcy + pch, pcw - 6, 3, P.pcDk);
  px(ctx, pcx, pcy, pcw, pch, P.pc);
  px(ctx, pcx + 2, pcy + 2, pcw - 4, pch - 6, screenOn ? P.screen : "#232035");
  if (screenOn) {
    px(ctx, pcx + 4, pcy + 4, 7 + (f % 2) * 5, 2, P.screenLit);   // "code chạy"
    px(ctx, pcx + 4, pcy + 8, 11 - (f % 2) * 4, 2, P.screenLit);
    px(ctx, pcx + 4, pcy + 11, 5, 1, "#F2C14E");
  }
  px(ctx, dcx + 2, dty + 2, 14, 3, P.pcDk);   // bàn phím
  px(ctx, dcx + 18, dty + 4, 4, 2, P.pcDk);   // chuột
  px(ctx, dcx - 18, dty + 1, 9, 6, P.paper);  // giấy tờ
  px(ctx, dcx - 17, dty + 3, 6, 1, "#B5382F");
}

function drawChair(ctx, P, cxx, topY) {
  px(ctx, cxx - 2, topY + 22, 4, 6, P.metal);
  px(ctx, cxx - 9, topY + 27, 18, 2, P.metal);
  px(ctx, cxx - 11, topY + 29, 4, 2, P.metal); px(ctx, cxx + 7, topY + 29, 4, 2, P.metal);
  px(ctx, cxx - 10, topY + 16, 20, 7, P.chair);
  px(ctx, cxx - 10, topY + 21, 20, 2, P.chairDk);
}
function drawChairBack(ctx, P, cxx, topY) {
  px(ctx, cxx - 9, topY - 14, 4, 30, P.chairDk);
  px(ctx, cxx - 12, topY - 20, 10, 12, P.chair);
}
function roomBase(ctx, P, night, opts = {}) {
  px(ctx, 0, 0, SCENE_W, SCENE_H, P.bg);
  drawWalls(ctx, P);
  drawCorkboard(ctx, P);
  drawWindow(ctx, P, night);
  drawFloor(ctx, P);
  drawLamp(ctx, P, !!opts.lampOn);
}

// nhân vật ngồi ghế; TRẢ VỀ toạ độ để neo đạo cụ (tai nghe, điện thoại) theo người
function seatedChar(ctx, av, body, mood, P) {
  const chX = CX + 2, chTop = FLOOR_TOP + 34;
  drawChairBack(ctx, P, chX - 4, chTop);
  drawChair(ctx, P, chX, chTop);
  const x = chX - 12, y = chTop - 20;
  drawChar(ctx, av, body, mood, x, y, 2.0);
  return { x, y }; // sprite 24×36: đầu y..y+18, ngực y+18..y+26
}

function sceneWorking(ctx, av, f, night) {
  const P = night ? PAL_NIGHT : PAL_DAY;
  roomBase(ctx, P, night, { lampOn: night });
  seatedChar(ctx, av, f % 2 ? BODY_TYPE1 : BODY_TYPE2, night ? "tired" : "focus", P);
  drawDesk(ctx, P, true, f);
}

function sceneOvertime(ctx, av, f) {
  const P = PAL_NIGHT;
  roomBase(ctx, P, true, { lampOn: true });
  seatedChar(ctx, av, f % 2 ? BODY_TYPE1 : BODY_TYPE2, "tired", P);
  drawDesk(ctx, P, true, f);
  [0, 8, 16].forEach((dx, i) => px(ctx, CX - 48 + dx, FLOOR_TOP + 50 - (i % 2) * 2, 5, 6, "#B5AE9C"));
  if (f % 4 >= 2) {
    ctx.fillStyle = "#8B93AD"; ctx.font = "8px monospace";
    ctx.fillText("z", CX + 26, FLOOR_TOP - 6); ctx.fillText("Z", CX + 32, FLOOR_TOP - 12);
  }
}

function sceneSlacking(ctx, av, f, night) {
  const P = night ? PAL_NIGHT : PAL_DAY;
  roomBase(ctx, P, night, { lampOn: night });
  const c = seatedChar(ctx, av, BODY_PHONE, "sneaky", P);
  drawDesk(ctx, P, false, f); // màn hình tắt 😏
  px(ctx, c.x + 8, c.y + 20, 8, 12, "#241F1C");       // điện thoại neo vào ngực
  px(ctx, c.x + 9, c.y + 21, 6, 10, "#F8C8DC");
  if (f % 2) px(ctx, c.x + 10, c.y + 24, 4, 3, "#E0588A");
}

function sceneMeeting(ctx, av, f, night) {
  const P = night ? PAL_NIGHT : PAL_DAY;
  roomBase(ctx, P, night, {});
  drawDesk(ctx, P, true, f);
  // bảng biểu đồ treo tường trái (kỹ thuật đồ-trên-tường)
  for (let x = CX - HALF + 52; x <= CX - HALF + 74; x++) {
    const top = WALL_TOP + Math.abs(CX - x) * 0.5 + 14;
    px(ctx, x, top, 1, 16, "#FFFFFF");
    if (x === CX - HALF + 52 || x === CX - HALF + 74) px(ctx, x, top, 1, 16, P.wallLine);
  }
  const bx0 = CX - HALF + 55;
  [4, 8, 6, f % 2 ? 11 : 7].forEach((h, i) => {
    const x = bx0 + i * 5;
    const top = WALL_TOP + Math.abs(CX - x) * 0.5 + 28 - h;
    px(ctx, x, top, 3, h, i === 3 ? "#B5382F" : "#3E8E7E");
  });
  const c = seatedChar(ctx, av, BODY_STAND, "focus", P);
  // tai nghe neo vào đầu
  px(ctx, c.x + 3, c.y - 1, 18, 2, P.metal);
  px(ctx, c.x + 1, c.y + 8, 4, 8, "#241F1C"); px(ctx, c.x + 19, c.y + 8, 4, 8, "#241F1C");
  px(ctx, c.x + 21, c.y + 15, 4, 2, P.metal); px(ctx, c.x + 24, c.y + 13, 2, 3, "#B5382F");
}

function sceneBreak(ctx, av, f, night) {
  const P = night ? PAL_NIGHT : PAL_DAY;
  roomBase(ctx, P, night, {});
  drawDesk(ctx, P, false, f);
  const sx = CX + 10, sy = FLOOR_TOP + 24;
  drawChar(ctx, av, BODY_COFFEE, "happy", sx, sy, 2.0);
  px(ctx, sx + 18, sy + 14, 7, 7, "#FFFFFF"); px(ctx, sx + 25, sy + 16, 2, 3, "#FFFFFF");
  if (f % 2) { px(ctx, sx + 20, sy + 8, 2, 4, P.rugC); px(ctx, sx + 23, sy + 5, 2, 4, P.rugC); }
  else px(ctx, sx + 21, sy + 6, 2, 4, P.rugC);
}

function sceneSalary(ctx, av, f, t) {
  const P = PAL_DAY;
  roomBase(ctx, P, false, {});
  drawDesk(ctx, P, true, f);
  for (let i = 0; i < 12; i++) {                      // mưa xu
    const cx = (i * 47 + 16) % SCENE_W;
    const cy = ((t / 14 + i * 41) % (SCENE_H + 30)) - 15;
    px(ctx, cx, cy, 5, 5, "#F2C14E"); px(ctx, cx + 1, cy + 1, 3, 3, "#FBE79B");
    px(ctx, cx + 3, cy + 1, 1, 3, "#C9972F");
  }
  px(ctx, 36, 6, 148, 14, "#B5382F");                 // băng rôn
  px(ctx, 32, 4, 4, 18, "#8C2A24"); px(ctx, 184, 4, 4, 18, "#8C2A24");
  ctx.fillStyle = "#FFF3D6"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
  ctx.fillText("LƯƠNG ĐÃ VỀ!", CX, 16); ctx.textAlign = "left";
  px(ctx, CX + 32, FLOOR_TOP + 46, 18, 16, "#E6B84C");
  px(ctx, CX + 37, FLOOR_TOP + 41, 8, 5, "#C9972F");
  ctx.fillStyle = "#8A6510"; ctx.font = "bold 10px monospace"; ctx.fillText("₫", CX + 38, FLOOR_TOP + 58);
  drawChar(ctx, av, f % 2 ? BODY_DANCE1 : BODY_DANCE2, "happy", CX - 10, FLOOR_TOP + 22, 2.0);
}

function sceneHome(ctx, av, f, t) {
  px(ctx, 0, 0, SCENE_W, SCENE_H, "#1B1E38");
  px(ctx, 0, SCENE_H - 34, SCENE_W, 34, "#14162B");
  px(ctx, SCENE_W - 46, 12, 10, 10, "#F4EBC3"); px(ctx, SCENE_W - 43, 14, 4, 4, "#1B1E38");
  [[16, 18], [48, 30], [92, 12], [130, 24], [168, 34], [70, 42]].forEach(([x, y]) => px(ctx, x, y, 1, 1, "#F4EBC3"));
  const off = Math.floor(t / 30) % 80;
  for (let i = -1; i < 4; i++) {
    const bx = i * 80 - off;
    px(ctx, bx, 58, 52, SCENE_H - 92, "#2C3154");
    px(ctx, bx + 7, 66, 8, 8, "#F2C14E"); px(ctx, bx + 25, 66, 8, 8, "#2C3154");
    px(ctx, bx + 7, 82, 8, 8, "#2C3154"); px(ctx, bx + 25, 82, 8, 8, "#F2C14E");
    px(ctx, bx + 58, 80, 14, SCENE_H - 114, "#232746");
    px(ctx, bx + 61, 86, 6, 6, "#F2C14E");
  }
  const lx = SCENE_W - 40 - (Math.floor(t / 30) % SCENE_W);
  px(ctx, lx, SCENE_H - 70, 2, 36, "#3A4152"); px(ctx, lx - 3, SCENE_H - 74, 8, 4, "#F2C14E");
  drawChar(ctx, av, f % 2 ? BODY_WALK1 : BODY_WALK2, "happy", CX - 12, SCENE_H - 70, 2.0);
}

function sceneOff(ctx) {
  px(ctx, 0, 0, SCENE_W, SCENE_H, "#191528");
  ctx.fillStyle = "#4C556B"; ctx.font = "10px monospace"; ctx.textAlign = "center";
  ctx.fillText("z Z z . . .", CX, SCENE_H / 2); ctx.textAlign = "left";
}
function renderScene(ctx, av, state, t) {
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  const f = Math.floor(t / 280);
  switch (state) {
    case "working":  sceneWorking(ctx, av, f, false); break;
    case "meeting":  sceneMeeting(ctx, av, f, false); break;
    case "break":    sceneBreak(ctx, av, f, false); break;
    case "slacking": sceneSlacking(ctx, av, f, false); break;
    case "overtime": sceneOvertime(ctx, av, f); break;
    case "salary":   sceneSalary(ctx, av, f, t); break;
    case "home":     sceneHome(ctx, av, f, t); break;
    default:         sceneOff(ctx);
  }
}