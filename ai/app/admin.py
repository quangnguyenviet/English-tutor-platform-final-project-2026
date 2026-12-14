"""Trang admin riêng của AI service để sửa system prompt — không qua backend/frontend
nghiệp vụ. Bảo vệ bằng HTTP Basic Auth (ADMIN_UI_USER/ADMIN_UI_PASSWORD) vì trang này
lộ trực tiếp ra ngoài, không đi qua lớp JWT của backend.
"""
import os
import secrets

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from pydantic import BaseModel

from . import storage

router = APIRouter()
_security = HTTPBasic()


def _require_admin(credentials: HTTPBasicCredentials = Depends(_security)) -> None:
    expected_user = os.getenv("ADMIN_UI_USER", "")
    expected_password = os.getenv("ADMIN_UI_PASSWORD", "")
    ok_user = secrets.compare_digest(credentials.username, expected_user)
    ok_password = secrets.compare_digest(credentials.password, expected_password)
    if not (expected_user and expected_password and ok_user and ok_password):
        raise HTTPException(
            status_code=401,
            detail="Sai tài khoản/mật khẩu",
            headers={"WWW-Authenticate": "Basic"},
        )


class PromptPayload(BaseModel):
    content: str


_PAGE_HTML = """\
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>System prompt AI</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 960px; margin: 24px auto; padding: 0 16px; }
  h1 { font-size: 1.2rem; }
  textarea { width: 100%; height: 70vh; font-family: ui-monospace, monospace; font-size: 13px;
             box-sizing: border-box; padding: 10px; }
  button { padding: 8px 20px; font-size: 14px; cursor: pointer; margin-top: 10px; }
  #status { margin-left: 12px; font-size: 13px; color: #555; }
</style>
</head>
<body>
<h1>System prompt — trợ lý AI soạn quiz</h1>
<textarea id="content" spellcheck="false"></textarea>
<div>
  <button id="save">Lưu</button>
  <span id="status"></span>
</div>
<script>
  const textarea = document.getElementById("content");
  const status = document.getElementById("status");

  async function load() {
    const res = await fetch("/admin/api/prompt");
    const data = await res.json();
    textarea.value = data.content;
  }

  async function save() {
    status.textContent = "Đang lưu...";
    try {
      const res = await fetch("/admin/api/prompt", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: textarea.value }),
      });
      if (!res.ok) throw new Error(await res.text());
      status.textContent = "Đã lưu.";
    } catch (err) {
      status.textContent = "Lỗi: " + err.message;
    }
  }

  document.getElementById("save").addEventListener("click", save);
  load();
</script>
</body>
</html>
"""


@router.get("/admin/prompt", response_class=HTMLResponse)
def admin_prompt_page(_: None = Depends(_require_admin)) -> str:
    return _PAGE_HTML


@router.get("/admin/api/prompt")
def get_prompt(_: None = Depends(_require_admin)) -> dict:
    return {"content": storage.get_prompt()}


@router.put("/admin/api/prompt")
def update_prompt(payload: PromptPayload, _: None = Depends(_require_admin)) -> dict:
    storage.set_prompt(payload.content)
    return {"content": payload.content}
