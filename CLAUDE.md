# Đồng Nghiệp Ảo — Chrome Extension (MV3)

Nhân vật pixel sống đời công sở song song với người dùng: tự phát hiện trạng thái
(làm việc / họp / nghỉ / lướt web / tăng ca / ngày lương / về nhà / ngủ) từ tab +
idle, hiển thị bằng một **thanh ngang dính đáy màn hình** render cảnh pixel-art.
Mọi dữ liệu lưu `chrome.storage.local`, KHÔNG gửi đi đâu.

## ⚠️ Quy tắc bắt buộc

- **KHÔNG thêm attribution vào commit/PR** (không `Co-Authored-By: Claude`, không
  "Generated with Claude"). Người dùng yêu cầu rõ — đã từng phải filter-branch gỡ.
- Commit message tiếng Việt không dấu, mô tả gạch đầu dòng.
- Art nhân vật v9 sinh bằng `design/forge/build-wardrobe.py` / `build-npc.py` (gen-sheets.js là hệ v7 cũ).
- Hạn chế dùng Codex: việc Claude tự làm được thì tự làm; hỏi trước khi chạy loạt Codex.
- Luôn `node --check` các file JS đã sửa (không có bundler/test framework).

## Kiến trúc

```
manifest.json                 MV3, service worker module, permissions: storage/alarms/tabs/idle
src/core/background.js        bộ não: detect() mỗi phút (alarm) + theo sự kiện tab;
                              đếm workMinutesToday/meetingMinutesToday/continuousWork
                              (chỉ cộng khi countMinutes=true từ alarm); ngày lương clamp tháng ngắn
src/core/windows.js           quản lý cửa sổ: icon → creator (chưa config) / bar; message
                              "open-creator"/"open-dashboard"; tự mở bar khi configured=true
src/ui/bar.html + bar.js      CỬA SỔ CHÍNH: panel trạng thái (tên, pill, tâm trạng/năng lượng,
                              phút làm/họp, đếm ngày lương, nút XEM THỬ demo, ✎ sửa, 🧪 dashboard)
                              + dải cảnh canvas. Bố cục KHOÁ: tự nảy về kích thước khi bị resize.
                              bar.js bơm globalThis.WORK_STATS={workMin,continuous} cho scene.
src/ui/detail.html/.js        màn TẠO NHÂN VẬT (cửa sổ riêng 400×700, 5 tab: Cơ thể/Tóc/Đồ/
                              Phụ kiện/Thông tin). Tab ĐỒ chia 6 nhóm: ÁO NGẮN · ÁO DÀI & ĐẦM ·
                              QUẦN DÀI · QUẦN NGẮN & VÁY · ÁO KHOÁC (+Không) · MÀU KHOÁC.
                              makeChips cho phép NHIỀU nhóm cùng key (chipGroups registry —
                              bấm nhóm này tự bỏ chọn nhóm kia). Lưu xong tự window.close()
src/ui/dock.js                định vị cửa sổ creator giữa màn hình
src/ui/bar.css                theme chung (biến --bg/--gold/--teal...), style creator + panel
src/shared/state.js           STATE_LABELS: pill + câu thoại từng trạng thái
src/art/charsheet.js          nạp 7 sheet PNG, nhuộm màu cờ (body = da+áo, jacket = khoác+áo),
                              normalizeAv() migrate av cũ (outfit 0-5 → top/bottom/jacket),
                              drawCharSprite() ghép 7 lớp, bottom frame = món×4+LEGPOSE[frame]
src/art/sprites.js            drawChar() chữ ký cũ (px toàn cục ×0.5 = scale) → cầu nối
                              drawCharSprite; BODY_* token; fallback legacy nếu sheet chưa nạp
src/art/scenes-strip.js       8 CẢNH + 21 SỰ KIỆN + NPC + thời gian thật (file lớn nhất)
src/art/scenes-iso.js         KHÔNG dùng nữa (cảnh isometric cũ, giữ tham khảo)
src/art/palette.js            px()/dither() + mảng swatch/tên creator (SKINS/HAIR_COLORS/SHIRTS/
                              HAIR_STYLES/TOP_NAMES/BOTTOM_NAMES/JACKET_NAMES/JACKET_COLORS/
                              ACC_NAMES) — PHẢI cùng thứ tự với *_TONES trong charsheet.js
src/art/assets/*.png          body-v9 / head-v9 / boss-v9 / cleaner-v9 (SINH TỪ design/forge) — đừng sửa tay;
                              7 sheet v7 + char-sheet.png cũ còn đó nhưng runtime không dùng
src/dev/dashboard.html/.js    dashboard test: ép 21 sự kiện (FORCE_EVENT), tua k, tốc độ,
                              ngày/đêm, kéo giờ (FORCE_HOUR), lịch sự kiện sắp tới
design/gen-sheets.js          GENERATOR sprite — nguồn sự thật của toàn bộ art nhân vật
design/*.piskel               LỖI THỜI (thiết kế v2)
docs/DOC-SPRITE-V2.md         hợp đồng art↔code chi tiết (v7)
docs/SKILL-NOTES.md           motion tokens + design taste đã học — ĐỌC trước khi thêm
                              animation/hiệu ứng UI (duration/easing chuẩn, reduced-motion,
                              mở chậm hơn đóng, mỗi màn một "moment")
```

