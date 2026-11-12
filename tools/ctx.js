#!/usr/bin/env node
// LỆNH NGỮ CẢNH cho skill sprite-lean — in gọn (< 3 KB / key) thứ cần để vẽ/sửa cảnh, đạo cụ,
// sự kiện trong src/art/scenes-strip.js mà KHÔNG phải đọc cả file (~1000 dòng).
//
//   node tools/ctx.js list                  mọi key (cảnh / hàm sp* / ev* / helper) + dòng
//   node tools/ctx.js anchors               hệ toạ độ, mốc neo nhân vật, API vẽ
//   node tools/ctx.js palette               bảng màu PAL_DAY / PAL_NIGHT / HI_*
//   node tools/ctx.js <key…>                tóm tắt key: dòng, màu dùng, hàm gọi, code
//   node tools/ctx.js <key> --lines a-b     in đúng đoạn dòng a-b (tối đa 60 dòng)
// key = tên cảnh (working overtime meeting break slacking salary home off) hoặc tên hàm.
"use strict";
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "..", "src", "art", "scenes-strip.js");
const SRC = fs.readFileSync(FILE, "utf8").split(/\r?\n/);
const CAP = 3000;            // byte tối đa mỗi key
const CUT = 150;             // cắt mỗi dòng code

const SCENES = {
  working: "officeHigh", overtime: "officeHigh", meeting: "sceneMeet", break: "sceneBreakRoom",
  slacking: "officeHigh", salary: "sceneSalaryDay", home: "sceneStreet", off: "sceneSleep",
};

// hàm top-level: từ "function name(" tới dòng "}" đầu tiên ở cột 0
function functions() {
  const out = [];
  for (let i = 0; i < SRC.length; i++) {
    const m = SRC[i].match(/^function (\w+)\s*\(([^)]*)\)/);
    if (!m) continue;
    let end = i;
    if (!/\}\s*$/.test(SRC[i]) || /\{\s*$/.test(SRC[i])) {
      for (let j = i + 1; j < SRC.length; j++) if (/^\}/.test(SRC[j])) { end = j; break; }
    }
    const doc = (SRC[i].match(/\/\/\s*(.*)$/) || [])[1] || "";
    out.push({ name: m[1], args: m[2], a: i + 1, b: end + 1, doc });
  }
  return out;
}
const FNS = functions();
const byName = Object.fromEntries(FNS.map((f) => [f.name, f]));

// cắt theo BYTE (tiếng Việt 2-3 byte/ký tự)
function capBytes(s) {
  while (Buffer.byteLength(s) > CAP) s = s.slice(0, s.lastIndexOf("\n"));
  return s;
}
function clip(s) { return s.length > CUT ? s.slice(0, CUT) + "…" : s; }
function lines(a, b) {
  const r = [];
  for (let i = a; i <= b && i <= SRC.length; i++) r.push(`${String(i).padStart(4)} ${clip(SRC[i - 1])}`);
  return r.join("\n");
}

function anchors() {
  return [
    "HỆ TOẠ ĐỘ (logic): scenes vẽ trên hộp nhân vật 32×48; renderStrip bọc ctx bằng scaledCtx ×1.5",
    "  (SCENE_SCALE) → mỗi cạnh rect làm tròn riêng. W,H logic = canvas thật / 1.5 (H ≈ 64…106).",
    "  fy = H - 10 (mặt sàn) · cy = fy - 48 (đỉnh hộp nhân vật đứng) · groundBand vẽ sàn fy..H.",
    "  Tường kính văn phòng: skyB = H - 26 · sự kiện ngoài trời đọc CUR_H.",
    "VẼ: px(ctx,x,y,w,h,'#hex') · dither(ctx,x,y,w,h,'#hex',step=2) · ctx.fillText (font px tự ×1.5).",
    "NHÂN VẬT: drawChar(ctx, av, BODY_*, mood, x, y, 2.0, flip=false)  (x,y = góc trên-trái hộp 32×48)",
    "  BODY_STAND WALK1 WALK2 (đi thẳng) TYPE1 TYPE2 PHONE COFFEE DANCE1/2 SIT1 SIT2 WALKS1 WALKS2 (đi",
    "  ngang nhìn PHẢI; flip=true khi đi sang trái). mood: focus|happy|tired|sneaky.",
    "  Sprite thật 48×72 (khung 64, dư 8px mỗi bên) = hộp 32×48 logic. Sprite TỰ cầm cốc (COFFEE) và",
    "  điện thoại (PHONE) — đừng vẽ thêm. Ngồi: tay gõ chạm mép bàn fy-26.",
    "NPC: STAFF[0..3], BOSS (model riêng), COURIER CLEANER SHIPPER ITGUY — av {gender,skin,hairColor,",
    "  shirt,hair 0-9,wear 0-7}. Văn phòng: SLOTS (5 chỗ, player slot 2), staffMood(idx,f).",
    "SỰ KIỆN: officeEvent(t,night) → {type,k 0..1}; FORCE_EVENT={type,k}, FORCE_HOUR ép khi test.",
    "  Sự kiện nhắm bàn NPC phải thêm type vào SLOT_EVENTS.",
    "PREVIEW: node tools/peek.js <cảnh|ev:N> [--k 0.5] [--hour 21] → preview/peek.png",
  ].join("\n");
}

