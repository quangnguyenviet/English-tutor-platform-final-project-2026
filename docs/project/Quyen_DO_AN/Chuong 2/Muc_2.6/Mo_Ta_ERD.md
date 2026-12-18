# THUYẾT MINH THIẾT KẾ CƠ SỞ DỮ LIỆU

*Viết theo skill `viet-thuyet-minh-csdl`, **theo schema đang chạy** (PostgreSQL, migration Flyway V1–V11 tại `backend/src/main/resources/db/migration/`). ERD: `So_Do/04_erd.vpd` (sinh bởi `So_Do/_nguon/gen_erd.py` từ chính file migration). Đầu vào: biểu đồ lớp thực thể pha thiết kế (`04_Thuyet_minh_lop_thiet_ke.md`).*

Vì vẽ đúng schema thật, tên bảng và cột giữ nguyên trong migration (`snake_case`, bảng số nhiều như `tutors`), không đổi sang quy ước `tblXxx` / `tblXxxid` của giáo trình.

---

## 1. Đề xuất bảng

Mỗi lớp thực thể thành một bảng:

| Lớp | Bảng | Lớp | Bảng |
|---|---|---|---|
| User | users | TutoringClass | classes |
| Employee | employees | ClassSchedule | class_schedules |
| Tutor | tutors | ScheduleException | schedule_exceptions |
| Student | students, student_settings | TrialReport | trial_reports |
| Parent | parents | TrialReportTask | trial_report_tasks |
| TutorCredential | tutor_credentials | Lesson | lessons |
| TutorSpecialty | tutor_specialties | TeachingLog | teaching_logs |
| TutorPrice | tutor_prices | LessonMaterial | lesson_materials |
| TutorServiceArea | tutor_service_areas | Quiz | quizzes |
| TutorAvailability | tutor_availabilities | QuizQuestion | quiz_questions |
| StorageTier | storage_tiers | Skill | skills |
| TutorStorageSubscription | tutor_storage_subscriptions | QuizAttempt | quiz_attempts |
| ClassRequest | class_requests | QuizAnswer | quiz_answers |
| ClassApplication | class_applications | ReviewDeck | review_decks |
| ChatRoom | chat_rooms | ReviewCard | review_cards |
| Contract | contracts | SpacedRepetitionReview | spaced_repetition_reviews |
| ContractScheduleSlot | contract_schedule_slots | Payment | payments |
| PlatformFeePolicy | platform_fee_policies | PaymentTransaction | payment_transactions |
| Complaint | complaints | PaymentTransactionEvent | payment_transaction_events |
| ComplaintAttachment | complaint_attachments | Refund | refunds |

Lớp `Student` ứng với hai bảng: thuộc tính `autoReviewWrong` nằm ở bảng cài đặt riêng `student_settings` (khóa chính `student_id`, quan hệ 1-1 với `students`); các thuộc tính còn lại ở `students`.

Ngoài ra có **9 bảng kỹ thuật** không có lớp thực thể tương ứng (đã loại ở pha phân tích vì không phải đối tượng nghiệp vụ được quản lý):

| Bảng | Công dụng |
|---|---|
| audit_logs | Nhật ký thao tác quan trọng (ai, làm gì, trên đối tượng nào) |
| notifications | Thông báo gửi tới người dùng |
| oauth_accounts | Liên kết tài khoản Google với người dùng |
| invalidated_token | Danh sách JWT đã đăng xuất, chặn dùng lại |
| rocket_chat_accounts | Tài khoản Rocket.Chat tương ứng với người dùng |
| chat_outbox | Hàng đợi tin hệ thống gửi sang Rocket.Chat (mẫu Transactional Outbox) |
| chat_pii_events | Sự kiện chặn thông tin liên hệ trong chat, chờ nhân viên xem xét |
| chat_room_assignments | Lịch sử giao/nhận phụ trách phòng chat |
| trial_report_task_histories | Lịch sử thao tác trên việc xử lý dạy thử thất bại |

Tổng cộng **50 bảng**.

## 2. Đưa thuộc tính vào bảng

- Thuộc tính kiểu cơ bản thành cột, tên đổi sang `snake_case` (`fullName` → `full_name`).
- Bỏ thuộc tính đối tượng (`ClassRequest.parent`, `Tutor.credentials`...); chúng thành khóa ngoại ở bước 4.
- Thêm cột kỹ thuật `created_at`, `updated_at` ở hầu hết bảng.
- Một số bảng lưu **bản chụp** thông tin tại thời điểm tạo, không tham chiếu: `class_requests.student_name/grade/school/learning_goal`, `contracts.student_*`, để đơn và hợp đồng giữ nguyên nội dung khi hồ sơ học sinh đổi về sau.
- Kiểu cột:

| Kiểu trong lớp | Kiểu cột PostgreSQL |
|---|---|
| Long | bigint |
| Integer | smallint (thứ, số buổi, số câu) hoặc integer (Elo, khoảng ôn) |
| String | varchar(n), text (nội dung dài), char(1) (đáp án A–D) |
| BigDecimal | numeric(12,0) (tiền VND), numeric(5,2) (tỷ lệ phí %), numeric(3,2) (hệ số dễ) |
| Boolean | boolean |
| LocalDate, LocalTime | date, time |
| OffsetDateTime | timestamptz |
| Enum | varchar có ràng buộc CHECK |
| Dữ liệu bán cấu trúc | jsonb (`audit_logs.details`, `payment_transactions.raw_payload`, `chat_outbox.payload`...) |

## 3. Quan hệ số lượng giữa các bảng

- **1-n** giữ nguyên, khóa ngoại đặt ở bảng phía "nhiều" (ví dụ 1 `classes` – n `lessons`).
- **1-1 do kế thừa** (`users` – `employees`, `tutors`, `students`): không gộp vào một bảng vì mỗi lớp con có nhiều cột riêng; bảng con dùng khóa chính trùng khóa chính bảng cha.
- **1-1 tùy chọn** giữ hai bảng khi hai phía có vòng đời khác nhau: `users` – `parents` (phụ huynh có thể chưa có tài khoản), `classes` – `trial_reports`, `trial_reports` – `trial_report_tasks`, `class_applications` – `chat_rooms`, `contracts` – `classes`. Tính "1" được bảo đảm bằng ràng buộc UNIQUE trên cột khóa ngoại.
- **n-n** đã được tách ở pha phân tích nên không còn: `class_applications` (lớp cần gia sư – gia sư), `quiz_attempts` (quiz – học sinh), `quiz_answers` (lượt làm – câu hỏi), `classes` (gia sư – học sinh), `tutor_storage_subscriptions` (gia sư – gói lưu trữ).

## 4. Khóa

**Khóa chính.** Mỗi bảng có khóa chính `id bigint` sinh tự động (IDENTITY), trừ các trường hợp:

| Bảng | Khóa chính | Lý do |
|---|---|---|
| employees, tutors, students | id, đồng thời là khóa ngoại tới users.id | Lớp con kế thừa User, dùng chung định danh |
| student_settings | student_id (khóa ngoại tới students) | Quan hệ 1-1 với học sinh |
| rocket_chat_accounts | user_id (khóa ngoại tới users) | Mỗi người dùng một tài khoản chat |
| contract_schedule_slots | (contract_id, day_of_week) | Mỗi hợp đồng tối đa một khung cho mỗi thứ trong tuần |
| invalidated_token | id varchar(255) | Là mã JWT (jti) do hệ thống cấp |

**Khóa ngoại.** Mỗi đường nối trên ERD ứng với một cột khóa ngoại ở bảng con trỏ tới khóa chính bảng cha. Bản số ghi theo cặp *cha – con*: `1 – n` khi cột không được null; `0..1 – n` khi cột cho phép null (đối tượng con có thể chưa gắn cha); `1 – 1` khi cột khóa ngoại là khóa chính hoặc có UNIQUE.

Các cột khóa ngoại tới `users` có tên theo vai trò (`created_by`, `handled_by`, `reviewed_by`, `assigned_to`, `resolved_by`, `processed_by`, `linked_by`...) thay vì `user_id`, vì một bảng có thể tham chiếu nhiều người dùng với vai trò khác nhau.

Danh sách đầy đủ 94 khóa ngoại (cột "Hình" là số thứ tự hình ERD chứa đường nối):

