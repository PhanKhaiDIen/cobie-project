# Đồng Nghiệp Ảo — Chrome Extension (MV3)

Nhân vật pixel sống đời công sở song song với người dùng: tự phát hiện trạng thái
(làm việc / họp / nghỉ / lướt web / tăng ca / ngày lương / về nhà / ngủ) từ tab +
idle, hiển thị bằng một **thanh ngang dính đáy màn hình** render cảnh pixel-art.
Mọi dữ liệu lưu `chrome.storage.local`, KHÔNG gửi đi đâu.

## ⚠️ Quy tắc bắt buộc

- **KHÔNG thêm attribution vào commit/PR** (không `Co-Authored-By: Claude`, không
  "Generated with Claude"). Người dùng yêu cầu rõ — đã từng phải filter-branch gỡ.
- **Commit chuyên nghiệp** (người dùng yêu cầu 12/11/2026) — tiếng Việt KHÔNG dấu, theo Conventional Commits:
  - Tiêu đề `<loai>(<pham-vi>): <mo ta>` — loai: feat · fix · docs · refactor · style · perf · test · chore · art;
    phạm vi: bar · background · scenes · recap · shop · creator · kpi · art · tools · docs… Mệnh lệnh, viết thường,
    ≤ 72 ký tự, không chấm cuối. Vd `feat(kpi): hien ten va tien do nhiem vu tren the nhan vien`.
  - Dòng trống → thân: 1-2 câu VÌ SAO (vấn đề / yêu cầu) rồi gạch đầu dòng THAY ĐỔI GÌ, xuống dòng ~72 ký tự.
    Chân nếu cần: `Lien quan: <nhanh>` · `BREAKING CHANGE: …` (đổi dữ liệu storage không tương thích).
  - Mỗi commit MỘT thay đổi logic (tách code / tài liệu / công cụ thử khi độc lập); `git add` đúng từng file, không
    kèm preview/ hay thư mục lượt Codex lỗi. Trước khi commit: `node --check` + `git diff --stat`.
  - Message nhiều dòng: ghi ra file tạm rồi `git commit -F <file>` (tránh lỗi quote/encoding trên Windows).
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
src/ui/bar.html + bar.js      CỬA SỔ CHÍNH: THẺ NHÂN VIÊN (ảnh, mã NV, pill trạng thái, cấp bậc,
                              2 thanh sếp nghi/thăng chức (bỏ tâm trạng + năng lượng 12/11), phút làm/họp/lướt, xu, ngày tới lương) + phím
                              Cửa hàng / Tổng kết / Sửa / Thử + XEM THỬ 8 cảnh, dưới là dải cảnh canvas.
                              Bố cục KHOÁ: tự nảy về kích thước khi bị resize. bar.js bơm globalThis
                              WORK_STATS / CAREER / SLACK_SITE / FRIENDS cho scene; trackEvent ghi seenEvents;
                              placeSpeech đặt bong bóng thoại trên đầu nhân vật.
src/ui/detail.html/.js        màn TẠO NHÂN VẬT (cửa sổ riêng 400×700, 4 tab v9: NGOẠI HÌNH ·
                              TÓC · ĐỒ · THÔNG TIN — tên, ngành, giờ làm, ngày lương, MÃ NHÂN VẬT
                              DNA1, bạn bè, ⬇ XUẤT / ⬆ NHẬP dữ liệu). Lưu xong tự window.close()
src/ui/recap.html/.js         thẻ tổng kết 1080×1920 (hôm nay / 7 ngày / truyện 4 khung) + sổ sưu tầm 31 mục
src/ui/shop.html/.js          nút 🛒: CỬA HÀNG GÓC BÀN (xem thử / mua / bày đồ) + lộ trình thăng chức
src/ui/dock.js                định vị cửa sổ creator giữa màn hình
src/ui/bar.css                THEME PIXEL "THẺ NHÂN VIÊN" dùng chung 5 màn (xem mục Giao diện)
src/ui/pxui.js                nạp trong <head>: cỡ chữ/viền theo devicePixelRatio + icon pixel 8×8
src/assets/fonts/             phông Tiny5 (OFL) woff2 3 bộ: latin, latin-ext, vietnamese
src/shared/state.js           STATE_LABELS (pill + câu thoại + slang GenZ) + JOB_LINES theo ngành
src/shared/career.js          RANKS (7 cấp) + DECOR_ITEMS (đồ bày bàn) + rankIndex/coinBalance —
                              dùng chung bar, shop, peek; scenes đọc qua globalThis.CAREER
src/art/charsheet.js          v9: nạp body-v9/head-v9 + NPC_MODELS (boss, cleaner), nhuộm theo độ
                              sáng (da/tóc/áo), cellsPresent() lùi về ô 0 khi thiếu,
                              normalizeAv(), drawCharSprite() ghép thân + đầu (HEAD_SPLIT)
src/art/sprites.js            drawChar() chữ ký cũ → cầu nối drawCharSprite; BODY_* token →
                              FRAME_OF (khung 0-13, 14-15 = sếp la); fallback legacy
src/art/scenes-strip.js       8 CẢNH + 21 SỰ KIỆN + NPC + thời gian thật (~1400 dòng — KHÔNG
                              đọc cả file, dùng tools/ctx.js)
src/art/scenes-fest.js        TRANG TRÍ NGÀY LỄ treo theo cửa sổ dài (holidayDecor, festBack/festFront/festFloor) —
                              nạp SAU scenes-strip.js ở bar/dashboard/recap/shop + peek.js
src/art/scenes-home.js        TÀI SẢN: cảnh về nhà (xe chạy về + mặt tiền 6 hạng nhà) + nội thất phòng ngủ — nạp
                              sau scenes-fest.js (dùng fArt / fFlower)
src/art/scenes-company.js     NHẢY VIỆC: văn phòng riêng từng công ty (bảng màu, nội thất, logo, đồng phục) — nạp sau
                              scenes-home.js
src/art/scenes-iso.js         KHÔNG dùng nữa (cảnh isometric cũ, giữ tham khảo)
src/art/palette.js            px()/dither() + swatch/tên creator (SKINS/HAIR_COLORS/SHIRTS,
                              HAIR9_NAMES/WEAR_NAMES v9) — PHẢI cùng thứ tự *_TONES (charsheet.js)
                              và HAIR/OUTFIT (gen-wardrobe.py)
src/art/assets/*.png          body-v9 / head-v9 / boss-v9 / cleaner-v9 (SINH TỪ design/forge) — đừng sửa tay;
                              7 sheet v7 + char-sheet.png (v8) còn đó nhưng runtime không dùng
src/dev/dashboard.html/.js    dashboard test: 2 tab — Văn phòng (ép 21 sự kiện FORCE_EVENT) · Đặc biệt (YEP, sếp gọi,
                              lướt bị sếp ghé, hộp quà KPI, thăng chức, 5 sự kiện VN, lương); tua, tốc độ, ngày/đêm,
                              kéo giờ (FORCE_HOUR), NGÀY GIẢ (FORCE_DATE), lịch sự kiện + ngày đặc biệt sắp tới
design/forge/                 PIPELINE ART v8/v9 (Python): gen-wardrobe.py → build-wardrobe.py →
                              test-compose.py; build-npc.py (NPC model riêng); gemini-*/ = ảnh +
                              prompt + HUONG-DAN.txt để user tự sinh bằng ChatGPT/Gemini
