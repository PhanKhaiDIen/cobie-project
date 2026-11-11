// Màn TẠO NHÂN VẬT — v9: giới tính + màu da/tóc/áo, 10 kiểu tóc, 8 bộ đồ, tab thông tin.
// Panel trạng thái + dải cảnh nằm chung trong bar.html.
const $ = (s) => document.querySelector(s);

let cfg = null;
let rafId = null;

async function load() {
  cfg = await chrome.storage.local.get(null);
  showCreator();
}

function showCreator() {
  if (rafId) cancelAnimationFrame(rafId);

  // normalizeAv (charsheet.js) điền mặc định; field cũ (hair/top/acc...) giữ nguyên cho tương thích
  const av = normalizeAv({ gender: 0, skin: 0, hair: 0, hairColor: 0, shirt: 0, glasses: false,
                           outfit: 1, acc: -1, ...(cfg.avatar || {}) });
  const cv = $("#previewCv");
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  // hiển thị theo bội số nguyên pixel thiết bị → preview luôn sắc nét
  const dpr = window.devicePixelRatio || 1;
  const pz = Math.max(3, Math.floor(3 * dpr));
  cv.style.width = (cv.width * pz / dpr) + "px";
  cv.style.height = (cv.height * pz / dpr) + "px";

  const renderPreview = (t = 0) => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const f = Math.floor(t / 400) % 2;
    // thân 48×72 vẽ 1:1 (px 4 → scale 1), khung sheet dư 8px mỗi bên
    drawChar(ctx, av, f ? BODY_STAND : BODY_WALK1, "happy", 8, 2, 4);
  };
  const previewLoop = (t) => {
    renderPreview(t);
    rafId = requestAnimationFrame(previewLoop);
  };
  rafId = requestAnimationFrame(previewLoop);

  /* ---- chuyển tab ---- */
  document.querySelectorAll("#tabBar button").forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll("#tabBar button").forEach((x) => x.classList.toggle("on", x === b));
      document.querySelectorAll(".tab-pane").forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
    };
  });

  /* ---- các bộ chọn ---- */
  const makeSwatches = (el, colors, key) => {
    el.innerHTML = "";
    colors.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "sw" + (av[key] === i ? " on" : "");
      b.style.background = c;
      b.onclick = () => { av[key] = i; syncSwatches(); };
      el.appendChild(b);
    });
  };
  // Một key có thể có NHIỀU nhóm chip (vd top = ÁO NGẮN + ÁO DÀI):
  // bấm ở nhóm nào cũng render lại mọi nhóm cùng key để bỏ chọn nhóm kia.
  const chipGroups = {};   // key -> [renderFn]
  const makeChips = (el, items, key) => {
    const render = () => {
      el.innerHTML = "";
      items.forEach(([idx, name]) => {
        const b = document.createElement("button");
        b.className = "chip" + (av[key] === idx ? " on" : "");
        b.textContent = name;
        b.onclick = () => {
          av[key] = idx;
          if (key === "acc") av.glasses = (idx === 0);   // tương thích cũ
          (chipGroups[key] || []).forEach((f) => f());
        };
        el.appendChild(b);
      });
    };
    (chipGroups[key] = chipGroups[key] || []).push(render);
    render();
  };

  const GENDERS = ["Nam", "Nữ"];
  // tên kiểu tóc / bộ đồ khác nhau theo giới → đổi giới thì dựng lại 2 nhóm chip này
  const renderWardrobe = () => {
    const g = av.gender ? 1 : 0;
    chipGroups.hair = []; chipGroups.wear = [];
    makeChips($("#hairSt"), HAIR9_NAMES[g].map((n, i) => [i, n]), "hair");
    makeChips($("#wearSt"), WEAR_NAMES[g].map((n, i) => [i, n]), "wear");
  };
  makeChips($("#genderSt"), GENDERS.map((n, i) => [i, n]), "gender");
  chipGroups.gender.push(renderWardrobe);
  renderWardrobe();
  // màu tóc / màu áo có ở cả tab NGOẠI HÌNH lẫn tab TÓC / ĐỒ cho tiện
  const syncSwatches = () => {
    makeSwatches($("#skinSw"), SKINS, "skin");
    makeSwatches($("#hairSw"), HAIR_COLORS, "hairColor");
    makeSwatches($("#hairSw2"), HAIR_COLORS, "hairColor");
    makeSwatches($("#shirtSw"), SHIRTS, "shirt");
    makeSwatches($("#shirtSw2"), SHIRTS, "shirt");
  };
  syncSwatches();

  if (cfg.name) $("#nameInput").value = cfg.name;
  if (cfg.workStart) $("#startInput").value = cfg.workStart;
  if (cfg.workEnd) $("#endInput").value = cfg.workEnd;
  if (cfg.salaryDay) $("#salaryInput").value = cfg.salaryDay;

  $("#startBtn").onclick = async () => {
    await chrome.storage.local.set({
      configured: true,
      avatar: av,
      name: $("#nameInput").value.trim() || "Bé Na",
      workStart: Math.min(23, Math.max(0, +$("#startInput").value || 9)),
      workEnd: Math.min(24, Math.max(1, +$("#endInput").value || 18)),
      salaryDay: Math.min(31, Math.max(1, +$("#salaryInput").value || 25))
    });
    chrome.runtime.sendMessage("detect-now");
    window.close(); // xong việc → đóng; windows.js sẽ tự mở/focus thanh ngang
  };
}

load();
