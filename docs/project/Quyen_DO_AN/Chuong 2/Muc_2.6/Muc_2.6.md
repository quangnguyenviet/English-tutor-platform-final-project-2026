## 2.6. Thiết kế cơ sở dữ liệu

Dữ liệu nghiệp vụ của hệ thống được lưu trong cơ sở dữ liệu quan hệ PostgreSQL, lược đồ quản lý bằng Flyway. Mục này trình bày sơ đồ cơ sở dữ liệu theo từng module nghiệp vụ (Hình 2.29 đến Hình 2.33). Mỗi sơ đồ gồm các bảng của module và các bảng của module khác được tham chiếu qua khóa ngoại. Mô tả chi tiết từng cột và ràng buộc của cả 55 bảng được trình bày ở Phụ lục. Sau mỗi sơ đồ là phần mô tả các cột chính của những bảng quan trọng nhất trong module.

![Sơ đồ cơ sở dữ liệu module Tài khoản](<ERD_Diagram/ERD-1_Tai_khoan.png>)

*Hình 2.29. Sơ đồ cơ sở dữ liệu module Tài khoản*

*Bảng 2.23. Các cột chính của bảng `users` – người dùng*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| username | varchar(50) | UNIQUE | Tên đăng nhập |
| full_name | varchar(100) | – | Họ và tên |
| email | varchar(255) | UNIQUE | Địa chỉ email |
| phone | varchar(15) | UNIQUE | Số điện thoại |
| role | varchar(20) | CHECK ∈ {ADMIN, SUPPORT_STAFF, ACCOUNTANT, TUTOR, STUDENT, PARENT} | Vai trò trong hệ thống |
| status | varchar(20) | CHECK ∈ {ACTIVE, INACTIVE} | Trạng thái tài khoản |
| must_change_password | boolean | – | Bắt buộc đổi mật khẩu ở lần đăng nhập tới |

