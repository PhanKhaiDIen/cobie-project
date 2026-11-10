// ===== PIXEL ENGINE — vẽ nhân vật & cảnh văn phòng kiểu Task Bar Hero =====
// Mọi thứ vẽ bằng canvas, sprite định nghĩa bằng chuỗi ký tự, không ảnh ngoài.

const SKINS = ["#F2CBA3", "#E2A878", "#B97B4F", "#7D4E2E"];
const HAIR_COLORS = ["#241F1C", "#5C3A22", "#9C7A52", "#B4556E"];
const SHIRTS = ["#3E8E7E", "#4F6BD8", "#C8584E", "#E0A23C", "#7D5BC4"];
const HAIR_STYLES = ["Tóc ngắn", "Tóc dài", "Búi củ hành"];

const PANTS = "#3A4466";
const SHOE = "#20233B";
const OUTLINE = "#191528";
const PAL_DAY = {
  bg:       "#191528",
  wallA:    "#EADFC2", wallB: "#DECFA8", wallLine: "#C9B88E",
  base:     "#6B4A33",
  floorA:   "#C98B52", floorB: "#B5793F", floorLine: "#8F5E31",
  rugA:     "#A8714C", rugB: "#8F5E3E", rugC: "#D9C49A",
  wood:     "#9C6239", woodLit: "#C98B52", woodDk: "#7A4C2B",
  pc:       "#E3DAC4", pcDk: "#C7BCA2", screen: "#3E6E9E", screenLit: "#9ED4E8",
  chair:    "#B5382F", chairDk: "#8C2A24", metal: "#3A4152",
  lamp:     "#3E6E9E", lampDk: "#2C5076",
  paper:    "#F5EFDD", cork: "#A8826B", corkDk: "#8F6B55",
  curtain:  "#7FA8C9", glass: "#C9E3F0",
};
// Bảng màu ban đêm (tăng ca): kế thừa ngày, đè các màu tối
const PAL_NIGHT = {
  ...PAL_DAY,
  wallA: "#3E4258", wallB: "#353A50", wallLine: "#2C3044",
  base: "#232032",
  floorA: "#5C4A3E", floorB: "#4E3E33", floorLine: "#3A2E26",
  rugA: "#4E3E33", rugB: "#403328", rugC: "#6B5A48",
  wood: "#4E3A2C", woodLit: "#6B4F39", woodDk: "#3A2B20",
  pc: "#8F897A", pcDk: "#726C5E",
  cork: "#5C4A3E", corkDk: "#4A3B31",
  curtain: "#3E4F66", glass: "#1A2238",
  paper: "#B5AE9C",
};
function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

// Rải pixel bàn cờ — chuyển màu mềm (vệt nắng, quầng đèn)
function dither(ctx, x, y, w, h, c, step = 2) {
  ctx.fillStyle = c;
  for (let i = 0; i < w; i += step)
    for (let j = 0; j < h; j += step)
      if (((i + j) / step) % 2 === 0) ctx.fillRect(x + i, y + j, 1, 1);
}