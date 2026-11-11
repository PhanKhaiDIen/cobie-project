#!/usr/bin/env bash
# Cài nhanh máy mới (macOS/Linux/Git Bash):  bash tools/setup-may-moi.sh
# Skill cho Claude Code đã nằm sẵn trong .claude/skills (tự nạp). Script này chỉ lo phần còn lại.
repo="$(cd "$(dirname "$0")/.." && pwd)"
echo "== Kiểm tra công cụ =="
for c in git node python3 python; do command -v "$c" >/dev/null && echo "  OK    $c" || echo "  THIẾU $c"; done
PY="$(command -v python3 || command -v python)"
if [ -n "$PY" ]; then
  echo "== Cài thư viện Python (build sprite) =="
  "$PY" -m pip install --quiet -r "$repo/.claude/skills/requirements-agent-sprite-forge.txt"
fi
echo "== Chép skill cho Codex CLI (~/.codex/skills) =="
mkdir -p "$HOME/.codex/skills"
for d in "$repo"/.claude/skills/*/; do cp -r "$d" "$HOME/.codex/skills/"; echo "  $(basename "$d")"; done
echo
echo "XONG. Bước tiếp theo:"
echo "  1. Chrome → chrome://extensions → Developer mode → Load unpacked → chọn thư mục repo"
echo "  2. Tạo nhân vật xong: ✎ → THÔNG TIN → NHẬP DỮ LIỆU (file sao lưu từ máy cũ)"
echo "  3. (tuỳ chọn) Codex tự động: npm i -g @openai/codex && codex login"
