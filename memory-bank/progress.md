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

## Trạng thái: lịch sử nhiều lượt làm quiz (quiz_attempts) — 03/12/2026

- Plan: `my_plans/student-exercises-class-tabs-attempt-history.md`. Quyết định: tab lớp học gắn URL `?class=<id>` trên `/student/exercises` (bỏ 4 tab trạng thái + stat grid), card bài tập + icon lịch sử; **retake thật** qua bảng mới `quiz_attempts` + endpoint `GET /api/v1/quizzes/{id}/attempts`.
- Đã xong (chưa commit):
  - `V6__quiz_attempts.sql` (bảng `quiz_attempts`, partial unique 1 ACTIVE/student+quiz, `quiz_answers.attempt_id` backfill → NOT NULL + FK, drop `uq_quiz_answers_student_question`, thêm `UNIQUE(attempt_id,question_id)`).
  - Backend: start/answer/result/detail scope theo attempt + retake sau COMPLETED; expiry đánh dấu attempt EXPIRED; revoke xoá attempt; record `QuizAttemptSummary` + trường `attemptId`.
  - Test: `StudentPortalQuizServiceTest` cập signature attempt-scoped + thêm test resume/retake/isolation/completion/ownership (`getAttempts`); `QuizServiceTest` verify revoke xoá `quiz_attempts`. Tổng 2 file quiz: **60/60 pass** (39 + 21).
  - Frontend: `apiGetQuizAttempts` trong `studentApi.js`; helper `classLabel` trong `studentModel.js`; component dùng chung `frontend/src/components/student/QuizExercises.jsx` (`QuizExerciseCard` + modal `AttemptHistory`); `StudentExercises.jsx` viết lại thành tab lớp gắn URL + card (bỏ 4 tab trạng thái + stat grid); `StudentClassExercises.jsx` bỏ tab trạng thái, dùng chung card/modal; `ExerciseTaking.jsx` đọc chi tiết trước (không tạo attempt khi chỉ xem kết quả/lượt cũ), nút "Làm lại" gọi start tạo attempt mới, ẩn nút khi EXPIRED.
  - `npm run lint` pass (không warning mới từ file đã sửa; warning tồn tại sẵn trong codebase), `npm run build` pass (cảnh báo chunk > 500 kB như trước).
  - Full `mvn test`: 517 test, 3F + 2E — toàn bộ ở `ClassOccurrenceServiceTest` (kỳ vọng timezone 19:30/20:00) và `ChatMessageServiceTest` (mock `ChatRoomService.Access` null), lỗi tồn tại từ trước không liên quan quiz.
- Đã bổ sung sau triển khai:
  - Card quiz mở trực tiếp màn làm bài; quiz `IN_PROGRESS` resume, `ASSIGNED` bắt đầu, `COMPLETED` tạo retake mới. Nút lịch sử vẫn độc lập.
  - Frontend đọc lại detail sau `apiStartAttempt` để lần đầu mở lại quiz đã hoàn thành vào đúng attempt mới, không hiển thị kết quả cũ.
  - Backend tạo attempt atomic bằng `ON CONFLICT DO NOTHING`, tránh duplicate key khi request start đồng thời; compile pass và `StudentPortalQuizServiceTest` 39/39 pass.
  - Frontend lint/build pass; chỉ còn warning và chunk-size warning tồn tại trong codebase.
- Đã cập nhật tiếp theo (03/12/2026): chuyển cơ chế hoàn tất sang nộp thủ công. Trả lời câu cuối chỉ lưu/chấm câu, không tự đóng attempt; endpoint `POST /api/v1/quizzes/{id}/attempts/submit` chốt attempt và quiz. Frontend có nút Nộp bài, xác nhận trước khi nộp, cho phép nộp thiếu và cảnh báo câu bỏ trống. `StudentPortalQuizServiceTest` 40/40 pass; frontend lint/build pass.
- Đã hoàn tất E2E thủ công: người dùng xác nhận pass các luồng nộp đủ/thiếu, resume, retake, cô lập answers, lịch sử, tab lớp, migration cũ, dark/mobile và ownership.
- Đã sửa lỗi quiz đã `COMPLETED` nhưng deadline đã qua vẫn retake được: `StudentPortalService.startAttempt` kiểm tra deadline trước nhánh retake; quá hạn chuyển trạng thái qua `QuizExpiryService` và không tạo attempt mới.
- Đã thêm test hồi quy `startAttempt_completedPastDeadline_marksExpiredAndDoesNotCreateRetake`; `StudentPortalQuizServiceTest` hiện **41/41 pass**.
- Người dùng đã kiểm thử lại và xác nhận lỗi đã được sửa.
- Đã kiểm tra diff sau cùng: working tree sạch; toàn bộ thay đổi quiz lifecycle/attempt history/submit thủ công/retake deadline/race đã có trong các commit `8d1e1c9`, `c7f040c`, `a05fb64`, `e3202c1`, `373fb46`, `758d1d5`.
- Không còn thay đổi quiz chưa commit; chờ task tiếp theo.