| STT | Bảng con | Cột khóa ngoại | Bảng cha | Bản số (cha – con) | Hình |
|---|---|---|---|---|---|
| 1 | audit_logs | user_id | users | 1 – n | 1 |
| 2 | employees | id | users | 1 – 1 | 1 |
| 3 | notifications | user_id | users | 1 – n | 1 |
| 4 | oauth_accounts | user_id | users | 1 – 1 | 1 |
| 5 | parents | user_id | users | 0..1 – 0..1 | 1 |
| 6 | rocket_chat_accounts | user_id | users | 1 – 1 | 1 |
| 7 | student_settings | student_id | students | 1 – 1 | 1 |
| 8 | students | id | users | 1 – 1 | 1 |
| 9 | students | parent_id | parents | 1 – n | 1 |
| 10 | tutor_availabilities | tutor_id | tutors | 1 – n | 2 |
| 11 | tutor_credentials | tutor_id | tutors | 1 – n | 2 |
| 12 | tutor_credentials | verified_by | users | 0..1 – n | 2 |
| 13 | tutor_prices | tutor_id | tutors | 1 – n | 2 |
| 14 | tutor_service_areas | tutor_id | tutors | 1 – n | 2 |
| 15 | tutor_specialties | credential_id | tutor_credentials | 0..1 – n | 2 |
| 16 | tutor_specialties | tutor_id | tutors | 1 – n | 2 |
| 17 | tutor_specialties | verified_by | users | 0..1 – n | 2 |
| 18 | tutor_storage_subscriptions | granted_by | users | 0..1 – n | 2 |
| 19 | tutor_storage_subscriptions | tier_id | storage_tiers | 1 – n | 2 |
| 20 | tutor_storage_subscriptions | tutor_id | tutors | 1 – n | 2 |
| 21 | tutors | id | users | 1 – 1 | 2 |
| 22 | tutors | reviewed_by | users | 0..1 – n | 2 |
| 23 | tutors | storage_tier_id | storage_tiers | 1 – n | 2 |
| 24 | class_applications | class_request_id | class_requests | 1 – n | 3 |
| 25 | class_applications | tutor_id | tutors | 1 – n | 3 |
| 26 | class_requests | created_by | users | 0..1 – n | 3 |
| 27 | class_requests | handled_by | users | 0..1 – n | 3 |
| 28 | class_requests | parent_id | parents | 0..1 – n | 3 |
| 29 | class_requests | student_id | students | 0..1 – n | 3 |
| 30 | class_schedules | class_id | classes | 1 – n | 3 |
| 31 | classes | class_request_id | class_requests | 0..1 – n | 3 |
| 32 | classes | contract_id | contracts | 0..1 – 0..1 | 3 |
| 33 | classes | student_id | students | 1 – n | 3 |
| 34 | classes | tutor_id | tutors | 1 – n | 3 |
| 35 | schedule_exceptions | class_id | classes | 1 – n | 3 |
| 36 | schedule_exceptions | created_by | users | 0..1 – n | 3 |
| 37 | schedule_exceptions | schedule_id | class_schedules | 1 – n | 3 |
| 38 | trial_report_task_histories | actor_id | users | 1 – n | 3 |
| 39 | trial_report_task_histories | task_id | trial_report_tasks | 1 – n | 3 |
| 40 | trial_report_tasks | assigned_to | users | 0..1 – n | 3 |
| 41 | trial_report_tasks | resolved_by | users | 0..1 – n | 3 |
| 42 | trial_report_tasks | trial_report_id | trial_reports | 1 – 1 | 3 |
| 43 | trial_reports | class_id | classes | 1 – 1 | 3 |
| 44 | trial_reports | reported_by | users | 1 – n | 3 |
| 45 | chat_outbox | room_id | chat_rooms | 1 – n | 4 |
| 46 | chat_pii_events | reviewed_by | users | 0..1 – n | 4 |
| 47 | chat_pii_events | room_id | chat_rooms | 1 – n | 4 |
| 48 | chat_pii_events | user_id | users | 0..1 – n | 4 |
| 49 | chat_room_assignments | assigned_by | users | 1 – n | 4 |
| 50 | chat_room_assignments | room_id | chat_rooms | 1 – n | 4 |
| 51 | chat_room_assignments | staff_id | users | 1 – n | 4 |
| 52 | chat_rooms | assigned_by | users | 0..1 – n | 4 |
| 53 | chat_rooms | assigned_staff_id | users | 0..1 – n | 4 |
| 54 | chat_rooms | class_application_id | class_applications | 0..1 – 0..1 | 4 |
| 55 | chat_rooms | disabled_by | users | 0..1 – n | 4 |
| 56 | chat_rooms | parent_id | parents | 1 – n | 4 |
| 57 | chat_rooms | tutor_id | tutors | 1 – n | 4 |
| 58 | contracts | room_id | chat_rooms | 1 – n | 4 |
| 59 | contracts | student_id | students | 0..1 – n | 4 |
| 60 | contracts | tutor_id | tutors | 1 – n | 4 |
| 61 | contract_schedule_slots | contract_id | contracts | 1 – 1 | 4 |
| 62 | lesson_materials | lesson_id | lessons | 1 – n | 5 |
| 63 | lesson_materials | uploaded_by | users | 1 – n | 5 |
| 64 | lessons | class_id | classes | 1 – n | 5 |
| 65 | quiz_answers | attempt_id | quiz_attempts | 1 – n | 5 |
| 66 | quiz_answers | question_id | quiz_questions | 1 – n | 5 |
| 67 | quiz_answers | student_id | students | 1 – n | 5 |
| 68 | quiz_attempts | quiz_id | quizzes | 1 – n | 5 |
| 69 | quiz_attempts | student_id | students | 1 – n | 5 |
| 70 | quiz_questions | quiz_id | quizzes | 1 – n | 5 |
| 71 | quiz_questions | skill_id | skills | 0..1 – n | 5 |
| 72 | quizzes | lesson_id | lessons | 1 – n | 5 |
| 73 | review_cards | deck_id | review_decks | 1 – n | 5 |
| 74 | review_cards | student_id | students | 1 – n | 5 |
| 75 | review_decks | student_id | students | 1 – n | 5 |
| 76 | spaced_repetition_reviews | card_id | review_cards | 1 – n | 5 |
| 77 | spaced_repetition_reviews | student_id | students | 1 – n | 5 |
| 78 | teaching_logs | class_id | classes | 1 – n | 5 |
| 79 | complaint_attachments | complaint_id | complaints | 1 – n | 6 |
| 80 | complaint_attachments | uploaded_by | users | 1 – n | 6 |
| 81 | complaints | class_id | classes | 0..1 – n | 6 |
| 82 | complaints | class_request_id | class_requests | 1 – n | 6 |
| 83 | complaints | received_by | users | 1 – n | 6 |
| 84 | complaints | resolved_by | users | 0..1 – n | 6 |
| 85 | payment_transaction_events | actor_id | users | 0..1 – n | 6 |
| 86 | payment_transaction_events | transaction_id | payment_transactions | 1 – n | 6 |
| 87 | payment_transactions | linked_by | users | 0..1 – n | 6 |
| 88 | payment_transactions | payment_id | payments | 0..1 – n | 6 |
| 89 | payments | class_id | classes | 1 – n | 6 |
| 90 | platform_fee_policies | created_by | users | 0..1 – n | 6 |
| 91 | refunds | complaint_id | complaints | 1 – n | 6 |
| 92 | refunds | payment_id | payments | 1 – n | 6 |
| 93 | refunds | processed_by | users | 0..1 – n | 6 |
| 94 | refunds | requested_by | users | 1 – n | 6 |

Ngoài 94 khóa ngoại trên, cột `payments.paid_transaction_id` (giao dịch đã đóng khoản phí) trỏ về `payment_transactions.id` về mặt nghiệp vụ nhưng **không có ràng buộc FOREIGN KEY** trong migration, chỉ có chỉ mục UNIQUE một phần. Vì vậy ERD không vẽ đường nối cho cột này. Nếu muốn ràng buộc chặt, cần bổ sung bằng một migration mới (không sửa V1).

Các cột có hậu tố `_id` khác không phải khóa ngoại: `rocket_room_id`, `rocket_user_id`, `rocket_message_id`, `rc_message_id` (mã của Rocket.Chat), `provider_user_id` (mã Google), `provider_event_id` (mã PayOS), `entity_id` / `link_entity_id` (tham chiếu đa hình trong `audit_logs`, `notifications`, kèm cột loại đối tượng).

## 5. Dữ liệu dư thừa

- **Không có bảng thống kê.** Hệ thống không có lớp thống kê `TK...`; số liệu thống kê (số khoản phí theo trạng thái, số lớp theo trạng thái) được đếm trực tiếp khi truy vấn.
- **Thuộc tính dẫn xuất bị loại**: tổng điểm, tỷ lệ đúng của một lượt làm không lưu riêng mà tính từ `correct_count` / `total_questions`; buổi học cụ thể trong tuần không lưu mà sinh từ `class_schedules` cộng `schedule_exceptions`.
- **Dư thừa được giữ có chủ đích** (khác quy tắc chung, nêu lý do):
  - `quiz_attempts.correct_count`, `total_questions`, `elo_change` và `quizzes.total_questions`: tính lại được từ `quiz_answers` / `quiz_questions`, nhưng được lưu để xem lịch sử lượt làm mà không phải tổng hợp lại, và để kết quả không đổi khi gia sư sửa quiz sau này.
  - `quiz_answers.student_id`, `review_cards.student_id`, `spaced_repetition_reviews.student_id`, `schedule_exceptions.class_id`, `contracts.tutor_id`: suy ra được qua bảng cha, nhưng được giữ để kiểm tra quyền sở hữu và làm ràng buộc UNIQUE theo học sinh, theo lớp.
  - `payments.amount`, `fee_percentage`: tính được từ giá mỗi buổi, số buổi và tỷ lệ phí của lớp, nhưng phải lưu vì là số tiền đã chốt tại thời điểm sinh khoản phí, không được đổi theo cấu hình phí mới.
  - Bản chụp thông tin học sinh trong `class_requests`, `contracts` (xem bước 2).

