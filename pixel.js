// ===== PIXEL ENGINE — vẽ nhân vật & cảnh văn phòng kiểu Task Bar Hero =====
// Mọi thứ vẽ bằng canvas, sprite định nghĩa bằng chuỗi ký tự, không ảnh ngoài.

const SKINS = ["#F2CBA3", "#E2A878", "#B97B4F", "#7D4E2E"];
const HAIR_COLORS = ["#241F1C", "#5C3A22", "#9C7A52", "#B4556E"];
const SHIRTS = ["#3E8E7E", "#4F6BD8", "#C8584E", "#E0A23C", "#7D5BC4"];
const HAIR_STYLES = ["Tóc ngắn", "Tóc dài", "Búi củ hành"];

const PANTS = "#3A4466";
const SHOE = "#20233B";
const OUTLINE = "#191528";

// Ký tự sprite:  . trống | H tóc | S da | T áo | P quần | G giày
//                K viền/mắt | W trắng | A tay(da)
const CHAR_W = 12, CHAR_H = 18;

const BODY_STAND = [
  "..TTTTTTTT..",
  ".TTTTTTTTTT.",
  ".ATTTTTTTTA.",
  ".ATTTTTTTTA.",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "...PP..PP...",
  "...PP..PP...",
  "...GG..GG...",
];
const BODY_WALK1 = [
  "..TTTTTTTT..",
  ".TTTTTTTTTT.",
  ".ATTTTTTTTA.",
  "..TTTTTTTTA.",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "..PP...PP...",
  ".PP.....PP..",
  ".GG.....GG..",
];
const BODY_WALK2 = [
  "..TTTTTTTT..",
  ".TTTTTTTTTT.",
  "ATTTTTTTTTA.",
  "ATTTTTTTTT..",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "...PP.PP....",
  "..PP...PP...",
  "..GG...GG...",
];
const BODY_TYPE1 = [ // ngồi gõ: tay đưa ra trước (phải)
  "..TTTTTTTT..",
  ".TTTTTTTTTT.",
  ".TTTTTTTTAA.",
  ".TTTTTTTTAA.",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "...PPPPPP...",
  "...PP..PP...",
  "...GG..GG...",
];
const BODY_TYPE2 = [
  "..TTTTTTTT..",
  ".TTTTTTTTTT.",
  ".TTTTTTTTT..",
  ".TTTTTTTTAA.",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "...PPPPPP...",
  "...PP..PP...",
  "...GG..GG...",
];
const BODY_PHONE = [ // cầm điện thoại trước ngực
  "..TTTTTTTT..",
  ".TTTTTTTTTT.",
  ".TTTAAATTTT.",
  ".TTTAAATTTT.",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "...PP..PP...",
  "...PP..PP...",
  "...GG..GG...",
];
const BODY_COFFEE = [ // nâng ly
  "..TTTTTTTT..",
  ".TTTTTTTAA..",
  ".ATTTTTTAA..",
  ".ATTTTTTTT..",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "...PP..PP...",
  "...PP..PP...",
  "...GG..GG...",
];
const BODY_DANCE1 = [ // hai tay giơ cao
  "A.........A.",
  "A.TTTTTTTTA.",
  ".TTTTTTTTT..",
  ".TTTTTTTTT..",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "..PP....PP..",
  ".PP......PP.",
  ".GG......GG.",
];
const BODY_DANCE2 = [
  ".A.........A",
  ".ATTTTTTTT.A",
  "..TTTTTTTTT.",
  "..TTTTTTTTT.",
  "..TTTTTTTT..",
  "...PPPPPP...",
  "...PP..PP...",
  "..PP....PP..",
  "..GG....GG..",
];

// Đầu: ghép theo kiểu tóc + mặt theo tâm trạng. Cao 9 hàng, mặt luôn chiếm cột 2–9.
function headRows(av, mood) {
  // lõi 8 cột (cột 2..9): mắt ở cột 4 và 7
  const eyeCore =
    mood === "tired" ? "SS~SS~SS" :
    mood === "happy" ? "SS^SS^SS" :
    mood === "sneaky" ? "SS-SS-SS" :
    "SSKSSKSS";
  const mouthCore =
    mood === "happy" ? "SSKKKKSS" :   // cười toe
    mood === "tired" ? "SSSK.KSS".replace(".", "S") :
    "SSSKKSSS";

  const mid = [
    "..HSSSSSSH..",
    ".." + eyeCore + "..",
    "..SSSSSSSS..",
    ".." + mouthCore + "..",
    "...SSSSSS...",
    "....SSSS....",
  ];

  if (av.hair === 0) { // ngắn
    return ["...HHHHHH...", "..HHHHHHHH..", "..HHHHHHHH..", ...mid];
  }
  if (av.hair === 1) { // dài: tóc ôm hai bên
    return [
      "...HHHHHH...",
      "..HHHHHHHH..",
      ".HHHHHHHHHH.",
      ".HHSSSSSSHH.",
      ".H" + eyeCore + "H.",
      ".HSSSSSSSSH.",
      ".H" + mouthCore + "H.",
      ".HHSSSSSSHH.",
      ".HHSSSSSSHH.",
    ];
  }
  // búi củ hành
  return ["....HHHH....", "....HHHH....", "..HHHHHHHH..", ...mid];
}

