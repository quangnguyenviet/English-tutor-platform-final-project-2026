# Đặc tả biểu đồ lớp và ERD theo module

Nguồn: `backend/src/main/resources/db/migration` (V1–V14) và `backend/src/main/java/.../module`, nhánh `dev` (`2a69138`). Mỗi module làm xong đặc tả mới vẽ.

## Module 1 – Tài khoản

Sơ đồ: `CD-PT-1`, `CD-TK-1`, `ERD-1`. Hộp ngoài module (chỉ tên): `Tutor` / `tutors`.

- ERD: `users`, `employees`, `parents`, `students`, `oauth_accounts`. Cột giữ như sơ đồ cũ, chỉ sửa ký hiệu cho phép rỗng theo migration. Bảng kỹ thuật chỉ ở phụ lục: `invalidated_token`, `rocket_chat_accounts`, `notifications`, `audit_logs`, `student_settings`.
- Quan hệ: `users` 1–0..1 `employees`, `students` (chung khóa chính), `parents` (qua `user_id`), `oauth_accounts` (`user_id` duy nhất); `parents` 1–n `students`.
- Lớp: `Employee`, `Student`, `Tutor` kế thừa `User`; `User` 0..1–0..1 `Parent`; `Parent` 1–* `Student`; `Employee` 0..1–* `Tutor` (người duyệt). `OAuthAccount` không vẽ ở biểu đồ lớp.
- Đổi so với sơ đồ cũ: bỏ `Student.autoReviewWrong` và `updateReviewSettings()` (không còn trong mã).
- Phương thức pha thiết kế: `User`: `authenticate()`, `changePassword()`, `logout()`; `Employee`: `createEmployee()`, `updateStatus()`, `getEmployees()`; `Parent`: `saveProfile()`, `ensureParent()`, `lookup()`; `Student`: `ensureStudent()`, `updateMyProfile()`.

## Module 2 – Hồ sơ gia sư

Sơ đồ: `CD-PT-2`, `CD-TK-2`, `ERD-2`. Hộp ngoài module (chỉ tên): `User` / `users`.

### ERD (cột đổi so với sơ đồ cũ)

| Bảng | Thay đổi |
|---|---|
| tutors | thêm `major` varchar(200), `bank_account_name` varchar(100), `bank_name` varchar(100), `bank_account_number` varchar(30); bỏ `experience_years` |
| tutor_experiences (mới) | `id` bigint PK; `tutor_id` bigint FK NOT NULL; `role` varchar(150) NOT NULL; `organization` varchar(150); `period` varchar(100); `created_at` timestamptz NOT NULL |

7 bảng còn lại (`tutor_credentials`, `tutor_specialties`, `tutor_prices`, `tutor_service_areas`, `tutor_availabilities`, `storage_tiers`, `tutor_storage_subscriptions`) giữ như sơ đồ cũ.

Quan hệ: `users` 1–0..1 `tutors` (chung khóa chính); `tutors` 1–n sáu bảng hồ sơ và `tutor_storage_subscriptions`; `storage_tiers` 1–n `tutors`, 1–n `tutor_storage_subscriptions`; `tutor_credentials` 0..1–n `tutor_specialties`; `users` 0..1–n qua `reviewed_by`, `verified_by`, `granted_by`.

### Lớp

`Tutor` kế thừa `User`. Hợp thành: `Tutor` với `TutorCredential`, `TutorSpecialty`, `TutorPrice`, `TutorServiceArea`, `TutorAvailability`, `TutorExperience`. Kết hợp (pha phân tích) / kết tập (pha thiết kế): `StorageTier`–`Tutor` (1–*), `StorageTier`–`TutorStorageSubscription` (1–*), `Tutor`–`TutorStorageSubscription` (1–*), `TutorCredential`–`TutorSpecialty` (0..1–*).

| Lớp | Thuộc tính đổi | Phương thức pha thiết kế (theo service) |
|---|---|---|
| Tutor | thêm `major`, `bankAccountName`, `bankName`, `bankAccountNumber`; bỏ `experienceYears` | `getProfile()`, `upsertProfile()`, `uploadAvatar()`, `submitForReview()`, `cancelProfileForReview()`, `setOpenToTeaching()`, `updateBankAccount()`, `searchTutors()`, `approve()`, `reject()`, `updateStatus()`, `searchActiveTutors()` |
| TutorExperience (mới) | `role`, `organization`, `period`; pha thiết kế thêm `id`, `createdAt`; `Tutor` thêm `experiences` | – |
| TutorCredential | giữ | `uploadCredentialFiles()` |
| TutorStorageSubscription | giữ | `getStorageSubscriptions()` |
| StorageTier | giữ | `getMyStorage()` |
| TutorSpecialty, TutorPrice, TutorServiceArea, TutorAvailability | giữ | không có (lưu qua `Tutor.upsertProfile()`) |

