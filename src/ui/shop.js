// CỬA HÀNG (TÀI SẢN + GÓC BÀN) + LỘ TRÌNH THĂNG CHỨC — mở bằng nút 🛒 trên thanh.
// Đọc / ghi chrome.storage.local (KHÔNG gửi đi đâu). Trang này chỉ ghi coinsSpent / ownedDecor / deskDecor /
// ownedAssets / house / vehicle; xu kiếm được + kinh nghiệm do background.js ghi (xem src/shared/career.js).
const $ = (s) => document.querySelector(s);
const pv = $("#preview"), pg = pv.getContext("2d");
pg.imageSmoothingEnabled = false;
let cfg = {};
let trial = null;          // { slot, id } đang XEM THỬ trên ô xem trước (chưa mua) — tab tài sản: { asset, id }
let tab = "assets";        // "assets" | "desk"

/* ---------------- ô xem trước TÀI SẢN: cảnh về nhà / phòng ngủ thật, áp món đang xem thử ---------------- */
function drawHomePreview(t) {
  const Wr = pv.width, Hr = pv.height;
  const W = Math.floor(Wr / SCENE_SCALE), H = Math.floor(Hr / SCENE_SCALE);
  const ctx = scaledCtx(pg, SCENE_SCALE, W, H, Wr, Hr);
  const home = homeForScene(cfg);
  if (trial && trial.asset === "house") Object.assign(home, { house: trial.id, houseLv: HOUSES.findIndex((h) => h.id === trial.id) });
  if (trial && trial.asset === "vehicle") home.vehicle = trial.id;
  if (trial && (trial.asset === "furniture" || trial.asset === "seasonal") && !home.furniture.includes(trial.id)) home.furniture = [trial.id, ...home.furniture].slice(0, HOUSES[home.houseLv].room);
  const saved = globalThis.CAREER;
  globalThis.CAREER = { ...(saved || {}), home };
  ctx.clearRect();
  try {
    if (trial && (trial.asset === "furniture" || trial.asset === "seasonal")) sceneSleep(ctx, Math.floor(t / 280), W, H);
    else if (Sheets.ready) {                                         // xe: đang chạy đi làm · nhà: đứng trước nhà
      if (trial && trial.asset === "vehicle") sceneCommute(ctx, cfg.avatar || {}, t, Math.floor(t / 280), W, H, "in", 0.5);
      else sceneHomeLife(ctx, cfg.avatar || {}, t, Math.floor(t / 280), W, H);
    }
  } finally { globalThis.CAREER = saved; }
}

/* ---------------- ô xem trước: ghế + bàn + nhân vật, vẽ bằng đúng code của cảnh ---------------- */
function drawPreview(t) {
  if (tab === "assets") return drawHomePreview(t);
  const Wr = pv.width, Hr = pv.height;
  const W = Math.floor(Wr / SCENE_SCALE), H = Math.floor(Hr / SCENE_SCALE);
  const ctx = scaledCtx(pg, SCENE_SCALE, W, H, Wr, Hr);
  const f = Math.floor(t / 280), fy = H - 10, cy = fy - 48, sx = 18, deskX = sx + 28;
  const P = HI_DAY;
  const rank = RANKS[rankIndex(careerMin(cfg))];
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
  const pr = careerProgress(careerMin(cfg));
  $("#rankName").textContent = pr.rank.name;
  $("#coinNum").textContent = fmtMoney(coinBalance(cfg));
  $("#rankBar").style.width = Math.round(pr.pct) + "%";
  $("#rankNext").textContent = pr.next
    ? `Còn ${hoursLeftText(pr.hoursLeft)} nữa lên ${pr.next.name} → lương ${payText(pr.idx + 1, cfg.jobHops || 0)}, ${RANK_PERKS[pr.idx + 1]}`
    : "Đỉnh cao sự nghiệp. Không còn ai để báo cáo.";
  $("#earn").textContent = `Lương ${pr.rank.name.toLowerCase()}: ${payText(pr.idx, cfg.jobHops || 0)} (làm, họp) · tăng ca x2 · ` +
    `ngày lương thưởng ${fmtMoney(paydayBonusOf(pr.idx, cfg.jobHops || 0))}. Lên cấp là tăng lương.` +
    (loanLeft(cfg) > 0 ? ` Đang trả góp: còn nợ ${fmtMoney(loanLeft(cfg))}, trừ ${fmtMoney(loanToday(cfg))}/ngày.` : "");
  $("#ranks").innerHTML = "";
  RANKS.forEach((r, i) => {
    const d = document.createElement("div");
    d.className = "px-paper" + (i === pr.idx ? " cur" : i < pr.idx ? " done" : "");
    d.innerHTML = `<i class="chip-col"></i><b></b><em></em><span></span>`;
    d.querySelector(".chip-col").style.background = r.card;          // màu thẻ nhân viên của cấp
    d.querySelector("b").textContent = r.name;
    d.querySelector("em").textContent = i ? r.t : "bắt đầu";
    d.querySelector("em").title = r.h + " giờ làm + họp";
    d.querySelector("span").textContent = "Lương " + payText(i, cfg.jobHops || 0) + ". " + RANK_PERKS[i];
    $("#ranks").appendChild(d);
  });
  renderHop(pr);
}

