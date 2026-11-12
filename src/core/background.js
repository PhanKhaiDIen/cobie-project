// Đồng Nghiệp Ảo — bộ não phát hiện ngữ cảnh.
// Toàn bộ dữ liệu được xử lý và lưu NGAY TRÊN MÁY (chrome.storage.local).
// Không có gì được gửi đi bất cứ đâu.
import "./windows.js";
const MEETING_HOSTS = [
  "meet.google.com",
  "zoom.us",
  "teams.microsoft.com",
  "teams.live.com",
  "whereby.com",
  "webex.com"
];
// Teams còn là app CHAT hằng ngày → chỉ tính "họp" khi tab đang PHÁT TIẾNG (có người nói)
const AUDIBLE_ONLY_MEETING = ["teams.microsoft.com", "teams.live.com"];

const WORK_HOSTS = [
  "docs.google.com", "sheets.google.com", "slides.google.com",
  "drive.google.com", "mail.google.com", "gmail.com",
  "outlook.office.com", "outlook.live.com",
  "notion.so", "notion.site", "atlassian.net", "jira.com",
  "trello.com", "asana.com", "monday.com", "clickup.com",
  "slack.com", "figma.com", "canva.com", "github.com",
  "gitlab.com", "stackoverflow.com", "chat.openai.com", "chatgpt.com",
  "claude.ai", "gemini.google.com", "copilot.microsoft.com",
  "office.com", "sharepoint.com", "onedrive.live.com", "live.com",
  "base.vn", "misa.vn", "fast.com.vn",
  "larksuite.com", "feishu.cn"
];

const SLACK_HOSTS = [
  // mạng xã hội + video
  "facebook.com", "instagram.com", "tiktok.com", "youtube.com", "threads.net", "x.com", "twitter.com",
  "reddit.com", "pinterest.com", "twitch.tv", "bilibili.com", "9gag.com",
  // phim + nhạc
  "netflix.com", "fptplay.vn", "vieon.vn", "tv360.vn", "spotify.com", "zingmp3.vn", "nhaccuatui.com",
  // mua sắm
  "shopee.vn", "lazada.vn", "tiki.vn", "sendo.vn", "dienmayxanh.com", "thegioididong.com",
  // báo + diễn đàn
  "vnexpress.net", "kenh14.vn", "soha.vn", "24h.com.vn", "dantri.com.vn", "znews.vn", "zingnews.vn",
  "tuoitre.vn", "thanhnien.vn", "genk.vn", "cafef.vn", "voz.vn", "tinhte.vn", "webtretho.com",
];

