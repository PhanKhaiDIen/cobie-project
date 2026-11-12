// CỬA HÀNG GÓC BÀN + LỘ TRÌNH THĂNG CHỨC — mở bằng nút 🛒 trên thanh.
// Đọc / ghi chrome.storage.local (KHÔNG gửi đi đâu). Trang này chỉ ghi coinsSpent / ownedDecor /
// deskDecor; xu kiếm được + kinh nghiệm do background.js ghi (xem src/shared/career.js).
const $ = (s) => document.querySelector(s);
const pv = $("#preview"), pg = pv.getContext("2d");
pg.imageSmoothingEnabled = false;
let cfg = {};
let trial = null;          // { slot, id } đang XEM THỬ trên ô xem trước (chưa mua)

/* ---------------- ô xem trước: ghế + bàn + nhân vật, vẽ bằng đúng code của cảnh ---------------- */
function drawPreview(t) {
  const Wr = pv.width, Hr = pv.height;
  const W = Math.floor(Wr / SCENE_SCALE), H = Math.floor(Hr / SCENE_SCALE);
  const ctx = scaledCtx(pg, SCENE_SCALE, W, H, Wr, Hr);
  const f = Math.floor(t / 280), fy = H - 10, cy = fy - 48, sx = 18, deskX = sx + 28;
  const P = HI_DAY;
  const rank = RANKS[rankIndex(cfg.careerMinutes)];
  const decor = deskDecorOf(cfg);
  if (trial) decor[trial.slot] = trial.id;
  ctx.clearRect();
  px(ctx, 0, 0, W, fy, "#9ED4E8");                                    // kính nhìn ra trời
  px(ctx, 0, fy - 22, W, 22, "#B9DCEA");
  [0.33, 0.8].forEach((p) => px(ctx, (W * p) | 0, 0, 2, fy, P.frame));
  px(ctx, 0, fy, W, H - fy, P.floorA); px(ctx, 0, fy, W, 1, P.floorLn);
  if (rank.rug) spRankRug(ctx, sx, fy);
  spSeatChair(ctx, sx, fy, rank.chair);
  if (Sheets.ready) drawChar(ctx, cfg.avatar || {}, f % 2 ? BODY_SIT1 : BODY_SIT2, "focus", sx, cy, 2.0);
  spModernDesk(ctx, deskX, fy, P, true, f, 0, false);
  spDecorLeft(ctx, decor.left, deskX, fy, f);
  spDecorRight(ctx, decor.right, deskX, fy, f, false);
  spDecorFloor(ctx, decor.floor, deskX, fy, f);
  if (rank.plate) spNamePlate(ctx, deskX, fy, rank.plate);
}
let lastT = 0;
function loop(t) {
  requestAnimationFrame(loop);
  if (document.hidden || t - lastT < 100) return;
  lastT = t;
  drawPreview(t);
}

/* ---------------- thẻ cấp bậc + lộ trình ---------------- */
function renderRank() {
  const pr = careerProgress(Math.max(0, cfg.careerMinutes || 0));
  $("#rankName").textContent = pr.rank.name;
  $("#coinNum").textContent = fmtMoney(coinBalance(cfg));
  $("#rankBar").style.width = Math.round(pr.pct) + "%";
  $("#rankNext").textContent = pr.next
    ? `Còn ${hoursLeftText(pr.hoursLeft)} nữa lên ${pr.next.name} → lương ${payText(pr.idx + 1)}, ${RANK_PERKS[pr.idx + 1]}`
    : "Đỉnh cao sự nghiệp. Không còn ai để báo cáo.";
  $("#earn").textContent = `Lương ${pr.rank.name.toLowerCase()}: ${payText(pr.idx)} (làm, họp) · tăng ca x2 · ` +
    `ngày lương thưởng ${fmtMoney(paydayBonusOf(pr.idx))}. Lên cấp là tăng lương.`;
  $("#ranks").innerHTML = "";
  RANKS.forEach((r, i) => {
    const d = document.createElement("div");
    d.className = "px-paper" + (i === pr.idx ? " cur" : i < pr.idx ? " done" : "");
    d.innerHTML = `<i class="chip-col"></i><b></b><em></em><span></span>`;
    d.querySelector(".chip-col").style.background = r.card;          // màu thẻ nhân viên của cấp
    d.querySelector("b").textContent = r.name;
    d.querySelector("em").textContent = i ? r.t : "bắt đầu";
    d.querySelector("em").title = r.h + " giờ làm + họp";
    d.querySelector("span").textContent = "Lương " + payText(i) + ". " + RANK_PERKS[i];
    $("#ranks").appendChild(d);
  });
}

