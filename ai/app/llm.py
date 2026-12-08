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
from typing import Iterator

import requests

from .prompt import build_catalog_note, build_messages
from .schemas import DraftQuestion, QuizChatRequest, QuizChatResponse, SkillProposal

log = logging.getLogger(__name__)


def generate_openai(req: QuizChatRequest, catalog_note: str = "") -> QuizChatResponse:
    """Gọi OpenAI (LLM_MODEL), ép JSON ra QuizChatSchema. Lỗi → raise LLMError."""
    from openai import OpenAI

    base_url = os.environ.get("LLM_BASE_URL", "").strip() or None
    client = OpenAI(api_key=os.environ.get("LLM_API_KEY"), base_url=base_url)
    messages = build_messages(req, catalog_note)
    resp = client.chat.completions.create(
        model=os.environ.get("LLM_MODEL", "gpt-4o-mini"),
        messages=messages,
        temperature=0.4,
    )
    raw = resp.choices[0].message.content or ""

    # LLM có thể bọc JSON trong markdown fence — bóc ra rồi parse.
    text = raw.strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.startswith("json"):
            text = text[4:]
    payload = json.loads(text)

    questions = [DraftQuestion.model_validate(q) for q in payload.get("questions", [])]
    proposal = payload.get("proposed_skill")
    return QuizChatResponse(
        reply=payload.get("reply", "Đã soạn bộ câu hỏi theo yêu cầu."),
        questions=questions,
        skill_action=payload.get("skill_action", "NONE"),
        proposed_skill=SkillProposal.model_validate(proposal) if proposal else None,
        delete_indexes=payload.get("delete_indexes") or [],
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
    body = {
        "model": os.environ.get("LLM_MODEL", "claude-sonnet-5-5"),
        "max_tokens": 8192,
        "temperature": 0.4,
        "messages": build_messages(req, catalog_note),
    }
    resp = requests.post(
        base,
        json=body,
        headers={
            "x-api-key": os.environ.get("LLM_API_KEY"),
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
        timeout=120,
    )
    if resp.status_code >= 400:
        raise LLMError(f"LLM API {resp.status_code}: {resp.text[:300]}")
    data = resp.json()

    content = data.get("content") or []
    if isinstance(content, str):  # proxy biến thể: trả string thô
        raw = content
    else:
        raw = "".join(
            b.get("text", "") for b in content if isinstance(b, dict) and b.get("type") == "text"
        )
    return _parse_payload(raw)


def _parse_payload(raw: str) -> QuizChatResponse:
    """Ép chuỗi LLM ra JSON QuizDraftSchema (gỡ markdown fence nếu có)."""
    text = (raw or "").strip()
    if not text:
        raise LLMError("LLM trả về nội dung rỗng")
    if text.startswith("```"):
        text = text.strip("`")
        if text.startswith("json"):
            text = text[4:]
        text = text.strip()
    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace > first_brace:
        text = text[first_brace : last_brace + 1]
    payload = json.loads(text)
    questions = [DraftQuestion.model_validate(q) for q in payload.get("questions", [])]
    proposal = payload.get("proposed_skill")
    return QuizChatResponse(
        reply=payload.get("reply", "Đã soạn bộ câu hỏi theo yêu cầu."),
        questions=questions,
        skill_action=payload.get("skill_action", "NONE"),
        proposed_skill=SkillProposal.model_validate(proposal) if proposal else None,
        delete_indexes=payload.get("delete_indexes") or [],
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


def _iter_openai_chunks(req: QuizChatRequest, catalog_note: str) -> Iterator[str]:
    from openai import OpenAI

    base_url = os.environ.get("LLM_BASE_URL", "").strip() or None
    client = OpenAI(api_key=os.environ.get("LLM_API_KEY"), base_url=base_url)
    messages = build_messages(req, catalog_note)
    stream = client.chat.completions.create(
        model=os.environ.get("LLM_MODEL", "gpt-4o-mini"),
        messages=messages,
        temperature=0.4,
        stream=True,
    )
    for chunk in stream:
        choices = getattr(chunk, "choices", None) or []
        if not choices:
            continue
        delta = getattr(choices[0], "delta", None)
        content = getattr(delta, "content", None) if delta else None
        if content:
            yield content


def _iter_anthropic_chunks(req: QuizChatRequest, catalog_note: str) -> Iterator[str]:
    base = os.environ.get("LLM_BASE_URL", "").strip() or "https://api.anthropic.com"
    if not base.endswith("/v1/messages"):
        base = base.rstrip("/") + "/v1/messages"
    body = {
        "model": os.environ.get("LLM_MODEL", "claude-sonnet-5-5"),
        "max_tokens": 8192,
        "temperature": 0.4,
        "stream": True,
        "messages": build_messages(req, catalog_note),
    }
    with requests.post(
        base,
        json=body,
        headers={
            "x-api-key": os.environ.get("LLM_API_KEY"),
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
            "accept": "text/event-stream",
        },
        stream=True,
        timeout=120,
    ) as resp:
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
            extracted = ""
            if isinstance(content, str):
                extracted = content
            else:
                extracted = "".join(
                    b.get("text", "")
                    for b in content
                    if isinstance(b, dict) and b.get("type") == "text"
                )
            if extracted:
                yield extracted
            else:
                log.warning(
                    "Anthropic stream non-SSE rỗng (status=%s, content-type=%r, keys=%s, body=%r)",
                    resp.status_code,
                    ctype,
                    list(data.keys()) if isinstance(data, dict) else type(data).__name__,
                    raw_body[:400],
                )
            return

        resp.encoding = resp.encoding or "utf-8"
        sample_lines: list[str] = []
        yielded = False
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
            if evt.get("type") == "content_block_delta":
                delta = evt.get("delta") or {}
                if delta.get("type") == "text_delta" and delta.get("text"):
                    yielded = True
                    yield delta["text"]
                continue
            choices = evt.get("choices") or []
            if choices and isinstance(choices[0], dict):
                delta = choices[0].get("delta") or {}
                text = delta.get("content")
                if text:
                    yielded = True
                    yield text
        if not yielded:
            log.warning(
                "Anthropic SSE không có text_delta (status=%s, content-type=%r, sample_lines=%s)",
                resp.status_code,
                ctype,
                sample_lines,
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

    chunk_iter = (
        _iter_anthropic_chunks(req, catalog_note)
        if provider == "anthropic"
        else _iter_openai_chunks(req, catalog_note)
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
        if not raw_text:
            log.warning("LLM stream trả về rỗng (provider=%s), fallback sang non-stream.", provider)
            result = generate(req, catalog_note)
        else:
            result = _parse_payload(raw_text)
        if len(result.reply) > sent_reply_len:
            yield ("reply_delta", {"text": result.reply[sent_reply_len:]})
        yield ("done", result.model_dump())
    except LLMError as exc:
        yield ("error", {"message": str(exc)})
    except Exception as exc:
        log.warning("Stream LLM thất bại: %s", exc)
        yield ("error", {"message": str(exc)})
