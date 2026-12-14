# UC-T-04: Quản lý bài giảng

## Use Case:
Quản lý bài giảng của lớp học.

## Actor:
Gia sư (tác nhân chính), Học sinh và Phụ huynh (tác nhân phụ xem nội dung được công khai).

## Description:
Cho phép Gia sư tạo và quản lý các bài giảng gắn với lớp học. Mỗi bài giảng có tiêu đề, tài liệu học tập và có thể liên kết với quiz ôn tập; Gia sư có thể công khai, ẩn, chỉnh sửa hoặc xóa bài giảng theo nhu cầu giảng dạy.

Bài giảng là nội dung học tập của lớp, không gắn cố định với một ngày hoặc khung giờ cụ thể. Việc ghi nhận nội dung đã dạy theo từng buổi được thực hiện trong nhật ký buổi học.

## Preconditions:

- Gia sư đã đăng nhập và tài khoản đang hoạt động.
- Gia sư đang phụ trách lớp học có học sinh.
- Lớp học đang ở trạng thái cho phép giảng dạy.
- Gia sư có quyền quản lý nội dung của lớp học.
- Nếu đính kèm tài liệu, tệp thuộc định dạng được hệ thống hỗ trợ.

## Postconditions:

- Bài giảng được tạo hoặc cập nhật và gắn với đúng lớp học.
- Tài liệu học tập được lưu và hiển thị trong bài giảng nếu tải lên thành công.
- Bài giảng có trạng thái **Đang công khai** hoặc **Đang ẩn** theo lựa chọn của Gia sư.
- Học sinh và Phụ huynh chỉ nhìn thấy bài giảng đang công khai.
- Quiz được tạo từ bài giảng nếu Gia sư chọn chức năng soạn quiz.

## Main Flow

1. Gia sư mở workspace của lớp học và chọn menu **Bài giảng**.
2. Hệ thống hiển thị danh sách bài giảng của lớp theo thứ tự bài giảng mới nhất hoặc thứ tự đã được thiết lập.
3. Gia sư chọn **Tạo bài giảng**.
4. Hệ thống hiển thị biểu mẫu gồm tiêu đề bài giảng và khu vực quản lý tài liệu học tập.
5. Gia sư nhập tiêu đề bài giảng.
6. Gia sư chọn **Lưu bài giảng**.
7. Hệ thống tạo bài giảng và hiển thị trang chi tiết bài giảng.
8. Gia sư chọn **Đính kèm tài liệu**, chọn một hoặc nhiều tệp phù hợp và xác nhận tải lên.
9. Hệ thống kiểm tra tệp, lưu tài liệu và hiển thị danh sách tài liệu trong bài giảng.
10. Gia sư kiểm tra nội dung, sau đó chọn **Công khai bài giảng**.
11. Hệ thống chuyển bài giảng sang trạng thái **Đang công khai** và cho phép Học sinh, Phụ huynh xem bài giảng.

## Alternative Flow

### A1. Tạo bài giảng chưa công khai

- **Rẽ nhánh từ:** Bước 6 (thay vì chọn **Lưu bài giảng** để lưu như bình thường, Gia sư muốn giữ bài giảng ở trạng thái ẩn).

1. Tại bước 6, Gia sư chọn **Lưu bản nháp** (hoặc xác nhận giữ bài giảng ở trạng thái **Đang ẩn**) thay vì công khai ngay.
2. Hệ thống lưu bài giảng và chỉ hiển thị bài giảng cho Gia sư.
3. Gia sư có thể tiếp tục đính kèm, chỉnh sửa tài liệu như các bước 8–9 của luồng chính.
4. Khi nội dung hoàn tất, Gia sư chọn **Công khai bài giảng**.

**Quay về:** Bước 10 của luồng chính, tiếp tục đến bước 11 (công khai bài giảng).

### A2. Chỉnh sửa bài giảng

- **Rẽ nhánh từ:** Bước 2 (tại danh sách bài giảng, Gia sư chọn một bài giảng đã có để sửa thay vì tạo mới ở bước 3).

1. Gia sư chọn một bài giảng trong danh sách và nhấp **Chỉnh sửa**.
2. Gia sư thay đổi tiêu đề, thêm hoặc gỡ tài liệu học tập (tương ứng bước 5 và bước 8 của luồng chính).
3. Gia sư chọn **Lưu thay đổi**.
4. Hệ thống cập nhật bài giảng và giữ nguyên trạng thái công khai hoặc ẩn hiện tại.

**Quay về:** Bước 2 của luồng chính (danh sách bài giảng đã cập nhật).

### A3. Ẩn hoặc công khai lại bài giảng

- **Rẽ nhánh từ:** Bước 11 (sau khi bài giảng đã **Đang công khai**, Gia sư quay lại và chọn ẩn thay vì giữ nguyên).

1. Gia sư mở một bài giảng đang công khai và chọn **Ẩn bài giảng**.
2. Hệ thống yêu cầu xác nhận việc ẩn nội dung.
3. Gia sư xác nhận; hệ thống không còn hiển thị bài giảng cho Học sinh và Phụ huynh nhưng vẫn giữ dữ liệu cho Gia sư.
4. Gia sư có thể chọn **Công khai lại** để cho phép xem lại bài giảng.

