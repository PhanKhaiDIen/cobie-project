# Đồng Nghiệp Ảo — Hướng dẫn cài đặt

## Cài vào Chrome (hoặc Edge, Cốc Cốc, Brave)

1. Giải nén file zip ra một thư mục (ví dụ `dong-nghiep-ao`)
2. Mở trình duyệt, vào địa chỉ: `chrome://extensions`
3. Bật **Developer mode** (Chế độ nhà phát triển) ở góc trên bên phải
4. Bấm **Load unpacked** (Tải tiện ích đã giải nén) → chọn thư mục vừa giải nén
5. Ghim icon extension lên thanh công cụ để tiện theo dõi

## Dùng thử

- Lần đầu mở popup → **tạo nhân vật**: chọn da, tóc, áo, kính, đặt tên, khai giờ làm và ngày lương
- Nhân vật tự đổi trạng thái theo bạn:
  - Mở Google Docs/Sheets/Gmail/Notion... → **đang làm việc** (gõ phím lạch cạch)
  - Mở Google Meet / Zoom / Teams → **đang họp** 🎧
  - Mở Facebook/TikTok/Shopee... → **đang lướt mạng** 👀
  - Không động máy 5 phút → **đi uống cà phê** ☕
  - Còn làm sau giờ tan → **tăng ca**, trời tối, mắt thâm 🌙
  - Đến ngày lương → **tiệc tiền rơi** 💰🎉
- Dải nút **"Xem thử trạng thái"** ở cuối popup cho phép xem trước mọi cảnh mà không cần chờ.
- Icon trên thanh công cụ cũng đổi badge theo tâm trạng (🎧 ☕ 🌙 💰...).

## Quyền riêng tư

Mọi dữ liệu (tab đang mở, số phút làm việc...) được xử lý và lưu **ngay trên máy bạn** bằng `chrome.storage.local`. Extension không gửi bất kỳ dữ liệu nào ra ngoài.

## Cấu trúc code

- `manifest.json` — khai báo extension (Manifest V3)
- `background.js` — "bộ não": phát hiện họp / làm việc / lướt mạng / tăng ca / ngày lương, chạy mỗi phút
- `pixel.js` — engine pixel-art: sprite nhân vật, 8 khung cảnh văn phòng vẽ bằng canvas
- `popup.html / popup.css / popup.js` — giao diện tạo nhân vật + màn hình "sống"

## Gợi ý phát triển tiếp

- Kết nối Google Calendar để biết trước lịch họp
- Nút "Chụp & chia sẻ" tạo card đẹp đăng mạng xã hội (tính năng tăng trưởng quan trọng nhất!)
- Hệ thống cấp bậc: thực tập sinh → nhân viên → trưởng nhóm
- Sưu tầm đồ trang trí bàn làm việc, outfit
- Thống kê tuần/tháng kiểu "Wrapped"