## 6. Ràng buộc toàn vẹn và chỉ mục

**Ràng buộc miền giá trị (CHECK).** Mọi cột trạng thái và loại đều có CHECK liệt kê giá trị hợp lệ, ví dụ `chk_classes_status`, `chk_payments_status`, `chk_contract_status`, `chk_quizzes_status` (sau V11 chỉ còn `DRAFT`, `ASSIGNED`), `chk_quiz_attempts_status` (`ACTIVE`, `COMPLETED`). Ngoài ra có CHECK nghiệp vụ:

| Ràng buộc | Ý nghĩa |
|---|---|
| chk_class_requests_fee_percentage, chk_fee_policies_percentage | Tỷ lệ phí nằm trong khoảng cho phép |
| chk_class_requests_parent (V9) | Lớp cần gia sư phải có phụ huynh, trừ yêu cầu tư vấn mới/đã hủy có SĐT liên hệ |
| chk_payments_paid_state | Khoản phí `PAID` phải có thời điểm thanh toán và giao dịch đóng; khoản chưa `PAID` không được có giao dịch đóng |
| chk_refunds_separation_of_duties | Người lập đề xuất hoàn tiền không được là người xử lý |
| chk_trial_reports_failed_note | Báo cáo dạy thử thất bại bắt buộc có ghi chú |
| chk_class_schedules_time, chk_contract_slot_time, chk_teaching_logs_time | Giờ kết thúc sau giờ bắt đầu |
| chk_students_elo, chk_quiz_answers_selected, chk_quiz_questions_correct_answer | Elo không âm; đáp án thuộc A–D |

**Ràng buộc duy nhất.** Ngoài khóa chính:

| Bảng | Cột | Ý nghĩa |
|---|---|---|
| users | username; email; phone | Không trùng tài khoản |
| parents | user_id; phone | Một tài khoản một phụ huynh; SĐT không trùng |
| oauth_accounts | user_id; (provider, provider_user_id) | Một tài khoản Google liên kết một người dùng |
| class_applications | (class_request_id, tutor_id) | Mỗi gia sư ứng tuyển một lớp một lần |
| classes | contract_id | Mỗi hợp đồng tạo tối đa một lớp |
| trial_reports | class_id | Mỗi lớp một báo cáo dạy thử |
| trial_report_tasks | trial_report_id | Mỗi báo cáo một việc xử lý |
| chat_rooms | rocket_room_id; class_application_id | Mỗi ứng tuyển tối đa một phòng chat |
| contracts | (room_id, version) | Đánh số phiên bản hợp đồng trong phòng |
| class_schedules | (class_id, day_of_week, start_time) | Không trùng khung lịch |
| schedule_exceptions | (schedule_id, exception_date) | Mỗi buổi một ngoại lệ |
| teaching_logs | (class_id, log_date, start_time) | Mỗi buổi một nhật ký |
| quiz_questions | (quiz_id, question_number) | Không trùng số câu |
| quiz_answers | (attempt_id, question_id) (V8) | Mỗi câu trả lời một lần trong một lượt |
| review_decks | (student_id, name) | Tên bộ thẻ không trùng |
| payment_transactions | (provider, provider_order_code) | Không trùng đơn thanh toán |
| payment_transaction_events | idempotency_key | Chống xử lý trùng webhook |

**Chỉ mục duy nhất một phần** (chỉ áp dụng cho dòng thỏa điều kiện), dùng để thể hiện quy tắc "tối đa một bản ghi còn hiệu lực":

| Chỉ mục | Điều kiện | Ý nghĩa |
|---|---|---|
| chat_rooms(parent_id, tutor_id) | room_type = DIRECT | Mỗi cặp phụ huynh – gia sư một phòng chat trực tiếp |
| classes(class_request_id) | status ∈ {TRIAL, ACTIVE} | Mỗi lớp cần gia sư tối đa một lớp học còn hiệu lực |
| contracts(room_id, student_id) | status = PENDING | Mỗi học sinh tối đa một hợp đồng đang chờ trong phòng |
| refunds(complaint_id) | status ∈ {PENDING, PAID} | Mỗi khiếu nại tối đa một hoàn tiền đang xử lý hoặc đã chi |
| payments(paid_transaction_id) | không null | Một giao dịch chỉ đóng một khoản phí |
| quiz_attempts(quiz_id, student_id) | status = ACTIVE (V8) | Mỗi học sinh tối đa một lượt làm đang mở cho một quiz |
| spaced_repetition_reviews(student_id, card_id) | rating null | Mỗi thẻ tối đa một lượt ôn chưa tự đánh giá |

**Chỉ mục tra cứu** đáng chú ý: `idx_quiz_attempts_history (quiz_id, student_id, started_at DESC)`, `idx_quiz_answers_attempt_id`, `idx_chat_rooms_assigned_staff`, `idx_chat_room_assignments_room (room_id, id DESC)`, `idx_class_requests_contact_phone` (V9, chỉ dòng có SĐT).

## 7. Lược đồ

ERD gồm 50 bảng nên được chia thành sáu hình theo nhóm nghiệp vụ. Bảng thuộc nhóm khác xuất hiện trong hình dưới dạng **bảng tham chiếu** (chỉ có cột khóa chính) để thấy đường khóa ngoại; cột đầy đủ của bảng đó ở hình của nhóm nó.

- *Hình 2.x: Lược đồ cơ sở dữ liệu – 1. Tài khoản và xác thực* (10 bảng)
- *Hình 2.x: … – 2. Hồ sơ gia sư* (8 bảng, tham chiếu `users`)
- *Hình 2.x: … – 3. Yêu cầu lớp và lớp học* (8 bảng, tham chiếu `parents`, `students`, `tutors`, `users`, `contracts`)
- *Hình 2.x: … – 4. Nhắn tin và đề xuất lớp học* (6 bảng, tham chiếu `parents`, `tutors`, `students`, `users`, `class_applications`)
- *Hình 2.x: … – 5. Học tập, quiz và ôn tập* (11 bảng, tham chiếu `classes`, `students`, `users`)
- *Hình 2.x: … – 6. Thanh toán và khiếu nại* (7 bảng, tham chiếu `classes`, `class_requests`, `users`)

Ngoài sáu hình theo nhóm, ERD toàn hệ thống (50 bảng, đủ 94 khóa ngoại) được vẽ trong Visual Paradigm CE 17.3, sơ đồ *ERD - Toan he thong* trong `So_Do/_nguon/EnglishPath_SoDo_DoAn.vpp`, ảnh xuất tại `So_Do/anh/04_erd.png`. Bản CE không có kiểu `jsonb` trong danh sách kiểu PostgreSQL, nên sáu cột jsonb (`audit_logs.details`, `trial_report_task_histories.details`, `chat_pii_events.detail`, `chat_outbox.payload`, `payment_transactions.raw_payload`, `payment_transaction_events.normalized_payload`) hiển thị là `text` và ghi `jsonb` ở trường *User type* của cột.

Ký hiệu trên ERD: `PK` khóa chính, `U` duy nhất, `N` cho phép null; đường nét đứt là quan hệ không định danh (khóa ngoại không thuộc khóa chính), đường liền là quan hệ định danh (khóa ngoại là khóa chính, như `employees.id`, `student_settings.student_id`, `contract_schedule_slots.contract_id`).

Kết quả thu được lược đồ cơ sở dữ liệu như các hình trên.

## 8. Mô tả chi tiết các bảng

Cột **Null**, **Mặc định**, **Ràng buộc** lấy theo migration đang chạy (V1–V11; V2 chỉ là dữ liệu mẫu). Dấu `–` là không có. Kiểu viết gọn: `timestamptz` = `timestamp with time zone`, `varchar` = `character varying`.

### 8.1. Tài khoản và xác thực

#### 8.1.1. Bảng `users` – Người dùng

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| username | varchar(50) | Không | – | UNIQUE | Tên đăng nhập |
| password_hash | varchar(255) | Có | – | – | Mật khẩu đã băm; trống với tài khoản không đặt mật khẩu |
| full_name | varchar(100) | Không | – | – | Họ và tên |
| email | varchar(255) | Có | – | UNIQUE | Địa chỉ email |
| phone | varchar(15) | Có | – | UNIQUE | Số điện thoại |
| date_of_birth | date | Có | – | – | Ngày sinh |
| gender | varchar(10) | Có | – | CHECK ∈ {MALE, FEMALE, OTHER} | Giới tính |
| avatar_url | varchar(500) | Có | – | – | Đường dẫn ảnh đại diện |
| role | varchar(20) | Không | – | CHECK ∈ {ADMIN, RECEPTIONIST, ACCOUNTANT, TUTOR, STUDENT, PARENT} | Vai trò trong hệ thống |
| status | varchar(20) | Không | – | CHECK ∈ {ACTIVE, INACTIVE} | Trạng thái tài khoản |
| must_change_password | boolean | Không | TRUE | – | Bắt buộc đổi mật khẩu ở lần đăng nhập tới |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

