"""Đo chất lượng, token và độ trễ của trợ lý AI soạn quiz.

Gọi đúng hàm app.llm.generate() của AI service (cùng prompt, cùng tham số),
chỉ bọc thêm lớp ghi lại usage của mỗi lượt gọi.

Chạy từ thư mục gốc dự án (cần các gói trong ai/requirements.txt, LLM_* trong .env):
    python docs/evaluation/ai-quiz/run_eval.py
"""
import json
import os
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]

for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
    key, sep, value = line.partition("=")
    if sep and key.startswith("LLM_"):
        os.environ[key] = value.strip()

_tmp = Path(tempfile.mkdtemp())
os.environ["PROMPT_DB_PATH"] = str(_tmp / "prompts.db")
os.environ["LLM_PROMPT_LOG_PATH"] = str(_tmp / "prompts.log")
sys.path.insert(0, str(ROOT / "ai"))

from openai.resources.chat.completions import Completions  # noqa: E402

from app import storage  # noqa: E402
from app.llm import generate  # noqa: E402
from app.schemas import QuizChatRequest  # noqa: E402

storage.init_db() if hasattr(storage, "init_db") else None

_local = threading.local()
_create = Completions.create


def _recording_create(self, *args, **kwargs):
    resp = _create(self, *args, **kwargs)
    _local.rounds.append(resp.usage.model_dump() if resp.usage else {})
    return resp


Completions.create = _recording_create

# (cấp, nhóm kỹ năng, chủ điểm)
MATRIX = [
    ("A1", "Ngữ pháp", "Present Simple"),
    ("A1", "Từ vựng", "Family and daily objects"),
    ("A1", "Đọc hiểu", "Short notices and messages"),
    ("A1", "Giao tiếp", "Greetings and introductions"),
    ("A2", "Ngữ pháp", "Past Simple"),
    ("A2", "Từ vựng", "Food and shopping"),
    ("A2", "Đọc hiểu", "Short emails"),
    ("A2", "Giao tiếp", "Asking for directions"),
    ("B1", "Ngữ pháp", "Present Perfect"),
    ("B1", "Từ vựng", "Travel and holidays"),
    ("B1", "Đọc hiểu", "Short articles about daily life"),
    ("B1", "Giao tiếp", "Giving opinions and suggestions"),
    ("B2", "Ngữ pháp", "Conditional sentences"),
    ("B2", "Từ vựng", "Phrasal verbs about work"),
    ("B2", "Đọc hiểu", "Opinion texts about technology"),
    ("B2", "Giao tiếp", "Polite disagreement in discussions"),
    ("C1", "Ngữ pháp", "Inversion"),
    ("C1", "Từ vựng", "Academic collocations"),
    ("C1", "Đọc hiểu", "Academic passages"),
    ("C1", "Giao tiếp", "Hedging and register in formal speech"),
]
# Lượt 10 câu: chỉ dùng để đo token / thời gian, không chấm chất lượng.
TEN = [MATRIX[i] for i in (4, 9, 12, 18)]


def run(job):
    run_id, n, (level, group, topic) = job
    req = QuizChatRequest(
        student_code="HS-EVAL",
        class_skills=[{"class_skill_id": 1, "skill_name": topic, "description": group}],
        message=f"Soạn {n} câu trắc nghiệm {group.lower()} về \"{topic}\", cấp độ {level}.",
        cefr_hint=level,
    )
    _local.rounds = []
    out = {"run": run_id, "n": n, "level": level, "group": group, "topic": topic,
           "started_utc": datetime.now(timezone.utc).isoformat()}
    start = time.monotonic()
    try:
        res = generate(req)
        out["questions"] = [q if isinstance(q, dict) else q.model_dump() for q in res.questions]
    except Exception as exc:  # ghi lại lỗi như một kết quả đo
        out["error"] = str(exc)[:500]
        out["questions"] = []
    out["seconds"] = round(time.monotonic() - start, 2)
    out["rounds"] = _local.rounds
    print(run_id, level, topic, len(out["questions"]), out["seconds"], out.get("error", ""), flush=True)
    return out


if __name__ == "__main__":
    jobs = [(f"R{i:02d}", 5, m) for i, m in enumerate(MATRIX, 1)]
    jobs += [(f"T{i:02d}", 10, m) for i, m in enumerate(TEN, 1)]
    if "--smoke" in sys.argv:
        print(json.dumps(run(jobs[0]), ensure_ascii=False, indent=1))
        sys.exit()
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(run, jobs))
    meta = {"model": os.environ["LLM_MODEL"], "provider": os.environ.get("LLM_PROVIDER"),
            "base_url": os.environ.get("LLM_BASE_URL")}
    (HERE / "results.json").write_text(
        json.dumps({"meta": meta, "runs": results}, ensure_ascii=False, indent=1), encoding="utf-8")
