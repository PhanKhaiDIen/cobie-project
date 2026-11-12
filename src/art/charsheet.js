// ===== HỆ SPRITE v9 — nhân vật Codex 2 LỚP: THÂN (bộ đồ) + ĐẦU (kiểu tóc), nhuộm theo ĐỘ SÁNG =====
// body-v9.png 8192×144: 8 bộ đồ × 16 tư thế (10-12 = đi ngang nhìn phải, 13 vỗ tay, 14 vẫy tay, 15 vươn vai ngồi)
//   × khung 64×72, 2 hàng (0 nam / 1 nữ). Vùng đầu đã xoá.
// head-v9.png 1280×144: 10 kiểu tóc × [chính diện, nghiêng] × khung 64×72 — vẽ chồng lên thân,
//   tư thế trong SIDE_POSES (ngồi, đi ngang, vươn vai) dùng bản nghiêng. Đầu nằm cùng chỗ ở mọi tư thế (headDy = 0).
// Nguồn: design/forge (Codex → gen-wardrobe.py → build-wardrobe.py) — đừng sửa tay.
// Vật liệu nhuộm được = màu cờ mang độ sáng v, runtime: màu = tông chọn × v/160
//   da (v,0,v) · tóc (0,v,v) · áo (0,v,0). Còn lại (viền, quần, váy, giày, cà vạt) giữ nguyên.
// File này phải được nạp TRƯỚC sprites.js trong HTML.

const SHEET_W = 64, SHEET_H = 72;   // khung sheet
const BODY_W = 48;                  // bề rộng thân danh nghĩa — khung dư 8px mỗi bên cho tay dang
// tư thế 10-11 = đi ngang (nhìn phải) · 12 chuyển chân · 13 vỗ tay · 14 vẫy tay · 15 vươn vai khi ngồi (12/11/2026)
const POSE_COUNT = 16, WEAR_COUNT = 8, HAIR_COUNT = 10;
const SIDE_POSES = new Set([8, 9, 10, 11, 12, 15]);       // cột thân dùng ĐẦU NGHIÊNG (khớp SIDE build-wardrobe.py)
// khung của cảnh → cột thân cho động tác nhân viên (BODY_CLAP1/2 = 20/21, BODY_WAVE = 28, BODY_STRETCH = 29)
const EMP_POSE = { 20: 13, 21: 7, 28: 14, 29: 15, 30: 8, 31: 8 };
const EMP_FALLBACK = { 13: 7, 7: 7, 14: 0, 15: 8 };        // bộ đồ chưa có ảnh → nhảy / đứng / ngồi gõ
// NGỦ GỤC XUỐNG BÀN (khung 30-31, BODY_SLEEP1/2): thân ngồi gõ (2 tay trên bàn) + đầu nghiêng XOAY cúi xuống, dời ra
// trước / xuống nằm lên tay. Hệ v9 không có ảnh dáng gục (đầu cố định) → xoay pixel lớp đầu bằng code, cache theo tóc.
// [dời x, dời y] pixel sheet (đầu nằm úp trên mặt bàn, mũi chạm mép bàn); khung 31 = thở ra, lún thêm 1px
const SLEEP_HEAD = { 30: [12, 1], 31: [12, 2] };
const SLEEP_ANGLE = 1.1, SLEEP_PIVOT = [30, 30];
const DYE_BASE = 160;
// hàng cổ (đỉnh đầu + NECK trong build-wardrobe.py) theo [giới][chính diện, nghiêng]:
// head-v9 phía trên vẽ đè thân, phía dưới (tóc dài) vẽ sau thân
const HEAD_SPLIT = [[30, 30], [29, 29]];

// Mỗi lựa chọn màu = tông gốc (cùng thứ tự với ô màu ở palette.js)
const SKIN_TONES = ["#F8CBA6", "#EFBE93", "#D29B6E", "#B97B4F", "#8E5B38", "#6B4226"];
const HAIR_TONES = ["#26222B", "#4E3425", "#8A5C3B", "#D9A846", "#C06836", "#D9718F", "#4E6BC4", "#A49BB8"];
const SHIRT_TONES = ["#3E8E7E", "#4F6BD8", "#C8584E", "#E0A23C", "#7D5BC4", "#D9718F", "#34323F", "#E8E4DA"];