/* ---------------- NHẢY VIỆC: lên Chủ tịch → sang công ty mới, về thực tập, lương ×HOP_PAY, giữ tiền + tài sản ---------------- */
function renderHop(pr) {
  const box = $("#hop"), co = companyOf(cfg), hops = cfg.jobHops || 0;
  $("#rankName").textContent = pr.rank.name + " · " + co.name;
  box.innerHTML = "";
  const note = document.createElement("div");
  note.className = "hop-note";
  if (pr.idx < RANKS.length - 1) {
    note.textContent = (hops ? `Đã qua ${hops + 1} công ty, lương đang ×${String(+hopFactor(cfg).toFixed(2)).replace(".", ",")}. ` : "") +
      "Lên Chủ tịch sẽ được nhảy việc sang công ty khác: văn phòng mới, lương khởi điểm ×1,5.";
    box.appendChild(note);
    return;
  }
  note.textContent = `Đã lên đỉnh ở ${co.name}. Nhảy việc: về thực tập ở công ty mới nhưng lương ×1,5, giữ nguyên tiền, nhà, xe, sổ sưu tầm.`;
  box.appendChild(note);
  const grid = document.createElement("div");
  grid.className = "grid";
  COMPANIES.filter((c) => c.id !== co.id).forEach((c) => {
    const card = document.createElement("div");
    card.className = "item px-paper";
    card.innerHTML = `<b></b><span class="desc"></span><div class="row"><span class="price"></span><button class="key"></button></div>`;
    card.querySelector("b").textContent = c.name;
    card.querySelector(".desc").textContent = c.desc;
    card.querySelector(".price").textContent = "Thực tập " + payText(0, hops + 1);
    const btn = card.querySelector("button");
    btn.textContent = "Nộp đơn";
    btn.onclick = () => jobHop(c);
    grid.appendChild(card);
  });
  box.appendChild(grid);
}
async function jobHop(c) {
  const cur = await chrome.storage.local.get(null);
  if (rankIndex(careerMin(cur)) < RANKS.length - 1) return say("Phải lên Chủ tịch mới nhảy việc được.", true);
  if (!confirm(`Nghỉ việc ở ${companyOf(cur).name} để sang ${c.name}?\nVề lại thực tập sinh, lương ×1,5, giữ nguyên tiền và tài sản.`)) return;
  await chrome.storage.local.set({
    careerOffset: cur.careerMinutes || 0, jobHops: (cur.jobHops || 0) + 1, company: c.id,
    careerLevelSeen: 0,                                            // bar ăn mừng lại từng cấp ở công ty mới
  });
  say(`Chào mừng tới ${c.name}! Ngày đầu đi làm nhớ mang theo CV.`);
}

