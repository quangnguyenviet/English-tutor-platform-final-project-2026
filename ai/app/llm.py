"""Gọi LLM cho endpoint quiz/chat.

Hai provider (chọn bằng LLM_PROVIDER, mặc định "openai"), cùng dùng LLM_BASE_URL
và LLM_API_KEY:
- openai: OpenAI-compatible bằng SDK OpenAI (LLM_BASE_URL trống → api.openai.com),
  LLM_MODEL.
- anthropic: Messages API native bằng thư viện `requests` — dùng khi endpoint
  trả định dạng Anthropic native (append /v1/messages vào LLM_BASE_URL tự
  động; LLM_BASE_URL trống → api.anthropic.com).

Lỗi gọi/parse → raise LLMError (service map HTTP 502, backend map
AI_SERVICE_UNAVAILABLE).
"""
import json
import logging
import os
import re
from datetime import datetime, timezone
from typing import Iterator

import requests

from .prompt import build_catalog_note, build_messages
from .schemas import DraftQuestion, QuizChatRequest, QuizChatResponse, SkillProposal

log = logging.getLogger(__name__)

# File log full prompt (messages + model + tools) gửi lên LLM trước mỗi lượt
# gọi — phục vụ debug/audit, không ảnh hưởng luồng response. Đường dẫn theo
# cùng quy ước với PROMPT_DB_PATH (storage.py): mặc định trong ./data để
# mount volume riêng trong docker-compose, không mất khi redeploy.
_PROMPT_LOG_PATH = os.getenv("LLM_PROMPT_LOG_PATH", "./data/llm_prompts.log")


def _log_prompt(provider: str, round_no: int, model: str, messages: list, tools: list) -> None:
    """Ghi append 1 dòng JSON vào _PROMPT_LOG_PATH. Lỗi ghi log không được
    làm hỏng luồng gọi LLM chính."""
    try:
        os.makedirs(os.path.dirname(_PROMPT_LOG_PATH) or ".", exist_ok=True)
        entry = {
            "ts": datetime.now(timezone.utc).isoformat(),
            "provider": provider,
            "round": round_no,
            "model": model,
            "tools": tools,
            "messages": messages,
        }
        with open(_PROMPT_LOG_PATH, "a", encoding="utf-8") as f:
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    except Exception as exc:  # không được làm fail request chính vì lỗi log
        log.warning("Ghi llm prompt log thất bại: %s", exc)


PROPOSE_SKILL_TOOL_NAME = "propose_class_skill"

_PROPOSE_SKILL_DESCRIPTION = (
    "Đề xuất thêm một kỹ năng (skill) mới cho lớp khi KHÔNG có skill ACTIVE nào"
    " trong danh sách đã cung cấp phù hợp với câu hỏi đang soạn hoặc với yêu cầu"
    " của gia sư. Gọi tool này thay cho việc tự nhận là đã tạo — việc tạo thật"
    " chỉ xảy ra sau khi gia sư xác nhận trên giao diện."
)
_PROPOSE_SKILL_PARAMETERS = {
    "type": "object",
    "properties": {
        "name": {"type": "string", "description": "Tên kỹ năng ngắn gọn."},
        "description": {
            "type": "string",
            "description": "Mô tả ngắn, học sinh/phụ huynh có thể nhìn thấy được.",
        },
    },
    "required": ["name"],
}

# Tool cho OpenAI-compatible chat.completions (function calling).
OPENAI_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": PROPOSE_SKILL_TOOL_NAME,
            "description": _PROPOSE_SKILL_DESCRIPTION,
            "parameters": _PROPOSE_SKILL_PARAMETERS,
        },
    }
]

# Tool cho Anthropic Messages API (tool use).
ANTHROPIC_TOOLS = [
    {
        "name": PROPOSE_SKILL_TOOL_NAME,
        "description": _PROPOSE_SKILL_DESCRIPTION,
        "input_schema": _PROPOSE_SKILL_PARAMETERS,
    }
]

