// ===== HỆ SPRITE NHIỀU LỚP v4 — khung 24×36, nhuộm màu cờ 3 TÔNG, 2 GIỚI TÍNH =====
// Nạp 5 sheet từ assets/, thay màu cờ bằng màu người dùng chọn (cache theo bộ màu),
// rồi ghép: thân → trang phục → tóc → mặt → phụ kiện.
// body-sheet & outfit-sheet có 2 hàng: hàng 0 nam, hàng 1 nữ (av.gender).
// File này phải được nạp TRƯỚC sprites.js trong HTML.

const SHEET_W = 32, SHEET_H = 48;

// Màu cờ 3 tông (khớp tuyệt đối với DOC-SPRITE-V2.md): base / bóng / sáng
const FLAG_SKIN  = [[255, 0, 255], [204, 0, 204], [255, 102, 255]];
const FLAG_SHIRT = [[0, 255, 0],   [0, 204, 0],   [102, 255, 102]];
const FLAG_HAIR  = [[0, 255, 255], [0, 204, 204], [102, 255, 255]];

// Mỗi lựa chọn màu = bộ 3 [base, bóng, sáng]
const SKIN_TONES = [
  ["#F8CBA6", "#D9A077", "#FFE8CE"], ["#EFBE93", "#C99465", "#FBDDBA"],
  ["#D29B6E", "#A96F48", "#E8BC94"], ["#B97B4F", "#8E5833", "#D29B6E"],
  ["#8E5B38", "#6B3F24", "#AA7449"], ["#6B4226", "#4E2C17", "#86573A"],
];
const HAIR_TONES = [
  ["#26222B", "#16141B", "#3D3847"], ["#4E3425", "#362116", "#6B4A35"],
  ["#8A5C3B", "#64402A", "#A97B52"], ["#D9A846", "#B07F2E", "#EFC96E"],
  ["#C06836", "#944A22", "#DD8A50"], ["#D9718F", "#AE4E6C", "#ED9BB2"],
  ["#4E6BC4", "#39509B", "#7290DD"], ["#A49BB8", "#7E7494", "#C6BFD6"],
];
const SHIRT_TONES = [
  ["#3E8E7E", "#2C6A5E", "#5BAE9A"], ["#4F6BD8", "#3A50A8", "#7290E8"],
  ["#C8584E", "#A23E36", "#DE7A6C"], ["#E0A23C", "#B87E24", "#EFC06A"],
  ["#7D5BC4", "#5E429C", "#9B7FD8"], ["#D9718F", "#AE4E6C", "#ED9BB2"],
  ["#34323F", "#232230", "#4A4758"], ["#E8E4DA", "#C4BFB2", "#F8F6EF"],
];

const HAIR_COUNT = 20, OUTFIT_COUNT = 6, ACC_COUNT = 20;
// phụ kiện neo theo MẮT (kính, ria mép) phải dịch +4px khi dùng mặt nghiêng (ngồi)
const SIDE_SHIFT_ACCS = new Set([0, 1, 2, 3, 18]);

function hexToRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

// Thay màu cờ trong một ảnh → trả về canvas (dùng được như ảnh trong drawImage)
function recolorSheet(img, pairs) {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height);
  const map = new Map(pairs.map(([flag, hex]) => [flag.join(","), hexToRgb(hex)]));
  for (let i = 0; i < d.data.length; i += 4) {
    if (d.data[i + 3] === 0) continue;
    const m = map.get(`${d.data[i]},${d.data[i + 1]},${d.data[i + 2]}`);
    if (m) { d.data[i] = m[0]; d.data[i + 1] = m[1]; d.data[i + 2] = m[2]; }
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
    [Sheets.body, Sheets.hair, Sheets.outfit, Sheets.face, Sheets.acc] = await Promise.all([
      loadImg("body-sheet.png"), loadImg("hair-sheet.png"), loadImg("outfit-sheet.png"),
      loadImg("face-sheet.png"), loadImg("acc-sheet.png"),
    ]);
    Sheets.ready = true;
  } catch (e) {
    console.warn("Không nạp được sprite sheet, dùng sprite cũ:", e);
  }
}
initCharSheets();

// Cặp cờ→màu cho một bộ 3 tông
function flagPairs(flags, tones) {
  return [[flags[0], tones[0]], [flags[1], tones[1]], [flags[2], tones[2]]];
}

// Cache bản đã nhuộm theo bộ màu — Map để nhiều nhân vật (người chơi + NPC)
// cùng xuất hiện trên một cảnh mà không nhuộm lại mỗi frame
const builtCache = new Map();
function buildFor(av) {
  const skin = SKIN_TONES[av.skin] || SKIN_TONES[0];
  const hairC = HAIR_TONES[av.hairColor] || HAIR_TONES[0];
  const shirt = SHIRT_TONES[av.shirt] || SHIRT_TONES[0];
  const key = [av.skin, av.hairColor, av.shirt].join("|");
  const cached = builtCache.get(key);
  if (cached) return cached;
  const built = {
    body: recolorSheet(Sheets.body, [...flagPairs(FLAG_SKIN, skin), ...flagPairs(FLAG_SHIRT, shirt)]),
    outfit: recolorSheet(Sheets.outfit, [...flagPairs(FLAG_SHIRT, shirt), ...flagPairs(FLAG_SKIN, skin)]),
    hair: recolorSheet(Sheets.hair, flagPairs(FLAG_HAIR, hairC)),
    acc: recolorSheet(Sheets.acc, flagPairs(FLAG_HAIR, hairC)), // râu/ria theo màu tóc
  };
  if (builtCache.size > 16) builtCache.clear();
  builtCache.set(key, built);
  return built;
}

// Vẽ nhân vật hoàn chỉnh. frame: 0-9 | moodIdx: 0-3 | scale: hệ số phóng
// Trả về false nếu sheet chưa nạp xong (nơi gọi sẽ fallback sprite cũ).
function drawCharSprite(ctx, frame, moodIdx, av, x, y, scale) {
  if (!Sheets.ready) return false;
  const b = buildFor(av);
  const W = SHEET_W, H = SHEET_H;
  const dw = W * scale, dh = H * scale;
  const gy = av.gender ? H : 0;             // hàng 0 nam / hàng 1 nữ (body & outfit)
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(b.body, frame * W, gy, W, H, x, y, dw, dh);
  const outfitI = Math.min(av.outfit || 0, OUTFIT_COUNT - 1);
  ctx.drawImage(b.outfit, outfitI * W, gy, W, H, x, y, dw, dh);
  // Khung 8-9 = dáng ngồi quay sang phải → mặt nghiêng + tóc dồn ra sau gáy (dịch trái)
  const side = frame >= 8;
  const hairI = Math.min(av.hair || 0, HAIR_COUNT - 1);
  ctx.drawImage(b.hair, hairI * W, 0, W, H, x - (side ? 2 * scale : 0), y, dw, dh);
  ctx.drawImage(Sheets.face, ((moodIdx || 0) + (side ? 4 : 0)) * W, 0, W, H, x, y, dw, dh);
  // tương thích cũ: av.glasses (bool) → kính vuông; mới: av.acc (số 0-19)
  const accI = typeof av.acc === "number" ? av.acc : (av.glasses ? 0 : -1);
  if (accI >= 0 && accI < ACC_COUNT) {
    const dx = side && SIDE_SHIFT_ACCS.has(accI) ? 3 * scale : 0;
    ctx.drawImage(b.acc, accI * W, 0, W, H, x + dx, y, dw, dh);
  }
  return true;
}
