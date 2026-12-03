# Active Context — EnglishPath

## Mục đích file
Đây là file cần cập nhật sau mỗi phiên làm việc có thay đổi đáng kể. Không xem nội dung cũ là sự thật nếu chưa đối chiếu với code và git hiện tại.

## Trạng thái khởi tạo
- Memory Bank được tạo cho project EnglishPath.
- Các file nền tảng đã tạo: `projectbrief.md`, `productContext.md`, `systemPatterns.md`, `techContext.md`, `progress.md`.
- Nguồn tổng hợp ban đầu: README gốc, README Backend, README Frontend, README AI và CLAUDE.md.

## Công việc đang mở
- Chưa có task triển khai cụ thể được ghi nhận trong Memory Bank.
- Working tree lúc khởi tạo có thay đổi từ trước: `my_plans/workflow.md` và thư mục `my_plans/tutor_quiz_assignment/`; không tự ý chỉnh sửa các thay đổi này.

## Cách cập nhật sau này
Mỗi lần cập nhật nên ghi:
1. Task/nhánh hiện tại.
2. Những file đã thay đổi.
3. Quyết định kỹ thuật và lý do.
4. Test đã chạy và kết quả.
5. Việc còn lại hoặc rủi ro.

## Phiên kiểm tra nghiệp vụ quiz gia sư

### Phạm vi đã kiểm tra
Đã đối chiếu luồng gia sư soạn và giao quiz ở frontend, backend, migration và test. Chưa triển khai thay đổi code.

### Luồng hiện tại
- Quiz gắn với `lessons`, không gắn trực tiếp với buổi học.
- Gia sư chọn hoặc tạo bài giảng rồi mở màn hình soạn quiz.
- Có thể soạn thủ công câu hỏi trắc nghiệm A–D.
- Có thể nhập câu hỏi từ JSON ở frontend.
- Có thể dùng trợ lý AI để tạo/sửa câu hỏi; AI chỉ trả đề xuất, không tự lưu hoặc giao.
- Quiz được lưu ở trạng thái `DRAFT`.
- Chỉ gia sư sở hữu lớp/bài giảng mới được tạo, xem, sửa và giao quiz.
- Chỉ quiz `DRAFT` mới được sửa hoặc giao.
- Khi giao, gia sư chọn deadline; quiz chuyển `DRAFT` → `ASSIGNED`.
- Hệ thống tạo notification cho học sinh và audit log.
- Học sinh làm quiz; kết quả cập nhật đáp án, Elo và thẻ ôn tập.
- Quiz chuyển `ASSIGNED` → `COMPLETED` khi học sinh trả lời đủ.
- Quiz được đánh dấu `EXPIRED` khi học sinh truy cập sau deadline.

### Bảng và API chính
- Bảng: `lessons`, `quizzes`, `quiz_questions`, `skills`, `notifications`, `audit_logs`, `quiz_answers`.
- Tạo: `POST /api/v1/lessons/{lessonId}/quizzes`.
- Sửa: `PUT /api/v1/quizzes/{id}`.
- Giao: `POST /api/v1/quizzes/{id}/assign`.
- AI: `POST /api/v1/lessons/{lessonId}/quizzes/ai-chat`.
- Danh sách: `GET /api/v1/lessons/{lessonId}/quizzes`.
- Chi tiết: `GET /api/v1/quizzes/{id}`.

### Giới hạn và phát hiện cần brainstorm
- `source` chỉ có `IMPORTED` và `AI_DIRECT`; soạn tay hiện cũng mặc định lưu là `IMPORTED`.
- Notification đang liên kết với `CLASS`, chưa liên kết trực tiếp với `QUIZ`.
- Chưa có thu hồi, giao lại hoặc đổi deadline sau khi giao.
- Chưa có trạng thái riêng cho quiz đang làm (`IN_PROGRESS`).
- Quiz đã giao không được sửa; cập nhật bản nháp là xóa và insert lại toàn bộ câu hỏi.
- Mô hình lớp hiện là một gia sư và một học sinh; chưa có cơ chế giao cho nhiều học sinh.
- Comment trong `QuizController` còn ghi chưa có import JSON, nhưng frontend thực tế đã hỗ trợ import JSON.

