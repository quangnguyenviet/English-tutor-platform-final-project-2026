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
- `QuizServiceTest` (21) + `StudentPortalQuizServiceTest` (36) đã bổ sung test lifecycle: đổi deadline (ASSIGNED/IN_PROGRESS hợp lệ + DRAFT và deadline quá khứ bị từ chối), revoke (xuống DRAFT, xoá tiến độ, audit) và rescore sửa quiz `ASSIGNED` giữ số câu; start `IN_PROGRESS`, start lặp, completion/expiry. Tổng 57/57 pass.
- Frontend `npm run lint` và `npm run build` pass (cảnh báo chunk tồn tại).
- Toàn bộ `mvn test` dừng ở controller integration test do MinIO chưa chạy — lỗi môi trường, không do thay đổi quiz. (02/12 MinIO đã chạy; full suite chạy được tới hết: 514 test, 3F + 2E, tất cả ở `ClassOccurrenceServiceTest` và `ChatMessageServiceTest` — lỗi tồn tại sẵn không liên quan quiz.)
- Đã giải quyết điểm "xoá `review_cards` an toàn khi revoke": `QuizRepository.deleteQuizReviewCards` khớp nội dung snapshot (học sinh + question_text + cefr_level) với câu hiện tại của quiz; không xoá thẻ học sinh khác/quiz khác; lịch sử ôn tập tự xoá theo FK CASCADE; số thẻ xoá ghi audit log. `QuizServiceTest` + `StudentPortalQuizServiceTest` 57/57 pass.
- Chưa commit, chưa hoàn tất Definition of Done (chưa có user e2e). Chờ duyệt.