## Hệ sprite v9 — ĐANG DÙNG (2 lớp THÂN + ĐẦU, tủ đồ Codex)

- `body-v9.png` 5120×144: 8 bộ đồ (`wear`) × 10 tư thế × khung 64×72, hàng 0 nam / 1 nữ; vùng đầu đã xoá.
  `head-v9.png` 1280×144: 10 kiểu tóc (`hair`) × [chính diện, nghiêng]; tư thế 8-9 dùng nghiêng.
  Đầu cùng chỗ ở mọi tư thế (headDy = 0). Runtime: tóc DƯỚI cằm vẽ trước thân (rủ sau vai,
  không che tay nhảy), phần trên cằm vẽ sau — `HEAD_SPLIT` [[30,30],[29,29]] trong charsheet.js.
- Ô chưa sinh → runtime tự lùi về đồ 0 / tóc 0 (`cellsPresent`). Tên ở palette.js
  `HAIR9_NAMES` / `WEAR_NAMES` [nam, nữ] — PHẢI cùng thứ tự HAIR/OUTFIT trong gen-wardrobe.py.
- Pipeline: `gen-wardrobe.py hair|outfit <giới> [id…]` (Codex edit từ poses/; áo chính vẽ
  XANH LÁ để tự nhận vùng nhuộm; chạy lại tự bỏ qua ô đã có, làm lại ô lỗi) →
  `build-wardrobe.py` → `test-compose.py` soát ghép. Quota Codex có hạn: hết thì RATE_LIMIT.
- Bẫy đã gặp: căn biến thể theo phép đặt của TƯ THẾ GỐC (tóc búi/dựng làm lệch tâm đầu);
  tóc dưới cằm chỉ lấy mảng NỐI LIỀN tóc trên đầu (không ăn cà vạt/viền tay); da phải "ấm"
  (giày trắng từng bị nhuộm da); tông áo = trung vị độ sáng (màu phổ biến nhất làm áo bạc);
  vùng xoá đầu theo hình đầu gốc, riêng tư thế nhảy chỉ xoá mặt+tóc (tay giơ sát đầu).
- av: `{gender, skin, hairColor, shirt, hair 0-9, wear 0-7}`; field cũ giữ nhưng bỏ qua.

## Hệ sprite v8 — CŨ (1 sheet, không tách lớp) (nhân vật vẽ bằng Codex qua agent-sprite-forge)

- 1 sheet `src/art/assets/char-sheet.png` 640×144: 10 tư thế (cùng thứ tự v7) × khung
  **64×72** (thân danh nghĩa 48×72, dư 8px mỗi bên cho tay dang) × 2 hàng (0 nam / 1 nữ).
