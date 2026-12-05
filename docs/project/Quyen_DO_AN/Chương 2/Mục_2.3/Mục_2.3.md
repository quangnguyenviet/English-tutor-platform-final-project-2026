## 2.3. Máy trạng thái

Mục này mô tả vòng đời của bốn đối tượng có nhiều trạng thái nghiệp vụ: hồ sơ gia sư, đơn lớp cần gia sư, lớp học và đề xuất lớp học. Hệ thống chỉ cho chuyển trạng thái theo các đường được định nghĩa; thao tác không hợp với trạng thái hiện tại bị từ chối.

### 2.3.1. Hồ sơ gia sư

![Máy trạng thái hồ sơ gia sư](<May_trang_thai_diagram/Máy_trạng_thái_hồ_sơ_gia_sư.png>)

*Hình 2.10. Máy trạng thái hồ sơ gia sư*

Hồ sơ được tạo ở trạng thái `INCOMPLETE` khi gia sư đăng ký tài khoản. Chỉ gia sư có hồ sơ `ACTIVE` mới được ứng tuyển lớp và nhắn tin nhận lớp. Bảng 2.13 mô tả các chuyển trạng thái.

*Bảng 2.13. Chuyển trạng thái của hồ sơ gia sư*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Đăng ký tài khoản gia sư | `INCOMPLETE` | Gia sư |
| `INCOMPLETE` | Lưu nháp, cập nhật hồ sơ | `INCOMPLETE` | Gia sư |
| `INCOMPLETE` | Gửi duyệt | `PENDING` | Gia sư |
| `PENDING` | Rút hồ sơ | `INCOMPLETE` | Gia sư |
| `PENDING` | Duyệt | `ACTIVE` | Lễ tân, Quản trị viên |
| `PENDING` | Từ chối, bắt buộc kèm lý do | `REJECTED` | Lễ tân, Quản trị viên |
| `REJECTED` | Sửa hồ sơ và gửi duyệt lại | `PENDING` | Gia sư |
| `ACTIVE` | Tạm ngưng | `INACTIVE` | Lễ tân, Quản trị viên |
| `INACTIVE` | Kích hoạt lại | `ACTIVE` | Lễ tân, Quản trị viên |

Khi gửi duyệt lại, lý do từ chối và thông tin người duyệt của lần trước được xóa. Hồ sơ `ACTIVE` vẫn sửa được một số trường cho phép mà không phải duyệt lại.

### 2.3.2. Đơn lớp cần gia sư

![Máy trạng thái đơn lớp cần gia sư](<May_trang_thai_diagram/Máy trạng thái Đơn lớp cần gia sư.png>)

*Hình 2.11. Máy trạng thái đơn lớp cần gia sư*

Đơn lớp cần gia sư là bản ghi nhu cầu học, được tạo khi phụ huynh đăng tin, khi Lễ tân tạo đơn hoặc khi có yêu cầu tư vấn (Bảng 2.14).

*Bảng 2.14. Chuyển trạng thái của đơn lớp cần gia sư*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Đăng tin, tạo đơn hoặc gửi yêu cầu tư vấn | `NEW` | Phụ huynh, Lễ tân, Khách |
| `NEW` | Duyệt và đăng lớp | `OPEN` | Lễ tân, Quản trị viên |
| `NEW`, `OPEN` | Phụ huynh đóng tin hoặc trung tâm hủy | `CANCELLED` | Phụ huynh, Lễ tân, Quản trị viên |
| `OPEN`, `REMATCH` | Trung tâm chọn gia sư hoặc phụ huynh đồng ý đề xuất | `MATCHED` | Lễ tân, Phụ huynh |
| `MATCHED` | Dạy thử thất bại và ghép lại | `REMATCH` | Lễ tân, Quản trị viên |
| `MATCHED`, `REMATCH` | Hủy đơn | `CANCELLED` | Lễ tân, Quản trị viên |

