# Skill đi kèm dự án

Claude Code TỰ NẠP mọi skill trong thư mục này khi mở dự án — clone repo về là dùng được, không cần cài.

| Skill | Nguồn | Dùng cho |
|---|---|---|
| `generate2dsprite`, `generate2dmap`, `generate2dmedia`, `video2dsprite`, `codeart2d` | [0x0funky/agent-sprite-forge](https://github.com/0x0funky/agent-sprite-forge) (MIT, commit 6b3da5c, xem `LICENSE-agent-sprite-forge.txt`) | sinh/ xử lý sprite, map; cần Python + `requirements-agent-sprite-forge.txt` |
| `game-development` | `npx claude-code-templates --skill creative-design/game-development` | kiến thức game 2D |
| `sprite-lean` | người dùng cung cấp | vẽ/sửa cảnh tiết kiệm token (`tools/ctx.js`, `tools/peek.js`) |

Muốn Codex CLI cũng có các skill này: chạy `tools/setup-may-moi.ps1` (Windows) hoặc `tools/setup-may-moi.sh`.
Đừng sửa tay nội dung skill; cập nhật bằng cách chép đè từ nguồn.