design/gen-sheets.js          generator v7 CŨ (vẫn dùng được cho harness Node cũ)
design/*.piskel               LỖI THỜI (thiết kế v2)
tools/ctx.js, tools/peek.js   ngữ cảnh gọn + render PNG cảnh/sự kiện (skill sprite-lean)
tools/setup-may-moi.*         cài máy mới (kiểm tra node/python, cài pip, chép skill cho Codex)
docs/scene-card.md            thẻ API vẽ cảnh (đọc một lần trước khi sửa scenes)
docs/DOC-SPRITE-V2.md         hợp đồng art↔code chi tiết (v7)
docs/HUONG-DAN.md             hướng dẫn cài cho người dùng cuối
docs/SKILL-NOTES.md           motion tokens + design taste đã học — ĐỌC trước khi thêm
                              animation/hiệu ứng UI (duration/easing chuẩn, reduced-motion,
                              mở chậm hơn đóng, mỗi màn một "moment")
AGENTS.md                     bản rút gọn cho agent (Codex/Claude) khi vẽ/sửa art
.claude/skills/               skill đi kèm repo (xem mục "Skill")
```

## Skill (`.claude/skills/`, tự nạp khi mở dự án)

| Skill | Khi nào dùng ở dự án này |
|---|---|
| `sprite-lean` | MẶC ĐỊNH khi vẽ/sửa cảnh, đạo cụ, sự kiện: `node tools/ctx.js anchors` / `<key>` thay vì mở scenes-strip.js, soát bằng `node tools/peek.js <cảnh\|ev:N> --quiet` → xem `preview/peek.png` |
| `generate2dsprite` | nhân vật / NPC / đạo cụ dạng sheet (master still → tư thế). Ở đây thực tế dùng pipeline riêng `design/forge` |
| `generate2dmedia` | lớp gọi ảnh: `route_media.py` (API key nếu có, không thì Codex/Grok CLI); kiểm tra route, chi phí |
| `video2dsprite` | hoạt ảnh từ video (master → clip → khung) — chưa dùng |
| `generate2dmap` | map/nền/prop pack — chưa dùng (nội thất vẽ bằng code) |
| `codeart2d` | CHỈ khi user yêu cầu vẽ bằng code hoặc không có route ảnh |
| `game-development` | tham khảo kiến thức game 2D |

- Nguồn/giấy phép: `.claude/skills/README.md` (agent-sprite-forge MIT, commit 6b3da5c). Đừng sửa tay skill.
- Mọi skill sinh ảnh tốn quota Codex → tuân quy tắc "hạn chế Codex" ở trên; ưu tiên user tự sinh
  bằng ChatGPT/Gemini theo `design/forge/gemini-*/HUONG-DAN.txt`.
- Không vẽ NGƯỜI bằng code (codeart2d) — nhân vật luôn là sheet PNG.

## Hệ sprite v9 — ĐANG DÙNG (2 lớp THÂN + ĐẦU, tủ đồ Codex)

- `body-v9.png` 8704×144: 8 bộ đồ (`wear`) × 17 tư thế (`POSE_COUNT`, đọc từ bề rộng ảnh) × khung 64×72, hàng 0 nam / 1 nữ;
  vùng đầu đã xoá. Tư thế 0-9 như v7; 10-11 = sải bước đi ngang (nhìn phải), 12 = chuyển chân
  (dùng cho cả nhịp 12 và 13 của chu kỳ đi 4 khung). Thiếu ô 12 → giữ khung sải 10-11; thiếu 10-11 → đi chính diện.
  ĐỘNG TÁC NHÂN VIÊN (12/11/2026): cột 13 vỗ tay · 14 vẫy tay (chính diện) · 15 vươn vai khi ngồi (nghiêng).
  CỘT THÂN ≠ KHUNG CỦA CẢNH: charsheet `EMP_POSE` {20 BODY_CLAP1 → 13, 21 BODY_CLAP2 → 7 nhảy, 28 BODY_WAVE → 14,
  29 BODY_STRETCH → 15}, thiếu ảnh → `EMP_FALLBACK`; đầu nghiêng theo `SIDE_POSES` (= `SIDE` build-wardrobe.py).
  build-wardrobe: bảng màu + tông áo chỉ tính từ 13 khung đầu (`STABLE`) → thêm tư thế không đổi màu ô cũ
  (đã kiểm: 0/104 ô cũ đổi); `FIXED_HEAD` không đo đỉnh đầu ở tư thế tay giơ cao; `RAISED` chỉ xoá mặt + tóc.
  NGỦ GỤC XUỐNG BÀN (12/11/2026, người dùng: "gục đầu xuống bàn gáy khò khò"; bản xoay đầu bằng code bị chê → làm ảnh):
  cột thân 16 (`BODY_SLEEP1/2` = khung 30-31 → `EMP_POSE`) — ảnh gốc EDIT từ `08-sit1` (cùng canvas → `REF_OF` căn theo
  khung ngồi, chân / ghế trùng chỗ). Đầu KHÔNG cố định: build-wardrobe đo `head_blob` (mảng tóc lớn nhất + da sát tóc) trên
  ảnh gốc → xoá khỏi thân; đầu úp từng kiểu tóc (`gen-wardrobe.py hair <giới> --sleep` → `wardrobe/hair/<giới>-hNN-sleep`)
  → `head-sleep-v9.png` 640×144, runtime vẽ SAU thân cùng toạ độ (thiếu file / ô → ngồi gõ 9). Cảnh vẽ `spSnore` SAU bàn:
  Z bay, bóng mũi phồng / vỡ 2.4 giây, "KHÒ KHÒ". Dùng cho NPC ngủ (staffMood), sự kiện sếp la (3), người ngủ trong họp.
  CÒN THIẾU (Codex hết quota 12/11): đồ nữ o05-o07, đồ nam o06-o07, tóc úp 6-9 cả 2 giới → những người đó tạm ngồi gõ
  + chữ Z. Chạy tiếp: `gen-wardrobe.py outfit <giới> --poses 16-sleep` · `gen-wardrobe.py hair <giới> --sleep` → build-wardrobe.
  POSE_COUNT runtime đọc từ bề rộng body-v9.png (sheet cũ 16 cột vẫn đúng).
  Thêm tư thế: 1 dòng `gen-poses.sh` (dáng gốc 2 giới) → `gen-wardrobe.py outfit <giới> --poses <id>` (7 bộ đồ)
  → `POSES`/`SIDE`/`RAISED` build-wardrobe → `POSE_COUNT`/`EMP_POSE` charsheet. Dựng lại sheet ~10 phút.
- NPC model riêng `<model>-v9.png` 1216×72 (`NPC_MODELS` = boss, cleaner, shipper, it): 7 cột đứng · sải A · chuyển ·
  sải B · chuyển · hành động 1 · hành động 2 (sếp la / lao công lau; khung 14-15) + 6 ĐỘNG TÁC CÓ TÊN × 2 cột
  (`ACTS` build-npc.py = `NPC_ACTS` charsheet.js: bow · give · clap · mic · carry · fix → khung 16 + 2·i,
  `BODY_BOW1/2 … BODY_FIX1/2` sprites.js). Ô động tác trống → đứng; tư thế model không có (ngồi, gõ, nhảy) → thân thường.
  Cảnh hỏi `npcHasAct(model, act)` để chỉ vẽ đạo cụ bằng code khi chưa có ảnh. Bảng màu tính từ 7 khung gốc (thêm
  động tác không đổi màu sheet cũ). Dựng bằng `build-npc.py <model>` từ ảnh trong `design/forge/gemini-<tên>/`.
- ẢNH ĐỘNG TÁC bằng Codex: `gen-npc-acts.py boss|shipper|it [tên…]` — edit ảnh nền (khung đi nghiêng của SẾP → cùng cỡ,
  cùng chỗ, nhìn PHẢI) chỉ đổi tư thế, tay KHÔNG (đạo cụ lì xì / hoa / hộp do cảnh vẽ → một dáng dùng nhiều dịp).
  Shipper / IT: ảnh đứng = edit nhân viên đã duyệt (wardrobe male-o03 / o02), khung đi = thay người trên khung đi
  của sếp. Lượt chạy ở `design/forge/wardrobe-npc/` (không vào repo). ~200 ảnh = 1 lần đầy quota (số liệu 11/11).
  `head-v9.png` 1280×144: 10 kiểu tóc (`hair`) × [chính diện, nghiêng]; tư thế ≥ 8 dùng nghiêng.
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
  chỉ đặt món còn vừa; ban đêm phủ lớp tối. Phòng họp / pantry thêm đồ + NPC khi `W > 560`
  (W logic). Đạo cụ mới đặt tên `sp*`, soát bằng `node tools/peek.js <cảnh> --w 1160 --h 128`
  (bề rộng thanh thật) VÀ `--w 640` (hẹp) để chắc không đè nhau.

- **Canvas pixel-perfect**: bar.js `fitCanvas()` tính theo devicePixelRatio, chọn zoom
  NGUYÊN (pixel game = N pixel thiết bị), cao canvas 64–80 tuỳ DPI → cảnh phải
  **co giãn theo H**: `fy = H - 10`, nhân vật đứng `cy = fy - 48`, tường kính đáy
  `skyB = H - 26`, sự kiện ngoài trời đọc biến module `CUR_H`.
- 8 cảnh: working/overtime/slacking (văn phòng lầu cao tường kính — officeHigh; slacking = mode "slack"), meeting,
  break (pantry), salary (sân khấu), home (phố đêm), off (phòng ngủ).
- **Lướt mạng = vẫn ở VĂN PHÒNG** (11/2026, người dùng: lướt web vẫn ngồi ở bàn): `sceneSlack` → `officeHigh(…, "slack")`.
  Player ngồi đúng chỗ, mặt lén lút; màn hình bàn mình + khung phóng to trên bàn (`spBrowser`) vẽ lại giao diện trang
  đang xem: background lưu `slackHost` (CHỈ tên miền, xoá khi hết lướt) → bar.js `SLACK_SITE` → `siteSkin(host)` →
  `spSitePage` (youtube/tiktok/facebook/insta/shop/movie/twitch/music/social/news; `excel` khi bị bắt). ~22s một lần
  SẾP đi từ cửa sau dãy bàn tới đứng sau lưng ~4s (alt-tab sang Excel). XEM THỬ "Lướt" lần lượt mọi loại (`SITE_DEMO`).
  Thêm loại trang: 1 dòng `SITE_SKINS` + 1 nhánh trong `spSitePage` (R() tự cắt trong khung). Sổ sưu tầm ghi cả lúc lướt.
  Soát: `SITE=tiktok.com node tools/peek.js slacking --t 5000` (sếp: `--t 2000`). Góc chill cũ (sceneChill) đã bỏ.
- **Phòng họp** (`sceneMeet`, làm lại 11/2026 theo ảnh mẫu người dùng): tông xanh, cửa sổ hắt nắng xiên, màn hình
  phát sáng `spMeetScreen` (3 slide: biểu đồ / ảnh + gạch đầu dòng / KPI), SẾP (`BOSS`) thuyết trình: que chỉ
  vào màn hình, mỗi ~3s quay sang khua tay (BODY_SCOLD1 lật), bong bóng câu `MEET_LINES` xen với đồng hồ
  "HỌP 5' → thực tế". Player ngồi ghế gần sếp nhất (mệt khi họp > 45'), 1 NPC ngủ gật; W ≤ 560 chỉ 2 ghế.
  Sau lưng team là MẢNG KÍNH lớn: `skyReal` vẽ cả W rồi phủ tường phải lên (trời/toà nhà theo giờ thật, nắng hắt
  vệt trên sàn ban ngày). Đồ: tủ gỗ dưới màn hình (cây + hồ sơ), camera họp, poster, kệ sách, máy lạnh âm trần,
  thảm, thùng rác; mỗi chỗ trên bàn laptop + cà phê + 1 món riêng (bánh / loa hội nghị / bình nước / sổ tay).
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
  Sự kiện nhắm slot: SLOT_EVENTS=[3,4,5,6,19] → chỗ NGẪU NHIÊN trong các NPC còn vừa màn hình (băm chu kỳ + loại,
  cố định cả lượt; `FORCE_EVENT.slot` / peek `SLOT=` ép chỗ), không bao giờ player. Người dùng: "sếp la nhân viên ngủ
  gật ngẫu nhiên không phải 1 người".
  Văn thư (7, 30 giây): `COURIER_STOPS` — dừng ở TỪNG bàn (cả bàn mình) từ cửa sang trái, đứng ĐẦU BÀN bên
  phải (`sx + 62`) ĐỐI DIỆN người ngồi, quay trái trao giấy qua mặt bàn (BODY_GIVE) — người dùng: "phải đưa trước mặt",
  không đứng sau lưng ghế; `sx + 30` thì bị màn hình che. Để lại xấp giấy trên bàn đã giao; 25% cuối quay ra cửa.
  LƯU Ý peek: `peek.js working ev:7` render 2 KHUNG (cảnh thường + sự kiện) — xem riêng sự kiện: `peek.js ev:7`.
  Walker đi SAU dãy bàn (bị bàn che chân = chiều sâu); riêng sếp la + IT đi lối TRƯỚC
  (walker.front). Hook test: `globalThis.FORCE_EVENT={type,k}`, `globalThis.FORCE_HOUR`.
- **Vẽ sự kiện (11/2026)**: hình mới dùng `spSil(ctx, x, y, [[dx,dy,w,h,màu]…], viền)` = khối ghép có VIỀN NGOÀI 1px
  (`spFlip` lật ngang). Đã vẽ lại: Người Nhện (đu cung + "thwip!"), máy bay chở khách (vệt khói, đêm sáng cửa sổ),
  giàn lau kính (lau tròn, bọt, vệt sạch), ĐÔI bồ câu, drone 4 cánh + thùng đung đưa, băng rôn gợn sóng đổi câu
  (`BANNER_LINES`), pháo hoa 2 lớp + kim tuyến, UFO dừng ở khe kính HÚT BÒ, mèo vằn nằm đè bàn phím bàn 3 (màn hình
  chạy chữ loạn), capybara có viền. Sự kiện 0/9/10/13: đồng nghiệp đang ngồi hiện "!" lệch nhịp.
  Hình ngoài kính nên đặt ở KHE KÍNH giữa hai bàn (~0.54-0.61W, ~0.73-0.78W) — chỗ khác bị người/màn hình che.
  Chưa làm lại: mưa (11) và các sự kiện dùng sprite người (3-7, 14-19).
  Soát trước/sau: chép bản cũ ra preview/, render cả hai bằng peek (DATE=2026-11-20 để tránh băng rôn SALE che trời).

## Tính năng "viral" (11/2026)

- **Thẻ tổng kết + sổ sưu tầm**: nút 🏆 → `src/ui/recap.html/.js` (cửa sổ riêng). Thẻ canvas 1080×1920
  (hôm nay / 7 ngày) có danh hiệu theo số liệu (`titleOf`), LƯU ẢNH / SAO CHÉP. Sổ: 28 mục
  (`EVENT_NAMES`, index = type sự kiện, 21 = capybara) đọc `seenEvents`.
- **Số liệu** (background.js, reset mỗi ngày, ngày cũ vào `history` 14 ngày): `slackMinutesToday`,
  `overtimeMinutesToday`, `maxTabsToday`, `longestStreakToday`, `tabCount`; bar.js ghi `seenEvents` +
  `bossScoldToday` (`trackEvent`). background KHÔNG ghi đè các key do trang khác ghi (xem vòng `delete`).
- **Sự kiện theo ngày/giờ thật** (scenes): giờ tan (`workHours().end`, KHÔNG gắn cứng 17h) +15 phút cả phòng đi về · ngày đôi 9.9→12.12 săn sale
  (mood `shop`, băng rôn) · sáng thứ Hai zombie (mood `coffee`) · `season()` Tết/Noel/Halloween
  (`seasonDecor`, bảng `TET_DATES` tới 2030) · capybara xen kẽ mèo (chu kỳ lẻ) · lương bay đi.
- **Phản ứng hành vi thật** (bar.js bơm `WORK_STATS {tabs, meetMin, workEnd}`): ≥ 30 tab bốc khói ·
  OT sau 22h "MẸ: VỀ CHƯA CON?" · lướt mạng sếp thò vào · họp có đồng hồ "5' → thực tế" · tan đúng giờ pháo hoa.
- **Mã nhân vật** (creator tab THÔNG TIN): `DNA1.<base64>` = tên + 6 chỉ số ngoại hình, không qua máy chủ;
  `friends` (tối đa 4) thay NPC trong văn phòng (`globalThis.FRIENDS`, có tên trên đầu).
- **Ngành** (`job`): câu thoại riêng `JOB_LINES` trong state.js; slang GenZ thêm vào `STATE_LABELS`.
- Thử nhanh: `DATE=2026-12-24 TABS=37 FRIEND=Mai CAPY=1 node tools/peek.js working ev:20 --hour 17.1`.

## Phát hiện trạng thái — luật detect() (background.js, soát 11/2026)

Thứ tự ưu tiên (ngày lương đè lên tất cả, bộ đếm vẫn chạy):
1. **meeting**: tab Meet/Zoom/Webex/Whereby đang phát tiếng hoặc là tab đang xem; Teams CHỈ khi phát tiếng (Teams = app chat).
2. **Rời máy** (idle/locked 5 phút) → giải lao (trong giờ) · `off` = ngủ (23h-6h) · ở nhà (còn lại).
   NGOẠI LỆ: tab giải trí đang xem + phát tiếng (xem video) KHÔNG tính rời máy.
3. **App ngoài Chrome** → làm việc/tăng ca theo giờ; ngày nghỉ → ở nhà (có thể đang chơi game).
4. **Trang giải trí** (`SLACK_HOSTS`, gồm báo/diễn đàn/phim/nhạc VN) → `slacking` CHỈ trong giờ làm; ngoài giờ/ngày nghỉ → ở nhà
   (phút lướt mạng chỉ đếm trong giờ).
5. **Trang công việc** / trang khác → `working` (trong giờ + đi sớm từ 5h) · `overtime` (sau giờ tan, qua nửa đêm, ngày nghỉ).
   Trang khác vào ngày nghỉ → ở nhà.
- Ngày nghỉ: chủ nhật + thứ 7 (trừ khi `workSaturday` — chip "Làm thứ 7" ở tab Thông tin).
- Bộ test 32 tình huống: scratchpad `scen.js` (giả Date + chrome.*, chạy `new Function` trên mã background) — viết lại
  được khi cần: mỗi dòng [mô tả, ngày, giờ, {focused, idle, tabs, sat}, trạng thái mong đợi].
- Giới hạn: app ngoài Chrome (Netflix app, game) trong ngày làm vẫn bị tính làm việc — extension chỉ thấy Chrome.

## Giao diện: hướng A + D "thẻ nhân viên pixel" (11/2026)

- Người dùng chê UI cũ "kiểu AI" (Courier, IN HOA giãn chữ, emoji, khung tím viền 2px). Đã chọn: khung GỖ nổi
  khối + giấy kem (A, máy game pixel) dựng thành THẺ NHÂN VIÊN (D): dải màu trái theo cấp (`RANKS[].card`),
  lỗ xỏ dây, ảnh chân dung cắt từ sprite, mã `empCodeOf(name)`, mã vạch. Thẻ tổng kết cũng là thẻ đeo dây,
  danh hiệu = con dấu đỏ.
- **Phông Tiny5** (chọn vì có đủ dấu tiếng Việt — Pixelify Sans / Silkscreen / Press Start 2P KHÔNG có).
  1 pixel chữ = 1/8 cỡ chữ → chỉ sắc khi cỡ chữ × dpr là bội số 8: dùng `var(--f1/--f2/--f3)` do pxui.js tính,
  KHÔNG đặt px cứng. Canvas (recap) dùng cỡ 32/40/48/64px thật. Độ dày khung = `var(--u)`, 1px thiết bị = `var(--p)`.
- Khối dựng sẵn trong bar.css: `.px-wood` `.px-paper` `.px-well`; phím `.key` (vàng) `.key.leaf` `.key.plain`;
  `.chip` / `.tabs button` / `.demo-btns button` tự thành phím, `.on` = xanh lá. Icon: `<i data-ic="cart">` hoặc
  `pxIcon("cart")` — thêm icon = 8 chuỗi 8 ký tự trong `ICONS` (pxui.js), KHÔNG dùng emoji trong UI.
- Chữ viết thường kiểu câu (sentence case); IN HOA chỉ cho con dấu / băng rôn.
- Bong bóng thoại của player (`#speech`, bar.js `placeSpeech`) bám trên đầu nhân vật: drawChar ghi `PLAYER_POS`
  khi vẽ đúng object `__PLAYER_AV` (renderStrip đặt); hiện 4.5s/lượt 6s; ẩn khi cảnh tự vẽ bong bóng — cảnh nào
  thêm bong bóng mới phải đặt `globalThis.SCENE_BUBBLE = true`.