// Vẽ 1 pixel-grid lên ctx
function drawGrid(ctx, rows, x, y, px, colors) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === "." || ch === " ") continue;
      let col = null;
      switch (ch) {
        case "H": col = colors.H; break;
        case "S": case "A": col = colors.S; break;
        case "T": col = colors.T; break;
        case "P": col = PANTS; break;
        case "G": col = SHOE; break;
        case "K": col = OUTLINE; break;
        case "W": col = "#FFFFFF"; break;
        case "~": col = OUTLINE; break;   // mắt mệt (gạch)
        case "^": col = OUTLINE; break;   // mắt cười
        case "-": col = OUTLINE; break;   // mắt lim dim
        default: col = ch; // không dùng
      }
      ctx.fillStyle = col;
      if (ch === "~" || ch === "-") {
        ctx.fillRect(x + c * px, y + r * px + px * 0.4, px, px * 0.45);
      } else if (ch === "^") {
        ctx.fillRect(x + c * px, y + r * px, px, px * 0.5);
      } else {
        ctx.fillRect(x + c * px, y + r * px, px, px);
      }
    }
  }
}

// Vẽ nhân vật đầy đủ (đầu + thân) tại x,y (góc trái-trên), px = cỡ pixel
function drawChar(ctx, av, body, mood, x, y, px) {
  const colors = {
    H: HAIR_COLORS[av.hairColor],
    S: SKINS[av.skin],
    T: SHIRTS[av.shirt],
  };
  drawGrid(ctx, headRows(av, mood), x, y, px, colors);
  drawGrid(ctx, body, x, y + 9 * px, px, colors);
  if (av.glasses) {
    const gy = y + 4 * px;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x + 3.4 * px, gy - px * 0.15, 1.8 * px, 1.5 * px); // tròng trái (mắt cột 4)
    ctx.fillRect(x + 6.4 * px, gy - px * 0.15, 1.8 * px, 1.5 * px); // tròng phải (mắt cột 7)
    ctx.fillRect(x + 5.2 * px, gy + px * 0.15, 1.2 * px, px * 0.4); // cầu
    ctx.fillStyle = "#9ED4E8";
    ctx.fillRect(x + 3.8 * px, gy + px * 0.15, px * 0.55, px * 0.55); // glint
    ctx.fillRect(x + 6.8 * px, gy + px * 0.15, px * 0.55, px * 0.55);
  }
}

/* ================= CẢNH VĂN PHÒNG ================= */
// Canvas logic: 280 x 100 "pixel game", scale khi vẽ = 1 (canvas đặt đúng size, CSS phóng to pixelated)

const SCENE_W = 280, SCENE_H = 100;

function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