/* ---------------- cửa hàng ---------------- */
function say(text, err) {
  const m = $("#msg");
  m.textContent = text; m.className = err ? "err" : "";
}
function renderShop() {
  const owned = ownedDecorOf(cfg), decor = deskDecorOf(cfg), lvl = rankIndex(cfg.careerMinutes), bal = coinBalance(cfg);
  const root = $("#shop");
  root.innerHTML = "";
  for (const slot of Object.keys(DECOR_SLOTS)) {
    const h = document.createElement("h2");
    h.textContent = DECOR_SLOTS[slot];
    root.appendChild(h);
    const grid = document.createElement("div");
    grid.className = "grid";
    const items = [{ id: "", slot, name: "Để trống", price: 0 }, ...DECOR_ITEMS.filter((it) => it.slot === slot)];
    for (const it of items) {
      const has = it.id === "" || owned.has(it.id), on = decor[slot] === it.id, locked = !has && (it.lv || 0) > lvl;
      const card = document.createElement("div");
      card.className = "item px-paper" + (on ? " on" : "") + (locked ? " locked" : "") +
                       (trial && trial.slot === slot && trial.id === it.id && !on ? " trial" : "");
      card.innerHTML = `<b></b><div class="row"><span class="price"></span><button class="key"></button></div>`;
      card.querySelector("b").textContent = it.name;
      const price = card.querySelector(".price");
      price.textContent = has ? (it.id ? "đã có" : "") : locked ? "cần " + RANKS[it.lv].name : fmtMoney(it.price);
      if (has || locked) price.classList.add("owned");
      const btn = card.querySelector("button");
      if (on) { btn.innerHTML = pxIcon("check") + "Đang bày"; btn.className = "key leaf"; btn.disabled = true; }
      else if (has) { btn.textContent = "Bày lên bàn"; btn.className = "key plain"; btn.onclick = (e) => { e.stopPropagation(); equip(slot, it.id); }; }
      else if (locked) { btn.innerHTML = pxIcon("lock") + "Khoá"; btn.className = "key plain"; btn.disabled = true; }
      else { btn.innerHTML = pxIcon("coin") + "Mua"; btn.disabled = bal < it.price; btn.onclick = (e) => { e.stopPropagation(); buy(it); }; }
      // bấm vào thẻ = XEM THỬ trên ô xem trước (kể cả món chưa mua / bị khoá)
      card.onclick = () => {
        trial = on ? null : { slot, id: it.id };
        $("#trialNote").textContent = trial ? "Đang xem thử: " + it.name + (has ? "" : " (chưa mua)") : "";
        renderShop();
      };
      grid.appendChild(card);
    }
    root.appendChild(grid);
  }
}

async function equip(slot, id) {
  const cur = await chrome.storage.local.get(["deskDecor"]);
  const deskDecor = { ...DEFAULT_DECOR, ...(cur.deskDecor || {}), [slot]: id };
  await chrome.storage.local.set({ deskDecor });
  trial = null; $("#trialNote").textContent = "";
  say(id ? "Đã bày lên bàn — nhìn xuống thanh dưới nhé!" : "Đã dọn trống chỗ này.");
}
async function buy(it) {
  // đọc lại số liệu MỚI NHẤT trước khi trừ xu (background có thể vừa cộng thêm)
  const cur = await chrome.storage.local.get(null);
  const lvl = rankIndex(cur.careerMinutes);
  if ((it.lv || 0) > lvl) return say("Cần lên " + RANKS[it.lv].name + " mới mua được.", true);
  if (ownedDecorOf(cur).has(it.id)) return equip(it.slot, it.id);
  if (coinBalance(cur) < it.price) return say(`Chưa đủ tiền: cần ${fmtMoney(it.price)}, đang có ${fmtMoney(coinBalance(cur))}.`, true);
  await chrome.storage.local.set({
    coinsSpent: (cur.coinsSpent || 0) + it.price,
    ownedDecor: [...(cur.ownedDecor || []), it.id],
    deskDecor: { ...DEFAULT_DECOR, ...(cur.deskDecor || {}), [it.slot]: it.id },
  });
  trial = null; $("#trialNote").textContent = "";
  say(`Đã mua ${it.name} (−${fmtMoney(it.price)}) và bày lên bàn!`);
}

chrome.storage.onChanged.addListener((changes) => {
  for (const k in changes) cfg[k] = changes[k].newValue;
  renderRank();
  renderShop();
});

(async () => {
  cfg = await chrome.storage.local.get(null);
  renderRank();
  renderShop();
  requestAnimationFrame(loop);
})();
