"""Tổng hợp results.json thành số liệu báo cáo.

    python summarize.py            # in số liệu máy đo + bảng rà soát sơ bộ
    python summarize.py --sheet    # tạo phiếu chấm trống cho gia sư (tutor_sheet.csv)
    python summarize.py --tutor    # bảng tỉ lệ từ phiếu gia sư đã điền
"""
import csv
import json
import statistics as st
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
data = json.loads((HERE / "results.json").read_text(encoding="utf-8"))
runs = data["runs"]
main = [r for r in runs if r["n"] == 5]
questions = [(r, i, q) for r in main for i, q in enumerate(r["questions"], 1)]

# USD cho 1 triệu token, giờ thấp điểm (cao điểm = x2)
HIT, MISS, OUT = 0.003, 0.15, 0.60
VND = 26_500


def tokens(r):
    u = r["rounds"]
    return {
        "in": sum(x["prompt_tokens"] for x in u),
        "hit": sum(x.get("prompt_cache_hit_tokens") or 0 for x in u),
        "out": sum(x["completion_tokens"] for x in u),
        "reason": sum((x.get("completion_tokens_details") or {}).get("reasoning_tokens") or 0 for x in u),
    }


def cost(t, cache=True):
    hit = t["hit"] if cache else 0
    return (hit * HIT + (t["in"] - hit) * MISS + t["out"] * OUT) / 1e6


def machine():
    for n in (5, 10):
        rs = [r for r in runs if r["n"] == n]
        ts = [tokens(r) for r in rs]
        mean = {k: st.mean(t[k] for t in ts) for k in ts[0]}
        secs = sorted(r["seconds"] for r in rs)
        c, nc = st.mean(cost(t) for t in ts), st.mean(cost(t, False) for t in ts)
        print(f"\n== {n} câu: {len(rs)} lượt, lỗi {sum('error' in r for r in rs)}, "
              f"đủ số câu {sum(len(r['questions']) == n for r in rs)}")
        print("  token TB:", {k: round(v) for k, v in mean.items()})
        print(f"  lượt gọi API TB: {st.mean(len(r['rounds']) for r in rs):.2f}")
        print(f"  giây: TB {st.mean(secs):.1f}, trung vị {st.median(secs):.1f}, "
              f"min {secs[0]}, max {secs[-1]}")
        print(f"  USD/lượt có cache {c:.6f} ({c*VND:.1f}đ), cao điểm {2*c*VND:.1f}đ; "
              f"không cache {nc:.6f} ({nc*VND:.1f}đ), cao điểm {2*nc*VND:.1f}đ")
    print("\nVị trí đáp án đúng:", sorted(Counter(q["correct"] for _, _, q in questions).items()))
    longest = sum(len(q["options"][q["correct"]]) == max(map(len, q["options"].values()))
                  for _, _, q in questions)
    print("Đáp án đúng là phương án dài nhất:", longest, "/", len(questions))
    print("Nhãn CEFR model tự gắn khớp yêu cầu:", sum(q["cefr"] == r["level"] for r, _, q in questions))
    print("Câu trùng nội dung:", len(questions) - len({q["content"] for _, _, q in questions}))


def table(rows):
    """rows: {(run, số câu): (verdict, level_fit)}; câu không có trong rows coi là Đạt/Đúng cấp."""
    print("\n| Cấp | Số câu | Đạt | Nên sửa | Phải sửa | Loại | Lệch cấp |")
    print("|---|---|---|---|---|---|---|")
    for level in ("A1", "A2", "B1", "B2", "C1", None):
        keys = [(r["run"], i) for r, i, _ in questions if level in (None, r["level"])]
        v = Counter(rows.get(k, ("Đạt", "Đúng cấp"))[0] for k in keys)
        off = sum(rows.get(k, ("Đạt", "Đúng cấp"))[1] != "Đúng cấp" for k in keys)
        print(f"| {level or 'Tổng'} | {len(keys)} | {v['Đạt']} | {v['Nên sửa']} | "
              f"{v['Phải sửa']} | {v['Loại']} | {off} |")


def read_csv(name):
    with open(HERE / name, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def sheet():
    path = HERE / "tutor_sheet.csv"
    if path.exists():
        sys.exit("tutor_sheet.csv đã tồn tại — không ghi đè (có thể đã có điểm chấm).")
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["run", "question", "level", "topic", "content", "A", "B", "C", "D",
                    "correct", "explanation", "verdict", "level_fit", "fix_seconds", "note"])
        for r, i, q in questions:
            o = q["options"]
            w.writerow([r["run"], i, r["level"], r["topic"], q["content"], o["A"], o["B"],
                        o["C"], o["D"], q["correct"], q["explanation"], "", "", "", ""])


if "--sheet" in sys.argv:
    sheet()
elif "--tutor" in sys.argv:
    filled = read_csv("tutor_sheet.csv")
    missing = sum(not (x["verdict"] and x["level_fit"]) for x in filled)
    if missing:
        sys.exit(f"Còn {missing} câu chưa chấm.")
    table({(x["run"], int(x["question"])): (x["verdict"], x["level_fit"]) for x in filled})
    fix = [float(x["fix_seconds"]) for x in filled if x["fix_seconds"]]
    if fix:
        print(f"Thời gian rà/sửa: tổng {sum(fix)/60:.1f} phút, TB {st.mean(fix):.0f} giây/câu")
else:
    machine()
    table({(x["run"], int(x["question"])): (x["verdict"], x["level_fit"])
           for x in read_csv("preliminary_review.csv")})
