# Thẻ API cảnh — đọc MỘT lần thay cho engine

Dùng cho việc vẽ/sửa cảnh, đạo cụ, sự kiện trong `src/art/scenes-strip.js` (skill `sprite-lean`).
Nhân vật là ẢNH (sheet PNG do Codex/Gemini sinh, xem `design/forge/`) — KHÔNG vẽ người bằng code.

## Lệnh

| Việc | Lệnh |
|---|---|
| Mục lục key + dòng | `node tools/ctx.js list` |
| Mốc toạ độ, API vẽ, NPC, sự kiện | `node tools/ctx.js anchors` |
| Bảng màu | `node tools/ctx.js palette` |
| Ngữ cảnh 1 cảnh/hàm (< 3 KB) | `node tools/ctx.js <key>` · đoạn cụ thể `--lines a-b` (≤ 60 dòng) |
| Kiểm tra cú pháp | `node --check src/art/scenes-strip.js` |
| Ảnh soát (code runtime thật) | `node tools/peek.js <cảnh\|ev:N> [--k 0.5] [--hour 21] [--zoom 2] --quiet` → `preview/peek.png` |

Cảnh: `working overtime meeting break slacking salary home off`. Sự kiện `ev:N` (N = type 0-20,
ép ở cảnh working). Chữ trong ảnh soát chỉ là vạch xám.

## Toạ độ (logic, đã nhân ×1.5 khi ra canvas)

- Hộp nhân vật 32×48. `fy = H - 10` mặt sàn, `cy = fy - 48` đỉnh hộp người đứng. H logic ≈ 64…106 →
  mọi thứ neo theo `fy`/`H`, KHÔNG số tuyệt đối theo chiều dọc. Ngang neo theo `W * tỉ lệ`.
- `px(ctx,x,y,w,h,"#hex")` khối đặc · `dither(ctx,x,y,w,h,"#hex",2)` rải bàn cờ · `groundBand(...)` sàn.
- Nét 1px logic ra 1-2px thật (làm tròn từng cạnh) — chi tiết nhỏ nhất nên ≥ 2px logic.
- Thứ tự = thứ tự vẽ: nền → đồ phía sau → người → đồ phía trước (bàn che chân = chiều sâu).

## Nhân vật trong cảnh

`drawChar(ctx, av, BODY_*, mood, x, y, 2.0, flip)` — x,y góc trên-trái hộp 32×48.
Tư thế: STAND · WALK1/2 (đi thẳng) · WALKS1/2 (đi ngang nhìn PHẢI, `flip=true` = sang trái) ·
TYPE1/2 · PHONE · COFFEE · DANCE1/2 · SIT1/2 (ngồi nghiêng phải, tay chạm mép bàn `fy-26`).
Sprite tự cầm cốc/điện thoại. NPC sẵn có: `STAFF[0..3] BOSS COURIER CLEANER SHIPPER ITGUY`.

## Mẫu thêm đạo cụ

```js
function spPrinter(ctx, x, fy, f) {            // máy in văn phòng (đặt sát tường, đáy chạm sàn)
  px(ctx, x, fy - 14, 16, 14, "#D8D4CC");       // thân
  px(ctx, x, fy - 14, 16, 2, "#F2EFE8");        // mặt trên sáng
  px(ctx, x + 2, fy - 18, 12, 4, "#F5EFDD");    // giấy chờ
  px(ctx, x + 12, fy - 10, 2, 2, f % 2 ? "#3E8E7E" : "#2C6A5E");  // đèn nháy theo frame f
}
```
Gọi trong hàm cảnh sau nền, trước người: `spPrinter(ctx, (W * 0.70) | 0, fy, f);`.
Đặt tên `sp<TênĐồ>`, khai báo cạnh các `sp*` cùng loại (xem `list`), một dòng chú thích tiếng Việt.

## Sự kiện mới

Thêm type vào `EVT_DUR` + `POOL_DAY`/`POOL_NIGHT`; nhắm bàn NPC thì thêm vào `SLOT_EVENTS`.
Ngoài kính dùng `CUR_H`. Test: `node tools/peek.js ev:<type> --k 0.2` rồi `--k 0.7`.
