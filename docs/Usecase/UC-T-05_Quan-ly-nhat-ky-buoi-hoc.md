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

- **Rẽ nhánh từ:** Bước 1 (thay vì mở menu **Nhật ký buổi học** trong workspace, Gia sư bắt đầu từ lịch học).

1. Gia sư mở lịch học của lớp hoặc workspace học sinh.
2. Gia sư chọn chip của buổi học cần ghi nhật ký.
3. Hệ thống mở biểu mẫu **Nhật ký buổi học** và tự điền lớp, học sinh, ngày, thời gian bắt đầu và thời gian kết thúc từ chip đã chọn (thay cho bước 3–5 của luồng chính).
4. Gia sư kiểm tra thông tin được điền sẵn, bổ sung **Nội dung đã học** và **Dặn dò / bài tập sau buổi học** (tương ứng bước 6 của luồng chính).
5. Gia sư chọn **Lưu nhật ký**.

**Quay về:** Bước 7 của luồng chính (hệ thống tiếp tục kiểm tra dữ liệu ở bước 8 và lưu nhật ký ở bước 9–10).

### A2. Xem chi tiết nhật ký

- **Rẽ nhánh từ:** Bước 2 (tại danh sách nhật ký, Gia sư chọn xem một nhật ký đã có thay vì tạo mới ở bước 3).

1. Gia sư chọn một nhật ký trong danh sách.
2. Hệ thống hiển thị đầy đủ thông tin buổi học, nội dung đã học và dặn dò.
3. Gia sư đóng màn hình chi tiết hoặc chọn **Chỉnh sửa**.

**Quay về:** Bước 2 của luồng chính nếu Gia sư đóng màn hình chi tiết; hoặc sang luồng A3 nếu Gia sư chọn **Chỉnh sửa**.

### A3. Cập nhật nhật ký

- **Rẽ nhánh từ:** Bước 2 của luồng chính hoặc bước 3 của A2 (Gia sư chọn **Chỉnh sửa** trên một nhật ký đã có).

1. Gia sư mở một nhật ký đã có và chọn **Chỉnh sửa**.
2. Gia sư thay đổi nội dung đã học hoặc dặn dò; thông tin lớp, học sinh và thời gian của buổi học được giữ nguyên, trừ khi hệ thống cho phép điều chỉnh theo nghiệp vụ lịch học (tương ứng bước 6 của luồng chính).
3. Gia sư chọn **Lưu thay đổi**.
4. Hệ thống cập nhật nhật ký và hiển thị thông báo **"Đã cập nhật nhật ký buổi học."**

**Quay về:** Bước 2 của luồng chính (danh sách nhật ký đã cập nhật).

### A4. Xóa nhật ký

- **Rẽ nhánh từ:** Bước 2 của luồng chính (tại danh sách hoặc màn hình chi tiết nhật ký, Gia sư chọn xóa thay vì chỉnh sửa).

1. Gia sư mở nhật ký và chọn **Xóa**.
2. Hệ thống yêu cầu xác nhận vì thao tác sẽ làm nhật ký không còn hiển thị cho Học sinh và Phụ huynh.
3. Gia sư xác nhận xóa.
4. Hệ thống xóa nhật ký, cập nhật danh sách và hiển thị thông báo **"Đã xóa nhật ký buổi học."**

**Quay về:** Bước 2 của luồng chính (danh sách nhật ký đã cập nhật, không còn nhật ký vừa xóa).

## Exception

### E1. Thiếu hoặc sai dữ liệu bắt buộc

- **Rẽ nhánh từ:** Bước 8 (khi hệ thống kiểm tra dữ liệu bắt buộc sau khi Gia sư chọn **Lưu nhật ký** ở bước 7), hoặc bước tương đương trong A1 và A3.

1. Gia sư chưa nhập nội dung đã học, dặn dò hoặc thông tin ngày giờ không hợp lệ.
2. Hệ thống đánh dấu trường cần bổ sung và thông báo **"Vui lòng kiểm tra và bổ sung thông tin nhật ký buổi học."**
3. Gia sư chỉnh sửa dữ liệu và thực hiện lại thao tác lưu.

**Quay về:** Bước 5 hoặc bước 6 của luồng chính (Gia sư bổ sung lại thông tin), sau đó tiếp tục bước 7.

### E2. Buổi học không thuộc workspace hoặc không còn khả dụng

- **Rẽ nhánh từ:** Bước 5 (khi hệ thống kiểm tra thông tin buổi học thuộc workspace của học sinh) hoặc bước 8.

1. Hệ thống phát hiện lớp, học sinh hoặc buổi học được chọn không thuộc quyền quản lý của Gia sư, hoặc buổi học đã bị hủy/đổi lịch.
2. Hệ thống không cho lưu nhật ký và thông báo **"Buổi học không còn khả dụng để ghi nhật ký."**
3. Gia sư quay lại lịch hoặc chọn buổi học khác.

**Quay về:** Bước 1 của luồng chính (Gia sư chọn lại buổi học hoặc workspace khác).

### E3. Nhật ký đã tồn tại cho cùng buổi học

- **Rẽ nhánh từ:** Bước 8 (khi hệ thống kiểm tra buổi học trước khi lưu) hoặc bước 3 của A1.

1. Hệ thống phát hiện buổi học đã có nhật ký.
2. Hệ thống không tạo bản ghi trùng và hiển thị lựa chọn **Xem nhật ký** hoặc **Chỉnh sửa nhật ký**.
3. Gia sư chọn hướng xử lý phù hợp.

**Quay về:** Luồng A2 (Xem chi tiết nhật ký) hoặc luồng A3 (Cập nhật nhật ký), tùy lựa chọn của Gia sư.

### E4. Lỗi kết nối hoặc phiên đăng nhập hết hạn

- **Rẽ nhánh từ:** Bước 2, 7 hoặc 9 của luồng chính, hoặc bước tương ứng trong A1, A3, A4 (các thời điểm hệ thống tải hoặc lưu nhật ký).

1. Hệ thống không thể tải hoặc lưu nhật ký.
2. Hệ thống thông báo thao tác chưa hoàn tất, giữ lại nội dung Gia sư đã nhập nếu có và cho phép **Thử lại** hoặc đăng nhập lại.
3. Nhật ký chỉ được xem là đã lưu sau khi hệ thống hiển thị thông báo thành công.

**Quay về:** Bước mà thao tác bị gián đoạn trong luồng chính (ví dụ bước 2, 7 hoặc 9), tiếp tục từ đó sau khi **Thử lại** thành công.
