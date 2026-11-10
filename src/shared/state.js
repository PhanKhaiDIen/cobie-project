// ⚠️ HỢP ĐỒNG GIỮA LOGIC VÀ ART — sửa file này phải báo người còn lại!
// Thêm trạng thái mới = thêm key ở đây + core/background.js phát hiện nó
//                      + art/scenes-*.js vẽ nó.
const STATE_LABELS = {
  working:  { pill: "ĐANG LÀM VIỆC", lines: ["Gõ phím lạch cạch…", "Tập trung cao độ!", "Deadline ơi chờ chút"] },
  meeting:  { pill: "ĐANG HỌP",      lines: ["Dạ em nghe rõ ạ", "Họp nữa rồi…", "Thấy màn hình chưa ạ?"] },
  break:    { pill: "GIẢI LAO",      lines: ["Cà phê chút đã", "Duỗi lưng cái nào", "Nghỉ 5 phút thôi, hứa!"] },
  slacking: { pill: "ĐANG LƯỚT MẠNG",lines: ["Xem xíu thôi mà…", "Suỵt… đừng nói sếp", "Lướt tí cho tỉnh"] },
  overtime: { pill: "TĂNG CA",       lines: ["Trời tối rồi mà…", "Cố nốt rồi về", "Ly cà phê thứ 5…"] },
  salary:   { pill: "NGÀY LƯƠNG!",   lines: ["LƯƠNG VỀ RỒIII!", "Giàu nhất hôm nay!", "Tháng này sống rồi!"] },
  home:     { pill: "ĐÃ TAN LÀM",    lines: ["Về nhà thôi~", "Mai gặp lại nha", "Hết giờ, hết trách nhiệm"] },
  off:      { pill: "ĐANG NGỦ",      lines: ["Zzz…"] }
};