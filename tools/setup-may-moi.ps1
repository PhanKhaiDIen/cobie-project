# Cài nhanh máy mới (Windows PowerShell):  powershell -ExecutionPolicy Bypass -File tools\setup-may-moi.ps1
# Skill cho Claude Code đã nằm sẵn trong .claude\skills (tự nạp). Script này chỉ lo phần còn lại.
$ErrorActionPreference = "Continue"
$repo = Split-Path -Parent $PSScriptRoot
Write-Host "== Kiem tra cong cu =="
foreach ($c in "git", "node", "python") {
  $p = Get-Command $c -ErrorAction SilentlyContinue
  if ($p) { Write-Host ("  OK   {0}  {1}" -f $c, $p.Source) } else { Write-Host ("  THIEU {0}" -f $c) -ForegroundColor Yellow }
}
if (Get-Command python -ErrorAction SilentlyContinue) {
  Write-Host "== Cai thu vien Python (build sprite) =="
  python -m pip install --quiet -r (Join-Path $repo ".claude\skills\requirements-agent-sprite-forge.txt")
} else {
  Write-Host "Chua co Python: winget install --id Python.Python.3.12 -e   (chi can khi build lai sprite)" -ForegroundColor Yellow
}
Write-Host "== Chep skill cho Codex CLI (~\.codex\skills) =="
$dst = Join-Path $env:USERPROFILE ".codex\skills"
New-Item -ItemType Directory -Force $dst | Out-Null
Get-ChildItem (Join-Path $repo ".claude\skills") -Directory | ForEach-Object {
  Copy-Item $_.FullName (Join-Path $dst $_.Name) -Recurse -Force
  Write-Host ("  " + $_.Name)
}
Write-Host ""
Write-Host "XONG. Buoc tiep theo:"
Write-Host "  1. Chrome -> chrome://extensions -> Developer mode -> Load unpacked -> chon thu muc repo"
Write-Host "  2. Tao nhan vat xong: but chi -> THONG TIN -> NHAP DU LIEU (file sao luu tu may cu) de lay lai nhan vat + so lieu"
Write-Host "  3. (tuy chon) Codex tu dong: npm i -g @openai/codex ; codex login"