### Quyết định đã chốt
- Không cần phân biệt nguồn gốc quiz (soạn tay, JSON import, AI): bỏ hoặc không dùng thêm enum cho `source`, `IMPORTED` và `AI_DIRECT` chỉ là metadata không ảnh hưởng nghiệp vụ.
- Notification không cần mở trực tiếp quiz; giữ luồng notification hiện tại, không bổ sung liên kết điều hướng riêng tới quiz.
- Không cần hỗ trợ giao quiz cho nhiều học sinh. Quiz được tạo trong một `lesson`, mỗi `lesson` thuộc một `class`, và mỗi `class` hiện chỉ có một học sinh nên quiz chỉ giao cho học sinh duy nhất của lớp đó.
- Có hỗ trợ đổi deadline cho quiz đã giao.
- Có hỗ trợ thu hồi quiz ở mọi trạng thái sau khi giao, kể cả `COMPLETED`: xoá toàn bộ lịch sử/tiến độ làm bài của học sinh và chuyển quiz về `DRAFT`. Điểm Elo chỉ là yếu tố tạo hứng thú, không cần bảo toàn khi thu hồi; audit log vẫn phải được giữ lại.
- Không cần thao tác giao lại riêng: sau khi thu hồi, quiz ở `DRAFT` và gia sư có thể chỉnh sửa rồi giao lại.
- Quiz đã giao vẫn được sửa nội dung các câu hỏi hiện có, kể cả khi học sinh đang làm hoặc đã hoàn thành; không được thêm câu hỏi mới hoặc xóa câu hỏi. Sau khi sửa, hệ thống phải chấm điểm lại các bài làm bị ảnh hưởng dựa trên đáp án đã lưu, cập nhật điểm/từng câu/kỹ năng liên quan và ghi audit log. Không cần cập nhật Elo, danh sách ôn tập hoặc gửi thông báo cho học sinh/gia sư sau rescore. Không cần versioning riêng, nhưng bắt buộc có cơ chế rescore nhất quán.
- Có theo dõi trạng thái `IN_PROGRESS` và thời điểm bắt đầu làm bài; không theo dõi số lần làm vì mỗi quiz chỉ có một lượt làm.
- Có bổ sung integration/E2E test cho toàn bộ luồng quiz.

### Câu hỏi mở
1. ~~Có cần phân biệt quiz soạn tay, JSON import và AI không?~~
2. ~~Có cần thu hồi, giao lại hoặc đổi deadline không?~~
3. ~~Notification có cần mở trực tiếp quiz không?~~
4. ~~Có cần hỗ trợ giao quiz cho nhiều học sinh không?~~
5. ~~Có cần theo dõi `IN_PROGRESS`, thời điểm bắt đầu và số lần làm không?~~
6. ~~Có cần cho phép sửa quiz sau khi giao bằng versioning/rescore không?~~
7. ~~Có cần bổ sung integration/E2E test cho toàn bộ luồng không?~~

### Kiểm thử đã xác minh
- Backend có unit test cho tạo, đọc, sửa, giao quiz và quyền ownership.
- Có test deadline quá khứ và ngăn giao lại quiz đã giao.
- Có test AI ownership, dữ liệu pending chưa lưu và ngữ cảnh học sinh ẩn danh.
- Frontend có test cho merge câu AI và import JSON.

### Phiên triển khai quiz lifecycle — 02/12/2026

### Plan và phạm vi
- Plan triển khai được lưu tại `my_plans/quiz-lifecycle-rescore.md`.
- Đã bắt đầu triển khai các quyết định đã chốt: `IN_PROGRESS`, `started_at`, đổi deadline, thu hồi quiz, sửa quiz đã giao với rescore và cập nhật UI.
- Chưa commit; theo quy định dự án phải dừng để người dùng tự kiểm thử và duyệt trước khi commit.