- Pipeline (design/forge/, cần Python 3.12 + numpy/Pillow/scipy, Codex đã login):
  `specs/*.json` → master (`master_still.py`, đã duyệt nam take 3 / nữ take 2) →
  `gen-poses.sh` (10 tư thế, identity_ref = master) → `build-sheet.py` (tách magenta,
  majority-vote thu nhỏ 70px cao, ưu tiên nét viền tối) → `encode-sheet.py` + `materials.json`
  (gán vật liệu) → char-sheet.png. Ảnh mẫu style-ref là stock có watermark — chỉ tham chiếu style.
- Nhuộm theo ĐỘ SÁNG: da (v,0,v) · tóc (0,v,v) · áo (0,v,0); runtime màu = tông × v/160
  (charsheet.js recolorSheet). Tóc gán theo VỊ TRÍ (họ nâu trong vùng đầu), cốc cà phê loại trừ.
- Chỉ còn tuỳ biến gender + skin + hairColor + shirt (creator 2 tab). Field cũ trong av giữ
  nguyên cho tương thích nhưng bị bỏ qua. Chưa có mặt theo tâm trạng (moodIdx bỏ qua).
- Sprite tự cầm cốc (tư thế 6) + điện thoại (5) → scenes KHÔNG vẽ thêm (chỉ hơi nóng/ly trà sữa đè).
- **Cảnh co giãn ×1.5**: `renderStrip` bọc ctx bằng `scaledCtx` (SCENE_SCALE) — scenes vẫn viết
  theo hộp 32×48 logic, mỗi cạnh rect làm tròn riêng; drawChar nhận proxy qua `ctx.__real`
  và vẽ sprite 1:1. Canvas thật tối thiểu 96 (SCENE_MIN_H bar.js, dashboard.js).
- Hệ v7 bên dưới + gen-sheets.js + 7 sheet cũ: KHÔNG còn được runtime dùng (giữ tham khảo).

## Hệ sprite v7 — CŨ, không dùng (hợp đồng — xem docs/DOC-SPRITE-V2.md)

- Khung **32×48**, TỈ LỆ BÁN THỰC kiểu RPG sheet (đầu ≈ 1/3, có cổ, chân dài).
  7 lớp vẽ chồng: body → **bottom → top → jacket** → hair → face → acc.
- **Mốc thân v7**: đầu da cột 10-21 hàng 2-13 (viền 9/22) · tai c8/c23 r6-8 · cổ 15-16 ·
  vai 17 · ngực 18-30 (vùng áo tĩnh) · viền đáy thân 31 · chân 32-44 · giày 45-47 ·
  mắt hàng 7-9 (cột 12-13 & 18-19) · miệng 11-12 · ngồi: mũi nhô c22-23, MỘT mắt c17-19.
- **body-sheet 320×96**: 10 tư thế (stand, walk1, walk2, type1, type2, phone, coffee,
  dance, sit1, sit2) × 2 hàng giới tính, **chân trần** + thân/tay tô cờ áo
  (→ charsheet nhuộm body bằng CẢ cờ da LẪN cờ áo — thiếu là ngực xanh lá).
  Hình chân lấy từ **legGeo(pose, fe)** dùng chung với bottom — đổi chân sửa MỘT chỗ.
  Đi bộ: một chân nhấc (rEnd 41, giày hổng đất). Nữ KÍN ĐÁO: KHÔNG khối ngực (yêu cầu
  người dùng — đừng thêm lại), nữ tính từ eo thắt 24-25 + hông 27-29 + pumps.
- **bottom-sheet 1280×96**: 10 quần/váy × 4 dáng chân × 2 giới; khung =
  `món×4 + LEGPOSE[frame]` (LEGPOSE=[0,1,2,0,0,0,0,0,3,3]). Màu CỐ ĐỊNH theo món,
  KHÔNG nhuộm cờ. Cạp hàng 31; quần ôm chân qua legGeo.
