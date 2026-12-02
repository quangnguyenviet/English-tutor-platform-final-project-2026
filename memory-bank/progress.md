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