// Tóc tối (đen) nhân theo tỉ lệ sẽ gần như mất bóng → nâng sàn để vẫn thấy khối
const MIN_DYE = 34;

function hexToRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

// Nhuộm sheet: pixel cờ → tông × v/160 (kẹp 0-255) → canvas dùng như ảnh trong drawImage
function recolorSheet(img, skinHex, hairHex, shirtHex) {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height);
  const tones = [hexToRgb(skinHex), hexToRgb(hairHex), hexToRgb(shirtHex)];
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] === 0) continue;
    const r = p[i], g = p[i + 1], b = p[i + 2];
    let tone = null, v = 0;
    if (g === 0 && r === b && r > 0) { tone = tones[0]; v = r; }        // da
    else if (r === 0 && g === b && g > 0) { tone = tones[1]; v = g; }   // tóc
    else if (r === 0 && b === 0 && g > 0) { tone = tones[2]; v = g; }   // áo
    if (!tone) continue;
    const k = v / DYE_BASE;
    for (let ch = 0; ch < 3; ch++) {
      const base = Math.max(tone[ch], MIN_DYE);
      p[i + ch] = Math.min(255, Math.round(base * k));
    }
  }
  x.putImageData(d, 0, 0);
  return c;
}

const Sheets = { ready: false, npc: {} };
// NPC có model RIÊNG (av.model): sheet <model>-v9.png do design/forge/build-npc.py dựng — 7 cột cố định
// đứng · sải A · chuyển · sải B · chuyển · hành động 1 · hành động 2, rồi mỗi ĐỘNG TÁC có tên (NPC_ACTS,
// cùng thứ tự ACTS trong build-npc.py) thêm 2 cột = khung 16 + 2·i (BODY_BOW1/2, BODY_GIVE1/2… sprites.js).
// Chưa có file → dùng model thường. Ô động tác trống → đứng yên. Tư thế model không có (ngồi, gõ…) → thân thường.
const NPC_MODELS = ["boss", "cleaner", "shipper", "it", "courier"];
const NPC_ACTS = ["bow", "give", "clap", "mic", "carry", "fix"];
// model đã có ảnh động tác chưa — cảnh dùng để quyết định có vẽ thêm đạo cụ bằng code không (vd mic khi chưa có)
function npcHasAct(model, act) {
  const i = NPC_ACTS.indexOf(act), has = Sheets.npcHas && Sheets.npcHas[model];
  return i >= 0 && !!has && !!has[7 + 2 * i];
}

function loadImg(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = chrome.runtime.getURL("src/art/assets/" + file);
  });
}

// Ô nào trên sheet có hình (biến thể nào đã sinh) → thiếu thì lùi về đồ 0 / tóc 0
function cellsPresent(img, cols) {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  const has = [[], []];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < cols; col++) {
      let any = false;
      for (let y = row * SHEET_H; y < (row + 1) * SHEET_H && !any; y += 2)
        for (let xx = col * SHEET_W; xx < (col + 1) * SHEET_W; xx += 2)
          if (d[(y * c.width + xx) * 4 + 3]) { any = true; break; }
      has[row].push(any);
    }
  }
  return has;
}

async function initCharSheets() {
  try {
    [Sheets.body, Sheets.head] = await Promise.all([loadImg("body-v9.png"), loadImg("head-v9.png")]);
    Sheets.bodyHas = cellsPresent(Sheets.body, WEAR_COUNT * POSE_COUNT);
    Sheets.headHas = cellsPresent(Sheets.head, HAIR_COUNT * 2);
    Sheets.ready = true;
  } catch (e) {
    console.warn("Không nạp được sprite sheet, dùng sprite cũ:", e);
  }
  // model SẾP riêng (3 tư thế đứng/đi, màu cố định) — chưa có file thì sếp dùng model thường
  Sheets.npcHas = {};
  for (const m of NPC_MODELS)
    loadImg(m + "-v9.png").then((img) => {
      Sheets.npcHas[m] = cellsPresent(img, Math.round(img.width / SHEET_W))[0];   // ô nào có hình (1 hàng)
      Sheets.npc[m] = img;
    }).catch(() => {});
}
initCharSheets();

