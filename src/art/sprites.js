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
function drawCharLegacy(ctx, av, body, mood, x, y, px) {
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
// ===== CẦU NỐI: drawChar giữ nguyên chữ ký cũ, ruột dùng sprite-ảnh =====
// Scenes không phải sửa gì. Sheet chưa nạp xong → tự fallback sprite cũ.
// Dáng NGỒI gõ phím (khung 8/9 trên sheet) — fallback cũ dùng tạm dáng đứng gõ
const BODY_SIT1 = [...BODY_TYPE1];
const BODY_SIT2 = [...BODY_TYPE2];

// Dáng ĐI NGANG (khung 10/11, nhìn sang phải; drawChar(..., flip) để đi sang trái) —
// fallback cũ dùng tạm dáng đi thẳng
const BODY_WALKS1 = [...BODY_WALK1];
const BODY_WALKS2 = [...BODY_WALK2];
// nhịp chuyển chân (khung 12/13) xen giữa 2 khung sải → chu kỳ đi 4 khung; thiếu ảnh thì giữ khung sải
const BODY_WALKS3 = [...BODY_WALK1];
const BODY_WALKS4 = [...BODY_WALK2];
// SẾP la mắng (khung 14/15, nhìn sang phải — chỉ sheet sếp có; nhân vật thường = đứng)
const BODY_SCOLD1 = [...BODY_STAND];
const BODY_SCOLD2 = [...BODY_STAND];
// cùng 2 khung đó với NPC model riêng khác = "hành động" (cô lao công: lau nhà)
const BODY_ACT1 = BODY_SCOLD1, BODY_ACT2 = BODY_SCOLD2;
// ĐỘNG TÁC có tên của NPC model riêng (khung 16 + 2·i theo NPC_ACTS trong charsheet.js): vái · trao · vỗ tay ·
// cầm mic · ôm đồ · sửa máy. Model chưa có ảnh động tác → đứng; nhân vật thường → đứng.
const BODY_BOW1 = [...BODY_STAND], BODY_BOW2 = [...BODY_STAND];
const BODY_GIVE1 = [...BODY_STAND], BODY_GIVE2 = [...BODY_STAND];
const BODY_CLAP1 = [...BODY_STAND], BODY_CLAP2 = [...BODY_STAND];
const BODY_MIC1 = [...BODY_STAND], BODY_MIC2 = [...BODY_STAND];
const BODY_CARRY1 = [...BODY_STAND], BODY_CARRY2 = [...BODY_STAND];
const BODY_FIX1 = [...BODY_STAND], BODY_FIX2 = [...BODY_STAND];
// động tác NHÂN VIÊN (body-v9 cột 14-15, charsheet EMP_POSE): vẫy tay (đứng) · vươn vai (ngồi nghiêng).
// Vỗ tay của nhân viên dùng chung BODY_CLAP1 (cột 13) / BODY_CLAP2 (dáng nhảy) → vừa vỗ vừa reo.
const BODY_WAVE = [...BODY_STAND], BODY_STRETCH = [...BODY_STAND];
// ngủ gục xuống bàn (body-v9 cột 16 + head-sleep-v9) — 2 token cùng một ảnh, cảnh xen kẽ cho nhịp thở
const BODY_SLEEP1 = [...BODY_STAND], BODY_SLEEP2 = [...BODY_STAND];
const WALK_SIDE = [BODY_WALKS1, BODY_WALKS3, BODY_WALKS2, BODY_WALKS4];
// khung đi ngang tại thời điểm t (ms): 4 nhịp × 125ms = cùng tốc độ bước với bản 2 khung × 250ms
function walkSide(t) { return WALK_SIDE[Math.floor(t / 125) % 4]; }

const FRAME_OF = new Map([
  [BODY_STAND, 0], [BODY_WALK1, 1], [BODY_WALK2, 2],
  [BODY_TYPE1, 3], [BODY_TYPE2, 4], [BODY_PHONE, 5],
  [BODY_COFFEE, 6], [BODY_DANCE1, 7], [BODY_DANCE2, 7], // dance2 tạm dùng khung 7, vẽ sau
  [BODY_SIT1, 8], [BODY_SIT2, 9], [BODY_WALKS1, 10], [BODY_WALKS2, 11], [BODY_WALKS3, 12], [BODY_WALKS4, 13], [BODY_SCOLD1, 14], [BODY_SCOLD2, 15],
  [BODY_BOW1, 16], [BODY_BOW2, 17], [BODY_GIVE1, 18], [BODY_GIVE2, 19], [BODY_CLAP1, 20], [BODY_CLAP2, 21],
  [BODY_MIC1, 22], [BODY_MIC2, 23], [BODY_CARRY1, 24], [BODY_CARRY2, 25], [BODY_FIX1, 26], [BODY_FIX2, 27],
  [BODY_WAVE, 28], [BODY_STRETCH, 29], [BODY_SLEEP1, 30], [BODY_SLEEP2, 31],
]);
const MOOD_IDX = { focus: 0, happy: 1, tired: 2, sneaky: 3 };

function drawChar(ctx, av, body, mood, x, y, px, flip = false) {
  // ghi lại chỗ PLAYER đứng (pixel canvas thật) để thanh dưới đặt bong bóng thoại ngay trên đầu
  if (ctx.__X && av === globalThis.__PLAYER_AV) globalThis.PLAYER_POS = { x: ctx.__X(x), y: ctx.__Y(y) };
  const frame = FRAME_OF.get(body) ?? 0;
  let ok = false;
  if (typeof drawCharSprite === "function") {
    if (ctx.__real) {
      // cảnh vẽ qua scaledCtx (toạ độ logic ×1.5): hộp logic 32×48 = thân 48×72 vẽ 1:1
      ok = drawCharSprite(ctx.__real, frame, MOOD_IDX[mood] ?? 0, av, ctx.__X(x), ctx.__Y(y), 1, flip);
    } else {
      // sprite cũ 12 rộng × px ≈ thân 48 × (px/4)
      ok = drawCharSprite(ctx, frame, MOOD_IDX[mood] ?? 0, av, x, y, px / 4, flip);
    }
  }
  if (!ok) drawCharLegacy(ctx, av, body, mood, x, y, px);
}
