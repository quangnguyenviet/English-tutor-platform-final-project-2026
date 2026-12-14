# Plan: Hồ sơ phụ huynh, wizard đăng tin, yêu cầu tư vấn, chuông thông báo

Trạng thái: **chờ duyệt, chưa code**. Nhánh đề xuất: `feature/parent-posting-notifications` rẽ từ `dev`.

## 0. Hiện trạng liên quan

- `profileComplete` = SĐT + mục đích học + tỉnh + phường + địa chỉ (`MessagingActor.ParentRef`). Backend đã chặn đăng tin và mở phòng chat khi thiếu.
- Nhắn tin từ trang gia sư đã có popup (`ParentAccessModal`). Hai chỗ chưa có: nút "Đăng tin mới" và nút "Nhắn tin" trong danh sách ứng viên (chỉ báo lỗi chữ).
- Tin phụ huynh đăng chưa có `student_name`, mà `publish()` bắt buộc có. Phải nhập bù mới đăng được.
- Query chi tiết của lễ tân (`StaffClassRequestQueryRepository.SELECT_BASE`) không trả tỉnh, phường, địa chỉ của đơn, yêu cầu giới tính, loại lớp, mục đích.
- Bảng `notifications` đã có và nhiều luồng đang ghi vào, nhưng **chưa có API đọc**. Trang "Thông báo" của lễ tân/admin đang dùng dữ liệu giả.
- Mỗi phụ huynh chỉ có 1 tin `POSTING` ở trạng thái NEW/OPEN (unique index).
- `parents.phone` là duy nhất; phụ huynh đăng nhập Google không lưu được SĐT đã thuộc hồ sơ khác.

## 1. Hồ sơ phụ huynh + popup cập nhật

- Bỏ "Mục đích học của con": `ParentWizard`, `ParentProfile`, `ParentProfileRequest/Response/Service`, `ChatRoomHeader`, `profileComplete`. Giữ cột `parents.purpose`, không drop.
- Điều kiện: **đăng tin và nhắn tin chỉ cần SĐT** (`profileComplete` = có SĐT). Tỉnh, phường, địa chỉ là tùy chọn.
- Tài khoản đăng nhập bằng SĐT (mục 3b) không được xóa SĐT ở trang cá nhân.
- Popup: thông báo "Vui lòng cập nhật thông tin" + form ngay trong popup, lưu xong làm tiếp thao tác đang dở. Dùng lại `ParentAccessModal`.
- Gắn popup vào: "Đăng tin mới", "Nhắn tin" ở danh sách ứng viên. Trang gia sư đã có, chỉ thêm dòng thông báo.

## 2. Wizard đăng tin (`/parent/postings/new`)

| Bước | Trường | Bắt buộc (đề xuất) |
|---|---|---|
| 1. Thông tin con | Họ tên, khối lớp, mục đích học | cả 3 |
| 2. Yêu cầu | Số buổi/tuần, giới tính gia sư, loại gia sư | số buổi |
| 3. Lớp học | Hình thức, loại lớp, học phí/buổi, thời gian có thể học | hình thức, học phí (>= 10.000) |
| 4. Địa điểm | Tỉnh/thành, phường/xã, địa chỉ chi tiết, mô tả | tỉnh, phường (địa chỉ bắt buộc khi học tại nhà) |

- Thanh tiến trình, Quay lại/Tiếp tục, giữ dữ liệu giữa các bước, điền sẵn địa chỉ từ hồ sơ.
- **Không giới hạn số tin**: bỏ unique index `uq_class_requests_one_live_posting` và lỗi `POSTING_LIMIT_REACHED`.
- "Tin của tôi" hiện mọi đơn gắn với phụ huynh (tự đăng, tư vấn, nhân viên tạo), không chỉ `source = 'POSTING'`.
- Backend: `CreatePostingRequest` thêm `studentName`, `studentGrade`; ghi `student_name`, `student_grade`, `student_learning_goal`, `purpose`. Vẫn lọc thông tin liên hệ ở mục đích và mô tả.
- **Hủy tin**: giữ như hiện tại (NEW/OPEN).
- **Xóa tin** (mới): xóa mềm (`parent_hidden_at`), chỉ với tin NEW hoặc CANCELLED; xóa tin NEW thì hủy rồi ẩn. Tin OPEN phải hủy trước. Lễ tân vẫn thấy ở "Đã hủy". Không xóa cứng vì còn ứng tuyển, chat, khiếu nại tham chiếu.