// av: {gender, skin, hairColor, shirt, hair 0-9, wear 0-7}. Field cũ (top/bottom/jacket/acc,
// outfit 0-5 thời v5) giữ nguyên cho tương thích nhưng bị bỏ qua; hair cũ 0-29 → quy về 0-9.
function normalizeAv(av) {
  const out = Object.assign({ gender: 0, skin: 0, hairColor: 0, shirt: 0, hair: 0, wear: 0 }, av);
  out.hair = ((out.hair | 0) % HAIR_COUNT + HAIR_COUNT) % HAIR_COUNT;
  out.wear = Math.min(Math.max(out.wear | 0, 0), WEAR_COUNT - 1);
  return out;
}

// Cache bản đã nhuộm theo bộ màu — player + NPC cùng cảnh không nhuộm lại mỗi frame
const builtCache = new Map();
function buildFor(av) {
  const key = [av.skin, av.hairColor, av.shirt].join("|");
  const cached = builtCache.get(key);
  if (cached) return cached;
  const tones = [SKIN_TONES[av.skin] || SKIN_TONES[0], HAIR_TONES[av.hairColor] || HAIR_TONES[0],
                 SHIRT_TONES[av.shirt] || SHIRT_TONES[0]];
  const built = { body: recolorSheet(Sheets.body, ...tones), head: recolorSheet(Sheets.head, ...tones) };
  if (builtCache.size > 12) builtCache.clear();
  builtCache.set(key, built);
  return built;
}

// đầu nghiêng (view 1) của kiểu tóc `hair` xoay SLEEP_ANGLE quanh cổ — lân cận gần nhất, không dùng ctx.rotate
// (trình duyệt nhoè pixel, canvas giả của peek không có rotate)
function sleepHead(b, g, hair) {
  const key = g + "|" + hair;
  b.sleep = b.sleep || {};
  if (b.sleep[key]) return b.sleep[key];
  const src = document.createElement("canvas");
  src.width = SHEET_W; src.height = SHEET_H;
  const sc = src.getContext("2d");
  sc.drawImage(b.head, (hair * 2 + 1) * SHEET_W, g * SHEET_H, SHEET_W, SHEET_H, 0, 0, SHEET_W, SHEET_H);
  const S = sc.getImageData(0, 0, SHEET_W, SHEET_H).data;
  const out = document.createElement("canvas");
  out.width = SHEET_W; out.height = SHEET_H;
  const oc = out.getContext("2d"), O = oc.getImageData(0, 0, SHEET_W, SHEET_H);
  const c = Math.cos(SLEEP_ANGLE), s = Math.sin(SLEEP_ANGLE), [px0, py0] = SLEEP_PIVOT;
  for (let j = 0; j < SHEET_H; j++) for (let i = 0; i < SHEET_W; i++) {
    const X = i + 0.5 - px0, Y = j + 0.5 - py0;
    const u = Math.floor(c * X + s * Y + px0), v = Math.floor(-s * X + c * Y + py0);   // xoay ngược về ảnh gốc
    if (u < 0 || v < 0 || u >= SHEET_W || v >= SHEET_H) continue;
    const a = (v * SHEET_W + u) * 4, o = (j * SHEET_W + i) * 4;
    if (!S[a + 3]) continue;
    for (let ch = 0; ch < 4; ch++) O.data[o + ch] = S[a + ch];
  }
  oc.putImageData(O, 0, 0);
  return (b.sleep[key] = out);
}

