#!/usr/bin/env bash
# 2 dáng đi của SẾP từ master đã duyệt (design/forge/master/boss). Chạy từ gốc repo.
set -u
export PYTHONUTF8=1
PY=~/AppData/Local/Programs/Python/Python312/python.exe
S=~/.claude/skills/generate2dsprite/scripts
export PATH="$PATH:/c/Users/dien.phan/AppData/Roaming/npm"
recap=$($PY -c "import json;print(json.load(open('design/forge/master/boss/master.json',encoding='utf-8'))['identity_recap'])")
mkdir -p design/forge/poses/specs
for p in "01-walk1|walking toward the viewer with a confident slow stride: the left leg steps forward, the right leg pushes off behind, the right arm swings forward and the left arm swings back" \
         "02-walk2|walking toward the viewer with a confident slow stride, the opposite step: the right leg steps forward, the left leg pushes off behind, the left arm swings forward and the right arm swings back"; do
  IFS='|' read -r id pose <<<"$p"
  out=design/forge/poses/boss-$id
  [ -f "$out/takes/take-01/generated.png" ] && { echo "skip $id"; continue; }
  rm -rf "$out"
  $PY - "design/forge/poses/specs/boss-$id.json" "boss-$id" "$pose" "$recap" <<'EOF'
import json, sys
spec, name, pose, recap = sys.argv[1:]
json.dump({"schema": "generate2dsprite.master_spec.v1", "name": name,
  "subject": "the same middle-aged office boss character, full body", "identity": recap, "pose": pose,
  "facing": "front", "view": "straight front view", "class": "hero", "finish": "pixel", "pronoun": "he",
  "genre": "for a cosy office-life desktop pet game",
  "identity_ref": {"path": "../../master/boss/master.png", "what": "the approved master still of this exact boss",
                   "copy": "his face, glasses, mustache, hair, stocky body, suit, colours, outline weight and chunky pixel style"},
  "extra_bans": ["no second figure", "no watermark", "no briefcase"]}, open(spec, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
EOF
  $PY "$S/master_still.py" generate --spec "design/forge/poses/specs/boss-$id.json" --takes 1 --output-dir "$out" 2>&1 | tail -1 | cut -c1-120
done