#### 8.1.2. Bảng `employees` – nhân viên

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã nhân viên trong hệ thống, trùng mã người dùng |
| employee_code | varchar(20) | Không | – | UNIQUE | Mã số nhân viên |
| hired_date | date | Có | – | – | Ngày vào làm |

#### 8.1.3. Bảng `parents` – phụ huynh

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| full_name | varchar(100) | Không | – | – | Họ và tên phụ huynh |
| phone | varchar(15) | Có | – | UNIQUE | Số điện thoại |
| email | varchar(100) | Có | – | – | Địa chỉ email |
| address | varchar(500) | Có | – | – | Địa chỉ |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| user_id | bigint | Có | – | FK → users.id, xóa thì đặt null; UNIQUE | Tài khoản đăng nhập của phụ huynh (nếu có) |
| purpose | varchar(255) | Có | – | – | Mục đích học do phụ huynh nhập |
| province | varchar(100) | Có | – | – | Tỉnh/thành phố |
| district | varchar(100) | Có | – | – | Quận/huyện |
| ward | varchar(100) | Có | – | – | Phường/xã |

#### 8.1.4. Bảng `students` – học sinh

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã học sinh, trùng mã người dùng |
| parent_id | bigint | Không | – | FK → parents.id | Phụ huynh của học sinh |
| school | varchar(200) | Có | – | – | Trường đang học |
| grade | varchar(20) | Có | – | – | Khối lớp |
| learning_goal | text | Có | – | – | Mục tiêu học tập |
| elo | integer | Không | 1000 | CHECK ≥ 0 | Điểm Elo dùng cho trò chơi hóa, ghi nhận kết quả luyện tập |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

#### 8.1.5. Bảng `student_settings` – Cài đặt của học sinh

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| student_id | bigint | Không | – | PK; FK → students.id, xóa theo | Học sinh sở hữu cài đặt |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

#### 8.1.6. Bảng `oauth_accounts` – Tài khoản liên kết Google

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| user_id | bigint | Không | – | FK → users.id, xóa theo; UNIQUE | Người dùng được liên kết |
| provider | varchar(20) | Không | – | UNIQUE (provider, provider_user_id); CHECK = GOOGLE | Nhà cung cấp đăng nhập |
| provider_user_id | varchar(255) | Không | – | UNIQUE (provider, provider_user_id) | Mã người dùng phía nhà cung cấp |
| email | varchar(255) | Có | – | – | Email trả về từ nhà cung cấp |
| avatar_url | varchar(500) | Có | – | – | Ảnh đại diện từ nhà cung cấp |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.1.7. Bảng `rocket_chat_accounts` – Tài khoản Rocket.Chat

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| user_id | bigint | Không | – | PK; FK → users.id, xóa theo | Người dùng sở hữu tài khoản chat |
| rocket_user_id | varchar(64) | Không | – | UNIQUE | Mã người dùng bên Rocket.Chat |
| rocket_username | varchar(100) | Không | – | UNIQUE | Tên đăng nhập bên Rocket.Chat |
| provisioned_at | timestamptz | Không | now() | – | Thời điểm cấp tài khoản |

#### 8.1.8. Bảng `invalidated_token` – JWT đã vô hiệu

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | varchar(255) | Không | – | PK | Mã JWT (jti) |
| expiry_time | timestamp(6) | Có | – | – | Thời điểm token hết hạn |

#### 8.1.9. Bảng `notifications` – Thông báo

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| user_id | bigint | Không | – | FK → users.id, xóa theo | Người nhận thông báo |
| title | varchar(200) | Không | – | – | Tiêu đề |
| content | text | Có | – | – | Nội dung |
| link_url | varchar(500) | Có | – | – | Đường dẫn mở khi bấm thông báo |
| link_entity_type | varchar(30) | Có | – | – | Loại đối tượng liên quan |
| link_entity_id | bigint | Có | – | – | Mã đối tượng liên quan |
| is_read | boolean | Không | FALSE | – | Đã đọc hay chưa |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.1.10. Bảng `audit_logs` – Nhật ký thao tác

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| user_id | bigint | Không | – | FK → users.id | Người thực hiện thao tác |
| action | varchar(50) | Không | – | – | Tên thao tác |
| entity_type | varchar(30) | Không | – | – | Loại đối tượng bị tác động |
| entity_id | bigint | Không | – | – | Mã đối tượng bị tác động |
| details | jsonb | Có | – | – | Dữ liệu chi tiết của thao tác |
| ip_address | varchar(45) | Có | – | – | Địa chỉ IP |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

### 8.2. Hồ sơ gia sư

#### 8.2.1. Bảng `tutors` – gia sư

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã gia sư, trùng mã người dùng |
| address | varchar(500) | Có | – | – | Địa chỉ hiện tại |
| university | varchar(200) | Có | – | – | Trường đại học |
| education_status | varchar(30) | Có | – | CHECK ∈ {STUDENT, GRADUATED, LECTURER} | Tình trạng học vấn |
| experience_years | smallint | Có | – | CHECK ≥ 0 | Số năm kinh nghiệm |
| bio | text | Có | – | – | Giới thiệu bản thân |
| video_url | varchar(500) | Có | – | – | Đường dẫn video giới thiệu |
| profile_status | varchar(20) | Không | – | CHECK ∈ {INCOMPLETE, PENDING, ACTIVE, INACTIVE, REJECTED} | Trạng thái hồ sơ |
| rejection_reason | text | Có | – | – | Lý do từ chối hồ sơ |
| reviewed_by | bigint | Có | – | FK → users.id | Nhân viên duyệt hồ sơ |
| reviewed_at | timestamptz | Có | – | – | Thời điểm duyệt |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| hometown | varchar(100) | Có | – | – | Quê quán |
| submitted_at | timestamptz | Có | – | – | Thời điểm gửi hồ sơ chờ duyệt |
| is_open_to_teaching | boolean | Không | TRUE | – | Đang sẵn sàng nhận lớp |
| storage_tier_id | bigint | Không | 1 | FK → storage_tiers.id | Gói lưu trữ đang dùng |
| storage_tier_expires_at | timestamptz | Có | – | – | Thời điểm gói lưu trữ hết hạn |

#### 8.2.2. Bảng `tutor_credentials` – Chứng chỉ, thành tích của gia sư

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| credential_type | varchar(20) | Không | – | CHECK ∈ {CERTIFICATE, ACHIEVEMENT} | Loại: chứng chỉ hoặc thành tích |
| title | varchar(200) | Không | – | – | Tên chứng chỉ/thành tích |
| score | varchar(20) | Có | – | – | Điểm số đạt được |
| description | text | Có | – | – | Mô tả |
| issued_at | date | Có | – | – | Ngày cấp |
| file_url | varchar(500) | Không | – | – | Đường dẫn tệp minh chứng |
| is_verified | boolean | Không | FALSE | – | Đã được xác minh |
| verified_by | bigint | Có | – | FK → users.id | Nhân viên xác minh |
| verified_at | timestamptz | Có | – | – | Thời điểm xác minh |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.2.3. Bảng `tutor_specialties` – Chuyên môn giảng dạy

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| specialty | varchar(100) | Không | – | – | Chuyên môn |
| grade_level | varchar(50) | Có | – | – | Cấp lớp giảng dạy |
| credential_id | bigint | Có | – | FK → tutor_credentials.id, xóa thì đặt null | Chứng chỉ làm minh chứng |
| is_verified | boolean | Không | FALSE | – | Đã được xác minh |
| verified_by | bigint | Có | – | FK → users.id | Nhân viên xác minh |
| verified_at | timestamptz | Có | – | – | Thời điểm xác minh |

#### 8.2.4. Bảng `tutor_prices` – Học phí của gia sư

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| teaching_mode | varchar(20) | Không | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức dạy |
| price_per_session | numeric(12,0) | Không | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| program | varchar(100) | Có | – | – | Chương trình dạy áp dụng mức phí |

#### 8.2.5. Bảng `tutor_service_areas` – Khu vực dạy

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| province | varchar(100) | Không | – | – | Tỉnh/thành phố |
| district | varchar(100) | Có | – | – | Quận/huyện |