// Vẽ nhân vật. frame 0-9 · (x, y) = góc trên-trái THÂN 48×72 · scale = hệ số phóng.
// moodIdx giữ chữ ký cũ (mặt đi theo kiểu tóc, chưa đổi theo tâm trạng).
// Trả về false nếu sheet chưa nạp xong (nơi gọi sẽ fallback sprite cũ).
function drawCharSprite(ctx, frame, moodIdx, avRaw, x, y, scale, flip) {
  if (!Sheets.ready) return false;
  const av = normalizeAv(avRaw);
  const b = buildFor(av);
  const g = av.gender ? 1 : 0;
  const pad = (SHEET_W - BODY_W) / 2;
  const dw = SHEET_W * scale, dh = SHEET_H * scale;
  let dx = x - pad * scale;
  // khung 10-11 (đi ngang, nhìn sang PHẢI) chưa sinh → lùi về đi thẳng 1-2, khỏi lật
  // (sếp có sheet riêng đã gồm khung đi ngang → không lùi, vẫn lật theo hướng)
  let npcSheet = av.model ? Sheets.npc[av.model] : null;
  // cột trên sheet NPC: đứng 0 · đi 10-13 → 1-4 · hành động 14-15 → 5-6 · động tác 16+ → 7+
  let npcCol = npcSheet ? (frame >= 16 ? 7 + (frame - 16) : { 0: 0, 10: 1, 12: 2, 11: 3, 13: 4, 14: 5, 15: 6 }[frame]) : null;
  if (npcSheet && npcCol == null) npcSheet = null;               // tư thế model không có → vẽ bằng thân thường
  else if (npcSheet && npcCol >= 7 && !(Sheets.npcHas[av.model] || [])[npcCol]) npcCol = 0;   // động tác chưa có ảnh → đứng
  const isBoss = !!npcSheet;                                   // (tên cũ: mọi NPC model riêng)
  // pose = CỘT trên body-v9 (khác số khung của cảnh: khung 13 = nhịp đi, cột 13 = vỗ tay)
  let pose = frame, wear = av.wear;
  if (!isBoss) {
    const has = (p) => Sheets.bodyHas[g][wear * POSE_COUNT + p];
    if (!has(0)) wear = 0;                                   // bộ đồ chưa sinh → đồ mặc định
    if (EMP_POSE[frame] != null) {
      // động tác nhân viên: vỗ tay (khung 20 → cột 13, khung 21 → dáng nhảy 7 xen kẽ), vẫy tay, vươn vai ngồi
      pose = EMP_POSE[frame];
      if (!has(pose)) pose = EMP_FALLBACK[pose];
    } else if (frame >= 14) { pose = 0; flip = false; }      // khung NPC (sếp la, động tác NPC) → đứng yên
    else {
      // khung 12-13 = nhịp CHUYỂN CHÂN (một ô 12 dùng cho cả hai) — thiếu thì giữ khung sải 10-11
      if (pose >= 12) pose = has(12) ? 12 : pose - 2;
      // bộ đồ chưa có khung đi ngang → lùi về đi thẳng 1-2, khỏi lật
      if (pose >= 10 && !has(pose)) { pose = pose === 12 ? 1 : pose - 9; flip = false; }
    }
  }
  ctx.imageSmoothingEnabled = false;
  // flip = đi sang TRÁI: lật gương quanh khung, mọi lớp vẽ tại x = 0 trong hệ đã lật
  if (flip) { ctx.save(); ctx.translate(dx + dw, 0); ctx.scale(-1, 1); dx = 0; }
  if (isBoss) {
    ctx.drawImage(npcSheet, npcCol * SHEET_W, 0, SHEET_W, SHEET_H, dx, y, dw, dh);
  } else {
    let hair = av.hair;
    const view = SIDE_POSES.has(pose) ? 1 : 0;
    if (!Sheets.headHas[g][hair * 2 + view]) hair = 0;
    // tóc dài dưới cằm vẽ SAU thân (rủ sau vai) → tay giơ lên khi nhảy không bị tóc che;
    // phần đầu trên cằm vẽ đè lên thân
    const hx = (hair * 2 + view) * SHEET_W, hy = g * SHEET_H, split = HEAD_SPLIT[g][view];
    const sh = SLEEP_HEAD[frame];
    if (sh) {                                                // gục xuống bàn: thân ngồi rồi đầu xoay đè lên
      ctx.drawImage(b.body, (wear * POSE_COUNT + pose) * SHEET_W, g * SHEET_H, SHEET_W, SHEET_H, dx, y, dw, dh);
      ctx.drawImage(sleepHead(b, g, hair), 0, 0, SHEET_W, SHEET_H, dx + sh[0] * scale, y + sh[1] * scale, dw, dh);
      if (flip) ctx.restore();
      return true;
    }
    ctx.drawImage(b.head, hx, hy + split, SHEET_W, SHEET_H - split, dx, y + split * scale, dw, (SHEET_H - split) * scale);
    ctx.drawImage(b.body, (wear * POSE_COUNT + pose) * SHEET_W, g * SHEET_H, SHEET_W, SHEET_H, dx, y, dw, dh);
    ctx.drawImage(b.head, hx, hy, SHEET_W, split, dx, y, dw, split * scale);
  }
  if (flip) ctx.restore();
  return true;
}

