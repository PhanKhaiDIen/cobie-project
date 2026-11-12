"""Sinh ĐỘNG TÁC cho NPC model riêng bằng Codex (edit ảnh có sẵn) → design/forge/gemini-<model>/<file>.png.

Mỗi việc = sửa một ảnh nền (--still) chỉ đổi TƯ THẾ (hoặc đổi người, giữ tư thế), kèm một ảnh tham chiếu phụ.
Ảnh nền nhìn nghiêng lấy từ khung đi của sếp → mọi động tác cùng cỡ, cùng chỗ, cùng hướng PHẢI.
Đạo cụ (lì xì, hoa, hộp, bánh…) do cảnh vẽ bằng code → ảnh để TAY KHÔNG ở đúng tư thế, dùng chung nhiều dịp.
Chạy lại an toàn: ảnh đích đã có → bỏ qua; lượt lỗi (vd hết quota RATE_LIMIT) → xoá làm lại.

python design/forge/gen-npc-acts.py boss|shipper|it [tên-ảnh …]
Xong → python design/forge/build-npc.py <model>
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).parent
PY = sys.executable
MS = Path.home() / ".claude/skills/generate2dsprite/scripts/master_still.py"
RUNS = ROOT / "wardrobe-npc"                       # thư mục lượt Codex (không đưa vào repo)
BOSS = ROOT / "gemini-boss"
EMP = ROOT / "wardrobe/outfit"                     # nhân viên đã duyệt (cùng style, cùng tỉ lệ chibi)

STYLE = ("same chibi office-sim proportions as the in-game employees (big head about one third of the body height), "
         "premium 16-bit pixel art, strong dark outline, 3-tone cel shading")
IDENTITY = {
    # bỏ câu "Nothing in the hands" của master — động tác vái / cầm mic có cầm đồ
    "boss": json.load(open(ROOT / "master/boss-prompt/spec.json", encoding="utf-8"))["identity"]
            .replace(" Nothing in the hands.", "").replace("Nothing in the hands.", ""),
    "shipper": ("a young Vietnamese delivery rider, slim build, " + STYLE + "; light warm skin, short messy black hair, "
                "friendly cheerful face, a bright yellow baseball cap with no logo, a bright yellow zipped hooded jacket with "
                "no logo and no text, dark grey cargo trousers, black sneakers, a thin black crossbody bag strap"),
    "it": ("a young Vietnamese IT technician, slim build, " + STYLE + "; light warm skin, short tousled black hair, "
           "thick black square glasses, a light blue polo shirt, a white lanyard with a small ID badge, beige khaki "
           "trousers, brown sneakers"),
}
IDENTITY["courier"] = ("a young Vietnamese office clerk woman, slim build, " + STYLE + "; light warm skin, neat black hair "
                       "tied in a low ponytail with a short fringe, a white long-sleeve blouse, a dark grey knee-length "
                       "pencil skirt, black low pumps, a red lanyard with a small ID badge")
SUBJECT = {"boss": "the same middle-aged office boss", "shipper": "a young delivery rider", "it": "a young IT technician",
           "courier": "a young office clerk woman"}
DIRS = {"boss": BOSS, "shipper": ROOT / "gemini-shipper", "it": ROOT / "gemini-it", "courier": ROOT / "gemini-van-thu"}

SIDE = "standing still in full side profile clearly FACING RIGHT, feet close together"
EMPTY = "both hands are EMPTY (any object is added later by the game)"
GIVE1 = f"{SIDE}, both forearms raised forward at chest height with open palms up as if offering a small gift to someone on his right; {EMPTY}; warm friendly smile"
GIVE2 = f"{SIDE}, both arms stretched fully forward toward the right at chest height, palms up, a slight polite bow; {EMPTY}; big smile"
CARRY1 = f"{SIDE}, both arms bent and held in front of his chest as if hugging a box against his chest; {EMPTY}; cheerful face"
CARRY2 = f"{SIDE}, the same carrying pose with both arms held in front of his chest, mouth open calling out happily; {EMPTY}"
SWAP = ("Replace the character with the person shown in the SECOND image: copy his face, hair, headwear, clothes, colours "
        "and slim build exactly; keep EXACTLY the same walking pose, leg and arm positions, facing RIGHT, size and position "
        "as the FIRST image")

# (ảnh đích, ảnh nền, ảnh phụ, vai trò ảnh phụ, thay đổi). Ảnh nền/phụ dạng "@tên" = ảnh đích sinh trước đó.
JOBS = {
    "boss": [
        ("sep-vai-1", BOSS / "sep-di-1b.png", BOSS / "sep-dung-1.png", "the same boss in front view (identity reference)",
         f"pose changes to: {SIDE}, both palms pressed together in front of his chest holding three thin red incense sticks "
         "pointing straight up with tiny wisps of grey smoke, head bowed slightly in prayer, eyes closed, calm respectful face"),
        ("sep-vai-2", BOSS / "sep-di-1b.png", "@sep-vai-1", "the same boss already praying: copy the incense and hands",
         f"pose changes to: {SIDE}, bowing deeper in prayer with the upper body leaning forward about 30 degrees, both palms "
         "pressed together holding the same three incense sticks, eyes closed"),
        ("sep-trao-1", BOSS / "sep-di-1b.png", BOSS / "sep-dung-1.png", "the same boss in front view (identity reference)",
         "pose changes to: " + GIVE1),
        ("sep-trao-2", BOSS / "sep-di-1b.png", BOSS / "sep-dung-1.png", "the same boss in front view (identity reference)",
         "pose changes to: " + GIVE2),
        ("sep-vo-tay-1", BOSS / "sep-di-1b.png", BOSS / "sep-dung-1.png", "the same boss in front view (identity reference)",
         f"pose changes to: {SIDE}, both hands raised in front of his chest with palms apart, about to clap, big happy smile"),
        ("sep-vo-tay-2", BOSS / "sep-di-1b.png", BOSS / "sep-dung-1.png", "the same boss in front view (identity reference)",
         f"pose changes to: {SIDE}, both palms pressed together clapping in front of his chest, eyes squeezed happily, big grin"),
        ("sep-mic-1", BOSS / "sep-di-1b.png", BOSS / "sep-dung-1.png", "the same boss in front view (identity reference)",
         f"pose changes to: {SIDE}, his near hand holds a black handheld microphone close to his open mouth, the other arm "
         "raised outward in an enthusiastic speech gesture, happy excited face"),
        ("sep-mic-2", BOSS / "sep-di-1b.png", "@sep-mic-1", "the same boss already holding the microphone: copy the microphone",
         f"pose changes to: {SIDE}, still holding the same black microphone to his open mouth, the other arm raised high "
         "above his head in a cheerful fist pump"),
    ],
    "shipper": [
        ("ship-dung", EMP / "male-o03-00-stand/takes/take-01/generated.png", None, None,
         "the character becomes " + IDENTITY["shipper"] + "; the pose (standing front view, arms relaxed), size and position stay identical"),
        ("ship-di-1", BOSS / "sep-di-1.png", "@ship-dung", "the delivery rider to draw (front view): copy him, not the pose", SWAP),
        ("ship-di-2", BOSS / "sep-di-2.png", "@ship-dung", "the delivery rider to draw (front view): copy him, not the pose", SWAP),
        ("ship-di-1b", BOSS / "sep-di-1b.png", "@ship-dung", "the delivery rider to draw (front view): copy him, not the pose", SWAP),
        ("ship-di-2b", BOSS / "sep-di-2b.png", "@ship-dung", "the delivery rider to draw (front view): copy him, not the pose", SWAP),
        ("ship-om-1", "@ship-di-1b", "@ship-dung", "the same rider in front view (identity reference)", "pose changes to: " + CARRY1),
        ("ship-om-2", "@ship-di-1b", "@ship-dung", "the same rider in front view (identity reference)", "pose changes to: " + CARRY2),
        ("ship-trao-1", "@ship-di-1b", "@ship-dung", "the same rider in front view (identity reference)", "pose changes to: " + GIVE1),
        ("ship-trao-2", "@ship-di-1b", "@ship-dung", "the same rider in front view (identity reference)", "pose changes to: " + GIVE2),
    ],
    "it": [
        ("it-dung", EMP / "male-o02-00-stand/takes/take-01/generated.png", None, None,
         "the character becomes " + IDENTITY["it"] + "; the pose (standing front view, arms relaxed), size and position stay identical"),
        ("it-di-1", BOSS / "sep-di-1.png", "@it-dung", "the IT technician to draw (front view): copy him, not the pose", SWAP),
        ("it-di-2", BOSS / "sep-di-2.png", "@it-dung", "the IT technician to draw (front view): copy him, not the pose", SWAP),
        ("it-di-1b", BOSS / "sep-di-1b.png", "@it-dung", "the IT technician to draw (front view): copy him, not the pose", SWAP),
        ("it-di-2b", BOSS / "sep-di-2b.png", "@it-dung", "the IT technician to draw (front view): copy him, not the pose", SWAP),
        ("it-sua-1", "@it-di-1b", "@it-dung", "the same technician in front view (identity reference)",
         "pose changes to: crouching down on one knee in full side profile FACING RIGHT, his near hand holding a small "
         "screwdriver forward at waist height as if fixing a computer case in front of him, focused face"),
        ("it-sua-2", "@it-di-1b", "@sua1", "the same technician already crouching with the screwdriver: copy the crouch",
         "pose changes to: the same crouch on one knee FACING RIGHT, the screwdriver turned the other way, his other hand "
         "raised scratching the back of his head, puzzled face"),
        ("it-om-1", "@it-di-1b", "@it-dung", "the same technician in front view (identity reference)", "pose changes to: " + CARRY1),
        ("it-om-2", "@it-di-1b", "@it-dung", "the same technician in front view (identity reference)", "pose changes to: " + CARRY2),
    ],
    # VĂN THƯ (nữ): ảnh đứng = edit tư thế đứng gốc của nhân viên nữ (sơ mi + váy bút chì)
    "courier": [
        ("vt-dung", ROOT / "poses/female-00-stand/takes/take-01/generated.png", None, None,
         "the character becomes " + IDENTITY["courier"] + "; the pose (standing front view, arms relaxed), size and position stay identical"),
        ("vt-di-1", BOSS / "sep-di-1.png", "@vt-dung", "the office clerk to draw (front view): copy her, not the pose", SWAP.replace("his", "her")),
        ("vt-di-2", BOSS / "sep-di-2.png", "@vt-dung", "the office clerk to draw (front view): copy her, not the pose", SWAP.replace("his", "her")),
        ("vt-di-1b", BOSS / "sep-di-1b.png", "@vt-dung", "the office clerk to draw (front view): copy her, not the pose", SWAP.replace("his", "her")),
        ("vt-di-2b", BOSS / "sep-di-2b.png", "@vt-dung", "the office clerk to draw (front view): copy her, not the pose", SWAP.replace("his", "her")),
        ("vt-om-1", "@vt-di-1b", "@vt-dung", "the same clerk in front view (identity reference)", "pose changes to: " + CARRY1.replace("his", "her")),
        ("vt-om-2", "@vt-di-1b", "@vt-dung", "the same clerk in front view (identity reference)", "pose changes to: " + CARRY2.replace("his", "her")),
        ("vt-trao-1", "@vt-di-1b", "@vt-dung", "the same clerk in front view (identity reference)", "pose changes to: " + GIVE1.replace("his", "her")),
        ("vt-trao-2", "@vt-di-1b", "@vt-dung", "the same clerk in front view (identity reference)", "pose changes to: " + GIVE2.replace("his", "her")),
    ],
}


def src(model, ref):
    """'@tên' → ảnh đích đã sinh của model đó (dừng nếu chưa có); '@sua1' = viết tắt it-sua-1"""
    if ref is None or isinstance(ref, Path):
        return ref
    name = {"@sua1": "it-sua-1"}.get(ref, ref[1:])
    p = DIRS[model] / f"{name}.png"
    if not p.exists():
        raise FileNotFoundError(f"chưa có ảnh nền {p.name} — chạy lại sau khi nó sinh xong")
    return p


def run(model, name, still, extra, role, change):
    dest = DIRS[model] / f"{name}.png"
    if dest.exists():
        print("skip", name, flush=True); return True
    out = RUNS / model / name
    if out.exists():
        shutil.rmtree(out)                 # lượt trước lỗi → làm lại
    out.parent.mkdir(parents=True, exist_ok=True)
    try:
        still, extra = src(model, still), src(model, extra)
    except FileNotFoundError as e:
        print("WAIT", name, e, flush=True); return False
    cmd = [PY, str(MS), "edit", "--still", str(still), "--name", f"{model}-{name}",
           "--subject", SUBJECT[model] + ", full body", "--identity", IDENTITY[model],
           "--class", "hero", "--finish", "pixel", "--pronoun", "she" if model == "courier" else "he", "--key", "#FF00FF",
           "--genre", "for a cosy office-life desktop pet game", "--change", change,
           "--ban", "no text, no letters, no speech bubble, no watermark, no second figure",
           "--takes", "1", "--output-dir", str(out)]
    if extra:
        cmd += ["--extra-reference", str(extra), "--extra-role", role]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    gen = out / "takes" / "take-01" / "generated.png"
    if gen.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(gen, dest)
        print("ok", name, flush=True); return True
    last = (r.stdout.strip().splitlines() or ["?"])[-1]
    print("FAIL", name, last[:240], r.stderr[-240:], flush=True)
    if "RATE_LIMIT" in (r.stdout + r.stderr):
        raise SystemExit("HẾT QUOTA Codex (RATE_LIMIT) — dừng, chạy lại sau khi quota hồi")
    return False


def main():
    model = sys.argv[1]
    only = set(sys.argv[2:])
    for job in JOBS[model]:
        if only and job[0] not in only:
            continue
        run(model, *job)


if __name__ == "__main__":
    main()
