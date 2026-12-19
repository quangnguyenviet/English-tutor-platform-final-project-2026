# EnglishPath — Thiết kế ERD mới

> **Tác giả:** Chuyên gia kiến trúc phần mềm  
> **Ngày tạo:** 12/10/2026  
> **Phiên bản:** 3.1 — module ôn tập SRS: `spaced_repetition_reviews` (V21), `review_cards` (V24, snapshot câu hỏi), `review_decks` (V26), `student_settings` (V25); chi tiết tin đăng: `class_requests.address`/`gender_requirement`/`duration_type` (V28), `contracts.learning_address` (V29); gói lưu trữ gia sư: `storage_tiers` + `tutor_storage_subscriptions` (V30), `tutors.storage_tier_id`/`storage_tier_expires_at`. Bản 3.0 — khiếu nại: thêm loại `NON_REFUND`, `complaints.class_request_id` (luôn gắn một lớp cần gia sư), `request_outcome`, `class_id` nullable (migration V22). Bản 2.9: một SĐT là một phụ huynh: `parents.phone` có `UNIQUE`, lưu dạng `0xxxxxxxxx` (migration V20). Bản 2.8: gộp Đơn ghép lớp vào Lớp cần gia sư (migration V19): lớp `OPEN` được phép chưa có `student_id`, tài khoản học sinh tạo khi vào dạy thử. Bản 2.7: refactor theo kế hoạch `plan-refactor-lessons-logs` (migration V16): đổi `sessions` thành `lessons` (bài giảng "driver" nhúng vào lớp, CHỈ quan hệ `class_id` + `title` + `status` PUBLISHED/HIDDEN — bỏ hết ngày/giờ, `is_trial`, `teaching_mode`/`meeting_url`/`location` và 2 cột log); tách nhật ký dạy học thành bảng mới `teaching_logs` (chỉ `class_id` + `log_date` + `start_time` + knowledge/homework, UNIQUE theo ô ca — C-15'); các cột ca thử chuyển lên `classes` (6 cột `trial_*`, R-TRIAL — chỉ khi `status = TRIAL`); đổi tên bảng con `session_materials` → `lesson_materials`, `quizzes.session_id` → `lesson_id`, `session_exceptions` → `schedule_exceptions`; bỏ luồng "vật chất hóa ô ảo" (không còn tạo session on-demand, chỉ tạo bài giảng ở tab riêng); `ai_chat_messages` (Mongo) soft-link `session_id` → `lesson_id`. (2.6: bổ sung bảng `session_exceptions` (V13: lớp overlay cho ô ảo của lịch cố định), `classes.sessions_per_week` (V11) và bảng hạ tầng `invalidated_token`; mô tả lại cơ chế "ô ảo". (2.5: `class_schedules` bổ sung `valid_from` (DATE, NOT NULL) + `valid_to` (DATE, NULL = không giới hạn): khoảng hiệu lực **từng ca** dùng để render lịch và kiểm tra session on-demand, thay thế vai trò render của `classes.active_from` (trường này chỉ còn ghi nhận ngày kích hoạt lớp). (2.4: bảng `class_requests` bổ sung `sessions_per_week` (số buổi/tuần) và `fee_percentage` (tỷ lệ phí nhận lớp, DEFAULT 40, 0–50, migration V10) + trạng thái `REMATCH` (ghép lại sau khi dạy thử thất bại); `class_applications` thêm trạng thái `TERMINATED` (dạy thử không thành công, loại khỏi danh sách ứng viên); `tutors` thêm `is_open_to_teaching` (migration V10). (2.3: bổ sung `tutors.submitted_at` (V4); làm rõ kế thừa `users` → `tutors`/`employees`/`students`; ghi luồng form công khai) (2.2: bỏ `current_address` khỏi `tutors` — V3; giữ `hometown` — V2)
> **Cơ sở dữ liệu:** PostgreSQL (40 bảng nghiệp vụ + 1 bảng hạ tầng `invalidated_token` = 41 bảng, cùng 1 view `v_student_skill_stats`) + MongoDB (1 collection `ai_chat_messages`)

---

## Mục lục

1. [Tổng quan kiến trúc dữ liệu](#1-tổng-quan-kiến-trúc-dữ-liệu)
2. [Chi tiết các bảng — Thuộc tính, Kiểu dữ liệu & Giải thích](#2-chi-tiết-các-bảng)
   - 2.1 [Nhóm 1: Tài khoản & Người dùng](#21-nhóm-1-tài-khoản--người-dùng)
   - 2.2 [Nhóm 2: Hồ sơ Gia sư](#22-nhóm-2-hồ-sơ-gia-sư)
   - 2.3 [Nhóm 3: Yêu cầu & Ghép lớp](#23-nhóm-3-yêu-cầu--ghép-lớp)
   - 2.4 [Nhóm 4: Lớp học & Bài giảng](#24-nhóm-4-lớp-học--bài-giảng)
   - 2.5 [Nhóm 5: Quiz, Elo & Student Knowledge Profile](#25-nhóm-5-quiz-elo--student-knowledge-profile)
   - 2.6 [Nhóm 6: Tài chính & Khiếu nại](#26-nhóm-6-tài-chính--khiếu-nại)
   - 2.7 [Nhóm 7: Hệ thống](#27-nhóm-7-hệ-thống)
   - 2.7b [Nhóm 8: Nhắn tin & Đề xuất lớp học (MSG)](#27b-nhóm-8-nhắn-tin--đề-xuất-lớp-học-msg)
   - 2.8 [MongoDB Collection](#28-mongodb-collection)
3. [Sơ đồ ERD (Mermaid)](#3-sơ-đồ-erd)
4. [Giải thích mối quan hệ giữa các bảng](#4-giải-thích-mối-quan-hệ-giữa-các-bảng)
5. [Ràng buộc nghiệp vụ quan trọng](#5-ràng-buộc-nghiệp-vụ-quan-trọng)

---

## 1. Tổng quan kiến trúc dữ liệu

Hệ thống EnglishPath chia cơ sở dữ liệu thành **7 nhóm bảng** trong PostgreSQL và **1 collection** trong MongoDB, phục vụ 5 vai trò: **Admin (Quản trị viên)**, **Receptionist (Lễ tân)**, **Accountant (Kế toán)**, **Tutor (Gia sư)** và **Student (Học sinh)** — cùng đối tượng **Parent (Phụ huynh)** (có tài khoản từ MSG, V23, đăng nhập Google).

```
Nhóm 1  │ Tài khoản & Người dùng          │ users, employees, parents, students,
        │                                  │ oauth_accounts (V23)
Nhóm 2  │ Hồ sơ Gia sư                    │ tutors, tutor_credentials, tutor_specialties,
        │                                  │ tutor_prices, tutor_availabilities, tutor_service_areas,
        │                                  │ storage_tiers, tutor_storage_subscriptions (V30)
Nhóm 3  │ Yêu cầu & Ghép lớp             │ class_requests, class_applications
Nhóm 4  │ Lớp học & Bài giảng             │ classes (kèm ca thử trial_*), class_schedules, lessons,
        │                                  │ lesson_materials, teaching_logs, schedule_exceptions
Nhóm 5  │ Quiz, Elo & SKP                 │ skills, quizzes, quiz_questions, quiz_answers,
        │                                  │ spaced_repetition_reviews, review_cards,
        │                                  │ review_decks, student_settings
        │                                  │ (SKP là view v_student_skill_stats, không phải bảng)
Nhóm 6  │ Tài chính & Khiếu nại          │ payments, refunds, complaints, complaint_attachments
Nhóm 7  │ Hệ thống                        │ notifications, audit_logs
Nhóm 8  │ Nhắn tin & Đề xuất lớp (MSG)   │ chat_rooms, contracts, chat_pii_events,
        │                                  │ chat_outbox, rocket_chat_accounts,
        │                                  │ platform_fee_policies
MongoDB │ Chat AI                          │ ai_chat_messages (MongoDB collection)
```

---

## 2. Chi tiết các bảng

> **Quy ước:**
> - **PK** = Primary Key
> - **FK** = Foreign Key
> - **UQ** = Unique
> - **NN** = Not Null
> - Kiểu dữ liệu theo chuẩn PostgreSQL

### 2.1 Nhóm 1: Tài khoản & Người dùng

#### Bảng `users`

> Bảng đăng nhập chung cho cả 6 vai trò (ADMIN, RECEPTIONIST, ACCOUNTANT, TUTOR, STUDENT, PARENT). Chỉ chứa thông tin xác thực và thông tin chung. Thông tin riêng từng vai trò nằm ở các bảng con kế thừa từ `users` (khóa chính dùng chung): `employees` (Admin, Lễ tân, Kế toán), `tutors`, `students`.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng, định danh duy nhất cho mỗi tài khoản |
| `username` | `VARCHAR(50)` | UQ, NN | Tên đăng nhập duy nhất, dùng để xác thực khi login (UC-ST-01) |
| `password_hash` | `VARCHAR(255)` | | Mật khẩu đã băm (bcrypt/argon2). **NULL** với tài khoản `PARENT` vì phụ huynh chỉ đăng nhập bằng Google (V23) |
| `full_name` | `VARCHAR(100)` | NN | Họ và tên đầy đủ, hiển thị trên giao diện và trong báo cáo |
| `email` | `VARCHAR(255)` | UQ | Email liên hệ, dùng để gửi thông báo và khôi phục mật khẩu. V23 đổi loại từ `VARCHAR(100)` (thoải mái cho email Google dài) |
| `phone` | `VARCHAR(15)` | UQ | Số điện thoại liên hệ, dùng trong tư vấn và xác thực. Tài khoản học sinh để NULL, SĐT liên hệ nằm ở `parents.phone` vì anh chị em dùng chung một số |
| `date_of_birth` | `DATE` | | Ngày sinh, hiển thị trong hồ sơ học sinh (UC-REC-10, UC-ST-02) và hồ sơ gia sư (UC-T01 bước 1) |
| `gender` | `VARCHAR(10)` | | Giới tính: `MALE`, `FEMALE`, `OTHER`. Phụ huynh có thể lọc gia sư theo giới tính (UC-PA-01) |
| `avatar_url` | `VARCHAR(500)` | | Đường dẫn ảnh đại diện (lưu trên S3), học sinh có thể tự cập nhật (UC-ST-02) |
| `role` | `VARCHAR(20)` | NN | Vai trò người dùng: `ADMIN`, `RECEPTIONIST`, `ACCOUNTANT`, `TUTOR`, `STUDENT`, `PARENT`. Quyết định phân quyền truy cập API và giao diện |
| `status` | `VARCHAR(20)` | NN | Trạng thái tài khoản: `ACTIVE` (Đang hoạt động), `INACTIVE` (Ngưng hoạt động). Lễ tân/Admin có thể thay đổi (UC-REC-08, UC-REC-09) |
| `must_change_password` | `BOOLEAN` | NN, DEFAULT TRUE | Cờ bắt buộc đổi mật khẩu lần đăng nhập đầu: tài khoản mới được tạo bởi Admin sẽ yêu cầu đổi mật khẩu (UC-ST-01 bước 5, UC-REC-14) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo tài khoản, dùng cho báo cáo và audit |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật gần nhất |

---

#### Bảng `employees`

> Hồ sơ nhân sự nội bộ trung tâm (Admin, Lễ tân, Kế toán). **Kế thừa từ `users`** theo kiểu khóa chính dùng chung: `employees.id` chính là `users.id` (role = `ADMIN`, `RECEPTIONIST` hoặc `ACCOUNTANT`). Admin tạo tài khoản nhân sự (UC-ADM-02). Tách khỏi `users` để bảng đăng nhập chung không chứa cột chỉ dành cho nhân sự.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGINT` | PK, FK → users.id | Khóa chính đồng thời là khóa ngoại tới `users` (1-1, dùng chung id) |
| `employee_code` | `VARCHAR(20)` | UQ, NN | Mã nhân viên. Hiển thị trên Dashboard Lễ tân (UC-REC-01) và Dashboard Kế toán (UC-ACC-01) |
| `hired_date` | `DATE` | | Ngày vào làm (UC-ADM-01, UC-ADM-02) |

---


#### Bảng `parents`

> Hồ sơ phụ huynh. Từ MSG (V23, V27) phụ huynh **có tài khoản** `users` role `PARENT`, đăng nhập duy nhất bằng Google; `user_id` NULL chỉ với hồ sơ cũ tạo từ form công khai trước đây (không có tài khoản, vẫn giữ để dữ liệu `class_requests` cũ không mất). SĐT, mục đích học, khu vực và địa chỉ được nhập ở form hồ sơ trước khi nhắn tin hoặc đăng tin; phụ huynh có thể xóa các thông tin này ở trang cá nhân.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `user_id` | `BIGINT` | FK → users.id, UQ, NULL | Tài khoản Google của phụ huynh (V23). NULL với hồ sơ cũ chưa có tài khoản; không tự gộp theo email/SĐT |
| `full_name` | `VARCHAR(100)` | NN | Họ tên phụ huynh, prefill từ Google và sửa được ở wizard |
| `phone` | `VARCHAR(15)` | UQ, NULL | SĐT dạng `0xxxxxxxxx`. NULL cho tới khi phụ huynh hoàn tất wizard (V23). Gia sư chỉ thấy SĐT sau khi một đề xuất trong phòng chat được đồng ý (Phone Gate) |
| `purpose` | `VARCHAR(255)` | | Mục đích học do phụ huynh tự nhập (V3 migration: bỏ danh sách mã chọn sẵn) |
| `province` | `VARCHAR(100)` | | Tỉnh/Thành phố (V27) |
| `district` | `VARCHAR(100)` | | Quận/Huyện (V27) |
| `email` | `VARCHAR(100)` | | Email phụ huynh (tùy chọn) |
| `address` | `VARCHAR(500)` | | Địa chỉ phụ huynh, dùng cho lớp dạy tại nhà |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo bản ghi phụ huynh |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật gần nhất |

> Hồ sơ phụ huynh được coi là **đầy đủ** khi có `phone`, `purpose`, `province`, `ward`, `address`; chưa đầy đủ thì không mở được phòng chat mới hay đăng tin. Đồng ý đề xuất bắt buộc có `phone`.

#### Bảng `oauth_accounts`

> Liên kết tài khoản OAuth (Google) với `users` (V23). Mỗi người dùng PARENT có đúng một tài khoản Google.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính |
| `user_id` | `BIGINT` | FK → users.id, NN, UQ | Người dùng sở hữu |
| `provider` | `VARCHAR(20)` | NN, CHECK | `GOOGLE` |
| `provider_user_id` | `VARCHAR(255)` | NN | `sub` của Google; UNIQUE cùng `provider` |
| `email` | `VARCHAR(255)` | | Email Google |
| `avatar_url` | `VARCHAR(500)` | | Ảnh đại diện Google |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm liên kết |

---

#### Bảng `students`

> Hồ sơ học sinh, tách khỏi `users` vì chứa dữ liệu học tập (trường, lớp, mục tiêu, điểm Elo) mà các vai trò khác không có. Kế thừa từ `users` (role = STUDENT), khóa chính dùng chung: `students.id` = `users.id`.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGINT` | PK, FK → users.id | Khóa chính đồng thời là khóa ngoại tới `users` (1-1, dùng chung id), mỗi học sinh chỉ có 1 account |
| `parent_id` | `BIGINT` | FK → parents.id, NN | FK tới phụ huynh, một phụ huynh có thể có nhiều con (UC-PA-03, UC-PA-04) |
| `school` | `VARCHAR(200)` | | Trường đang theo học, giúp gia sư nắm bối cảnh học tập (UC-ST-02) |
| `grade` | `VARCHAR(20)` | | Lớp/Khối đang học (lớp 6, lớp 10...), dùng để gợi ý gia sư phù hợp |
| `learning_goal` | `TEXT` | | Mục tiêu học tập (IELTS, giao tiếp, phổ thông...). Đầu vào cho SKP Goals và AI sinh bài tập (UC-ST-02) |
| `elo` | `INTEGER` | NN, DEFAULT 1000 | Điểm Elo tổng của học sinh (không tính riêng theo kỹ năng), cập nhật theo thuật toán Elo Rating sau mỗi câu trả lời quiz. Hiển thị trên Dashboard HS (UC-ST-03) |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật gần nhất |

### 2.2 Nhóm 2: Hồ sơ Gia sư

#### Bảng `tutors`

> Kế thừa từ `users` (role = TUTOR), khóa chính dùng chung: `tutors.id` = `users.id`. Tạo khi gia sư đăng ký lần đầu (UC-T01). Chứa thông tin cá nhân, trình độ, trạng thái duyệt hồ sơ. Là bảng trung tâm của nhóm hồ sơ gia sư.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGINT` | PK, FK → users.id | Khóa chính đồng thời là khóa ngoại tới `users` (1-1, dùng chung id) |
| `address` | `VARCHAR(500)` | | Địa chỉ cư trú (tóm tắt nhanh, build từ `serviceAreas[0]` lúc submit). Hiển thị tham khảo cho phụ huynh |
| `hometown` | `VARCHAR(100)` | | Quê quán, text tự do. Nhập ở form gia sư, optional. Index phục vụ filter theo quê quán (VD admin lọc gia sư cùng tỉnh) |
| `university` | `VARCHAR(200)` | | Trường đại học/chuyên ngành (UC-T01 bước 2) |
| `education_status` | `VARCHAR(30)` | | Trạng thái: `STUDENT` (Sinh viên), `GRADUATED` (Đã tốt nghiệp), `LECTURER` (Giảng viên) |
| `experience_years` | `SMALLINT` | | Số năm kinh nghiệm gia sư, dùng hiển thị và lọc tìm kiếm (UC-PA-01) |
| `bio` | `TEXT` | | Bài giới thiệu bản thân, hiển thị trên hồ sơ công khai (UC-PA-02) |
| `video_url` | `VARCHAR(500)` | | Đường dẫn video giới thiệu (Youtube). Hồ sơ có video được ưu tiên khi ghép lớp (Quy định nền tảng I.2) |
| `is_open_to_teaching` | `BOOLEAN` | NN, DEFAULT TRUE | Cờ "đang mở sẵn sàng nhận lớp" (migration V10): gia sư tự bật/tắt trên hồ sơ. Chỉ gia sư `is_open_to_teaching = TRUE` mới thấy lớp cần gia sư đang đăng (`class_requests` `OPEN`) và được ứng tuyển; gia sư tắt vẫn giữ được các lớp đang dạy, chỉ không nhận đơn mới |
| `profile_status` | `VARCHAR(20)` | NN | Trạng thái hồ sơ: `INCOMPLETE` (Chưa hoàn thiện), `PENDING` (Chờ duyệt), `ACTIVE` (Đang hoạt động), `INACTIVE` (Ngưng hoạt động), `REJECTED` (Bị từ chối). Chuyển đổi bởi Lễ tân (UC-REC-07, UC-REC-08) |
| `rejection_reason` | `TEXT` | | Lý do từ chối hồ sơ, chỉ có giá trị khi `profile_status = REJECTED` |
| `reviewed_by` | `BIGINT` | FK → users.id | ID của Lễ tân/Admin đã duyệt hồ sơ, ghi nhận trách nhiệm duyệt (UC-REC-08) |
| `reviewed_at` | `TIMESTAMPTZ` | | Thời điểm duyệt hồ sơ |
| `submitted_at` | `TIMESTAMPTZ` | | Thời điểm gia sư gửi hồ sơ để duyệt lần gần nhất (migration V4). Set mỗi lần chuyển sang `PENDING`; dùng sắp xếp hàng chờ duyệt (hồ sơ chờ lâu nhất lên đầu) |
| `storage_tier_id` | `BIGINT` | FK → storage_tiers.id, NN, DEFAULT 1 (V30) | Gói lưu trữ hiện hành (catalog `storage_tiers`: FREE 1 GB / PRO 10 GB / PREMIUM 50 GB). Quota = `SUM(lesson_materials.file_size)` qua `lessons → classes → tutor`. DEFAULT 1 = FREE cho mọi gia sư có sẵn (backfill) |
| `storage_tier_expires_at` | `TIMESTAMPTZ` | NULL (V30) | Hạn gói trả phí: quá hạn, tại thao tác upload/widget kế tiếp, hệ thống tự hạ về gói mặc định (FREE) — không cần scheduled job |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật gần nhất |

> **Vì sao `tutors` không lặp lại các cột của `users`?** Đây là kế thừa theo kiểu *bảng con – khóa chính dùng chung*: `tutors.id` vừa là PK vừa là FK tới `users.id`. Họ tên, email, SĐT, ngày sinh, giới tính, ảnh đại diện... chỉ lưu **một nơi** ở `users`; `tutors` (và `employees`, `students`) chỉ chứa cột riêng của vai trò, muốn lấy thông tin chung thì JOIN theo `id`. Cách này tránh trùng dữ liệu và không bị lệch giữa hai bảng.

---

#### Bảng `tutor_credentials`

> Chứng chỉ và thành tích của gia sư (IELTS, TOEIC, VSTEP, HSG, giải thưởng...). Gộp từ `tutor_certificates` và `tutor_achievements` vì cùng cấu trúc: một mục kèm file minh chứng và trạng thái xác thực. Mỗi gia sư có nhiều mục (UC-T01 bước 2, UC-PA-01, UC-PA-02).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | FK tới hồ sơ gia sư sở hữu |
| `credential_type` | `VARCHAR(20)` | NN | Loại mục: `CERTIFICATE` (Chứng chỉ), `ACHIEVEMENT` (Thành tích) |
| `title` | `VARCHAR(200)` | NN | Tên mục: chứng chỉ (`IELTS`, `TOEIC`, `VSTEP`, `TOEFL`, `CAMBRIDGE`...) hoặc thành tích (ví dụ: "HSG Quốc gia Tiếng Anh 2023"). Dùng làm bộ lọc cho phụ huynh |
| `score` | `VARCHAR(20)` | | Điểm số/Overall (ví dụ: "7.5", "850"). Chỉ dùng cho `CERTIFICATE`, NULL với thành tích |
| `description` | `TEXT` | | Mô tả chi tiết, chủ yếu cho thành tích |
| `issued_at` | `DATE` | | Ngày cấp/đạt. Thành tích chỉ biết năm thì ghi ngày 01/01 của năm đó |
| `file_url` | `VARCHAR(500)` | NN | Đường dẫn file scan minh chứng (PDF/JPG/PNG trên S3). Lễ tân dùng để xác thực khi duyệt (UC-REC-08) |
| `is_verified` | `BOOLEAN` | NN, DEFAULT FALSE | Cờ xác thực: chỉ mục đã xác thực mới hiển thị công khai (UC-PA-02) |
| `verified_by` | `BIGINT` | FK → users.id | Lễ tân/Admin xác thực |
| `verified_at` | `TIMESTAMPTZ` | | Thời điểm xác thực |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tải lên |

#### Bảng `tutor_specialties`

> Chuyên môn giảng dạy tiếng Anh theo cấp lớp/chương trình. Tách bảng để hỗ trợ lọc "chuyên môn + cấp lớp" khi phụ huynh tìm kiếm (UC-PA-01).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | FK tới hồ sơ gia sư |
| `specialty` | `VARCHAR(100)` | NN | Tên chuyên môn: `IELTS Speaking`, `Ngữ pháp THPT`, `Tiếng Anh Giao tiếp`, `Luyện thi TOEIC`... (UC-T01 bước 3) |
| `grade_level` | `VARCHAR(50)` | | Cấp lớp/trình độ tương ứng: `Tiểu học`, `THCS`, `THPT`, `Đại học`, `Người đi làm` |
| `credential_id` | `BIGINT` | FK → tutor_credentials.id | Chứng chỉ/thành tích dùng làm minh chứng cho chuyên môn này. Nullable vì có chuyên môn không có giấy tờ |
| `is_verified` | `BOOLEAN` | NN, DEFAULT FALSE | Cờ xác thực: chỉ chuyên môn đã xác thực mới hiển thị công khai và dùng để lọc (UC-PA-01). Tự động đúng khi `credential_id` trỏ tới chứng chỉ đã xác thực, hoặc Lễ tân xác nhận thủ công (VD: qua phỏng vấn) |
| `verified_by` | `BIGINT` | FK → users.id | Lễ tân/Admin xác thực chuyên môn (khi xác nhận thủ công) |
| `verified_at` | `TIMESTAMPTZ` | | Thời điểm xác thực |

---

#### Bảng `tutor_prices`

> Bảng giá học phí của gia sư theo hình thức dạy. Mỗi hình thức (Online/Tại nhà) có mức giá riêng (UC-T01 bước 4, Quy định nền tảng I.6).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | FK tới hồ sơ gia sư |
| `teaching_mode` | `VARCHAR(20)` | NN | Hình thức dạy: `ONLINE`, `AT_HOME` (Tại nhà). Phụ huynh lọc theo hình thức (UC-PA-01) |
| `price_per_session` | `DECIMAL(12,0)` | NN | Học phí mỗi buổi (VNĐ). Dùng để tính học phí tháng và phí nhận lớp (Quy định nền tảng I.6) |
| `program` | `VARCHAR(100)` | | Chương trình cụ thể (luyện thi IELTS, giao tiếp, phổ thông...) nếu giá khác nhau theo chương trình |

---

#### Bảng `tutor_availabilities`

> Lịch **rảnh** tham khảo (thứ, ca) hiển thị trên hồ sơ công khai. **Khác** với `class_schedules` là lịch dạy cố định thực tế.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | FK tới hồ sơ gia sư |
| `day_of_week` | `SMALLINT` | NN | Ngày trong tuần (1=Thứ 2 ... 7=Chủ nhật). Dùng để Lễ tân gợi ý ghép lớp (UC-T01 bước 5) |
| `time_slot` | `VARCHAR(20)` | NN | Ca rảnh: `MORNING` (Sáng), `AFTERNOON` (Chiều), `EVENING` (Tối) |

---

#### Bảng `tutor_service_areas`

> Khu vực địa lý gia sư nhận dạy tại nhà. Tách bảng riêng để phục vụ bộ lọc tỉnh/quận khi tìm kiếm (UC-PA-01).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | FK tới hồ sơ gia sư |
| `province` | `VARCHAR(100)` | NN | Tỉnh/Thành phố nhận dạy (UC-PA-01: lọc tỉnh/thành) |
| `district` | `VARCHAR(100)` | | Quận/Huyện cụ thể (UC-PA-01: lọc quận/huyện) |

---

#### Bảng `storage_tiers`

> **Catalog gói lưu trữ tài liệu buổi học** (V30, module FR-quota). Quota là DỮ LIỆU trong DB (không hardcode trong code): mỗi gia sư gắn 1 gói qua `tutors.storage_tier_id`. Seed cố định 3 gói (id 1/2/3 để DEFAULT 1 của `tutors` luôn trỏ FREE).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính; seed id 1/2/3 cố định |
| `code` | `VARCHAR(10)` | UQ, NN | Mã gói: `FREE`, `PRO`, `PREMIUM` |
| `name` | `VARCHAR(50)` | NN | Tên hiển thị |
| `quota_bytes` | `BIGINT` | NN, CHECK ≥ 0 | Dung lượng giới hạn (bytes): FREE = 1 GB, PRO = 10 GB, PREMIUM = 50 GB |
| `is_default` | `BOOLEAN` | NN, DEFAULT FALSE | Gói mặc định khi gia sư chưa mua (hàng FREE) |
| `is_paid` | `BOOLEAN` | NN, DEFAULT FALSE | Cờ gói trả phí; gói `is_paid` đi kèm hạn `tutors.storage_tier_expires_at` |

#### Bảng `tutor_storage_subscriptions`

> **Lịch sử các lần mua/gia hạn gói** (V30): 1 dòng mỗi lần, chuẩn bị sẵn cho online billing về sau. Gia sư không có dòng nào = đang dùng gói FREE mặc định.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN, ON DELETE CASCADE | Gia sư sở hữu lần cấp gói |
| `tier_id` | `BIGINT` | FK → storage_tiers.id, NN | Gói được cấp (trỏ catalog) |
| `duration_months` | `SMALLINT` | NULL, CHECK IN (1, 3, 12) | Thời hạn mua (không có = gia hạn vô hạn cho tới khi đổi gói) |
| `granted_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cấp |
| `expires_at` | `TIMESTAMPTZ` | NULL | Hạn của lần cấp này |
| `granted_by` | `BIGINT` | FK → users.id | Người cấp (Admin), nếu do trung tâm cấp |

---

### 2.3 Nhóm 3: Yêu cầu & Ghép lớp

#### Bảng `class_requests`

> **Lớp cần gia sư** — đối tượng lưu nhu cầu học của phụ huynh và trạng thái ghép với gia sư. Từ MSG (V27) cột `requested_tutor_id` **đã bị bỏ**: gia sư của lớp nằm ở `classes.tutor_id`, gia sư ứng tuyển ở `class_applications`. Nguồn đơn (`source`): `POSTING` (tin phụ huynh tự đăng sau khi đăng nhập Google, mỗi phụ huynh tối đa một tin `NEW`/`OPEN`) hoặc `STAFF` (Lễ tân tạo hộ). Lớp tạo từ nhắn tin trực tiếp **không** qua bảng này. Từ V3, cột `student_id` **đã bị bỏ**: trước khi `MATCHED`, thông tin học sinh nằm ở `student_name`, `student_grade`, `student_school`, `student_learning_goal`; từ `MATCHED` trở đi, học sinh thật của đơn suy ra qua lớp mới nhất của đơn (`classes.student_id`, đi qua chuỗi `class_applications → chat_rooms → contracts → classes`) — không bao giờ lệch vì chỉ ghi một lần duy nhất khi tạo lớp.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `parent_id` | `BIGINT` | FK → parents.id, NN | FK tới phụ huynh gửi yêu cầu. Tên + SĐT lấy từ `parents`, không snapshot lại |
| `class_requirement` | `TEXT` | | Yêu cầu lớp học: mục tiêu, trình độ hiện tại... Lễ tân điền sau cuộc gọi. Bắt buộc trước khi đăng (`OPEN`). Sửa được khi lớp `NEW`/`REMATCH` |
| `teaching_mode` | `VARCHAR(20)` | | Hình thức học: `ONLINE`, `AT_HOME` |
| `price_per_session` | `DECIMAL(12,0)` | | Mức phí mong muốn mỗi buổi (VNĐ) |
| `sessions_per_week` | `SMALLINT` | | Số buổi học/tuần **đề xuất** ở đơn (migration V10). Khi kích hoạt lớp, giá trị do Lễ tân chốt được ghi vào `classes.sessions_per_week` — **nguồn duy nhất tính phí nhận lớp** (`fee_percentage × sessions_per_week × 4 × price_per_session`, Quy định nền tảng I.6); giá trị ở đơn chỉ là gợi ý, chưa nhất thiết bằng giá trị lớp |
| `fee_percentage` | `DECIMAL(5,2)` | NN, DEFAULT 40 | Tỷ lệ phí nhận lớp (0–50%, mặc định 40% — cùng chuẩn với `payments.fee_percentage`, migration V9/V10). Lễ tân/Admin chỉnh trước khi có minh chứng |
| `preferred_schedule` | `TEXT` | | Số buổi/tuần và thời gian mong muốn, ghi tự do (ví dụ: "2 buổi/tuần, tối T3-T5 19h-21h"). Chỉ là nguyện vọng ban đầu; số buổi/tuần thực tế suy ra từ số dòng `class_schedules` của lớp |
| `tutor_requirement` | `TEXT` | | Yêu cầu về gia sư (giới tính, kinh nghiệm, chuyên môn...) |
| `source` | `VARCHAR(20)` | NN, DEFAULT 'STAFF' | `STAFF` hoặc `POSTING` (V27). Partial UNIQUE (`parent_id`) WHERE `source = 'POSTING'` AND `status IN ('NEW','OPEN')` |
| `purpose` | `VARCHAR(255)` | | Mục đích học của tin đăng (chữ tự nhập), mặc định lấy từ hồ sơ phụ huynh |
| `province` / `district` | `VARCHAR(100)` | | Khu vực của tin đăng (V27) |
| `address` | `VARCHAR(255)` | NULL (V28) | Địa chỉ cụ thể (lớp dạy tại nhà), bổ sung tinh xác định vị trong `province`/`district` |
| `gender_requirement` | `VARCHAR(10)` | NULL, CHECK IN (`MALE`, `FEMALE`, `ANY`) (V28) | Yêu cầu giới tính gia sư của tin đăng; NULL/`ANY` = không yêu cầu |
| `duration_type` | `VARCHAR(20)` | NULL, CHECK IN (`SHORT_TERM`, `REGULAR`) (V28) | Loại lớp tin đăng, cùng chuẩn `classes.class_type` (V27) |
| `no_applicant_reminded_at` | `TIMESTAMPTZ` | | Thời điểm đã nhắc phụ huynh vì 14 ngày chưa có ứng viên (V27), tránh nhắc lặp |
| `status` | `VARCHAR(20)` | NN | `NEW` (Mới tiếp nhận, chờ gọi lại), `OPEN` (Đã đăng cho gia sư ứng tuyển), `MATCHED` (Đã ghép, đã có lớp), `REMATCH` (Đang ghép lại — lớp đang dạy thử thất bại và phụ huynh muốn trung tâm tìm gia sư khác; ở trạng thái này đơn chờ ghép lại với gia sư mới, khi ghép xong chuyển `MATCHED`; migration V10), `CANCELLED` (Đã hủy — hủy đơn, hoặc khi dạy thử thất bại phụ huynh không muốn nhờ trung tâm tìm gia sư nữa; trạng thái cuối) |
| `cancel_reason` | `TEXT` | | Lý do hủy, nhập khi Lễ tân hủy (UC-REC-04) |
| `created_by` | `BIGINT` | FK → users.id | Lễ tân tạo đơn, hoặc tài khoản phụ huynh với tin `POSTING` |
| `handled_by` | `BIGINT` | FK → users.id | Lễ tân phụ trách xử lý lớp |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo đơn |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật gần nhất |

> **Luồng đăng tin (POSTING):** phụ huynh đăng nhập Google → hoàn tất wizard → đăng tin `NEW` → Lễ tân duyệt `OPEN` (hoặc hủy kèm lý do `CANCELLED`) → gia sư ứng tuyển (`class_applications`) → phụ huynh chọn một ứng viên để nhắn tin (`chat_rooms` loại `APPLICATION`) → gia sư gửi đề xuất → phụ huynh đồng ý: tạo `classes` `TRIAL` có `contract_id` (liên kết gián tiếp tới đơn qua `contract_id → chat_rooms.class_application_id → class_applications.class_request_id`, từ V3), tin chuyển `MATCHED` (đóng tin), ứng viên được chọn `SELECTED`, các ứng viên còn lại `REJECTED`.
>
> **Luồng nhắn tin trực tiếp:** phụ huynh nhắn gia sư (`chat_rooms` loại `DIRECT`) → đề xuất → đồng ý: tạo `classes` `TRIAL` chỉ có `contract_id`; `chat_rooms.class_application_id` là `NULL` nên chuỗi liên kết tới đơn dừng lại — nghĩa là **không gắn với đơn nào**, giống ngữ nghĩa cũ của `class_request_id IS NULL`.
>
> **Ghép lại (dạy thử thất bại, lớp có đơn):** đơn (đang `MATCHED`) đi theo một trong hai hướng: (1) `CANCELLED`; (2) `REMATCH`: gia sư cũ bị loại (`TERMINATED`), các lượt `REJECTED` quay về `APPLIED`; Lễ tân chọn ứng viên rồi xác nhận → `MATCHED`. Lớp từ nhắn tin trực tiếp không có đơn: dạy thử thất bại thì lớp `CANCELLED` và phụ huynh nhắn gia sư khác.
>
> **Hủy lớp:** hủy được ở mọi trạng thái. Lớp đã ghép thành công chỉ hủy trong 7 ngày kể từ `classes.active_from` (Quy định website I.3), quá hạn hệ thống từ chối.
> **Khiếu nại không hoàn tiền:** Lễ tân giải quyết bằng Hủy lớp (`CANCELLED`) hoặc Ghép lại (`REMATCH`, chỉ khi lớp đã có gia sư). Ghép lại áp dụng cả lớp `ACTIVE` trong 7 ngày đầu: lớp học `CANCELLED`, gia sư cũ `TERMINATED`. Lớp đã ghép thành công quá 7 ngày không nhận khiếu nại loại này. `OPEN` chỉ dành cho lớp đăng lần đầu.

---

#### Bảng `class_applications`

> Bảng nối N-N giữa đơn yêu cầu lớp và gia sư. Mỗi gia sư ứng tuyển vào một lớp `OPEN` hoặc `REMATCH` là 1 dòng (UC-REC-02). Chỉ dùng cho luồng đăng tuyển.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `class_request_id` | `BIGINT` | FK → class_requests.id, NN | FK tới đơn yêu cầu lớp mà gia sư ứng tuyển |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | FK tới hồ sơ gia sư ứng tuyển |
| `message` | `TEXT` | | Lời nhắn của gia sư gửi kèm khi đăng ký (UC-REC-02: "Lời nhắn của GS") |
| `status` | `VARCHAR(20)` | NN, DEFAULT 'APPLIED' | `APPLIED` (Đã ứng tuyển), `SELECTED` (Được chọn), `REJECTED` (Không được chọn; tự quay về `APPLIED` khi lớp chuyển `REMATCH`), `TERMINATED` (Đã loại — gia sư đã được chọn nhưng dạy thử không thành công, bị loại khỏi đơn khi đơn chuyển `REMATCH`; do UNIQUE (`class_request_id`, `tutor_id`) (C-01) nên không thể ứng tuyển lại đơn đó) |
| `applied_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời gian ứng tuyển, hiển thị cho Lễ tân sắp xếp (UC-REC-02) |

> **Ràng buộc:** UNIQUE (`class_request_id`, `tutor_id`) — mỗi gia sư chỉ ứng tuyển 1 lần cho mỗi đơn.

---

### 2.4 Nhóm 4: Lớp học & Bài giảng

#### Bảng `classes`

> **Cập nhật MSG (18/11/2026):** `class_request_id` chuyển **nullable** (lớp tạo từ nhắn tin trực tiếp không có đơn); thêm `contract_id` (FK, UNIQUE, đề xuất đã được đồng ý), `class_type` (`SHORT_TERM`/`REGULAR`), `fee_percentage` (chụp từ bảng `platform_fee_policies`: 25%/35%), `end_date` (lớp `SHORT_TERM`, tự `COMPLETED`); CHECK `class_request_id IS NOT NULL OR contract_id IS NOT NULL`. Bảng mới: `platform_fee_policies`, `chat_rooms`, `contracts`, `chat_pii_events`, `rocket_chat_accounts`, `oauth_accounts` (xem usecase MSG mục 13).
>
> **Cập nhật V3 (19/12/2026):** cột `class_request_id` **đã bị bỏ** — mọi lớp đều được tạo qua `contract_id` (duy nhất 1 nơi INSERT, `ContractAcceptService`), nên đây chỉ là bản sao tắt (denormalize) của chuỗi `contract_id → contracts.room_id → chat_rooms.class_application_id → class_applications.class_request_id`. CHECK `chk_classes_origin` và chỉ mục partial-unique `uq_classes_one_current_per_request` (tối đa 1 lớp `TRIAL`/`ACTIVE` mỗi đơn) cũng bị bỏ theo cột; ràng buộc "tối đa 1 lớp đang hoạt động mỗi đơn" nay chỉ còn enforce ở tầng service (khóa dòng `class_requests` `FOR UPDATE` khi chốt đề xuất), không còn chốt chặn kép ở DB.

> Quan hệ dạy học 1 gia sư — 1 học sinh. Mỗi cặp là 1 lớp riêng. **Ca dạy thử** lưu trực tiếp trên chính dòng lớp qua 6 cột `trial_*` (V16, R-TRIAL) — chỉ có giá trị khi `status = TRIAL` (enforce ở backend): 1 lớp = đúng 1 ca thử, không còn dòng `sessions` riêng với `is_trial = TRUE` (UC-T05).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `contract_id` | `BIGINT` | FK → contracts.id, UQ | Đề xuất đã được phụ huynh đồng ý và sinh ra lớp (V27); không có ràng buộc NOT NULL ở DB (lớp cũ trước MSG có thể để trống), nhưng mọi lớp tạo từ V27 trở đi đều có giá trị (nơi INSERT duy nhất luôn truyền `contract_id`). Từ V3 là liên kết **duy nhất** tới nguồn gốc lớp — đơn yêu cầu lớp (nếu có) suy ra gián tiếp qua `contracts.room_id → chat_rooms.class_application_id → class_applications.class_request_id`; `chat_rooms.class_application_id IS NULL` nghĩa là lớp tạo từ nhắn tin trực tiếp, không gắn với đơn nào |
| `class_type` | `VARCHAR(20)` | CHECK | `SHORT_TERM` (1 tháng) hoặc `REGULAR` (không giới hạn) (V27) |
| `fee_percentage` | `DECIMAL(5,2)` | | Tỷ lệ phí nhận lớp chụp từ `platform_fee_policies` khi tạo đề xuất (V27) |
| `end_date` | `DATE` | | Ngày kết thúc lớp `SHORT_TERM`: tính khi chuyển `ACTIVE` (+1 tháng); job đặt `COMPLETED` khi quá hạn (V27) |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | FK tới gia sư phụ trách lớp |
| `student_id` | `BIGINT` | FK → students.id, NN | FK tới học sinh tham gia lớp |
| `class_name` | `VARCHAR(200)` | | Tên hiển thị của lớp |
| `status` | `VARCHAR(20)` | NN | Trạng thái lớp: `TRIAL` (Đang dạy thử — UC-T05), `ACTIVE` (Đang hoạt động — UC-T06), `COMPLETED` (Kết thúc), `CANCELLED` (Đã hủy) |
| `teaching_mode` | `VARCHAR(20)` | NN | Hình thức: `ONLINE`, `AT_HOME` |
| `active_from` | `DATE` | | Ngày kích hoạt lớp (ghi nhận thời điểm chuyển sang ACTIVE — UC-T06 bước 3). **Không dùng cho render lịch**: lịch render theo `class_schedules.valid_from`/`valid_to` (mỗi ca có khoảng hiệu lực riêng) |
| `price_per_session` | `DECIMAL(12,0)` | | Học phí mỗi buổi thực tế đã thỏa thuận |
| `sessions_per_week` | `SMALLINT` | CHECK (`sessions_per_week` IS NULL OR > 0) | Số buổi/tuần do Lễ tân quyết định cho **lớp cụ thể** khi kích hoạt (`TRIAL → ACTIVE`, migration V11). **Nguồn duy nhất tính phí nhận lớp**: `fee_percentage × sessions_per_week × 4 × price_per_session` (backend ghi cả `sessions_per_week` và `price_per_session` vào lớp lúc kích hoạt — `StaffMatchRequestService`). Khác với `class_requests.sessions_per_week` (giá trị đề xuất ở đơn, chưa nhất thiết bằng giá trị lớp) |
| `tutor_note` | `TEXT` | | Ghi chú riêng của gia sư về học sinh (tính cách, thói quen). Chỉ gia sư và trung tâm thấy (mô tả đề tài: "Ghi chú riêng về học sinh") |
| `trial_date` | `DATE` | NULL (V16) | Ngày ca dạy thử (R-TRIAL). Chỉ có giá trị khi `status = TRIAL`; khi lớp chuyển ACTIVE giá trị giữ lại làm lịch sử "đã dạy thử ngày X" (kế hoạch 2.3) |
| `trial_start_time` | `TIME` | NULL (V16) | Giờ bắt đầu ca thử. CHECK: NULL hoặc `< trial_end_time`; ca thử `ONLINE` bắt buộc đủ bộ (date + end_time + `trial_meeting_url`) — CHECK `chk_classes_trial_online` |
| `trial_end_time` | `TIME` | NULL (V16) | Giờ kết thúc ca thử |
| `trial_teaching_mode` | `VARCHAR(20)` | NULL (V16) | Hình thức ca thử: `ONLINE` hoặc `AT_HOME` (CHECK) — có thể khác `teaching_mode` của lớp |
| `trial_meeting_url` | `VARCHAR(500)` | NULL (V16) | Link phòng học ca thử (bắt buộc nếu `trial_teaching_mode = ONLINE`) |
| `trial_location` | `VARCHAR(500)` | NULL (V16) | Địa chỉ dạy ca thử (nếu `AT_HOME`) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo lớp |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật gần nhất |

---

#### Bảng `class_schedules`

> **Mẫu lịch dạy hằng tuần** (thứ, giờ) kèm **khoảng hiệu lực** từng ca (`valid_from`/`valid_to`), chốt giữa phụ huynh và gia sư. Dùng để FE **render lịch tuần** và kiểm tra trùng ca (UC-T06). Render lịch dựa vào `valid_from`/`valid_to` trên từng ca, không dựa vào `classes.active_from` (trường này chỉ còn ghi nhận ngày kích hoạt). `valid_to = NULL` nghĩa là ca áp dụng không giới hạn (cho tới khi sửa lịch). Không phải lịch thực tế: mỗi ca × từng ngày trong khoảng hiệu lực là một **ô ảo** (occurrence); thay đổi ô ảo (hủy, dời) ghi qua bảng `schedule_exceptions` (V16, đổi tên từ `session_exceptions` — lớp overlay). **Không còn luồng vật chất hóa ô ảo** (bỏ R9, V16): ô không được "sinh" thành session thật; nội dung buổi dạy (kiến thức, dặn dò) do gia sư ghi trực tiếp vào `teaching_logs` khớp ô ca theo `(class_id, log_date, start_time)`. Hình thức/link/địa chỉ của ca lấy từ `classes.teaching_mode`/`location` (hủy/dời chỉ đổi ngày + giờ, không override chi tiết — V17); ca thử lấy từ `classes.trial_*`.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `class_id` | `BIGINT` | FK → classes.id, NN | FK tới lớp học sở hữu lịch |
| `day_of_week` | `SMALLINT` | NN | Ngày trong tuần (1=Thứ 2 ... 7=Chủ nhật). Gia sư chốt khi thiết lập lịch cố định (UC-T06 bước 3) |
| `start_time` | `TIME` | NN | Giờ bắt đầu ca dạy (VD: 19:30) |
| `end_time` | `TIME` | NN | Giờ kết thúc ca dạy (VD: 21:00) |
| `valid_from` | `DATE` | NN | Ngày ca bắt đầu hiệu lực (không ở quá khứ). FE render ca này từ ngày này; `teaching_logs` ghi cho ca trong khoảng hiệu lực |
| `valid_to` | `DATE` | CHECK (`valid_to` IS NULL OR `valid_to` ≥ `valid_from`) | Ngày ca hết hiệu lực. NULL = ca áp dụng không giới hạn (cho tới khi sửa lịch). FE không render ca này sau ngày này. Dữ liệu cũ: backfill `valid_from` từ `classes.active_from` (fallback hôm nay) |

---

#### Bảng `lessons`

> **Bài giảng** (V16, thay `sessions`): "driver" nhúng vào lớp, CHỈ quan hệ với `classes` (D-02) — không mang ngày/giờ, không lên lịch, không còn `is_trial`/hình thức/link/địa chỉ. Tạo/sửa ở **tab "Bài giảng" riêng** (D-05), không còn vật chất hóa từ lưới lịch (bỏ R9). Một lớp có nhiều bài giảng; số thứ tự (Bài 1, 2... N) tính bằng `ROW_NUMBER() OVER (PARTITION BY class_id ORDER BY created_at, id)`. Khi lớp TRIAL bị hủy (matching `closeOpenClasses`), bài giảng chuyển `HIDDEN` (ẩn khỏi lớp chết) — lớp ACTIVE giữ nguyên (mục 2.4).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng (giữ nguyên id của `sessions` cũ — FK con vẫn trỏ đúng) |
| `class_id` | `BIGINT` | FK → classes.id, NN, ON DELETE CASCADE | FK tới lớp học mà bài giảng thuộc về |
| `title` | `VARCHAR(200)` | | Tiêu đề bài giảng, gia sư đặt tên (UC-T02) |
| `status` | `VARCHAR(20)` | NN, DEFAULT 'PUBLISHED', CHECK (`IN ('PUBLISHED','HIDDEN')`) | `PUBLISHED` (đang hiển thị cho HS), `HIDDEN` (đã ẩn — lớp TRIAL bị hủy). Không còn trạng thái dạy (SCHEDULED/COMPLETED/ABSENT — bỏ điểm danh, mục -1) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm gia sư tạo bài giảng |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật gần nhất |

> **Ràng buộc:** index `(class_id, status)` phục vụ danh sách bài giảng theo lớp (mục 4.1).

---

#### Bảng `teaching_logs`

> **Nhật ký dạy học** (V16, bảng mới — tách hoàn toàn khỏi `lessons`, D-01): chỉ chứa nội dung buổi dạy (kiến thức + dặn dò) khớp **ô ca** theo `(class_id, log_date, start_time)`. Không có `lesson_id`, không có cờ `is_trial` (D-04). Hiển thị trực tiếp trên lưới lịch dạy: bấm chip ca → modal có log + form ghi/sửa (D-06). **Không ghi/sửa log ở ô có exception `CANCELLED`/`RESCHEDULED`** (buổi không diễn ra đúng ca đó) (R-LOG). Log đầu tiên (cả 2 nội dung NULL trước khi lưu = `firstPublish`) mới gửi thông báo cho học sinh. Ca thử cũng chỉ là 1 dòng log thường tại ca `classes.trial_*` — không có endpoint/cờ riêng.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `class_id` | `BIGINT` | FK → classes.id, NN, ON DELETE CASCADE | FK tới lớp (lattice tuần render log theo lớp, không cần JOIN `class_schedules` — ca có thể đã đổi lịch/hết hiệu lực, log vẫn đứng đúng ô nó được viết) |
| `log_date` | `DATE` | NN | Ngày diễn ra ca (khớp ô trên lưới) |
| `start_time` | `TIME` | NN | Giờ bắt đầu ca — khớp ca `class_schedules` hoặc exception RESCHEDULED; dùng làm key ô (C-15') |
| `end_time` | `TIME` | NN, CHECK (`start_time < end_time`) | Giờ kết thúc ca |
| `knowledge` | `TEXT` | | Nhật ký: kiến thức trọng tâm đã dạy. Công khai cho HS, PH xem (UC-T02 bước 7, UC-ST-06) |
| `homework` | `TEXT` | | Nhật ký: dặn dò, bài tập cần làm (UC-T02 bước 7) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm gia sư ghi log |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật gần nhất (upsert ghi đè = idempotent, C-15') |

> **Ràng buộc:** UNIQUE (`class_id`, `log_date`, `start_time`) — 1 ca diễn ra 1 ngày = tối đa 1 log, ghi đè bằng upsert (C-15'). Index `(class_id, log_date)` phục vụ lattice tuần.

---

#### Bảng `schedule_exceptions`

> **Lớp overlay (ngoại lệ) cho ô ảo của lịch cố định** (V13; đổi tên từ `session_exceptions` ở V16 — thuật ngữ "exception" giờ là overlay của **lịch**, không còn gắn với session; V17 bỏ 3 cột override `new_teaching_mode`/`new_meeting_url`/`new_location` + loại `MODIFIED`). Mỗi ca `class_schedules` × từng ngày trong khoảng hiệu lực là một ô ảo; bảng này ghi ngoại lệ cho **một lần diễn cụ thể** mà không tạo dòng nào khác. Mỗi `(schedule_id, exception_date)` tối đa 1 ngoại lệ (UQ) — ghi đè bằng `INSERT ... ON CONFLICT DO UPDATE` (idempotent). `schedule_id` có `ON DELETE CASCADE`: xóa ca cố định (ghi đè lịch) tự dọn ngoại lệ của ca đó. Exception không bao giờ gửi thông báo (notification).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `class_id` | `BIGINT` | FK → classes.id, NN, ON DELETE CASCADE | FK tới lớp (giúp truy vấn lattice tuần theo lớp mà không JOIN qua schedule) |
| `schedule_id` | `BIGINT` | FK → class_schedules.id, NN, ON DELETE CASCADE | Ca cố định sở hữu ngoại lệ. Xóa ca (ghi đè lịch) tự xóa ngoại lệ kèm theo |
| `exception_date` | `DATE` | NN | Ngày diễn ra ô bị ảnh hưởng (ô ảo trong khoảng hiệu lực của ca) |
| `exception_type` | `VARCHAR(20)` | NN, CHECK (`IN ('CANCELLED','RESCHEDULED')`) | `CANCELLED` (ẩn lần diễn — "Đã hủy"), `RESCHEDULED` (dời sang `new_date` + giờ mới; hình thức/link/địa chỉ giữ theo ca gốc). Ô có log: `CANCELLED`/`RESCHEDULED` bị chặn (R-LOG) |
| `new_date` | `DATE` | | Ngày mới — bắt buộc với `RESCHEDULED` (backend validate `≥ hôm nay`) |
| `new_start_time` | `TIME` | | Giờ bắt đầu mới — bắt buộc với `RESCHEDULED` |
| `new_end_time` | `TIME` | | Giờ kết thúc mới — bắt buộc với `RESCHEDULED` (backend validate `new_start < new_end`) |
| `reason` | `TEXT` | | Lý do ngoại lệ (hiện rõ nhất với `CANCELLED`) |
| `created_by` | `BIGINT` | FK → users.id | Người tạo ngoại lệ (gia sư) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo |

> **Ràng buộc:** UNIQUE (`schedule_id`, `exception_date`) — mỗi ca chỉ có 1 ngoại lệ cho 1 ngày; ghi đè bằng upsert. Index `(class_id, exception_date)` phục vụ truy vấn lattice tuần.

---

#### Bảng `lesson_materials`

> Tài liệu đính kèm bài giảng (PDF, DOCX, hình ảnh, âm thanh) (V16: đổi tên từ `session_materials`, cột `session_id` → `lesson_id`). Gia sư tải lên cho HS xem và tải về (UC-T02 bước 6, UC-ST-07).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `lesson_id` | `BIGINT` | FK → lessons.id, NN, ON DELETE CASCADE | FK tới bài giảng chứa tài liệu |
| `uploaded_by` | `BIGINT` | FK → users.id, NN | ID người tải lên (gia sư). Ghi nhận ai đã upload (UC-T02 bước 6) |
| `file_name` | `VARCHAR(255)` | NN | Tên file hiển thị cho HS (UC-ST-06: "danh sách tệp kèm tên tệp") |
| `file_url` | `VARCHAR(500)` | NN | Đường dẫn file trên S3 (liên kết tải an toàn — UC-ST-07) |
| `file_type` | `VARCHAR(20)` | | Loại file: `PDF`, `DOCX`, `IMAGE`, `AUDIO`. Hệ thống quyết định xem trực tiếp hay chỉ tải về (UC-ST-07) |
| `file_size` | `BIGINT` | | Dung lượng file (bytes) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tải lên |

---

### 2.5 Nhóm 5: Quiz, Elo & Student Knowledge Profile

#### Bảng `skills`

> Danh mục thẻ kỹ năng (micro-skill) dùng chung. Ví dụ: `past_simple`, `third_person_s`, `travel_vocabulary`. Tránh ghi trùng tên khi gắn thẻ cho câu hỏi và thống kê SKP (Mô tả đề tài mục 3.1).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `skill_code` | `VARCHAR(50)` | UQ, NN | Mã kỹ năng duy nhất (ví dụ: `past_simple`). Dùng trong prompt AI và API |
| `skill_name` | `VARCHAR(100)` | NN | Tên hiển thị tiếng Việt/Anh (ví dụ: "Thì quá khứ đơn / Past Simple") |
| `category` | `VARCHAR(50)` | | Nhóm kỹ năng: `GRAMMAR`, `VOCABULARY`, `PRONUNCIATION`, `READING`, `WRITING`, `LISTENING`, `SPEAKING` |
| `description` | `TEXT` | | Mô tả chi tiết kỹ năng, dùng trong báo cáo SKP cho gia sư |

---

#### Bảng `quizzes`

> Bài quiz trắc nghiệm gắn với một **bài giảng** (V16: cột `session_id` → `lesson_id` — quiz không còn "thuộc buổi", học sinh xem quiz theo lớp/bài giảng, đã chốt D-03). Gia sư tạo qua AI trực tiếp (UC-T03) hoặc import từ bên ngoài (UC-T03b).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `lesson_id` | `BIGINT` | FK → lessons.id, NN | FK tới bài giảng. Suy ra gia sư/HS qua `lessons → classes`, tránh dữ liệu lệch |
| `title` | `VARCHAR(200)` | | Tiêu đề quiz |
| `status` | `VARCHAR(20)` | NN | Trạng thái: `DRAFT` (Bản nháp), `ASSIGNED` (Đã giao), `COMPLETED` (Đã hoàn thành), `EXPIRED` (Hết hạn). Chuyển đổi theo UC-T03 và UC-ST-08 |
| `source` | `VARCHAR(20)` | NN | Nguồn tạo: `AI_DIRECT` (Option A — sinh trực tiếp), `IMPORTED` (Option B — import file). Phục vụ thống kê chi phí Dual-Mode |
| `deadline` | `TIMESTAMPTZ` | | Hạn nộp bài, gia sư thiết lập khi giao (UC-T03 bước 8). HS làm quá hạn thì quiz chuyển EXPIRED |
| `total_questions` | `SMALLINT` | | Tổng số câu hỏi, cache để hiển thị nhanh (UC-ST-08 bước 2) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo quiz |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật |

---

#### Bảng `quiz_questions`

> Từng câu hỏi trắc nghiệm A/B/C/D trong quiz. Chứa đáp án đúng, lời giải thích, cấp độ CEFR và thẻ kỹ năng (UC-T03, UC-ST-08, Mô tả đề tài mục 3.1).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `quiz_id` | `BIGINT` | FK → quizzes.id, NN | FK tới quiz chứa câu hỏi |
| `question_number` | `SMALLINT` | NN | Số thứ tự câu trong quiz (1, 2, 3...) |
| `question_text` | `TEXT` | NN | Nội dung câu hỏi (UC-T03: hiển thị bên trái) |
| `option_a` | `VARCHAR(500)` | NN | Phương án A |
| `option_b` | `VARCHAR(500)` | NN | Phương án B |
| `option_c` | `VARCHAR(500)` | NN | Phương án C |
| `option_d` | `VARCHAR(500)` | NN | Phương án D |
| `correct_answer` | `CHAR(1)` | NN | Đáp án đúng: `A`, `B`, `C` hoặc `D` (UC-ST-08 bước 5: đối chiếu đáp án) |
| `explanation` | `TEXT` | | Lời giải thích chi tiết do AI soạn. Hiển thị ngay sau khi HS trả lời (UC-ST-08 bước 5) |
| `cefr_level` | `VARCHAR(5)` | | Cấp độ CEFR tham khảo: `A1`, `A2`, `B1`, `B2`, `C1`, `C2` (UC-T03: "độ khó CEFR") |
| `skill_id` | `BIGINT` | FK → skills.id | FK tới kỹ năng. Là điểm nối giữa câu hỏi và SKP hồ sơ HS (Mô tả đề tài mục 3.1: Skill Mastery) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo câu hỏi |

---

#### Bảng `quiz_answers`

> Câu trả lời từng câu hỏi của học sinh. Là nguồn gốc tính điểm Elo và danh sách ôn tập Spaced Repetition (UC-ST-08, Mô tả đề tài mục 3.2).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `question_id` | `BIGINT` | FK → quiz_questions.id, NN | FK tới câu hỏi được trả lời |
| `student_id` | `BIGINT` | FK → students.id, NN | FK tới học sinh trả lời |
| `selected_answer` | `CHAR(1)` | NN | Đáp án HS đã chọn: `A`, `B`, `C` hoặc `D` (UC-ST-08 bước 4) |
| `is_correct` | `BOOLEAN` | NN | Kết quả đúng/sai, tính tự động khi so sánh với `correct_answer`. Câu sai (`is_correct = false`) tự động vào danh sách ôn tập (UC-ST-08 bước 6) |
| `elo_before` | `INTEGER` | | Điểm Elo của HS trước khi trả lời câu này |
| `elo_after` | `INTEGER` | | Điểm Elo sau khi cập nhật theo thuật toán Elo Rating (Mô tả đề tài mục 3.1) |
| `elo_change` | `INTEGER` | | Mức thay đổi Elo = `elo_after - elo_before`. Hiển thị tổng kết cuối quiz (UC-ST-08 bước 8) |
| `next_review` | `TIMESTAMPTZ` | | Thời điểm ôn tập tiếp theo theo thuật toán SM-2 (Mô tả đề tài mục 3.2). NULL nếu trả lời đúng lần đầu |
| `review_count` | `SMALLINT` | DEFAULT 0 | Số lần đã ôn tập câu này (SM-2: quyết định khoảng cách ôn tiếp theo) |
| `easiness_factor` | `DECIMAL(3,2)` | DEFAULT 2.50 | Hệ số dễ của SM-2 (1.30 – 2.50), cập nhật sau mỗi lần ôn |
| `answered_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm HS trả lời câu này |

> **Ràng buộc:** UNIQUE (`student_id`, `question_id`) — mỗi HS chỉ trả lời 1 lần mỗi câu.

---

#### View `v_student_skill_stats` (không phải bảng)

> **Student Knowledge Profile (SKP)** — hồ sơ kỹ năng theo từng skill của học sinh. **Không lưu thành bảng**: mọi số liệu đều tính được từ `quiz_answers` nối `quiz_questions` (qua `skill_id`), nên dùng view để không bị lệch dữ liệu. Elo chỉ tính chung cho học sinh (`students.elo`, lịch sử ở `quiz_answers.elo_*`), không tính riêng theo kỹ năng. Là đầu vào cho AI sinh bài cá nhân hóa (Mô tả đề tài mục 3.1, 3.3) và bảng "Thống kê Hồ sơ Học sinh" của gia sư (UC-T03).

| Cột của view | Cách tính |
|---|---|
| `student_id`, `skill_id` | `GROUP BY` từ `quiz_answers` nối `quiz_questions` |
| `total_correct`, `total_incorrect`, `total_attempts` | `COUNT` có điều kiện trên `is_correct` |
| `error_rate` | `total_incorrect / total_attempts`, dùng sắp xếp bảng kỹ năng (UC-T03) |
| `last_practiced_at` | `MAX(answered_at)` |
| `mastery_score`, `confidence_score` | Công thức ở backend: mastery = tỷ lệ đúng có trọng số cấp độ CEFR và độ mới; confidence theo số lần thử, độ đa dạng câu hỏi, độ mới của kết quả (Mô tả đề tài mục 3.1) |

> **Lưu ý:** `last_reviewed_at` của SM-2 không còn lưu vì `quiz_answers` chỉ giữ 1 lần trả lời mỗi câu (UNIQUE `student_id`, `question_id`).

---

### 2.6 Nhóm 6: Tài chính & Khiếu nại

#### Bảng `payments`

> Khoản thu của trung tâm: phí nhận lớp của gia sư (mặc định 40% học phí tháng đầu) hoặc học phí phụ huynh đóng trước cho lớp online. Hệ thống **tạo khoản phí `NEW` ngay khi ghép lớp (tạo lớp `TRIAL`)** để snapshot `fee_percentage` + `price_per_session` tại thời điểm ghép — tránh phí bị thay đổi sau đó. `amount` để trống (`NULL`) cho đến khi Lễ tân/Admin kích hoạt lớp (`TRIAL → ACTIVE`), bổ sung `classes.sessions_per_week` (V11 — nguồn duy nhất tính phí; `class_requests.sessions_per_week` chỉ là giá trị đề xuất ở đơn) và tính `amount` theo công thức → payment chuyển `NEW → NOT_SUBMITTED`. Gia sư nộp minh chứng (UC-T08) hoặc Lễ tân thu hộ tại quầy (UC-REC-10), **Kế toán đối chiếu số tiền thực nhận và xác nhận** (UC-ACC-03). Lễ tân hoặc Admin chỉnh tỷ lệ phí khi khoản phí `NEW` hoặc `NOT_SUBMITTED`; Kế toán không được chỉnh.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `class_id` | `BIGINT` | FK → classes.id, NN | FK tới lớp học, phí gắn với lớp |
| `payer_type` | `VARCHAR(20)` | NN | Người nộp phí: `TUTOR` (gia sư nộp phí nhận lớp), `PARENT` (phụ huynh nộp học phí trước cho lớp online — Quy định nền tảng I.4, II.6) |
| `fee_percentage` | `DECIMAL(5,2)` | | Tỷ lệ phí nhận lớp, trong khoảng 0-50%, mặc định 40% (Quy định nền tảng I.6). Lễ tân hoặc Admin được chỉnh khi `status = NOT_SUBMITTED`, Kế toán không được chỉnh |
| `amount` | `DECIMAL(12,0)` | | Số tiền phải nộp (VNĐ), lưu cố định. **`NULL` khi payment ở trạng thái `NEW`** (chưa kích hoạt lớp, chưa có đủ dữ liệu tính). Khi kích hoạt lớp (`TRIAL → ACTIVE`), backend tính = `fee_percentage × sessions_per_week × 4 × price_per_session` (đọc `classes.sessions_per_week` + `classes.price_per_session` — V11), làm tròn đến nghìn đồng → payment chuyển `NEW → NOT_SUBMITTED`. Chỉ tính lại khi Lễ tân hoặc Admin đổi `fee_percentage` lúc chưa có minh chứng. **NOT NULL khi status ≠ NEW** (enforced ở backend) |
| `payment_method` | `VARCHAR(20)` | | Cách nộp: `BANK_TRANSFER` (chuyển khoản, kèm ảnh biên lai), `CASH` (tiền mặt tại quầy, Lễ tân thu hộ — UC-REC-10). Ghi khi nộp minh chứng |
| `proof_url` | `VARCHAR(500)` | | Đường dẫn ảnh biên lai chuyển khoản (QR Proof) hoặc ảnh phiếu thu tiền mặt trên S3 |
| `received_amount` | `DECIMAL(12,0)` | | Số tiền **thực nhận** do Kế toán nhập sau khi đối chiếu sao kê ngân hàng hoặc quỹ tiền mặt (UC-ACC-03). Chỉ xác nhận được khi `received_amount >= amount`; thiếu thì yêu cầu nộp lại. Là nguồn số liệu doanh thu (UC-ACC-05) |
| `status` | `VARCHAR(20)` | NN | Trạng thái: `NEW` (Đã tạo khi ghép lớp, chưa kích hoạt — `amount` = NULL, chỉ lưu `fee_percentage` + `price_per_session` snapshot), `NOT_SUBMITTED` (Lớp đã kích hoạt, `amount` đã tính, chưa nộp minh chứng), `SUBMITTED` (Chờ Kế toán xác nhận), `APPROVED` (Đã xác nhận), `RESUBMIT_REQUIRED` (Yêu cầu gửi lại), `CANCELLED` (Hủy — khi lớp `TRIAL` bị hủy hoặc ghép lại) |
| `reject_reason` | `TEXT` | | Lý do Kế toán yêu cầu gửi lại minh chứng: ảnh không hợp lệ, số tiền thực nhận thiếu, chưa thấy tiền về tài khoản (UC-ACC-03) |
| `uploaded_by` | `BIGINT` | FK → users.id | ID người tải minh chứng (gia sư, hoặc Lễ tân thu hộ) |
| `uploaded_at` | `TIMESTAMPTZ` | | Thời điểm nộp minh chứng |
| `reviewed_by` | `BIGINT` | FK → users.id | ID **Kế toán** xác nhận hoặc yêu cầu gửi lại. **Phải khác `uploaded_by`** (kiểm soát chéo — C-04) |
| `reviewed_at` | `TIMESTAMPTZ` | | Thời điểm xác nhận. Doanh thu được ghi nhận theo ngày này (UC-ACC-05) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo khoản phí |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật |

---

#### Bảng `complaints`

> Đơn khiếu nại tại quầy. Lễ tân tiếp nhận, ghi nhận thông tin người khiếu nại (có thể là phụ huynh không có tài khoản) và xử lý (UC-REC-14, UC-REC-15, UC-REC-16). Mỗi khiếu nại gắn với một lớp cần gia sư. Có hai loại. `NON_REFUND` (hủy lớp hoặc ghép lại gia sư) do Lễ tân tự xử lý; với lớp đã ghép thành công chỉ tiếp nhận và xử lý trong 7 ngày kể từ `classes.active_from`. `REFUND` chỉ áp dụng lớp Online vì phụ huynh nộp tiền trước, được Lễ tân chuyển sang Kế toán bằng một yêu cầu hoàn tiền (`refunds`); đơn tự đóng khi Kế toán hoàn tiền xong (UC-ACC-04).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `class_request_id` | `BIGINT` | FK → class_requests.id, NN | Lớp cần gia sư bị khiếu nại (V22) |
| `class_id` | `BIGINT` | FK → classes.id | Lớp học `TRIAL`/`ACTIVE` của lớp cần gia sư tại thời điểm tạo đơn. NULL khi lớp chưa có gia sư; bắt buộc với `REFUND` (V22, trước đó NN) |
| `complainant_name` | `VARCHAR(100)` | NN | Tên người khiếu nại — ghi trực tiếp vì có thể là PH không có tài khoản (UC-REC-14 form) |
| `complainant_phone` | `VARCHAR(15)` | NN | SĐT người khiếu nại (UC-REC-14 form) |
| `complainant_role` | `VARCHAR(20)` | NN | Vai trò: `PARENT`, `TUTOR`, `STUDENT` (UC-REC-14: "Role") |
| `complaint_type` | `VARCHAR(30)` | NN | Loại khiếu nại: `REFUND` (Hoàn tiền), `NON_REFUND` (Không hoàn tiền: hủy lớp hoặc ghép lại gia sư) — UC-REC-14, UC-REC-15 |
| `complaint_content` | `TEXT` | NN | Nội dung chi tiết lý do khiếu nại (UC-REC-14: "Lí do khiếu nại") |
| `status` | `VARCHAR(20)` | NN | Trạng thái: `PENDING` (Chờ xử lý), `PROCESSING` (Chờ Kế toán hoàn tiền), `RESOLVED` (Đã xử lý), `CANCELLED` (Đã hủy) — UC-REC-16, UC-ACC-04 |
| `resolution` | `TEXT` | | Kết quả xử lý chi tiết (UC-REC-16: "Kết quả xử lý & Ghi chú"). Với `REFUND`, hệ thống tự ghi khi Kế toán hoàn tiền xong |
| `request_outcome` | `VARCHAR(20)` | | Kết quả với đối tượng khi giải quyết khiếu nại `NON_REFUND`: `REMATCH` (Ghép lại), `CANCELLED` (Hủy lớp). Lưu riêng vì trạng thái `class_requests` còn đổi tiếp (V22, C-17) |
| `received_by` | `BIGINT` | FK → users.id, NN | ID Lễ tân tiếp nhận khiếu nại (UC-REC-14) |
| `resolved_by` | `BIGINT` | FK → users.id | ID người đóng đơn: Lễ tân (`NON_REFUND`, UC-REC-16) hoặc Kế toán đã hoàn tiền (`REFUND`, UC-ACC-04) |
| `resolved_at` | `TIMESTAMPTZ` | | Thời điểm giải quyết xong |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tiếp nhận khiếu nại |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật |

---

#### Bảng `complaint_attachments`

> Ảnh minh chứng khi giải quyết khiếu nại. Một đơn có thể có nhiều ảnh (UC-REC-16: "Đính kèm minh chứng").

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `complaint_id` | `BIGINT` | FK → complaints.id, NN | FK tới đơn khiếu nại |
| `file_url` | `VARCHAR(500)` | NN | Đường dẫn ảnh minh chứng trên S3 |
| `file_name` | `VARCHAR(255)` | | Tên file hiển thị |
| `uploaded_by` | `BIGINT` | FK → users.id, NN | ID Lễ tân tải minh chứng |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tải lên |

---

#### Bảng `refunds`

> Yêu cầu hoàn tiền phát sinh từ khiếu nại `REFUND`. Lễ tân tạo yêu cầu kèm số tiền đề xuất và tài khoản nhận (UC-REC-16), **Kế toán duyệt số tiền, chuyển khoản và tải biên lai** hoặc từ chối kèm lý do (UC-ACC-04). Tách khỏi `complaints` vì có vòng đời và người xử lý riêng, và một khiếu nại có thể phải gửi lại yêu cầu sau khi bị từ chối.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `complaint_id` | `BIGINT` | FK → complaints.id, NN | Khiếu nại `REFUND` sinh ra yêu cầu này. Một khiếu nại có tối đa 1 yêu cầu đang `PENDING` hoặc đã `PAID` (C-12) |
| `payment_id` | `BIGINT` | FK → payments.id, NN | Khoản đã thu bị hoàn (phí nhận lớp của gia sư hoặc học phí phụ huynh đóng trước). Khoản này phải ở `APPROVED` và cùng lớp với khiếu nại |
| `requested_amount` | `DECIMAL(12,0)` | NN | Số tiền Lễ tân đề xuất hoàn sau khi thống nhất với người khiếu nại |
| `approved_amount` | `DECIMAL(12,0)` | | Số tiền Kế toán chốt hoàn. Không vượt quá `payments.received_amount` trừ các lần đã hoàn trước của cùng khoản (C-10). Là nguồn số liệu tiền hoàn trong thống kê (UC-ACC-05) |
| `recipient_name` | `VARCHAR(100)` | NN | Tên chủ tài khoản nhận tiền hoàn |
| `bank_name` | `VARCHAR(100)` | NN | Ngân hàng nhận tiền hoàn |
| `bank_account_number` | `VARCHAR(30)` | NN | Số tài khoản nhận tiền hoàn |
| `status` | `VARCHAR(20)` | NN, DEFAULT 'PENDING' | `PENDING` (Chờ Kế toán xử lý), `PAID` (Đã hoàn tiền), `REJECTED` (Kế toán từ chối) |
| `reject_reason` | `TEXT` | | Lý do Kế toán từ chối (số tiền vượt khoản đã thu, sai thông tin tài khoản...). Khiếu nại quay về `PENDING` để Lễ tân xử lý lại |
| `proof_url` | `VARCHAR(500)` | | Ảnh biên lai chuyển khoản hoàn tiền trên S3, bắt buộc khi chuyển `PAID` |
| `requested_by` | `BIGINT` | FK → users.id, NN | Lễ tân tạo yêu cầu |
| `processed_by` | `BIGINT` | FK → users.id | Kế toán xử lý. **Phải khác `requested_by`** (C-11) |
| `processed_at` | `TIMESTAMPTZ` | | Thời điểm hoàn tiền hoặc từ chối. Tiền hoàn được ghi nhận theo ngày này (UC-ACC-05) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm tạo yêu cầu |
| `updated_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm cập nhật |

> **Thống kê tài chính (UC-ACC-05) không cần bảng riêng.** Số liệu tính trực tiếp từ hai bảng trên theo khoảng thời gian chọn:
> - Tiền thu = `SUM(payments.received_amount)` với `status = 'APPROVED'`, lọc theo `reviewed_at`.
> - Tiền hoàn = `SUM(refunds.approved_amount)` với `status = 'PAID'`, lọc theo `processed_at`.
> - Doanh thu thuần = Tiền thu − Tiền hoàn.
> - Công nợ = `SUM(payments.amount)` với `status IN ('NOT_SUBMITTED','RESUBMIT_REQUIRED')`.
> - Chia nhỏ theo tháng, `payer_type`, gia sư (`classes.tutor_id`) hoặc hình thức dạy (`classes.teaching_mode`).

---

### 2.7 Nhóm 7: Hệ thống

#### Bảng `notifications`

> Thông báo chuông cho người dùng. Phụ huynh không có tài khoản nên thông báo cho PH đi qua tài khoản HS (UC-ST-09).

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `user_id` | `BIGINT` | FK → users.id, NN | ID người nhận thông báo |
| `title` | `VARCHAR(200)` | NN | Tiêu đề thông báo (UC-ST-09: hiển thị trong danh sách) |
| `content` | `TEXT` | | Nội dung tóm tắt thông báo |
| `link_url` | `VARCHAR(500)` | | Đường dẫn điều hướng khi click thông báo (UC-ST-09 bước 5: "liên kết buổi học, bài tập") |
| `link_entity_type` | `VARCHAR(30)` | | Loại đối tượng liên kết: `SESSION`, `QUIZ`, `CLASS`, `PAYMENT`, `COMPLAINT`... |
| `link_entity_id` | `BIGINT` | | ID đối tượng liên kết |
| `is_read` | `BOOLEAN` | NN, DEFAULT FALSE | Cờ đã đọc, cập nhật khi HS mở thông báo (UC-ST-09 bước 4) |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm gửi thông báo |

---

#### Bảng `audit_logs`

> Nhật ký hệ thống ghi ngầm các thao tác quan trọng (duyệt hồ sơ, xác nhận phí, hoàn tiền, xuất báo cáo tài chính, thêm nhân sự, giải quyết khiếu nại...). Sử dụng `entity_type` + `entity_id` thay vì FK cứng để ghi cho mọi loại đối tượng.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính tự tăng |
| `user_id` | `BIGINT` | FK → users.id, NN | ID người thực hiện thao tác (Lễ tân, Admin) |
| `action` | `VARCHAR(50)` | NN | Hành động: `APPROVE_TUTOR`, `REJECT_TUTOR`, `COLLECT_PAYMENT_PROOF`, `UPDATE_FEE_RATE`, `APPROVE_PAYMENT`, `REQUEST_PAYMENT_RESUBMIT`, `REQUEST_REFUND`, `PAY_REFUND`, `REJECT_REFUND`, `EXPORT_FINANCE_REPORT`, `CREATE_EMPLOYEE`, `CREATE_COMPLAINT`, `UPDATE_COMPLAINT`, `CANCEL_COMPLAINT`, `RESOLVE_COMPLAINT`... |
| `entity_type` | `VARCHAR(30)` | NN | Loại đối tượng bị tác động: `TUTOR`, `PAYMENT`, `REFUND`, `COMPLAINT`, `USER`... |
| `entity_id` | `BIGINT` | NN | ID đối tượng bị tác động |
| `details` | `JSONB` | | Chi tiết thay đổi (old value -> new value), lưu linh hoạt dạng JSON |
| `ip_address` | `VARCHAR(45)` | | Địa chỉ IP người thực hiện, bảo mật và truy vết |
| `created_at` | `TIMESTAMPTZ` | NN, DEFAULT NOW() | Thời điểm ghi nhật ký |

---

#### Bảng `invalidated_token` (hạ tầng)

> Bảng **hạ tầng xác thực JWT** (V1, không phải nghiệp vụ). Lưu access/refresh token đã bị thu hồi khi user logout hoặc refresh: backend tra bảng này để từ chối token đã invalid trong thời gian còn hiệu lực.

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `VARCHAR(255)` | PK | Token (chữ ký băm) đã bị thu hồi |
| `expiry_time` | `TIMESTAMP(6)` | | Thời điểm token hết hạn; token hết hạn có thể purge định kỳ |

---

### 2.7b Nhóm 8: Nhắn tin & Đề xuất lớp học (MSG)

> Tin nhắn thường lưu ở Rocket.Chat/MongoDB, **không** sao chép vào PostgreSQL. PostgreSQL giữ ánh xạ tài khoản và phòng, đề xuất, log kiểm duyệt, cấu hình phí và outbox. Trình duyệt chỉ gọi backend Spring Boot, không nhận token Rocket.Chat.

#### Bảng `rocket_chat_accounts`

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `user_id` | `BIGINT` | PK, FK → users.id | Người dùng hệ thống |
| `rocket_user_id` | `VARCHAR(64)` | NN, UQ | Id tài khoản Rocket.Chat |
| `rocket_username` | `VARCHAR(100)` | NN, UQ | Username ổn định `ep_u{user_id}` (không dùng email làm khóa) |
| `provisioned_at` | `TIMESTAMPTZ` | NN | Thời điểm tạo lười khi mở chat lần đầu |

#### Bảng `chat_rooms`

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính |
| `room_type` | `VARCHAR(20)` | NN, CHECK | `DIRECT` (phụ huynh - gia sư) hoặc `APPLICATION` (phụ huynh - một lượt ứng tuyển) |
| `parent_id` | `BIGINT` | FK → parents.id, NN | Phụ huynh |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | Gia sư |
| `class_application_id` | `BIGINT` | FK → class_applications.id, UQ, NULL | Lượt ứng tuyển của room `APPLICATION`; NULL với `DIRECT` (và khi application bị xóa, room chuyển chỉ đọc) |
| `rocket_room_id` | `VARCHAR(64)` | NN, UQ | Phòng private (group) trên Rocket.Chat, gồm phụ huynh, gia sư và tài khoản hệ thống |
| `status` | `VARCHAR(20)` | NN | `ACTIVE`, `CLOSED`. Quyền ghi còn phụ thuộc: gia sư `ACTIVE`; room `APPLICATION` cần application `APPLIED`/`SELECTED` và tin `OPEN`/`REMATCH`/`MATCHED` |
| `last_message_at` | `TIMESTAMPTZ` | | Thời điểm tin cuối, dùng sắp xếp danh sách |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | NN | |

> Partial UNIQUE (`parent_id`, `tutor_id`) WHERE `room_type = 'DIRECT'`; phụ huynh có thể có đồng thời room `DIRECT` và room `APPLICATION` với cùng một gia sư (hai room độc lập).

#### Bảng `contracts`

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | Khóa chính |
| `room_id` | `BIGINT` | FK → chat_rooms.id, NN | Phòng chứa đề xuất; UNIQUE (`room_id`, `version`) |
| `tutor_id` | `BIGINT` | FK → tutors.id, NN | Gia sư tạo đề xuất |
| `version` | `SMALLINT` | NN | Số phiên bản trong phòng (#1, #2...) |
| `student_id` | `BIGINT` | FK → students.id | Con đã có hồ sơ; NULL khi học sinh mới. CHECK `student_id` hoặc `student_name` có giá trị |
| `student_name` / `student_grade` / `student_school` / `student_learning_goal` | | | Thông tin học sinh mới; hồ sơ được tạo khi phụ huynh đồng ý |
| `class_type` | `VARCHAR(20)` | NN | `SHORT_TERM`, `REGULAR` |
| `fee_percentage` | `DECIMAL(5,2)` | NN | Tỷ lệ phí chụp từ `platform_fee_policies` lúc tạo |
| `price_per_session` | `DECIMAL(12,0)` | NN, > 0 | Học phí mỗi buổi |
| `start_date` | `DATE` | NN (V34) | Ngày bắt đầu học (ngày bất kỳ, không ở quá khứ khi tạo) |
| `trial_date`, `trial_time_from/to` | `DATE`, `TIME` | NN | Buổi dạy thử: buổi đầu tiên trong lịch tính từ `start_date` |
| `class_mode` | `VARCHAR(20)` | NN | `AT_HOME`, `ONLINE` |
| `learning_address` | `VARCHAR(500)` | NULL (V29) | Địa chỉ học offline: với đề xuất `class_mode = AT_HOME`, gia sư chốt địa chỉ học tại thời điểm tạo đề xuất — lấy từ `parents.address` (địa chỉ mặc định của phụ huynh, phải có trước khi nhắn tin); NULL với đề xuất `ONLINE` |
| `note` | `TEXT` | | Ghi chú (quét PII như tin nhắn) |
| `status` | `VARCHAR(20)` | NN | `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`, `EXPIRED` |
| `rejection_reason`, `decided_at` | | | Lý do từ chối/rút và thời điểm quyết định |
| `rocket_message_id` | `VARCHAR(64)` | UQ | Tin thẻ đề xuất trong Rocket.Chat |
| `created_at`, `expires_at` | `TIMESTAMPTZ` | NN | Hết hạn sau 7 ngày nếu `PENDING` |

> Partial UNIQUE: mỗi học sinh tối đa một đề xuất `PENDING` trong một room (theo `student_id`, hoặc theo `LOWER(student_name)` với học sinh mới).

#### Bảng `contract_schedule_slots` (V34)

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `contract_id` | `BIGINT` | PK, FK → contracts.id (ON DELETE CASCADE) | Đề xuất chứa khung giờ |
| `day_of_week` | `SMALLINT` | PK, CHECK 1-7 | Thứ trong tuần (1 = T2 ... 7 = CN) |
| `start_time`, `end_time` | `TIME` | NN, `start_time < end_time` | Giờ học riêng của thứ đó |

#### Bảng `platform_fee_policies`

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | |
| `class_type` | `VARCHAR(20)` | NN, CHECK | `SHORT_TERM`, `REGULAR` |
| `fee_percentage` | `DECIMAL(5,2)` | NN, 0-50 | Seed: `SHORT_TERM` = 25, `REGULAR` = 35 |
| `effective_from` | `TIMESTAMPTZ` | NN | Dòng mới nhất có `effective_from <= NOW()` và `active` là tỷ lệ hiện hành |
| `active` | `BOOLEAN` | NN | |
| `created_by` | `BIGINT` | FK → users.id | Admin thay đổi; đổi tỷ lệ = thêm dòng mới, không sửa dòng cũ |

#### Bảng `chat_pii_events`

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | |
| `room_id` | `BIGINT` | FK → chat_rooms.id, NN | |
| `user_id` | `BIGINT` | FK → users.id | Người gửi (hoặc người đồng ý với `PHONE_UNLOCKED`) |
| `type` | `VARCHAR(20)` | NN | `PII_BLOCKED`, `PHONE_UNLOCKED`, `REVIEW_REINSTATED` |
| `detail` | `JSONB` | | Loại vi phạm, nguồn (`ROCKETCHAT_APP`), `contractId` khi mở khóa SĐT |
| `blocked_text` | `TEXT` | | Nội dung bị chặn, chỉ Lễ tân/Admin xem, không tự công khai lại |
| `reviewed_by`, `reviewed_at`, `review_note` | | | Lễ tân đã xem xét |
| `created_at` | `TIMESTAMPTZ` | NN | |

#### Bảng `chat_outbox`

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Giải thích |
|---|---|---|---|
| `id` | `BIGSERIAL` | PK | |
| `event_type` | `VARCHAR(40)` | NN | `CONTRACT_ACCEPTED`, `CONTRACT_REJECTED`, `CONTRACT_WITHDRAWN`, `CONTRACT_EXPIRED` |
| `room_id` | `BIGINT` | FK → chat_rooms.id, NN | |
| `payload` | `JSONB` | NN | Nội dung tin hệ thống |
| `status` | `VARCHAR(20)` | NN | `PENDING`, `SENT`, `FAILED` |
| `attempts`, `next_attempt_at`, `last_error` | | | Backoff khi Rocket.Chat tạm lỗi |
| `created_at`, `sent_at` | `TIMESTAMPTZ` | | |

---

### 2.8 MongoDB Collection

#### Collection `ai_chat_messages`

> Lịch sử hội thoại giữa gia sư và Chatbot AI (UC-T03). Lưu ở MongoDB vì dữ liệu dạng văn bản tự do, không cần join SQL, tách khỏi PostgreSQL để tránh phình bảng quan hệ. Liên kết mềm qua `lesson_id` (V16, đổi tên từ `session_id` — chat gắn bài giảng, DB dev reset nên không migrate data).

| Thuộc tính | Kiểu dữ liệu | Giải thích |
|---|---|---|
| `_id` | `ObjectId` | Khóa chính MongoDB tự sinh |
| `lesson_id` | `Long` | ID bài giảng PostgreSQL, liên kết mềm (không FK thật) |
| `tutor_id` | `Long` | ID user (gia sư), backend kiểm tra quyền |
| `role` | `String` | Vai trò trong hội thoại: `user` (gia sư) hoặc `assistant` (AI) |
| `content` | `String` | Nội dung tin nhắn |
| `attachments` | `Array<Object>` | Tài liệu đính kèm (file_url, file_name) nếu gia sư gửi kèm |
| `created_at` | `DateTime` | Thời điểm gửi tin nhắn |

---

## 3. Sơ đồ ERD

```mermaid
erDiagram
    %% ====== NHOM 1 - TAI KHOAN VA NGUOI DUNG ======
    users {
        BIGSERIAL id PK
        VARCHAR username
        VARCHAR password_hash
        VARCHAR full_name
        VARCHAR email
        VARCHAR phone
        DATE date_of_birth
        VARCHAR gender
        VARCHAR avatar_url
        VARCHAR role
        VARCHAR status
        BOOLEAN must_change_password
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    invalidated_token {
        VARCHAR id PK
        TIMESTAMP expiry_time
    }

    employees {
        BIGINT id PK, FK
        VARCHAR employee_code
        DATE hired_date
    }

    parents {
        BIGSERIAL id PK
        BIGINT user_id FK
        VARCHAR full_name
        VARCHAR phone
        VARCHAR purpose
        VARCHAR province
        VARCHAR district
        VARCHAR email
        VARCHAR address
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    students {
        BIGINT id PK, FK
        BIGINT parent_id FK
        VARCHAR school
        VARCHAR grade
        TEXT learning_goal
        INTEGER elo
        TIMESTAMPTZ updated_at
    }

    %% ====== NHOM 2 - HO SO GIA SU ======
    tutors {
        BIGINT id PK, FK
        VARCHAR address
        VARCHAR hometown
        VARCHAR university
        VARCHAR education_status
        SMALLINT experience_years
        TEXT bio
        VARCHAR video_url
        BOOLEAN is_open_to_teaching
        VARCHAR profile_status
        TEXT rejection_reason
        BIGINT reviewed_by FK
        TIMESTAMPTZ reviewed_at
        TIMESTAMPTZ submitted_at
        TIMESTAMPTZ updated_at
    }

    tutor_credentials {
        BIGSERIAL id PK
        BIGINT tutor_id FK
        VARCHAR credential_type
        VARCHAR title
        VARCHAR score
        TEXT description
        DATE issued_at
        VARCHAR file_url
        BOOLEAN is_verified
        BIGINT verified_by FK
        TIMESTAMPTZ verified_at
        TIMESTAMPTZ created_at
    }

    tutor_specialties {
        BIGSERIAL id PK
        BIGINT tutor_id FK
        VARCHAR specialty
        VARCHAR grade_level
        BIGINT credential_id FK
        BOOLEAN is_verified
        BIGINT verified_by FK
        TIMESTAMPTZ verified_at
    }

    tutor_prices {
        BIGSERIAL id PK
        BIGINT tutor_id FK
        VARCHAR teaching_mode
        DECIMAL price_per_session
        VARCHAR program
    }

    tutor_availabilities {
        BIGSERIAL id PK
        BIGINT tutor_id FK
        SMALLINT day_of_week
        VARCHAR time_slot
    }

    tutor_service_areas {
        BIGSERIAL id PK
        BIGINT tutor_id FK
        VARCHAR province
        VARCHAR district
    }

    %% ====== NHOM 8 - NHAN TIN VA DE XUAT (MSG) ======
    oauth_accounts {
        BIGSERIAL id PK
        BIGINT user_id FK
        VARCHAR provider
        VARCHAR provider_user_id
    }

    rocket_chat_accounts {
        BIGINT user_id PK
        VARCHAR rocket_user_id
        VARCHAR rocket_username
    }

    chat_rooms {
        BIGSERIAL id PK
        VARCHAR room_type
        BIGINT parent_id FK
        BIGINT tutor_id FK
        BIGINT class_application_id FK
        VARCHAR rocket_room_id
        VARCHAR status
    }

    contracts {
        BIGSERIAL id PK
        BIGINT room_id FK
        BIGINT tutor_id FK
        SMALLINT version
        BIGINT student_id FK
        VARCHAR student_name
        VARCHAR class_type
        DECIMAL fee_percentage
        DECIMAL price_per_session
        VARCHAR status
    }

    platform_fee_policies {
        BIGSERIAL id PK
        VARCHAR class_type
        DECIMAL fee_percentage
        TIMESTAMPTZ effective_from
    }

    chat_pii_events {
        BIGSERIAL id PK
        BIGINT room_id FK
        VARCHAR type
    }

    chat_outbox {
        BIGSERIAL id PK
        BIGINT room_id FK
        VARCHAR status
    }

    %% ====== NHOM 3 - YEU CAU VA GHEP LOP ======
    class_requests {
        BIGSERIAL id PK
        BIGINT parent_id FK
        VARCHAR source
        VARCHAR purpose
        VARCHAR province
        VARCHAR district
        TEXT class_requirement
        VARCHAR teaching_mode
        DECIMAL price_per_session
        SMALLINT sessions_per_week
        DECIMAL fee_percentage
        TEXT preferred_schedule
        TEXT tutor_requirement
        VARCHAR status
        TEXT cancel_reason
        BIGINT created_by FK
        BIGINT handled_by FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    class_applications {
        BIGSERIAL id PK
        BIGINT class_request_id FK
        BIGINT tutor_id FK
        TEXT message
        VARCHAR status
        TIMESTAMPTZ applied_at
    }

    %% ====== NHOM 4 - LOP HOC VA BAI GIANG ======
    classes {
        BIGSERIAL id PK
        BIGINT contract_id FK
        VARCHAR class_type
        DECIMAL fee_percentage
        DATE end_date
        BIGINT tutor_id FK
        BIGINT student_id FK
        VARCHAR class_name
        VARCHAR status
        VARCHAR teaching_mode
        DATE active_from
        DECIMAL price_per_session
        SMALLINT sessions_per_week
        TEXT tutor_note
        DATE trial_date
        TIME trial_start_time
        TIME trial_end_time
        VARCHAR trial_teaching_mode
        VARCHAR trial_meeting_url
        VARCHAR trial_location
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    class_schedules {
        BIGSERIAL id PK
        BIGINT class_id FK
        SMALLINT day_of_week
        TIME start_time
        TIME end_time
        DATE valid_from
        DATE valid_to
    }

    schedule_exceptions {
        BIGSERIAL id PK
        BIGINT class_id FK
        BIGINT schedule_id FK
        DATE exception_date
        VARCHAR exception_type
        DATE new_date
        TIME new_start_time
        TIME new_end_time
        TEXT reason
        BIGINT created_by FK
        TIMESTAMPTZ created_at
    }

    lessons {
        BIGSERIAL id PK
        BIGINT class_id FK
        VARCHAR title
        VARCHAR status
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    teaching_logs {
        BIGSERIAL id PK
        BIGINT class_id FK
        DATE log_date
        TIME start_time
        TIME end_time
        TEXT knowledge
        TEXT homework
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    lesson_materials {
        BIGSERIAL id PK
        BIGINT lesson_id FK
        BIGINT uploaded_by FK
        VARCHAR file_name
        VARCHAR file_url
        VARCHAR file_type
        BIGINT file_size
        TIMESTAMPTZ created_at
    }

    %% ====== NHOM 5 - QUIZ VA ELO VA SKP ======
    skills {
        BIGSERIAL id PK
        VARCHAR skill_code
        VARCHAR skill_name
        VARCHAR category
        TEXT description
    }

    quizzes {
        BIGSERIAL id PK
        BIGINT lesson_id FK
        VARCHAR title
        VARCHAR status
        VARCHAR source
        TIMESTAMPTZ deadline
        SMALLINT total_questions
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    quiz_questions {
        BIGSERIAL id PK
        BIGINT quiz_id FK
        SMALLINT question_number
        TEXT question_text
        VARCHAR option_a
        VARCHAR option_b
        VARCHAR option_c
        VARCHAR option_d
        CHAR correct_answer
        TEXT explanation
        VARCHAR cefr_level
        BIGINT skill_id FK
        TIMESTAMPTZ created_at
    }

    quiz_answers {
        BIGSERIAL id PK
        BIGINT question_id FK
        BIGINT student_id FK
        CHAR selected_answer
        BOOLEAN is_correct
        INTEGER elo_before
        INTEGER elo_after
        INTEGER elo_change
        TIMESTAMPTZ next_review
        SMALLINT review_count
        DECIMAL easiness_factor
        TIMESTAMPTZ answered_at
    }

    %% ====== NHOM 6 - TAI CHINH VA KHIEU NAI ======
    payments {
        BIGSERIAL id PK
        BIGINT class_id FK
        VARCHAR payer_type
        DECIMAL fee_percentage
        DECIMAL amount
        VARCHAR payment_method
        VARCHAR proof_url
        DECIMAL received_amount
        VARCHAR status
        TEXT reject_reason
        BIGINT uploaded_by FK
        TIMESTAMPTZ uploaded_at
        BIGINT reviewed_by FK
        TIMESTAMPTZ reviewed_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    complaints {
        BIGSERIAL id PK
        BIGINT class_request_id FK
        BIGINT class_id FK
        VARCHAR complainant_name
        VARCHAR complainant_phone
        VARCHAR complainant_role
        VARCHAR complaint_type
        TEXT complaint_content
        VARCHAR status
        TEXT resolution
        VARCHAR request_outcome
        BIGINT received_by FK
        BIGINT resolved_by FK
        TIMESTAMPTZ resolved_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    complaint_attachments {
        BIGSERIAL id PK
        BIGINT complaint_id FK
        VARCHAR file_url
        VARCHAR file_name
        BIGINT uploaded_by FK
        TIMESTAMPTZ created_at
    }

    refunds {
        BIGSERIAL id PK
        BIGINT complaint_id FK
        BIGINT payment_id FK
        DECIMAL requested_amount
        DECIMAL approved_amount
        VARCHAR recipient_name
        VARCHAR bank_name
        VARCHAR bank_account_number
        VARCHAR status
        TEXT reject_reason
        VARCHAR proof_url
        BIGINT requested_by FK
        BIGINT processed_by FK
        TIMESTAMPTZ processed_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    %% ====== NHOM 7 - HE THONG ======
    notifications {
        BIGSERIAL id PK
        BIGINT user_id FK
        VARCHAR title
        TEXT content
        VARCHAR link_url
        VARCHAR link_entity_type
        BIGINT link_entity_id
        BOOLEAN is_read
        TIMESTAMPTZ created_at
    }

    audit_logs {
        BIGSERIAL id PK
        BIGINT user_id FK
        VARCHAR action
        VARCHAR entity_type
        BIGINT entity_id
        JSONB details
        VARCHAR ip_address
        TIMESTAMPTZ created_at
    }

    %% ====== QUAN HE ======
    users ||--o| employees : "is employee"
    users ||--o| tutors : "is tutor"
    users ||--o| students : "is student"
    parents ||--o{ students : "has children"

    tutors ||--o{ tutor_specialties : "has"
    tutors ||--o{ tutor_prices : "has"
    tutors ||--o{ tutor_availabilities : "has"
    tutors ||--o{ tutor_service_areas : "serves"
    tutors ||--o{ tutor_credentials : "has"
    users ||--o{ tutors : "reviews"

    parents ||--o{ class_requests : "submits"
    users ||--o| parents : "logs in as"
    users ||--o| oauth_accounts : "links Google"
    users ||--o| rocket_chat_accounts : "chat account"
    parents ||--o{ chat_rooms : "chats in"
    tutors ||--o{ chat_rooms : "chats in"
    class_applications ||--o| chat_rooms : "opens"
    chat_rooms ||--o{ contracts : "contains"
    contracts ||--o| classes : "creates"
    chat_rooms ||--o{ chat_pii_events : "logs"
    chat_rooms ||--o{ chat_outbox : "syncs"
    users ||--o{ class_requests : "creates or handles"
    class_requests ||--o{ class_applications : "receives"
    tutors ||--o{ class_applications : "applies"
    users ||--o{ tutor_credentials : "verifies"
    users ||--o{ tutor_specialties : "verifies"
    tutor_credentials ||--o{ tutor_specialties : "proves"

    tutors ||--o{ classes : "teaches"
    students ||--o{ classes : "enrolls"
    classes ||--o{ class_schedules : "has schedule"
    class_schedules ||--o{ schedule_exceptions : "has exception"
    classes ||--o{ schedule_exceptions : "has exception"
    users ||--o{ schedule_exceptions : "creates"
    classes ||--o{ lessons : "has lessons"
    lessons ||--o{ lesson_materials : "has materials"
    users ||--o{ lesson_materials : "uploads"
    classes ||--o{ teaching_logs : "has logs"

    lessons ||--o{ quizzes : "has quizzes"
    quizzes ||--|{ quiz_questions : "contains"
    skills ||--o{ quiz_questions : "tagged"
    quiz_questions ||--o{ quiz_answers : "answered"
    students ||--o{ quiz_answers : "submits"

    classes ||--o{ payments : "has fees"
    users ||--o{ payments : "uploads or reviews"
    class_requests ||--o{ complaints : "has complaints"
    classes |o--o{ complaints : "has complaints"
    users ||--o{ complaints : "receives or resolves"
    complaints ||--o{ complaint_attachments : "has attachments"
    users ||--o{ complaint_attachments : "uploads"
    complaints ||--o{ refunds : "requests refund"
    payments ||--o{ refunds : "refunded by"
    users ||--o{ refunds : "requests or processes"

    users ||--o{ notifications : "receives"
    users ||--o{ audit_logs : "generates"
```

---

## 4. Giải thích mối quan hệ giữa các bảng

### 4.1 Nhóm Tài khoản và Người dùng

| Mã | Bảng trái | Bảng phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-01 | `users` | `tutors` | 1 : 0..1 | Kế thừa: một tài khoản (role=TUTOR) có đúng 1 hồ sơ gia sư, **khóa chính dùng chung** (`tutors.id` = `users.id`, đồng thời là FK → `users.id`). |
| R-02 | `users` | `students` | 1 : 0..1 | Kế thừa: một tài khoản (role=STUDENT) có đúng 1 hồ sơ học sinh, **khóa chính dùng chung** (`students.id` = `users.id`, đồng thời là FK → `users.id`). |
| R-32 | `users` | `employees` | 1 : 0..1 | Kế thừa: một tài khoản (role=ADMIN, RECEPTIONIST hoặc ACCOUNTANT) có đúng 1 hồ sơ nhân sự, **khóa chính dùng chung** (`employees.id` = `users.id`). Chứa `employee_code`, `hired_date`. |
| R-03 | `parents` | `students` | 1 : 0..* | Một phụ huynh có thể có nhiều con (học sinh). Phụ huynh không có tài khoản riêng — xem thông tin qua tài khoản con (Quy định nền tảng). FK: `students.parent_id → parents.id`. |

### 4.2 Nhóm Hồ sơ Gia sư

| Mã | Bảng trái | Bảng phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-04 | `tutors` | `tutor_credentials` | 1 : 0..* | Một gia sư có nhiều chứng chỉ và thành tích (IELTS, TOEIC, HSG...), mỗi mục có file minh chứng và trạng thái xác thực riêng. Tách bảng vì số lượng không cố định và cần lọc SQL. |
| R-05 | `tutors` | `tutor_specialties` | 1 : 0..* | Một gia sư có nhiều chuyên môn theo cấp lớp. Tách bảng để phục vụ bộ lọc "chuyên môn + cấp lớp" khi phụ huynh tìm kiếm. |
| R-06 | `tutors` | `tutor_prices` | 1 : 0..* | Một gia sư có nhiều mức giá theo hình thức dạy (Online/Tại nhà) và chương trình. |
| R-07 | `tutors` | `tutor_availabilities` | 1 : 0..* | Một gia sư có nhiều ca rảnh trong tuần. Đây là lịch **tham khảo**, khác với `class_schedules` là lịch **dạy thực tế**. |
| R-08 | `tutors` | `tutor_service_areas` | 1 : 0..* | Một gia sư nhận dạy tại nhiều khu vực (tỉnh/quận). Tách bảng để lọc theo khu vực địa lý. |
| R-09 | `tutor_credentials` | `tutor_specialties` | 1 : 0..* | Một chứng chỉ/thành tích có thể làm minh chứng cho nhiều chuyên môn (`credential_id` nullable). Ví dụ chứng chỉ IELTS chứng minh "IELTS Speaking". |
| R-10 | `users` | `tutors` | 1 : 0..* | Quan hệ **Lễ tân duyệt hồ sơ**: cột `reviewed_by` ghi ID Lễ tân đã duyệt. Một Lễ tân có thể duyệt nhiều hồ sơ. |

### 4.3 Nhóm Yêu cầu và Ghép lớp

| Mã | Bảng trái | Bảng phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-11 | `parents` | `class_requests` | 1 : 0..* | Một phụ huynh có thể gửi nhiều đơn yêu cầu lớp (cho nhiều con hoặc nhiều lần). Phụ huynh chỉ cần để lại tên + SĐT là tạo được đơn. |
| R-13 | `tutors` | `classes` | 1 : 0..* | Gia sư phụ trách lớp (`classes.tutor_id`). Thay cho `requested_tutor_id` đã bỏ ở V24. |
| R-14 | `users` | `class_requests` | 1 : 0..* | Lễ tân tạo đơn (`created_by`) và phụ trách xử lý (`handled_by`). |
| R-15 | `class_requests` | `class_applications` | 1 : 0..* | Một đơn `OPEN` nhận nhiều lượt ứng tuyển từ gia sư. |
| R-16 | `tutors` | `class_applications` | 1 : 0..* | Một gia sư ứng tuyển nhiều đơn. Cặp (`class_request_id`, `tutor_id`) duy nhất → **bảng nối N-N**. |
| R-17 | `users` | `tutor_credentials` | 1 : 0..* | Lễ tân xác thực chứng chỉ/thành tích (`verified_by`). |
| R-18 | `users` | `tutor_specialties` | 1 : 0..* | Lễ tân xác thực chuyên môn không có giấy tờ (`verified_by`). |

### 4.4 Nhóm Lớp học và Bài giảng

| Mã | Bảng trái | Bảng phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-19 | `class_requests` | `classes` | 1 : 0..* | **Quan hệ gián tiếp** (từ V3, không còn FK trực tiếp): một đơn sinh ra lớp khi đã xác định gia sư, suy ra qua chuỗi `class_requests → class_applications → chat_rooms → contracts → classes`. `0..*` vì khi lớp bị hủy và ghép lại sẽ có lớp mới; tối đa 1 lớp `TRIAL`/`ACTIVE` mỗi đơn — chỉ còn enforce ở tầng service (khóa dòng `class_requests`), không còn partial-unique index ở DB. Lớp tạo từ nhắn tin trực tiếp (không qua đơn) thì phía `class_requests` là rỗng. |
| R-12 | `classes` | `students` | 0..* : 1 | **Quan hệ gián tiếp** (từ V3, không còn FK `class_requests.student_id`): học sinh thật của một đơn đã `MATCHED` suy ra qua lớp mới nhất của đơn đó (`classes.student_id`, đi qua R-19). |
| R-20 | `tutors` | `classes` | 1 : 0..* | Một gia sư dạy nhiều lớp (nhiều HS khác nhau). Mỗi cặp gia sư — HS là 1 lớp riêng. |
| R-21 | `students` | `classes` | 1 : 0..* | Một học sinh có thể học nhiều gia sư (nhiều lớp). Mỗi lớp = 1 quan hệ 1-1 riêng biệt. |
| R-22 | `classes` | `class_schedules` | 1 : 0..* | Lịch cố định là "kế hoạch tuần" — một lớp có nhiều ca dạy mỗi tuần (VD: T2 + T5), mỗi ca có khoảng hiệu lực riêng (`valid_from`/`valid_to`). FE render lịch theo khoảng hiệu lực; ô ảo được đổi bằng `schedule_exceptions` (overlay) và nội dung buổi dạy ghi vào `teaching_logs` (không còn tạo session on-demand, V16). |
| R-23 | `classes` | `lessons` | 1 : 0..* | `lessons` (V16, thay `sessions`) là **bài giảng "driver"** nhúng vào lớp — chỉ quan hệ với `classes`, không mang ngày/giờ. Một lớp có nhiều bài giảng (tạo ở tab riêng, D-05); khi lớp TRIAL bị hủy, bài giảng chuyển `HIDDEN`. |
| R-24 | `lessons` | `lesson_materials` | 1 : 0..* | Một bài giảng có nhiều tài liệu đính kèm (PDF, Word, audio...) (V16: đổi tên từ `session_materials`). |
| R-25 | `users` | `lesson_materials` | 1 : 0..* | (V16, đổi tên từ `session_materials`) Ghi nhận người tải lên tài liệu (gia sư). |
| R-44 | `class_schedules` | `schedule_exceptions` | 1 : 0..* | (V16, đổi tên từ `session_exceptions`) Mỗi ca cố định có nhiều ngoại lệ (mỗi ngày tối đa 1 — UQ `schedule_id`, `exception_date`). `ON DELETE CASCADE`: xóa ca tự dọn ngoại lệ (C-16). |
| R-45 | `classes` | `schedule_exceptions` | 1 : 0..* | (V16, đổi tên) Ngoại lệ thuộc lớp; cột `class_id` thừa (denormalized từ schedule) phục vụ truy vấn lattice tuần theo lớp mà không JOIN. |
| R-46 | `users` | `schedule_exceptions` | 1 : 0..* | (V16, đổi tên) `created_by` = gia sư tạo ngoại lệ. |
| R-47 | `classes` | `teaching_logs` | 1 : 0..* | (V16, bảng mới) Một lớp có nhiều nhật ký dạy học, mỗi dòng khớp 1 ô ca theo `(class_id, log_date, start_time)` (C-15'). Không cần JOIN `class_schedules` — ca đổi lịch/hết hiệu lực, log vẫn đứng đúng ô nó được viết (D-01). |
| R-48 | `classes` | `lessons` (audit) | 1 : 0..* | (V16) Người tạo bài giảng / ghi log luôn là `classes.tutor_id` (bảng `lessons`, `teaching_logs` không có cột `created_by`); thao tác được audit qua `audit_logs`. |

### 4.5 Nhóm Quiz, Elo và SKP

| Mã | Bảng trái | Bảng phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-26 | `lessons` | `quizzes` | 1 : 0..* | (V16, cột `lesson_id` thay `session_id`) Một bài giảng có thể có nhiều quiz (bài tập + ôn tập). Quiz không còn "thuộc buổi" — HS xem quiz theo lớp/bài giảng (đã chốt D-03). Không nối quiz trực tiếp với gia sư/HS vì suy ra được qua `lessons → classes`. |
| R-27 | `quizzes` | `quiz_questions` | 1 : 1..* | Quiz phải có ít nhất 1 câu hỏi. Mỗi câu có đáp án A/B/C/D, lời giải thích và cấp độ CEFR. |
| R-28 | `skills` | `quiz_questions` | 1 : 0..* | Mỗi câu hỏi gắn 1 thẻ kỹ năng. Kỹ năng là **điểm nối** giữa câu hỏi và hồ sơ HS (SKP). |
| R-29 | `quiz_questions` | `quiz_answers` | 1 : 0..* | Mỗi câu hỏi nhận câu trả lời từ HS. Ràng buộc UNIQUE (`student_id`, `question_id`): mỗi HS trả lời 1 lần. |
| R-30 | `students` | `quiz_answers` | 1 : 0..* | Lịch sử trả lời quiz của HS. Là nguồn gốc tính Elo và danh sách ôn tập (các dòng `is_correct = false`). |
| R-31 | `quiz_answers` + `quiz_questions` | `v_student_skill_stats` | view | SKP không phải bảng: view nhóm câu trả lời theo (`student_id`, `skill_id`) để ra mastery, confidence, số đúng/sai và dạng lỗi. Xem mục 2.5. |

### 4.6 Nhóm Tài chính và Khiếu nại

| Mã | Bảng trái | Bảng phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-33 | `classes` | `payments` | 1 : 0..* | Khoản thu gắn với lớp: phí nhận lớp của gia sư, và học phí đóng trước của phụ huynh nếu lớp online. Yêu cầu gửi lại minh chứng cập nhật trên cùng bản ghi. |
| R-34 | `users` | `payments` | 1 : 0..* | Hai vai trò: (1) `uploaded_by` = gia sư hoặc Lễ tân thu hộ tải minh chứng; (2) `reviewed_by` = Kế toán xác nhận số tiền thực nhận. **Phải khác nhau** (kiểm soát chéo). |
| R-35 | `classes` | `complaints` | 0..1 : 0..* | Khiếu nại `REFUND` bắt buộc gắn lớp. Khiếu nại `NON_REFUND` gắn lớp khi lớp cần gia sư đã có lớp học (V22). |
| R-49 | `class_requests` | `complaints` | 1 : 0..* | Khiếu nại luôn gắn với một lớp cần gia sư (V22). |
| R-36 | `users` | `complaints` | 1 : 0..* | Lễ tân tiếp nhận (`received_by`); Lễ tân hoặc Kế toán đóng đơn (`resolved_by`). |
| R-37 | `complaints` | `complaint_attachments` | 1 : 0..* | Một đơn khiếu nại có nhiều ảnh minh chứng khi giải quyết. |
| R-41 | `complaints` | `refunds` | 1 : 0..* | Khiếu nại `REFUND` sinh yêu cầu hoàn tiền. `0..*` vì yêu cầu bị Kế toán từ chối thì Lễ tân gửi lại yêu cầu mới; tối đa 1 yêu cầu `PENDING` hoặc `PAID` (C-12). |
| R-42 | `payments` | `refunds` | 1 : 0..* | Yêu cầu hoàn tiền chỉ ra khoản đã thu bị hoàn. Tổng tiền hoàn của một khoản không vượt số tiền thực nhận (C-10). |
| R-43 | `users` | `refunds` | 1 : 0..* | Hai vai trò: (1) `requested_by` = Lễ tân tạo yêu cầu; (2) `processed_by` = Kế toán hoàn tiền hoặc từ chối. **Phải khác nhau** (C-11). |

### 4.7 Nhóm Hệ thống

| Mã | Bảng trái | Bảng phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-38 | `users` | `notifications` | 1 : 0..* | Mỗi thông báo thuộc về 1 người dùng (người nhận). |
| R-39 | `users` | `audit_logs` | 1 : 0..* | Mỗi dòng nhật ký ghi nhận 1 người thực hiện thao tác. Dùng `entity_type` + `entity_id` thay FK cứng để ghi cho mọi loại đối tượng. |

### 4.7b Nhóm Nhắn tin và Đề xuất (MSG)

| Mã | Bảng trái | Bảng phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-41 | `users` | `parents` | 1 : 0..1 | Tài khoản Google của phụ huynh (`parents.user_id`); hồ sơ cũ không có tài khoản. |
| R-42 | `users` | `oauth_accounts` | 1 : 0..1 | Một người dùng PARENT có đúng một tài khoản Google. |
| R-43 | `users` | `rocket_chat_accounts` | 1 : 0..1 | Ánh xạ tài khoản Rocket.Chat tạo lười. |
| R-44 | `parents`, `tutors` | `chat_rooms` | 1 : 0..* | Room `DIRECT` duy nhất cho mỗi cặp; room `APPLICATION` duy nhất cho mỗi lượt ứng tuyển. |
| R-45 | `class_applications` | `chat_rooms` | 1 : 0..1 | Phụ huynh chọn ứng viên để nhắn tin. |
| R-46 | `chat_rooms` | `contracts` | 1 : 0..* | Học sinh gắn ở đề xuất, không gắn ở room. |
| R-47 | `contracts` | `classes` | 1 : 0..1 | Đề xuất `ACCEPTED` sinh đúng một lớp `TRIAL` (`classes.contract_id` UNIQUE). |
| R-48 | `chat_rooms` | `chat_pii_events`, `chat_outbox` | 1 : 0..* | Log kiểm duyệt/mở khóa SĐT và hàng đợi tin hệ thống. |

### 4.8 Liên kết MongoDB

| Mã | Bảng trái | Collection phải | Kiểu | Giải thích chi tiết |
|---|---|---|---|---|
| R-40 | `lessons` (PG) | `ai_chat_messages` (Mongo) | 1 : 0..* (soft link) | (V16: soft-link `session_id` → `lesson_id`) Liên kết mềm. Không có FK thật giữa PostgreSQL và MongoDB. Backend kiểm tra quyền truy cập bằng `tutor_id`. DB dev reset nên không migrate data. |

---

## 5. Ràng buộc nghiệp vụ quan trọng

| # | Ràng buộc | Bảng | Mô tả |
|---|---|---|---|
| C-01 | UNIQUE (`class_request_id`, `tutor_id`) | `class_applications` | Mỗi gia sư chỉ ứng tuyển 1 lần cho mỗi đơn yêu cầu lớp |
| C-03 | UNIQUE (`student_id`, `question_id`) | `quiz_answers` | Mỗi HS chỉ trả lời 1 lần mỗi câu hỏi (không đổi đáp án) |
| C-04 | `reviewed_by != uploaded_by`; `reviewed_by` có role `ACCOUNTANT` hoặc `ADMIN`; chỉ `APPROVED` khi `received_amount >= amount` | `payments` | Người xác nhận phải khác người nộp minh chứng, và là Kế toán (hoặc Admin) — kiểm soát chéo, kiểm tra ở backend |
| C-05 | `employees.employee_code` UNIQUE, NOT NULL; `employees.id` chỉ tồn tại khi `users.role IN ('ADMIN','RECEPTIONIST','ACCOUNTANT')` | `employees` | Mã nhân viên chỉ dùng cho nhân sự nội bộ trung tâm. Tương tự: `tutors.id` chỉ khi role=TUTOR, `students.id` chỉ khi role=STUDENT (kiểm tra ở backend hoặc trigger) |
| C-06 | `profile_status` transitions | `tutors` | INCOMPLETE -> PENDING -> ACTIVE hoặc REJECTED; ACTIVE <-> INACTIVE. Không được quay lại INCOMPLETE |
| C-07 | `class status` transitions | `classes` | TRIAL -> ACTIVE -> COMPLETED hoặc CANCELLED. Không nhảy trạng thái |
| C-09 | Tối đa 1 lớp hoạt động mỗi đơn | `classes` | Mỗi đơn chỉ có tối đa 1 lớp đang `TRIAL`/`ACTIVE` (tin `POSTING` đóng `MATCHED` ngay khi có lớp). **Từ V3** không còn partial-unique index ở DB (dựa trên cột `class_request_id` đã bị bỏ) lẫn CHECK `class_request_id IS NOT NULL OR contract_id IS NOT NULL` — chỉ còn enforce ở tầng service (`ContractAcceptService` khóa dòng `class_requests` `FOR UPDATE` trước khi tạo lớp mới); `classes.contract_id` vẫn UNIQUE ở DB |
| C-10 | `SUM(approved_amount)` của các `refunds` `PAID` cùng `payment_id` ≤ `payments.received_amount` | `refunds` | Không hoàn quá số tiền trung tâm đã thực nhận, kiểm tra ở backend khi Kế toán chốt hoàn |
| C-11 | `processed_by != requested_by`; `processed_by` có role `ACCOUNTANT` hoặc `ADMIN`; `proof_url` NOT NULL khi `status = 'PAID'` | `refunds` | Lễ tân đề xuất, Kế toán chi tiền — kiểm soát chéo |
| C-12 | Partial UNIQUE (`complaint_id`) WHERE `status IN ('PENDING','PAID')` | `refunds` | Mỗi khiếu nại chỉ có 1 yêu cầu hoàn tiền đang chờ hoặc đã chi. `refunds` `PAID` thì khiếu nại chuyển `RESOLVED`; `REJECTED` thì khiếu nại quay về `PENDING` |
| C-13 | `fee_percentage` BETWEEN 0 AND 50 (V9); `amount >= 0` khi NOT NULL; chỉ sửa phí khi `status IN ('NEW', 'NOT_SUBMITTED')`; `amount` NOT NULL khi `status != 'NEW'` (backend enforce) | `payments` | Lễ tân hoặc Admin chỉnh tỷ lệ phí trước khi có minh chứng. Payment tạo ở `NEW` khi ghép lớp (snapshot `fee_percentage`); chuyển `NOT_SUBMITTED` + tính `amount` khi kích hoạt lớp. Lớp `TRIAL` bị hủy → payment `NEW` → `CANCELLED` |
| C-14 | `class_requests.status` transitions (V10): `NEW → OPEN / MATCHED / CANCELLED`; `OPEN → MATCHED / CANCELLED`; `MATCHED → REMATCH / CANCELLED` (lớp `TRIAL` thất bại: phụ huynh muốn tìm gia sư khác → `REMATCH`, không muốn → `CANCELLED`); `REMATCH → MATCHED / CANCELLED`. `CANCELLED` là trạng thái cuối. Khiếu nại không hoàn tiền dùng `MATCHED → REMATCH / CANCELLED` với lớp `TRIAL`, và lớp `ACTIVE` trong 7 ngày kể từ `active_from` (V22). Không có đường về `OPEN` | `class_requests` | Khi `REMATCH`, lượt ứng tuyển `SELECTED` cũ chuyển `TERMINATED` (gia sư cũ bị loại khỏi đơn); kiểm tra ở backend |
| C-15 | UNIQUE (`class_id`, `log_date`, `start_time`) (V16, thay C-15 cũ của `sessions` — bỏ luồng tạo buổi on-demand) | `teaching_logs` | 1 ca diễn ra 1 ngày = tối đa 1 log; ghi đè bằng upsert (idempotent). **R-LOG:** không ghi/sửa log ở ô có exception `CANCELLED`/`RESCHEDULED` (buổi không diễn ra đúng ca đó) — kiểm tra ở backend |
| C-16 | UNIQUE (`schedule_id`, `exception_date`) (V16: bảng đổi tên `schedule_exceptions`) | `schedule_exceptions` | Mỗi ca chỉ có 1 ngoại lệ cho 1 ngày; ghi đè bằng `INSERT ... ON CONFLICT DO UPDATE` (idempotent). `class_id`/`schedule_id` đều `ON DELETE CASCADE` — xóa ca cố định tự dọn ngoại lệ |
| C-17 | `complaints` (V22): `complaint_type` IN (`REFUND`, `NON_REFUND`); `REFUND` thì `class_id` NOT NULL; `request_outcome` IN (`REMATCH`, `CANCELLED`) và chỉ có khi `NON_REFUND` + `RESOLVED`. Backend enforce: lớp của khiếu nại `REFUND` phải `ONLINE`; `REMATCH` chỉ khi lớp đã có gia sư; lớp đã ghép thành công quá 7 ngày không nhận khiếu nại `NON_REFUND`; lớp đã được xử lý thủ công thì bắt buộc có tệp minh chứng | `complaints` | Bảo đảm khiếu nại đúng đối tượng và lưu đúng kết quả xử lý |
| C-18 | Phone Gate | `parents.phone` | SĐT phụ huynh chỉ có trong payload phía gia sư khi room có đề xuất `ACCEPTED`; backend enforce, không lưu ở Rocket.Chat |
| C-19 | Partial UNIQUE (`room_id`, `student_id`) WHERE `status = 'PENDING'` | `contracts` | Mỗi học sinh tối đa một đề xuất đang chờ trong một room |
| C-20 | Accept idempotent | `contracts` → `classes` | Khóa dòng đề xuất + `classes.contract_id` UNIQUE: đồng ý nhiều lần chỉ tạo một lớp |
| R-TRIAL | 1 lớp TRIAL = đúng 1 ca thử, lưu trên 6 cột `trial_*` của chính dòng `classes` (V16, thay dòng `sessions` có `is_trial = TRUE`); chỉ có giá trị khi `status = TRIAL` (enforce backend); ca thử `ONLINE` bắt buộc đủ bộ `trial_date` + `trial_end_time` + `trial_meeting_url` (CHECK). Log thử là 1 dòng `teaching_logs` thường tại ca thử, không có cờ/trạng thái riêng | `classes` | Kế hoạch refactor V16 (R-TRIAL) |
| C-LESSON | CHECK `status IN ('PUBLISHED','HIDDEN')` (V16, thay C-15/C-16 status của `sessions`) | `lessons` | Bài giảng "driver" nhúng vào lớp — chỉ ẩn/hiện, không có trạng thái dạy. Lớp TRIAL bị hủy → bài giảng `HIDDEN` (matching `closeOpenClasses`) |

---

### Chuỗi quan hệ chính — Luồng nghiệp vụ End-to-End

```
 LUỒNG "ĐĂNG TIN" (POSTING)                          LUỒNG "NHẮN TIN TRỰC TIẾP"
 parents ──→ class_requests (NEW → Lễ tân duyệt → OPEN)      parents ──→ chat_rooms (DIRECT)
        └─→ class_applications (gia sư ứng tuyển)                        │
                 └─→ chat_rooms (APPLICATION)                            │
                          │                                              │
                          └────────────→ contracts ←─────────────┘
                                         (gia sư đề xuất, phụ huynh đồng ý)
                                                   │
                                                   ▼
                              ┌────────────── classes (TRIAL) ──────────────┐
                              │  (luôn có contract_id; liên kết tới đơn,    │
                              │   nếu từ tin đăng, suy ra gián tiếp qua     │
                              │   contracts/chat_rooms/class_applications)  │
                      class_schedules   payments ──→ refunds        lessons + teaching_logs
                      schedule_exceptions  complaints               quizzes → quiz_questions → quiz_answers
                                                                     v_student_skill_stats (SKP, view)
```

> **Đọc từ trên xuống:** Phụ huynh đăng nhập Google, đăng tin (Lễ tân duyệt) hoặc nhắn tin trực tiếp → gia sư gửi đề xuất → phụ huynh đồng ý và tạo lớp `TRIAL` (`sessions_per_week` lấy từ số thứ trong tuần của đề xuất) → **hệ thống tạo `payments` `NEW`** (snapshot `fee_percentage`) → Dạy thử → Lễ tân kích hoạt lớp (`TRIAL → ACTIVE`, ghi `classes.sessions_per_week` + `price_per_session` vào lớp — nguồn tính phí V11) → **payment `NEW → NOT_SUBMITTED`** (tính `amount` từ `classes`) → gia sư nộp hoặc Lễ tân thu hộ minh chứng → Kế toán đối chiếu và xác nhận; khiếu nại `REFUND` → Lễ tân tạo `refunds` → Kế toán hoàn tiền → khiếu nại tự đóng. Nếu dạy thử thất bại → lớp `CANCELLED` → payment `NEW → CANCELLED`.
