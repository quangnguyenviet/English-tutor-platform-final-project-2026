# Kế hoạch triển khai vòng đời Quiz và chấm lại kết quả

## Context

Luồng quiz hiện chỉ hỗ trợ `DRAFT → ASSIGNED → COMPLETED/EXPIRED`. Hệ thống chưa lưu thời điểm học sinh bắt đầu làm, chưa cho đổi deadline/thu hồi, không cho sửa quiz sau khi giao và chưa có cơ chế chấm lại khi đáp án/nội dung câu hỏi thay đổi. Mục tiêu là mở rộng vòng đời quiz nhưng vẫn giữ quyền sở hữu, tính idempotent khi trả lời, audit log và dữ liệu ôn tập hiện có.

Phạm vi đã chốt:
- Thêm `IN_PROGRESS` và thời điểm bắt đầu làm; mỗi quiz chỉ có một lượt làm.
- Cho phép gia sư đổi deadline đối với quiz đã giao, chỉ nhận deadline tương lai.
- Cho phép thu hồi quiz ở mọi trạng thái sau khi giao, xoá tiến độ/lịch sử làm bài và đưa về `DRAFT`; giữ audit log, không khôi phục Elo.
- Cho phép sửa nội dung các câu hiện có của quiz đã giao/đang làm/đã hoàn thành; không được thêm hoặc xoá câu. Sau sửa phải chấm lại câu trả lời đã lưu, cập nhật điểm/câu/kỹ năng liên quan; không cập nhật Elo, review cards hoặc gửi notification.
- Không hỗ trợ nhiều học sinh, versioning quiz hoặc thao tác giao lại riêng.
- Bổ sung integration/E2E coverage cho toàn bộ luồng.

## Thiết kế được chọn

1. Dùng migration Flyway mới, không sửa `V1` đã tồn tại.
2. Mở rộng `quizzes.status` bằng `IN_PROGRESS`; thêm cột nullable `started_at`.
3. Khi học sinh gọi start lần đầu, atomically chuyển `ASSIGNED → IN_PROGRESS` và ghi `started_at`; gọi lại không đổi thời điểm. Khi trả lời đủ câu, chuyển `IN_PROGRESS → COMPLETED`. Các quiz cũ `ASSIGNED` vẫn được xử lý tương thích.
4. Tách các thao tác gia sư thành endpoint rõ ràng:
   - `PUT /api/v1/quizzes/{id}/deadline` — đổi deadline, chỉ trạng thái `ASSIGNED`/`IN_PROGRESS`.
   - `POST /api/v1/quizzes/{id}/revoke` — thu hồi từ mọi trạng thái sau `DRAFT`, xoá dữ liệu tiến độ và chuyển về `DRAFT`.
   - `PUT /api/v1/quizzes/{id}` — giữ API hiện tại cho `DRAFT`; mở rộng cho quiz đã giao nhưng bắt buộc số lượng câu giữ nguyên và cập nhật theo `question_number`.
5. Rescore trong cùng transaction và có lock quiz/các answer liên quan: tính lại `is_correct`, giải thích/đáp án được đọc từ câu hỏi hiện tại; không thay đổi `elo_*`, không tạo/xoá review card. Audit log ghi số câu bị ảnh hưởng và trạng thái trước/sau.
6. Nếu thu hồi, xoá review cards snapshot phát sinh từ các câu của quiz cùng với `quiz_answers`; giữ nguyên các audit log. Vì review card hiện là snapshot và không có quiz_id, cần xác minh/thiết kế điều kiện xoá an toàn trong migration/repository; không xoá thẻ của quiz khác hoặc thẻ thủ công của học sinh nếu không thể truy nguyên.

## DB tables — mapping theo từng operation