- **top-sheet 384×96**: 12 áo × 2 giới nhuộm cờ áo — nhóm NGẮN (thun, polo, sơ mi ngắn,
  peplum, gile len, thun kẻ) + nhóm DÀI & ĐẦM (sơ mi cà vạt/nơ, len cổ lọ, hoodie,
  áo dài VN, đầm công sở, đầm maxi — đầm tràn che bottom). Cổ áo r17-19, gấu theo hemOf,
  bề ngang theo chestSpan(fe, r).
- **jacket-sheet 256×96**: 8 khoác × 2 giới nhuộm **CỜ KHOÁC** J/L/Z + CÓ TAY ÁO
  (jkSleeves r18-22); gile vest chứa pixel 't' → nhuộm cả 2 cờ (blazer, gile vest,
  cardigan, khoác hoodie, bomber, măng tô, khoác jean denim, khoác da).
- **hair-sheet 960×96**: 30 kiểu × 2 hàng — hàng 0 chính diện, hàng 1 NHÌN NGHIÊNG
  (tự dùng khi frame ≥ 8 tức dáng ngồi). Vòm dome() r0-5, mái kết ≤ r6 (mắt r7!),
  tóc dài backLong tới r19; side = sideCap().
- **face-sheet 256×96**: 2 hàng giới tính × (4 tâm trạng + 4 bản nghiêng một-mắt).
  Hàng nữ = mắt 3×3 đặc + lông mi + má hồng + cười "‿".
- **acc-sheet 960×48**: 30 phụ kiện; CŨNG nhuộm cờ tóc (râu/ria theo màu tóc);
  kính (0-3, 25) + ria (18) + khẩu trang (22) dịch +3×scale khi ngồi.
- Màu cờ 3 tông: da #FF00FF/#CC00CC/#FF66FF · áo #00FF00/#00CC00/#66FF66 ·
  tóc #00FFFF/#00CCCC/#66FFFF · **khoác #FF8800/#CC6600/#FFAA55**. Chi tiết mềm = pixel alpha.
- av trong storage: `{gender, skin 0-5, hair 0-29, hairColor 0-7, shirt 0-7, top 0-11,
  bottom 0-9, jacket -1..7, jacketColor 0-7, acc -1..29}`. Av cũ chỉ có `outfit 0-5` →
  `normalizeAv()` (charsheet.js) tự migrate, mọi nơi vẽ đều đi qua nó.
- Cache nhuộm: Map theo `skin|hairColor|shirt|jacketColor` (đủ cho player + NPC cùng cảnh).
- Đạo cụ neo theo người trong scenes (v7): cốc cà phê cy+12 (tay nâng r17-18),
  điện thoại cy+18 (tay r21-23), que chỉ cy+26 (tay đứng r25-27), tay ngồi gõ r23-25
  chạm mép bàn fy-26. Đổi geometry thân phải rà lại các mốc này.

## Dải cảnh (scenes-strip.js)

- **Nội thất (vẽ bằng code, KHÔNG dùng Codex)**: `officeDecor()` bày đồ vào khoảng trống giữa 2 bàn
  (tủ hồ sơ, máy in, cây nước, bảng trắng, kệ sách, máy photocopy, cây…) — khoảng trống đổi theo W nên
  chỉ đặt món còn vừa; ban đêm phủ lớp tối. Phòng họp / pantry / góc chill thêm đồ + NPC khi `W > 560`
  (W logic). Đạo cụ mới đặt tên `sp*`, soát bằng `node tools/peek.js <cảnh> --w 1160 --h 128`
  (bề rộng thanh thật) VÀ `--w 640` (hẹp) để chắc không đè nhau.

- **Canvas pixel-perfect**: bar.js `fitCanvas()` tính theo devicePixelRatio, chọn zoom
  NGUYÊN (pixel game = N pixel thiết bị), cao canvas 64–80 tuỳ DPI → cảnh phải
  **co giãn theo H**: `fy = H - 10`, nhân vật đứng `cy = fy - 48`, tường kính đáy
  `skyB = H - 26`, sự kiện ngoài trời đọc biến module `CUR_H`.