- Chữ VẼ TRONG CẢNH canvas (bong bóng, băng rôn SALE, tên bạn bè) vẫn là monospace — chưa đổi sang Tiny5.
- Soát giao diện không cần Chrome: dựng trang giả `chrome.*` rồi mở bằng server tĩnh `.claude/launch.json`
  ("static", cổng 8765) — preview/ đã gitignore.

## Thăng chức + xu lương + góc bàn (11/2026)

- **Kinh nghiệm** = `careerMinutes` (tổng phút làm + họp, background cộng đúng phần bộ đếm vừa tăng).
  Người dùng cũ: lần đầu tự khởi tạo từ `history` 14 ngày. 7 cấp `RANKS` theo GIỜ, NHỊP 2 THÁNG (12/11/2026 — người
  chơi thường chỉ gắn bó ~2 tháng; ~6 giờ ghi nhận/ngày làm): Thực tập 0 · Nhân viên 18 (3 ngày) · Chuyên viên 42 ·
  Trưởng nhóm 72 · Trưởng phòng 120 (1 tháng) · Giám đốc 180 · Chủ tịch 270 (~2 tháng).
  Đồ khoá theo cấp chỉ tới Chuyên viên (cúp/corgi cấp 1, mèo béo cấp 2) để người mới vẫn có mục tiêu gần.