#### 8.2.6. Bảng `tutor_availabilities` – Lịch rảnh của gia sư

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo; UNIQUE (tutor_id, day_of_week, time_slot) | Gia sư sở hữu |
| day_of_week | smallint | Không | – | UNIQUE (tutor_id, day_of_week, time_slot); CHECK 1–7 | Thứ trong tuần (1–7) |
| time_slot | varchar(20) | Không | – | UNIQUE (tutor_id, day_of_week, time_slot); CHECK ∈ {MORNING, AFTERNOON, EVENING} | Buổi: sáng, chiều, tối |

#### 8.2.7. Bảng `storage_tiers` – Gói lưu trữ

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| code | varchar(10) | Không | – | UNIQUE | Mã gói |
| name | varchar(50) | Không | – | – | Tên gói |
| quota_bytes | bigint | Không | – | CHECK ≥ 0 | Dung lượng cho phép (byte) |
| is_default | boolean | Không | FALSE | – | Là gói mặc định |
| is_paid | boolean | Không | FALSE | – | Là gói trả phí |

#### 8.2.8. Bảng `tutor_storage_subscriptions` – Lượt cấp gói lưu trữ cho gia sư

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư được cấp |
| tier_id | bigint | Không | – | FK → storage_tiers.id | Gói được cấp |
| duration_months | smallint | Có | – | CHECK ∈ {1, 3, 12} | Thời hạn (tháng) |
| granted_at | timestamptz | Không | now() | – | Thời điểm cấp |
| expires_at | timestamptz | Có | – | – | Thời điểm hết hạn |
| granted_by | bigint | Có | – | FK → users.id | Người cấp gói |

### 8.3. Yêu cầu lớp và lớp học

#### 8.3.1. Bảng `class_requests` – Lớp cần gia sư

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| parent_id | bigint | Có | – | FK → parents.id | Phụ huynh yêu cầu; trống với đơn tư vấn của khách |
| student_id | bigint | Có | – | FK → students.id | Học sinh sẽ học |
| class_requirement | text | Có | – | – | Yêu cầu về lớp học |
| teaching_mode | varchar(20) | Có | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức học |
| price_per_session | numeric(12,0) | Có | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| preferred_schedule | text | Có | – | – | Lịch học mong muốn |
| tutor_requirement | text | Có | – | – | Yêu cầu về gia sư |
| status | varchar(20) | Không | – | CHECK ∈ {NEW, OPEN, MATCHED, REMATCH, CANCELLED} | Trạng thái tin |
| cancel_reason | text | Có | – | – | Lý do hủy |
| created_by | bigint | Có | – | FK → users.id | Người tạo tin |
| handled_by | bigint | Có | – | FK → users.id | Nhân viên phụ trách |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| sessions_per_week | smallint | Có | – | CHECK > 0 | Số buổi mỗi tuần |
| fee_percentage | numeric(5,2) | Không | 40 | CHECK 0–50 | Tỷ lệ phí nhận lớp (%) |
| student_name | varchar(100) | Có | – | – | Tên học sinh (bản chụp) |
| student_grade | varchar(20) | Có | – | – | Khối lớp (bản chụp) |
| student_school | varchar(200) | Có | – | – | Trường học (bản chụp) |
| student_learning_goal | text | Có | – | – | Mục tiêu học (bản chụp) |
| source | varchar(20) | Không | 'STAFF' | CHECK ∈ {STAFF, POSTING, CONSULT} | Nguồn tạo tin |
| purpose | varchar(255) | Có | – | – | Mục đích học |
| province | varchar(100) | Có | – | – | Tỉnh/thành phố |
| district | varchar(100) | Có | – | – | Quận/huyện |
| no_applicant_reminded_at | timestamptz | Có | – | – | Thời điểm đã nhắc vì chưa có ứng viên |
| address | varchar(255) | Có | – | – | Địa chỉ học |
| gender_requirement | varchar(10) | Có | – | CHECK ∈ {MALE, FEMALE, ANY} | Yêu cầu giới tính gia sư |
| duration_type | varchar(20) | Có | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp: ngắn hạn hoặc thường xuyên |
| ward | varchar(100) | Có | – | – | Phường/xã |
| contact_name | varchar(100) | Có | – | – | Tên người liên hệ tư vấn |
| contact_phone | varchar(15) | Có | – | – | Số điện thoại liên hệ tư vấn |
| parent_hidden_at | timestamptz | Có | – | – | Thời điểm phụ huynh xóa tin khỏi danh sách của mình |
| applicant_notified_at | timestamptz | Có | – | – | Mốc thông báo ứng tuyển đã gửi gần nhất |

Ràng buộc mức bảng:

- Tin khác `NEW`, `CANCELLED` phải có `class_requirement`; tin khác `NEW`, `OPEN`, `CANCELLED` phải có `student_id`.
- Phải có `parent_id`, trừ đơn `CONSULT` ở trạng thái `NEW`/`CANCELLED` có `contact_phone`.

#### 8.3.2. Bảng `class_applications` – Đơn ứng tuyển

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_request_id | bigint | Không | – | FK → class_requests.id, xóa theo; UNIQUE (class_request_id, tutor_id) | Lớp được ứng tuyển |
| tutor_id | bigint | Không | – | FK → tutors.id; UNIQUE (class_request_id, tutor_id) | Gia sư ứng tuyển |
| message | text | Có | – | – | Lời nhắn khi ứng tuyển |
| status | varchar(20) | Không | 'APPLIED' | CHECK ∈ {APPLIED, SELECTED, REJECTED, TERMINATED} | Trạng thái ứng tuyển |
| applied_at | timestamptz | Không | now() | – | Thời điểm ứng tuyển |

#### 8.3.3. Bảng `classes` – Lớp học

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_request_id | bigint | Có | – | FK → class_requests.id; UNIQUE khi status ∈ {TRIAL, ACTIVE} | Lớp cần gia sư sinh ra lớp này |
| tutor_id | bigint | Không | – | FK → tutors.id | Gia sư dạy |
| student_id | bigint | Không | – | FK → students.id | Học sinh học |
| class_name | varchar(200) | Có | – | – | Tên lớp |
| status | varchar(20) | Không | – | CHECK ∈ {TRIAL, ACTIVE, COMPLETED, CANCELLED, TRIAL_FAIL} | Trạng thái lớp |
| teaching_mode | varchar(20) | Không | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức học |
| active_from | date | Có | – | – | Ngày lớp bắt đầu hoạt động |
| price_per_session | numeric(12,0) | Có | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| tutor_note | text | Có | – | – | Ghi chú của gia sư |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| sessions_per_week | smallint | Có | – | CHECK > 0 | Số buổi mỗi tuần |
| trial_date | date | Có | – | – | Ngày dạy thử |
| trial_start_time | time | Có | – | – | Giờ bắt đầu dạy thử |
| trial_end_time | time | Có | – | – | Giờ kết thúc dạy thử |
| trial_teaching_mode | varchar(20) | Có | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức dạy thử |
| trial_meeting_url | varchar(500) | Có | – | – | Đường dẫn phòng học trực tuyến buổi thử |
| trial_location | varchar(500) | Có | – | – | Địa điểm dạy thử |
| contract_id | bigint | Có | – | FK → contracts.id; UNIQUE | Hợp đồng dạy thử sinh ra lớp này |
| class_type | varchar(20) | Có | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp: ngắn hạn hoặc thường xuyên |
| fee_percentage | numeric(5,2) | Có | – | – | Tỷ lệ phí nhận lớp đã chốt (%) |
| end_date | date | Có | – | – | Ngày kết thúc lớp |

Ràng buộc mức bảng:

- Phải có `class_request_id` hoặc `contract_id`. Trên thực tế, lớp chỉ được tạo khi phụ huynh chấp nhận một hợp đồng (`contracts`) nên `contract_id` luôn có giá trị; `class_request_id` chỉ được gắn thêm khi hợp đồng đó phát sinh từ một đơn ứng tuyển (`class_applications`) cho tin đăng tìm gia sư — đây là liên kết truy vết nguồn gốc, không phải một đường tạo lớp riêng.
- Có giờ dạy thử thì phải có `trial_date`, `trial_end_time`; thử `ONLINE` phải có `trial_meeting_url`.
- `trial_start_time` < `trial_end_time`.

#### 8.3.4. Bảng `class_schedules` – Lịch học cố định

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo; UNIQUE (class_id, day_of_week, start_time) | Lớp áp dụng lịch |
| day_of_week | smallint | Không | – | UNIQUE (class_id, day_of_week, start_time); CHECK 1–7 | Thứ trong tuần (1–7) |
| start_time | time | Không | – | UNIQUE (class_id, day_of_week, start_time) | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |
| valid_from | date | Không | – | – | Ngày lịch bắt đầu hiệu lực |
| valid_to | date | Có | – | – | Ngày lịch hết hiệu lực |

Ràng buộc mức bảng:

- `start_time` < `end_time`.
- `valid_to` trống hoặc ≥ `valid_from`.

