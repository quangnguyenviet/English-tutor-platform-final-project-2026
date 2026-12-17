# PHỤ LỤC. MÔ TẢ CHI TIẾT CƠ SỞ DỮ LIỆU

Phụ lục này mô tả chi tiết 55 bảng của cơ sở dữ liệu, bổ sung cho các sơ đồ ở mục 2.6. Nội dung được lấy từ lược đồ sau khi chạy các migration từ V1 đến V6. Các bảng được xếp theo sáu module nghiệp vụ.

Mỗi bảng được mô tả theo tên cột, kiểu dữ liệu, khả năng để trống (Null), giá trị mặc định, ràng buộc và ý nghĩa. Dấu `–` là không có. Kiểu dữ liệu được viết gọn: `timestamptz` là `timestamp with time zone`, `varchar` là `character varying`. `PK` là khóa chính, `FK` là khóa ngoại. Ràng buộc liên quan đến nhiều cột được ghi ở mục "Ràng buộc mức bảng" dưới mỗi bảng.

Ngoài các bảng, lược đồ có khung nhìn `v_student_skill_stats`, tổng hợp số câu trả lời đúng và sai của từng học sinh theo kỹ năng của lớp, dùng cho thống kê tiến độ.

## PL.1. Module Tài khoản

*Bảng PL.1. Bảng `users` – Người dùng*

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
| role | varchar(20) | Không | – | CHECK ∈ {ADMIN, SUPPORT_STAFF, ACCOUNTANT, TUTOR, STUDENT, PARENT} | Vai trò trong hệ thống |
| status | varchar(20) | Không | – | CHECK ∈ {ACTIVE, INACTIVE} | Trạng thái tài khoản |
| must_change_password | boolean | Không | TRUE | – | Bắt buộc đổi mật khẩu ở lần đăng nhập tới |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng PL.2. Bảng `employees` – nhân viên*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã nhân viên trong hệ thống, trùng mã người dùng |
| employee_code | varchar(20) | Không | – | UNIQUE | Mã số nhân viên |
| hired_date | date | Có | – | – | Ngày vào làm |

*Bảng PL.3. Bảng `parents` – phụ huynh*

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

*Bảng PL.4. Bảng `students` – học sinh*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã học sinh, trùng mã người dùng |
| parent_id | bigint | Không | – | FK → parents.id | Phụ huynh của học sinh |
| school | varchar(200) | Có | – | – | Trường đang học |
| grade | varchar(20) | Có | – | – | Khối lớp |
| learning_goal | text | Có | – | – | Mục tiêu học tập |
| elo | integer | Không | 1000 | CHECK ≥ 0 | Điểm Elo dùng cho trò chơi hóa, ghi nhận kết quả luyện tập |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng PL.5. Bảng `student_settings` – Cài đặt của học sinh*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| student_id | bigint | Không | – | PK; FK → students.id, xóa theo | Học sinh sở hữu cài đặt |
| auto_review_wrong | boolean | Không | TRUE | – | Cột còn trong lược đồ, mã hiện tại không dùng |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng PL.6. Bảng `oauth_accounts` – Tài khoản liên kết Google*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| user_id | bigint | Không | – | FK → users.id, xóa theo; UNIQUE | Người dùng được liên kết |
| provider | varchar(20) | Không | – | CHECK = GOOGLE | Nhà cung cấp đăng nhập |
| provider_user_id | varchar(255) | Không | – | – | Mã người dùng phía nhà cung cấp |
| email | varchar(255) | Có | – | – | Email trả về từ nhà cung cấp |
| avatar_url | varchar(500) | Có | – | – | Ảnh đại diện từ nhà cung cấp |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

Ràng buộc mức bảng:

- Mỗi tài khoản của nhà cung cấp (`provider`, `provider_user_id`) chỉ liên kết một lần.

*Bảng PL.7. Bảng `rocket_chat_accounts` – Tài khoản Rocket.Chat*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| user_id | bigint | Không | – | PK; FK → users.id, xóa theo | Người dùng sở hữu tài khoản chat |
| rocket_user_id | varchar(64) | Không | – | UNIQUE | Mã người dùng bên Rocket.Chat |
| rocket_username | varchar(100) | Không | – | UNIQUE | Tên đăng nhập bên Rocket.Chat |
| provisioned_at | timestamptz | Không | now() | – | Thời điểm cấp tài khoản |

*Bảng PL.8. Bảng `invalidated_token` – JWT đã vô hiệu*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | varchar(255) | Không | – | PK | Mã JWT (jti) |
| expiry_time | timestamp | Có | – | – | Thời điểm token hết hạn |

*Bảng PL.9. Bảng `notifications` – Thông báo*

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

*Bảng PL.10. Bảng `audit_logs` – Nhật ký thao tác*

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

## PL.2. Module Hồ sơ gia sư

*Bảng PL.11. Bảng `tutors` – gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã gia sư, trùng mã người dùng |
| address | varchar(500) | Có | – | – | Địa chỉ hiện tại |
| university | varchar(200) | Có | – | – | Trường đại học |
| education_status | varchar(30) | Có | – | CHECK ∈ {STUDENT, GRADUATED, LECTURER} | Tình trạng học vấn |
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
| bank_account_name | varchar(100) | Có | – | – | Tên chủ tài khoản nhận tiền của gia sư |
| bank_name | varchar(100) | Có | – | – | Ngân hàng của tài khoản nhận tiền |
| bank_account_number | varchar(30) | Có | – | – | Số tài khoản nhận tiền |
| major | varchar(200) | Có | – | – | Chuyên ngành đào tạo |

*Bảng PL.12. Bảng `tutor_credentials` – Chứng chỉ, thành tích của gia sư*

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