- **Lương theo cấp** (`RANKS[].pay` xu/giờ 10 → 60, `RANK_PAY` trong background.js PHẢI khớp h + pay): phút làm × hệ số
  của cấp đang giữ (không truy thu), thưởng ngày lương `paydayBonusOf(cấp)`. Hiển thị bằng ĐỒNG: `fmtMoney(xu, rútGọn)`,
  1 xu = `XU_VND` 100.000đ (lương game: thực tập 1 triệu/giờ → 2 tháng ≈ 700 triệu). Key storage vẫn là xu.
- **Xu**: số dư = `floor(coinPoints/6) + coinsBonus + yepCoins - coinsSpent` (tăng ca ×2).
- **Tài sản** (12/11/2026, `HOUSES` 6 hạng · `VEHICLES` 9 loại · `FURNITURE` 12 món trong career.js; shop ghi `ownedAssets`,
  `house`, `vehicle`): cửa hàng có 2 tab Tài sản / Góc bàn, ô xem trước rộng vẽ đúng cảnh thật. `homeForScene(cfg)` →
  `CAREER.home`. `src/art/scenes-home.js`: `sceneHomeLife` (cảnh "home" — đứng trước nhà, xe đậu cạnh; KHÔNG còn chạy xe
  lặp lại) · ĐI LÀM / TAN CA (người dùng: "khi làm thực tế thì đâu có phần xem cảnh" — nhà / xe chỉ hiện lúc vắng máy):
  bar.js `checkCommute` bật `COMMUTE {dir, t0}` 20 giây (`COMMUTE_MS`) đúng lúc đang nhìn — lần đầu vào ca trong ngày làm
  (trước giờ vào + 4h) và lần đầu sang "ở nhà" sau giờ tan (tăng ca thì không); `commuteInFor` / `commuteOutFor` (key của bar).
  Về nhà hỏi `chrome.idle.queryState(60)`: người dùng đang vắng máy (thanh vẫn hiện) thì GIỮ LẠI, chiếu khi họ quay lại
  trong cùng ngày; qua ngày mới thì bỏ (sáng chiếu cảnh đi làm).
  NÚT "NHÀ TÔI" (hàng phím chính cạnh Cửa hàng — tính năng thật, KHÔNG thuộc hàng "Xem thử cảnh" sẽ bỏ khi phát hành; người
  dùng: đang ở văn phòng vẫn xem được nhà + nội thất). ĐIỀU KHIỂN BẰNG NÚT, KHÔNG hẹn giờ / tự về (người dùng yêu cầu):
  bấm vòng "Nhà tôi" → `HOUSE_TOUR {view: "out"}` mặt tiền + tên nhà · "Vào nhà" → `{view: "in"}` `sceneHomeInside` (phòng
  theo hạng nhà, nội thất, giường đã dọn, mèo cưng, nắng qua cửa sổ ban ngày) · "Về làm" → null. Nút khoá bề rộng theo nhãn
  dài nhất (`lockHomeBtnWidth`, bố cục thanh KHOÁ). renderStrip đè mọi cảnh trừ phòng giám đốc. KHÔNG có nhân vật, KHÔNG có
  xe — người dùng: "nhân vật đang làm việc ở văn phòng" (nhà vắng chủ; `frontOf(…, pose null)`). peek `TOUR=out|in`.
  renderStrip → `sceneCommute(dir, k)`: nhà ↔ chạy xe (kẹt xe giờ cao điểm sáng / chiều) ↔ toà công ty (`drawOfficeTower`,
  màu theo công ty). Khối dùng chung `streetBg` / `rideMe` / `frontOf` / `parkMine`. Bàn làm việc có `spCommuteGear` (mũ bảo
  hiểm đúng màu / chìa khoá ô tô / thẻ xe buýt). Truyện 4 khung: khung 1 đi làm, khung 4 về tới nhà; dashboard Đặc biệt 2 nút;
  peek `COMMUTE=in|out CK=0..1` · `drawHouse` 6 mặt tiền · `drawBike` (người vẽ TRƯỚC,
  yên ngang đùi dáng ngồi fy-28, `BIKE_RIDER`) · `drawCar` (người vẽ bằng `drawCharTop` — canvas phụ cắt ngang mép cửa,
  scaledCtx không có clip) · ẢNH NHÀ / XE (người dùng vẽ bằng ChatGPT/Gemini theo `design/forge/gemini-tai-san/`, 12/11/2026):
  `build-tai-san.py` tách nền #FF00FF, thu nhỏ BOX + lượng tử 40 màu (nhà theo chiều cao, xe theo chiều dài — xe to hơn bản
  code ~1.3× cho người chibi vừa yên / kính), bản đêm `dem.png` cắt cùng hộp bản ngày → `src/art/assets/taisan-v1.png` +
  `src/art/taisan-meta.js` (`TAISAN_META`, nạp TRƯỚC scenes-home.js). `taisanDraw` vẽ ảnh nếu có, không thì hình code;
  cửa nhà `HOUSE_DOOR`, yên xe `BIKE_SEAT` (xe ảnh: xe trước rồi người), ghế lái + mép kính `CAR_SEAT` · `bedroomDecor` (phòng ngủ đổi tường theo hạng nhà + bày nội thất, tối đa `room` món; mèo
  trên giường chỉ khi mua "Mèo cưng"). Soát: `HOUSE=bietthu VEH=super FURN=tv,sofa,pet node tools/peek.js home --t 20000`
  (t < 16000 = đang chạy xe) · `… off --hour 2`.
  Mỗi key chỉ MỘT nơi ghi: background (`careerMinutes coinPoints coinsBonus paydayBonusFor`), shop
  (`coinsSpent ownedDecor deskDecor`), bar (`careerLevelSeen`) — key của shop/bar KHÔNG có trong DEFAULTS
  nên detect() không ghi đè.
- **Cảnh**: chỉ bàn PLAYER trong officeHigh — ghế đổi màu (`spSeatChair(…, col)`), bảng tên treo mép bàn
  (`spNamePlate`), thảm đỏ từ Giám đốc (`spRankRug`), 3 ô đồ `spDecorLeft/Right/Floor` (trái sau bàn phím ≤ 5px,
  phải x+29..41, gầm bàn x+6..29). Thêm món: 1 dòng trong `DECOR_ITEMS` + 1 nhánh `id ===` trong hàm ô tương ứng.
