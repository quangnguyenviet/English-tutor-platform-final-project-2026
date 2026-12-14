import json
import logging
import time
from datetime import datetime

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse

from . import admin
from .llm import LLMError, generate, generate_stream
from .schemas import QuizChatRequest, QuizChatResponse

log = logging.getLogger(__name__)

app = FastAPI(
    title="English Tutor AI Service",
    description="AI Service powered by Python & FastAPI for Quiz Generation and Validation",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin.router)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    log.warning("422 Validation error on %s: %s", request.url.path, exc.errors())
    return JSONResponse(status_code=422, content={"detail": exc.errors()})


@app.get("/")
def root():
    return {
        "message": "Welcome to English Tutor AI Service API",
        "docs": "/docs",
    }


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "ai-service",
        "timestamp": datetime.now().isoformat(),
    }


@app.post("/api/v1/ai/quiz/chat", response_model=QuizChatResponse)
def quiz_chat(req: QuizChatRequest) -> QuizChatResponse:
    """Một lượt hội thoại soạn/sửa quiz (AD-2, AD-4).

    Chỉ backend gọi (mạng nội bộ) — không phải endpoint công khai.
    LLM OpenAI-compatible (LLM_BASE_URL + LLM_API_KEY, bắt buộc cấu hình key).
    Lỗi LLM → 502 để backend map ``AI_SERVICE_UNAVAILABLE``.
    """
    start = time.monotonic()
    try:
        result = generate(req)
    except LLMError as exc:
        raise HTTPException(status_code=502, detail=f"LLM không khả dụng: {exc}") from exc
    log.info(
        "quiz/chat student=%s cefr=%s msgs=%d draft=%d out_q=%d elapsed=%.1fs",
        req.student_code,
        req.cefr_hint or "-",
        len(req.recent_messages),
        len(req.current_draft or []),
        len(result.questions),
        time.monotonic() - start,
    )
    return result


@app.post("/api/v1/ai/quiz/chat/stream")
def quiz_chat_stream(req: QuizChatRequest) -> StreamingResponse:
    """Stream SSE các sự kiện soạn/sửa quiz: status, reply_delta, done, error."""
    start = time.monotonic()

    def event_generator():
        try:
            for event_name, payload in generate_stream(req):
                if event_name == "done":
                    log.info(
                        "quiz/chat/stream student=%s cefr=%s out_q=%d elapsed=%.1fs",
                        req.student_code,
                        req.cefr_hint or "-",
                        len(payload.get("questions") or []),
                        time.monotonic() - start,
                    )
                yield f"event: {event_name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
        except LLMError as exc:
            yield f"event: error\ndata: {json.dumps({'message': str(exc)}, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