*Bảng PL.13. Bảng `tutor_specialties` – Chuyên môn giảng dạy*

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

*Bảng PL.14. Bảng `tutor_experiences` – Kinh nghiệm giảng dạy*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư |
| role | varchar(150) | Không | – | – | Vị trí đã đảm nhận |
| organization | varchar(150) | Có | – | – | Nơi làm việc, giảng dạy |
| period | varchar(100) | Có | – | – | Khoảng thời gian |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng PL.15. Bảng `tutor_prices` – Học phí của gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| teaching_mode | varchar(20) | Không | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức dạy |
| price_per_session | numeric(12,0) | Không | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| program | varchar(100) | Có | – | – | Chương trình dạy áp dụng mức phí |

*Bảng PL.16. Bảng `tutor_service_areas` – Khu vực dạy*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| province | varchar(100) | Không | – | – | Tỉnh/thành phố |
| district | varchar(100) | Có | – | – | Quận/huyện |

*Bảng PL.17. Bảng `tutor_availabilities` – Lịch rảnh của gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| day_of_week | smallint | Không | – | CHECK từ 1 đến 7 | Thứ trong tuần (1–7) |
| time_slot | varchar(20) | Không | – | CHECK ∈ {MORNING, AFTERNOON, EVENING} | Buổi: sáng, chiều, tối |

Ràng buộc mức bảng:

- Không trùng (`tutor_id`, `day_of_week`, `time_slot`).

*Bảng PL.18. Bảng `storage_tiers` – Gói lưu trữ*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| code | varchar(10) | Không | – | UNIQUE | Mã gói |
| name | varchar(50) | Không | – | – | Tên gói |
| quota_bytes | bigint | Không | – | CHECK ≥ 0 | Dung lượng cho phép (byte) |
| is_default | boolean | Không | FALSE | – | Là gói mặc định |
| is_paid | boolean | Không | FALSE | – | Là gói trả phí |

*Bảng PL.19. Bảng `tutor_storage_subscriptions` – Lượt cấp gói lưu trữ cho gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư được cấp |
| tier_id | bigint | Không | – | FK → storage_tiers.id | Gói được cấp |
| duration_months | smallint | Có | – | CHECK ∈ {1, 3, 12} | Thời hạn (tháng) |
| granted_at | timestamptz | Không | now() | – | Thời điểm cấp |
| expires_at | timestamptz | Có | – | – | Thời điểm hết hạn |
| granted_by | bigint | Có | – | FK → users.id | Người cấp gói |

## PL.3. Module Yêu cầu lớp và lớp học

*Bảng PL.20. Bảng `class_requests` – Lớp cần gia sư*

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
| status | varchar(20) | Không | – | CHECK ∈ {NEW, WORKING, OPEN, MATCHED, REMATCH, CANCELLED} | Trạng thái tin |
| cancel_reason | text | Có | – | – | Lý do hủy |
| created_by | bigint | Có | – | FK → users.id | Người tạo tin |
| handled_by | bigint | Có | – | FK → users.id | Nhân viên phụ trách |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| sessions_per_week | smallint | Có | – | CHECK > 0 | Số buổi mỗi tuần |
| fee_percentage | numeric(5,2) | Không | 35 | CHECK từ 0 đến 50 | Tỷ lệ phí nhận lớp (%) |
| student_name | varchar(100) | Có | – | – | Tên học sinh (bản chụp) |
| student_grade | varchar(50) | Có | – | – | Khối lớp (bản chụp) |
| student_school | varchar(200) | Có | – | – | Trường học (bản chụp) |
| student_learning_goal | text | Có | – | – | Mục tiêu học (bản chụp) |
| source | varchar(20) | Không | STAFF | CHECK ∈ {STAFF, POSTING, CONSULT} | Nguồn tạo tin |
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
| assigned_staff_id | bigint | Có | – | FK → users.id | Nhân viên hỗ trợ đang phụ trách đơn |
| assigned_at | timestamptz | Có | – | – | Thời điểm giao đơn cho người phụ trách |
| unassigned_reminded_at | timestamptz | Có | – | – | Thời điểm đã nhắc về đơn chưa có người phụ trách |
| session_duration_minutes | smallint | Có | – | CHECK > 0 | Thời lượng mỗi buổi học (phút) |

Ràng buộc mức bảng:

- Phải có `parent_id`, trừ đơn tư vấn (`source` = `CONSULT`) ở trạng thái `NEW`, `WORKING` hoặc `CANCELLED` có `contact_phone`.
- Đơn khác `NEW`, `WORKING`, `CANCELLED` phải có `class_requirement`; đơn khác `NEW`, `WORKING`, `OPEN`, `CANCELLED` phải có `student_id`.

*Bảng PL.21. Bảng `class_request_events` – Lịch sử phân công đơn lớp*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_request_id | bigint | Không | – | FK → class_requests.id, xóa theo | Đơn lớp cần gia sư |
| actor_id | bigint | Có | – | FK → users.id | Người thực hiện; trống khi hệ thống tự giao |
| target_staff_id | bigint | Có | – | FK → users.id | Nhân viên hỗ trợ được giao đơn |
| action | varchar(20) | Không | – | CHECK ∈ {AUTO_ASSIGN, CLAIM, RELEASE, START, TRANSFER} | Hành động: tự giao, nhận, trả lại, bắt đầu xử lý, chuyển giao |
| created_at | timestamptz | Không | now() | – | Thời điểm xảy ra |

