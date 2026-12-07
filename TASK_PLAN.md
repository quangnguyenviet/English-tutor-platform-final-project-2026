# Kế hoạch gom migration thành đúng 2 file

## Context

Môi trường là development và người dùng yêu cầu dọn toàn bộ migration thành đúng hai file: một file tạo schema hoàn chỉnh và một file seed dữ liệu. Vì vậy không cần giữ lịch sử migration V3–V15 hay khả năng nâng cấp database cũ. Database development sẽ được reset và Flyway chạy lại từ đầu.

Mục tiêu cuối:

- Chỉ còn `V1__create_englishpath_schema.sql` và `V2__seed_dev_data.sql`.
- V1 chứa schema trạng thái cuối cùng, không chứa các cột/constraint legacy đã bị loại bỏ.
- V2 chứa seed phù hợp với schema cuối cùng, không seed bảng `skills` đã bị loại bỏ.
- Các thay đổi nghiệp vụ hiện có từ V3–V14 không bị mất khi gộp.
- Class skill dùng mô hình duy nhất: `class_skills(class_id, name, description, status, created_by, timestamps)`.

## Cách triển khai

### 1. Chuẩn hóa file schema V1

Giữ cấu trúc schema nền của V1, sau đó đưa trực tiếp các thay đổi cuối từ V3–V15 vào đúng định nghĩa bảng/index/view thay vì dùng `ALTER TABLE` rời rạc:

- Gộp các cột mới vào `parents`, `class_requests`, `chat_rooms`, `chat_pii_events`, `quizzes`, `quiz_answers`.
- Gộp `assigned_staff_id` và index vào `class_requests`.
- Gộp `chat_room_assignments` và các cột phân công/vô hiệu/ẩn phụ huynh vào schema chat.
- Đưa trạng thái cuối của quiz/attempt vào CHECK constraint:
  - quiz: `DRAFT`, `ASSIGNED`;
  - attempt: `ACTIVE`, `COMPLETED`.
- Không tạo `quizzes.deadline` hoặc `quizzes.started_at`.
- Tạo `class_skills` trực tiếp ở dạng class-only với `created_by NOT NULL`, không có `system_skill_id`, không có `chk_class_skills_source`.
- Đổi `quiz_questions` từ `skill_id` sang `class_skill_id` ngay trong CREATE TABLE; tạo FK tới `class_skills` với `ON DELETE RESTRICT` và index tương ứng.
- Không tạo bảng `skills`, sequence `skills_id_seq`, index/FK/view nào phụ thuộc `skills`.
- Tạo `v_student_skill_stats` với các cột `student_id`, `class_skill_id`, `class_id`, thống kê và `GROUP BY student_id, class_skill_id, class_id`.
- Gộp thay đổi V9 về tư vấn/phụ huynh, V12 về assigned staff, V13 bỏ unique trial report, V14 về parent hide chat.
- Giữ nguyên các bảng/nghiệp vụ không liên quan trong V1.

### 2. Chuẩn hóa file seed V2

Giữ seed dữ liệu nghiệp vụ hiện có nhưng chuyển sang schema cuối:

- Xóa toàn bộ block seed bảng `skills` và sequence set của `skills`.
- Seed `class_skills` sau `classes`/`users`, với skill class tương ứng dữ liệu quiz mẫu; `created_by` dùng tutor của class.
- Đổi seed `quiz_questions` sang cột tường minh, ghi `class_skill_id` thay cho `skill_id`; tránh INSERT positional phụ thuộc thứ tự cột.
- Cập nhật các sequence set/index dữ liệu nếu cần sau khi bỏ `skills`.
- Đảm bảo seed quiz/answer/attempt phù hợp với trạng thái cuối và FK mới.

### 3. Xóa migration dư thừa

Sau khi V1/V2 đã chứa đầy đủ schema và seed, xóa các file:

- `V3__purpose_free_text.sql`
- `V4__staff_chat_assignment.sql`
- `V5__chat_room_disable.sql`
- `V6__chat_pii_event_message_id.sql`
- `V7__quiz_lifecycle.sql`
- `V8__quiz_attempts.sql`
- `V9__parent_consult_and_notifications.sql`
- `V10__remove_quiz_deadline.sql`
- `V11__simplify_quiz_status.sql`
- `V12__posting_assigned_staff.sql`
- `V13__allow_trial_report_after_rejection.sql`
- `V14__chat_room_parent_hide.sql`
- `V15__class_specific_quiz_skills.sql`
- `V16__class_only_quiz_skills.sql`

Không tạo migration thứ ba để sửa lỗi; mọi schema phải đúng ngay từ V1.

## Bảng database theo operation

| Operation | Read tables | Write tables |
|---|---|---|
| Khởi tạo schema | — | toàn bộ bảng/index/view/constraint trong V1 |
| Seed tài khoản/lớp/bài học | — | `users`, `parents`, `students`, `classes`, `lessons` |
| Seed skill class | `classes`, `users` | `class_skills` |
| Seed quiz/câu hỏi | `lessons`, `class_skills` | `quizzes`, `quiz_questions` |
| Seed attempt/answer | `quizzes`, `quiz_questions`, `students` | `quiz_attempts`, `quiz_answers` |
| Đọc skill profile runtime | `quiz_answers`, `quiz_questions`, `quizzes`, `lessons`, `class_skills` | — |
| Tạo/cập nhật skill runtime | `classes`, `class_skills`, `users` | `class_skills` |

## Verification

1. Xác nhận thư mục migration chỉ có đúng hai file V1 và V2.
2. Xóa/reset database development và chạy Flyway từ đầu; xác nhận V1/V2 đều thành công.
3. Kiểm tra không tồn tại `skills`, `system_skill_id`, `quiz_questions.skill_id`, `quizzes.deadline`, `quizzes.started_at`.
4. Kiểm tra `class_skills.created_by` là NOT NULL, unique tên theo class, FK câu hỏi dùng `class_skill_id` và `ON DELETE RESTRICT`.
5. Kiểm tra view skill stats có `class_id` và không trộn dữ liệu giữa hai class.
6. Kiểm tra seed quiz mẫu map đúng hai câu hỏi vào skill của class tương ứng.
7. Chạy `git diff --check`, backend compile/test liên quan và frontend build.
8. Không commit thay đổi; để người dùng reset database và tự kiểm thử trước khi duyệt.
