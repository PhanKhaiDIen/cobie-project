# Hệ sprite nhiều lớp Cobie v5 — tài liệu cho cả 2 người

## Khung & lớp
Khung nhân vật **32×48** (chibi, đầu ≈ 1/2 chiều cao). 5 lớp vẽ chồng theo thứ tự:
1. `body-sheet.png` 320×96 — 10 tư thế × **2 hàng giới tính** (hàng 0 nam / hàng 1 nữ):
   stand, walk1, walk2, type1, type2, phone, coffee, dance, **sit1, sit2** (ngồi nghiêng phải).
   **Nữ là model riêng**: nhỏ hơn (vai hẹp), CÓ NGỰC (hàng 24-27, nhô 1px + bóng chân ngực),
   eo thắt (28-30), HÔNG nở (31-34), chân mảnh, giày có gót.
2. `outfit-sheet.png` 192×96 — 6 trang phục × 2 hàng giới tính:
   Áo thun, Sơ mi (+cà vạt / nơ+váy), Vest (+cà vạt / nơ+váy), Hoodie, Len cổ lọ, Đầm công sở.
   Chỉ được vẽ trong vùng ngực TĨNH (cột 8-23, hàng 17-42) vì dùng chung cho mọi tư thế.
3. `hair-sheet.png` 640×48 — **20 kiểu tóc**: Ngắn, Vuốt ngược, Mái lật, Bổ luống, Spiky,
   Xoăn ngắn, Đầu đinh, Búi nam, Wolf cut, Mohawk, Dài thẳng, Dài gợn sóng, Bob, Lob mái thưa,
   Búi cao, Hai búi, Đuôi ngựa, Đuôi lệch, Tóc tết, Twin tails.
4. `face-sheet.png` 256×48 — 8 khung: 4 tâm trạng chính diện (focus, happy, tired, sneaky)
   + 4 bản NGHIÊNG PHẢI (khung 4-7), tự dùng khi thân là dáng ngồi (khung 8-9).
5. `acc-sheet.png` 640×48 — **20 phụ kiện**: 4 kính (vuông/tròn/râm/mắt mèo), tai nghe, AirPods,
   khăn đỏ, khăn len, nơ bướm, thẻ nhân viên, beret, mũ len, băng đô, nơ cài tóc, hoa cài,
   khuyên tai, vòng ngọc trai, râu quai nón, ria mép, tàn nhang.
   Sheet này CŨNG nhuộm cờ tóc (râu/ria theo màu tóc). Kính (0-3) + ria (18) tự dịch +4px khi ngồi.

Đầu LUÔN cố định (da cột 6-25, hàng 3-19) ở mọi tư thế. Mắt hàng 10-13 (chính diện cột 10-12 & 19-21).

## ⚠️ BẢNG MÀU CỜ 3 TÔNG — luật sắt
Các vùng tùy biến PHẢI tô đúng mã (code nhuộm theo từng pixel):
| Vùng | Base | Bóng | Sáng |
|---|---|---|---|
| Da | `#FF00FF` | `#CC00CC` | `#FF66FF` |
| Áo | `#00FF00` | `#00CC00` | `#66FF66` |
| Tóc | `#00FFFF` | `#00CCCC` | `#66FFFF` |

KHÔNG nhuộm (màu thật): viền `#1E1826`, trắng `#FFFFFF`, quần `#3A4466`/`#2A324E`,
giày `#241F1C`, đỏ `#B5382F`/`#8C2A24`, vàng `#E0A23C`. Face/acc sheet KHÔNG bị nhuộm;
chi tiết mềm (má hồng, bóng mũi, quầng mắt) dùng pixel bán trong suốt (alpha).

## Lựa chọn người chơi (av trong storage)
`gender` 0/1 · `skin` 0-5 · `hair` 0-7 · `hairColor` 0-7 · `shirt` 0-7 · `outfit` 0-5 · `acc` -1..3.
Bộ màu thật nằm ở `SKIN_TONES/HAIR_TONES/SHIRT_TONES` (charsheet.js); ô màu creator ở `palette.js`
(PHẢI cùng thứ tự).

## Quy trình người art — sheet sinh từ code
```
node design/gen-sheets.js            # xuất 5 PNG vào src/art/assets/
node design/gen-sheets.js <thư-mục>  # kèm preview.png các tổ hợp để soát bằng mắt
```
Chỉnh art = sửa builder trong `gen-sheets.js` rồi chạy lại. Các file `.piskel` là thiết kế v2,
ĐÃ LỖI THỜI. Nếu vẽ tay bằng Piskel thì export đè PNG nhưng phải giữ đúng bố cục trên.

## Kiến trúc code
`charsheet.js`: nạp 5 sheet → `recolorSheet` thay màu cờ (cache Map theo bộ màu, đủ cho
người chơi + NPC cùng cảnh) → `drawCharSprite(ctx, frame, moodIdx, av, x, y, scale)` ghép 5 lớp,
chọn hàng theo `av.gender`, tự đổi mặt nghiêng + dịch kính khi frame ≥ 8.
`sprites.js`: `drawChar` giữ NGUYÊN chữ ký cũ (px toàn cục × 0.5 = scale sprite);
sheet chưa nạp thì fallback sprite chuỗi ký tự cũ → các file scenes KHÔNG phải sửa.
Thêm kiểu tóc/outfit/phụ kiện = thêm builder + tăng HAIR_COUNT/OUTFIT_COUNT/ACC_COUNT
trong `charsheet.js` + thêm lựa chọn ở màn creator (`detail.js`).
