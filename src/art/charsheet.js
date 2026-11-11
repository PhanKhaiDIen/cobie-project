// ===== HỆ SPRITE v8 — nhân vật vẽ bằng Codex, khung 64×72 (thân 48×72), nhuộm theo ĐỘ SÁNG =====
// Một sheet duy nhất char-sheet.png 640×144: 10 tư thế × 2 hàng (0 nam / 1 nữ).
// Nguồn: design/forge (master Codex → build-sheet.py → encode-sheet.py) — đừng sửa tay.
// Vật liệu nhuộm được lưu thành màu cờ mang độ sáng v, runtime: màu = tông chọn × v/160
//   da (v,0,v) · tóc (0,v,v) · áo (0,v,0). Còn lại (viền, cà vạt, quần, váy, giày) giữ nguyên.
// File này phải được nạp TRƯỚC sprites.js trong HTML.

const SHEET_W = 64, SHEET_H = 72;   // khung sheet
const BODY_W = 48;                  // bề rộng thân danh nghĩa — khung dư 8px mỗi bên cho tay dang
const DYE_BASE = 160;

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

const Sheets = { ready: false };

function loadImg(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = chrome.runtime.getURL("src/art/assets/" + file);
  });
}

async function initCharSheets() {
  try {
    Sheets.char = await loadImg("char-sheet.png");
    Sheets.ready = true;
  } catch (e) {
    console.warn("Không nạp được sprite sheet, dùng sprite cũ:", e);
  }
}
initCharSheets();

// av giữ nguyên các field cũ (hair/top/bottom/jacket/acc) cho tương thích storage,
// nhưng v8 chỉ còn dùng gender + skin + hairColor + shirt.
function normalizeAv(av) {
  return Object.assign({ gender: 0, skin: 0, hairColor: 0, shirt: 0 }, av);
}

// Cache bản đã nhuộm theo bộ màu — player + NPC cùng cảnh không nhuộm lại mỗi frame
const builtCache = new Map();
function buildFor(av) {
  const key = [av.skin, av.hairColor, av.shirt].join("|");
  const cached = builtCache.get(key);
  if (cached) return cached;
  const built = recolorSheet(Sheets.char,
    SKIN_TONES[av.skin] || SKIN_TONES[0],
    HAIR_TONES[av.hairColor] || HAIR_TONES[0],
    SHIRT_TONES[av.shirt] || SHIRT_TONES[0]);
  if (builtCache.size > 16) builtCache.clear();
  builtCache.set(key, built);
  return built;
}

// Vẽ nhân vật. frame 0-9 · (x, y) = góc trên-trái THÂN 48×72 · scale = hệ số phóng.
// moodIdx giữ chữ ký cũ (v8 chưa có mặt theo tâm trạng).
// Trả về false nếu sheet chưa nạp xong (nơi gọi sẽ fallback sprite cũ).
function drawCharSprite(ctx, frame, moodIdx, avRaw, x, y, scale) {
  if (!Sheets.ready) return false;
  const av = normalizeAv(avRaw);
  const img = buildFor(av);
  const pad = (SHEET_W - BODY_W) / 2;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, frame * SHEET_W, av.gender ? SHEET_H : 0, SHEET_W, SHEET_H,
    x - pad * scale, y, SHEET_W * scale, SHEET_H * scale);
  return true;
}