- 8 cảnh: working/overtime (văn phòng lầu cao tường kính — officeHigh), meeting,
  break (pantry), slacking (góc chill), salary (sân khấu), home (phố đêm), off (phòng ngủ).
- **Văn phòng lầu cao**: 5 chỗ ngồi (player giữa, slot 2), 4 NPC (STAFF) với hành vi
  random mỗi ~9s (`staffMood`): gõ phím/ngủ gật/làm việc riêng/vươn vai/rời bàn.
  Nhân vật ngồi NGHIÊNG PHẢI nhìn vào màn hình.
- **Thời gian THẬT**: bầu trời theo `realHour()` (đêm/bình minh/ngày/hoàng hôn/chạng vạng
  — `dayPhase` + `SKY_PHASES`), đồng hồ treo tường kim thật, nghỉ trưa 12-13h NPC rời bàn,
  chiều thứ 6 lười, nhắc nghỉ khi `continuousWork ≥ 50` (player vươn vai + thoại đổi),
  deadline mode `workMin > 360` (gõ nhanh gấp đôi).
- **21 sự kiện** random mỗi chu kỳ 5.5 phút (`officeEvent`, deterministic theo t):
  ngoài kính 0-2,8-13 (Người Nhện, máy bay, lau kính, bồ câu, drone, băng rôn,
  mưa+chớp+cầu vồng, pháo hoa đêm, UFO hiếm 1/29) · trong VP 3-7,14-20 (sếp la ngủ gật,
  rời VP, uống nước, WC, văn thư giao giấy, sếp đi tuần, lao công, mất điện,
  shipper trà sữa, sinh nhật, IT sửa máy 5 pha, mèo). Đêm chỉ POOL_NIGHT.
  Sự kiện nhắm slot: SLOT_EVENTS=[3,4,5,6,19] → slot 3 (fallback 1), không bao giờ player.
  Walker đi SAU dãy bàn (bị bàn che chân = chiều sâu); riêng sếp la + IT đi lối TRƯỚC
  (walker.front). Hook test: `globalThis.FORCE_EVENT={type,k}`, `globalThis.FORCE_HOUR`.

## Tính năng "viral" (11/2026)

- **Thẻ tổng kết + sổ sưu tầm**: nút 🏆 → `src/ui/recap.html/.js` (cửa sổ riêng). Thẻ canvas 1080×1920
  (hôm nay / 7 ngày) có danh hiệu theo số liệu (`titleOf`), LƯU ẢNH / SAO CHÉP. Sổ: 22 mục
  (`EVENT_NAMES`, index = type sự kiện, 21 = capybara) đọc `seenEvents`.
- **Số liệu** (background.js, reset mỗi ngày, ngày cũ vào `history` 14 ngày): `slackMinutesToday`,
  `overtimeMinutesToday`, `maxTabsToday`, `longestStreakToday`, `tabCount`; bar.js ghi `seenEvents` +
  `bossScoldToday` (`trackEvent`). background KHÔNG ghi đè các key do trang khác ghi (xem vòng `delete`).
- **Sự kiện theo ngày/giờ thật** (scenes): 17:00-17:15 cả phòng đi về · ngày đôi 9.9→12.12 săn sale
  (mood `shop`, băng rôn) · sáng thứ Hai zombie (mood `coffee`) · `season()` Tết/Noel/Halloween
  (`seasonDecor`, bảng `TET_DATES` tới 2030) · capybara xen kẽ mèo (chu kỳ lẻ) · lương bay đi.
- **Phản ứng hành vi thật** (bar.js bơm `WORK_STATS {tabs, meetMin, workEnd}`): ≥ 30 tab bốc khói ·
  OT sau 22h "MẸ: VỀ CHƯA CON?" · lướt mạng sếp thò vào · họp có đồng hồ "5' → thực tế" · tan đúng giờ pháo hoa.
