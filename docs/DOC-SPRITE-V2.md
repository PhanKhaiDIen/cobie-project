# Hệ sprite nhiều lớp Cobie v7 — tài liệu cho cả 2 người

## Khung & lớp
Khung nhân vật **32×48**, TỈ LỆ BÁN THỰC kiểu RPG sheet (đầu ≈ 1/3 chiều cao,
có cổ, thân dài, chân dài). 7 lớp vẽ chồng theo thứ tự:
1. `body-sheet.png` 320×96 — 10 tư thế × **2 hàng giới tính** (hàng 0 nam / hàng 1 nữ):
   stand, walk1, walk2, type1, type2, phone, coffee, dance, **sit1, sit2** (ngồi nghiêng phải).
   Thân để **CHÂN TRẦN** (da) — quần/váy là lớp riêng; thân gốc tô cờ áo (tay áo + ngực).
   Mốc v7: ĐẦU da cột 10-21 hàng 2-13 (viền 9/22, đỉnh 1) · tai cột 8/23 hàng 6-8 ·
   CỔ 15-16 · vai 17 · ngực 18-30 · viền đáy thân 31 · CHÂN 32-44 · giày 45-47.
   Đi bộ = một chân nhấc (rEnd 41), hình chân lấy từ **legGeo(pose, fe)** — nguồn
   dùng chung với bottom-sheet, đổi chân phải đổi ở đó.
   **Nữ KÍN ĐÁO**: thân trên THẲNG không tạo khối ngực — nữ tính từ EO THẮT (24-25)
   + HÔNG (27-29) + chân mảnh 2px + pumps gót nhọn.
   ⚠️ KHÔNG thêm lại khối ngực/khe/bóng chân ngực — người dùng yêu cầu kín đáo.
2. `bottom-sheet.png` 1280×96 — **10 QUẦN/VÁY × 4 dáng chân** (stand/walk1/walk2/sit)
   × 2 hàng giới. Khung = `món × 4 + LEGPOSE[frame]`, LEGPOSE = [0,1,2,0,0,0,0,0,3,3].
   Món: Quần âu, Jeans, Kaki, Jogger, Short jeans, Short kaki, Váy bút chì, Váy chữ A,
   Váy maxi, Váy xếp ly. **Màu CỐ ĐỊNH theo món** (P quần âu, N jeans, A kaki, X jogger,
   Q/W váy) — KHÔNG nhuộm cờ. Cạp ở hàng 31; quần ôm chân qua legGeo.
3. `top-sheet.png` 384×96 — **12 ÁO × 2 hàng giới**, nhuộm **cờ áo** (t/u/v):
   Áo thun, Polo, Sơ mi ngắn tay, Peplum, Gile len, Thun kẻ (nhóm ÁO NGẮN) ·
   Sơ mi+cà vạt/nơ, Len cổ lọ, Hoodie, **Áo dài VN**, Đầm công sở, Đầm maxi (nhóm ÁO DÀI & ĐẦM).
   Cổ áo hàng 17-19, gấu = hemOf (ngắn nữ 26/nam 27, dài nữ 29/nam 30); bề ngang theo
   chestSpan(fe, r) để không lòi eo nữ. Đầm/áo dài tràn xuống che bottom.
4. `jacket-sheet.png` 256×96 — **8 ÁO KHOÁC × 2 hàng giới**, nhuộm **CỜ KHOÁC** (J/L/Z):
   Blazer, Gile vest, Cardigan, Khoác hoodie, Bomber, Măng tô, Khoác jean (denim cố định),
   Khoác da. Kiểu "mở trước": 2 vạt (nam cột 9-11/20-22, nữ 10-12/19-21), giữa lộ áo trong,
   CÓ TAY ÁO (jkSleeves phủ tay hàng 18-22). Vạt gile vest chứa pixel 't'
   → sheet khoác phải nhuộm CẢ cờ khoác LẪN cờ áo.
5. `hair-sheet.png` 960×96 — **30 kiểu tóc × 2 hàng**: hàng 0 chính diện, hàng 1 NHÌN NGHIÊNG PHẢI
   (tự dùng khi thân là dáng ngồi). Vòm chuẩn = dome() hàng 0-5 (mái phải kết ≤ hàng 6 vì
   MẮT hàng 7-9), tóc dài buông theo backLong tới hàng 19 (vai 17). Side = sideCap().
   0-19: Ngắn, Vuốt ngược, Mái lật, Bổ luống, Spiky, Xoăn ngắn, Đầu đinh, Búi nam, Wolf cut,
   Mohawk, Dài thẳng, Dài gợn sóng, Bob, Lob mái thưa, Búi cao, Hai búi, Đuôi ngựa, Đuôi lệch,
   Tóc tết, Twin tails · 20-29: Hime cut, Mái ngố, Bob xoăn, Dài xoăn, Half-bun,
   Tết hai bên, Dreads, Side-shave, Curtain, Afro.