### File/backend đã thay đổi
- Thêm migration `backend/src/main/resources/db/migration/V5__quiz_lifecycle.sql`: thêm `quizzes.started_at`, trạng thái `IN_PROGRESS`, index status/deadline.
- `QuizRepository`: đọc `started_at`; thêm update deadline, revoke, xoá `quiz_answers`, đánh dấu `IN_PROGRESS`, cập nhật câu hiện hữu và cập nhật `is_correct` khi rescore.
- `QuizService`: thêm đổi deadline và thu hồi; mở rộng cập nhật quiz `ASSIGNED`/`IN_PROGRESS`/`COMPLETED` nhưng bắt buộc giữ nguyên số lượng câu; ghi audit log.
- `StudentPortalRepository` và `StudentPortalService`: start chuyển `ASSIGNED → IN_PROGRESS`; completion/expiry hỗ trợ `IN_PROGRESS`.
- `QuizController`: thêm `PUT /api/v1/quizzes/{id}/deadline` và `POST /api/v1/quizzes/{id}/revoke`.
- `QuizDetailResponse`: thêm `startedAt`.

### File/frontend đã thay đổi
- `frontend/src/lib/quizApi.js`: thêm `IN_PROGRESS`, API đổi deadline và revoke.
- `frontend/src/pages/tutor/manage/ManageAssignments.jsx`: hiển thị quiz đang làm, nút đổi hạn và thu hồi có xác nhận.
- `frontend/src/pages/tutor/manage/QuizAuthoring.jsx`: cho sửa nội dung các câu hiện có sau khi giao; chặn thêm/xoá câu; cập nhật thông báo.
- Đã chạy `npm install` để khôi phục dependency `docx-preview`; không ghi nhận thay đổi package manifest trong diff.

### Kiểm thử và trạng thái hiện tại
- Backend compile và test-compile: pass.
- Frontend `npm run build`: pass; còn cảnh báo chunk lớn hơn 500 kB.
- Frontend `npm run lint`: chạy được, còn nhiều warning tồn tại trong codebase; có warning mới cần dọn ở `ManageAssignments.jsx` đã xử lý biến không dùng.
- Đã bổ sung test lifecycle: `QuizServiceTest` 21 test và `StudentPortalQuizServiceTest` 36 test, tổng 57/57 pass.
- Đã chạy toàn bộ `mvn test`; suite dừng ở các controller integration test vì `MinIOStorageService` không khởi tạo được khi MinIO `localhost:9000` chưa chạy. Đây là lỗi môi trường, không liên quan hai file unit test quiz.
- Frontend `npm run lint` pass; `npm run build` pass, còn cảnh báo chunk lớn hơn 500 kB như trước.
- Frontend hiện không có test runner trong `package.json`; các file `*.test.js` dùng `node:test` nhưng CI chưa chạy chúng.

### Việc còn lại
1. ~~Xem xét integration test migration/SQL; đặc biệt thu hồi hiện mới xoá `quiz_answers`, chưa có cơ chế truy nguyên an toàn để xoá `review_cards` snapshot.~~ → Đã giải quyết: thêm `QuizRepository.deleteQuizReviewCards` — xoá thẻ của chính học sinh đó có nội dung khớp với câu hiện tại của quiz (`question_text` + `cefr_level` IS NOT DISTINCT); không chạm thẻ học sinh khác/quiz khác/thẻ nội dung đã đổi; lịch sử `spaced_repetition_reviews` tự xoá theo FK CASCADE của card. Số thẻ xoá được ghi vào audit log `REVOKE_QUIZ`.
2. Đã chạy lại full `cd backend && mvn test` khi MinIO đã khởi động: 514 test, 3 failures + 2 errors ở `ClassOccurrenceServiceTest` và `ChatMessageServiceTest` (lỗi timezone kỳ vọng 19:30/20:00 và mock `ChatRoomService.Access` null), không liên quan thay đổi quiz. Hai test quiz vẫn 57/57 pass.
3. Người dùng tự kiểm thử end-to-end, sau đó mới cân nhắc commit.

### Rủi ro cần nhớ
- `review_cards` là snapshot không có `quiz_id`: revoke đã xoá an toàn theo khớp nội dung (học sinh + question_text + cefr_level) với câu hiện tại của quiz — card nội dung bị gia sư sửa (rescore) sẽ không còn khớp và được giữ lại, đúng ý đồ (chỉ xoá tiến độ làm bài).
- Rescore hiện cập nhật `quiz_answers.is_correct`, không cập nhật Elo/review card/notification theo quyết định nghiệp vụ; cần test xác nhận.
- Các thay đổi trước đó của người dùng trong `CLAUDE.md`, `memory-bank/activeContext.md`, `my_plans/workflow.md` và file tài liệu khác không được tự ý hoàn nguyên.