Khi ghép lại, gia sư cũ bị loại khỏi đơn, các ứng viên trước đó bị từ chối được đưa trở lại danh sách. Đơn đã có lớp học chính thức chỉ hủy được trong 7 ngày kể từ ngày bắt đầu chính thức. `CANCELLED` là trạng thái kết thúc.

### 2.3.3. Lớp học

![Máy trạng thái lớp học](<May_trang_thai_diagram/Máy trạng thái - Lớp học.png>)

*Hình 2.12. Máy trạng thái lớp học*

Lớp học được tạo ở trạng thái dạy thử `TRIAL` ngay khi ghép được gia sư (Bảng 2.15).

*Bảng 2.15. Chuyển trạng thái của lớp học*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Ghép lớp | `TRIAL` | Lễ tân, Phụ huynh (đồng ý đề xuất) |
| `TRIAL` | Báo cáo dạy thử thành công hoặc xác nhận ghép thành công | `ACTIVE` | Gia sư, Lễ tân, Quản trị viên |
| `TRIAL` | Báo cáo dạy thử thất bại, bắt buộc kèm lý do | `TRIAL_FAIL` | Gia sư |
| `TRIAL` | Hủy đơn, ghép lại hoặc hủy lớp trực tiếp | `CANCELLED` | Lễ tân, Quản trị viên |
| `ACTIVE` | Hủy đơn hoặc ghép lại trong thời hạn cho phép | `CANCELLED` | Lễ tân, Quản trị viên |
| `ACTIVE` | Lớp ngắn hạn quá ngày kết thúc (tác vụ chạy hằng ngày) | `COMPLETED` | Hệ thống |

Mỗi lớp có tối đa một báo cáo dạy thử, và chỉ báo cáo được khi ca dạy thử đã được thiết lập. Báo cáo thành công chuyển lớp sang `ACTIVE` ngay và khoản phí được tính lại. Báo cáo thất bại đưa lớp vào hàng đợi để Lễ tân xử lý; đơn được ghép lại hoặc hủy, còn lớp giữ trạng thái `TRIAL_FAIL`. Khi lớp dạy thử bị hủy, khoản phí chưa thanh toán bị hủy theo và bài giảng của lớp được ẩn.

### 2.3.4. Đề xuất lớp học

![Máy trạng thái đề xuất lớp học](<May_trang_thai_diagram/Máy trạng thái - Đề xuất lớp học.png>)

*Hình 2.13. Máy trạng thái đề xuất lớp học*

Đề xuất do gia sư gửi trong phòng chat, có hạn phản hồi 7 ngày. Mọi trạng thái khác `PENDING` là trạng thái kết thúc; muốn thay đổi nội dung, gia sư gửi đề xuất mới (Bảng 2.16).

*Bảng 2.16. Chuyển trạng thái của đề xuất lớp học*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Gửi đề xuất | `PENDING` | Gia sư |
| `PENDING` | Đồng ý, khi đủ điều kiện | `ACCEPTED` | Phụ huynh |
| `PENDING` | Từ chối | `REJECTED` | Phụ huynh |
| `PENDING` | Thu hồi, kèm lý do | `CANCELLED` | Gia sư |
| `PENDING` | Quá hạn, gia sư không còn hoạt động, đơn không còn nhận ghép, đề xuất khác của cùng đơn được đồng ý, lịch gia sư bị trùng khi đồng ý, hoặc phòng chat bị vô hiệu | `EXPIRED` | Hệ thống |

Khi đề xuất được đồng ý, hệ thống tạo lớp `TRIAL` và khoản phí nhận lớp, đồng thời mở số điện thoại phụ huynh cho gia sư. Một tác vụ định kỳ đánh dấu hết hiệu lực các đề xuất quá hạn, đề xuất của gia sư không còn hoạt động và của đơn không còn nhận ghép; các trường hợp còn lại được xử lý ngay trong thao tác gây ra chúng.
