# UC-T-05: Quản lý nhật ký buổi học

## Use Case:
Quản lý nhật ký buổi học.

## Actor:
Gia sư (tác nhân chính), Học sinh và Phụ huynh (tác nhân phụ nhận kết quả nhật ký).

## Description:
Cho phép Gia sư tạo, xem, cập nhật và xóa nhật ký cho từng buổi học của học sinh. Gia sư có thể bắt đầu từ menu **Nhật ký buổi học** trong workspace của học sinh hoặc chọn trực tiếp một chip buổi học trên lịch; khi đi từ lịch, hệ thống tự điền ngày và khung giờ để Gia sư chỉ cần bổ sung nội dung giảng dạy và dặn dò.

Sau khi lưu, nhật ký được gắn với đúng lớp, học sinh và buổi học, đồng thời được cung cấp cho Học sinh và Phụ huynh theo quyền truy cập.

## Preconditions:

- Gia sư đã đăng nhập và tài khoản đang hoạt động.
- Gia sư đang phụ trách học sinh và lớp học tương ứng.
- Lớp học có workspace của học sinh để Gia sư truy cập.
- Nếu tạo từ lịch, buổi học được chọn thuộc lịch của lớp và có ngày, giờ hợp lệ.
- Gia sư có quyền quản lý nhật ký của lớp học.

## Postconditions:

- Nhật ký được lưu gắn với đúng học sinh, lớp học và buổi học.
- Nhật ký hiển thị trong menu **Nhật ký buổi học** của workspace học sinh.
- Học sinh và Phụ huynh có thể xem nội dung nhật ký theo quyền được cấp.
- Nếu là cập nhật hoặc xóa, nội dung hiển thị được đồng bộ theo kết quả thao tác.

## Main Flow

1. Gia sư mở workspace của học sinh và chọn menu **Nhật ký buổi học**.
2. Hệ thống hiển thị danh sách nhật ký của học sinh theo thứ tự buổi học gần nhất, cùng nút **Tạo nhật ký**.
3. Gia sư chọn **Tạo nhật ký**.
4. Hệ thống hiển thị biểu mẫu gồm thông tin buổi học và nội dung nhật ký:
   - Ngày học.
   - Thời gian bắt đầu và kết thúc.
   - Nội dung đã học.
   - Dặn dò / bài tập sau buổi học.
5. Gia sư chọn đúng lớp và nhập ngày, thời gian của buổi học; hệ thống kiểm tra thông tin thuộc workspace của học sinh.
6. Gia sư nhập nội dung đã học và dặn dò.
7. Gia sư chọn **Lưu nhật ký**.
8. Hệ thống kiểm tra dữ liệu bắt buộc và xác nhận buổi học hợp lệ.
9. Hệ thống lưu nhật ký, hiển thị nhật ký trong danh sách và thông báo **"Đã lưu nhật ký buổi học."**
10. Hệ thống cung cấp nhật ký cho Học sinh và Phụ huynh có quyền xem.

## Alternative Flow

### A1. Tạo nhật ký từ chip buổi học trên lịch

1. Gia sư mở lịch học của lớp hoặc workspace học sinh.
2. Gia sư chọn chip của buổi học cần ghi nhật ký.
3. Hệ thống mở biểu mẫu **Nhật ký buổi học** và tự điền lớp, học sinh, ngày, thời gian bắt đầu và thời gian kết thúc từ chip đã chọn.
4. Gia sư kiểm tra thông tin được điền sẵn, bổ sung **Nội dung đã học** và **Dặn dò / bài tập sau buổi học**.
5. Gia sư chọn **Lưu nhật ký**; hệ thống tiếp tục từ bước 8 của luồng chính.

### A2. Xem chi tiết nhật ký

1. Gia sư chọn một nhật ký trong danh sách.
2. Hệ thống hiển thị đầy đủ thông tin buổi học, nội dung đã học và dặn dò.
3. Gia sư đóng màn hình chi tiết hoặc chọn **Chỉnh sửa**.

### A3. Cập nhật nhật ký

1. Gia sư mở một nhật ký đã có và chọn **Chỉnh sửa**.
2. Gia sư thay đổi nội dung đã học hoặc dặn dò; thông tin lớp, học sinh và thời gian của buổi học được giữ nguyên, trừ khi hệ thống cho phép điều chỉnh theo nghiệp vụ lịch học.
3. Gia sư chọn **Lưu thay đổi**.
4. Hệ thống cập nhật nhật ký và hiển thị thông báo **"Đã cập nhật nhật ký buổi học."**

### A4. Xóa nhật ký

1. Gia sư mở nhật ký và chọn **Xóa**.
2. Hệ thống yêu cầu xác nhận vì thao tác sẽ làm nhật ký không còn hiển thị cho Học sinh và Phụ huynh.
3. Gia sư xác nhận xóa.
4. Hệ thống xóa nhật ký, cập nhật danh sách và hiển thị thông báo **"Đã xóa nhật ký buổi học."**

## Exception

### E1. Thiếu hoặc sai dữ liệu bắt buộc

1. Gia sư chưa nhập nội dung đã học, dặn dò hoặc thông tin ngày giờ không hợp lệ.
2. Hệ thống đánh dấu trường cần bổ sung và thông báo **"Vui lòng kiểm tra và bổ sung thông tin nhật ký buổi học."**
3. Gia sư chỉnh sửa dữ liệu và thực hiện lại thao tác lưu.

### E2. Buổi học không thuộc workspace hoặc không còn khả dụng

1. Hệ thống phát hiện lớp, học sinh hoặc buổi học được chọn không thuộc quyền quản lý của Gia sư, hoặc buổi học đã bị hủy/đổi lịch.
2. Hệ thống không cho lưu nhật ký và thông báo **"Buổi học không còn khả dụng để ghi nhật ký."**
3. Gia sư quay lại lịch hoặc chọn buổi học khác.

### E3. Nhật ký đã tồn tại cho cùng buổi học

1. Hệ thống phát hiện buổi học đã có nhật ký.
2. Hệ thống không tạo bản ghi trùng và hiển thị lựa chọn **Xem nhật ký** hoặc **Chỉnh sửa nhật ký**.
3. Gia sư chọn hướng xử lý phù hợp.

### E4. Lỗi kết nối hoặc phiên đăng nhập hết hạn

1. Hệ thống không thể tải hoặc lưu nhật ký.
2. Hệ thống thông báo thao tác chưa hoàn tất, giữ lại nội dung Gia sư đã nhập nếu có và cho phép **Thử lại** hoặc đăng nhập lại.
3. Nhật ký chỉ được xem là đã lưu sau khi hệ thống hiển thị thông báo thành công.