*Bảng PL.22. Bảng `class_applications` – Đơn ứng tuyển*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_request_id | bigint | Không | – | FK → class_requests.id, xóa theo | Lớp được ứng tuyển |
| tutor_id | bigint | Không | – | FK → tutors.id | Gia sư ứng tuyển |
| message | text | Có | – | – | Lời nhắn khi ứng tuyển |
| status | varchar(20) | Không | APPLIED | CHECK ∈ {APPLIED, SELECTED, REJECTED, TERMINATED} | Trạng thái ứng tuyển |
| applied_at | timestamptz | Không | now() | – | Thời điểm ứng tuyển |

Ràng buộc mức bảng:

- Mỗi gia sư ứng tuyển một đơn lớp tối đa một lần (`class_request_id`, `tutor_id`).

*Bảng PL.23. Bảng `classes` – Lớp học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_request_id | bigint | Có | – | FK → class_requests.id | Lớp cần gia sư sinh ra lớp này |
| tutor_id | bigint | Không | – | FK → tutors.id | Gia sư dạy |
| student_id | bigint | Không | – | FK → students.id | Học sinh học |
| class_name | varchar(200) | Có | – | – | Tên lớp |
| status | varchar(20) | Không | – | CHECK ∈ {TRIAL, ACTIVE, LOCKED, COMPLETED, CANCELLED, TRIAL_FAIL} | Trạng thái lớp; giá trị `LOCKED` có trong ràng buộc nhưng mã hiện tại không dùng |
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
| contract_id | bigint | Có | – | FK → contracts.id; UNIQUE | Hợp đồng lớp học tạo ra lớp |
| class_type | varchar(20) | Có | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp: ngắn hạn hoặc thường xuyên |
| fee_percentage | numeric(5,2) | Có | – | – | Tỷ lệ phí nhận lớp đã chốt (%) |
| end_date | date | Có | – | – | Ngày kết thúc lớp |

Ràng buộc mức bảng:

- Lớp phải xuất phát từ đơn lớp (`class_request_id`) hoặc từ hợp đồng (`contract_id`).
- Nếu có giờ học thử thì phải có ngày và giờ kết thúc; buổi học thử online phải có `trial_meeting_url`.
- `trial_start_time` < `trial_end_time`.
- Mỗi đơn lớp có tối đa một lớp ở trạng thái `TRIAL` hoặc `ACTIVE`.

*Bảng PL.24. Bảng `class_schedules` – Lịch học cố định*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp áp dụng lịch |
| day_of_week | smallint | Không | – | CHECK từ 1 đến 7 | Thứ trong tuần (1–7) |
| start_time | time | Không | – | – | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |
| valid_from | date | Không | – | – | Ngày lịch bắt đầu hiệu lực |
| valid_to | date | Có | – | – | Ngày lịch hết hiệu lực |

Ràng buộc mức bảng:

- `start_time` < `end_time`.
- `valid_to` trống hoặc không trước `valid_from`.
- Không trùng (`class_id`, `day_of_week`, `start_time`).

*Bảng PL.25. Bảng `schedule_exceptions` – Ngoại lệ lịch học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp liên quan |
| schedule_id | bigint | Không | – | FK → class_schedules.id, xóa theo | Khung lịch bị thay đổi |
| exception_date | date | Không | – | – | Ngày của buổi bị thay đổi |
| exception_type | varchar(20) | Không | – | CHECK ∈ {CANCELLED, RESCHEDULED} | Loại: nghỉ hoặc dời lịch |
| new_date | date | Có | – | – | Ngày học mới |
| new_start_time | time | Có | – | – | Giờ bắt đầu mới |
| new_end_time | time | Có | – | – | Giờ kết thúc mới |
| reason | text | Có | – | – | Lý do |
| created_by | bigint | Có | – | FK → users.id | Người tạo ngoại lệ |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

Ràng buộc mức bảng:

- Mỗi buổi trong lịch có tối đa một thay đổi trong một ngày (`schedule_id`, `exception_date`).

*Bảng PL.26. Bảng `trial_reports` – Báo cáo dạy thử*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp dạy thử |
| reported_by | bigint | Không | – | FK → users.id | Người gửi báo cáo |
| outcome | varchar(10) | Không | – | CHECK ∈ {SUCCESS, FAILED} | Kết quả dạy thử |
| note | text | Có | – | – | Ghi chú |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

Ràng buộc mức bảng:

- Báo cáo `FAILED` phải có `note`.

*Bảng PL.27. Bảng `trial_report_tasks` – Việc xử lý dạy thử thất bại*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| trial_report_id | bigint | Không | – | FK → trial_reports.id, xóa theo; UNIQUE | Báo cáo cần xử lý |
| status | varchar(20) | Không | PENDING | CHECK ∈ {PENDING, IN_PROGRESS, RESOLVED} | Trạng thái xử lý |
| assigned_to | bigint | Có | – | FK → users.id | Nhân viên được giao |
| resolved_by | bigint | Có | – | FK → users.id | Nhân viên hoàn tất xử lý |
| resolved_at | timestamptz | Có | – | – | Thời điểm hoàn tất |
| resolution | text | Có | – | – | Kết quả xử lý |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng PL.28. Bảng `trial_report_task_histories` – Lịch sử xử lý dạy thử*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| task_id | bigint | Không | – | FK → trial_report_tasks.id, xóa theo | Việc xử lý liên quan |
| actor_id | bigint | Không | – | FK → users.id | Người thao tác |
| action | varchar(40) | Không | – | – | Thao tác đã thực hiện |
| details | jsonb | Có | – | – | Chi tiết thao tác |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

## PL.4. Module Nhắn tin và hợp đồng lớp học