- **Mã nhân vật** (creator tab THÔNG TIN): `DNA1.<base64>` = tên + 6 chỉ số ngoại hình, không qua máy chủ;
  `friends` (tối đa 4) thay NPC trong văn phòng (`globalThis.FRIENDS`, có tên trên đầu).
- **Ngành** (`job`): câu thoại riêng `JOB_LINES` trong state.js; slang GenZ thêm vào `STATE_LABELS`.
- Thử nhanh: `DATE=2026-12-24 TABS=37 FRIEND=Mai CAPY=1 node tools/peek.js working ev:20 --hour 17.1`.

## Cách test (không có framework)

- **Dashboard trong extension**: nút 🧪 trên panel → src/dev/dashboard.html.
- **Harness Node render PNG** (viết lại được trong scratchpad của phiên mới):
  fake ctx {fillRect/fillText/clearRect} ghi vào Buffer RGBA + stub drawChar dùng
  frames export từ `design/gen-sheets.js` (module.exports: BODY_M/F, TOP_M/F,
  BOTTOM_M/F, JK_M/F, HAIR_FRAMES, HAIR_SIDE, FACE_FRAMES, FACE_F, ACC_FRAMES,
  LEGPOSE, COLORS, colRgba, pngEncode, FW/FH), rồi `eval(palette.js +
  scenes-strip.js)` và gọi renderStrip → encode PNG → Read xem bằng mắt.
  Stub drawChar v7: scale = px×0.5; lớp body → bottom(món×4+LEGPOSE[frame]) → top
  → jacket (nếu ≥0) → hair (HAIR_SIDE khi frame≥8) → face (FACE_F nữ, +4 khi side)
  → acc (dịch +3 khi side với 0-3/18/22/25); bỏ pixel alpha<200; migrate av cũ
  như normalizeAv. Gallery tóc/phụ kiện: blit từng ô lưới, nền tím nhạt.
- `node design/gen-sheets.js <thư-mục>` xuất kèm preview.png 12 tổ hợp để soát mắt
  (THƯ MỤC PHẢI TỒN TẠI trước, không thì ENOENT).

## Bẫy đã gặp (đừng lặp lại)

- Canvas kéo giãn CSS tỉ lệ lẻ → pixel lệch trên Windows scaling; luôn giữ cơ chế
  zoom nguyên theo devicePixelRatio ở bar.js/dashboard.js.
- Tóc/mặt/kính KHÔNG được "dịch pixel" để giả nghiêng — phải dùng khung nghiêng riêng.
- Sự kiện mới nhắm vào bàn NPC phải thêm type vào SLOT_EVENTS, không thì evSlot=-1.
- scenes offsets neo theo sprite 32×48 v7 (tay ngồi gõ hàng 23-25 cột 26-29, tay cà phê
  hàng 17-18 cột ~26, tay phone hàng 21-23...) — đổi geometry sprite phải rà lại đạo cụ.
- Splice section bằng PowerShell PHẢI so khớp anchor nguyên dòng (-eq / StartsWith) và
  assert start/end trước khi ghi — regex lỏng từng ăn mất nửa file (phục hồi bằng cách
  decode ngược PNG sheets, xem scratchpad recovery/decode-hair.js).
- `Date.now()` ok trong extension nhưng scenes nhận `t` từ rAF; sự kiện/giờ dùng
  realHour()/officeEvent(t) — dashboard ép qua FORCE_*.
- Sau `chrome://extensions` reload: cửa sổ bar CŨ chết liên lạc (context invalidated)
  → phải đóng mở lại; nút 🧪 mở cửa sổ trực tiếp không qua background vì lý do này.
- Tạo nhân vật xong windows.js tự mở bar (storage.onChanged configured=true).

## Git

- main = nhánh chính; làm việc trên nhánh feature rồi merge.
- Lịch sử đã được filter-branch để gỡ attribution — KHÔNG thêm lại.

## Cài máy mới (để làm tiếp ở máy khác) — clone về là chạy

