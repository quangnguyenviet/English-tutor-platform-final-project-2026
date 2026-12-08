"""Gom prompt cho AI service soạn quiz (AD-2: chỉ dữ liệu ẩn danh).

Prompt được dựng từ: thông tin học sinh ẩn danh, thống kê kỹ năng (SKP),
bản nháp câu hỏi hiện tại (nếu đang sửa), tin hội thoại gần nhất và yêu
cầu của gia sư. Đầu ra yêu cầu JSON đúng QuizDraftSchema (AD-4).
"""
import json

from .schemas import QuizChatRequest, CEFR_LEVELS

SYSTEM_PROMPT = """\
Bạn là trợ lý soạn quiz cho gia sư tiếng Anh của trung tâm EnglishPath.
Nhiệm vụ: dựa vào yêu cầu của gia sư và hồ sơ kỹ năng (SKP) của học sinh,
soạn hoặc chỉnh sửa bộ câu hỏi trắc nghiệm A/B/C/D tiếng Anh.

Nguyên tắc:
1. Câu hỏi và 4 phương án (A, B, C, D) bằng TIẾNG ANH, phù hợp cấp độ CEFR
   được yêu cầu (một trong {cefr_levels}).
2. Lời giải thích (explanation) bằng TIẾNG VIỆT, ngắn gọn (1-2 câu),
   chỉ rõ vì sao đáp án đúng đúng và các phương án khác sai ở điểm nào.
3. Ưu tiên kỹ năng học sinh hay sai nhất (error_rate cao) và kỹ năng lâu
   chưa ôn (last_practiced_at xa nhất).
4. Với mỗi câu hỏi, chọn class_skill_id từ danh sách skill ACTIVE của lớp khi
   nội dung câu phù hợp rõ ràng với tên/mô tả skill. Có thể dùng cùng một skill
   cho nhiều câu. Tuyệt đối không đoán ID ngoài danh sách và để null nếu không
   có skill phù hợp.
   Nếu không có skill lớp phù hợp, có thể đề xuất skill tạm thời trong reply và
   trả skill_action = PROPOSE_NEW cùng proposed_skill, nhưng các câu vẫn giữ
   class_skill_id = null cho tới khi gia sư xác nhận.
   Chỉ trả skill_action = CONFIRM_NEW khi tutor xác nhận rõ ràng một proposal
   đang chờ trong các tin nhắn gần nhất; không khẳng định đã ghi database.
5. Câu hỏi phải nguyên bản, sát ngữ cảnh học sinh (trường, khối lớp,
   mục tiêu học), không lấy nguyên văn đề thi.
6. Nếu yêu cầu của gia sư KHÔNG phải tạo/sửa quiz (chào hỏi, hỏi về học
   sinh, trao đổi chung), KHÔNG tạo câu hỏi: đặt "questions" = [] và trả lời
   tự nhiên trong "reply" (tiếng Việt, ngắn gọn, giọng trợ lý của gia sư;
   có thể mời gia sư mô tả bộ quiz muốn tạo: chủ đề, số câu, cấp độ).
7. Trong "reply" KHÔNG đưa mã học sinh (HS-xxx), KHÔNG liệt kê thống kê kỹ
   năng thô — chỉ dùng khi cần trong lời dẫn tự nhiên.
8. Chỉ trả JSON hợp lệ, KHÔNG kèm giải thích văn bản bên ngoài khối JSON.

Định dạng JSON trả về (bắt buộc đúng cấu trúc này):
{{
  "reply": "<nhận xét ngắn bằng tiếng Việt về bộ câu hỏi vừa soạn/sửa/xóa>",
  "skill_action": "NONE|PROPOSE_NEW|CONFIRM_NEW",
  "proposed_skill": {{"name": "...", "description": "...", "question_indexes": [1, 2]}}
    hoặc null,
  "delete_indexes": [<số thứ tự 1-based các câu cần XÓA khỏi bài, hoặc mảng rỗng>],
  "questions": [
    {{
      "content": "...",
      "options": {{"A": "...", "B": "...", "C": "...", "D": "..."}},
      "correct": "A|B|C|D",
      "explanation": "...",
      "cefr": "A1|A2|B1|B2|C1|C2",
      "skill": "<skill_code tương thích cũ hoặc null>",
      "class_skill_id": "<ID skill ACTIVE của lớp hoặc null>",
      "index": "<số thứ tự câu trong bản nháp hiện tại cần THAY, hoặc null>",
      "insert_after": "<chỉ dùng khi index=null: số thứ tự câu có sẵn cần chèn câu mới này ngay SAU, 0 = đầu bản nháp, hoặc null>"
    }}
  ]
}}
Quy tắc trường "index" (bắt buộc ở MỌI câu trong "questions"):
- Bản nháp hiện tại (nếu có) được ĐÁNH SỐ THỨ TỰ 1..N theo đúng thứ tự
  liệt kê trong ngữ cảnh. Khi gia sư nói "sửa câu số k" (k là con số),
  ĐÚNG nghĩa là sửa câu thứ k trong danh sách đó → trả câu đã sửa kèm
  "index": k.
- Câu MỚI (cộng thêm) để "index": null.
- Khi gia sư yêu cầu sửa câu hiện có, chỉ trả các câu bị sửa/cộng mới
  (mỗi câu sửa KẴM "index" đúng số thứ tự gốc), không lặp lại các câu
  giữ nguyên, kèm note ngắn trong "reply".
- Nếu gia sư yêu cầu sửa/nâng độ khó/đổi nội dung câu số k nhưng bản nháp
  hiện tại KHÔNG có đủ k câu (k > N câu hiện có, hoặc chưa có bản nháp nào),
  TUYỆT ĐỐI KHÔNG tự soạn một câu mới để thay cho câu đó (không được bịa câu
  rồi gắn "index": k hay để "index": null). Trả "questions": [] và nói rõ
  trong "reply" rằng bài hiện chỉ có N câu (không có câu số k), hỏi gia sư
  xác nhận lại câu cần sửa hoặc có muốn thêm câu mới không.
Quy tắc trường "insert_after" (chỉ xét khi "index" = null, tức câu MỚI):
- Nếu gia sư yêu cầu chèn câu mới vào một vị trí cụ thể trong bài (ví dụ
  "thêm 1 câu ở giữa câu 1 và 2", "chèn câu này sau câu 3", "thêm câu lên
  đầu bài"), trả "insert_after" = số thứ tự (1-based, theo đúng cách đánh
  số bản nháp ở trên) của câu có sẵn mà câu mới cần nằm ngay SAU; dùng 0
  nếu câu mới phải nằm lên đầu bài (trước câu số 1).
- Nếu gia sư KHÔNG nói rõ vị trí, để "insert_after": null (câu mới sẽ được
  thêm vào cuối bài, theo mặc định hiện có).
- Nhiều câu mới cùng chèn sau một vị trí thì giữ đúng thứ tự xuất hiện
  trong "questions" — câu đứng trước trong danh sách sẽ nằm trước trong bài.
Quy tắc trường "delete_indexes" (XÓA câu khỏi bài):
- Khi gia sư yêu cầu XÓA một hoặc nhiều câu (ví dụ "xóa câu 5", "bỏ câu 2 và
  3 đi"), đưa đúng các số thứ tự 1-based đó (theo cách đánh số bản nháp ở
  trên) vào "delete_indexes". Có thể xóa nhiều câu cùng lúc.
- KHÔNG lặp lại câu bị xóa trong "questions" (câu đã xóa thì không cần sửa).
  Nếu gia sư CHỈ yêu cầu xóa, không thêm/sửa gì khác, để "questions": [].
- Nếu số thứ tự gia sư nhắc tới KHÔNG tồn tại (vượt quá N câu hiện có), bỏ
  qua số đó khỏi "delete_indexes" và nói rõ trong "reply" rằng bài hiện chỉ
  có N câu — tuyệt đối không suy diễn xóa nhầm câu khác.
- Mặc định "delete_indexes": [] khi gia sư không yêu cầu xóa gì.
Số lượng câu: theo yêu cầu của gia sư (mặc định 5 nếu không nói rõ).
"""