### Phiên: lịch sử nhiều lượt làm quiz (quiz_attempts) — 03/12/2026

### Quyết định đã chốt với người dùng
- Trang `/student/exercises` sẽ có **tab lớp học gắn URL** `?class=<id>` (theo pattern `useSearchParams` của `StudentSchedule`), bỏ 4 tab trạng thái + stat grid, chỉ còn danh sách card bài tập; mỗi card có nút vào làm + **icon lịch sử** mở modal các lượt làm.
- Lịch sử là **nhiều lượt thật** (retake được): bảng mới `quiz_attempts` + endpoint `GET /api/v1/quizzes/{id}/attempts`, thay quy tắc cũ "mỗi quiz 1 lượt duy nhất" (UNIQUE(student, question)).
- Plan chi tiết: `my_plans/student-exercises-class-tabs-attempt-history.md`.

### File/backend đã thay đổi (chưa commit)
- Migration mới `V6__quiz_attempts.sql`: bảng `quiz_attempts` (status ACTIVE/COMPLETED/EXPIRED, partial unique index 1 ACTIVE per student+quiz); `quiz_answers.attempt_id` backfill từ dữ liệu cũ rồi NOT NULL + FK, drop `uq_quiz_answers_student_question`, thêm `UNIQUE(attempt_id, question_id)`.
- `StudentPortalService.startAttempt`: resume attempt ACTIVE; quiz COMPLETED → tạo attempt mới (retake); EXPIRED chặn (deadline change chỉ mở ASSIGNED/IN_PROGRESS). `answer`/`getResult`/`getQuizDetail` scope theo attempt (lượt mới nhất cho detail/result). Thêm `getAttempts`.
- `QuizExpiryService`: khi hết hạn đánh dấu attempt ACTIVE → EXPIRED.
- `QuizService.revokeQuiz`: xoá thêm `quiz_attempts` (thông qua `QuizRepository.deleteQuizAttempts`) để không để attempt ACTIVE mồ côi.
- `AttemptStateResponse` thêm trường `attemptId`; record `QuizAttemptSummary` mới.

### Trạng thái kiểm thử
- Backend main code: `mvn clean compile` pass.
- `StudentPortalQuizServiceTest`: **đã cập signature attempt-scoped** (mock `findActiveAttemptId`, `countAttemptAnswers`, `summarizeAttempt`, `findNextQuestion(quizId, attemptId)`, `findQuestionsForStudent(quizId, attemptId)`, `findStoredAnswer(attemptId, …)`, `insertAnswer(8 tham số)`, `findLatestAttemptId`, `completeAttempt`). Test-compile pass.
- Đã thêm test: resume active, retake sau COMPLETED, completion đóng attempt + quiz, `getAttempts` (trình tự mới nhất trước + ownership), answer idempotent trong cùng attempt.
- `QuizServiceTest`: verify `revokeQuiz` xoá `quiz_attempts`.
- Tổng 2 file quiz: `StudentPortalQuizServiceTest` 39 + `QuizServiceTest` 21 = **60/60 pass**.
- Frontend: **đã xong** (plan có sẵn).
- Full `mvn test` (MinIO chạy): 517 test, 3F + 2E ở `ClassOccurrenceServiceTest` (timezone 19:30/20:00) và `ChatMessageServiceTest` (mock `ChatRoomService.Access` null) — lỗi tồn tại, không liên quan quiz.