## Module 3 – Yêu cầu lớp và lớp học

Sơ đồ: `CD-PT-3`, `CD-TK-3`, `ERD-3`. Hộp ngoài module (chỉ tên): `Parent`, `Student`, `Tutor`, `Employee`, `Contract` / `parents`, `students`, `tutors`, `users`, `contracts`.

- ERD: `class_requests`, `class_request_events` (mới), `class_applications`, `classes`, `class_schedules`, `schedule_exceptions`, `trial_reports`, `trial_report_tasks`. Chỉ ở phụ lục: `trial_report_task_histories`.
- Đổi so với sơ đồ cũ: `class_requests` thêm `assigned_staff_id`, `assigned_at`, `unassigned_reminded_at`; ký hiệu cho phép rỗng của 7 bảng sửa theo migration.
- Quan hệ: `class_requests` 1–n `class_applications`, `class_request_events`; 0..1–n `classes`; `classes` 1–n `class_schedules`, `schedule_exceptions`, `trial_reports`; `class_schedules` 1–n `schedule_exceptions`; `trial_reports` 1–0..1 `trial_report_tasks` (`trial_report_id` duy nhất); `classes` 1–n `trial_reports` (ràng buộc duy nhất theo lớp đã bỏ).
- Lớp: `ClassRequestEvent` không vẽ ở biểu đồ lớp phân tích. `ClassSchedule` thuộc `TutoringClass` (hợp thành), `ScheduleException` thuộc `ClassSchedule`.

| Lớp | Phương thức pha thiết kế (theo service) |
|---|---|
| ClassRequest | `create()`, `update()`, `publish()`, `selectTutor()`, `complete()`, `rematch()`, `cancel()`, `claim()`, `release()`, `autoAssign()` |
| ClassApplication | `apply()`, `withdrawApplication()`, `getMyApplications()` |
| TutoringClass | `getMyClasses()`, `getClassDetail()`, `upsertTrialSlot()`, `finalizeSchedule()` |
| ClassSchedule | `updateSchedule()`, `listOccurrences()` |
| ScheduleException | `createException()`, `deleteException()` |
| TrialReport | `submit()`, `reject()` |
| TrialReportTask | `assignSelf()`, `unassign()`, `assign()`, `changeStatus()`, `rematch()`, `cancelClass()`, `rejectReport()` |

## Module 4 – Nhắn tin và hợp đồng

Sơ đồ: `CD-PT-4`, `CD-TK-4`, `ERD-4`. Hộp ngoài module (chỉ tên): `Parent`, `Tutor`, `Student`, `Employee`, `ClassApplication`, `TutoringClass`.

- ERD: `chat_rooms`, `chat_room_assignments`, `contracts`, `contract_schedule_slots`, `class_chat_rooms` (mới). Chỉ ở phụ lục: `chat_pii_events`, `chat_outbox`.
- Cột cần có: `chat_rooms.parent_hidden_at`; `class_chat_rooms` (`class_id` int8, `rocket_room_id` varchar(64), `created_at`, `last_message_at` được rỗng).
- Quan hệ: `parents`, `tutors` 1–n `chat_rooms`; `class_applications` 0..1–n `chat_rooms`; `chat_rooms` 1–n `chat_room_assignments`, `contracts`; `contracts` 1–n `contract_schedule_slots`, 0..1–n `classes` (qua `classes.contract_id`; mọi lớp đều tạo qua hợp đồng được chấp nhận, `classes.class_request_id` chỉ là liên kết truy vết tùy chọn khi hợp đồng đó phát sinh từ một đơn ứng tuyển); `students` 0..1–n `contracts`; `classes` 1–0..1 `class_chat_rooms`; `users` qua `assigned_staff_id`, `assigned_by`, `disabled_by`, `staff_id`.
- Lớp phân tích: `ChatRoom`, `Contract`, `ContractScheduleSlot`. `ChatRoomAssignment`, `ClassChatRoom` chỉ ở ERD và pha thiết kế.

| Lớp | Phương thức pha thiết kế (theo service) |
|---|---|
| ChatRoom | `openDirectRoom()`, `openApplicationRoom()`, `listMyRooms()`, `getDetail()`, `hideForParent()`, `disableRoom()`, `enableRoom()`, `assignRoom()` |
| Contract | `create()`, `accept()`, `reject()`, `withdraw()`, `listByRoom()` |
| ContractScheduleSlot | không có (tạo cùng `Contract`) |
| ChatRoomAssignment | `record()` |
| ClassChatRoom | `myChats()`, `list()`, `send()` |

## Module 5 – Học tập, quiz và ôn tập