function drawOfficeBase(ctx, night) {
  // tường + sàn
  px(ctx, 0, 0, SCENE_W, SCENE_H, night ? "#232746" : "#CFE3DC");
  px(ctx, 0, 78, SCENE_W, 22, night ? "#1A1D36" : "#A8C3BA");
  px(ctx, 0, 78, SCENE_W, 2, night ? "#141730" : "#8FAFA5");
  // ván chân tường
  px(ctx, 0, 72, SCENE_W, 6, night ? "#2C3154" : "#BAD4CC");

  // cửa sổ
  px(ctx, 16, 10, 52, 34, night ? "#101428" : "#9ED4E8");
  px(ctx, 14, 8, 56, 2, "#8A6B4F"); px(ctx, 14, 44, 56, 2, "#8A6B4F");
  px(ctx, 14, 8, 2, 38, "#8A6B4F"); px(ctx, 68, 8, 2, 38, "#8A6B4F");
  px(ctx, 41, 10, 2, 34, "#8A6B4F");
  if (night) {
    px(ctx, 52, 14, 8, 8, "#F4EBC3"); px(ctx, 54, 16, 4, 4, "#101428"); // trăng khuyết
    px(ctx, 22, 18, 2, 2, "#F4EBC3"); px(ctx, 32, 28, 2, 2, "#F4EBC3");
    px(ctx, 26, 36, 1, 1, "#F4EBC3");
  } else {
    px(ctx, 50, 13, 10, 6, "#FBE79B");                     // nắng
    px(ctx, 18, 30, 20, 8, "#7FBF9E"); px(ctx, 44, 32, 22, 6, "#7FBF9E"); // đồi
  }

  // đồng hồ treo tường
  px(ctx, 94, 12, 14, 14, "#FFFFFF"); px(ctx, 93, 11, 16, 1, OUTLINE);
  px(ctx, 93, 26, 16, 1, OUTLINE); px(ctx, 93, 11, 1, 16, OUTLINE); px(ctx, 108, 11, 1, 16, OUTLINE);
  px(ctx, 100, 15, 2, 5, OUTLINE); px(ctx, 100, 19, 4, 2, OUTLINE);

  // cây cảnh
  px(ctx, 252, 62, 14, 12, "#C8584E");
  px(ctx, 255, 50, 3, 12, "#3E7A4E"); px(ctx, 260, 48, 3, 14, "#4E9B6F");
  px(ctx, 250, 54, 3, 8, "#4E9B6F"); px(ctx, 264, 54, 3, 8, "#3E7A4E");
}

function drawDesk(ctx, night, withLaptop, screenColor) {
  // bàn làm việc bên phải
  px(ctx, 150, 62, 86, 5, "#B98A5E");
  px(ctx, 154, 67, 4, 18, "#8F6940");
  px(ctx, 228, 67, 4, 18, "#8F6940");
  if (withLaptop) {
    px(ctx, 180, 46, 26, 16, "#3A4152");                  // màn hình
    px(ctx, 182, 48, 22, 12, screenColor);
    px(ctx, 176, 62, 34, 2, "#4C556B");                   // bàn phím
  }
}

const DESK_CX = 166; // vị trí nhân vật khi ngồi bàn

function drawSeated(ctx, av, body, mood) {
  // lưng ghế sau nhân vật
  px(ctx, DESK_CX - 8, 34, 4, 30, "#4C556B");
  px(ctx, DESK_CX - 10, 30, 8, 4, "#3A4152");
  drawChar(ctx, av, body, mood, DESK_CX, 26, 2.0);
}

function sceneWorking(ctx, av, f, night) {
  drawOfficeBase(ctx, night);
  drawSeated(ctx, av, f % 2 ? BODY_TYPE1 : BODY_TYPE2, night ? "tired" : "focus");
  drawDesk(ctx, night, false);
  // laptop trước mặt, che phần thân dưới → trông như ngồi sau bàn
  px(ctx, DESK_CX + 2, 46, 26, 16, "#3A4152");
  px(ctx, DESK_CX + 4, 48, 22, 12, night ? "#F4EBC3" : "#D7F3EA");
  // dòng code chạy
  px(ctx, DESK_CX + 6, 50, 10 + (f % 2) * 6, 2, "#3E8E7E");
  px(ctx, DESK_CX + 6, 54, 14 - (f % 2) * 5, 2, "#3E8E7E");
}

function sceneMeeting(ctx, av, f, night) {
  drawOfficeBase(ctx, night);
  // màn chiếu lớn
  px(ctx, 150, 10, 110, 52, "#FFFFFF");
  px(ctx, 148, 8, 114, 2, OUTLINE); px(ctx, 148, 62, 114, 2, OUTLINE);
  px(ctx, 148, 8, 2, 56, OUTLINE); px(ctx, 260, 8, 2, 56, OUTLINE);
  px(ctx, 158, 16, 44, 5, "#AFC8C1");
  px(ctx, 158, 26, 80, 3, "#D4E4DE"); px(ctx, 158, 33, 70, 3, "#D4E4DE");
  // biểu đồ pixel nhấp nháy
  const bars = [10, 18, 14, 24, f % 2 ? 30 : 20];
  bars.forEach((h, i) => px(ctx, 160 + i * 16, 58 - h, 10, h, i === 4 ? "#C8584E" : "#3E8E7E"));
  drawChar(ctx, av, BODY_STAND, "focus", 96, 42, 2.0);
  // tai nghe: vòng trên đầu + 2 củ tai + mic
  px(ctx, 99, 41, 20, 2, "#3A4152");
  px(ctx, 96, 50, 4, 8, "#241F1C"); px(ctx, 118, 50, 4, 8, "#241F1C");
  px(ctx, 120, 58, 4, 2, "#3A4152"); px(ctx, 123, 56, 2, 3, "#C8584E");
}