*Bảng PL.29. Bảng `chat_rooms` – Phòng chat*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_type | varchar(20) | Không | – | CHECK ∈ {DIRECT, APPLICATION} | Loại phòng: trực tiếp hoặc theo ứng tuyển |
| parent_id | bigint | Không | – | FK → parents.id | Phụ huynh trong phòng |
| tutor_id | bigint | Không | – | FK → tutors.id | Gia sư trong phòng |
| class_application_id | bigint | Có | – | FK → class_applications.id, xóa thì đặt null; UNIQUE | Đơn ứng tuyển gắn với phòng |
| rocket_room_id | varchar(64) | Không | – | UNIQUE | Mã phòng bên Rocket.Chat |
| status | varchar(20) | Không | ACTIVE | CHECK ∈ {ACTIVE, CLOSED} | Trạng thái phòng |
| last_message_at | timestamptz | Có | – | – | Thời điểm tin nhắn cuối |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| assigned_staff_id | bigint | Có | – | FK → users.id | Nhân viên đang phụ trách |
| assigned_at | timestamptz | Có | – | – | Thời điểm nhận phụ trách |
| assigned_by | bigint | Có | – | FK → users.id | Người giao phụ trách |
| disabled_at | timestamptz | Có | – | – | Thời điểm vô hiệu; trống là đang mở |
| disabled_by | bigint | Có | – | FK → users.id | Người vô hiệu phòng |
| disabled_reason | varchar(500) | Có | – | – | Lý do vô hiệu |
| parent_hidden_at | timestamptz | Có | – | – | Thời điểm phụ huynh ẩn phòng khỏi danh sách |

Ràng buộc mức bảng:

- Mỗi cặp phụ huynh và gia sư có tối đa một phòng `DIRECT`.

*Bảng PL.30. Bảng `chat_room_assignments` – Lịch sử phụ trách phòng chat*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK | Mã định danh |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat |
| staff_id | bigint | Không | – | FK → users.id | Nhân viên phụ trách |
| assigned_by | bigint | Không | – | FK → users.id | Người thực hiện giao/gỡ |
| action | varchar(20) | Không | – | CHECK ∈ {ASSIGNED, REASSIGNED, RELEASED} | Hành động: giao, giao lại, trả lại |
| reason | varchar(500) | Có | – | – | Lý do |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng PL.31. Bảng `contracts` – Hợp đồng lớp học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat nơi lập hợp đồng |
| tutor_id | bigint | Không | – | FK → tutors.id | Gia sư nhận dạy |
| version | smallint | Không | – | – | Số thứ tự hợp đồng trong phòng |
| student_id | bigint | Có | – | FK → students.id | Học sinh (nếu đã có tài khoản) |
| student_name | varchar(50) | Có | – | – | Tên học sinh (bản chụp) |
| student_grade | varchar(20) | Có | – | – | Khối lớp (bản chụp) |
| student_learning_goal | text | Có | – | – | Mục tiêu học (bản chụp) |
| class_type | varchar(20) | Không | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp |
| fee_percentage | numeric(5,2) | Không | – | – | Tỷ lệ phí nhận lớp (%) |
| price_per_session | numeric(12,0) | Không | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| trial_date | date | Không | – | – | Ngày dạy thử |
| trial_time_from | time | Không | – | – | Giờ bắt đầu dạy thử |
| trial_time_to | time | Không | – | – | Giờ kết thúc dạy thử |
| class_mode | varchar(20) | Không | – | CHECK ∈ {AT_HOME, ONLINE} | Hình thức học |
| note | text | Có | – | – | Ghi chú |
| status | varchar(20) | Không | PENDING | CHECK ∈ {PENDING, ACCEPTED, REJECTED, CANCELLED, EXPIRED} | Trạng thái hợp đồng |
| rejection_reason | text | Có | – | – | Lý do từ chối |
| decided_at | timestamptz | Có | – | – | Thời điểm phụ huynh quyết định |
| rocket_message_id | varchar(64) | Có | – | – | Mã tin nhắn Rocket.Chat tương ứng |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| expires_at | timestamptz | Không | – | – | Thời điểm hợp đồng hết hạn xác nhận |
| learning_address | varchar(500) | Có | – | – | Địa chỉ học |
| start_date | date | Không | – | – | Ngày bắt đầu học |
| created_by | varchar(10) | Không | TUTOR | CHECK ∈ {TUTOR, STAFF} | Người lập: gia sư hoặc nhân viên hỗ trợ |
| staff_id | bigint | Có | – | FK → users.id | Nhân viên hỗ trợ lập hợp đồng |
| tutor_confirmed_at | timestamptz | Có | – | – | Thời điểm gia sư xác nhận |
| parent_confirmed_at | timestamptz | Có | – | – | Thời điểm phụ huynh xác nhận |
| policy_version | smallint | Không | 1 | – | Phiên bản chính sách tại lúc lập hợp đồng |
| policy_snapshot | jsonb | Không | {} | – | Nội dung điều khoản đã hiển thị cho hai bên |

Ràng buộc mức bảng:

- Phải có `student_id` hoặc `student_name`.
- `trial_time_from` < `trial_time_to`.
- Không trùng (`room_id`, `version`).
- Trong một phòng, mỗi học sinh có tối đa một hợp đồng `PENDING`.
- Trong một phòng, mỗi tên học sinh chưa có tài khoản (không phân biệt hoa thường) có tối đa một hợp đồng `PENDING`.
- `rocket_message_id` không trùng khi có giá trị.

*Bảng PL.32. Bảng `contract_schedule_slots` – Lịch học hằng tuần của hợp đồng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| contract_id | bigint | Không | – | PK; FK → contracts.id, xóa theo | Hợp đồng chứa buổi học |
| day_of_week | smallint | Không | – | PK; CHECK từ 1 đến 7 | Thứ trong tuần (1–7) |
| start_time | time | Không | – | – | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |

