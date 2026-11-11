// ⚠️ HỢP ĐỒNG GIỮA LOGIC VÀ ART — sửa file này phải báo người còn lại!
// Thêm trạng thái mới = thêm key ở đây + core/background.js phát hiện nó
//                      + art/scenes-*.js vẽ nó.
const STATE_LABELS = {
  working:  { pill: "ĐANG LÀM VIỆC", lines: ["Gõ phím lạch cạch…", "Tập trung cao độ!", "Deadline ơi chờ chút",
              "Deadline dí sát nút rồi 🔥", "Chạy KPI bằng niềm tin", "Slay cái task này phát", "Làm vì đam mê (lương)",
              "Sếp ơi em sắp xong rồi ạ (chưa)", "Flex nhẹ cái tiến độ 80%"] },
  meeting:  { pill: "ĐANG HỌP",      lines: ["Dạ em nghe rõ ạ", "Họp nữa rồi…", "Thấy màn hình chưa ạ?",
              "\"Họp 5 phút thôi\" — 1 tiếng trước", "Cái này gửi mail được mà…", "Em đang mute, em xin lỗi ạ",
              "Dạ anh nói lại giúp em ạ (đang lướt)"] },
  break:    { pill: "GIẢI LAO",      lines: ["Cà phê chút đã", "Duỗi lưng cái nào", "Nghỉ 5 phút thôi, hứa!",
              "Nạp vitamin trà sữa 🧋", "Chữa lành 5 phút", "Đi tám chuyện xíu"] },
  slacking: { pill: "ĐANG LƯỚT MẠNG",lines: ["Xem xíu thôi mà…", "Suỵt… đừng nói sếp", "Lướt tí cho tỉnh",
              "Chốt đơn nhẹ cái", "Hóng drama tí rồi làm", "Ủa sếp đứng sau lưng hả?!", "Research thị trường thôi ạ"] },
  overtime: { pill: "TĂNG CA",       lines: ["Trời tối rồi mà…", "Cố nốt rồi về", "Ly cà phê thứ 5…",
              "OT không lương nhưng có kinh nghiệm", "Mẹ ơi con chưa về được", "Ước gì được về sớm", "Chạy deadline xuyên màn đêm"] },
  salary:   { pill: "NGÀY LƯƠNG!",   lines: ["LƯƠNG VỀ RỒIII!", "Giàu nhất hôm nay!", "Tháng này sống rồi!",
              "Lương về… rồi lương đi 💸", "Giàu được 5 phút", "Trả nợ xong là hết"] },
  home:     { pill: "ĐÃ TAN LÀM",    lines: ["Về nhà thôi~", "Mai gặp lại nha", "Hết giờ, hết trách nhiệm",
              "Em xin phép về trước ạ 🏃", "17:59:59 — biến!", "Tắt máy, tắt luôn Zalo"] },
  off:      { pill: "ĐANG NGỦ",      lines: ["Zzz…"] }
};

// Câu thoại riêng theo NGÀNH (chọn ở màn tạo nhân vật) — xen vào lúc đang làm việc / tăng ca
const JOB_NAMES = [["", "Chung"], ["it", "IT"], ["ketoan", "Kế toán"], ["luat", "Luật"], ["marketing", "Marketing"]];
const JOB_LINES = {
  it:        ["Chạy trên máy em vẫn được mà?", "Fix 1 bug đẻ ra 3 bug", "Đang deploy, đừng ai đụng!", "Code này ai viết… à mình", "Restart thử chưa anh?"],
  ketoan:    ["Lệch 1 đồng, tìm cả buổi", "Cuối tháng rồi, đừng ai hỏi gì", "Hoá đơn đâu hết rồi?", "Quyết toán mùa này toang", "Excel treo nữa rồi…"],
  luat:      ["Điều khoản này phải rà lại", "Hợp đồng 80 trang, hạn chiều nay", "Theo quy định tại Điều…", "Khách hỏi \"có thắng không em?\"", "Soát lỗi chính tả lần thứ 9"],
  marketing: ["Content này chưa đủ viral", "Sếp bảo \"làm lại cho trendy\"", "KPI tháng này x2 nhé em", "Chạy ads cháy túi", "Brief gì mà 1 dòng vậy trời"],
};