# Khi model chỉ trả tool_call (content rỗng) — hành vi mặc định của function
# calling, KHÔNG viết đồng thời text + tool_call trong một message — gửi lại
# tool-result này để xin model tiếp tục trả JSON đầy đủ ở lượt kế tiếp, thay
# vì chốt luôn với questions rỗng.
_TOOL_RESULT_CONTINUE_MSG = (
    "Đã ghi nhận đề xuất skill. Tiếp tục trả lời ĐẦY ĐỦ bằng JSON (reply,"
    " delete_indexes, questions) cho đúng yêu cầu ban đầu của gia sư — KHÔNG"
    " gọi lại tool propose_class_skill nữa trừ khi cần đề xuất một skill KHÁC."
)

# Vòng lặp tool-calling kiểu agent: model có thể gọi tool rồi tiếp tục gọi
# tool khác ở lượt sau trước khi trả JSON cuối — chặn số lượt để tránh loop
# vô hạn; vượt quá thì báo lỗi rõ ràng (không trả dữ liệu mẫu/giả).
MAX_TOOL_ROUNDS = 4


def _parse_propose_skill_args(args):
    """args: JSON string (OpenAI) hoặc dict đã parse (Anthropic input)."""
    if isinstance(args, str):
        try:
            data = json.loads(args) if args.strip() else {}
        except json.JSONDecodeError:
            return None
    elif isinstance(args, dict):
        data = args
    else:
        return None
    if not data.get("name"):
        return None
    return SkillProposal.model_validate(
        {
            "name": data.get("name"),
            "description": data.get("description"),
        }
    )


def _extract_propose_skill_call(tool_calls: list):
    """tool_calls: list[{"name": str, "arguments": str|dict}] đã gom từ provider."""
    for call in tool_calls or []:
        if call.get("name") == PROPOSE_SKILL_TOOL_NAME:
            proposal = _parse_propose_skill_args(call.get("arguments"))
            if proposal:
                return proposal
    return None


def _extract_json_object(raw: str) -> dict:
    """Bóc JSON object khỏi nội dung trả lời (gỡ markdown fence nếu có)."""
    text = (raw or "").strip()
    if not text:
        return {}
    if text.startswith("```"):
        text = text.strip("`")
        if text.startswith("json"):
            text = text[4:]
        text = text.strip()
    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace > first_brace:
        text = text[first_brace : last_brace + 1]
    return json.loads(text)


def _find_existing_skill_id(name: str, class_skills: list) -> int | None:
    """So khớp tên skill (không phân biệt hoa/thường, khoảng trắng đầu/cuối)
    với danh sách skill ACTIVE của lớp. Đây là bước kiểm định bắt buộc ở tầng
    code — không giao cho LLM tự nhớ "đừng đề xuất trùng", vì đó là một phép
    so khớp dữ liệu xác định, LLM chỉ làm giảm độ tin cậy khi phải tự nhớ quy
    tắc kiểm soát luồng qua prompt."""
    key = (name or "").strip().casefold()
    if not key:
        return None
    for c in class_skills or []:
        d = c if isinstance(c, dict) else c.model_dump()
        if (d.get("skill_name") or "").strip().casefold() == key:
            return d.get("class_skill_id")
    return None


def _build_chat_response(
    raw_content: str, tool_calls: list, class_skills: list | None = None
) -> QuizChatResponse:
    """Gộp nội dung JSON (reply/questions/delete_indexes) với tool call đề xuất
    skill (nếu có) thành QuizChatResponse. Tool call là nguồn đáng tin cậy duy
    nhất cho skill_action — không còn đọc skill_action/proposed_skill nhúng
    trong JSON nội dung (model hay bỏ sót khi chỉ dựa vào hướng dẫn bằng lời).

    Nếu tên skill được đề xuất trùng (không phân biệt hoa/thường) với một
    skill ACTIVE đã có trong catalog, KHÔNG coi là PROPOSE_NEW — tự gắn thẳng
    class_skill_id đã có vào các câu được chỉ ra, bất kể model có tuân thủ
    đúng hướng dẫn "đừng đề xuất trùng" hay không.
    """
    proposal = _extract_propose_skill_call(tool_calls)

    text = (raw_content or "").strip()
    if not text and not proposal:
        raise LLMError("LLM trả về nội dung rỗng")

    payload = _extract_json_object(text) if text else {}
    questions = [DraftQuestion.model_validate(q) for q in payload.get("questions", [])]
    delete_indexes = payload.get("delete_indexes") or []
    reply = payload.get("reply")

    existing_id = _find_existing_skill_id(proposal.name, class_skills) if proposal else None
    if proposal and existing_id is not None:
        for q in questions:
            if q.class_skill_id is None:
                q.class_skill_id = existing_id
        if not reply:
            reply = "Đã soạn bộ câu hỏi theo yêu cầu."
        return QuizChatResponse(
            reply=reply,
            questions=questions,
            skill_action="NONE",
            proposed_skill=None,
            delete_indexes=delete_indexes,
        )

    if not reply:
        reply = (
            f"Lớp chưa theo dõi kỹ năng “{proposal.name}”. Mình đã chuẩn bị đề"
            " xuất thêm kỹ năng này — bạn xem và xác nhận ngay bên dưới."
            if proposal
            else "Đã soạn bộ câu hỏi theo yêu cầu."
        )

    return QuizChatResponse(
        reply=reply,
        questions=questions,
        skill_action="PROPOSE_NEW" if proposal else "NONE",
        proposed_skill=proposal,
        delete_indexes=delete_indexes,
    )