Ràng buộc mức bảng:

- `start_time` < `end_time`.

*Bảng PL.33. Bảng `class_chat_rooms` – Phòng chat của lớp học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| class_id | bigint | Không | – | PK; FK → classes.id, xóa theo | Lớp học |
| rocket_room_id | varchar(64) | Không | – | – | Mã phòng bên Rocket.Chat |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo phòng |
| last_message_at | timestamptz | Có | – | – | Thời điểm có tin nhắn gần nhất |

*Bảng PL.34. Bảng `chat_pii_events` – Sự kiện chặn thông tin liên hệ*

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

*Bảng PL.35. Bảng `chat_outbox` – Hàng đợi tin hệ thống gửi sang Rocket.Chat*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| event_type | varchar(40) | Không | – | – | Loại sự kiện cần gửi |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat đích |
| payload | jsonb | Không | – | – | Nội dung cần gửi |
| status | varchar(20) | Không | PENDING | CHECK ∈ {PENDING, SENT, FAILED} | Trạng thái gửi |
| attempts | integer | Không | 0 | – | Số lần đã thử gửi |
| next_attempt_at | timestamptz | Không | now() | – | Thời điểm thử lại tiếp theo |
| last_error | text | Có | – | – | Lỗi của lần thử gần nhất |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| sent_at | timestamptz | Có | – | – | Thời điểm gửi thành công |

*Bảng PL.36. Bảng `contract_policy_versions` – Phiên bản chính sách hợp đồng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| version | integer | Không | – | Không trùng | Số phiên bản |
| content | jsonb | Không | – | – | Nội dung các điều khoản |
| note | varchar(255) | Có | – | – | Ghi chú của người sửa |
| created_by | bigint | Có | – | FK → users.id | Người tạo phiên bản |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo |

## PL.5. Module Học tập, quiz và ôn tập

*Bảng PL.37. Bảng `lessons` – Bài giảng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp của bài giảng |
| title | varchar(200) | Có | – | – | Tiêu đề bài giảng |
| status | varchar(20) | Không | SCHEDULED | CHECK ∈ {PUBLISHED, HIDDEN} | Trạng thái hiển thị |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng PL.38. Bảng `lesson_materials` – Tài liệu bài giảng*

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

*Bảng PL.39. Bảng `teaching_logs` – Nhật ký buổi học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp được ghi nhật ký |
| log_date | date | Không | – | – | Ngày học |
| start_time | time | Không | – | – | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |
| knowledge | text | Có | – | – | Kiến thức đã dạy |
| homework | text | Có | – | – | Bài tập về nhà |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

Ràng buộc mức bảng:

- `start_time` < `end_time`.
- Mỗi buổi dạy (`class_id`, `log_date`, `start_time`) có một nhật ký.

*Bảng PL.40. Bảng `class_skills` – Kỹ năng của lớp*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp học |
| name | varchar(100) | Không | – | – | Tên kỹ năng |
| description | text | Có | – | – | Mô tả kỹ năng |
| status | varchar(20) | Không | ACTIVE | CHECK ∈ {ACTIVE, ARCHIVED} | Trạng thái; câu hỏi chỉ gắn với kỹ năng đang dùng |
| created_by | bigint | Không | – | FK → users.id | Gia sư tạo kỹ năng |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

Ràng buộc mức bảng:

- Tên kỹ năng không được rỗng.
- Tên kỹ năng không trùng trong một lớp (không phân biệt hoa thường, bỏ khoảng trắng đầu cuối).

*Bảng PL.41. Bảng `quizzes` – Bài quiz*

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
| deadline | timestamptz | Có | – | – | Hạn làm bài khi giao cho học sinh |
| tutor_note | varchar(500) | Có | – | – | Lời dặn của gia sư khi giao bài |

*Bảng PL.42. Bảng `quiz_questions` – Câu hỏi quiz*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| quiz_id | bigint | Không | – | FK → quizzes.id, xóa theo | Quiz chứa câu hỏi |
| question_number | smallint | Không | – | CHECK > 0 | Số thứ tự câu |
| question_text | text | Không | – | – | Nội dung câu hỏi |
| option_a | varchar(500) | Không | – | – | Phương án A |
| option_b | varchar(500) | Không | – | – | Phương án B |
| option_c | varchar(500) | Không | – | – | Phương án C |
| option_d | varchar(500) | Không | – | – | Phương án D |
| correct_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Đáp án đúng |
| explanation | text | Có | – | – | Giải thích đáp án |
| cefr_level | varchar(5) | Không | – | CHECK ∈ {A1, A2, B1, B2, C1, C2} | Trình độ CEFR |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| class_skill_id | bigint | Có | – | FK → class_skills.id | Kỹ năng của lớp mà câu hỏi thuộc về |

Ràng buộc mức bảng:

- Không trùng (`quiz_id`, `question_number`).

*Bảng PL.43. Bảng `quiz_attempts` – Lượt làm quiz*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK | Mã định danh |
| quiz_id | bigint | Không | – | FK → quizzes.id, xóa theo | Quiz được làm |
| student_id | bigint | Không | – | FK → students.id, xóa theo | Học sinh làm bài |
| started_at | timestamptz | Không | now() | – | Thời điểm bắt đầu |
| completed_at | timestamptz | Có | – | – | Thời điểm hoàn thành |
| status | varchar(20) | Không | – | CHECK ∈ {ACTIVE, COMPLETED} | Trạng thái lượt làm |
| correct_count | integer | Không | 0 | – | Số câu đúng |
| total_questions | integer | Không | – | – | Tổng số câu |
| elo_change | integer | Không | 0 | – | Tổng thay đổi Elo |

