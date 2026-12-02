# Project Brief — EnglishPath

## Tổng quan
EnglishPath là nền tảng web single-tenant hỗ trợ vận hành trung tâm gia sư tiếng Anh 1-1 và cá nhân hóa việc học bằng LLM cùng Spaced Repetition.

## Mục tiêu chính
- Số hóa quy trình vận hành trung tâm: tiếp nhận nhu cầu, ghép gia sư, dạy thử, chốt lịch, thu phí nhận lớp, đối soát, hoàn tiền, khiếu nại và audit log.
- Hỗ trợ giảng dạy: hồ sơ kỹ năng, quiz có trợ lý AI, import quiz từ công cụ AI bên ngoài, phản hồi từng câu, Elo và ôn tập ngắt quãng.
- Cung cấp các cổng phù hợp cho phụ huynh, gia sư, học sinh, lễ tân/admin và kế toán.

## Phạm vi người dùng
- Công khai/phụ huynh chưa đăng nhập
- Gia sư
- Học sinh
- Phụ huynh đã đăng nhập
- Lễ tân/Admin
- Kế toán

## Nguyên tắc sản phẩm
- Frontend chỉ gọi Backend; Backend gọi AI Service qua mạng nội bộ.
- Khi tài liệu mâu thuẫn, bộ use case là nguồn chuẩn theo README hiện tại.
- Giao diện người dùng phải 100% tiếng Việt, hỗ trợ Light/Dark mode.

## Tài liệu nguồn
- `README.md`
- `backend/README.md`
- `frontend/README.md`
- `ai/README.md`
- `CLAUDE.md`
- `GIT_CONVENTION.md`
- `frontend/AGENTS.md`
- `frontend/DESIGN.md`
- `docs/Usecase/`