## 3. Nút "Nhận tư vấn tìm gia sư" (họ tên + SĐT)

- Thay `ParentContactModal` bằng form 2 trường, **không cần đăng nhập**, không chặn theo SĐT đã tồn tại. Áp dụng mọi nơi đang mở modal này.
- `POST /api/v1/public/consultations`: kiểm tra định dạng SĐT, giới hạn bằng `PhoneRateLimiter`, tạo `class_requests` NEW, `source = 'CONSULT'`, lưu `contact_name`, `contact_phone`.
- Phụ huynh đang đăng nhập thì gắn `parent_id` luôn. Khách chưa đăng nhập thì `parent_id` để trống: không tạo hồ sơ phụ huynh, nên không chiếm SĐT và không tự chèn đơn vào tài khoản người khác.
- Gửi lại cùng SĐT khi đã có yêu cầu tư vấn đang chờ: không tạo thêm, vẫn báo "đã nhận".
- Báo cho lễ tân qua `notifications`.
- Kéo theo: query lễ tân đổi sang `LEFT JOIN parents`, `update`/`cancel` chịu được `parent_id` trống.

## 3a. Lễ tân nhận biết và tạo tài khoản phụ huynh

Chi tiết đơn (lễ tân, admin) hiện một trong ba trạng thái theo SĐT:

| Trạng thái | Hiển thị | Thao tác |
|---|---|---|
| Đã có tài khoản | "Phụ huynh đã có tài khoản" + tên, số con, số đơn cũ. Lễ tân xác nhận lại với phụ huynh | Gắn đơn vào tài khoản này |
| Có hồ sơ, chưa có tài khoản | "Đã từng dùng dịch vụ" + tên, số con | Tạo tài khoản (giữ dữ liệu cũ) |
| SĐT mới | "Chưa có ai dùng SĐT này" | Tạo tài khoản |

- Không có nút tạo tài khoản riêng. Tài khoản do hệ thống tự tạo **khi đăng lớp** đơn tư vấn có SĐT mới: user `PARENT`, username `ph_<sđt>`, mật khẩu `123456`, bắt đổi lần đầu. Lễ tân thấy SĐT + mật khẩu ngay sau khi đăng.
- SĐT đã có hồ sơ (có hoặc chưa có tài khoản): chỉ gắn đơn vào hồ sơ đó, **không tạo thêm** hồ sơ hay tài khoản.
- Phụ huynh Google nhập SĐT đã thuộc hồ sơ khác bị từ chối (SĐT là duy nhất).

## 3b. Đăng nhập bằng SĐT và mật khẩu

- Trang đăng nhập, tab Phụ huynh: thêm ô SĐT + mật khẩu, giữ nút Google.
- `/auth/token`: nếu không khớp username thì tìm theo `parents.phone`. Phụ huynh chỉ đăng nhập mật khẩu được khi tài khoản có mật khẩu (tài khoản Google thuần thì không).
- Mật khẩu mặc định `123456` cho phụ huynh và học sinh tạo mới (`DEFAULT_STUDENT_PASSWORD`). Nhân sự giữ `EnglishPath@123`.
- Học sinh đã tạo trước đó giữ mật khẩu cũ; màn xem lại mật khẩu mặc định của lễ tân nhận cả hai giá trị.
- Lần đăng nhập đầu bắt đổi mật khẩu (thêm `parent` vào `FORCE_PASSWORD_PATHS`, route `/parent/change-password`).
- Phụ huynh và học sinh: **không ràng buộc mật khẩu mới**, chỉ cần không rỗng và nhập lại khớp. Nhân sự giữ quy tắc cũ.
- Rủi ro chấp nhận: ai biết SĐT đều thử được `123456` trước khi chủ tài khoản đổi; phụ huynh/học sinh có thể đặt lại đúng `123456`.

## 4. Lễ tân/Admin: "Chờ xử lý"