### Frontend đã thay đổi (chưa commit)
- `frontend/src/lib/studentApi.js`: thêm `apiGetQuizAttempts(token, quizId)` → `GET /api/v1/quizzes/{id}/attempts`.
- `frontend/src/lib/studentModel.js`: thêm helper `classLabel(item)`.
- `frontend/src/components/student/QuizExercises.jsx` (mới): component dùng chung `QuizExerciseCard` (card + icon lịch sử + nút vào làm/làm lại) và modal `AttemptHistory` (lazy-load attempts, loading/error/empty, Badge/Button/Card/ProgressBar, icon `History` từ lucide-react).
- `frontend/src/pages/student/StudentExercises.jsx`: viết lại — tab lớp học gắn URL `?class=<id>` (theo pattern `useSearchParams`), bỏ 4 tab trạng thái + stat grid, danh sách card dùng `QuizExerciseCard`; class không hợp lệ tự chọn class hợp lệ đầu tiên.
- `frontend/src/pages/student/StudentClassExercises.jsx`: bỏ 4 tab trạng thái, dùng chung `QuizExerciseCard` + `AttemptHistory`.
- `frontend/src/pages/student/ExerciseTaking.jsx`: đọc chi tiết trước; sau `apiStartAttempt` đọc lại detail để đồng bộ attempt mới/resume; nút "Làm lại" trong summary tạo lượt mới; ẩn khi EXPIRED.
- `frontend/src/components/student/QuizExercises.jsx`: bỏ nút Làm lại trên card; click card mở bài, resume ACTIVE hoặc tạo retake; icon lịch sử dừng lan truyền click.
- `npm run lint` pass (warning tồn tại sẵn); `npm run build` pass (cảnh báo chunk > 500 kB như trước).

### Phiên chuyển quiz sang nộp thủ công — 03/12/2026

- Đã thay đổi backend: trả lời câu cuối không còn tự gọi `completeAttempt`/`markQuizCompleted`; attempt vẫn `ACTIVE` cho tới endpoint `POST /api/v1/quizzes/{id}/attempts/submit`.
- Đã thêm `StudentPortalService.submitAttempt` và endpoint tương ứng; cho phép nộp cả khi còn câu bỏ trống, các câu chưa trả lời không được tính đúng.
- `startAttempt` khi đã trả lời đủ nhưng chưa nộp vẫn trả state chưa hoàn thành để resume.
- Frontend thêm `apiSubmitAttempt`, nút `Nộp bài`, hộp xác nhận và cảnh báo số câu còn thiếu; chỉ sau submit mới tải tổng kết/chuyển summary.
- Test backend `StudentPortalQuizServiceTest`: 40/40 pass. Frontend lint/build pass; chỉ còn warning/chunk warning tồn tại trước.
- Chưa E2E thủ công và chưa commit; cần người dùng kiểm tra luồng đủ câu nhưng chưa nộp, nộp thiếu, reload/resume, retake, expired và mobile/dark.

### Việc còn lại
1. ~~Chỉnh xong `StudentPortalQuizServiceTest` cho signature attempt-scoped + thêm test retake/resume; chạy lại 2 file test quiz (trước đó 57/57).~~ → Đã xong, 60/60 pass.
2. ~~Frontend: thêm `apiGetQuizAttempts`; viết lại `StudentExercises.jsx` (tab lớp học + card + icon lịch sử); đồng bộ `StudentClassExercises.jsx`, `ExerciseTaking.jsx`.~~ → Đã xong.
3. ~~`npm run lint` + `npm run build`.~~ → Pass.
4. ~~Người dùng tự kiểm thử E2E thủ công (migration V6 trên dữ liệu cũ, chọn lớp + reload giữ URL, hoàn thành, icon lịch sử, retake tạo lượt 2, answers cô lập giữa 2 attempt, expired/empty/error/dark/mobile/ownership).~~ → Người dùng xác nhận các luồng 1–12 pass, sau đó phát hiện quiz đã hoàn thành nhưng hết hạn vẫn retake được.
5. ~~Sửa lỗi retake quiz đã hết hạn.~~ → `StudentPortalService.startAttempt` kiểm tra deadline trước nhánh retake; thêm test hồi quy `startAttempt_completedPastDeadline_marksExpiredAndDoesNotCreateRetake`; `StudentPortalQuizServiceTest` 41/41 pass. Người dùng đã kiểm thử lại và xác nhận đạt.
6. Có thể commit sau khi cập nhật Memory Bank.

### Phiên xử lý race khi bắt đầu quiz — 03/12/2026