- **Lên cấp**: bar.js `checkPromo()` so với `careerLevelSeen` → `globalThis.PROMO` 12 giây → `spPromo`
  (băng rôn + pháo giấy, vẽ đè MỌI cảnh trong renderStrip).
- Soát: `LEVEL=5 DECOR=duck,luckycat,corgi node tools/peek.js working` · `LEVEL=2 PROMO=1 node tools/peek.js break`.

## Thanh "Sếp nghi ngờ" + phòng giám đốc (12/11/2026)

- background.js: `suspicion` 0-100, mỗi phút (alarm) lướt mạng trong giờ +`SUSP_UP` 4, làm/họp/tăng ca −`SUSP_DOWN` 2
  (nghỉ / ở nhà giữ nguyên). Chạm 100 → `bossCallAt = Date.now()`, `bossCallsToday++`, tụt về `SUSP_AFTER_CALL` 50.
  Sang ngày mới reset; `history[ngày].calls`. ~25 phút lướt liên tục là bị gọi.
- bar: thanh thứ 3 "Sếp nghi" (`#suspBar`, ≥ 40 vàng, ≥ 70 đỏ, title có số lần bị gọi hôm nay). Trong `BOSS_CALL_MS`
  25 giây sau `bossCallAt` → `globalThis.BOSS_CALL` → renderStrip vẽ `sceneBossRoom` ĐÈ mọi cảnh (XEM THỬ thì không).
  `globalThis.SUSPICION ≥ 70` → khi lướt mạng sếp ghé bàn dày hơn (chu kỳ 50 khung thay vì 80).
- Cảnh: tường gỗ, cửa sổ lớn trời theo giờ thật (ctx co giãn KHÔNG có save/clip — vẽ trời tay), sếp khua tay sau bàn,
  mình đứng cúi đầu + mồ hôi, câu la `BOSS_ROOM_LINES` đổi mỗi 3 giây.
- Soát: `BOSSCALL=1 node tools/peek.js working --w 1160 --h 128` · `SUSP=80 node tools/peek.js slacking`.
- Chưa làm: thẻ tổng kết chưa hiện số lần bị gọi. (Dashboard 🧪 tab Đặc biệt đã có nút "Sếp gọi lên phòng".)

## KPI ngày + chuỗi ngày (12/11/2026)

- background.js `KPI_POOL` (10 nhiệm vụ) → `pickQuests(dayKey)` bốc 3 việc cố định theo ngày (băm FNV theo ngày+id),
  tối đa 1 việc "làm đủ", 1 việc "tập trung", 2 việc giữ gìn (`end: true` — chỉ chốt sau giờ tan; `noOT` sau giờ tan + 1h).
  Chỉ ngày làm (ngày nghỉ `quests = []`, chuỗi giữ nguyên). Lưu `quests [{id,text,done}]` — bar đọc text từ đây.
- Xong 1 việc +`KPI_COIN` 10 xu, đủ 3 → +`KPI_GIFT` 30 xu, `kpiDoneFor` = ngày, `kpiStreak++`, `kpiGiftAt` (bar bật
  `PROMO {msg, gift}` → băng rôn + `spGiftBox` cạnh nhân vật 12 giây). Xu cộng vào `coinsBonus` (key của background).
  Sang ngày mới: hôm trước có nhiệm vụ mà `kpiDoneFor !== dayKeyPrev` → `kpiStreak = 0`. `history[ngày].kpi` = số việc xong.
- Số liệu mới cho nhiệm vụ: `breaksToday` (đếm lần VÀO giải lao, so `realState` vì state bị ngày lương đè), `maxSuspToday`.
- Thẻ: hàng `#kpiRow` TRẢI NGANG đáy thẻ (`.idcard` là lưới 3 cột × 2 hàng, KPI ở cột 2-3 hàng 2) — 3 ô (xong = lá xanh +
  dấu tích, trượt = hồng + X, ô đang xem viền vàng) + `#kpiNext` "tên: tiến độ" của MỘT việc, tự xoay 5 giây / bấm để
  chuyển + icon `flame` + số ngày chuỗi. Người dùng phải THẤY nhiệm vụ không cần rê chuột (12/11) — tên việc + `prog`
  giữ NGẮN (vd "Lướt mạng ≤ 20 phút: 25/20' trượt"), giải thích dài để ở `tip` (chỉ hiện khi rê chuột).
- background ghi mỗi lượt `quests[i].prog / fail / tip / text` (text lấy lại từ `KPI_POOL` → đổi tên việc là cập nhật ngay).
  Việc giữ gìn `fail = true` ngay khi vượt ngưỡng (không đợi giờ tan). Sáng có KPI mới → bong bóng "KPI hôm nay: …".
- Thêm nhiệm vụ: 1 dòng `KPI_POOL` (id bắt đầu `work`/`focus` để vào nhóm giới hạn). Giả lập nhiều ngày: viết lại
  scratchpad `kpi-sim.js` (giả Date + chrome.*, `new Function` trên mã background, chạy detect(true) mỗi phút 8h-20h).
- Soát cảnh: `KPIGIFT=1 node tools/peek.js working --t 2000`.

## Truyện 4 khung (12/11/2026)

- recap.js `comicPanels()` chọn 4 cảnh theo số liệu hôm nay: (1) sáng vào ca / thứ Hai cà phê · (2) họp ≥ 30' → phòng họp,
  có giải lao → pantry, không thì shipper trà sữa (ev 17) · (3) bị gọi lên phòng → `BOSS_CALL`, lướt ≥ 10' → slacking `t=5600`
  (sếp đứng sau lưng), bị la → ev 3, không thì cày deadline · (4) tăng ca ≥ 30' → OT 21h30, đủ KPI → hộp quà, không thì về nhà.
- `drawComic()` vẽ mỗi khung bằng renderStrip 480×192 → phóng ĐÚNG ×2 (160×64 pixel thẻ); ép cờ toàn cục
  (`PANEL_FLAGS`: FORCE_HOUR/FORCE_EVENT/BOSS_CALL/PROMO/SLACK_SITE/…) rồi trả lại như cũ. `t < 10000` = chu kỳ 0 chưa
  có sự kiện ngẫu nhiên. Lưu ảnh: `dong-nghiep-ao-truyen-<ngày>.png`.
- Soát không cần Chrome: chép recap.html thành trang thử có `chrome.*` giả (storage.get trả số liệu mẫu), mở qua
  launch.json "static", bấm tab, rồi thay body bằng `<img src=canvas.toDataURL()>` để xem đủ khung.

## Tiệc cuối năm — YEP (12/11/2026)

- scenes-strip.js `yepDayKey(d)`: thứ 6 cuối cùng tháng 12 + thứ 6 cách mùng 1 Tết 7-13 ngày (`TET_DATES`); `yepNow()` =
  ngày đó 16h-22h (hoặc `FORCE_YEP`). renderStrip: working/overtime/slacking → `sceneYEP` (BOSS_CALL vẫn được ưu tiên trước).
- Vòng 60 giây theo t: 0-18s sếp phát biểu (bong bóng cạnh đầu) · 18-32s bốc thăm (hộp lắc, số nhảy) · 32-60s công bố:
  băng rôn đổi thành "TRÚNG: …!", giải bay từ hộp xuống trên đầu mình, cả phòng nhảy, pháo giấy.
- `YEP_PRIZES` [id, tên, trọng số/100, xu]: xe máy 2% (300 xu) · điện thoại 4% · nồi cơm / voucher 14% … chảo 18%.
  `yepPrize()` băm FNV (ngày tiệc + `PLAYER_NAME` do bar bơm) → mỗi buổi tiệc một giải cố định. Icon `spPrize(id)`.
- bar.js `recordYepPrize()`: lần đầu thấy `YEP_PRIZE` của ngày đó → `yepPrizes[ngày]`, `yepCoins += xu` (key riêng của
  bar; `coinBalance` trong career.js đã cộng `yepCoins`), `seenEvents[22]` (sổ sưu tầm mục 22 "Tiệc tất niên", hiếm).
- Soát: `YEP=1 node tools/peek.js working --t 5000|25000|40000` · `PNAME=Lan` đổi giải · `DATE=2026-12-25T17:00 … --hour 17`.

## Sự kiện công sở VN + giờ làm thật (12/11/2026)

- NGƯỜI DÙNG: "tùy công ty mà nhân viên mới đi về chứ đâu phải lúc nào cũng 17:00" → mọi sự kiện theo giờ dùng
  `workHours()` (đọc `WORK_STATS.workStart/workEnd` do bar.js bơm từ tab Thông tin; mặc định 9-18) + `fmtHour()`.
  Đừng gắn cứng giờ tan/giờ vào ca nữa. (Giờ nghỉ trưa 12-13h vẫn cố định.)
