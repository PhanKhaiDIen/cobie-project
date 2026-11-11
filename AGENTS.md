# AGENTS.md — Đồng Nghiệp Ảo (Chrome extension MV3, pixel art)

Tài liệu đầy đủ: `CLAUDE.md`. Bản này cho agent (Codex/Claude) khi vẽ/sửa art.

## Quy tắc bắt buộc
- KHÔNG thêm attribution vào commit/PR (không Co-Authored-By, không "Generated with …").
- Commit message tiếng Việt không dấu, gạch đầu dòng. Làm trên nhánh feature.
- `node --check` mọi file JS đã sửa (không có bundler/test framework).

## Vẽ/sửa cảnh, đạo cụ, sự kiện (skill sprite-lean)
1. `node tools/ctx.js anchors` + `node tools/ctx.js <key>` — KHÔNG mở cả `src/art/scenes-strip.js`.
2. Thẻ API: `docs/scene-card.md` (đọc một lần).
3. Soát: `node tools/peek.js <cảnh|ev:N> --quiet` → mở `preview/peek.png` (một ảnh mỗi lần xem).

## Nhân vật
Nhân vật là sheet PNG sinh bằng Codex/Gemini (`design/forge/`, xem CLAUDE.md mục Hệ sprite v9).
Không vẽ người bằng code; không sửa tay `src/art/assets/*.png`.