Ràng buộc mức bảng:

- `correct_count` ≥ 0 và `total_questions` ≥ 0.
- Mỗi học sinh có tối đa một lượt làm `ACTIVE` cho một quiz.

*Bảng PL.44. Bảng `quiz_answers` – Câu trả lời trong lượt làm*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| question_id | bigint | Không | – | FK → quiz_questions.id, xóa theo | Câu hỏi được trả lời |
| student_id | bigint | Không | – | FK → students.id | Học sinh trả lời |
| selected_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Phương án đã chọn |
| is_correct | boolean | Không | – | – | Trả lời đúng hay sai |
| elo_before | integer | Có | – | – | Elo trước khi trả lời |
| elo_after | integer | Có | – | – | Elo sau khi trả lời |
| elo_change | integer | Có | – | – | Chênh lệch Elo |
| next_review | timestamptz | Có | – | – | Thời điểm ôn lại tiếp theo |
| review_count | smallint | Có | 0 | CHECK ≥ 0 | Số lần đã ôn |
| easiness_factor | numeric(3,2) | Có | 2.50 | CHECK từ 1.30 đến 2.50 | Hệ số độ dễ |
| answered_at | timestamptz | Không | now() | – | Thời điểm trả lời |
| last_reviewed_at | timestamptz | Có | – | – | Thời điểm ôn gần nhất |
| last_rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá gần nhất; cột còn lại từ cách chấm cũ, mã hiện tại không ghi |
| review_interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| attempt_id | bigint | Không | – | FK → quiz_attempts.id, xóa theo | Lượt làm chứa câu trả lời |

Ràng buộc mức bảng:

- Khi có cả `elo_before` và `elo_after` thì `elo_change` = `elo_after` − `elo_before`.
- Mỗi câu hỏi được trả lời một lần trong một lượt (`attempt_id`, `question_id`).

*Bảng PL.45. Bảng `review_decks` – Bộ thẻ ôn tập*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo | Học sinh sở hữu |
| name | varchar(60) | Không | – | – | Tên bộ thẻ |
| is_default | boolean | Không | FALSE | – | Là bộ thẻ mặc định |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

Ràng buộc mức bảng:

- Tên bộ ôn tập không trùng với một học sinh.

*Bảng PL.46. Bảng `review_cards` – Thẻ ôn tập*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo | Học sinh sở hữu |
| question_text | text | Không | – | – | Nội dung câu hỏi |
| option_a | varchar(500) | Không | – | – | Phương án A |
| option_b | varchar(500) | Không | – | – | Phương án B |
| option_c | varchar(500) | Không | – | – | Phương án C |
| option_d | varchar(500) | Không | – | – | Phương án D |
| correct_answer | char(1) | Không | – | – | Đáp án đúng |
| explanation | text | Có | – | – | Giải thích đáp án |
| skill_name | varchar(100) | Có | – | – | Tên kỹ năng |
| cefr_level | varchar(10) | Có | – | – | Trình độ CEFR |
| next_review | timestamptz | Có | – | – | Thời điểm ôn tiếp theo |
| review_count | smallint | Không | 0 | CHECK ≥ 0 | Số lần đã ôn |
| last_reviewed_at | timestamptz | Có | – | – | Thời điểm ôn gần nhất |
| last_rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá gần nhất; cột còn lại từ cách chấm cũ, mã hiện tại không ghi |
| review_interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| deck_id | bigint | Không | – | FK → review_decks.id, xóa theo | Bộ thẻ chứa thẻ |
| easiness_factor | numeric(3,2) | Không | 2.50 | CHECK ≥ 1.30 | Hệ số dễ (EF) của SM-2 |
| repetitions | smallint | Không | 0 | CHECK ≥ 0 | Số lần trả lời đúng liên tiếp |
| lapses | smallint | Không | 0 | CHECK ≥ 0 | Số lần quên (trả lời sai sau khi đã nhớ) |

Ràng buộc mức bảng:

- Không trùng (`student_id`, `deck_id`, `question_text`, `cefr_level`).

*Bảng PL.47. Bảng `spaced_repetition_reviews` – Lượt ôn tập ngắt quãng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo | Học sinh ôn tập |
| selected_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Phương án đã chọn |
| is_correct | boolean | Không | – | – | Trả lời đúng hay sai |
| rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá; cột còn lại từ cách chấm cũ, mã hiện tại không ghi |
| answered_at | timestamptz | Không | now() | – | Thời điểm trả lời |
| rated_at | timestamptz | Có | – | – | Thời điểm hệ thống chấm lượt ôn |
| next_review | timestamptz | Có | – | – | Thời điểm ôn tiếp theo |
| interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| card_id | bigint | Không | – | FK → review_cards.id, xóa theo | Thẻ được ôn |
| quality | smallint | Có | – | CHECK từ 0 đến 5 | Điểm chất lượng 0–5, suy từ đúng sai và thời gian trả lời |
| response_ms | integer | Có | – | CHECK ≥ 0 | Thời gian trả lời (mili giây) |

Ràng buộc mức bảng:

- `rated_at`, `next_review`, `interval_seconds` cùng trống hoặc cùng có giá trị.

## PL.6. Module Thanh toán và khiếu nại

