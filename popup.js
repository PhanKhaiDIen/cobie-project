const $ = (s) => document.querySelector(s);

let cfg = null;
let demoState = null;
let rafId = null;

async function load() {
  cfg = await chrome.storage.local.get(null);
  if (!cfg.configured) showCreator();
  else showLife();
}

/* ---------------- TẠO NHÂN VẬT ---------------- */

function showCreator() {
  $("#creator").hidden = false;
  $("#life").hidden = true;
  if (rafId) cancelAnimationFrame(rafId);

  const av = cfg.avatar || { skin: 0, hair: 0, hairColor: 0, shirt: 0, glasses: false };

  const cv = $("#previewCv");
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const renderPreview = (t = 0) => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const f = Math.floor(t / 400) % 2;
    drawChar(ctx, av, f ? BODY_STAND : BODY_WALK1, "happy", 6, 6, 4 / 1.0);
  };
  // nhịp thở nhẹ trong preview
  let pt = 0;
  const previewLoop = (t) => {
    renderPreview(t);
    if (!$("#creator").hidden) rafId = requestAnimationFrame(previewLoop);
  };
  rafId = requestAnimationFrame(previewLoop);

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

  const makeHairChips = () => {
    const el = $("#hairSt");
    el.innerHTML = "";
    HAIR_STYLES.forEach((n, i) => {
      const b = document.createElement("button");
      b.className = "chip" + (av.hair === i ? " on" : "");
      b.textContent = n;
      b.onclick = () => { av.hair = i; makeHairChips(); };
      el.appendChild(b);
    });
  };

  makeSwatches($("#skinSw"), SKINS, "skin");
  makeSwatches($("#hairSw"), HAIR_COLORS, "hairColor");
  makeSwatches($("#shirtSw"), SHIRTS, "shirt");
  makeHairChips();

  const gBtn = $("#glassesBtn");
  const refreshG = () => {
    gBtn.textContent = av.glasses ? "CÓ ĐEO" : "KHÔNG";
    gBtn.classList.toggle("on", av.glasses);
  };
  gBtn.onclick = () => { av.glasses = !av.glasses; refreshG(); };
  refreshG();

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
    chrome.runtime.sendMessage("detect-now", () => load());
  };
}

/* ---------------- MÀN SỐNG ---------------- */

function daysToSalary() {
  const now = new Date();
  const d = Number(cfg.salaryDay);
  let target = new Date(now.getFullYear(), now.getMonth(), d);
  if (now.getDate() > d) target = new Date(now.getFullYear(), now.getMonth() + 1, d);
  return Math.round((target - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}

let currentState = "off";
let speechTimer = 0;

function setSpeech(state, force) {
  const info = STATE_LABELS[state] || STATE_LABELS.off;
  const sp = $("#speech");
  sp.textContent = info.lines[Math.floor(Math.random() * info.lines.length)];
  sp.classList.remove("pop");
  void sp.offsetWidth;
  sp.classList.add("pop");
}

function setState(state) {
  currentState = state;
  const info = STATE_LABELS[state] || STATE_LABELS.off;
  $("#stateLabel").textContent = info.pill;
  $("#stateLabel").dataset.state = state;
  setSpeech(state, true);
}

function showLife() {
  $("#creator").hidden = true;
  $("#life").hidden = false;
  if (rafId) cancelAnimationFrame(rafId);

  $("#charName").textContent = cfg.name || "Bé Na";
  $("#workMin").textContent = cfg.workMinutesToday || 0;
  $("#meetMin").textContent = cfg.meetingMinutesToday || 0;
  const ds = daysToSalary();
  $("#salaryCount").textContent = ds === 0 ? "!!" : ds;

  const cv = $("#sceneCv");
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  setState(demoState || cfg.state || "off");

  // vòng lặp game
  const loop = (t) => {
    renderScene(ctx, cfg.avatar, currentState, t);
    // đổi câu thoại mỗi ~6 giây
    if (t - speechTimer > 6000) { speechTimer = t; setSpeech(currentState); }
    if (!$("#life").hidden) rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  $("#editBtn").onclick = async () => {
    await chrome.storage.local.set({ configured: false });
    load();
  };

  document.querySelectorAll(".demo-btns button").forEach((b) => {
    b.onclick = () => {
      demoState = b.dataset.demo;
      document.querySelectorAll(".demo-btns button").forEach(x => x.classList.toggle("on", x === b));
      setState(demoState);
    };
  });
}

chrome.storage.onChanged.addListener((changes) => {
  if (changes.state && cfg && cfg.configured && !demoState) {
    setState(changes.state.newValue);
  }
});

chrome.runtime.sendMessage("detect-now", () => load());