6. `face-sheet.png` 256×96 — 8 khung × 2 HÀNG GIỚI TÍNH: 4 tâm trạng chính diện
   (focus, happy, tired, sneaky) + 4 bản nghiêng phải (khung 4-7, dùng khi ngồi —
   nghiêng chỉ MỘT mắt ở cột 17-19 + mũi nhô cột 22-23 do body vẽ).
   Hàng 1 = mặt NỮ cute: mắt 3×3 đặc + lông mi, má hồng, miệng cười "‿".
7. `acc-sheet.png` 960×48 — **30 phụ kiện**: 4 kính (vuông/tròn/râm/mắt mèo), tai nghe, AirPods,
   khăn đỏ, khăn len, nơ bướm, thẻ nhân viên, beret, mũ len, băng đô, nơ cài tóc, hoa cài,
   khuyên tai, vòng ngọc trai, râu quai nón, ria mép, tàn nhang, mũ lưỡi trai,
   mũ bucket, khẩu trang, tai nghe gaming LED, headphone quàng cổ, kính trong, bờm tai thỏ,
   kẹp sao, dây chuyền trăng, túi đeo chéo. Kính ngang mắt hàng 7-10, mũ hàng 0-6.
   Sheet này CŨNG nhuộm cờ tóc (râu/ria theo màu tóc). Kính (0-3, 25) + ria (18) +
   khẩu trang (22) tự dịch +3px khi ngồi.

Đầu LUÔN cố định ở mọi tư thế. Mắt hàng 7-9 (chính diện cột 12-13 & 18-19), miệng 11-12.

## ⚠️ BẢNG MÀU CỜ 3 TÔNG — luật sắt
Các vùng tùy biến PHẢI tô đúng mã (code nhuộm theo từng pixel):
| Vùng | Base | Bóng | Sáng |
|---|---|---|---|
| Da | `#FF00FF` | `#CC00CC` | `#FF66FF` |
| Áo (top) | `#00FF00` | `#00CC00` | `#66FF66` |
| Tóc | `#00FFFF` | `#00CCCC` | `#66FFFF` |
| **Khoác** | `#FF8800` | `#CC6600` | `#FFAA55` |

KHÔNG nhuộm (màu thật): viền `#1E1826`, trắng `#FFFFFF`, quần âu `#3A4466`/`#2A324E`,
jeans `#4A69A8`/`#3A5488`, kaki `#C9B18C`/`#A8916E`, jogger `#6E7284`/`#565A6B`,
váy đen `#2E2A38`, giày `#241F1C`, đỏ `#B5382F`/`#8C2A24`, vàng `#E0A23C`.
Face sheet KHÔNG bị nhuộm; chi tiết mềm (má hồng, bóng mũi, quầng mắt) dùng pixel alpha.

## Lựa chọn người chơi (av trong storage) — v6
`gender` 0/1 · `skin` 0-5 · `hair` 0-29 · `hairColor` 0-7 · `shirt` 0-7 (màu áo) ·
**`top` 0-11 · `bottom` 0-9 · `jacket` -1..7 · `jacketColor` 0-7** · `acc` -1..29.
Av CŨ (chỉ có `outfit` 0-5) được `normalizeAv()` trong charsheet.js tự đổi:
thun→top0, sơ mi→top6, vest→top6+blazer, hoodie→top8, len→top7, đầm→top10;
quần mặc định nam = quần âu (0), nữ = váy bút chì (6).
Bộ màu thật nằm ở `SKIN_TONES/HAIR_TONES/SHIRT_TONES/JACKET_TONES` (charsheet.js);
ô màu + tên món ở `palette.js` (TOP_NAMES/BOTTOM_NAMES/JACKET_NAMES/ACC_NAMES —
PHẢI cùng thứ tự).

## Quy trình người art — sheet sinh từ code
```
node design/gen-sheets.js            # xuất 7 PNG vào src/art/assets/
node design/gen-sheets.js <thư-mục>  # kèm preview.png các tổ hợp để soát bằng mắt
```
Chỉnh art = sửa builder trong `gen-sheets.js` rồi chạy lại. Các file `.piskel` là thiết kế v2,
ĐÃ LỖI THỜI.

## Kiến trúc code
`charsheet.js`: nạp 7 sheet → `recolorSheet` thay màu cờ (cache Map theo
`skin|hairColor|shirt|jacketColor`, đủ cho người chơi + NPC cùng cảnh; bottom dùng thẳng
ảnh gốc vì màu cố định) → `drawCharSprite(ctx, frame, moodIdx, av, x, y, scale)` ghép
body → bottom → top → jacket → tóc → mặt → acc, chọn hàng theo `av.gender`, tự đổi
mặt/tóc nghiêng + dịch kính/khẩu trang khi frame ≥ 8.
`sprites.js`: `drawChar` giữ NGUYÊN chữ ký cũ (px toàn cục × 0.5 = scale sprite);
sheet chưa nạp thì fallback sprite chuỗi ký tự cũ → các file scenes KHÔNG phải sửa.
Thêm món = thêm builder trong gen-sheets.js + tăng *_COUNT trong `charsheet.js`
+ thêm tên vào `palette.js` (creator tự render chip).