- `vnOfficeEvent()` (chỉ ngày thường, văn phòng ban ngày, không trùng lúc cả phòng đi về): `altar` mùng 1/rằm âm lịch
  giờ đầu ca (`lunarDay()` — thuật toán Hồ Ngọc Đức, +7) · `lunch` 11:45-12:00 nếu ca có giờ trưa · `teambuild` thứ 6
  cuối tháng 1.5 giờ trước giờ tan (trừ ngày YEP). Người đứng ở KHUNG CỬA (`doorX - 4`) để không đè đồ / bàn cuối.
  Lời thoại `VN_LINES` vẽ bằng `bubble()` cạnh dòng giờ tan. Team building: renderStrip đổi TẠM áo của STAFF + mình sang
  `UNIFORM` (try/finally trả lại) + băng rôn bên trái + sếp cầm loa.
- Ngoài văn phòng: `groupchat` = sceneSleep 23h-23h45 (điện thoại trên tủ sáng + rung + bong bóng tin nhắn sếp) ·
  `latepay` = `sceneLatePay` trong 2 giờ đầu ca ngày lương (F5 app ngân hàng, số dư 1.204đ) rồi mới tới cảnh lương về.
- Sổ sưu tầm: cảnh đặt `globalThis.VN_EVENT` → bar.js `trackVnEvent()` ghi `seenEvents[VN_EVENT_BOOK[id]]` (23-27) tối đa
  1 lần/ngày/sự kiện (`vnSeen` — key của bar). recap.js `EVENT_NAMES` có 31 mục (28-30: tân gia, kẹt xe, ngân hàng gọi).
- Soát: `VN=lunch|altar|teambuild node tools/peek.js working --hour 10` · `VN=groupchat … off` · `VN=latepay … salary` ·
  giờ tan: `WEND=19 node tools/peek.js working --hour 19.05`.

## Hoạt cảnh ngày lễ (12/11/2026)

- NGƯỜI DÙNG: "các animation trong những ngày đó lại phải khác chứ" — trước chỉ có đồ trang trí đứng yên, nay mỗi dịp
  có HOẠT CẢNH riêng trong văn phòng (officeHigh). `holiday()` (scenes-strip.js) ưu tiên ngày cụ thể hơn mùa:
  valentine 14/2 · women83 8/3 · reunif 28-30/4 · national 31/8-2/9 · women2010 20/10 · teacher 20/11 ·
  midautumn (`MIDAUTUMN_DATES` rằm tháng 8, 4 ngày trước tới ngày rằm) · tet/xmas/halloween (`season()`) · sale (`saleDay()`).
  `FORCE_HOLIDAY` ép một dịp (saleDay/season/holiday đều nghe theo).
- 4 lớp mỗi dịp: `holidaySky` ngoài kính (tuyết Noel, trăng + đèn lồng Trung thu, ma bay Halloween, pháo hoa đêm Tết) ·
  `holidayActor` người đi lại sau dãy bàn, vòng 24 giây cửa → bàn → đứng làm việc của dịp → ra (`HOLIDAY_ACTOR`: chỉ dùng
  NPC không ngồi bàn — BOSS / SHIPPER / ITGUY; đội đầu santa/pumpkin, đạo cụ lì xì / bao quà / hoa / bánh / hộp hàng / vali)
  · `holidayRoom` trong phòng (cánh mai đào rơi, tim bay, đèn chập chờn, hộp hàng chất đống) · trang trí (mục dưới) ·
  thoại `HOLIDAY_LINES` (hiện 2/3 thời gian, lệch trái nhường băng rôn giữa trần, nhường giờ về / sự kiện VN).
- Người đi lại nhường sự kiện văn phòng có walker, sự kiện VN, giờ về; ban đêm (OT) chỉ còn trang trí + ngoài kính.
- Dashboard tab Đặc biệt: nút "Lễ: …" (`HOLIDAY_NAMES`); lịch ngày đặc biệt liệt kê cả ngày lễ.
- Soát: `HOL=tet|xmas|halloween|valentine|women83|women2010|teacher|midautumn|sale|reunif|national node tools/peek.js
  working --hour 10 --t 10000` (t 10000 = lúc người đi lại đang đứng ở bàn); đêm: `… overtime --hour 21`.

## Trang trí ngày lễ — cửa sổ dài (12/11/2026, `src/art/scenes-fest.js`)

- NGƯỜI DÙNG: trang trí phải kéo dài như văn phòng thật và "thật đẹp, thật rực rỡ, đừng sơ sài" (bản cũ chỉ 1 dây
  treo + 1 món dưới sàn). Tách 2 lớp: TRANG TRÍ treo lâu (`holidayDecor()`) · HOẠT CẢNH chỉ quanh đúng ngày (`holiday()`).
- Cửa sổ trang trí → cao điểm: Tết rằm Chạp (−15) → mùng 10, cao điểm −5 → mùng 8 (Tết thắng Valentine khi trùng) ·
  Valentine 12-15/2 → 14/2 · 8/3: 6-10/3 · 30/4: 23/4-1/5 → 28-30/4 · 2/9: 26/8-3/9 → 31/8-2/9 · Trung thu mùng 1 → 16
  tháng 8 âm → 4 ngày trước rằm · 20/10: 18-22/10 · Halloween 23/10-1/11 → 28/10-1/11 · 20/11: 17-20/11 · Noel cả tháng 12
  → 18-26/12 · sale: băng rôn từ hôm trước. Ngày lễ đúng hôm luôn thắng; ngày sale giữa tháng 12 vẫn giữ trang trí Noel
  (băng rôn SALE thay băng rôn lễ). `FORCE_DECOR` ép riêng trang trí (holiday() = null); peek `DECO=<dịp>`.
- 7 lớp: `festBack` (vẽ ngay sau tường kính, người / bàn / nội thất đè lên) — dán kính ở 1/4 mỗi ô (giữa ô đã có đồ
  treo), đèn nháy dọc bệ kính, vách + cửa (câu đối, vòng nguyệt quế + tất, ma dán cửa + nhện, vòng hoa, cờ cắm chéo…) ·
  `festFront` (cuối cảnh) — dây võng giữa các đố kính + đồ treo ở điểm neo / giữa nhịp (lồng đèn, dây pháo, lì xì, châu
  thông + bóng, cờ đuôi nheo + dơi / nhện, tim, quả cầu hoa, hạc giấy, đèn ông sao / cá chép, dây cờ đỏ sao vàng), băng
  rôn giữa trần (`FEST[d].banner`, đổi câu 6 giây; Tết có can chi `canChi(tetYear())`), đồ trên TỪNG bàn (nóc màn hình
  x+6…26 đỉnh fy−43: mũ Noel, bí ngô, đèn lồng; góc phải mặt bàn x+27…30: lì xì, quà, nến, lọ hoa, cờ) ·
  `festFloor` qua officeDecor — món lớn ≤ 36px thay bảng trắng sau bàn mình (mai vàng 120 bông, thông 4 tầng + quà, tháp
  bí ngô + bia mộ + mèo đen, gấu bông + bóng tim, kệ vòng hoa, đầu lân + trống, cột cờ + chậu hoa, chồng hàng SALE) và món
  nhỏ ≤ 21px đứng TRƯỚC máy photocopy cạnh cửa (quất, người tuyết, vạc phù thuỷ, xô hoa, giá đèn lồng). Màn hẹp thì
  officeDecor tự bỏ món không vừa.
- Hình nhỏ vẽ bằng `fArt(ctx, x, y, rows, pal)` — mỗi dòng một chuỗi, "." trong suốt, ký tự → màu (`FA` + `PAL`). Ban đêm
  quầng sáng `fGlow` vẽ TRƯỚC hình (vẽ sau thành lốm đốm).
- Dashboard tab Đặc biệt: nút "Lễ: chỉ trang trí" (bật thì các nút Lễ dùng FORCE_DECOR); lịch ghi "treo trang trí …".
- Soát: `DECO=tet node tools/peek.js working --w 1160 --h 128 --hour 10` · `HOL=xmas … overtime --hour 21` · `--w 640` (hẹp).

## Cách test (không có framework)

- **Dashboard trong extension**: nút 🧪 trên panel → src/dev/dashboard.html. Tab **Đặc biệt** = bảng `SPECIAL`
  trong dashboard.js `[tên, cảnh, {cờ toàn cục}, độ dài vòng ms, cần ban ngày]` — thêm cảnh mới = thêm 1 dòng (cờ phải
  có trong `SPECIAL_FLAGS` để được xoá khi đổi). Cảnh đặc biệt chạy đồng hồ riêng từ `SPECIAL_T0` (bội số 60 giây,
  quãng 60 giây không có sự kiện ngẫu nhiên — dò lúc mở trang).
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

