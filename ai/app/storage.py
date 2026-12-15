"""Lưu system prompt bằng SQLite riêng của AI service (không đụng DB nghiệp vụ).

Chỉ 1 dòng đang hoạt động (id=1), không versioning — sửa là ghi đè. File DB
nằm ở PROMPT_DB_PATH (mount volume riêng trong docker-compose để không mất
khi container restart).
"""
import os
import sqlite3
import threading
from datetime import datetime, timezone

from .prompt import DEFAULT_SYSTEM_PROMPT

_DB_PATH = os.getenv("PROMPT_DB_PATH", "./data/prompt.db")
_lock = threading.Lock()


def _connect() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(_DB_PATH) or ".", exist_ok=True)
    return sqlite3.connect(_DB_PATH)


def _init_db() -> None:
    with _lock, _connect() as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS prompt_config ("
            "id INTEGER PRIMARY KEY CHECK (id = 1),"
            "content TEXT NOT NULL,"
            "updated_at TEXT NOT NULL"
            ")"
        )
        row = conn.execute("SELECT 1 FROM prompt_config WHERE id = 1").fetchone()
        if row is None:
            conn.execute(
                "INSERT INTO prompt_config (id, content, updated_at) VALUES (1, ?, ?)",
                (DEFAULT_SYSTEM_PROMPT, datetime.now(timezone.utc).isoformat()),
            )


_init_db()


def get_prompt() -> str:
    with _lock, _connect() as conn:
        row = conn.execute("SELECT content FROM prompt_config WHERE id = 1").fetchone()
        return row[0] if row else DEFAULT_SYSTEM_PROMPT


def set_prompt(content: str) -> None:
    with _lock, _connect() as conn:
        conn.execute(
            "UPDATE prompt_config SET content = ?, updated_at = ? WHERE id = 1",
            (content, datetime.now(timezone.utc).isoformat()),
        )