/* ---------------- cửa hàng ---------------- */
function say(text, err) {
  const m = $("#msg");
  m.textContent = text; m.className = err ? "err" : "";
}
function renderShop() {
  const owned = ownedDecorOf(cfg), decor = deskDecorOf(cfg), lvl = rankIndex(careerMin(cfg)), bal = coinBalance(cfg);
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
  const lvl = rankIndex(careerMin(cur));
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

/* ---------------- TÀI SẢN: nhà · xe · nội thất ---------------- */
function renderAssets() {
  const own = ownedAssetsOf(cfg), home = homeForScene(cfg), bal = coinBalance(cfg), room = HOUSES[home.houseLv].room;
  const root = $("#assets");
  root.innerHTML = "";
  for (const [group, [title, list]] of Object.entries(ASSET_GROUPS)) {
    const h = document.createElement("h2");
    h.textContent = title + (group === "furniture" ? ` · ${home.furniture.length}/${room} chỗ bày (nhà to bày được nhiều hơn)` : "");
    root.appendChild(h);
    const grid = document.createElement("div");
    grid.className = "grid";
    for (const it of list) {
      const has = own.has(it.id), room = group === "furniture" || group === "seasonal";
      const on = room ? home.furniture.includes(it.id) : home[group] === it.id;
      // đồ theo mùa: chỉ bán khi đang treo trang trí dịp đó (holidayDecor scenes-fest.js); mua rồi thì giữ mãi
      const offSeason = it.season && !has && !it.season.includes(typeof holidayDecor === "function" ? holidayDecor() : "");
      const card = document.createElement("div");
      card.className = "item px-paper" + (on ? " on" : "") + (trial && trial.asset === group && trial.id === it.id && !on ? " trial" : "");
      card.innerHTML = `<b></b><div class="row"><span class="price"></span><button class="key"></button></div>`;
      card.querySelector("b").textContent = it.name;
      const price = card.querySelector(".price");
      price.textContent = has ? (it.price ? "đã có" : "có sẵn")
        : offSeason ? "chỉ bán dịp " + it.season.map((s) => SEASON_NAME[s]).join(", ") : fmtMoney(it.price);
      if (has || offSeason) price.classList.add("owned");
      if (offSeason) card.classList.add("locked");
      const btn = card.querySelector("button");
      if (on) { btn.innerHTML = pxIcon("check") + (room ? "Đang bày" : "Đang dùng"); btn.className = "key leaf"; btn.disabled = true; }
      else if (offSeason) { btn.innerHTML = pxIcon("lock") + "Hết mùa"; btn.className = "key plain"; btn.disabled = true; }
      else if (has && !room) { btn.textContent = group === "house" ? "Dọn về ở" : "Đi xe này"; btn.className = "key plain"; btn.onclick = (e) => { e.stopPropagation(); useAsset(group, it.id); }; }
      else if (has) { btn.textContent = "Hết chỗ"; btn.className = "key plain"; btn.disabled = true; }
      else {
        btn.innerHTML = pxIcon("coin") + "Mua"; btn.disabled = bal < it.price; btn.onclick = (e) => { e.stopPropagation(); buyAsset(group, it); };
        if (!room && it.price >= LOAN_MIN) {                         // nhà / xe đắt: trả góp 30% trước, còn lại trừ mỗi ngày
          const plan = loanPlan(it.price), lb = document.createElement("button");
          lb.className = "key plain"; lb.textContent = "Góp " + fmtMoney(plan.down, true);
          lb.title = `Trả trước ${fmtMoney(plan.down)}, sau đó trừ ${fmtMoney(plan.per)}/ngày trong ${plan.n} ngày (lãi ${LOAN_RATE * 100}%)`;
          lb.disabled = bal < plan.down;
          lb.onclick = (e) => { e.stopPropagation(); buyAsset(group, it, true); };
          btn.after(lb);
        }
      }
      card.onclick = () => {
        trial = on ? null : { asset: group, id: it.id };
        $("#trialNote").textContent = trial ? "Đang xem thử: " + it.name + (has ? "" : " (chưa mua)") : "";
        renderAssets();
      };
      grid.appendChild(card);
    }
    root.appendChild(grid);
  }
}
async function useAsset(group, id) {
  await chrome.storage.local.set({ [group]: id, ...(group === "house" ? { houseMovedAt: Date.now() } : {}) });   // tân gia
  trial = null; $("#trialNote").textContent = "";
  say(group === "house" ? "Đã dọn về nhà mới — tối nay về là thấy!" : "Mai đi làm bằng xe này nhé!");
}
async function buyAsset(group, it, loan) {
  const cur = await chrome.storage.local.get(null);               // số dư MỚI NHẤT
  const room = group === "furniture" || group === "seasonal";
  if (ownedAssetsOf(cur).has(it.id)) return room ? null : useAsset(group, it.id);
  if (it.season && !it.season.includes(holidayDecor())) return say("Món này chỉ bán trong dịp lễ của nó.", true);
  const bal = coinBalance(cur), plan = loan ? loanPlan(it.price) : null, pay = plan ? plan.down : it.price;
  if (bal < 0) return say("Đang trễ hạn trả góp — ngân hàng không cho mua thêm!", true);
  if (bal < pay) return say(`Chưa đủ tiền: cần ${fmtMoney(pay)}, đang có ${fmtMoney(bal)}.`, true);
  const upd = { coinsSpent: (cur.coinsSpent || 0) + pay, ownedAssets: [...(cur.ownedAssets || []), it.id] };
  if (plan) upd.loans = [...(cur.loans || []), { id: it.id, start: dayStart(Date.now()), per: plan.per, n: plan.n }];
  if (!room) upd[group] = it.id;                                   // nhà / xe mua xong dùng luôn
  if (group === "house") upd.houseMovedAt = Date.now();            // tiệc tân gia 24 giờ
  await chrome.storage.local.set(upd);
  trial = null; $("#trialNote").textContent = "";
  say(`Đã ${plan ? "góp" : "mua"} ${it.name} (−${fmtMoney(pay)})!` + (plan ? ` Từ mai trừ ${fmtMoney(plan.per)}/ngày × ${plan.n} ngày.` : "") +
      (group === "house" ? " Chúc mừng tân gia!" : ""));
}
function setTab(name) {
  tab = name; trial = null; $("#trialNote").textContent = "";
  document.querySelectorAll("#shopTabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
  $("#assets").hidden = name !== "assets";
  $("#shop").hidden = name !== "desk";
  // tài sản: khung xem trước RỘNG (nhà + xe), góc bàn: khung cũ
  pv.width = name === "assets" ? 360 : 180;
  pv.classList.toggle("wide", name === "assets");
  pg.imageSmoothingEnabled = false;
}
document.querySelectorAll("#shopTabs button").forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));

chrome.storage.onChanged.addListener((changes) => {
  for (const k in changes) cfg[k] = changes[k].newValue;
  renderRank();
  renderShop();
  renderAssets();
});

(async () => {
  cfg = await chrome.storage.local.get(null);
  renderRank();
  renderShop();
  renderAssets();
  setTab("assets");
  requestAnimationFrame(loop);
})();
