"""Sinh biến thể TÓC và ĐỒ từ các tư thế đã duyệt (design/forge/poses) bằng Codex (edit).

Tóc:  wardrobe/hair/<giới>-hNN-front  (edit tư thế đứng)  +  -side (edit sit1, tham chiếu bản front)
Đồ:   wardrobe/outfit/<giới>-oNN-<tư thế>  (edit từng tư thế; tư thế ≠ đứng tham chiếu bản đứng)
Áo chính của mọi bộ đồ mới vẽ XANH LÁ để encode tự nhận vùng nhuộm màu áo.
Bỏ qua thư mục đã có (chạy lại được khi đứt giữa chừng).

Tóc ngủ gục: wardrobe/hair/<giới>-hNN-sleep (edit poses/<giới>-16-sleep, tham chiếu bản front) — `hair … --sleep`

python design/forge/gen-wardrobe.py hair|outfit <male|female> [id ...] [--poses 00-stand,08-sit1] [--sleep]
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).parent
PY = sys.executable
MS = Path.home() / ".claude/skills/generate2dsprite/scripts/master_still.py"
POSES = ["00-stand", "01-walk1", "02-walk2", "03-type1", "04-type2",
         "05-phone", "06-coffee", "07-dance", "08-sit1", "09-sit2", "10-walks1", "11-walks2", "12-walkp",
         "13-clap", "14-wave", "15-stretch", "16-sleep"]

HAIR = {
    "male": {
        1: "a very short neat buzz cut",
        2: "an undercut: short faded sides with longer hair slicked back on top",
        3: "short tight curly hair",
        4: "short spiky hair pointing up",
        5: "hair pulled back into a small man bun on top of the head",
        6: "shoulder-length wavy hair",
        7: "a curtain haircut: middle part with bangs falling to both sides",
        8: "a short afro",
        9: "a clean side-swept quiff with volume at the front",
    },
    "female": {
        1: "long straight hair falling past the shoulders with straight bangs",
        2: "a high ponytail with side-swept bangs",
        3: "twin tails tied low on both sides",
        4: "a neat high bun on top of the head",
        5: "a short pixie cut",
        6: "long wavy hair falling past the shoulders",
        7: "a single thick braid over one shoulder",
        8: "a hime cut: straight blunt bangs and straight side locks at cheek length",
        9: "voluminous shoulder-length curly hair",
    },
}

GREEN = "bright medium green with darker green shading"
OUTFIT = {
    "male": {
        1: f"a plain crew-neck short-sleeve t-shirt in {GREEN}, blue jeans and white sneakers",
        2: f"a short-sleeve polo shirt with a collar in {GREEN}, beige khaki trousers and brown shoes",
        3: f"a pullover hoodie with hood and front pocket in {GREEN}, dark grey jogger pants and white sneakers",
        4: f"a business suit: blazer and matching trousers in {GREEN}, a white shirt and a dark navy tie, black shoes",
        5: f"a long-sleeve knit sweater in {GREEN} with a white shirt collar showing, dark chinos and brown shoes",
        6: f"a bomber jacket in {GREEN} worn open over a white t-shirt, blue jeans and white sneakers",
        7: f"a buttoned waistcoat vest in {GREEN} over a white long-sleeve shirt, dark grey trousers and black shoes",
    },
    "female": {
        1: f"a plain crew-neck short-sleeve t-shirt in {GREEN}, blue jeans and white sneakers",
        2: f"a long-sleeve knit sweater in {GREEN}, a knee-length pleated dark grey skirt and black flat shoes",
        3: f"a pullover hoodie with hood in {GREEN}, dark grey jogger pants and white sneakers",
        4: f"a pantsuit: blazer and matching straight trousers in {GREEN}, a white blouse, black flat shoes",
        5: f"a modest knee-length long-sleeve office dress in {GREEN} with a thin belt, black low pumps",
        6: f"a Vietnamese ao dai: long tunic with high collar and long sleeves in {GREEN}, white wide trousers underneath, white flat shoes",
        7: f"a long-sleeve cardigan in {GREEN} worn open over a white blouse, a knee-length navy A-line skirt and black flat shoes",
    },
}


def run(base_dir, change, out, extra=None, role=None):
    if take(out).exists():
        print("skip", out.name); return
    if out.exists():                    # lần trước lỗi (vd hết quota) → xoá làm lại
        import shutil; shutil.rmtree(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [PY, str(MS), "edit", "--run", str(base_dir), "--take", "1", "--change", change,
           "--takes", "1", "--output-dir", str(out)]
    if extra:
        cmd += ["--extra-reference", str(extra), "--extra-role", role]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    last = (r.stdout.strip().splitlines() or ["?"])[-1]
    print(out.name, "ok" if '"status": "ok"' in last else "FAIL " + last[:200] + r.stderr[-300:], flush=True)


def take(d):
    return d / "takes" / "take-01" / "generated.png"


def main():
    kind, who = sys.argv[1], sys.argv[2]
    rest = sys.argv[3:]
    poses = POSES
    sleep = "--sleep" in rest
    rest = [a for a in rest if a != "--sleep"]
    if "--poses" in rest:
        i = rest.index("--poses"); poses = rest[i + 1].split(","); rest = rest[:i] + rest[i + 2:]
    table = HAIR[who] if kind == "hair" else OUTFIT[who]
    ids = [int(x) for x in rest] or sorted(table)
    pron = "his" if who == "male" else "her"
    for n in ids:
        if kind == "hair" and sleep:                     # đầu úp trên tay (ngủ gục): chỉ thấy đỉnh + gáy
            run(ROOT / "poses" / f"{who}-16-sleep",
                f"REPLACE {pron} hair completely with the hairstyle of the SECOND image ({table[n]}), seen from above and "
                f"behind because the head rests face-down on the folded arms; remove the old hair; keep the same dark brown hair "
                f"colour; the head position, arms, body, outfit, pose, size and position stay identical",
                ROOT / "wardrobe/hair" / f"{who}-h{n:02d}-sleep", take(ROOT / "wardrobe/hair" / f"{who}-h{n:02d}-front"),
                "the same character with the new hairstyle in front view: copy the hairstyle and hair colour, not the pose")
            continue
        if kind == "hair":
            desc = table[n]
            front = ROOT / "wardrobe/hair" / f"{who}-h{n:02d}-front"
            run(ROOT / "poses" / f"{who}-00-stand",
                f"REPLACE {pron} hair completely with a clearly different hairstyle: {desc}. Remove the old hair; "
                f"the new hair silhouette must look obviously different from the FIRST image. Keep the same dark brown hair colour "
                f"and shading style; the face, head size, ears, body, outfit, pose, size and position stay identical", front)
            run(ROOT / "poses" / f"{who}-08-sit1",
                f"REPLACE {pron} hair completely with the hairstyle of the SECOND image ({desc}), seen from the side in profile; "
                f"remove the old hair; keep the same dark brown hair colour; the face, head size, body, outfit, pose, size and position stay identical",
                ROOT / "wardrobe/hair" / f"{who}-h{n:02d}-side", take(front),
                "the same character with the new hairstyle in front view: copy the hairstyle and hair colour, not the pose")
        else:
            desc = table[n]
            stand = ROOT / "wardrobe/outfit" / f"{who}-o{n:02d}-00-stand"
            for p in poses:
                out = ROOT / "wardrobe/outfit" / f"{who}-o{n:02d}-{p}"
                change = (f"only {pron} clothes change to {desc}; the head, hair, face, skin colour, hands, "
                          f"held objects, pose, body proportions, size and position stay identical")
                if p == "00-stand":
                    run(ROOT / "poses" / f"{who}-{p}", change, out)
                else:
                    run(ROOT / "poses" / f"{who}-{p}", change + "; copy the clothes exactly from the SECOND image",
                        out, take(stand), "the same character already wearing the new clothes (standing front view): copy the clothes, not the pose")


if __name__ == "__main__":
    main()