def _openai_followup_messages(messages: list, msg, tool_calls: list) -> list:
    """Nối thêm assistant tool_calls + tool-result để xin model trả JSON đầy
    đủ ở lượt kế tiếp (xem _TOOL_RESULT_CONTINUE_MSG)."""
    assistant_tool_calls = [
        {
            "id": tc["id"],
            "type": "function",
            "function": {"name": tc["name"], "arguments": tc["arguments"] or "{}"},
        }
        for tc in tool_calls
    ]
    return (
        messages
        + [{"role": "assistant", "content": msg.content, "tool_calls": assistant_tool_calls}]
        + [
            {"role": "tool", "tool_call_id": tc["id"], "content": _TOOL_RESULT_CONTINUE_MSG}
            for tc in tool_calls
        ]
    )


def generate_openai(req: QuizChatRequest, catalog_note: str = "") -> QuizChatResponse:
    """Gọi OpenAI (LLM_MODEL): nội dung JSON (reply/questions) + tool call đề
    xuất skill (nếu cần). Lỗi → raise LLMError.

    Vòng lặp tool-calling kiểu agent (xem MAX_TOOL_ROUNDS): mỗi lượt model có
    thể gọi tool, nhận lại tool-result (_TOOL_RESULT_CONTINUE_MSG) rồi tiếp
    tục; chỉ dừng khi model trả content thật (JSON đầy đủ) — không chốt sớm
    với content rỗng như trước (mất bộ câu hỏi khi model chỉ gọi tool)."""
    from openai import OpenAI

    base_url = os.environ.get("LLM_BASE_URL", "").strip() or None
    client = OpenAI(api_key=os.environ.get("LLM_API_KEY"), base_url=base_url)
    model = os.environ.get("LLM_MODEL", "gpt-4o-mini")
    messages = build_messages(req, catalog_note)
    collected_tool_calls: list = []
    for round_no in range(MAX_TOOL_ROUNDS):
        _log_prompt("openai", round_no, model, messages, OPENAI_TOOLS)
        resp = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.4,
            tools=OPENAI_TOOLS,
        )
        msg = resp.choices[0].message
        tool_calls = [
            {"id": tc.id, "name": tc.function.name, "arguments": tc.function.arguments}
            for tc in (msg.tool_calls or [])
        ]
        collected_tool_calls.extend(tool_calls)
        if (msg.content or "").strip():
            return _build_chat_response(msg.content, collected_tool_calls, req.class_skills)
        if not tool_calls:
            raise LLMError("LLM trả về nội dung rỗng")
        messages = _openai_followup_messages(messages, msg, tool_calls)
    raise LLMError(
        f"LLM liên tục gọi tool đề xuất skill mà không soạn câu hỏi sau {MAX_TOOL_ROUNDS} lượt."
    )


