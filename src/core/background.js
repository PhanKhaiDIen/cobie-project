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

const WORK_HOSTS = [
  "docs.google.com", "sheets.google.com", "slides.google.com",
  "drive.google.com", "mail.google.com", "gmail.com",
  "outlook.office.com", "outlook.live.com",
  "notion.so", "notion.site", "atlassian.net", "jira.com",
  "trello.com", "asana.com", "monday.com", "clickup.com",
  "slack.com", "figma.com", "canva.com", "github.com",
  "gitlab.com", "stackoverflow.com", "chat.openai.com",
  "claude.ai", "base.vn", "misa.vn", "fast.com.vn",
  "larksuite.com", "feishu.cn"
];

const SLACK_HOSTS = [
  "facebook.com", "instagram.com", "tiktok.com",
  "youtube.com", "shopee.vn", "lazada.vn", "tiki.vn",
  "threads.net", "x.com", "twitter.com", "reddit.com",
  "netflix.com", "vnexpress.net", "kenh14.vn", "soha.vn"
];

const DEFAULTS = {
  configured: false,
  name: "Bé Na",
  avatar: { gender: 0, skin: 0, hair: 0, hairColor: 0, shirt: 0, glasses: false,
            top: 6, bottom: 0, jacket: -1, jacketColor: 0, acc: -1 },
  workStart: 9,        // giờ bắt đầu làm
  workEnd: 18,         // giờ tan làm
  salaryDay: 25,       // ngày nhận lương hàng tháng
  // runtime
  state: "off",        // off | working | meeting | slacking | break | overtime | home | salary
  lastActive: 0,
  meetingMinutesToday: 0,
  workMinutesToday: 0,
  continuousWork: 0,   // phút làm LIÊN TỤC (reset khi nghỉ) — để nhắc nghỉ kiểu Pomodoro
  dayKey: "",
  salaryShownFor: ""   // "YYYY-MM" đã bắn sự kiện lương
};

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
  const now = new Date();
  const key = todayKey(now);

  // Sang ngày mới → reset bộ đếm
  if (data.dayKey !== key) {
    data.dayKey = key;
    data.meetingMinutesToday = 0;
    data.workMinutesToday = 0;
  }

  // --- Ngày lương? (ưu tiên cao nhất trong ngày đó) ---
  // Tháng ngắn hơn salaryDay (vd 31 trong tháng 30 ngày) → lấy ngày cuối tháng.
  const monthKey = `${now.getFullYear()}-${now.getMonth() + 1}`;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const isSalaryDay = now.getDate() === Math.min(Number(data.salaryDay), daysInMonth);

  // --- Đang họp? Bất kỳ tab nào mở trang họp và đang phát tiếng,
  //     hoặc tab họp đang là tab active ---
  const allTabs = await chrome.tabs.query({});
  const meetingTab = allTabs.find(
    (t) => t.url && hostMatches(t.url, MEETING_HOSTS) && (t.audible || t.active)
  );

  // --- Tab đang nhìn ---
  const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const activeUrl = activeTab && activeTab.url ? activeTab.url : "";

  // --- Idle? ---
  const idleState = await chrome.idle.queryState(300); // 5 phút không động

  const hour = now.getHours() + now.getMinutes() / 60;
  const inWorkHours = hour >= data.workStart && hour < data.workEnd;
  const afterHours = hour >= data.workEnd && hour < 24;

  let state = "off";
  if (meetingTab) {
    state = "meeting";
    if (countMinutes) data.meetingMinutesToday += 1;
  } else if (idleState !== "active") {
    state = inWorkHours ? "break" : "home";
  } else if (hostMatches(activeUrl, SLACK_HOSTS)) {
    state = "slacking";
  } else if (hostMatches(activeUrl, WORK_HOSTS)) {
    state = afterHours ? "overtime" : "working";
    if (countMinutes) data.workMinutesToday += 1;
  } else if (activeUrl) {
    // trang khác: coi là làm việc nhẹ trong giờ, ngoài giờ coi như lướt web
    state = inWorkHours ? "working" : afterHours ? "overtime" : "home";
    if (state !== "home" && countMinutes) data.workMinutesToday += 1;
  } else {
    state = inWorkHours ? "break" : "home";
  }

  // Phút làm LIÊN TỤC: cộng khi đang làm/họp/OT, reset khi nghỉ thật sự
  if (countMinutes) {
    if (state === "working" || state === "overtime" || state === "meeting") {
      data.continuousWork = (data.continuousWork || 0) + 1;
    } else if (state === "break" || state === "home" || state === "off") {
      data.continuousWork = 0;
    }
  }

  // Ngày lương đè lên mọi trạng thái trong cả ngày hôm đó
  // (bộ đếm phút họp/làm ở trên vẫn chạy bình thường).
  if (isSalaryDay) {
    state = "salary";
    data.salaryShownFor = monthKey;
  }

  data.state = state;
  data.lastActive = Date.now();

  // Badge icon theo tâm trạng
  const badges = {
    working: "", meeting: "🎧", slacking: "👀",
    break: "☕", overtime: "🌙", home: "", salary: "💰", off: ""
  };
  chrome.action.setBadgeText({ text: badges[state] || "" });
  if (state === "salary") {
    chrome.action.setBadgeBackgroundColor({ color: "#F6C453" });
  } else if (state === "overtime") {
    chrome.action.setBadgeBackgroundColor({ color: "#5A4FCF" });
  } else {
    chrome.action.setBadgeBackgroundColor({ color: "#3E8E7E" });
  }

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

// Phản ứng nhanh khi người dùng chuyển tab
chrome.tabs.onActivated.addListener(() => detect());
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