*Bảng PL.48. Bảng `payments` – Khoản phí nhận lớp*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id | Lớp phát sinh khoản phí |
| payer_type | varchar(20) | Không | – | CHECK ∈ {TUTOR, PARENT} | Bên trả phí |
| fee_percentage | numeric(5,2) | Có | – | CHECK từ 0 đến 50 | Tỷ lệ phí đã chốt (%) |
| amount | numeric(12,0) | Có | – | CHECK ≥ 0 | Số tiền phải trả (VND) |
| payment_method | varchar(20) | Có | – | CHECK = PAYOS_QR | Phương thức thanh toán |
| status | varchar(20) | Không | – | CHECK ∈ {UNPAID, PAID, FAILED, CANCELLED, EXPIRED} | Trạng thái khoản phí |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| paid_at | timestamptz | Có | – | – | Thời điểm thanh toán |
| paid_transaction_id | bigint | Có | – | – | Giao dịch đã đóng khoản phí (không có khóa ngoại) |
| public_token | varchar(64) | Có | – | – | Mã trong liên kết thanh toán công khai của học phí phụ huynh; trống khi chưa yêu cầu đóng |
| due_date | date | Có | – | – | Hạn đóng |

Ràng buộc mức bảng:

- Khoản `PAID` phải có `paid_at` và `paid_transaction_id`; khoản chưa `PAID` không có `paid_transaction_id`.
- `paid_transaction_id` không trùng khi có giá trị.
- `public_token` không trùng khi có giá trị.

*Bảng PL.49. Bảng `payment_transactions` – Giao dịch thanh toán*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| payment_id | bigint | Có | – | FK → payments.id | Khoản phí liên kết |
| provider | varchar(20) | Không | – | CHECK = PAYOS | Cổng thanh toán |
| provider_order_code | varchar(100) | Không | – | – | Mã đơn phía cổng thanh toán |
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
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| expires_at | timestamptz | Có | – | – | Hạn thanh toán |
| checkout_url | text | Có | – | – | Đường dẫn trang thanh toán |
| qr_code | text | Có | – | – | Dữ liệu mã QR |
| bank_bin | varchar(20) | Có | – | – | Mã ngân hàng (BIN) của tài khoản nhận tiền trên mã QR |
| bank_account_number | varchar(50) | Có | – | – | Số tài khoản nhận tiền trên mã QR |
| bank_account_name | varchar(200) | Có | – | – | Tên tài khoản nhận tiền trên mã QR |

Ràng buộc mức bảng:

- `requested_amount` ≥ 0; `received_amount` trống hoặc ≥ 0.
- Không trùng (`provider`, `provider_order_code`).

*Bảng PL.50. Bảng `payment_transaction_events` – Sự kiện của giao dịch*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| transaction_id | bigint | Không | – | FK → payment_transactions.id, xóa theo | Giao dịch liên quan |
| previous_status | varchar(20) | Có | – | – | Trạng thái trước |
| new_status | varchar(20) | Không | – | – | Trạng thái sau |
| event_type | varchar(40) | Không | – | – | Loại sự kiện |
| provider_event_id | varchar(150) | Có | – | – | Mã sự kiện phía cổng thanh toán |
| idempotency_key | varchar(200) | Không | – | UNIQUE | Khóa chống xử lý trùng |
| normalized_payload | jsonb | Có | – | – | Dữ liệu sự kiện đã chuẩn hóa |
| actor_id | bigint | Có | – | FK → users.id | Người thao tác (trống nếu do hệ thống) |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

Ràng buộc mức bảng:

- Mỗi sự kiện của PayOS ghi nhận một lần cho một giao dịch (chống xử lý webhook lặp).

*Bảng PL.51. Bảng `platform_fee_policies` – Chính sách phí nền tảng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_type | varchar(20) | Không | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp áp dụng |
| fee_percentage | numeric(5,2) | Không | – | CHECK từ 0 đến 50 | Tỷ lệ phí (%) |
| effective_from | timestamptz | Không | now() | – | Thời điểm bắt đầu hiệu lực |
| active | boolean | Không | TRUE | – | Đang áp dụng |
| created_by | bigint | Có | – | FK → users.id | Người tạo chính sách |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng PL.52. Bảng `complaints` – Khiếu nại*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Có | – | FK → classes.id | Lớp bị khiếu nại |
| complainant_name | varchar(100) | Không | – | – | Tên người khiếu nại |
| complainant_phone | varchar(15) | Không | – | – | Số điện thoại người khiếu nại |
| complainant_role | varchar(20) | Không | – | CHECK ∈ {PARENT, TUTOR, STUDENT} | Vai trò người khiếu nại |
| complaint_type | varchar(30) | Có | – | CHECK ∈ {REFUND, NON_REFUND} | Loại: hoàn tiền hoặc không hoàn tiền |
| complaint_content | text | Không | – | – | Nội dung khiếu nại |
| status | varchar(20) | Không | – | CHECK ∈ {PENDING, PROCESSING, NEEDS_INFO, RESOLVED, REJECTED, CANCELLED} | Trạng thái xử lý |
| resolution | text | Có | – | – | Kết quả giải quyết |
| received_by | bigint | Không | – | FK → users.id | Nhân viên tiếp nhận |
| resolved_by | bigint | Có | – | FK → users.id | Nhân viên giải quyết |
| resolved_at | timestamptz | Có | – | – | Thời điểm giải quyết |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| class_request_id | bigint | Có | – | FK → class_requests.id | Lớp cần gia sư liên quan |
| request_outcome | varchar(20) | Có | – | CHECK ∈ {REMATCH, CANCELLED} | Hướng xử lý tin: tìm lại gia sư hoặc hủy |
| case_type | varchar(30) | Có | – | CHECK ∈ {TRIAL, FIRST_MONTH_CANCEL, PARENT_REQUEST, TUTOR_PARENT_FAULT, TUTOR_FORCE_MAJEURE, TUTOR_ABANDONED} | Tình huống đã xác minh |
| desired_outcome | varchar(20) | Có | – | CHECK ∈ {REMATCH, CANCELLED} | Mong muốn của người yêu cầu: hủy lớp hoặc ghép lại |
| sessions_taught | integer | Có | – | CHECK ≥ 0 | Số buổi đã dạy dùng để tính tiền |
| reject_reason | text | Có | – | – | Lý do từ chối đơn |