def generate_anthropic(req: QuizChatRequest, catalog_note: str = "") -> QuizChatResponse:
    """Gọi Messages API native (Anthropic hoặc proxy trả định dạng native).

    Endpoint lấy từ LLM_BASE_URL (vd https://api.anthropic.com) — tự
    append /v1/messages nếu thiếu, xác thực bằng LLM_API_KEY (header
    x-api-key). Content trả về dạng mảng block — chỉ lấy block type=text
    (bỏ block thinking). Lỗi → raise LLMError.
    """
    base = os.environ.get("LLM_BASE_URL", "").strip()
    if not base:
        base = "https://api.anthropic.com"
    if not base.endswith("/v1/messages"):
        base = base.rstrip("/") + "/v1/messages"
    headers = {
        "x-api-key": os.environ.get("LLM_API_KEY"),
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }
    messages = build_messages(req, catalog_note)
    collected_tool_calls: list = []
    # Vòng lặp tool-calling kiểu agent — xem docstring generate_openai/MAX_TOOL_ROUNDS.
    for round_no in range(MAX_TOOL_ROUNDS):
        model = os.environ.get("LLM_MODEL", "claude-sonnet-5-5")
        body = {
            "model": model,
            "max_tokens": 8192,
            "temperature": 0.4,
            "tools": ANTHROPIC_TOOLS,
            "messages": messages,
        }
        _log_prompt("anthropic", round_no, model, messages, ANTHROPIC_TOOLS)
        resp = requests.post(base, json=body, headers=headers, timeout=120)
        if resp.status_code >= 400:
            raise LLMError(f"LLM API {resp.status_code}: {resp.text[:300]}")
        data = resp.json()

        content = data.get("content") or []
        if isinstance(content, str):  # proxy biến thể: trả string thô
            return _build_chat_response(content, collected_tool_calls, req.class_skills)

        text_parts = []
        tool_calls = []
        for b in content:
            if not isinstance(b, dict):
                continue
            if b.get("type") == "text":
                text_parts.append(b.get("text", ""))
            elif b.get("type") == "tool_use":
                tool_calls.append(
                    {"id": b.get("id"), "name": b.get("name"), "arguments": b.get("input") or {}}
                )
        text = "".join(text_parts)
        collected_tool_calls.extend(tool_calls)
        if text.strip():
            return _build_chat_response(text, collected_tool_calls, req.class_skills)
        if not tool_calls:
            raise LLMError("LLM trả về nội dung rỗng")
        messages = messages + [
            {"role": "assistant", "content": content},
            {
                "role": "user",
                "content": [
                    {
                        "type": "tool_result",
                        "tool_use_id": tc["id"],
                        "content": _TOOL_RESULT_CONTINUE_MSG,
                    }
                    for tc in tool_calls
                ],
            },
        ]
    raise LLMError(
        f"LLM liên tục gọi tool đề xuất skill mà không soạn câu hỏi sau {MAX_TOOL_ROUNDS} lượt."
    )


class LLMError(RuntimeError):
    """LLM không khả dụng (thiếu key, gọi API thất bại...) — backend map AI_SERVICE_UNAVAILABLE."""


def generate(req: QuizChatRequest, catalog_note: str = "") -> QuizChatResponse:
    """Điểm vào: gọi LLM thật theo LLM_PROVIDER; lỗi cấu hình → LLMError."""
    provider = os.environ.get("LLM_PROVIDER", "openai").strip().lower() or "openai"
    if not os.environ.get("LLM_API_KEY", "").strip():
        raise LLMError("LLM_API_KEY chưa được cấu hình")
    if provider not in {"openai", "anthropic"}:
        raise LLMError(
            f"LLM_PROVIDER không hợp lệ: {provider!r} (cho phép: openai, anthropic)"
        )

    if not catalog_note:
        catalog_note = build_catalog_note(req.class_skills)

    if provider == "anthropic":
        runner = generate_anthropic
    elif provider == "openai":
        runner = generate_openai
    else:
        raise LLMError(f"LLM_PROVIDER không hợp lệ: {provider!r} (cho phép: openai, anthropic)")

    try:
        return runner(req, catalog_note)
    except LLMError:
        raise
    except Exception as exc:  # lỗi API/parse → để service quyết định response 502
        log.warning("Gọi LLM thất bại: %s", exc)
        raise LLMError(str(exc)) from exc


_REPLY_KEY_RE = re.compile(r'"reply"\s*:\s*"')
_QUESTIONS_KEY_RE = re.compile(r'"questions"\s*:\s*\[')