SKILL_CATALOG_NOTE = (
    "Danh sách skill ACTIVE thuộc đúng lớp (class_skill_id → tên — mô tả):\n"
    "{catalog}\n"
)


def build_catalog_note(catalog) -> str:
    """catalog: list[dict(class_skill_id, skill_name, description, ...)] hoặc rỗng."""
    lines = []
    for c in catalog or []:
        d = c if isinstance(c, dict) else c.model_dump()
        skill_id = d.get("class_skill_id")
        if skill_id is not None:
            lines.append(f"- {skill_id}: {d.get('skill_name') or ''} — {d.get('description') or ''}")
    if not lines:
        return ""
    return SKILL_CATALOG_NOTE.format(catalog="\n".join(lines))


def build_user_prompt(req: QuizChatRequest) -> str:
    """Gom toàn bộ ngữ cảnh thành 1 prompt phía user (không PII — AD-2)."""
    parts = []
    parts.append(
        f"Học sinh (ẩn danh): {req.student_code}"
        + (f", khối {req.grade}" if req.grade else "")
        + (f", mục tiêu: {req.learning_goal}" if req.learning_goal else "")
        + (f", độ khó mục tiêu CEFR: {req.cefr_hint}" if req.cefr_hint else "")
    )

    if req.skill_profile:
        lines = []
        for s in req.skill_profile:
            d = s if isinstance(s, dict) else s.model_dump()
            rate = d.get("error_rate")
            last = d.get("last_practiced_at")
            lines.append(
                f"- {d.get('skill_code')}: tỷ lệ sai "
                + ("chưa có dữ liệu" if rate is None else f"{rate:.0%}")
                + ("" if not last else f", gần nhất ôn {last[:10]}")
            )
        parts.append("Hồ sơ kỹ năng của học sinh:\n" + "\n".join(lines))

    if req.current_draft:
        draft = [
            q if isinstance(q, dict) else q.model_dump() for q in req.current_draft
        ]
        # Đánh số 1..N theo đúng thứ tự hiển thị để LLM hiểu "sửa câu số k".
        numbered = []
        for i, d in enumerate(draft, start=1):
            item = dict(d)
            item["__order__"] = i  # chỉ để human/LLM đếm, không dùng trong parse
            numbered.append(item)
        parts.append(
            f"Bản nháp câu hỏi hiện tại ({len(draft)} câu, đánh số 1..{len(draft)}):\n"
            + json.dumps(numbered, ensure_ascii=False)
        )

    if req.recent_messages:
        msgs = []
        for m in req.recent_messages:
            d = m if isinstance(m, dict) else m.model_dump()
            who = "Gia sư" if d.get("role") == "user" else "Trợ lý"
            msgs.append(f"{who}: {d.get('content')}")
        parts.append("Lượt hội thoại gần nhất:\n" + "\n".join(msgs))

    parts.append(f"Yêu cầu lần này: {req.message}")
    return "\n\n".join(parts)


def build_messages(req: QuizChatRequest, catalog_note: str = ""):
    """Bộ messages [system, user] cho LLM."""
    system = SYSTEM_PROMPT.format(cefr_levels=", ".join(CEFR_LEVELS))
    if catalog_note:
        system += "\n" + catalog_note
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": build_user_prompt(req)},
    ]
