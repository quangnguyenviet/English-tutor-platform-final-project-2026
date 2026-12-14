"""Schema Pydantic cho endpoint /api/v1/ai/quiz/chat (AD-2, AD-4).

Không nhận dữ liệu định danh học sinh (AD-2): chỉ mã ẩn danh, cấp độ,
mục tiêu học và thống kê kỹ năng đã gom sẵn phía backend.
"""
from typing import Literal, Optional

from pydantic import BaseModel, Field

CEFR_LEVELS = ("A1", "A2", "B1", "B2", "C1", "C2")
ANSWER_LETTERS = ("A", "B", "C", "D")


class SkillStat(BaseModel):
    """Một dòng skill trong hồ sơ hoặc danh sách skill của lớp."""

    skill_code: Optional[str] = None
    class_skill_id: Optional[int] = None
    skill_name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    error_rate: Optional[float] = Field(
        default=None, description="Tỷ lệ sai (0..1). NULL nếu chưa có dữ liệu."
    )
    last_practiced_at: Optional[str] = Field(
        default=None, description="ISO-8601, NULL nếu chưa ôn."
    )


class RecentMessage(BaseModel):
    """Tin hội thoại gần nhất do frontend gửi kèm (chat stateless — không lưu phía AI service)."""

    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class SkillProposal(BaseModel):
    """Đề xuất skill chỉ tồn tại trong phiên chat, chưa ghi database."""

    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=2000)
    question_indexes: list[int] = Field(default_factory=list, description="Các câu 1-based cần gắn sau khi tutor xác nhận")


class DraftQuestion(BaseModel):
    """Câu hỏi AI với skill class đã chọn, hoặc null nếu không phù hợp."""

    content: str = Field(description="Nội dung câu hỏi tiếng Anh.")
    options: dict = Field(
        description="Bốn phương án: {'A': ..., 'B': ..., 'C': ..., 'D': ...}."
    )
    correct: Literal["A", "B", "C", "D"] = Field(description="Chữ cái đáp án đúng.")
    explanation: str = Field(description="Lời giải thích ngắn bằng tiếng Việt.")
    cefr: Literal["A1", "A2", "B1", "B2", "C1", "C2"]
    skill: Optional[str] = Field(
        default=None, description="Mã tương thích cũ; không dùng cho skill class mới."
    )
    class_skill_id: Optional[int] = Field(
        default=None,
        description="ID skill ACTIVE thuộc class từ danh sách được cung cấp; null nếu không phù hợp.",
    )
    index: Optional[int] = Field(
        default=None,
        ge=1,
        description="Vị trí (1-based) trong bản nháp hiện tại cần THAY, nếu câu này"
        " sửa một câu có sẵn; null nếu là câu mới.",
    )
    insert_after: Optional[int] = Field(
        default=None,
        ge=0,
        description="Chỉ áp dụng khi index = null (câu mới): vị trí (1-based) câu"
        " có sẵn trong bản nháp mà câu mới này cần chèn ngay SAU; 0 = chèn lên"
        " đầu bản nháp; null = không yêu cầu vị trí cụ thể (thêm vào cuối).",
    )


class QuizChatRequest(BaseModel):
    """Đầu vào của 1 lượt hội thoại soạn/sửa quiz (AD-2: không PII)."""

    student_code: str = Field(
        description="Mã ẩn danh học sinh (vd HS-1024), KHÔNG phải tên/SĐT."
    )
    grade: Optional[str] = Field(default=None, description="Lớp/khối đang học.")
    learning_goal: Optional[str] = Field(
        default=None, description="Mục tiêu học tập (IELTS, giao tiếp...)."
    )
    skill_profile: list = Field(
        default_factory=list,
        description="Danh sách SkillStat của học sinh này (có thể rỗng).",
    )
    class_skills: list = Field(
        default_factory=list,
        description="Skill ACTIVE của class: [{class_skill_id, skill_name, description}].",
    )
    skill_catalog: list = Field(
        default_factory=list,
        description="Tên tương thích cũ; không dùng để gắn skill class.",
    )
    current_draft: Optional[list] = Field(
        default=None,
        description="Câu hỏi hiện có của quiz đang sửa (quizId != null), nếu có.",
    )
    recent_messages: list = Field(
        default_factory=list,
        description="Các tin hội thoại gần nhất (giới hạn bởi backend, tối đa 10).",
    )
    message: str = Field(
        min_length=1, max_length=1000, description="Yêu cầu của gia sư lần này."
    )
    cefr_hint: Optional[Literal["A1", "A2", "B1", "B2", "C1", "C2"]] = None


class QuizChatResponse(BaseModel):
    """Đầu ra: nhận xét + câu hỏi + proposal skill tạm thời."""

    reply: str
    questions: list = Field(default_factory=list)
    skill_action: Literal["NONE", "PROPOSE_NEW", "CONFIRM_NEW"] = "NONE"
    proposed_skill: Optional[SkillProposal] = None
    delete_indexes: list[int] = Field(
        default_factory=list,
        description="Số thứ tự (1-based, theo cách đánh số bản nháp) các câu"
        " gia sư yêu cầu XÓA khỏi bài. Rỗng nếu không có yêu cầu xóa.",
    )