def _extract_partial_json_string_field(raw: str, pattern: re.Pattern[str] = _REPLY_KEY_RE) -> str | None:
    """Trích xuất giá trị chuỗi đang stream dở của trường JSON (mặc định 'reply')."""
    match = pattern.search(raw)
    if not match:
        return None
    i = match.end()
    n = len(raw)
    out: list[str] = []
    while i < n:
        ch = raw[i]
        if ch == '"':
            break
        if ch == "\\":
            if i + 1 >= n:
                break
            nxt = raw[i + 1]
            if nxt in ('"', "\\", "/"):
                out.append(nxt)
                i += 2
            elif nxt == "n":
                out.append("\n")
                i += 2
            elif nxt == "r":
                out.append("\r")
                i += 2
            elif nxt == "t":
                out.append("\t")
                i += 2
            elif nxt == "b":
                out.append("\b")
                i += 2
            elif nxt == "f":
                out.append("\f")
                i += 2
            elif nxt == "u":
                if i + 6 > n:
                    break
                hex_part = raw[i + 2 : i + 6]
                try:
                    out.append(chr(int(hex_part, 16)))
                    i += 6
                except ValueError:
                    break
            else:
                out.append(nxt)
                i += 2
        else:
            out.append(ch)
            i += 1
    return "".join(out)


def _count_started_questions(raw: str) -> int:
    """Đếm số câu hỏi đã bắt đầu sinh trong mảng "questions"."""
    m = _QUESTIONS_KEY_RE.search(raw)
    if not m:
        return 0
    return len(re.findall(r'"content"\s*:', raw[m.end() :]))


def _iter_openai_chunks(
    req: QuizChatRequest, catalog_note: str, tool_calls_sink: list
) -> Iterator[str]:
    """Yield nội dung text của reply theo từng đoạn; tool call (nếu model gọi
    propose_class_skill) được gom vào tool_calls_sink, không yield ra ngoài.

    Vòng lặp tool-calling kiểu agent (xem MAX_TOOL_ROUNDS) — xem docstring
    generate_openai cho lý do không chốt sớm khi content rỗng."""
    from openai import OpenAI

    base_url = os.environ.get("LLM_BASE_URL", "").strip() or None
    client = OpenAI(api_key=os.environ.get("LLM_API_KEY"), base_url=base_url)
    model = os.environ.get("LLM_MODEL", "gpt-4o-mini")
    messages = build_messages(req, catalog_note)

    for round_no in range(MAX_TOOL_ROUNDS):
        _log_prompt("openai", round_no, model, messages, OPENAI_TOOLS)
        stream = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.4,
            tools=OPENAI_TOOLS,
            stream=True,
        )
        acc: dict = {}
        text_yielded = False
        for chunk in stream:
            choices = getattr(chunk, "choices", None) or []
            if not choices:
                continue
            delta = getattr(choices[0], "delta", None)
            if delta is None:
                continue
            content = getattr(delta, "content", None)
            if content:
                text_yielded = True
                yield content
            for tc in getattr(delta, "tool_calls", None) or []:
                idx = getattr(tc, "index", 0)
                entry = acc.setdefault(idx, {"id": None, "name": None, "arguments": ""})
                if getattr(tc, "id", None):
                    entry["id"] = tc.id
                fn = getattr(tc, "function", None)
                if fn is not None:
                    if getattr(fn, "name", None):
                        entry["name"] = fn.name
                    if getattr(fn, "arguments", None):
                        entry["arguments"] += fn.arguments
        round_tool_calls = [entry for entry in acc.values() if entry["name"]]
        if text_yielded:
            tool_calls_sink.extend(round_tool_calls)
            return
        if not round_tool_calls:
            return  # hoàn toàn rỗng — generate_stream sẽ raise khi raw_text rỗng
        tool_calls_sink.extend(round_tool_calls)
        fake_msg = type("_Msg", (), {"content": None})()
        messages = _openai_followup_messages(messages, fake_msg, round_tool_calls)

    raise LLMError(
        f"LLM liên tục gọi tool đề xuất skill mà không soạn câu hỏi sau {MAX_TOOL_ROUNDS} lượt."
    )