## Trạng thái gộp tab quản lý bài tập gia sư — 03/12/2026
- Trang `/tutor/classes/:classId/exercises` đã bỏ tab `Đã hoàn thành`, chỉ còn `Đã giao` và `Bản nháp`.
- `COMPLETED` được hiển thị trong tab `Đã giao` cùng `ASSIGNED`, `IN_PROGRESS`, `EXPIRED`; `DRAFT` vẫn ở tab `Bản nháp`.
- File thay đổi: `frontend/src/pages/tutor/manage/ManageAssignments.jsx`.
- Không thay đổi backend/API/database. Frontend lint và build đều pass; chỉ còn warning có sẵn/chunk-size warning.
- Người dùng đã duyệt và thay đổi được commit sau cập nhật Memory Bank.

### Snapshot chuẩn bị update tính năng quản lý bài tập — 03/12/2026
- Trang hiện tại là `frontend/src/pages/tutor/manage/ManageAssignments.jsx`, URL `/tutor/classes/:classId/exercises`.
- Dữ liệu được tải theo chuỗi `GET /classes/{classId}/lessons` rồi N lần `GET /lessons/{lessonId}/quizzes`; chưa có endpoint tổng hợp quiz theo lớp.
- Chỉ có hai tab: `Đã giao` (`ASSIGNED`, `IN_PROGRESS`, `EXPIRED`, `COMPLETED`) và `Bản nháp` (`DRAFT`).
- Item hiển thị title/status/lesson/total questions/deadline; hỗ trợ mở soạn/xem, đổi deadline cho `ASSIGNED`/`IN_PROGRESS`, thu hồi cho `ASSIGNED`/`IN_PROGRESS`.
- Đổi deadline dùng browser `window.prompt`; thu hồi dùng `window.confirm`; chưa có filter, search, phân trang, thống kê kết quả hoặc thông tin attempt chi tiết.
- Test xác minh gần nhất: `frontend npm run lint` và `frontend npm run build` pass; warning lint/chunk-size là warning tồn tại trong codebase.
- Commit nền gần nhất: `e295e37`.
- Đây là snapshot để dùng khi bắt đầu update tiếp theo, không phải yêu cầu thay đổi ngay.

## Trạng thái lịch sử làm bài cho gia sư — 03/12/2026
- Đã thêm nút `Lịch sử` trên trang `/tutor/classes/:classId/exercises` cho quiz đã giao/đang làm/đã hoàn thành/quá hạn; quiz `DRAFT` không có nút.
- Backend thêm `GET /api/v1/tutor/quizzes/{id}/attempts`, kiểm tra role `TUTOR` và ownership quiz/lớp; trả các `QuizAttemptSummary` của học sinh thuộc lớp.
- Frontend thêm `apiGetTutorQuizAttempts` và modal lazy-load trong `ManageAssignments.jsx`, hiển thị trạng thái, thời gian và điểm từng lượt.
- Không có migration mới; thao tác chỉ đọc các bảng quiz/lớp/học sinh/attempt/answer.
- Đã xác minh: backend `mvn -q -DskipTests compile` pass; frontend `npm run lint` pass với warning tồn tại sẵn; `npm run build` pass với cảnh báo chunk-size; `git diff --check` pass.
- Người dùng đã yêu cầu commit thay đổi này.

## Trạng thái route chi tiết kết quả bài làm gia sư — 03/12/2026

- Đã chuyển xem chi tiết một attempt từ modal sang route riêng: `/tutor/classes/:classId/exercises/:quizId/attempts/:attemptId`.
- Trang mới: `frontend/src/pages/tutor/TutorQuizAttemptDetail.jsx`; route đăng ký tại `frontend/src/App.jsx`.
- `ManageAssignments.jsx` giữ modal lịch sử summary và điều hướng nút `Xem chi tiết` tới route mới.
- Backend cung cấp `GET /api/v1/tutor/quizzes/{quizId}/attempts/{attemptId}`, trả detail theo đúng attempt và kiểm tra ownership tutor/lớp/học sinh.
- Trang detail có thống kê đúng/sai/chưa trả lời/tỷ lệ, Elo, filter câu hỏi và đáp án/giải thích/kỹ năng/CEFR từng câu.
- Không migration, không ghi DB. Bảng đọc: `quizzes`, `lessons`, `classes`, `quiz_attempts`, `quiz_answers`, `quiz_questions`, `skills`.
- Người dùng đã kiểm thử thủ công và xác nhận đạt.
- `mvn -q -DskipTests compile`, `npm run lint`, `npm run build`, `git diff --check` pass; lint/chunk-size chỉ có warning tồn tại.
- Sẵn sàng commit, chưa commit tại thời điểm cập nhật này.