function sceneBreak(ctx, av, f, night) {
  drawOfficeBase(ctx, night);
  // góc pantry: máy nước
  px(ctx, 190, 40, 16, 40, "#E8EDF2"); px(ctx, 193, 34, 10, 8, "#9ED4E8");
  px(ctx, 190, 80, 16, 3, "#B7C2CC");
  drawChar(ctx, av, BODY_COFFEE, "happy", 140, 42, 2.0);
  // ly + khói
  px(ctx, 158, 56, 7, 7, "#FFFFFF"); px(ctx, 165, 58, 2, 3, "#FFFFFF");
  if (f % 2) { px(ctx, 160, 50, 2, 4, "#C9D8D2"); px(ctx, 163, 47, 2, 4, "#C9D8D2"); }
  else { px(ctx, 161, 48, 2, 4, "#C9D8D2"); }
}

function sceneSlacking(ctx, av, f, night) {
  drawOfficeBase(ctx, night);
  drawSeated(ctx, av, BODY_PHONE, "sneaky");
  drawDesk(ctx, night, false);
  // màn hình công việc... đã tắt 😏
  px(ctx, DESK_CX + 28, 46, 26, 16, "#3A4152");
  px(ctx, DESK_CX + 30, 48, 22, 12, "#232035");
  // điện thoại sáng trước ngực
  px(ctx, DESK_CX + 8, 46, 8, 13, "#241F1C");
  px(ctx, DESK_CX + 9, 47, 6, 11, "#F8C8DC");
  if (f % 2) px(ctx, DESK_CX + 10, 50, 4, 3, "#E0588A"); // tim nhấp nháy
  // liếc ngang lén lút
  if (f % 4 === 3) { px(ctx, DESK_CX + 30, 20, 2, 6, "#E0588A"); px(ctx, DESK_CX + 30, 28, 2, 2, "#E0588A"); }
}

function sceneOvertime(ctx, av, f) {
  drawOfficeBase(ctx, true);
  drawSeated(ctx, av, f % 2 ? BODY_TYPE1 : BODY_TYPE2, "tired");
  drawDesk(ctx, true, false);
  // laptop sáng trong đêm
  px(ctx, DESK_CX + 2, 46, 26, 16, "#3A4152");
  px(ctx, DESK_CX + 4, 48, 22, 12, "#F4EBC3");
  px(ctx, DESK_CX + 6, 50, 10 + (f % 2) * 6, 2, "#B98A5E");
  px(ctx, DESK_CX + 6, 54, 12, 2, "#B98A5E");
  // đèn bàn
  px(ctx, DESK_CX + 46, 40, 3, 22, "#4C556B"); px(ctx, DESK_CX + 40, 36, 14, 5, "#E0A23C");
  ctx.fillStyle = "rgba(244,235,195,.12)";
  ctx.beginPath(); ctx.moveTo(DESK_CX + 42, 41); ctx.lineTo(DESK_CX + 60, 41);
  ctx.lineTo(DESK_CX + 70, 62); ctx.lineTo(DESK_CX + 32, 62); ctx.fill();
  // 3 ly cà phê rỗng
  [64, 74, 84].forEach((dx, i) => { px(ctx, DESK_CX + dx, 56 - (i % 2) * 2, 6, 6, "#E8EDF2"); });
  // Zzz chập chờn
  if (f % 4 >= 2) {
    ctx.fillStyle = "#8B93AD"; ctx.font = "8px monospace";
    ctx.fillText("z", DESK_CX + 28, 24); ctx.fillText("Z", DESK_CX + 34, 18);
  }
}

function sceneSalary(ctx, av, f, t) {
  drawOfficeBase(ctx, false);
  // tiền rơi (pixel coin)
  for (let i = 0; i < 12; i++) {
    const cx = (i * 53 + 20) % SCENE_W;
    const cy = ((t / 14 + i * 37) % 130) - 15;
    px(ctx, cx, cy, 5, 5, "#F2C14E");
    px(ctx, cx + 1, cy + 1, 3, 3, "#FBE79B");
    px(ctx, cx + 2, cy + 1, 1, 3, "#C9972F");
  }
  // banner
  px(ctx, 60, 8, 160, 16, "#C8584E");
  px(ctx, 56, 6, 4, 20, "#A8453C"); px(ctx, 220, 6, 4, 20, "#A8453C");
  ctx.fillStyle = "#FFF3D6"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
  ctx.fillText("LƯƠNG ĐÃ VỀ!", 140, 20); ctx.textAlign = "left";
  // bao tiền
  px(ctx, 196, 56, 22, 22, "#E6B84C"); px(ctx, 202, 50, 10, 6, "#C9972F");
  ctx.fillStyle = "#8A6510"; ctx.font = "bold 12px monospace"; ctx.fillText("₫", 203, 72);
  drawChar(ctx, av, f % 2 ? BODY_DANCE1 : BODY_DANCE2, "happy", 130, 42, 2.0);
}