| Operation | Đọc | Ghi/Xoá | Ghi chú |
|---|---|---|---|
| Bắt đầu quiz | `quizzes`, `lessons`, `classes`, `quiz_questions`, `quiz_answers` | `quizzes.started_at`, `quizzes.status` | Lock dòng quiz; chỉ chuyển `ASSIGNED → IN_PROGRESS`; đọc tiến độ hiện tại. |
| Trả lời câu | `quizzes`, `lessons`, `classes`, `quiz_questions`, `quiz_answers`, `students/users`, `review_settings`, `review_decks`, `review_cards` | `quiz_answers`, `quizzes.status`, `student_elo`, có thể `review_cards` | Giữ logic hiện tại; cho phép status `ASSIGNED`/`IN_PROGRESS`; hoàn tất thành `COMPLETED`. |
| Đổi deadline | `quizzes`, `lessons`, `classes` | `quizzes.deadline`, `quizzes.updated_at` | Lock quiz; chỉ gia sư sở hữu; không đổi `started_at`; audit `CHANGE_QUIZ_DEADLINE`; không gửi notification theo quyết định hiện tại. |
| Thu hồi | `quizzes`, `lessons`, `classes`, `quiz_questions`, `quiz_answers`, `review_cards` | `quiz_answers`, các `review_cards` truy nguyên được, `quizzes.status/deadline/started_at` | Lock quiz; xoá tiến độ trước, reset quiz về `DRAFT`; giữ `audit_logs`; không hoàn tác `student_elo`. |
| Sửa quiz DRAFT | `quizzes`, `lessons`, `classes`, `skills` | `quiz_questions`, `quizzes.title/total_questions` | Giữ hành vi ghi đè toàn bộ câu hỏi. |
| Sửa quiz đã giao + rescore | `quizzes`, `lessons`, `classes`, `skills`, `quiz_questions`, `quiz_answers` | `quiz_questions`, `quizzes.title/updated_at`, `quiz_answers.is_correct` và dữ liệu kết quả cần đồng bộ | Lock quiz; số câu phải bằng cũ; map theo số thứ tự; chỉ sửa nội dung/correct answer/giải thích/skill của câu hiện hữu; không đổi Elo/review/notification. |
| Xem kết quả | `quizzes`, `quiz_questions`, `quiz_answers` | Không | Tổng hợp đúng/sai từ kết quả sau rescore; status `IN_PROGRESS` vẫn xem được nếu endpoint hiện cho phép. |
| Audit | Không áp dụng ngoài user hiện tại/request | `audit_logs` | Các operation assign, deadline, revoke, sửa/rescore đều ghi log. |

## Các bước triển khai

### 1. Xác minh contract và chuẩn bị model

- Đọc lại `QuizRepository`, `StudentPortalRepository`, `QuizController`, `StudentPortalController`, các request/response và `ErrorCode` để chuẩn hoá mã lỗi cho trạng thái không hợp lệ, số câu thay đổi và quiz đã bị thu hồi.
- Xác định chính xác cơ chế review card snapshot/foreign key trước khi viết migration; nếu không thể truy nguyên nguồn quiz, bổ sung metadata tối thiểu cần thiết thay vì xoá mù.
- Cập nhật response gia sư/học sinh để trả `startedAt` nếu frontend cần hiển thị tiến độ; giữ tương thích field cũ.

### 2. Migration

Tạo `backend/src/main/resources/db/migration/V5__quiz_lifecycle_and_rescore.sql` (số version cần đối chiếu migration hiện tại trước khi code):

- `ALTER TABLE quizzes ADD COLUMN started_at timestamptz NULL`.
- Cập nhật constraint status để thêm `IN_PROGRESS`.
- Bổ sung index/constraint cần cho truy vấn tiến độ và rescore.
- Nếu cần truy nguyên review card theo quiz, thêm cột/quan hệ và backfill an toàn; nếu không đủ dữ liệu backfill, quy định rõ chỉ xoá `quiz_answers` và không xoá card không xác định được nguồn.
- Cập nhật ERD/tài liệu schema tại vị trí thực tế sau khi xác minh file tồn tại.

### 3. Repository và service backend

- `QuizRepository`: mở rộng row projection với `started_at`; thêm lock/update deadline; thêm revoke transaction primitives; thêm truy vấn cập nhật câu theo `question_number`; thêm truy vấn lấy answer + câu hỏi cho rescore; thêm thao tác cập nhật kết quả và xoá tiến độ; giữ `FOR UPDATE` để tránh race.
- `StudentPortalRepository`: thêm `markQuizInProgressIfAssigned`, đọc `started_at`, và các predicate trạng thái; cập nhật `markQuizCompleted` để nhận cả `IN_PROGRESS`; đảm bảo quiz `ASSIGNED` cũ vẫn start được.
- `StudentPortalService`: start atomically; xử lý `IN_PROGRESS` trong `requireNotExpired`; không cho answer sau revoke; giữ idempotency và Elo hiện tại.
- `QuizService`: thêm `changeDeadline`, `revokeQuiz`, và phân nhánh update:
  - DRAFT: giữ delete/insert hiện tại.
  - Assigned/in-progress/completed: validate cùng số câu, lock, cập nhật từng câu, gọi rescore, audit; không cho đổi số lượng.