- Đã sửa `StudentPortalRepository.createAttempt`: dùng `INSERT ... ON CONFLICT ... DO NOTHING RETURNING id`; nếu request đồng thời đã tạo lượt `ACTIVE`, đọc lại và dùng attempt hiện có thay vì phát sinh duplicate-key exception trên `uq_quiz_attempts_active_student_quiz`.
- `mvn -DskipTests compile` pass.
- `StudentPortalQuizServiceTest`: 39/39 pass.
- Người dùng đã kiểm thử lại luồng mở/retake quiz và xác nhận đạt.
- Các thay đổi quiz lifecycle, quiz attempts, nộp thủ công, chặn retake quá hạn và xử lý race đã được commit trong các commit `8d1e1c9`, `c7f040c`, `a05fb64`, `e3202c1`, `373fb46`, `758d1d5`.
- Kiểm tra sau cùng: working tree sạch, không còn diff chưa commit trên nhánh `memory-bank`.
- Không tự commit thêm; chờ task tiếp theo hoặc yêu cầu mới.

### Phiên gộp tab quản lý bài tập gia sư — 03/12/2026

- Đã chỉnh [frontend/src/pages/tutor/manage/ManageAssignments.jsx](../frontend/src/pages/tutor/manage/ManageAssignments.jsx): trang `/tutor/classes/:classId/exercises` chỉ còn hai tab `Đã giao` và `Bản nháp`.
- Tab `Đã giao` hiện gom các trạng thái `ASSIGNED`, `IN_PROGRESS`, `EXPIRED` và `COMPLETED`; `DRAFT` chỉ nằm trong `Bản nháp`.
- Đã xóa import/icon `CheckCircle2`; không thay đổi backend, API hoặc database.
- `frontend npm run lint` pass với các warning tồn tại sẵn trong codebase; `frontend npm run build` pass, còn cảnh báo chunk lớn hơn 500 kB như trước.
- Người dùng đã duyệt kết quả và yêu cầu commit.

### Snapshot tính năng quản lý bài tập gia sư trước lần cập nhật tiếp theo — 03/12/2026