Ràng buộc mức bảng:

- Đơn `RESOLVED` phải có `resolved_by` và `resolved_at`.
- Phải có `class_id` hoặc `class_request_id`.
- Mỗi lớp có tối đa một đơn yêu cầu hủy hoặc ghép lại đang mở (`PENDING`, `PROCESSING`, `NEEDS_INFO`).

*Bảng PL.53. Bảng `complaint_attachments` – Tệp đính kèm khiếu nại*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| complaint_id | bigint | Không | – | FK → complaints.id, xóa theo | Khiếu nại chứa tệp |
| file_url | varchar(500) | Không | – | – | Đường dẫn tệp |
| file_name | varchar(255) | Có | – | – | Tên tệp |
| uploaded_by | bigint | Không | – | FK → users.id | Người tải lên |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng PL.54. Bảng `disbursements` – Khoản chi*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| payment_id | bigint | Có | – | FK → payments.id | Khoản phí gốc |
| complaint_id | bigint | Có | – | FK → complaints.id | Đơn khiếu nại phát sinh khoản chi |
| type | varchar(30) | Không | – | CHECK ∈ {PARENT_REFUND, TUTOR_FEE_REFUND, TUTOR_PAYOUT, ABNORMAL_REFUND} | Loại khoản: hoàn phụ huynh, hoàn phí gia sư, tiền công gia sư, hoàn giao dịch bất thường |
| amount | numeric(12,0) | Không | – | – | Số tiền phải chuyển |
| paid_amount | numeric(12,0) | Có | – | – | Số tiền đã chuyển |
| due_date | date | Có | – | – | Ngày đến hạn chuyển (tiền công gia sư) |
| recipient_name | varchar(100) | Có | – | – | Tên người nhận |
| bank_name | varchar(100) | Có | – | – | Ngân hàng nhận |
| bank_account_number | varchar(30) | Có | – | – | Số tài khoản nhận |
| status | varchar(20) | Không | PENDING | CHECK ∈ {PENDING, PAID, REJECTED} | Trạng thái khoản chi |
| reject_reason | text | Có | – | – | Lý do từ chối |
| proof_url | varchar(500) | Có | – | – | Đường dẫn minh chứng chuyển tiền |
| requested_by | bigint | Có | – | FK → users.id | Người lập khoản chi |
| processed_by | bigint | Có | – | FK → users.id | Người xử lý |
| processed_at | timestamptz | Có | – | – | Thời điểm xử lý |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| abnormal_transaction_id | bigint | Có | – | FK → abnormal_transactions.id | Đơn giao dịch bất thường sinh ra khoản này |

Ràng buộc mức bảng:

- `amount` > 0, riêng tiền công gia sư được bằng 0.
- Khoản khác tiền công gia sư phải có đủ tên người nhận, ngân hàng và số tài khoản.
- Khoản `PAID` phải có `paid_amount`, `proof_url`, `processed_by`, `processed_at`.
- Với khoản khác tiền công gia sư, `paid_amount` trống hoặc trong khoảng (0, `amount`].
- Khoản `REJECTED` phải có `reject_reason`.
- Người xử lý khác người lập (BR-22).
- Khoản hoàn giao dịch bất thường chỉ gắn với `abnormal_transaction_id`; các loại khác phải gắn với `payment_id` và không gắn đơn giao dịch bất thường.
- Mỗi khoản phí có tối đa một khoản chi cùng loại ở trạng thái `PENDING` hoặc `PAID`.
- Mỗi đơn giao dịch bất thường có tối đa một khoản hoàn ở trạng thái `PENDING` hoặc `PAID`.

*Bảng PL.55. Bảng `abnormal_transactions` – Đơn giao dịch bất thường*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id | Lớp học liên quan |
| requester_role | varchar(20) | Không | – | CHECK ∈ {PARENT, TUTOR} | Người yêu cầu là phụ huynh hay gia sư |
| requester_name | varchar(100) | Không | – | – | Họ tên người yêu cầu |
| requester_phone | varchar(15) | Không | – | – | Số điện thoại người yêu cầu |
| amount | numeric(12,0) | Không | – | CHECK > 0 | Số tiền đề nghị hoàn |
| reason | text | Không | – | – | Lý do |
| recipient_name | varchar(100) | Không | – | – | Tên chủ tài khoản nhận |
| bank_name | varchar(100) | Không | – | – | Ngân hàng nhận |
| bank_account_number | varchar(30) | Không | – | – | Số tài khoản nhận |
| status | varchar(20) | Không | PENDING | CHECK ∈ {PENDING, AWAITING_REFUND, NEEDS_INFO, REJECTED, REFUNDED} | Trạng thái đơn |
| verify_proof_url | varchar(500) | Có | – | – | Ảnh minh chứng kế toán nộp khi xác nhận |
| reject_reason | text | Có | – | – | Lý do từ chối |
| created_by | bigint | Không | – | FK → users.id | Nhân viên hỗ trợ lập đơn |
| verified_by | bigint | Có | – | FK → users.id | Kế toán xác minh |
| verified_at | timestamptz | Có | – | – | Thời điểm xác minh |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

Ràng buộc mức bảng:

- Đơn khác `PENDING`, `REJECTED` phải có `verify_proof_url`, `verified_by`, `verified_at`.
- Đơn `REJECTED` phải có `reject_reason`.
- Người xác minh khác người lập đơn (BR-22).