- **KHÔNG dùng git worktree.** Làm việc thẳng trong thư mục repo gốc (`E:\Work Space\cobie-project`).
- Quy trình mỗi tính năng: từ `main` mới nhất (`git switch main && git pull`) → tạo nhánh riêng
  (`feat/<ten>`, sửa lỗi `fix/<ten>`, tài liệu `docs/<ten>`) → commit → push → mở **Pull Request
  vào main** → merge trên GitHub → về `main`, `git pull`, xoá nhánh đã merge.
- KHÔNG commit thẳng lên `main`, KHÔNG merge local rồi push main.
- **PR chuyên nghiệp** (người dùng yêu cầu 12/11/2026), KHÔNG có dòng "Generated with Claude Code":
  - Tiêu đề cùng định dạng commit `<loai>(<pham-vi>): <mo ta>` không dấu, ≤ 72 ký tự (GitHub dùng làm commit khi
    merge/squash). PR gom nhiều tính năng → loại chính + phạm vi chung.
  - Mô tả tiếng Việt CÓ dấu, theo khung `## Tóm tắt` (vì sao) · `## Thay đổi` (nhóm gạch đầu dòng) ·
    `## Cách kiểm tra` (lệnh peek / bước trong Chrome) · `## Lưu ý` (key storage mới, rủi ro, việc chưa làm) ·
    `## Thứ tự merge` (nếu nhánh xếp chồng).
- Lịch sử đã được filter-branch để gỡ attribution — KHÔNG thêm lại.
- Máy này CHƯA có `gh` CLI và trình duyệt trong app CHƯA đăng nhập GitHub (repo private → 404): Claude push nhánh,
  rồi đưa link `https://github.com/PhanKhaiDIen/cobie-project/compare/main...<nhánh>?expand=1` + tiêu đề + mô tả
  để người dùng tự mở PR. Muốn tự động: `winget install GitHub.cli` + `gh auth login`.
- Nhiều tính năng nối tiếp nhau chưa merge: nhánh sau tách từ nhánh trước, báo người dùng merge THEO THỨ TỰ.
- Nếu phiên Claude Code vẫn chạy trong worktree (`.claude/worktrees/…`, hook chặn sửa file ngoài worktree): sửa
  trong worktree, commit, rồi chuyển nhánh về thư mục gốc (`git switch --detach` trong worktree trước) để Chrome
  (nạp extension từ thư mục gốc) thấy thay đổi. Phiên mới nên mở thẳng thư mục gốc, TẮT worktree.

## Cài máy mới (để làm tiếp ở máy khác) — clone về là chạy

1. `git clone https://github.com/PhanKhaiDIen/cobie-project.git` (ở sẵn nhánh `main`).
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

## Tình trạng hiện tại (cập nhật 12/11/2026 tối, main tại bf2d1c5 = PR #18)

**BẮT ĐẦU PHIÊN MỚI (máy khác) — đọc trước:**
1. PR #18 (`feat/tra-gop-tan-gia`) ĐÃ MERGE nhưng ở commit 05579c9 (cảnh đi làm / tan ca). Phần sau đó nằm ở nhánh
   `feat/nha-toi-sua-co` (chưa có PR): cảnh về nhà đợi người dùng quay lại máy · nút "Nhà tôi" (bấm vòng mặt tiền → bên trong →
   về làm, không nhân vật / xe) · sửa lỗi cổ nhân vật nữ (build-wardrobe + sheet) · peek `AV` · tài liệu.
   → `git fetch && git switch feat/nha-toi-sua-co && git pull`, mở PR vào main theo khung PR ở mục Git.
   Sau merge: `git switch main && git pull`; hỏi người dùng trước khi xoá các nhánh cũ trên GitHub.