**Quay về:** Bước 11 của luồng chính (bài giảng trở lại trạng thái **Đang công khai**) hoặc Bước 2 (danh sách bài giảng) nếu Gia sư không công khai lại ngay.

### A4. Soạn quiz từ bài giảng

- **Rẽ nhánh từ:** Bước 7 (sau khi hệ thống tạo bài giảng và hiển thị trang chi tiết; có thể thực hiện bất kỳ lúc nào trong khoảng bước 7–11).

1. Tại trang chi tiết bài giảng, Gia sư chọn **Soạn quiz**.
2. Hệ thống chuyển Gia sư đến chức năng soạn và giao quiz (tham chiếu use case soạn quiz riêng).
3. Sau khi quiz được lưu, quiz hiển thị trong danh sách nội dung liên quan của bài giảng.

**Quay về:** Bước 8 của luồng chính (Gia sư tiếp tục đính kèm tài liệu hoặc công khai bài giảng như bình thường).

### A5. Xóa bài giảng

- **Rẽ nhánh từ:** Bước 2 (tại danh sách bài giảng, Gia sư chọn xóa một bài giảng thay vì tạo mới hoặc mở chi tiết).

1. Gia sư chọn **Xóa bài giảng** đối với bài giảng không còn sử dụng.
2. Hệ thống hiển thị cảnh báo rằng tài liệu và nội dung quiz gắn với bài giảng cũng có thể không còn truy cập từ bài giảng.
3. Gia sư xác nhận xóa.
4. Hệ thống xóa bài giảng khỏi danh sách và không cho Học sinh, Phụ huynh tiếp tục truy cập bài giảng đó.

**Quay về:** Bước 2 của luồng chính (danh sách bài giảng đã cập nhật, không còn bài giảng vừa xóa).

## Exception

### E1. Tiêu đề bài giảng không hợp lệ

- **Rẽ nhánh từ:** Bước 6 (khi Gia sư chọn **Lưu bài giảng**) hoặc bước tương đương trong A2 (**Lưu thay đổi**).

1. Gia sư bỏ trống tiêu đề hoặc nhập nội dung không đáp ứng yêu cầu.
2. Hệ thống đánh dấu trường lỗi và thông báo **"Vui lòng nhập tiêu đề bài giảng hợp lệ."**
3. Gia sư bổ sung hoặc chỉnh sửa tiêu đề rồi thực hiện lại thao tác lưu.

**Quay về:** Bước 5 của luồng chính (Gia sư nhập lại tiêu đề), sau đó tiếp tục bước 6.

### E2. Tài liệu không hợp lệ hoặc vượt giới hạn lưu trữ

- **Rẽ nhánh từ:** Bước 9 (khi hệ thống kiểm tra tệp vừa tải lên ở bước 8).

1. Hệ thống phát hiện tệp không được hỗ trợ, vượt dung lượng cho phép hoặc vượt dung lượng lưu trữ của Gia sư.
2. Hệ thống không lưu tệp lỗi và thông báo lý do.
3. Gia sư chọn tệp khác, giảm dung lượng hoặc giải phóng dung lượng trước khi thử lại.

**Quay về:** Bước 8 của luồng chính (Gia sư chọn lại tệp đính kèm), sau đó tiếp tục bước 9.

### E3. Bài giảng không còn khả dụng khi thao tác

- **Rẽ nhánh từ:** Bất kỳ bước nào từ bước 3 đến bước 11, hoặc trong các luồng A1–A5, tại thời điểm Gia sư thực hiện một thao tác trên bài giảng/lớp học.

1. Hệ thống phát hiện lớp học đã kết thúc, bài giảng đã bị xóa hoặc Gia sư không còn quyền quản lý lớp.
2. Hệ thống từ chối thao tác và thông báo **"Bài giảng không còn khả dụng hoặc bạn không có quyền thực hiện thao tác này."**
3. Gia sư quay lại danh sách lớp hoặc tải lại dữ liệu.

**Quay về:** Bước 1 của luồng chính (Gia sư mở lại workspace lớp học) hoặc kết thúc use case nếu không còn quyền truy cập.

### E4. Lỗi kết nối hoặc phiên đăng nhập hết hạn

- **Rẽ nhánh từ:** Bước 2, 6, 7 hoặc 9 của luồng chính, hoặc bước tương ứng trong các luồng A1–A5 (các thời điểm hệ thống tải, lưu bài giảng hoặc tải tài liệu).

1. Hệ thống không thể tải, lưu bài giảng hoặc tải tài liệu.
2. Hệ thống thông báo thao tác chưa hoàn tất, giữ lại dữ liệu đã nhập nếu có và cho phép **Thử lại**.
3. Nếu phiên đăng nhập hết hạn, Gia sư đăng nhập lại trước khi tiếp tục.

**Quay về:** Bước mà thao tác bị gián đoạn trong luồng chính (ví dụ bước 2, 6, 7 hoặc 9), tiếp tục từ đó sau khi **Thử lại** thành công.