![Sơ đồ cơ sở dữ liệu module Yêu cầu lớp và lớp học](<ERD_Diagram/ERD-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.30. Sơ đồ cơ sở dữ liệu module Yêu cầu lớp và lớp học*

*Bảng 2.24. Các cột chính của bảng `class_requests` – đơn lớp cần gia sư*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| parent_id | bigint | FK → parents.id | Phụ huynh yêu cầu; trống với đơn tư vấn của khách |
| student_id | bigint | FK → students.id | Học sinh sẽ học |
| source | varchar(20) | CHECK ∈ {STAFF, POSTING, CONSULT} | Nguồn tạo tin |
| teaching_mode | varchar(20) | CHECK ∈ {ONLINE, AT_HOME} | Hình thức học |
| price_per_session | numeric(12,0) | CHECK > 0 | Học phí mỗi buổi (VND) |
| sessions_per_week | smallint | CHECK > 0 | Số buổi mỗi tuần |
| fee_percentage | numeric(5,2) | CHECK từ 0 đến 50 | Tỷ lệ phí nhận lớp (%) |
| status | varchar(20) | CHECK ∈ {NEW, WORKING, OPEN, MATCHED, REMATCH, CANCELLED} | Trạng thái tin |
| assigned_staff_id | bigint | FK → users.id | Nhân viên hỗ trợ đang phụ trách đơn |

*Bảng 2.25. Các cột chính của bảng `classes` – lớp học*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| class_request_id | bigint | FK → class_requests.id | Lớp cần gia sư sinh ra lớp này |
| contract_id | bigint | FK → contracts.id; UNIQUE | Hợp đồng lớp học tạo ra lớp |
| tutor_id | bigint | FK → tutors.id | Gia sư dạy |
| student_id | bigint | FK → students.id | Học sinh học |
| status | varchar(20) | CHECK ∈ {TRIAL, ACTIVE, LOCKED, COMPLETED, CANCELLED, TRIAL_FAIL} | Trạng thái lớp; giá trị `LOCKED` có trong ràng buộc nhưng mã hiện tại không dùng |
| class_type | varchar(20) | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp: ngắn hạn hoặc thường xuyên |
| teaching_mode | varchar(20) | CHECK ∈ {ONLINE, AT_HOME} | Hình thức học |
| price_per_session | numeric(12,0) | CHECK > 0 | Học phí mỗi buổi (VND) |
| fee_percentage | numeric(5,2) | – | Tỷ lệ phí nhận lớp đã chốt (%) |
| active_from | date | – | Ngày lớp bắt đầu hoạt động |

![Sơ đồ cơ sở dữ liệu module Nhắn tin và hợp đồng lớp học](<ERD_Diagram/ERD-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.31. Sơ đồ cơ sở dữ liệu module Nhắn tin và hợp đồng lớp học*

*Bảng 2.26. Các cột chính của bảng `contracts` – hợp đồng lớp học*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| room_id | bigint | FK → chat_rooms.id | Phòng chat nơi lập hợp đồng |
| tutor_id | bigint | FK → tutors.id | Gia sư nhận dạy |
| student_id | bigint | FK → students.id | Học sinh (nếu đã có tài khoản) |
| class_type | varchar(20) | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp |
| price_per_session | numeric(12,0) | CHECK > 0 | Học phí mỗi buổi (VND) |
| fee_percentage | numeric(5,2) | – | Tỷ lệ phí nhận lớp (%) |
| status | varchar(20) | CHECK ∈ {PENDING, ACCEPTED, REJECTED, CANCELLED, EXPIRED} | Trạng thái hợp đồng |
| created_by | varchar(10) | CHECK ∈ {TUTOR, STAFF} | Người lập: gia sư hoặc nhân viên hỗ trợ |
| expires_at | timestamptz | – | Thời điểm hợp đồng hết hạn xác nhận |
| tutor_confirmed_at | timestamptz | – | Thời điểm gia sư xác nhận |
| parent_confirmed_at | timestamptz | – | Thời điểm phụ huynh xác nhận |
| policy_version | smallint | – | Phiên bản chính sách tại lúc lập hợp đồng |
| policy_snapshot | jsonb | – | Nội dung điều khoản đã hiển thị cho hai bên |

![Sơ đồ cơ sở dữ liệu module Học tập, quiz và ôn tập](<ERD_Diagram/ERD-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.32. Sơ đồ cơ sở dữ liệu module Học tập, quiz và ôn tập*

*Bảng 2.27. Các cột chính của bảng `quizzes` – bài quiz*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| lesson_id | bigint | FK → lessons.id, xóa theo | Bài giảng chứa quiz |
| title | varchar(200) | – | Tiêu đề quiz |
| status | varchar(20) | CHECK ∈ {DRAFT, ASSIGNED} | Trạng thái: nháp hoặc đã giao |
| source | varchar(20) | CHECK ∈ {AI_DIRECT, IMPORTED} | Nguồn tạo quiz |
| total_questions | smallint | CHECK ≥ 0 | Tổng số câu hỏi |
| deadline | timestamptz | – | Hạn làm bài khi giao cho học sinh |

*Bảng 2.28. Các cột chính của bảng `quiz_questions` – câu hỏi quiz*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| quiz_id | bigint | FK → quizzes.id, xóa theo | Quiz chứa câu hỏi |
| question_number | smallint | CHECK > 0 | Số thứ tự câu |
| question_text | text | – | Nội dung câu hỏi |
| correct_answer | char(1) | CHECK ∈ {A, B, C, D} | Đáp án đúng |
| explanation | text | – | Giải thích đáp án |
| cefr_level | varchar(5) | CHECK ∈ {A1, A2, B1, B2, C1, C2} | Trình độ CEFR |
| class_skill_id | bigint | FK → class_skills.id | Kỹ năng của lớp mà câu hỏi thuộc về |

*Bảng 2.29. Các cột chính của bảng `quiz_attempts` – lượt làm quiz*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| quiz_id | bigint | FK → quizzes.id, xóa theo | Quiz được làm |
| student_id | bigint | FK → students.id, xóa theo | Học sinh làm bài |
| status | varchar(20) | CHECK ∈ {ACTIVE, COMPLETED} | Trạng thái lượt làm |
| correct_count | integer | – | Số câu đúng |
| total_questions | integer | – | Tổng số câu |
| elo_change | integer | – | Tổng thay đổi Elo |

![Sơ đồ cơ sở dữ liệu module Thanh toán và khiếu nại](<ERD_Diagram/ERD-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.33. Sơ đồ cơ sở dữ liệu module Thanh toán và khiếu nại*

*Bảng 2.30. Các cột chính của bảng `payments` – khoản phí của lớp*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| class_id | bigint | FK → classes.id | Lớp phát sinh khoản phí |
| payer_type | varchar(20) | CHECK ∈ {TUTOR, PARENT} | Bên trả phí |
| fee_percentage | numeric(5,2) | CHECK từ 0 đến 50 | Tỷ lệ phí đã chốt (%) |
| amount | numeric(12,0) | CHECK ≥ 0 | Số tiền phải trả (VND) |
| status | varchar(20) | CHECK ∈ {UNPAID, PAID, FAILED, CANCELLED, EXPIRED} | Trạng thái khoản phí |
| due_date | date | – | Hạn đóng |
| paid_at | timestamptz | – | Thời điểm thanh toán |

*Bảng 2.31. Các cột chính của bảng `complaints` – đơn khiếu nại*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| class_id | bigint | FK → classes.id | Lớp bị khiếu nại |
| complainant_role | varchar(20) | CHECK ∈ {PARENT, TUTOR, STUDENT} | Vai trò người khiếu nại |
| desired_outcome | varchar(20) | CHECK ∈ {REMATCH, CANCELLED} | Mong muốn của người yêu cầu: hủy lớp hoặc ghép lại |
| case_type | varchar(30) | CHECK ∈ {TRIAL, FIRST_MONTH_CANCEL, PARENT_REQUEST, TUTOR_PARENT_FAULT, TUTOR_FORCE_MAJEURE, TUTOR_ABANDONED} | Tình huống đã xác minh |
| sessions_taught | integer | CHECK ≥ 0 | Số buổi đã dạy dùng để tính tiền |
| request_outcome | varchar(20) | CHECK ∈ {REMATCH, CANCELLED} | Hướng xử lý tin: tìm lại gia sư hoặc hủy |
| status | varchar(20) | CHECK ∈ {PENDING, PROCESSING, NEEDS_INFO, RESOLVED, REJECTED, CANCELLED} | Trạng thái xử lý |
| received_by | bigint | FK → users.id | Nhân viên tiếp nhận |
| resolved_by | bigint | FK → users.id | Nhân viên giải quyết |

*Bảng 2.32. Các cột chính của bảng `disbursements` – khoản tiền trung tâm phải chuyển*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| payment_id | bigint | FK → payments.id | Khoản phí gốc |
| complaint_id | bigint | FK → complaints.id | Đơn khiếu nại phát sinh khoản chi |
| abnormal_transaction_id | bigint | FK → abnormal_transactions.id | Đơn giao dịch bất thường sinh ra khoản này |
| type | varchar(30) | CHECK ∈ {PARENT_REFUND, TUTOR_FEE_REFUND, TUTOR_PAYOUT, ABNORMAL_REFUND} | Loại khoản: hoàn phụ huynh, hoàn phí gia sư, tiền công gia sư, hoàn giao dịch bất thường |
| amount | numeric(12,0) | – | Số tiền phải chuyển |
| status | varchar(20) | CHECK ∈ {PENDING, PAID, REJECTED} | Trạng thái khoản chi |
| requested_by | bigint | FK → users.id | Người lập khoản chi |
| processed_by | bigint | FK → users.id | Người xử lý |
| proof_url | varchar(500) | – | Đường dẫn minh chứng chuyển tiền |