- Tạo helper/domain service rescore nếu logic đủ lớn, để không nhồi SQL và nghiệp vụ vào controller.
- Bảo đảm mọi thao tác có ownership guard theo tutor của class và transaction rollback khi bất kỳ câu nào lỗi.

### 4. Controller/API contract

- `QuizController`: thêm endpoint đổi deadline và thu hồi, cập nhật OpenAPI summary tiếng Việt; sửa mô tả update phản ánh giới hạn theo trạng thái.
- `StudentPortalController`: giữ các URL start/answer/result; chỉ thay đổi response thêm `startedAt` nếu contract đã thống nhất.
- Cập nhật các request/response cần thiết với validation rõ ràng.

### 5. Frontend

- `frontend/src/lib/quizApi.js`: thêm API đổi deadline/thu hồi; cập nhật `QUIZ_STATUS_META` với `IN_PROGRESS`; bổ sung field/mapping `startedAt`.
- Các màn hình tutor: `QuizAuthoring.jsx`, `ManageAssignments.jsx` và route liên quan hiển thị nút đổi deadline/thu hồi/sửa quiz đã giao theo status; modal xác nhận thu hồi; thông báo lỗi số lượng câu không đổi.
- Các màn hình student: `ExerciseTaking.jsx`, `StudentExercises.jsx` và model liên quan hiển thị quiz đang làm, gọi start đúng một lần và phản ánh thời điểm bắt đầu.
- Tuân thủ UI Midnight Academic, Light/Dark, responsive, tiếng Việt 100%, Button/Badge/Icon dùng component sẵn có; không dùng emoji.
- Cập nhật tests model/API/frontend cho status mới và các action mới.

### 6. Kiểm thử

- Mở rộng `QuizServiceTest`: đổi deadline hợp lệ/sai trạng thái/sai owner; revoke từ `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`; update assigned giữ số câu; reject thêm/xoá; rescore audit; rollback/không gửi notification.
- Mở rộng `StudentPortalQuizServiceTest`: start lần đầu chuyển `IN_PROGRESS`, start lặp giữ `startedAt`, answer hoàn tất từ `IN_PROGRESS`, deadline/revoke race và quiz không còn khả dụng.
- Thêm repository integration test với PostgreSQL/Testcontainers hoặc hạ tầng test hiện có để xác minh SQL, constraint migration, lock và unique answer.
- Thêm controller/API integration test cho quyền TUTOR/STUDENT, response status, status transitions và không lộ đáp án.
- Frontend unit tests cho `QUIZ_STATUS_META`, API payload, flow start/answer và action tutor.
- Chạy tối thiểu:
  - `cd backend && mvn test`
  - `cd frontend && npm run lint && npm run build`
  - `docker compose up --build` và smoke test API/Swagger nếu môi trường đủ.

### 7. Tài liệu và cập nhật Memory Bank

- Cập nhật API/ERD/tài liệu nghiệp vụ nếu có file chuẩn trong repo.
- Cập nhật `memory-bank/activeContext.md` và `memory-bank/progress.md` với migration, trạng thái đã triển khai, test và rủi ro.
- Không commit tự động; sau khi plan được duyệt và code/test hoàn tất phải dừng để người dùng tự kiểm thử và xác nhận.

## Verification / Definition of Done

- Flyway chạy từ database hiện tại không lỗi; database mới và database đã có dữ liệu đều tạo được trạng thái hợp lệ.
- Mọi transition hợp lệ và transition bị từ chối đều có test.
- Start/answer đồng thời không tạo answer trùng hoặc ghi sai trạng thái.
- Rescore đổi đúng `is_correct`/kết quả theo đáp án mới, không đổi Elo, review card hay notification.
- Revoke xoá đúng tiến độ theo quiz, reset deadline/start time, giữ audit log và không làm lộ dữ liệu cho học sinh.
- Gia sư khác không thể đổi deadline, sửa hoặc thu hồi quiz.
- UI tutor/student hiển thị đúng trạng thái mới ở cả light/dark và mobile.
- Người dùng tự kiểm thử end-to-end trước khi có bất kỳ commit nào.