const DEFAULTS = {
  configured: false,
  name: "Bé Na",
  avatar: { gender: 0, skin: 0, hair: 0, hairColor: 0, shirt: 0, glasses: false,
            top: 6, bottom: 0, jacket: -1, jacketColor: 0, acc: -1 },
  workStart: 9,        // giờ bắt đầu làm
  workEnd: 18,         // giờ tan làm
  salaryDay: 25,       // ngày nhận lương hàng tháng
  workSaturday: false, // có làm thứ 7 không (chủ nhật luôn nghỉ) — màn tạo nhân vật ghi
  // runtime
  state: "off",        // off | working | meeting | slacking | break | overtime | home | salary
  lastActive: 0,
  meetingMinutesToday: 0,
  workMinutesToday: 0,
  continuousWork: 0,   // phút làm LIÊN TỤC (reset khi nghỉ) — để nhắc nghỉ kiểu Pomodoro
  // số liệu cho THẺ TỔNG KẾT (reset mỗi ngày, ngày cũ dồn vào history)
  slackMinutesToday: 0, overtimeMinutesToday: 0, maxTabsToday: 0, longestStreakToday: 0,
  bossScoldToday: 0,   // bar.js cộng khi sự kiện "sếp la" xuất hiện
  // THANH "SẾP NGHI NGỜ" 0-100: lướt mạng trong giờ +SUSP_UP / phút, làm-họp-tăng ca −SUSP_DOWN / phút.
  // Đầy → sếp gọi lên phòng (bossCallAt = lúc gọi, bar.js chiếu cảnh riêng ~25 giây) rồi tụt về SUSP_AFTER_CALL.
  suspicion: 0, bossCallAt: 0, bossCallsToday: 0,
  // KPI NGÀY: 3 nhiệm vụ bốc từ KPI_POOL mỗi sáng ngày làm ([{id, text, done}]); xong 1 việc +KPI_COIN xu,
  // đủ 3 → hộp quà +KPI_GIFT xu, kpiDoneFor = ngày đó, chuỗi kpiStreak +1 (ngày làm trượt KPI → về 0; ngày nghỉ giữ).
  quests: [], kpiStreak: 0, kpiDoneFor: "", kpiGiftAt: 0,
  breaksToday: 0, maxSuspToday: 0,   // số lần vào giải lao / mức Sếp nghi cao nhất — cho nhiệm vụ
  realState: "",       // trạng thái THẬT lượt trước (state bị ngày lương đè) — để đếm lần vào giải lao
  dayKeyPrev: "",      // ngày làm trước đó — xét mất chuỗi KPI khi sang ngày mới
  tabCount: 0,         // số tab đang mở (cảnh: ≥ 30 tab là bốc khói)
  history: {},         // { "2026-11-11": {work, meet, slack, ot, tabs, streak, scold} } — giữ 14 ngày
  seenEvents: {},      // sổ sưu tầm: { type: số lần gặp } — bar.js ghi
  friends: [],         // đồng nghiệp thêm bằng mã nhân vật: [{ name, av }] (tối đa 4)
  job: "",             // ngành (it | ketoan | luat | marketing | "") → câu thoại riêng
  dayKey: "",
  reason: "",          // lý do của trạng thái hiện tại (chẩn đoán)
  salaryShownFor: "",  // "YYYY-MM" đã bắn sự kiện lương
  // THĂNG CHỨC + XU (src/shared/career.js). Đồ đã mua / đang bày / cấp đã ăn mừng do shop.js, bar.js
  // ghi — KHÔNG có trong DEFAULTS nên getData() không đọc và detect() không ghi đè.
  careerMinutes: -1,   // tổng phút làm + họp; -1 = chưa khởi tạo → lấy từ lịch sử 14 ngày
  coinPoints: 0,       // 1 điểm / phút làm-họp, thêm 1 / phút tăng ca; 6 điểm = 1 xu
  coinsBonus: 0,       // xu thưởng ngày lương
  paydayBonusFor: "",  // "YYYY-M" đã thưởng ngày lương
  slackHost: ""       // TÊN MIỀN trang giải trí đang xem (vd youtube.com) — cảnh lướt mạng vẽ lại giao diện trang đó trên laptop.
                       // Chỉ lưu tên miền (không đường dẫn / nội dung), xoá khi không còn lướt.
};
const PAYDAY_BONUS = 150;   // = career.js
// LÊN CẤP LÀ TĂNG LƯƠNG: [giờ làm-họp để lên cấp, xu / giờ] — phải khớp RANKS (h, pay) trong career.js
const RANK_PAY = [[0, 10], [18, 12], [42, 15], [72, 20], [120, 28], [180, 40], [270, 60]];
// NHẢY VIỆC (shop.js ghi careerOffset + jobHops): cấp tính lại từ đầu ở công ty mới, lương × 1.5 mỗi lần (HOP_PAY career.js)
const payRate = (careerMin, hop = {}) => {           // hệ số lương của cấp đang giữ (thực tập công ty đầu = 1)
  const m = careerMin - (hop.careerOffset || 0);
  let r = RANK_PAY[0][1];
  for (const [h, pay] of RANK_PAY) if (m / 60 >= h) r = pay;
  return r / 10 * Math.pow(1.5, hop.jobHops || 0);
};
// Mỗi nhiệm vụ: text hiện trên thẻ, ok(d, ctx) = đã đạt, prog(d) = [tiến độ NGẮN hiện trên thẻ, đã trượt?],
// tip = giải thích thêm (chỉ hiện khi rê chuột). "end: true" = nhiệm vụ GIỮ GÌN (không vượt ngưỡng) — chỉ chốt
// khi đã qua giờ tan (ctx.afterWork).
const n0 = (v) => v || 0;
const KPI_POOL = [
  { id: "work120",  text: "Làm đủ 120 phút",               ok: (d) => n0(d.workMinutesToday) >= 120, prog: (d) => [`${n0(d.workMinutesToday)}/120'`] },
  { id: "work240",  text: "Làm đủ 240 phút",               ok: (d) => n0(d.workMinutesToday) >= 240, prog: (d) => [`${n0(d.workMinutesToday)}/240'`] },
  { id: "focus45",  text: "Tập trung 45 phút liền",        ok: (d) => n0(d.longestStreakToday) >= 45,
    prog: (d) => [`${n0(d.longestStreakToday)}/45'`], tip: "tính đoạn làm liền dài nhất hôm nay — rời máy là đếm lại" },
  { id: "focus90",  text: "Tập trung 90 phút liền",        ok: (d) => n0(d.longestStreakToday) >= 90,
    prog: (d) => [`${n0(d.longestStreakToday)}/90'`], tip: "tính đoạn làm liền dài nhất hôm nay — rời máy là đếm lại" },
  { id: "break2",   text: "Giải lao 2 lần",                ok: (d) => n0(d.breaksToday) >= 2,
    prog: (d) => [`${n0(d.breaksToday)}/2`], tip: "rời máy 5 phút trong giờ làm = 1 lần giải lao" },
  { id: "slack20",  text: "Lướt mạng ≤ 20 phút",           end: true, ok: (d) => n0(d.slackMinutesToday) <= 20,
    prog: (d) => [`${n0(d.slackMinutesToday)}/20'`, n0(d.slackMinutesToday) > 20] },
  { id: "susp50",   text: "Sếp nghi dưới 50",              end: true, ok: (d) => n0(d.maxSuspToday) < 50,
    prog: (d) => [`cao nhất ${n0(d.maxSuspToday)}`, n0(d.maxSuspToday) >= 50], tip: "thanh Sếp nghi không được chạm 50 lần nào trong ngày" },
  { id: "meet60",   text: "Họp ≤ 60 phút",                 end: true, ok: (d) => n0(d.meetingMinutesToday) <= 60,
    prog: (d) => [`${n0(d.meetingMinutesToday)}/60'`, n0(d.meetingMinutesToday) > 60] },
  { id: "tabs15",   text: "Mở ≤ 15 tab",                   end: true, ok: (d) => n0(d.maxTabsToday) <= 15,
    prog: (d) => [`cao nhất ${n0(d.maxTabsToday)}`, n0(d.maxTabsToday) > 15], tip: "tính lúc mở nhiều tab nhất trong ngày" },
  { id: "noOT",     text: "Về đúng giờ",                   end: true, ok: (d, c) => c.oneHourAfter && n0(d.overtimeMinutesToday) <= 5,
    prog: (d) => [`tăng ca ${n0(d.overtimeMinutesToday)}'`, n0(d.overtimeMinutesToday) > 5], tip: "tăng ca không quá 5 phút — chốt sau giờ tan 1 tiếng" },
];
const KPI_COIN = 10, KPI_GIFT = 30;
// bốc 3 nhiệm vụ cố định theo ngày (cả ngày không đổi dù service worker khởi động lại): ≤ 1 việc "làm đủ",
// ≤ 1 việc "tập trung", ≤ 2 việc giữ gìn — để ngày nào cũng làm được
function pickQuests(dayKey) {
  const hash = (s) => {                                    // FNV-1a + trộn cuối — ngày liền nhau ra thứ tự khác hẳn
    let h = 2166136261;
    for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  };
  const order = KPI_POOL.map((q) => ({ q, r: hash(dayKey + ":" + q.id) })).sort((a, b) => a.r - b.r).map((x) => x.q);
  const out = [], fam = {};
  for (const q of order) {
    const f = q.id.startsWith("work") ? "work" : q.id.startsWith("focus") ? "focus" : q.end ? "end" : q.id;
    if ((fam[f] || 0) >= (f === "end" ? 2 : 1)) continue;
    fam[f] = (fam[f] || 0) + 1;
    out.push({ id: q.id, text: q.text, done: false });
    if (out.length === 3) break;
  }
  return out;
}
const SUSP_UP = 4, SUSP_DOWN = 2, SUSP_AFTER_CALL = 50;   // ~25 phút lướt liên tục là bị gọi lên phòng