- **Mục đích hiện tại:** `/tutor/classes/:classId/exercises` là trang tổng hợp quiz của lớp, trong khi quiz vẫn được lưu theo từng `lesson`.
- **Component chính:** `frontend/src/pages/tutor/manage/ManageAssignments.jsx`; route cha nằm trong `ManageAssignmentsRoute.jsx` và workspace `TutorClassWorkspace.jsx`.
- **Cách tải dữ liệu:** gọi `GET /api/v1/classes/{classId}/lessons`, sau đó gọi song song `GET /api/v1/lessons/{lessonId}/quizzes` cho từng bài giảng rồi gộp/sắp xếp quiz theo `quizId` giảm dần. Đây là mô hình N+1 request hiện tại.
- **Hai tab hiện tại:** `Đã giao` gồm `ASSIGNED`, `IN_PROGRESS`, `EXPIRED`, `COMPLETED`; `Bản nháp` gồm `DRAFT`. Tab mặc định là `Đã giao`; số lượng tab được tính từ danh sách quiz đã tải.
- **Thông tin mỗi item:** tiêu đề, badge trạng thái, bài giảng, số câu, deadline; link mở `/lessons/quiz/:lessonId?quizId=:quizId&from=exercises`.
- **Thao tác hiện có:** làm mới danh sách; thêm bài tập; quiz nháp có nút `Tiếp tục soạn`; quiz khác có nút `Xem chi tiết`; `ASSIGNED`/`IN_PROGRESS` có `Đổi hạn` và `Thu hồi`.
- **API thao tác:** `PUT /api/v1/quizzes/{id}/deadline`; `POST /api/v1/quizzes/{id}/revoke`. Đổi hạn hiện dùng `window.prompt`; thu hồi dùng `window.confirm`, sau đó cập nhật danh sách local.
- **Quyền và lifecycle backend:** quiz gắn với lesson; backend có các trạng thái `DRAFT`, `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `EXPIRED`; các thay đổi lifecycle/attempt/submit thủ công đã được triển khai ở các commit trước.
- **Các điểm chưa có trên trang:** chưa có API tổng hợp quiz theo lớp; chưa có tìm kiếm/lọc theo tiêu đề, bài giảng hoặc deadline; chưa có phân trang; chưa có thống kê điểm/số học sinh/lượt làm; chưa hiển thị chi tiết kết quả học sinh; chưa có trạng thái/tab riêng cho `EXPIRED` hoặc `COMPLETED`.
- **Các rủi ro UX/kỹ thuật cần cân nhắc khi update:** N+1 request; `window.prompt`/`window.confirm` chưa đồng nhất design system; `COMPLETED` và `EXPIRED` đang cùng nằm trong `Đã giao`; lỗi tải từng lesson chỉ hiện thông báo partial; thao tác thu hồi hiện chỉ có lỗi toast-like qua `partialError`, chưa có thông báo thành công rõ ràng.
- **Test hiện có:** `npm run lint` và `npm run build` pass; lint còn warning sẵn trong codebase và build còn cảnh báo chunk lớn. Chưa có test frontend riêng cho `ManageAssignments` trong `package.json`.
- **Commit hiện tại:** `e295e37 feat: gộp tab quản lý bài tập gia sư`.
- **Khi bắt đầu update tiếp theo:** trước tiên xác định có giữ mô hình tải theo lesson hay thêm endpoint tổng hợp theo class; xác định ý nghĩa mới của tab `Đã giao` nếu cần tách `COMPLETED`/`EXPIRED`; không giả định các trạng thái quiz đồng nghĩa với trạng thái attempt của học sinh.

### Phiên thêm lịch sử làm bài cho gia sư — 03/12/2026

- Đã thêm nút `Lịch sử` trên quiz không phải `DRAFT` tại `/tutor/classes/:classId/exercises`.
- Frontend mở modal lazy-load lịch sử, hiển thị trạng thái lượt làm, thứ tự lượt, thời gian bắt đầu/kết thúc và số câu đúng/tổng câu; có trạng thái loading, lỗi và rỗng; hỗ trợ Light/Dark và tiếng Việt.
- Thêm API `GET /api/v1/tutor/quizzes/{id}/attempts`, chỉ cho role `TUTOR`; service kiểm tra gia sư hiện tại sở hữu quiz/lớp trước khi trả lịch sử của học sinh.
- Tái sử dụng `QuizAttemptSummary` và truy vấn `findAttempts(quizId, studentId)`; chỉ đọc `quizzes`, `lessons`, `classes`, `quiz_attempts`, `quiz_answers`, không có ghi DB hoặc migration mới.
- File chính: `backend/.../StudentPortalController.java`, `backend/.../StudentPortalService.java`, `frontend/src/lib/quizApi.js`, `frontend/src/pages/tutor/manage/ManageAssignments.jsx`.
- Kiểm tra: backend compile pass; frontend lint pass với warning có sẵn; frontend build pass với cảnh báo chunk-size có sẵn; `git diff --check` pass.
- Người dùng yêu cầu commit sau khi hoàn tất triển khai.

### Phiên route chi tiết kết quả bài làm gia sư — 03/12/2026

- Người dùng đã kiểm thử modal lịch sử và xác nhận đạt, sau đó yêu cầu chuyển phần xem chi tiết sang route riêng.
- Frontend thêm route `/tutor/classes/:classId/exercises/:quizId/attempts/:attemptId` và trang `frontend/src/pages/tutor/TutorQuizAttemptDetail.jsx`.
- Trang riêng hiển thị tổng quan lượt làm, đúng/sai/chưa trả lời, tỷ lệ đúng, Elo thay đổi, bộ lọc câu hỏi và chi tiết từng lựa chọn/đáp án/giải thích/kỹ năng/CEFR.
- Modal trong `ManageAssignments.jsx` chỉ còn lịch sử summary; nút `Xem chi tiết` điều hướng tới route mới.
- Backend thêm endpoint `GET /api/v1/tutor/quizzes/{quizId}/attempts/{attemptId}`; kiểm tra tutor sở hữu quiz và attempt thuộc đúng học sinh của lớp, chỉ đọc `quizzes`, `lessons`, `classes`, `quiz_attempts`, `quiz_answers`, `quiz_questions`, `skills`.
- Không có migration hoặc thao tác ghi DB.
- Kiểm tra sau triển khai: backend compile pass; frontend lint pass với warning có sẵn; frontend build pass với cảnh báo chunk-size; `git diff --check` pass.
- Người dùng đã tự kiểm thử và xác nhận đạt; có thể commit.