2. Chrome → `chrome://extensions` → Load unpacked đúng thư mục repo ở máy đó → reload, đóng / mở lại thanh (sheet đổi cỡ).
3. CHƯA soát trong Chrome thật: mọi thứ từ PR #14 tới nay mới soát bằng `tools/peek.js` + trang thử giả `chrome.*`
   (preview/*-test.html, gitignore — dựng lại bằng cách chép src/ui/*.html, đổi đường dẫn `../` thành `/src/`, chèn
   `chrome` giả; mở qua `.claude/launch.json` "static" cổng 8765).
4. Việc dở dang / cần làm tiếp:
   - LỖI CỔ NHÂN VẬT NỮ (người dùng báo): hàng 29 trống giữa cằm (lớp đầu, HEAD_SPLIT 29) và thân → cổ thủng thấy nền.
     Đã sửa `build-wardrobe.py` (nữ: `hm & (yy < chin)` — thân giữ lại cổ) và dựng lại `--only female-o00 … female-o07`.
     Kiểm lại: ghép body + head nữ, hàng 29 phải kín; ô nam phải không đổi (so `design/forge/build/body-v9-truoc-co.png`).
   - Dáng ngủ gục còn thiếu ảnh (Codex hết quota): đồ nữ o05-o07, đồ nam o06-o07, tóc úp 6-9 → xem mục Hệ sprite v9.
   - Kiểm tra quota Codex (`codex` → `/status`) trước khi chạy tiếp; ưu tiên người dùng tự vẽ bằng ChatGPT/Gemini.
5. Đổi máy: dữ liệu extension (nhân vật, tiền, tài sản, sổ) nằm trong Chrome từng máy → ✎ THÔNG TIN → XUẤT / NHẬP.

**CHUỖI NHÁNH ĐÃ MERGE QUA PR #18 (giữ để tra cứu — mỗi nhánh tách từ nhánh trước):**
`feat/dashboard-su-kien-dac-biet` → `feat/hoat-canh-ngay-le` → `feat/dong-tac-npc` → `feat/dong-tac-nhan-vien` →
`fix/su-kien-van-thu-sep-la` → `feat/trang-tri-le-dai-ngay` (trang trí lễ 7 lớp, scenes-fest.js) → `fix/chon-cho-su-kien`
(sửa sập cảnh WC) → `feat/ngu-guc-xuong-ban` (dáng ngủ gục ảnh thật, tiền hiển thị bằng đồng, lên cấp tăng lương) →
`feat/tai-san` (nhịp 2 tháng, nhà / xe / nội thất) → `feat/su-kien-chua-thay` (ưu tiên sự kiện chưa gặp, chấm đỏ icon) →
`feat/nhay-viec` (nhảy việc, văn phòng startup / ngân hàng) → `feat/do-mua-rap-chieu` (đồ theo mùa, rạp chiếu) →
`feat/tra-gop-tan-gia` (trả góp, kẹt xe, tân gia, ẢNH nhà / xe người dùng vẽ, cảnh đi làm / tan ca) → PR #18.
Tiếp theo (chưa merge): `feat/nha-toi-sua-co`.

**ĐÃ MERGE VÀO main** (PR #5 → #14, rồi #18 gộp cả chuỗi nhánh ở trên):
- Nền tảng: sprite v9 2 lớp, 21 sự kiện, thẻ tổng kết + sổ sưu tầm, mã nhân vật, ngành, xuất/nhập dữ liệu (trước #5).
- #6 thăng chức + xu + cửa hàng + giao diện thẻ nhân viên pixel · #7 sửa detect() · #8 vẽ lại sự kiện viền pixel ·
  #9/#11 phòng họp · #10 bong bóng thoại bám đầu · #12 lướt mạng vẫn ở văn phòng.
- #13 cập nhật tài liệu · #14 (gộp nhiều nhánh xếp chồng): kho ý tưởng · thanh Sếp nghi ngờ + phòng giám đốc · bỏ thanh
  tâm trạng/năng lượng · KPI ngày + chuỗi ngày (hiện rõ trên thẻ) · truyện 4 khung · tiệc cuối năm YEP · 5 sự kiện
  công sở VN + giờ về theo giờ tan cài đặt · ô phút lướt · quy ước commit/PR chuyên nghiệp.

**Phần đầu chuỗi (tới `fix/su-kien-van-thu-sep-la`) — đã merge qua PR #18:**
- Dashboard 🧪 tab "Đặc biệt": 11 nút ép cảnh + 11 nút "Lễ: …", ngày giả, lịch ngày đặc biệt sắp tới.
- Hoạt cảnh 11 dịp lễ (Tết, Noel, Halloween, Valentine, 8/3, 30/4, 2/9, Trung thu, 20/10, 20/11, sale).
- Động tác NPC: sếp (vái, trao, vỗ tay, mic), model riêng shipper / IT / văn thư — 35 ảnh Codex.
- Động tác nhân viên + nhân vật mình: vỗ tay, vẫy tay, vươn vai ngồi × 8 bộ đồ × 2 giới; bù đủ ô trống (cardigan nữ…).
- Văn thư giao giấy từng bàn, đứng đầu bàn đưa TRƯỚC MẶT; sự kiện nhắm chỗ ngồi chọn đồng nghiệp ngẫu nhiên.
- Quota Codex đã dùng hôm 12/11: ~120 ảnh ≈ 60% một lần đầy (~200 ảnh). Kiểm `codex` → `/status` trước khi chạy tiếp.
- Mọi thứ trên mới soát bằng ảnh peek + trang thử giả `chrome.*`, CHƯA soát trong Chrome thật.
- Sau merge: `git switch main && git pull`, xoá các nhánh đã merge (hỏi người dùng trước khi xoá trên GitHub).

**LỘ TRÌNH "NHỊP 2 THÁNG" (chốt với người dùng 12/11/2026)** — người chơi thường chỉ gắn bó ~2 tháng → tiến trình phải
chạm đích trong 2 tháng; nội dung theo lịch (ngày lễ) là thứ KÉO HỌ QUAY LẠI (extension vẫn chạy dù họ thôi để ý):
1. ✅ (nhánh `feat/tai-san`) Rút ngắn thăng chức (Chủ tịch ~9 tuần) + lương game (1 xu = 100.000đ, lên cấp tăng lương) +
   TÀI SẢN: nhà (6 hạng), xe (9 loại), nội thất; cảnh về nhà / ngủ đổi theo tài sản.
2. ✅ (nhánh `feat/su-kien-chua-thay`) Ưu tiên bốc sự kiện CHƯA THẤY (`pickEventType` scenes-strip.js: bar bơm
   `SEEN_EVENTS`, 70% đổi sang loại chưa gặp, UFO chưa gặp 1/8, chốt mỗi chu kỳ trong `EVT_PICK`) — mô phỏng mở thanh
   1 giờ/ngày: đủ 21 sự kiện ngày thứ 3 thay vì ngày thứ 7. Chấm đỏ "!" trên icon khi có lễ / tất niên / sale: bar ghi
   `festNotice {day, label}`, rê chuột / bấm thanh ghi `festAckFor`; background vẽ badge + tooltip, nghe onChanged.
3. ✅ (nhánh `feat/nhay-viec`) NHẢY VIỆC sau Chủ tịch (shop thẻ cấp bậc → "Nộp đơn"): shop ghi `careerOffset` (= careerMinutes
   lúc nhảy), `jobHops`, `company`, đặt `careerLevelSeen` 0. Cấp tính từ `careerMin(cfg)`; lương × `HOP_PAY` 1.5^jobHops (cả
   background `payRate(…, hop)`). GIỮ tiền / nhà / xe / sổ. `COMPANIES` (career.js): office · startup · bank — văn phòng
   riêng ở `src/art/scenes-company.js` (`COMPANY_PAL` sàn / vách / bàn, `COMPANY_SETS` + `COMPANY_DRAW` nội thất, logo vách
   phải, `COMPANY_UNIFORM` ngân hàng mặc vest). Soát: `COMPANY=startup|bank node tools/peek.js working`.
   Còn có thể thêm: công ty game, cơ quan nhà nước (1 bảng màu + 1 nhóm đồ + 1 dòng COMPANIES).
4. ✅ (nhánh `feat/do-mua-rap-chieu`) Đồ THEO MÙA: `SEASONAL` (career.js, 7 món, `season: [dịp…]`) chỉ BÁN khi
   `holidayDecor()` đúng dịp (cửa hàng nhóm "Đồ theo mùa", ngoài mùa nút "Hết mùa"), mua rồi giữ mãi + bày trong phòng ngủ như
   nội thất (`ROOM_ITEMS`, hình = món dưới sàn trang trí lễ qua `FURN_DRAW` scenes-home.js). RẠP CHIẾU trong sổ sưu tầm
   (recap.js): mục đã gặp (dấu vàng) bấm để chiếu lại trên `#stage` 640×128 bằng cờ ép như dashboard (`stageSetup`: 0-21
   FORCE_EVENT, 22 FORCE_YEP, 23-27 FORCE_VN); mục chưa gặp mua VÉ XEM TRƯỚC `TICKET` 20 xu (hiếm ×3) → `previewEvents`
   (key của recap, cùng ghi `coinsSpent` — đọc storage mới nhất trước khi trừ) = DẤU BẠC; gặp thật mới thành dấu vàng.
5. ✅ (nhánh `feat/tra-gop-tan-gia`) TRẢ GÓP nhà / xe ≥ `LOAN_MIN` 500 xu: nút "Góp …" trả trước 30%, còn lại + lãi 10% chia
   10 kỳ TỰ TRỪ MỖI NGÀY từ hôm sau — shop ghi `loans [{id, start, per, n}]`, số đã trừ TÍNH theo lịch (`loanDue` trong
   `coinBalance`, không ai phải ghi thêm). Số dư âm → không mua được + `BANK_CALL` (bar) → officeHigh: điện thoại rung, bong bóng
   ngân hàng ~9 giây / 40 giây. KẸT XE (`trafficJam` scenes-home.js): chạy xe về trong 1.5 giờ sau giờ tan ngày thường — nền
   trôi ×0.12, 2 làn xe máy NPC đội mũ, "BÍP!". TÂN GIA (`housewarmParty`): 24 giờ sau khi dọn nhà (shop ghi `houseMovedAt`) —
   băng rôn, bóng bay, đồng nghiệp vỗ tay, pháo giấy. 3 mục sổ mới 28-30 (`VN_EVENT_BOOK` housewarm / traffic / bankcall,
   ép bằng `FORCE_VN`, có trong Rạp chiếu + dashboard Đặc biệt). Soát: `VN=traffic|housewarm node tools/peek.js home` ·
   `VN=bankcall … working`.

**VIỆC TIẾP THEO (theo thứ tự ưu tiên đã bàn):**
1. **Đưa lên Chrome Web Store** (đề xuất: chưa có thì không ai dùng được) — rà quyền manifest, chính sách quyền riêng tư,
   ảnh chụp + mô tả + icon, đóng gói .zip; người dùng tự đăng ký tài khoản nhà phát triển (5 USD).
2. **Tương tác chuột**: bấm nhân vật / mèo / sếp có phản ứng; mini-game 20 giây lúc giải lao.
3. **Sổ sưu tầm có độ hiếm** (thường / hiếm / huyền thoại) + biến thể shiny (Người Nhện đen, UFO hút sếp, mèo đen).
4. **Quay clip 10 giây** dải cảnh (MediaRecorder) xuất video dọc kèm khung thẻ để đăng TikTok.
5. Để sau: phim dài tập công sở, bảng xếp hạng bạn bè, "Công sở Wrapped" cuối năm.
6. Giữ hướng EXTENSION (desktop app Tauri để sau). Khi chạm code thì gom dần lệnh `chrome.*` về một chỗ.

**KHO Ý TƯỞNG còn lại (làm dần):**
- Sự kiện VN chưa làm: đi muộn gặp sếp ở thang máy · mất mạng cả công ty.
- Gameplay: drama NPC nhiều tập · kèo cược xu với đồng nghiệp · nghỉ phép tốn xu (đi biển gửi ảnh, NPC lấy đồ bàn mình)
  · thực tập sinh ngồi cạnh từ cấp Trưởng nhóm.
- Bùng nổ hiếm: sếp bị UFO hút 1/500 · Godzilla ngoài kính · "nghỉ việc" giả sau 5 ngày OT · tỷ phú phát lì xì.
- Nội dung đăng: "đồng nghiệp ảo nhận xét về bạn" · chọn phe hằng tháng (trà sữa vs cà phê).
- Thẻ tổng kết chưa hiện số lần bị sếp gọi lên phòng.

**CÒN LẠI (không gấp):**
- Chữ vẽ trong canvas cảnh (bong bóng, băng rôn, tên bạn bè) còn monospace — đổi sang Tiny5 phải nới khung bong bóng.
- Chưa làm lại: sự kiện mưa (11) và các sự kiện dùng sprite người (3-7, 14-19).
- Động tác nhân viên thêm (cúi chào, ngủ gục…) bị giới hạn: ĐẦU CỐ ĐỊNH và khung chỉ chừa ~2px trên đầu → dáng cúi /
  giơ tay thẳng lên trời không làm được bằng hệ v9 (đã thử vươn vai giơ tay → mất tay, phải đổi sang duỗi tay ra trước).
- NPC model mới: thêm vào `MODELS` + `JOBS` (gen-npc-acts.py) + `NPC_MODELS` (charsheet.js) + `model:` trong scenes.
- Dashboard Thử chưa có capybara và chọn loại trang lướt (SITE) — thử bằng `tools/peek.js`.
- Mặt theo tâm trạng (cười khi nhảy, cúi nhìn điện thoại) đã mất từ v9; tóc dựng/búi chạm mép khung.
- Trên GitHub còn nhánh cũ đã merge (feat/thang-chuc, feat/tu-do-v9, art/nang-cap-ui, feat/su-kien-van-phong, các nhánh
  #14…) — chỉ xoá khi người dùng đồng ý.
- Thư mục repo ở máy này: `C:\Users\dien.phan\Downloads\dong-nghiep-ao-pixel` (mục Git ghi `E:\Work Space\cobie-project`
  là máy khác) — Chrome phải nạp extension từ đúng thư mục đang sửa. File `src/art/scenes-strip.js` đôi khi bị khoá tạm
  khi ghi bằng Python (`OSError 22`) → dùng công cụ Edit hoặc chạy lại.