function hostMatches(url, hosts) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    return hosts.some((d) => h === d || h.endsWith("." + d));
  } catch {
    return false;
  }
}

function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

async function getData() {
  const data = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...data };
}

// countMinutes: chỉ true khi gọi từ alarm mỗi phút — các lần gọi do sự kiện
// (chuyển tab, load trang) không được cộng phút, tránh thổi phồng bộ đếm.
async function detect(countMinutes = false) {
  const data = await getData();
  const hop = await chrome.storage.local.get(["careerOffset", "jobHops"]);   // nhảy việc — key của shop, không ghi lại
  const now = new Date();
  const key = todayKey(now);

  // Sang ngày mới → reset bộ đếm
  const dayReset = data.dayKey !== key;
  if (data.dayKey !== key) {
    if (data.dayKey) {                         // cất số liệu ngày cũ vào lịch sử (giữ 14 ngày gần nhất)
      const h = { ...(data.history || {}) };
      h[data.dayKey] = { work: data.workMinutesToday, meet: data.meetingMinutesToday, slack: data.slackMinutesToday,
                         ot: data.overtimeMinutesToday, tabs: data.maxTabsToday, streak: data.longestStreakToday,
                         scold: data.bossScoldToday, calls: data.bossCallsToday,
                         kpi: (data.quests || []).filter((q) => q.done).length };
      const keys = Object.keys(h);
      keys.slice(0, Math.max(0, keys.length - 14)).forEach((k) => delete h[k]);
      data.history = h;
    }
    data.dayKeyPrev = data.dayKey;
    data.dayKey = key;
    data.meetingMinutesToday = 0;
    data.workMinutesToday = 0;
    data.slackMinutesToday = 0; data.overtimeMinutesToday = 0; data.maxTabsToday = 0;
    data.longestStreakToday = 0; data.bossScoldToday = 0;
    data.suspicion = 0; data.bossCallsToday = 0;             // sáng ra sếp "quên" chuyện hôm qua
    // hôm qua là ngày làm (có nhiệm vụ) mà không đủ KPI → mất chuỗi
    if ((data.quests || []).length && data.kpiDoneFor !== data.dayKeyPrev) data.kpiStreak = 0;
    data.quests = []; data.breaksToday = 0; data.maxSuspToday = 0;
  }
  // người dùng cũ: khởi tạo kinh nghiệm + xu từ lịch sử đã có (một lần)
  if (data.careerMinutes < 0) {
    const days = Object.values(data.history || {});
    const sum = (k) => days.reduce((s, d) => s + (d[k] || 0), 0);
    data.careerMinutes = sum("work") + sum("meet") + (data.workMinutesToday || 0) + (data.meetingMinutesToday || 0);
    data.coinPoints = data.careerMinutes + sum("ot") + (data.overtimeMinutesToday || 0);
  }
  const before = { w: data.workMinutesToday || 0, m: data.meetingMinutesToday || 0, o: data.overtimeMinutesToday || 0 };

  // --- Ngày lương? (ưu tiên cao nhất trong ngày đó) ---
  // Tháng ngắn hơn salaryDay (vd 31 trong tháng 30 ngày) → lấy ngày cuối tháng.
  const monthKey = `${now.getFullYear()}-${now.getMonth() + 1}`;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const isSalaryDay = now.getDate() === Math.min(Number(data.salaryDay), daysInMonth);

  // --- Tab đang nhìn = tab active của cửa sổ trình duyệt THƯỜNG được dùng gần nhất.
  //     Bỏ qua cửa sổ popup của chính extension (thanh dưới, tạo nhân vật, dashboard): trước đây
  //     bấm vào thanh là "tab đang nhìn" thành trang extension → tính sai trạng thái. ---
  let activeTab = null, chromeFocused = false;
  try {
    const win = await chrome.windows.getLastFocused({ populate: true, windowTypes: ["normal"] });
    activeTab = (win.tabs || []).find((t) => t.active) || null;
    chromeFocused = !!win.focused;
  } catch { /* không có cửa sổ thường nào */ }
  const activeUrl = activeTab && activeTab.url ? activeTab.url : "";
  // cửa sổ của extension đang được focus cũng tính là "đang ở Chrome"
  if (!chromeFocused) {
    try { chromeFocused = !!(await chrome.windows.getLastFocused()).focused; } catch { /* bỏ qua */ }
  }

  // --- Đang họp? Tab trang họp đang PHÁT TIẾNG (ở bất kỳ đâu), hoặc chính là tab đang nhìn.
  //     (Trước đây tab họp chỉ cần "active" trong MỘT cửa sổ nền bất kỳ là dính "họp" suốt.)
  //     Teams chỉ tính khi phát tiếng — mở Teams để CHAT không phải đi họp. ---
  const allTabs = await chrome.tabs.query({});
  const meetingTab = allTabs.find((t) => {
    if (!t.url || !hostMatches(t.url, MEETING_HOSTS)) return false;
    if (t.audible) return true;
    return !hostMatches(t.url, AUDIBLE_ONLY_MEETING) && chromeFocused && activeTab && t.id === activeTab.id;
  });

  // --- Idle? ---
  const idleState = await chrome.idle.queryState(300); // 5 phút không động

  // --- Giờ giấc + ngày nghỉ (chủ nhật luôn nghỉ, thứ 7 tuỳ workSaturday) ---
  const hour = now.getHours() + now.getMinutes() / 60;
  const dow = now.getDay();
  const dayOff = dow === 0 || (dow === 6 && !data.workSaturday);
  const inWorkHours = !dayOff && hour >= data.workStart && hour < data.workEnd;
  const early = !dayOff && hour >= 5 && hour < data.workStart;           // đi làm sớm = vẫn là làm việc
  // đang LÀM: trong giờ / đến sớm → làm việc; sau giờ tan, qua nửa đêm, ngày nghỉ → tăng ca
  const workState = inWorkHours || early ? "working" : "overtime";
  // đang NGHỈ: trong giờ → giải lao; 23h-6h → đi ngủ; còn lại → ở nhà
  const restState = inWorkHours ? "break" : hour >= 23 || hour < 6 ? "off" : "home";

  const host = (() => { try { return new URL(activeUrl).hostname.replace(/^www\./, ""); } catch { return ""; } })();
  const slackSite = hostMatches(activeUrl, SLACK_HOSTS);
  // đang XEM VIDEO (tab giải trí phát tiếng): không chạm chuột 5 phút vẫn là đang xem, không phải rời máy
  const watching = idleState === "idle" && chromeFocused && slackSite && !!activeTab && !!activeTab.audible;

  let state = "off", reason = "";
  if (meetingTab) {
    state = "meeting"; reason = "tab họp " + (meetingTab.audible ? "đang phát tiếng" : "đang mở");
    if (countMinutes) data.meetingMinutesToday += 1;
  } else if (idleState !== "active" && !watching) {
    state = restState; reason = "máy không động 5 phút (" + idleState + ")";
  } else if (!chromeFocused) {
    // Đang dùng ỨNG DỤNG KHÁC (Word, Excel, app chat…): Chrome không được focus nên tab cũ không nói
    // lên điều gì — trước đây để YouTube mở ở Chrome rồi sang Word làm việc vẫn bị tính "lướt web".
    // Ngày nghỉ thì không đoán là đang làm (có thể đang chơi game, xem phim bằng app).
    state = dayOff ? "home" : workState; reason = "đang dùng ứng dụng ngoài Chrome";
    if (state !== "home" && countMinutes) data.workMinutesToday += 1;
  } else if (slackSite) {
    // lướt mạng TRONG giờ làm mới là "trốn việc"; ngoài giờ / ngày nghỉ là đang nghỉ ở nhà
    state = inWorkHours ? "slacking" : "home"; reason = (watching ? "đang xem video: " : "trang giải trí: ") + host;
  } else if (hostMatches(activeUrl, WORK_HOSTS)) {
    state = workState; reason = "trang công việc: " + host;
    if (countMinutes) data.workMinutesToday += 1;
  } else if (activeUrl) {
    // trang khác: ngày làm thì coi là làm việc nhẹ (ngoài giờ = tăng ca), ngày nghỉ thì coi như ở nhà
    state = dayOff ? "home" : workState; reason = "trang khác: " + (host || activeUrl.slice(0, 30));
    if (state !== "home" && countMinutes) data.workMinutesToday += 1;
  } else {
    state = restState; reason = "không có tab nào đang mở";
  }
  if (dayOff) reason += " · hôm nay ngày nghỉ";
  else if (!inWorkHours) reason += ` · ngoài giờ làm ${data.workStart}h-${data.workEnd}h`;

  // số tab web đang mở (bỏ trang của chính extension)
  data.tabCount = allTabs.filter((t) => t.url && !t.url.startsWith("chrome-extension://")).length;
  data.maxTabsToday = Math.max(data.maxTabsToday || 0, data.tabCount);
  if (countMinutes) {
    if (state === "slacking") data.slackMinutesToday = (data.slackMinutesToday || 0) + 1;
    if (state === "overtime") data.overtimeMinutesToday = (data.overtimeMinutesToday || 0) + 1;
  }

  // Phút làm LIÊN TỤC: cộng khi đang làm/họp/OT, reset khi nghỉ thật sự
  if (countMinutes) {
    if (state === "working" || state === "overtime" || state === "meeting") {
      data.continuousWork = (data.continuousWork || 0) + 1;
      data.longestStreakToday = Math.max(data.longestStreakToday || 0, data.continuousWork);
    } else if (state === "break" || state === "home" || state === "off") {
      data.continuousWork = 0;
    }
  }

  // Sếp nghi ngờ: tính theo trạng thái THẬT (trước khi ngày lương đè lên)
  if (countMinutes) {
    let s = data.suspicion || 0;
    if (state === "slacking") s += SUSP_UP;
    else if (state === "working" || state === "overtime" || state === "meeting") s -= SUSP_DOWN;
    s = Math.max(0, Math.min(100, s));
    if (s >= 100) {
      data.bossCallAt = Date.now();
      data.bossCallsToday = (data.bossCallsToday || 0) + 1;
      s = SUSP_AFTER_CALL;
    }
    data.suspicion = s;
    data.maxSuspToday = Math.max(data.maxSuspToday || 0, s);
  }
  // đếm lần ĐỨNG DẬY giải lao (vào trạng thái break từ trạng thái khác)
  if (state === "break" && data.realState !== "break") data.breaksToday = (data.breaksToday || 0) + 1;
  data.realState = state;

  // KPI NGÀY: chỉ ngày làm; bốc nhiệm vụ lần đầu trong ngày, chốt việc nào đạt
  if (!dayOff && !(data.quests || []).length) data.quests = pickQuests(key);
  if ((data.quests || []).length) {
    const kctx = { afterWork: !dayOff && hour >= data.workEnd, oneHourAfter: !dayOff && hour >= data.workEnd + 1 };
    let gained = 0;
    data.quests = data.quests.map((q) => {
      if (q.done) return q;
      const def = KPI_POOL.find((p) => p.id === q.id);
      if (!def) return q;
      const [prog, fail] = def.prog(data);                 // tiến độ hiện ngay trên thẻ
      // tip: giải thích + mốc chốt của việc giữ gìn — bar chỉ hiện khi rê chuột
      const tip = [def.tip, def.end && def.id !== "noOT" ? `chốt sau ${data.workEnd}h` : ""].filter(Boolean).join(" · ");
      if (fail || (def.end && !kctx.afterWork) || !def.ok(data, kctx)) {
        return { ...q, text: def.text, prog: fail ? prog + " trượt" : prog, fail: !!fail, tip };
      }
      gained++;
      return { ...q, text: def.text, done: true, prog, fail: false, tip };
    });
    if (gained) {
      data.coinsBonus = (data.coinsBonus || 0) + gained * KPI_COIN;
      if (data.quests.every((q) => q.done) && data.kpiDoneFor !== key) {
        data.kpiDoneFor = key;
        data.kpiStreak = (data.kpiStreak || 0) + 1;
        data.coinsBonus += KPI_GIFT;
        data.kpiGiftAt = Date.now();                 // bar.js mở hộp quà trên dải cảnh
      }
    }
  }

  // Ngày lương đè lên mọi trạng thái trong cả ngày hôm đó
  // (bộ đếm phút họp/làm ở trên vẫn chạy bình thường).
  if (isSalaryDay) {
    state = "salary"; reason = "hôm nay là ngày lương (" + data.salaryDay + ")";
    data.salaryShownFor = monthKey;
    if (data.paydayBonusFor !== monthKey) {           // xu thưởng ngày lương, mỗi tháng một lần
      data.coinsBonus = (data.coinsBonus || 0) + Math.round(PAYDAY_BONUS * payRate(data.careerMinutes, hop));
      data.paydayBonusFor = monthKey;
    }
  }

  // kinh nghiệm + xu: cộng đúng phần bộ đếm vừa tăng ở lượt này
  const dWork = (data.workMinutesToday || 0) - before.w, dMeet = (data.meetingMinutesToday || 0) - before.m;
  const dOt = (data.overtimeMinutesToday || 0) - before.o;
  const rate = payRate(data.careerMinutes, hop);         // lương theo cấp ĐANG GIỮ trước lượt này (không truy thu cấp cũ)
  if (dWork + dMeet > 0) data.careerMinutes += dWork + dMeet;
  if (dWork + dMeet + dOt > 0) data.coinPoints = (data.coinPoints || 0) + (dWork + dMeet + dOt) * rate;
  data.slackHost = state === "slacking" ? host : "";
  data.reason = reason;      // vì sao ra trạng thái này — thanh dưới hiện khi rê chuột vào nhãn trạng thái

  data.state = state;
  data.lastActive = Date.now();

  // Badge icon theo tâm trạng
  const badges = {
    working: "", meeting: "🎧", slacking: "👀",
    break: "☕", overtime: "🌙", home: "", salary: "💰", off: ""
  };
  // ngày lễ / tất niên chưa ngó tới (bar.js ghi festNotice, festAckFor) → chấm đỏ "!" thay badge trạng thái
  const fest = await chrome.storage.local.get(["festNotice", "festAckFor"]);
  const fn = fest.festNotice;
  const festOn = !!(fn && fn.day === key && fest.festAckFor !== key);
  chrome.action.setTitle({ title: festOn ? `Đồng Nghiệp Ảo — văn phòng đang có ${fn.label}!` : "Đồng Nghiệp Ảo" });
  chrome.action.setBadgeText({ text: festOn ? "!" : badges[state] || "" });
  if (festOn) {
    chrome.action.setBadgeBackgroundColor({ color: "#E0303A" });
  } else if (state === "salary") {
    chrome.action.setBadgeBackgroundColor({ color: "#F6C453" });
  } else if (state === "overtime") {
    chrome.action.setBadgeBackgroundColor({ color: "#5A4FCF" });
  } else {
    chrome.action.setBadgeBackgroundColor({ color: "#3E8E7E" });
  }

  // seenEvents / bossScoldToday / friends do trang khác ghi → không ghi đè bằng bản đọc cũ
  for (const k of ["seenEvents", "bossScoldToday", "friends", "avatar", "name", "job", "configured", "workStart", "workEnd", "salaryDay", "workSaturday"]) delete data[k];
  if (dayReset) data.bossScoldToday = 0;
  await chrome.storage.local.set(data);
}

chrome.runtime.onInstalled.addListener(async () => {
  const data = await getData();
  await chrome.storage.local.set(data);
  chrome.alarms.create("tick", { periodInMinutes: 1 });
  detect();
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create("tick", { periodInMinutes: 1 });
  detect();
});

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === "tick") detect(true);
});

// Phản ứng nhanh khi người dùng chuyển tab / chuyển cửa sổ (kể cả rời Chrome sang ứng dụng khác)
chrome.tabs.onActivated.addListener(() => detect());
chrome.windows.onFocusChanged.addListener(() => detect());
// bar báo có lễ / người dùng vừa ngó thanh → vẽ lại chấm đỏ ngay, khỏi đợi lượt mỗi phút
chrome.storage.onChanged.addListener((ch) => { if (ch.festNotice || ch.festAckFor) detect(); });
chrome.tabs.onUpdated.addListener((id, info) => {
  if (info.status === "complete" || info.audible !== undefined) detect();
});

// Cho popup yêu cầu cập nhật ngay
chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
  if (msg === "detect-now") {
    detect().then(() => sendResponse(true));
    return true;
  }
});