#### 8.3.5. Bảng `schedule_exceptions` – Ngoại lệ lịch học

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp liên quan |
| schedule_id | bigint | Không | – | FK → class_schedules.id, xóa theo; UNIQUE (schedule_id, exception_date) | Khung lịch bị thay đổi |
| exception_date | date | Không | – | UNIQUE (schedule_id, exception_date) | Ngày của buổi bị thay đổi |
| exception_type | varchar(20) | Không | – | CHECK ∈ {CANCELLED, RESCHEDULED} | Loại: nghỉ hoặc dời lịch |
| new_date | date | Có | – | – | Ngày học mới |
| new_start_time | time | Có | – | – | Giờ bắt đầu mới |
| new_end_time | time | Có | – | – | Giờ kết thúc mới |
| reason | text | Có | – | – | Lý do |
| created_by | bigint | Có | – | FK → users.id | Người tạo ngoại lệ |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.3.6. Bảng `trial_reports` – Báo cáo dạy thử

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo; UNIQUE | Lớp dạy thử |
| reported_by | bigint | Không | – | FK → users.id | Người gửi báo cáo |
| outcome | varchar(10) | Không | – | CHECK ∈ {SUCCESS, FAILED} | Kết quả dạy thử |
| note | text | Có | – | – | Ghi chú |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

Ràng buộc mức bảng:

- Kết quả `FAILED` phải có `note`.

#### 8.3.7. Bảng `trial_report_tasks` – Việc xử lý dạy thử thất bại

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| trial_report_id | bigint | Không | – | FK → trial_reports.id, xóa theo; UNIQUE | Báo cáo cần xử lý |
| status | varchar(20) | Không | 'PENDING' | CHECK ∈ {PENDING, IN_PROGRESS, RESOLVED} | Trạng thái xử lý |
| assigned_to | bigint | Có | – | FK → users.id | Nhân viên được giao |
| resolved_by | bigint | Có | – | FK → users.id | Nhân viên hoàn tất xử lý |
| resolved_at | timestamptz | Có | – | – | Thời điểm hoàn tất |
| resolution | text | Có | – | – | Kết quả xử lý |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

#### 8.3.8. Bảng `trial_report_task_histories` – Lịch sử xử lý dạy thử

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| task_id | bigint | Không | – | FK → trial_report_tasks.id, xóa theo | Việc xử lý liên quan |
| actor_id | bigint | Không | – | FK → users.id | Người thao tác |
| action | varchar(40) | Không | – | – | Thao tác đã thực hiện |
| details | jsonb | Có | – | – | Chi tiết thao tác |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

### 8.4. Nhắn tin và đề xuất lớp học

#### 8.4.1. Bảng `chat_rooms` – Phòng chat

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_type | varchar(20) | Không | – | CHECK ∈ {DIRECT, APPLICATION} | Loại phòng: trực tiếp hoặc theo ứng tuyển |
| parent_id | bigint | Không | – | FK → parents.id; UNIQUE (parent_id, tutor_id) khi room_type = DIRECT | Phụ huynh trong phòng |
| tutor_id | bigint | Không | – | FK → tutors.id; UNIQUE (parent_id, tutor_id) khi room_type = DIRECT | Gia sư trong phòng |
| class_application_id | bigint | Có | – | FK → class_applications.id, xóa thì đặt null; UNIQUE | Đơn ứng tuyển gắn với phòng |
| rocket_room_id | varchar(64) | Không | – | UNIQUE | Mã phòng bên Rocket.Chat |
| status | varchar(20) | Không | 'ACTIVE' | CHECK ∈ {ACTIVE, CLOSED} | Trạng thái phòng |
| last_message_at | timestamptz | Có | – | – | Thời điểm tin nhắn cuối |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| assigned_staff_id | bigint | Có | – | FK → users.id | Nhân viên đang phụ trách |
| assigned_at | timestamptz | Có | – | – | Thời điểm nhận phụ trách |
| assigned_by | bigint | Có | – | FK → users.id | Người giao phụ trách |
| disabled_at | timestamptz | Có | – | – | Thời điểm vô hiệu; trống là đang mở |
| disabled_by | bigint | Có | – | FK → users.id | Người vô hiệu phòng |
| disabled_reason | varchar(500) | Có | – | – | Lý do vô hiệu |

#### 8.4.2. Bảng `chat_room_assignments` – Lịch sử phụ trách phòng chat

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat |
| staff_id | bigint | Không | – | FK → users.id | Nhân viên phụ trách |
| assigned_by | bigint | Không | – | FK → users.id | Người thực hiện giao/gỡ |
| action | varchar(20) | Không | – | CHECK ∈ {ASSIGNED, REASSIGNED, RELEASED} | Hành động: giao, giao lại, trả lại |
| reason | varchar(500) | Có | – | – | Lý do |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.4.3. Bảng `contracts` – Hợp đồng dạy thử

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_id | bigint | Không | – | FK → chat_rooms.id; UNIQUE (room_id, version); UNIQUE (room_id, student_id) khi status = PENDING và có student_id; UNIQUE (room_id, lower(student_name)) khi status = PENDING và không có student_id | Phòng chat chứa đề xuất |
| tutor_id | bigint | Không | – | FK → tutors.id | Gia sư gửi đề xuất |
| version | smallint | Không | – | UNIQUE (room_id, version) | Số phiên bản đề xuất trong phòng |
| student_id | bigint | Có | – | FK → students.id; UNIQUE (room_id, student_id) khi status = PENDING và có student_id | Học sinh được đề xuất (nếu đã có tài khoản) |
| student_name | varchar(50) | Có | – | – | Tên học sinh (bản chụp) |
| student_grade | varchar(20) | Có | – | – | Khối lớp (bản chụp) |
| student_school | varchar(200) | Có | – | – | Trường học (bản chụp) |
| student_learning_goal | text | Có | – | – | Mục tiêu học (bản chụp) |
| class_type | varchar(20) | Không | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp |
| fee_percentage | numeric(5,2) | Không | – | – | Tỷ lệ phí nhận lớp (%) |
| price_per_session | numeric(12,0) | Không | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| trial_date | date | Không | – | – | Ngày dạy thử |
| trial_time_from | time | Không | – | – | Giờ bắt đầu dạy thử |
| trial_time_to | time | Không | – | – | Giờ kết thúc dạy thử |
| class_mode | varchar(20) | Không | – | CHECK ∈ {AT_HOME, ONLINE} | Hình thức học |
| note | text | Có | – | – | Ghi chú |
| status | varchar(20) | Không | 'PENDING' | CHECK ∈ {PENDING, ACCEPTED, REJECTED, CANCELLED, EXPIRED} | Trạng thái đề xuất |
| rejection_reason | text | Có | – | – | Lý do từ chối |
| decided_at | timestamptz | Có | – | – | Thời điểm phụ huynh quyết định |
| rocket_message_id | varchar(64) | Có | – | UNIQUE khi có giá trị | Mã tin nhắn Rocket.Chat tương ứng |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| expires_at | timestamptz | Không | – | – | Thời điểm đề xuất hết hạn |
| learning_address | varchar(500) | Có | – | – | Địa chỉ học |
| start_date | date | Không | – | – | Ngày bắt đầu học |

Ràng buộc mức bảng:

- Phải có `student_id` hoặc `student_name`.
- `trial_time_from` < `trial_time_to`.

#### 8.4.4. Bảng `contract_schedule_slots` – Khung lịch của hợp đồng

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| contract_id | bigint | Không | – | PK (contract_id, day_of_week); FK → contracts.id, xóa theo | Hợp đồng sở hữu khung lịch |
| day_of_week | smallint | Không | – | PK (contract_id, day_of_week); CHECK 1–7 | Thứ trong tuần (1–7) |
| start_time | time | Không | – | – | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |

Ràng buộc mức bảng:

- `start_time` < `end_time`.

#### 8.4.5. Bảng `chat_pii_events` – Sự kiện chặn thông tin liên hệ

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat xảy ra sự kiện |
| user_id | bigint | Có | – | FK → users.id | Người dùng liên quan |
| type | varchar(20) | Không | – | CHECK ∈ {PII_BLOCKED, PHONE_UNLOCKED, REVIEW_REINSTATED} | Loại sự kiện |
| detail | jsonb | Có | – | – | Chi tiết phát hiện |
| blocked_text | text | Có | – | – | Nội dung bị chặn |
| reviewed_by | bigint | Có | – | FK → users.id | Nhân viên xem xét |
| reviewed_at | timestamptz | Có | – | – | Thời điểm xem xét |
| review_note | text | Có | – | – | Ghi chú xem xét |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| rc_message_id | varchar(64) | Có | – | – | Mã tin nhắn Rocket.Chat bị chặn |

#### 8.4.6. Bảng `chat_outbox` – Hàng đợi tin hệ thống gửi sang Rocket.Chat

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| event_type | varchar(40) | Không | – | – | Loại sự kiện cần gửi |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat đích |
| payload | jsonb | Không | – | – | Nội dung cần gửi |
| status | varchar(20) | Không | 'PENDING' | CHECK ∈ {PENDING, SENT, FAILED} | Trạng thái gửi |
| attempts | integer | Không | 0 | – | Số lần đã thử gửi |
| next_attempt_at | timestamptz | Không | now() | – | Thời điểm thử lại tiếp theo |
| last_error | text | Có | – | – | Lỗi của lần thử gần nhất |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| sent_at | timestamptz | Có | – | – | Thời điểm gửi thành công |

