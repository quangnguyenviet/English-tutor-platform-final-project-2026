# Progress — EnglishPath

## Phiên bổ sung đặc tả quản lý bài giảng — 04/12/2026
- Đã tạo [UC-T-04: Quản lý bài giảng](../docs/Usecase/UC-T-04_Quan-ly-bai-giang.md).
- Đặc tả bao phủ tạo, lưu ẩn, công khai, chỉnh sửa, ẩn/công khai lại, đính kèm tài liệu, xóa bài giảng và mở luồng soạn quiz từ bài giảng.
- Đã tách rõ bài giảng không gắn với ngày/giờ; nội dung từng buổi được ghi ở UC-T-05.
- Chưa triển khai code, API hoặc database; chưa commit, chờ người dùng xem xét.

## Phiên bổ sung đặc tả nhật ký buổi học — 04/12/2026
- Đã tạo [UC-T-05: Quản lý nhật ký buổi học](../docs/Usecase/UC-T-05_Quan-ly-nhat-ky-buoi-hoc.md).
- Đặc tả bao phủ tạo từ menu trong workspace học sinh và tạo từ chip trên lịch với ngày/giờ được điền sẵn, cùng xem, sửa, xóa và cung cấp nội dung cho học sinh/phụ huynh.
- Chưa triển khai code, API hoặc database; chưa commit, chờ người dùng xem xét.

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

## Trạng thái chỉnh sửa quiz đã giao — 03/12/2026

- Đã triển khai bản tối thiểu trên nhánh `feature/quiz-edit-assigned` và commit trong `f8cd1eb` (nhánh được tạo từ `memory-bank`, cần kiểm tra lại trước PR vì quy ước feature nên rẽ từ `dev`). Người dùng vẫn cần E2E kiểm thử các trạng thái trước khi PR.
- Quy tắc đã chốt: `DRAFT` được thêm/xóa; `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `EXPIRED` chỉ sửa câu hiện có, giữ nguyên số lượng/thứ tự/question ID; `EXPIRED` không mở lại deadline/status và không tạo attempt mới.
- Backend thay đổi request/response để truyền `questionId`; repository đọc ID; service kiểm tra danh sách request khớp 1-1 câu hiện tại rồi update in-place và gọi logic hiện có để cập nhật `quiz_answers.is_correct`; controller cập nhật mô tả PUT.
- Frontend `QuizAuthoring.jsx` giữ questionId, khóa thêm/xóa/import cho non-DRAFT và hiển thị cảnh báo riêng cho EXPIRED; `quizApi.js` cập nhật mô tả.
- Test thêm/cập nhật tại `backend/src/test/.../QuizServiceTest.java`, gồm regression EXPIRED.
- Không có migration mới. Chưa có lịch sử `quiz_question_revisions`; chưa có rescore đầy đủ aggregate attempt/Elo/SRS; mức hiện tại chỉ cập nhật `is_correct` theo phạm vi người dùng chọn.
- Đã pass: backend compile, `QuizServiceTest`, frontend lint/build, `git diff --check`. Cảnh báo lint/chunk-size là cảnh báo tồn tại.
- Đã commit trong `f8cd1eb`; theo CLAUDE.md cần dừng để người dùng E2E kiểm thử và duyệt trước khi thực hiện các thay đổi/commit tiếp theo.
- Đã hoàn thiện UX card: menu ba chấm có lịch sử, xem chi tiết, sửa, đổi hạn và thu hồi; trang xem chi tiết chỉ đọc; sửa DRAFT vẫn có AI, sửa quiz đã giao ẩn hoàn toàn AI và có nút `Lưu thay đổi`.
- Phiên menu thao tác card + trang xem chi tiết đã commit trong `f8cd1eb` (gộp chung với bản tối thiểu chỉnh sửa quiz đã giao).
- Việc kế tiếp: bổ sung chỉnh thời hạn ngay trong màn hình sửa quiz đã giao. Cần cập nhật contract/API và UI, xác định rõ trạng thái cho phép đổi hạn; phải giữ ownership, không tạo attempt mới, không làm mất tiến độ/answers, và không tự mở lại `EXPIRED` nếu nghiệp vụ không cho phép.

## Trạng thái loại bỏ deadline/expiry quiz — 04/12/2026

- Đã loại bỏ deadline và trạng thái `EXPIRED` khỏi lifecycle quiz và quiz attempt ở backend/frontend.
- Backend: xóa `AssignQuizRequest`, `QuizExpiryService`, API đổi deadline, error code deadline/expiry; assignment không còn body deadline; student flow không còn expiry check.
- Frontend: xóa deadline khỏi API model/UI, xóa thao tác đổi hạn, metadata và hiển thị `EXPIRED`, bỏ sort/chặn theo deadline.
- Thêm migration forward-only `V7__remove_quiz_deadline.sql`; không chỉnh sửa `V1`, `V5`, `V6`. Migration tác động bảng `quizzes` và `quiz_attempts`; cần kiểm tra index `idx_quizzes_status_deadline` sau khi migrate.
- Đã pass backend production compile và frontend production build. Backend full test chưa compile do test cũ còn dùng contract deadline/expiry; cập nhật hai test quiz là việc kế tiếp.
- Chưa commit; chờ test xanh và người dùng tự kiểm thử/duyệt.

## Trạng thái tách Quiz status khỏi Quiz Attempt — 04/12/2026
- Đã triển khai trên nhánh `feature/quiz-edit-assigned`: `quizzes` chỉ còn `DRAFT`/`ASSIGNED`; `quiz_attempts` chỉ còn `ACTIVE`/`COMPLETED`.
- Migration `backend/src/main/resources/db/migration/V8__simplify_quiz_status.sql` chuyển dữ liệu quiz cũ `IN_PROGRESS`/`COMPLETED` về `ASSIGNED`, cập nhật constraint và xóa `quizzes.started_at`; thời gian bắt đầu được lấy từ `quiz_attempts.started_at`.
- Backend bỏ cập nhật quiz khi học sinh start/submit; `StudentQuizItem` thêm `latestAttemptStatus`; frontend dùng attempt để hiển thị Chưa làm/Đang làm/Đã làm. Thu hồi vẫn xóa attempt và đưa quiz về `DRAFT`.
- Đã pass backend production compile, frontend lint và build; warning lint/chunk-size là warning tồn tại trong codebase.
- Test backend chưa chạy được do test contract cũ còn import `AssignQuizRequest` và `QuizExpiryService` đã bị xóa từ migration V7; chưa sửa test trong commit này.
- Đã commit thay đổi theo yêu cầu người dùng; không đưa `plan-quiz-status-simplification.md` hoặc `prototypes/quiz-ai-preview-diff.html` vào commit.