function sceneHome(ctx, av, f, t) {
  // phố đêm cuộn ngang — nhân vật đi bộ về nhà
  px(ctx, 0, 0, SCENE_W, SCENE_H, "#1B1E38");
  px(ctx, 0, 80, SCENE_W, 20, "#14162B");
  px(ctx, 230, 10, 10, 10, "#F4EBC3"); px(ctx, 233, 12, 4, 4, "#1B1E38");
  // sao
  [[20,14],[60,24],[120,10],[180,20],[210,30],[90,32]].forEach(([x,y]) => px(ctx, x, y, 1, 1, "#F4EBC3"));
  // dãy nhà cuộn
  const off = Math.floor(t / 30) % 90;
  for (let i = -1; i < 5; i++) {
    const bx = i * 90 - off;
    px(ctx, bx, 40, 60, 40, "#2C3154");
    px(ctx, bx + 8, 48, 8, 8, "#F2C14E"); px(ctx, bx + 28, 48, 8, 8, "#2C3154");
    px(ctx, bx + 8, 64, 8, 8, "#2C3154"); px(ctx, bx + 28, 64, 8, 8, "#F2C14E");
    px(ctx, bx + 66, 56, 16, 24, "#232746");
    px(ctx, bx + 70, 60, 6, 6, "#F2C14E");
  }
  // cột đèn
  const lx = 220 - (Math.floor(t / 30) % 280);
  px(ctx, lx, 46, 2, 34, "#3A4152"); px(ctx, lx - 3, 42, 8, 4, "#F2C14E");
  drawChar(ctx, av, f % 2 ? BODY_WALK1 : BODY_WALK2, "happy", 120, 44, 2.0);
}

function sceneOff(ctx, av) {
  px(ctx, 0, 0, SCENE_W, SCENE_H, "#191528");
  ctx.fillStyle = "#4C556B"; ctx.font = "10px monospace"; ctx.textAlign = "center";
  ctx.fillText("z Z z . . .", 140, 52); ctx.textAlign = "left";
}

// API chính: vẽ 1 khung hình của trạng thái
function renderScene(ctx, av, state, t) {
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  const f = Math.floor(t / 280); // nhịp sprite ~280ms
  switch (state) {
    case "working":  sceneWorking(ctx, av, f, false); break;
    case "meeting":  sceneMeeting(ctx, av, f, false); break;
    case "break":    sceneBreak(ctx, av, f, false); break;
    case "slacking": sceneSlacking(ctx, av, f, false); break;
    case "overtime": sceneOvertime(ctx, av, f); break;
    case "salary":   sceneSalary(ctx, av, f, t); break;
    case "home":     sceneHome(ctx, av, f, t); break;
    default:         sceneOff(ctx, av);
  }
}

const STATE_LABELS = {
  working:  { pill: "ĐANG LÀM VIỆC", lines: ["Gõ phím lạch cạch…", "Tập trung cao độ!", "Deadline ơi chờ chút"] },
  meeting:  { pill: "ĐANG HỌP",      lines: ["Dạ em nghe rõ ạ", "Họp nữa rồi…", "Thấy màn hình chưa ạ?"] },
  break:    { pill: "GIẢI LAO",      lines: ["Cà phê chút đã", "Duỗi lưng cái nào", "Nghỉ 5 phút thôi, hứa!"] },
  slacking: { pill: "ĐANG LƯỚT MẠNG",lines: ["Xem xíu thôi mà…", "Suỵt… đừng nói sếp", "Lướt tí cho tỉnh"] },
  overtime: { pill: "TĂNG CA",       lines: ["Trời tối rồi mà…", "Cố nốt rồi về", "Ly cà phê thứ 5…"] },
  salary:   { pill: "NGÀY LƯƠNG!",   lines: ["LƯƠNG VỀ RỒIII!", "Giàu nhất hôm nay!", "Tháng này sống rồi!"] },
  home:     { pill: "ĐÃ TAN LÀM",    lines: ["Về nhà thôi~", "Mai gặp lại nha", "Hết giờ, hết trách nhiệm"] },
  off:      { pill: "ĐANG NGỦ",      lines: ["Zzz…"] }
};
