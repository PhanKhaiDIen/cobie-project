# Ghi chú skill đã học (áp dụng cho UI của extension)

Chắt lọc từ 2 skill repo người dùng chỉ định (11/2026):
- https://github.com/Jakubantalik/transitions.dev (skill `transitions-dev`)
- https://github.com/Leonxlnx/taste-skill (skill `design-taste-frontend`)

## 1. Motion tokens (transitions.dev) — dùng cho panel/creator/dashboard & nhịp animation canvas

Duration (map theo MỤC ĐÍCH, không chọn số tuỳ hứng):
| Token | Giá trị | Dùng cho |
|---|---|---|
| stagger | 40ms | trễ từng item trong danh sách |
| micro | 80ms | tooltip delay, 1 nhịp rung lỗi |
| quick | 150ms | ĐÓNG modal/dropdown, đổi chữ |
| fast | 250ms | MỞ dropdown/modal, tabs, trượt trang |
| medium | 350ms | đóng panel/toast |
| slow | 400ms | mở panel, reveal skeleton |
| very-slow | 500ms | nhấn mạnh: badge xuất hiện, check thành công |

Easing:
- Mở/đóng surface, trượt, resize: `cubic-bezier(0.22, 1, 0.36, 1)` (smooth-out)
- Đổi chữ/icon/reveal: `ease-in-out` · Tooltip: `ease-out` · Shimmer/spinner: `linear`
- Pop nảy: `cubic-bezier(0.34, 1.36, 0.64, 1)`; nảy mạnh: `(0.34, 3.85, 0.64, 1)`

Scale mở/đóng: modal 0.96, dropdown mở 0.97, tooltip 0.98, dropdown đóng 0.99.
Khoảng dịch: 4/6/8/12/30px. Blur reveal: 2-3px.

Nguyên tắc vàng:
- **MỞ chậm hơn ĐÓNG** (mở 250-400ms, đóng 150-350ms).
- `transition:` liệt kê đúng property, KHÔNG `transition: all`.
- Luôn kèm `@media (prefers-reduced-motion: reduce)` cho mọi animation CSS.
- Animate PHẦN TRONG, không animate container (badge → animate cái chấm).
- Replay animation: gỡ class → `void el.offsetWidth` (ép reflow) → gắn lại.
- `.is-error` và `.is-shaking` tách riêng, đừng gộp.
- Trạng thái qua `data-open`/`data-state`/`aria-expanded`, class `.is-open/.is-closing`;
  nhớ gỡ `.is-closing` bằng setTimeout kẻo lần mở sau bị giật.
- Chọn hiệu ứng theo ELEMENT trước rồi mới tới hành vi (dropdown có anchor,
  modal giữa màn, panel trượt vào vùng, number pop-in cho số cần chú ý,
  number subtle cho số nhảy liên tục, success check cho khoảnh khắc "xong").
- Hai hiệu ứng cùng hợp → chọn cái NHẸ hơn.

## 2. Design taste (taste-skill) — nguyên tắc chuyển được sang project này

(Skill gốc nhắm landing page web; các luật layout web bỏ qua. Phần chuyển được:)
- **Kiềm chế**: mỗi màn hình MỘT "moment" hiệu ứng đáng nhớ, không rải fade-in
  khắp nơi, không parallax chữ, không tự nhấp nháy vô cớ.
- Hover chuẩn mực: card nhấc 2px, ảnh zoom 1.02–1.03 trong khung, nút step
  hover/press — vi mô và nhất quán, loop trang trí 2.5–4s.
- Chuyển động > 5s phải dừng được; reduced-motion = mọi thứ đứng yên nhưng
  không giấu nội dung.
- **Nội dung thật**: không bịa số liệu/review; thiếu dữ liệu thì ghi là giả định.
- Căn mép trái/phải đồng nhất toàn giao diện; không khối nào trống hoác;
  tap target ≥ 44px; focus ring hiển thị.
- Nút = động từ + tân ngữ ("Bắt đầu đi làm" ✓). Heading đặt tên bằng danh từ.
- Phân loại "thể loại" trước khi thiết kế — thể loại quyết định palette/hiệu ứng
  (game pixel được phép hiệu ứng mạnh hơn trang tĩnh).
- Lưu ý: skill cấm tím/lavender cho TRANG WEB doanh nghiệp — KHÔNG áp cho
  theme pixel game này (ta đang dùng tím #7D5BC4 làm accent đêm, giữ nguyên).

## 3. Áp dụng cụ thể vào project

- Panel/creator/dashboard khi thêm hiệu ứng (tab chuyển, chip chọn, toast sự kiện):
  dùng đúng bảng token trên, kèm reduced-motion.
- Nhịp canvas: sự kiện "xuất hiện" nên có pha vào (≈250-400ms), pha giữ, pha ra
  (nhanh hơn pha vào); mọi loop trang trí trong cảnh giữ chu kỳ 2.5-4s.
- Mỗi cảnh một điểm nhấn chuyển động chính — tránh mọi thứ cùng nhấp nháy.
