# Progress — EnglishPath

## Đã có theo tài liệu hiện tại
- Use case, PRD/kiến trúc/ERD được README tham chiếu.
- Docker Compose và CI.
- Backend các module auth, tutor, matching, classroom, quiz, payment, complaint, student, staff, messaging và audit.
- Bốn cổng frontend đã nối API thật theo README.
- Messaging phụ huynh–gia sư qua Rocket.Chat.
- Ôn tập ngắt quãng và gói lưu trữ gia sư.

## Đang cần hoàn thiện theo README
- Luồng ghép lớp kết hợp message và proposal.
- Thống kê chi phí token AI và lưu trữ.
- Kiểm thử, UAT và báo cáo đồ án.

## Việc cần xác minh khi cập nhật Memory Bank
- Trạng thái thật của các module so với README.
- Vị trí hiện tại của PRD, ARCHITECTURE, ERD và kế hoạch triển khai; các đường dẫn được README tham chiếu chưa tồn tại tại đúng vị trí trong working tree lúc khởi tạo file này.
- Danh sách test và CI workflow đang hoạt động.
- Các bảng database thực tế trong Flyway.

## Quy tắc làm việc bắt buộc
- Làm việc từ `dev`; feature/fix branch rẽ từ `dev`.
- Không commit trực tiếp `main`.
- Commit dạng `<type>: <mô tả>`.
- Sau khi hoàn tất plan phải dừng để người dùng tự kiểm thử và duyệt; không tự commit trước khi được xác nhận.

## Trạng thái triển khai quiz lifecycle — 02/12/2026
- Đã bắt đầu triển khai plan `my_plans/quiz-lifecycle-rescore.md`.
- Backend đã có migration V5 cho `started_at` và `IN_PROGRESS`, endpoint đổi deadline/revoke, sửa quiz đã giao giữ nguyên số câu và rescore `is_correct`.
- Frontend đã có metadata/API/UI cho `IN_PROGRESS`, đổi deadline, thu hồi và sửa câu hiện hữu.
- Dependency `docx-preview` đã được cài lại; frontend build pass.
- Backend compile/test-compile pass.
- Test quiz hiện còn 1 failure do test cũ chưa cập nhật theo contract cho phép sửa quiz đã giao; các test mới cho lifecycle/rescore chưa hoàn tất.
- Chưa hoàn tất Definition of Done, chưa commit, chờ tiếp tục ở session sau.
