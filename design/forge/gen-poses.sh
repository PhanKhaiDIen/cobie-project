#!/usr/bin/env bash
# Sinh 10 tư thế × 2 giới từ master đã duyệt (Codex, mỗi tư thế 1 take).
# Chạy từ gốc repo: bash design/forge/gen-poses.sh [male|female]...
set -u
export PYTHONUTF8=1
PY=~/AppData/Local/Programs/Python/Python312/python.exe
S=~/.claude/skills/generate2dsprite/scripts
export PATH="$PATH:/c/Users/dien.phan/AppData/Roaming/npm"
OUT=design/forge/poses
mkdir -p "$OUT/specs"

# id|facing|view|pose
POSES=(
"00-stand|front|straight front view|standing straight, neutral idle pose, arms relaxed down at the sides, feet slightly apart"
"01-walk1|front|straight front view|walking toward the viewer, mid-stride: the left leg steps forward with the knee slightly bent and the right leg pushes off behind, the right arm swings forward and the left arm swings back"
"02-walk2|front|straight front view|walking toward the viewer, the opposite mid-stride: the right leg steps forward with the knee slightly bent and the left leg pushes off behind, the left arm swings forward and the right arm swings back"
"03-type1|front|straight front view|standing and typing: both forearms raised forward and bent at waist height, hands level in front of the belly as if typing on an invisible keyboard, fingers down"
"04-type2|front|straight front view|standing and typing, the next keystroke: both forearms raised forward and bent at waist height, the left hand slightly higher than the right, as if typing on an invisible keyboard"
"05-phone|front|straight front view|standing and looking down at a black smartphone held with both hands in front of the chest, elbows bent"
"06-coffee|front|straight front view|standing relaxed, the right hand raises a small white coffee mug to chest height, the left arm relaxed down at the side"
"07-dance|front|straight front view|happy little dance: both arms raised up above the shoulders with open hands, one knee slightly bent, joyful expression"
"08-sit1|right|side view (profile)|sitting on an invisible office chair in side profile: thighs horizontal, knees bent at a right angle, shins vertical, feet flat; back straight; both forearms reach forward toward the RIGHT at desk height as if typing on a keyboard"
"09-sit2|right|side view (profile)|sitting on an invisible office chair in side profile, the next keystroke: thighs horizontal, knees bent at a right angle, shins vertical, feet flat; back straight; both forearms reach forward toward the RIGHT at desk height, the hands lifted a little higher than before as if typing"
"10-walks1|right|side view (profile)|walking to the RIGHT in side profile, mid-stride: the NEAR leg (closest to the viewer) steps forward to the right with the heel down, the FAR leg pushes off behind on its toes; the FAR arm swings forward and the NEAR arm swings back; upright posture, eyes looking ahead to the right"
"11-walks2|right|side view (profile)|walking to the RIGHT in side profile, the opposite step: the FAR leg steps forward to the right with the heel down, the NEAR leg (closest to the viewer) pushes off behind on its toes; the NEAR arm swings forward and the FAR arm swings back; upright posture, eyes looking ahead to the right"
"13-clap|front|straight front view|standing and clapping happily: both palms pressed together in front of the chest at mid-chest height, elbows bent outward, big joyful smile, feet slightly apart; the head stays upright in exactly the same place as when standing"
"14-wave|front|straight front view|standing and waving hello: the right arm raised up beside the head with the open hand at head height, the left arm relaxed down at the side, friendly smile, feet slightly apart; the raised hand is beside the head and must NOT cover the face; the head stays upright in exactly the same place as when standing"
"15-stretch|right|side view (profile)|sitting on an invisible office chair in side profile exactly like the typing pose (thighs horizontal, knees bent at a right angle, shins vertical, feet flat), taking a stretch break: both arms stretched STRAIGHT forward toward the RIGHT at shoulder height, elbows locked, fingers interlaced and palms pushed outward, shoulders pulled forward, eyes closed contentedly; the arms stay at shoulder height, nothing is raised above the head; the head stays upright in exactly the same place as when sitting and typing"
# 16-sleep (ngủ gục xuống bàn) KHÔNG sinh ở đây: edit từ <giới>-08-sit1 để giữ đúng khung/chân của dáng ngồi —
#   master_still.py edit --run poses/<giới>-08-sit1 --change "<fallen asleep … head face-down on folded forearms>"
"12-walkp|right|side view (profile)|walking to the RIGHT in side profile, the PASSING position between two steps: the body is upright at its highest point; the NEAR leg (closest to the viewer) is straight and vertical directly under the body with its foot flat on the ground; the FAR leg is lifted off the ground with the knee bent, its foot passing right next to the NEAR leg's shin; both arms hang close to the sides, almost vertical; the feet are close together under the body, the legs are NOT spread apart"
)

for who in "$@"; do
  master="design/forge/master/$who/master.png"
  recap=$($PY -c "import json;print(json.load(open('design/forge/master/$who/master.json',encoding='utf-8'))['identity_recap'])")
  pron=he; [ "$who" = female ] && pron=she
  for p in "${POSES[@]}"; do
    IFS='|' read -r id facing view pose <<<"$p"
    spec="$OUT/specs/$who-$id.json"
    $PY - "$spec" "$who-$id" "$facing" "$view" "$pose" "$recap" "$pron" <<'EOF'
import json, sys, os
spec, name, facing, view, pose, recap, pron = sys.argv[1:]
master = os.path.relpath(os.path.join("design/forge/master", name.split("-")[0], "master.png"), os.path.dirname(spec))
json.dump({
  "schema": "generate2dsprite.master_spec.v1", "name": name,
  "subject": "the same office worker character, full body",
  "identity": recap, "pose": pose, "facing": facing, "view": view,
  "class": "hero", "finish": "pixel", "pronoun": pron,
  "genre": "for a cosy office-life desktop pet game",
  "identity_ref": {"path": master.replace("\\", "/"), "what": "the approved master still of this exact character",
                   "copy": "his or her face, hair, head size, body proportions, outfit, colours, outline weight and chunky pixel style"},
  "extra_bans": ["no chair", "no desk", "no keyboard", "no second figure", "no watermark"],
}, open(spec, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
EOF
    [ -f "$OUT/$who-$id/takes/take-01/generated.png" ] && { echo "skip $who-$id"; continue; }
    rm -rf "$OUT/$who-$id"
    $PY "$S/master_still.py" generate --spec "$spec" --takes 1 --output-dir "$OUT/$who-$id" 2>&1 | tail -1 | cut -c1-160
  done
done