Sơ đồ: `CD-PT-5`, `CD-TK-5`, `ERD-5`. Hộp ngoài module (chỉ tên): `TutoringClass`, `Student`, `User`.

- ERD: `lessons`, `lesson_materials`, `teaching_logs`, `class_skills` (mới), `quizzes`, `quiz_questions`, `quiz_attempts`, `quiz_answers`, `review_decks`, `review_cards`, `spaced_repetition_reviews`.
- Đổi so với sơ đồ cũ: bỏ bảng `skills` và `quiz_questions.skill_id`; thêm `quiz_questions.class_skill_id`; `quizzes.deadline`, `tutor_note`; `review_cards.easiness_factor`, `repetitions`, `lapses`; `spaced_repetition_reviews.quality`, `response_ms`.
- Quan hệ: `classes` 1–n `lessons`, `teaching_logs`, `class_skills`; `lessons` 1–n `lesson_materials`, `quizzes`; `quizzes` 1–n `quiz_questions`, `quiz_attempts`; `class_skills` 0..1–n `quiz_questions`; `quiz_attempts` 1–n `quiz_answers`; `quiz_questions` 1–n `quiz_answers`; `students` 1–n `quiz_attempts`, `quiz_answers`, `review_decks`, `review_cards`, `spaced_repetition_reviews`; `review_decks` 1–n `review_cards`; `review_cards` 1–n `spaced_repetition_reviews`; `users` qua `uploaded_by`, `created_by`.
- Lớp: `ClassSkill` thay `Skill`.

| Lớp | Phương thức pha thiết kế (theo service) |
|---|---|
| Lesson | `createLesson()`, `updateLesson()`, `deleteLesson()`, `listLessons()` |
| LessonMaterial | `uploadMaterial()`, `deleteMaterial()`, `getMaterialAccessUrl()` |
| TeachingLog | `saveLog()`, `deleteLog()`, `listLogs()` |
| ClassSkill | `createClassSkill()`, `addSystemClassSkill()`, `listClassSkills()` |
| Quiz | `createQuizForLesson()`, `updateQuiz()`, `assignQuiz()`, `revokeQuiz()`, `getQuizDetail()` |
| QuizAttempt | `startAttempt()`, `submitAttempt()`, `getAttempts()`, `getResult()` |
| QuizAnswer | `answer()` |
| ReviewDeck | `getReviewDecks()`, `createReviewDeck()`, `renameReviewDeck()`, `deleteReviewDeck()` |
| ReviewCard | `addReviewCard()`, `getDueReviews()`, `getReviewList()` |
| SpacedRepetitionReview | `answerReview()`, `getReviewStats()` |

## Module 6 – Thanh toán và khiếu nại

Sơ đồ: `CD-PT-6`, `CD-TK-6`, `ERD-6`. Hộp ngoài module (chỉ tên): `TutoringClass`, `ClassRequest`, `User` / `Employee`.

- ERD: `payments`, `payment_transactions`, `payment_transaction_events`, `platform_fee_policies`, `tutor_payouts` (mới), `complaints`, `complaint_attachments`, `refunds`.
- Đổi so với sơ đồ cũ: bỏ `payment_transactions.expired_at` (còn `expires_at`); thêm `payments.public_token`, `due_date`; `payment_transactions.bank_bin`, `bank_account_number`, `bank_account_name`; `complaints.case_type`, `desired_outcome`, `sessions_taught`, `reject_reason`; `refunds.transfer_type`.
- Quan hệ: `classes` 1–n `payments`; `payments` 1–n `payment_transactions`, `tutor_payouts`, `refunds`; `payment_transactions` 1–n `payment_transaction_events`; `classes`, `class_requests` 0..1–n `complaints`; `complaints` 1–n `complaint_attachments`, `refunds`; 0..1–n `tutor_payouts`; `users` qua `linked_by`, `actor_id`, `created_by`, `tutor_id`, `paid_by`, `received_by`, `resolved_by`, `uploaded_by`, `requested_by`, `processed_by`.

| Lớp | Phương thức pha thiết kế (theo service) |
|---|---|
| Payment | `createForClass()`, `getMyPayments()`, `search()`, `getDetail()`, `markPaid()` |
| PaymentTransaction | `createQr()`, `handleWebhook()`, `syncPending()`, `linkTransaction()` |
| PaymentTransactionEvent | `transactionTimeline()` |
| PlatformFeePolicy | `currentPercentage()`, `addPolicy()`, `listHistory()` |
| TutorPayout | `createTutorPayout()`, `listForTutor()`, `pay()` |
| Complaint | `create()`, `update()`, `cancel()`, `reject()`, `preview()`, `resolve()` |
| Refund | `search()`, `getDetail()`, `pay()`, `reject()` |