### 8.5. Học tập, quiz và ôn tập

#### 8.5.1. Bảng `lessons` – Bài giảng

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp của bài giảng |
| title | varchar(200) | Có | – | – | Tiêu đề bài giảng |
| status | varchar(20) | Không | 'SCHEDULED' | CHECK ∈ {PUBLISHED, HIDDEN} | Trạng thái hiển thị |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

#### 8.5.2. Bảng `lesson_materials` – Tài liệu bài giảng

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| lesson_id | bigint | Không | – | FK → lessons.id, xóa theo | Bài giảng chứa tài liệu |
| uploaded_by | bigint | Không | – | FK → users.id | Người tải lên |
| file_name | varchar(255) | Không | – | – | Tên tệp |
| file_url | varchar(500) | Không | – | – | Đường dẫn tệp |
| file_type | varchar(20) | Có | – | CHECK ∈ {PDF, DOCX, IMAGE, AUDIO} | Loại tệp |
| file_size | bigint | Có | – | CHECK ≥ 0 | Kích thước (byte) |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.5.3. Bảng `teaching_logs` – Nhật ký buổi học

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo; UNIQUE (class_id, log_date, start_time) | Lớp được ghi nhật ký |
| log_date | date | Không | – | UNIQUE (class_id, log_date, start_time) | Ngày học |
| start_time | time | Không | – | UNIQUE (class_id, log_date, start_time) | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |
| knowledge | text | Có | – | – | Kiến thức đã dạy |
| homework | text | Có | – | – | Bài tập về nhà |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

Ràng buộc mức bảng:

- `start_time` < `end_time`.

#### 8.5.4. Bảng `quizzes` – Bài quiz

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| lesson_id | bigint | Không | – | FK → lessons.id, xóa theo | Bài giảng chứa quiz |
| title | varchar(200) | Có | – | – | Tiêu đề quiz |
| status | varchar(20) | Không | – | CHECK ∈ {DRAFT, ASSIGNED} | Trạng thái: nháp hoặc đã giao |
| source | varchar(20) | Không | – | CHECK ∈ {AI_DIRECT, IMPORTED} | Nguồn tạo quiz |
| total_questions | smallint | Có | – | CHECK ≥ 0 | Tổng số câu hỏi |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

#### 8.5.5. Bảng `quiz_questions` – Câu hỏi quiz

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| quiz_id | bigint | Không | – | FK → quizzes.id, xóa theo; UNIQUE (quiz_id, question_number) | Quiz chứa câu hỏi |
| question_number | smallint | Không | – | UNIQUE (quiz_id, question_number); CHECK > 0 | Số thứ tự câu |
| question_text | text | Không | – | – | Nội dung câu hỏi |
| option_a | varchar(500) | Không | – | – | Phương án A |
| option_b | varchar(500) | Không | – | – | Phương án B |
| option_c | varchar(500) | Không | – | – | Phương án C |
| option_d | varchar(500) | Không | – | – | Phương án D |
| correct_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Đáp án đúng |
| explanation | text | Có | – | – | Giải thích đáp án |
| cefr_level | varchar(5) | Có | – | CHECK ∈ {A1, A2, B1, B2, C1, C2} | Trình độ CEFR |
| skill_id | bigint | Có | – | FK → skills.id, xóa thì đặt null | Kỹ năng được kiểm tra |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.5.6. Bảng `quiz_attempts` – Lượt làm quiz

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| quiz_id | bigint | Không | – | FK → quizzes.id, xóa theo; UNIQUE (quiz_id, student_id) khi status = ACTIVE | Quiz được làm |
| student_id | bigint | Không | – | FK → students.id, xóa theo; UNIQUE (quiz_id, student_id) khi status = ACTIVE | Học sinh làm bài |
| started_at | timestamptz | Không | now() | – | Thời điểm bắt đầu |
| completed_at | timestamptz | Có | – | – | Thời điểm hoàn thành |
| status | varchar(20) | Không | – | CHECK ∈ {ACTIVE, COMPLETED} | Trạng thái lượt làm |
| correct_count | integer | Không | 0 | – | Số câu đúng |
| total_questions | integer | Không | – | – | Tổng số câu |
| elo_change | integer | Không | 0 | – | Tổng thay đổi Elo |

Ràng buộc mức bảng:

- `correct_count` ≥ 0 và `total_questions` ≥ 0.

#### 8.5.7. Bảng `quiz_answers` – Câu trả lời trong lượt làm

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| question_id | bigint | Không | – | FK → quiz_questions.id, xóa theo; UNIQUE (attempt_id, question_id) | Câu hỏi được trả lời |
| student_id | bigint | Không | – | FK → students.id | Học sinh trả lời |
| selected_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Phương án đã chọn |
| is_correct | boolean | Không | – | – | Trả lời đúng hay sai |
| elo_before | integer | Có | – | – | Elo trước khi trả lời |
| elo_after | integer | Có | – | – | Elo sau khi trả lời |
| elo_change | integer | Có | – | – | Chênh lệch Elo |
| next_review | timestamptz | Có | – | – | Thời điểm ôn lại tiếp theo |
| review_count | smallint | Có | 0 | CHECK ≥ 0 | Số lần đã ôn |
| easiness_factor | numeric(3,2) | Có | 2.50 | CHECK 1.30–2.50 | Hệ số độ dễ |
| answered_at | timestamptz | Không | now() | – | Thời điểm trả lời |
| last_reviewed_at | timestamptz | Có | – | – | Thời điểm ôn gần nhất |
| last_rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá gần nhất |
| review_interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| attempt_id | bigint | Không | – | FK → quiz_attempts.id, xóa theo; UNIQUE (attempt_id, question_id) | Lượt làm chứa câu trả lời |

Ràng buộc mức bảng:

- Khi có `elo_before`, `elo_after`: `elo_change` = `elo_after` − `elo_before`.

#### 8.5.8. Bảng `skills` – Kỹ năng

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| skill_code | varchar(50) | Không | – | UNIQUE | Mã kỹ năng |
| skill_name | varchar(100) | Không | – | – | Tên kỹ năng |
| category | varchar(50) | Có | – | CHECK ∈ {GRAMMAR, VOCABULARY, PRONUNCIATION, READING, WRITING, LISTENING, SPEAKING} | Nhóm kỹ năng |
| description | text | Có | – | – | Mô tả |

#### 8.5.9. Bảng `review_decks` – Bộ thẻ ôn tập

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo; UNIQUE (student_id, name) | Học sinh sở hữu |
| name | varchar(60) | Không | – | UNIQUE (student_id, name) | Tên bộ thẻ |
| is_default | boolean | Không | FALSE | – | Là bộ thẻ mặc định |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.5.10. Bảng `review_cards` – Thẻ ôn tập

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo; UNIQUE (student_id, deck_id, question_text, cefr_level) | Học sinh sở hữu |
| question_text | text | Không | – | UNIQUE (student_id, deck_id, question_text, cefr_level) | Nội dung câu hỏi |
| option_a | varchar(500) | Không | – | – | Phương án A |
| option_b | varchar(500) | Không | – | – | Phương án B |
| option_c | varchar(500) | Không | – | – | Phương án C |
| option_d | varchar(500) | Không | – | – | Phương án D |
| correct_answer | char(1) | Không | – | – | Đáp án đúng |
| explanation | text | Có | – | – | Giải thích đáp án |
| skill_name | varchar(100) | Có | – | – | Tên kỹ năng |
| cefr_level | varchar(10) | Có | – | UNIQUE (student_id, deck_id, question_text, cefr_level) | Trình độ CEFR |
| next_review | timestamptz | Có | – | – | Thời điểm ôn tiếp theo |
| review_count | smallint | Không | 0 | CHECK ≥ 0 | Số lần đã ôn |
| last_reviewed_at | timestamptz | Có | – | – | Thời điểm ôn gần nhất |
| last_rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá gần nhất |
| review_interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| deck_id | bigint | Không | – | FK → review_decks.id, xóa theo; UNIQUE (student_id, deck_id, question_text, cefr_level) | Bộ thẻ chứa thẻ |

#### 8.5.11. Bảng `spaced_repetition_reviews` – Lượt ôn tập ngắt quãng

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo; UNIQUE (student_id, card_id) khi rating trống | Học sinh ôn tập |
| selected_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Phương án đã chọn |
| is_correct | boolean | Không | – | – | Trả lời đúng hay sai |
| rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá |
| answered_at | timestamptz | Không | now() | – | Thời điểm trả lời |
| rated_at | timestamptz | Có | – | – | Thời điểm tự đánh giá |
| next_review | timestamptz | Có | – | – | Thời điểm ôn tiếp theo |
| interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| card_id | bigint | Không | – | FK → review_cards.id, xóa theo; UNIQUE (student_id, card_id) khi rating trống | Thẻ được ôn |