1. `git clone https://github.com/PhanKhaiDIen/cobie-project.git` → `git switch feat/tu-do-v9` (= main).
2. **Skill đã nằm trong repo**: `.claude/skills/` (generate2dsprite, generate2dmap, generate2dmedia,
   video2dsprite, codeart2d, game-development, sprite-lean) — Claude Code TỰ NẠP khi mở dự án, không cần cài.
   Xem `.claude/skills/README.md` (nguồn + giấy phép).
3. Chạy `powershell -ExecutionPolicy Bypass -File tools\setup-may-moi.ps1` (Windows) hoặc
   `bash tools/setup-may-moi.sh`: kiểm tra git/node/python, cài numpy+Pillow+scipy, chép skill sang
   `~/.codex/skills` cho Codex CLI. Chỉ sửa code/cảnh thì cần **Node** là đủ.
4. Chrome → `chrome://extensions` → Developer mode → **Load unpacked** → chọn thư mục repo.
5. **Dữ liệu extension** (nhân vật, số liệu, lịch sử, sổ sưu tầm, bạn bè) nằm trong Chrome từng máy:
   máy cũ ✎ → THÔNG TIN → **⬇ XUẤT DỮ LIỆU** (file .json) → máy mới **⬆ NHẬP**. (Chỉ cần ngoại hình thì dùng MÃ NHÂN VẬT.)
6. Sinh ảnh mới: user tự tạo bằng app ChatGPT/Gemini theo `design/forge/gemini-*/HUONG-DAN.txt`.
   Codex tự động (tuỳ chọn): `npm i -g @openai/codex` + `codex login`.
7. KHÔNG có trong repo (không bắt buộc): `design/forge/refs/style-ref.png` (ảnh mẫu stock có watermark),
   `design/forge/build/`, `.forge/`, thư mục lượt Codex lỗi, `.claude/settings.local.json`, bộ nhớ Claude
   (`~/.claude/projects/…/memory` — 2 quy tắc trong đó đã chép vào mục "Quy tắc bắt buộc").

## Tình trạng hiện tại (cập nhật 11/11/2026, cuối ngày)

**ĐÃ XONG, ĐÃ MERGE VÀO main + push** (nhánh làm việc `feat/tu-do-v9` = main):
- Sprite v9 2 lớp (thân + đầu): 8 bộ đồ × 10 kiểu tóc mỗi giới, 13 tư thế (đi ngang 4 nhịp).
- NPC model riêng: sếp (`boss`), cô lao công (`cleaner`) — ảnh Gemini/ChatGPT → `build-npc.py`.
- Cảnh sếp la um sùm, lao công lau nhà, nội thất mọi phòng (vẽ bằng code).
- Sửa: lưu nhân vật mở thêm thanh; logic phát hiện trạng thái từ tab (+ lý do khi rê chuột vào nhãn);
  nhắc nghỉ chỉ 10 giây mỗi 3 phút.
- Tính năng viral: thẻ tổng kết 🏆 + sổ sưu tầm, sự kiện theo ngày giờ thật, phản ứng hành vi thật,
  mã nhân vật, câu thoại theo ngành.
- Công cụ: `tools/ctx.js`, `tools/peek.js`, `docs/scene-card.md`, `AGENTS.md`.

**CÒN LẠI (không gấp):**
- Cardigan nữ (female-o07) chưa có dáng đi ngang: cần 2 ảnh sải bước + 1 ảnh khép chân (ChatGPT).
- NPC khác (shipper, IT, văn thư) có thể làm model riêng như sếp: thêm vào `MODELS` (build-npc.py)
  + `NPC_MODELS` (charsheet.js) + `model: "<tên>"` trong scenes.
- Dashboard 🧪 chưa có nút ép ngày (FORCE_DATE) và capybara — hiện thử bằng `tools/peek.js`.
- Mặt theo tâm trạng (cười khi nhảy, cúi nhìn điện thoại) đã mất từ v9; tóc dựng/búi chạm mép khung.
- Thẻ tổng kết + màn THÔNG TIN mới chỉ được user thử nhanh trong Chrome, chưa soát kỹ từng nút.
