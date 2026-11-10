// Màn TẠO NHÂN VẬT — chia TAB vì nhiều lựa chọn (20 tóc, 20 phụ kiện...).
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

  const av = { gender: 0, skin: 0, hair: 0, hairColor: 0, shirt: 0, glasses: false, outfit: 1, acc: -1,
             ...(cfg.avatar || {}) };
  const cv = $("#previewCv");
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const renderPreview = (t = 0) => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const f = Math.floor(t / 400) % 2;
    drawChar(ctx, av, f ? BODY_STAND : BODY_WALK1, "happy", 6, 5, 4 / 1.0);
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
      b.onclick = () => { av[key] = i; makeSwatches(el, colors, key); };
      el.appendChild(b);
    });
  };
  const makeChips = (el, names, key, offset = 0) => {
    el.innerHTML = "";
    names.forEach((n, i) => {
      const idx = i + offset;
      const b = document.createElement("button");
      b.className = "chip" + (av[key] === idx ? " on" : "");
      b.textContent = n;
      b.onclick = () => {
        av[key] = idx;
        if (key === "acc") av.glasses = (idx === 0);   // tương thích cũ
        makeChips(el, names, key, offset);
      };
      el.appendChild(b);
    });
  };

  const GENDERS = ["Nam", "Nữ"];
  const OUTFITS = ["Áo thun", "Sơ mi", "Vest", "Hoodie", "Len cổ lọ", "Đầm"];
  const ACCS = ["Không", "Kính vuông", "Kính tròn", "Kính râm", "Kính mắt mèo", "Tai nghe", "AirPods",
                "Khăn đỏ", "Khăn len", "Nơ bướm", "Thẻ nhân viên", "Beret", "Mũ len", "Băng đô",
                "Nơ cài tóc", "Hoa cài", "Khuyên tai", "Vòng ngọc trai", "Râu quai nón", "Ria mép", "Tàn nhang"];

  makeChips($("#genderSt"), GENDERS, "gender");
  makeSwatches($("#skinSw"), SKINS, "skin");
  makeSwatches($("#hairSw"), HAIR_COLORS, "hairColor");
  makeSwatches($("#shirtSw"), SHIRTS, "shirt");
  makeChips($("#hairSt"), HAIR_STYLES, "hair");
  makeChips($("#outfitSt"), OUTFITS, "outfit");
  makeChips($("#accSt"), ACCS, "acc", -1);        // "Không" = -1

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