- Chi tiết đơn hiển thị đủ: nguồn (Tư vấn / Phụ huynh đăng / Nhân viên tạo), thông tin con, số buổi, yêu cầu gia sư, hình thức, loại lớp, học phí, thời gian, tỉnh/phường/địa chỉ, mô tả.
- Form sửa (đơn NEW) bổ sung: mục đích, giới tính gia sư, loại lớp, tỉnh, phường, địa chỉ. Đơn tư vấn chỉ có tên + SĐT, lễ tân điền phần còn lại.
- "Đăng lớp" giữ điều kiện hiện có (học sinh, yêu cầu lớp, hình thức, học phí); đăng xong báo cho phụ huynh nếu có tài khoản: "Lớp của bạn đã được đăng/duyệt".
- Badge số đơn chờ xử lý ở **mục con "Chờ xử lý"** (`counts.new` đã có, hiện chỉ gắn ở mục cha).

## 5. Chuông thông báo (phụ huynh, lễ tân, gia sư)

- API mới: `GET /api/v1/notifications` (phân trang), `GET /unread-count`, `POST /{id}/read`, `POST /read-all`. Chỉ của người đang đăng nhập.
- Component `NotificationBell`: chấm đỏ khi có chưa đọc (không hiện số); chưa xem nền sáng, đã bấm nền tối hơn; poll 20 giây. Gắn ở `site-header` (phụ huynh) và `TopBar` (lễ tân, gia sư).
- Bấm vào thì đánh dấu đã đọc và điều hướng theo `link_entity_type`:

| Vai trò | Thông báo | Đích |
|---|---|---|
| Lễ tân | Đơn chờ xử lý (tư vấn, phụ huynh đăng) | `/receptionist/class-requests/new?requestId=X`, mở sẵn chi tiết (đơn đã rời "Chờ xử lý" vẫn mở được) |
| Phụ huynh | Tin được đăng/duyệt, gia sư ứng tuyển | `/parent/postings?postingId=X`, mở chi tiết tin kèm số và danh sách ứng viên |
| Gia sư | Các thông báo đã có | trang lớp / lớp tuyển / phòng chat tương ứng |

- Thông báo loại khác chưa có trang đích thì chỉ đánh dấu đã đọc.
- Trang "Thông báo" của lễ tân chuyển sang dùng API thật để không lệch với chuông.

### Gom thông báo ứng tuyển (3 tiếng)

- Gia sư đầu tiên ứng tuyển: báo phụ huynh ngay.
- Sau đó job chạy mỗi 5 phút: tin nào có lượt ứng tuyển mới kể từ lần báo trước **và** đã qua >= 3 tiếng thì báo "Đã có N gia sư ứng tuyển" (N = tổng đang chờ). Không có ai mới thì không báo.
- Thêm cột `class_requests.applicant_notified_at`; áp dụng cho OPEN và REMATCH; khoảng cách 3 giờ cấu hình được để test.

## 6. Migration `V9`

Hai file quiz trùng số trên `dev` được đổi thành `V7__quiz_lifecycle` và `V8__quiz_attempts`.

- `source` thêm `'CONSULT'`.
- Thêm `contact_name`, `contact_phone`, `parent_hidden_at`, `applicant_notified_at`.
- `parent_id` cho phép trống, ràng buộc: chỉ trống khi `source = 'CONSULT'` và trạng thái NEW/CANCELLED.
- Bỏ index `uq_class_requests_one_live_posting`.

## 7. Thứ tự làm (mỗi bước kiểm tra xong mới sang bước sau)

1. Migration V9.
2. Hồ sơ phụ huynh + popup.
3. Đăng nhập SĐT, mật khẩu mặc định, đổi mật khẩu.
4. Wizard đăng tin, xóa tin, bỏ giới hạn.
5. Form tư vấn công khai.
6. Lễ tân/Admin: chi tiết, trạng thái tài khoản, tự tạo tài khoản khi đăng, sửa, đăng, badge.
7. API thông báo + chuông + điều hướng.
8. Job gom 3 tiếng.
9. Cập nhật test BE/FE, chạy test, build. Dừng để người dùng kiểm thử, chưa commit.

## 8. Đã chốt

- Đăng tin và nhắn tin chỉ cần SĐT.
- "Đăng lớp" = lễ tân/admin đăng/duyệt, báo cho phụ huynh.
- Không chặn gửi form tư vấn theo SĐT; lễ tân thấy trạng thái tài khoản.
- Tài khoản phụ huynh tạo khi lễ tân đăng lớp; SĐT đã có hồ sơ cũ thì không tạo thêm.
- Không giới hạn số tin.

## Ngoài phạm vi

Chuông cho admin/kế toán/học sinh; thông báo realtime (SSE), email, SMS; xác thực OTP.