def _iter_anthropic_chunks(
    req: QuizChatRequest, catalog_note: str, tool_calls_sink: list
) -> Iterator[str]:
    """Yield text delta của reply; tool_use (propose_class_skill) gom vào
    tool_calls_sink thay vì yield ra ngoài (xem _iter_openai_chunks).

    Vòng lặp tool-calling kiểu agent (xem MAX_TOOL_ROUNDS) — mỗi lượt stream
    lại từ đầu với lịch sử đã nối thêm assistant tool_use + tool_result; chỉ
    dừng khi một lượt có text_delta thật, tránh chốt sớm với content rỗng."""
    base = os.environ.get("LLM_BASE_URL", "").strip() or "https://api.anthropic.com"
    if not base.endswith("/v1/messages"):
        base = base.rstrip("/") + "/v1/messages"
    headers = {
        "x-api-key": os.environ.get("LLM_API_KEY"),
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
        "accept": "text/event-stream",
    }
    messages = build_messages(req, catalog_note)

    for round_no in range(MAX_TOOL_ROUNDS):
        model = os.environ.get("LLM_MODEL", "claude-sonnet-5-5")
        body = {
            "model": model,
            "max_tokens": 8192,
            "temperature": 0.4,
            "tools": ANTHROPIC_TOOLS,
            "stream": True,
            "messages": messages,
        }
        _log_prompt("anthropic", round_no, model, messages, ANTHROPIC_TOOLS)
        round_tool_calls: list = []
        # Block của assistant (text + tool_use) để nối lại khi cần follow-up.
        round_content_blocks: list = []
        text_yielded = False

        with requests.post(base, json=body, headers=headers, stream=True, timeout=120) as resp:
            if resp.status_code >= 400:
                raise LLMError(f"LLM API {resp.status_code}: {resp.text[:300]}")
            ctype = (resp.headers.get("content-type") or "").lower()
            if "text/event-stream" not in ctype:
                raw_body = resp.text
                try:
                    data = resp.json()
                except Exception:
                    log.warning(
                        "Anthropic stream non-SSE không parse được JSON (status=%s, content-type=%r, body=%r)",
                        resp.status_code,
                        ctype,
                        raw_body[:400],
                    )
                    return
                content = data.get("content") or []
                if isinstance(content, str):
                    if content:
                        text_yielded = True
                        yield content
                else:
                    extracted = "".join(
                        b.get("text", "")
                        for b in content
                        if isinstance(b, dict) and b.get("type") == "text"
                    )
                    for b in content:
                        if isinstance(b, dict) and b.get("type") == "tool_use":
                            round_tool_calls.append(
                                {
                                    "id": b.get("id"),
                                    "name": b.get("name"),
                                    "arguments": b.get("input") or {},
                                }
                            )
                    round_content_blocks = content
                    if extracted:
                        text_yielded = True
                        yield extracted
                if not text_yielded and not round_tool_calls:
                    log.warning(
                        "Anthropic stream non-SSE rỗng (status=%s, content-type=%r, keys=%s, body=%r)",
                        resp.status_code,
                        ctype,
                        list(data.keys()) if isinstance(data, dict) else type(data).__name__,
                        raw_body[:400],
                    )
            else:
                resp.encoding = resp.encoding or "utf-8"
                sample_lines: list[str] = []
                block_name: dict = {}
                block_args: dict = {}
                block_id: dict = {}
                for raw_line in resp.iter_lines(decode_unicode=True):
                    if raw_line and len(sample_lines) < 5:
                        sample_lines.append(raw_line[:300])
                    if not raw_line or not raw_line.startswith("data:"):
                        continue
                    data_str = raw_line[5:].strip()
                    if data_str == "[DONE]":
                        break
                    try:
                        evt = json.loads(data_str)
                    except json.JSONDecodeError:
                        continue
                    if evt.get("type") == "error":
                        raise LLMError(f"LLM stream error: {evt.get('error') or evt}")
                    if evt.get("type") == "content_block_start":
                        idx = evt.get("index")
                        block = evt.get("content_block") or {}
                        if block.get("type") == "tool_use":
                            block_name[idx] = block.get("name")
                            block_id[idx] = block.get("id")
                            block_args[idx] = ""
                        continue
                    if evt.get("type") == "content_block_delta":
                        idx = evt.get("index")
                        delta = evt.get("delta") or {}
                        if delta.get("type") == "text_delta" and delta.get("text"):
                            text_yielded = True
                            yield delta["text"]
                        elif (
                            delta.get("type") == "input_json_delta"
                            and delta.get("partial_json") is not None
                        ):
                            block_args[idx] = block_args.get(idx, "") + delta["partial_json"]
                        continue
                    if evt.get("type") == "content_block_stop":
                        idx = evt.get("index")
                        if block_name.get(idx):
                            args_str = block_args.get(idx, "")
                            try:
                                input_obj = json.loads(args_str) if args_str.strip() else {}
                            except json.JSONDecodeError:
                                input_obj = {}
                            round_tool_calls.append(
                                {
                                    "id": block_id.get(idx),
                                    "name": block_name[idx],
                                    "arguments": args_str,
                                }
                            )
                            round_content_blocks.append(
                                {
                                    "type": "tool_use",
                                    "id": block_id.get(idx),
                                    "name": block_name[idx],
                                    "input": input_obj,
                                }
                            )
                        continue
                    choices = evt.get("choices") or []
                    if choices and isinstance(choices[0], dict):
                        delta = choices[0].get("delta") or {}
                        text = delta.get("content")
                        if text:
                            text_yielded = True
                            yield text
                if not text_yielded and not round_tool_calls:
                    log.warning(
                        "Anthropic SSE không có text_delta (status=%s, content-type=%r, sample_lines=%s)",
                        resp.status_code,
                        ctype,
                        sample_lines,
                    )

        if text_yielded:
            tool_calls_sink.extend(round_tool_calls)
            return
        if not round_tool_calls:
            return  # hoàn toàn rỗng — generate_stream sẽ raise khi raw_text rỗng
        tool_calls_sink.extend(round_tool_calls)
        messages = messages + [
            {"role": "assistant", "content": round_content_blocks},
            {
                "role": "user",
                "content": [
                    {
                        "type": "tool_result",
                        "tool_use_id": tc.get("id"),
                        "content": _TOOL_RESULT_CONTINUE_MSG,
                    }
                    for tc in round_tool_calls
                ],
            },
        ]

    raise LLMError(
        f"LLM liên tục gọi tool đề xuất skill mà không soạn câu hỏi sau {MAX_TOOL_ROUNDS} lượt."
    )