Ràng buộc mức bảng:

- `rating`, `rated_at`, `next_review`, `interval_seconds` cùng trống hoặc cùng có giá trị.

### 8.6. Thanh toán và khiếu nại

#### 8.6.1. Bảng `payments` – Khoản phí nhận lớp

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id | Lớp phát sinh khoản phí |
| payer_type | varchar(20) | Không | – | CHECK ∈ {TUTOR, PARENT} | Bên trả phí |
| fee_percentage | numeric(5,2) | Có | – | CHECK 0–50 | Tỷ lệ phí đã chốt (%) |
| amount | numeric(12,0) | Có | – | CHECK ≥ 0 | Số tiền phải trả (VND) |
| payment_method | varchar(20) | Có | – | CHECK = PAYOS_QR | Phương thức thanh toán |
| status | varchar(20) | Không | – | CHECK ∈ {UNPAID, PENDING, PAID, FAILED, CANCELLED, EXPIRED} | Trạng thái khoản phí |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| paid_at | timestamptz | Có | – | – | Thời điểm thanh toán |
| paid_transaction_id | bigint | Có | – | UNIQUE khi có giá trị | Giao dịch đã đóng khoản phí (không có khóa ngoại) |

Ràng buộc mức bảng:

- `PAID` phải có `paid_at`, `paid_transaction_id`; chưa `PAID` thì `paid_transaction_id` trống.

#### 8.6.2. Bảng `payment_transactions` – Giao dịch thanh toán

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| payment_id | bigint | Có | – | FK → payments.id | Khoản phí liên kết |
| provider | varchar(20) | Không | – | UNIQUE (provider, provider_order_code); CHECK = PAYOS | Cổng thanh toán |
| provider_order_code | varchar(100) | Không | – | UNIQUE (provider, provider_order_code) | Mã đơn phía cổng thanh toán |
| requested_amount | numeric(12,0) | Không | – | – | Số tiền yêu cầu (VND) |
| received_amount | numeric(12,0) | Có | – | – | Số tiền thực nhận (VND) |
| payer_account | varchar(200) | Có | – | – | Tài khoản người chuyển |
| transfer_description | text | Có | – | – | Nội dung chuyển khoản |
| status | varchar(20) | Không | – | CHECK ∈ {PENDING, PAID, FAILED, CANCELLED, EXPIRED, ORPHAN, ANOMALY, REFUNDED} | Trạng thái giao dịch |
| raw_payload | jsonb | Có | – | – | Dữ liệu gốc từ cổng thanh toán |
| anomaly_note | text | Có | – | – | Ghi chú bất thường |
| linked_by | bigint | Có | – | FK → users.id | Nhân viên liên kết thủ công |
| linked_at | timestamptz | Có | – | – | Thời điểm liên kết |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| notified_at | timestamptz | Có | – | – | Thời điểm nhận thông báo từ cổng thanh toán |
| paid_at | timestamptz | Có | – | – | Thời điểm thanh toán thành công |
| cancelled_at | timestamptz | Có | – | – | Thời điểm hủy |
| expired_at | timestamptz | Có | – | – | Thời điểm ghi nhận hết hạn |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| expires_at | timestamptz | Có | – | – | Hạn thanh toán |
| checkout_url | text | Có | – | – | Đường dẫn trang thanh toán |
| qr_code | text | Có | – | – | Dữ liệu mã QR |

Ràng buộc mức bảng:

- `requested_amount` ≥ 0; `received_amount` trống hoặc ≥ 0.

#### 8.6.3. Bảng `payment_transaction_events` – Sự kiện của giao dịch

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| transaction_id | bigint | Không | – | FK → payment_transactions.id, xóa theo; UNIQUE (transaction_id, provider_event_id) khi provider_event_id có giá trị | Giao dịch liên quan |
| previous_status | varchar(20) | Có | – | – | Trạng thái trước |
| new_status | varchar(20) | Không | – | – | Trạng thái sau |
| event_type | varchar(40) | Không | – | – | Loại sự kiện |
| provider_event_id | varchar(150) | Có | – | UNIQUE (transaction_id, provider_event_id) khi provider_event_id có giá trị | Mã sự kiện phía cổng thanh toán |
| idempotency_key | varchar(200) | Không | – | UNIQUE | Khóa chống xử lý trùng |
| normalized_payload | jsonb | Có | – | – | Dữ liệu sự kiện đã chuẩn hóa |
| actor_id | bigint | Có | – | FK → users.id | Người thao tác (trống nếu do hệ thống) |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.6.4. Bảng `platform_fee_policies` – Chính sách phí nền tảng

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_type | varchar(20) | Không | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp áp dụng |
| fee_percentage | numeric(5,2) | Không | – | CHECK 0–50 | Tỷ lệ phí (%) |
| effective_from | timestamptz | Không | now() | – | Thời điểm bắt đầu hiệu lực |
| active | boolean | Không | TRUE | – | Đang áp dụng |
| created_by | bigint | Có | – | FK → users.id | Người tạo chính sách |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.6.5. Bảng `complaints` – Khiếu nại

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Có | – | FK → classes.id | Lớp bị khiếu nại |
| complainant_name | varchar(100) | Không | – | – | Tên người khiếu nại |
| complainant_phone | varchar(15) | Không | – | – | Số điện thoại người khiếu nại |
| complainant_role | varchar(20) | Không | – | CHECK ∈ {PARENT, TUTOR, STUDENT} | Vai trò người khiếu nại |
| complaint_type | varchar(30) | Không | – | CHECK ∈ {REFUND, NON_REFUND} | Loại: hoàn tiền hoặc không hoàn tiền |
| complaint_content | text | Không | – | – | Nội dung khiếu nại |
| status | varchar(20) | Không | – | CHECK ∈ {PENDING, PROCESSING, RESOLVED, CANCELLED} | Trạng thái xử lý |
| resolution | text | Có | – | – | Kết quả giải quyết |
| received_by | bigint | Không | – | FK → users.id | Nhân viên tiếp nhận |
| resolved_by | bigint | Có | – | FK → users.id | Nhân viên giải quyết |
| resolved_at | timestamptz | Có | – | – | Thời điểm giải quyết |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| class_request_id | bigint | Không | – | FK → class_requests.id | Lớp cần gia sư liên quan |
| request_outcome | varchar(20) | Có | – | – | Hướng xử lý tin: tìm lại gia sư hoặc hủy |

Ràng buộc mức bảng:

- `request_outcome` ∈ {REMATCH, CANCELLED}, chỉ có khi khiếu nại `NON_REFUND` đã `RESOLVED`.
- Khiếu nại `REFUND` phải có `class_id`.
- Trạng thái `RESOLVED` phải có `resolved_by`, `resolved_at`.

#### 8.6.6. Bảng `complaint_attachments` – Tệp đính kèm khiếu nại

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| complaint_id | bigint | Không | – | FK → complaints.id, xóa theo | Khiếu nại chứa tệp |
| file_url | varchar(500) | Không | – | – | Đường dẫn tệp |
| file_name | varchar(255) | Có | – | – | Tên tệp |
| uploaded_by | bigint | Không | – | FK → users.id | Người tải lên |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### 8.6.7. Bảng `refunds` – Hoàn tiền

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| complaint_id | bigint | Không | – | FK → complaints.id; UNIQUE khi status ∈ {PENDING, PAID} | Khiếu nại phát sinh hoàn tiền |
| payment_id | bigint | Không | – | FK → payments.id | Khoản phí được hoàn |
| requested_amount | numeric(12,0) | Không | – | CHECK > 0 | Số tiền đề xuất hoàn (VND) |
| approved_amount | numeric(12,0) | Có | – | – | Số tiền được duyệt (VND) |
| recipient_name | varchar(100) | Không | – | – | Tên người nhận |
| bank_name | varchar(100) | Không | – | – | Ngân hàng nhận |
| bank_account_number | varchar(30) | Không | – | – | Số tài khoản nhận |
| status | varchar(20) | Không | 'PENDING' | CHECK ∈ {PENDING, PAID, REJECTED} | Trạng thái hoàn tiền |
| reject_reason | text | Có | – | – | Lý do từ chối |
| proof_url | varchar(500) | Có | – | – | Đường dẫn minh chứng chuyển tiền |
| requested_by | bigint | Không | – | FK → users.id | Người lập đề xuất |
| processed_by | bigint | Có | – | FK → users.id | Người xử lý |
| processed_at | timestamptz | Có | – | – | Thời điểm xử lý |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

Ràng buộc mức bảng:

- `approved_amount` trống hoặc > 0 và ≤ `requested_amount`.
- `PAID` phải có `approved_amount`, `proof_url`, `processed_by`, `processed_at`.
- `REJECTED` phải có `reject_reason`.
- `processed_by` khác `requested_by`.