function palette() {
  const out = [];
  for (const name of ["PAL_DAY", "PAL_NIGHT"]) {
    const pal = fs.readFileSync(path.join(__dirname, "..", "src", "art", "palette.js"), "utf8");
    const m = pal.match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\};`));
    if (m) out.push(`${name}: ` + m[1].replace(/\s+/g, " ").replace(/\/\/[^\n]*/g, "").trim());
  }
  for (const name of ["HI_DAY", "HI_NIGHT", "SKY_PHASES"]) {
    const i = SRC.findIndex((l) => l.startsWith(`const ${name} =`));
    if (i < 0) continue;
    let j = i; while (j < SRC.length && !/^\};/.test(SRC[j])) j++;
    out.push(`${name} (scenes:${i + 1}): ` + SRC.slice(i + 1, j).join(" ").replace(/\s+/g, " ").trim());
  }
  return out.map(clip).join("\n");
}

function summary(key, range) {
  const fnName = SCENES[key] || key;
  const f = byName[fnName];
  if (!f) return `? không có key "${key}" — chạy: node tools/ctx.js list`;
  const body = SRC.slice(f.a - 1, f.b).join("\n");
  const colors = [...new Set(body.match(/#[0-9A-Fa-f]{6}\b/g) || [])];
  const palKeys = [...new Set((body.match(/\bP\.(\w+)/g) || []).map((s) => s.slice(2)))];
  const calls = [...new Set((body.match(/\b(sp\w+|ev[A-Z]\w*|groundBand|skyline|skyReal|spClock|drawChar)\s*\(/g) || [])
    .map((s) => s.replace(/\s*\($/, "")))].filter((n) => n !== fnName);
  const bodies = [...new Set(body.match(/\bBODY_\w+/g) || [])];
  let out = `## ${key}${fnName !== key ? " → " + fnName : ""}(${f.args})  scenes-strip.js:${f.a}-${f.b} (${f.b - f.a + 1} dòng)`;
  if (f.doc) out += `\n  ${f.doc}`;
  if (calls.length) out += `\n  gọi: ${calls.join(" ")}`;
  if (bodies.length) out += `\n  tư thế: ${bodies.join(" ")}`;
  if (palKeys.length) out += `\n  P.*: ${palKeys.join(" ")}`;
  if (colors.length) out += `\n  màu: ${colors.slice(0, 40).join(" ")}${colors.length > 40 ? " …" : ""}`;
  if (range) {
    const [a, b] = range.split("-").map(Number);
    return out + "\n" + lines(a, Math.min(b, a + 59));
  }
  if (f.b - f.a < 45) return capBytes(out + "\n" + lines(f.a, f.b));
  // hàm dài: chỉ dàn ý = dòng có chú thích / drawChar / gọi hàm vẽ con / rẽ nhánh sự kiện
  const outline = [];
  for (let i = f.a; i <= f.b; i++) {
    const l = SRC[i - 1];
    if (/\/\/|drawChar|\bsp\w+\(|\bev[A-Z]\w*\(|type === \d+|^\s*(if|else if) \(ev/.test(l)) outline.push(i);
  }
  out += `\n  (hàm dài — dàn ý; xem đoạn: node tools/ctx.js ${key} --lines a-b)`;
  for (const i of outline) {
    const s = `\n${String(i).padStart(4)} ${clip(SRC[i - 1].trim())}`;
    if (Buffer.byteLength(out + s) > CAP - 60) { out += "\n  … (cắt ở 3 KB — dùng --lines)"; break; }
    out += s;
  }
  return out;
}

function list() {
  const sc = Object.entries(SCENES).map(([k, v]) => `${k}→${v}`).join(" ");
  const groups = { "cảnh": [], "đạo cụ sp*": [], "sự kiện ev*": [], "khác": [] };
  for (const f of FNS) {
    const g = /^scene|^officeHigh/.test(f.name) ? "cảnh" : /^sp/.test(f.name) ? "đạo cụ sp*"
      : /^ev[A-Z]/.test(f.name) ? "sự kiện ev*" : "khác";
    groups[g].push(`${f.name}:${f.a}-${f.b}`);
  }
  return `CẢNH: ${sc}\n` + Object.entries(groups).map(([g, a]) => `${g}: ${a.join(" ")}`).join("\n");
}

const argv = process.argv.slice(2);
if (!argv.length) { console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 10).join("\n")); process.exit(0); }
const li = argv.indexOf("--lines");
const range = li >= 0 ? argv.splice(li, 2)[1] : null;
const out = argv.map((k) => (k === "list" ? list() : k === "anchors" ? anchors() : k === "palette" ? palette()
  : summary(k, range)));
console.log(out.join("\n\n"));