def generate_stream(
    req: QuizChatRequest, catalog_note: str = ""
) -> Iterator[tuple[str, dict]]:
    """Stream từng sự kiện (event_name, payload_dict) khi gọi LLM."""
    provider = os.environ.get("LLM_PROVIDER", "openai").strip().lower() or "openai"
    if not os.environ.get("LLM_API_KEY", "").strip():
        raise LLMError("LLM_API_KEY chưa được cấu hình")
    if provider not in {"openai", "anthropic"}:
        raise LLMError(
            f"LLM_PROVIDER không hợp lệ: {provider!r} (cho phép: openai, anthropic)"
        )

    if not catalog_note:
        catalog_note = build_catalog_note(req.class_skills)

    tool_calls: list = []
    chunk_iter = (
        _iter_anthropic_chunks(req, catalog_note, tool_calls)
        if provider == "anthropic"
        else _iter_openai_chunks(req, catalog_note, tool_calls)
    )

    yield ("status", {"stage": "generating", "message": "AI đang phân tích và phản hồi..."})

    raw_parts: list[str] = []
    sent_reply_len = 0
    last_question_count = 0

    try:
        for chunk in chunk_iter:
            raw_parts.append(chunk)
            raw = "".join(raw_parts)

            partial_reply = _extract_partial_json_string_field(raw)
            if partial_reply is not None and len(partial_reply) > sent_reply_len:
                delta_text = partial_reply[sent_reply_len:]
                sent_reply_len = len(partial_reply)
                yield ("reply_delta", {"text": delta_text})

            q_count = _count_started_questions(raw)
            if q_count > last_question_count:
                last_question_count = q_count
                yield (
                    "status",
                    {
                        "stage": "questions",
                        "count": q_count,
                        "message": f"Đang soạn câu {q_count}...",
                    },
                )

        raw_text = "".join(raw_parts).strip()
        if not raw_text and not tool_calls:
            log.warning("LLM stream trả về rỗng (provider=%s), fallback sang non-stream.", provider)
            result = generate(req, catalog_note)
        else:
            result = _build_chat_response(raw_text, tool_calls, req.class_skills)
        if len(result.reply) > sent_reply_len:
            yield ("reply_delta", {"text": result.reply[sent_reply_len:]})
        yield ("done", result.model_dump())
    except LLMError as exc:
        yield ("error", {"message": str(exc)})
    except Exception as exc:
        log.warning("Stream LLM thất bại: %s", exc)
        yield ("error", {"message": str(exc)})
