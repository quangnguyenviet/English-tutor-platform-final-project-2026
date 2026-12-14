# UC-T-06: Gia sư soạn và giao quiz cho học sinh

## Use Case:
Gia sư soạn và giao quiz cho học sinh.

## Actor:
Gia sư (tác nhân chính), Trợ lý AI (tác nhân phụ, tùy chọn).

## Description:
Gia sư tạo một bài quiz trắc nghiệm gắn với bài giảng của lớp, có thể tự nhập câu hỏi, nhập bộ câu hỏi từ tệp JSON hoặc nhờ Trợ lý AI đề xuất nội dung. Gia sư kiểm tra, chỉnh sửa và lưu quiz; khi hoàn tất, gia sư giao quiz cho học sinh để học sinh nhận và làm bài.

## Preconditions:

- Gia sư đã đăng nhập và tài khoản đang hoạt động.
- Gia sư đang phụ trách lớp học có học sinh.
- Lớp học có bài giảng để gắn quiz.
- Gia sư có quyền quản lý bài giảng và quiz của lớp.
- Nếu sử dụng Trợ lý AI, hệ thống có thể truy cập dịch vụ AI.

## Postconditions:

- Quiz được gắn với bài giảng của lớp và có ít nhất một câu hỏi hợp lệ.
- Quiz được lưu ở trạng thái **Bản nháp** nếu gia sư chưa giao.
- Quiz chuyển sang trạng thái **Đã giao** khi gia sư xác nhận giao bài.
- Học sinh nhận được thông báo có bài quiz mới.

## Main Flow

1. Gia sư mở một bài giảng thuộc lớp đang phụ trách và chọn **Soạn Quiz**.
2. Hệ thống hiển thị màn hình soạn quiz gồm tiêu đề, danh sách câu hỏi và khu vực xem trước nội dung.
3. Gia sư nhập tiêu đề quiz và tạo câu hỏi trắc nghiệm với bốn phương án A, B, C, D.
4. Gia sư chọn đáp án đúng; có thể bổ sung lời giải thích, trình độ CEFR và kỹ năng liên quan cho từng câu.
5. Gia sư kiểm tra, sắp xếp và chỉnh sửa các câu hỏi trên màn hình soạn quiz.
6. Gia sư có thể sử dụng Trợ lý AI để yêu cầu tạo câu hỏi mới hoặc chỉnh sửa câu hỏi theo chủ đề, trình độ và kỹ năng của học sinh.
7. Hệ thống hiển thị nội dung AI đề xuất để gia sư xem xét; gia sư tự quyết định giữ, sửa hoặc loại bỏ nội dung trước khi lưu.
8. Gia sư chọn **Lưu nháp** nếu muốn hoàn thiện quiz sau. Hệ thống lưu quiz ở trạng thái **Bản nháp**.
9. Khi quiz đã đủ nội dung, gia sư chọn **Giao bài**.
10. Hệ thống kiểm tra tiêu đề, số lượng câu hỏi, nội dung câu hỏi, bốn phương án và đáp án đúng.
11. Hệ thống hiển thị thông tin xác nhận để gia sư kiểm tra lại quiz và học sinh nhận bài.
12. Gia sư xác nhận giao bài. Hệ thống chuyển quiz sang trạng thái **Đã giao**, gửi thông báo cho học sinh và hiển thị kết quả giao bài thành công.

## Alternative Flow

### A1. Lưu quiz để hoàn thiện sau

- **Rẽ nhánh từ:** Bước 5 hoặc 8 (thay vì tiếp tục soạn và chọn **Giao bài** ở bước 9, Gia sư chọn lưu tạm).

1. Gia sư chọn **Lưu nháp** thay vì **Giao bài**.
2. Hệ thống lưu nội dung hiện tại ở trạng thái **Bản nháp**.
3. Gia sư có thể mở lại quiz, bổ sung hoặc chỉnh sửa câu hỏi rồi giao bài sau.

**Quay về:** Bước 5 của luồng chính (Gia sư tiếp tục kiểm tra, chỉnh sửa câu hỏi) khi mở lại quiz; từ đó có thể tiếp tục đến bước 9–12.

### A2. Nhập câu hỏi từ JSON

- **Rẽ nhánh từ:** Bước 3 (thay vì tự nhập từng câu hỏi, Gia sư chọn nhập hàng loạt từ tệp).

1. Gia sư chọn **Nhập từ JSON** trên màn hình soạn quiz.
2. Gia sư dán nội dung JSON hoặc chọn tệp JSON/TXT từ máy tính.
3. Hệ thống kiểm tra cấu trúc, các trường bắt buộc và các câu hỏi hợp lệ.
4. Gia sư chọn thêm câu hỏi vào cuối hoặc thay thế các câu hiện có, sau đó kiểm tra lại trước khi lưu hoặc giao.

**Quay về:** Bước 5 của luồng chính (Gia sư kiểm tra, sắp xếp và chỉnh sửa các câu hỏi vừa nhập), tiếp tục đến bước 8 hoặc 9.

### A3. Gia sư hủy thao tác

- **Rẽ nhánh từ:** Bước 9 hoặc bước 11 (tại màn hình xác nhận trước khi lưu/giao, Gia sư chọn không tiếp tục).

1. Gia sư đóng màn hình xác nhận hoặc chọn **Hủy** trước khi lưu/giao.
2. Hệ thống không thay đổi trạng thái quiz.
3. Gia sư tiếp tục chỉnh sửa hoặc rời màn hình theo nhu cầu.

**Quay về:** Bước 5 của luồng chính (Gia sư tiếp tục soạn quiz) hoặc kết thúc use case nếu Gia sư rời màn hình.

## Exception

### E1. Quiz chưa đủ điều kiện giao

- **Rẽ nhánh từ:** Bước 10 (khi hệ thống kiểm tra tiêu đề, câu hỏi, phương án và đáp án sau khi Gia sư chọn **Giao bài** ở bước 9).

1. Hệ thống phát hiện tiêu đề bị bỏ trống, chưa có câu hỏi hoặc câu hỏi còn thiếu nội dung, phương án hay đáp án đúng.
2. Hệ thống đánh dấu phần chưa hợp lệ và hướng dẫn gia sư bổ sung.
3. Gia sư chỉnh sửa quiz và thực hiện lại thao tác **Giao bài**.

**Quay về:** Bước 5 của luồng chính (Gia sư chỉnh sửa câu hỏi), sau đó tiếp tục bước 9.

### E2. Trợ lý AI không phản hồi hoặc mất kết nối

- **Rẽ nhánh từ:** Bước 6 (khi Gia sư gửi yêu cầu cho Trợ lý AI).

1. Gia sư gửi yêu cầu tạo hoặc chỉnh sửa câu hỏi cho Trợ lý AI.
2. Nếu AI không phản hồi, hệ thống thông báo lỗi và cho phép gia sư chọn **Thử lại**.
3. Các câu hỏi đã có trên màn hình soạn quiz không bị mất; gia sư có thể tiếp tục soạn thủ công.

**Quay về:** Bước 5 của luồng chính (Gia sư tiếp tục soạn thủ công) hoặc thử lại bước 6.

### E3. Dữ liệu nhập từ JSON không hợp lệ

- **Rẽ nhánh từ:** Bước 3 của luồng A2 (khi hệ thống kiểm tra cấu trúc JSON sau khi Gia sư dán hoặc chọn tệp ở bước 2 của A2).

1. Hệ thống phát hiện tệp không đúng định dạng, JSON không hợp lệ hoặc câu hỏi thiếu trường bắt buộc.
2. Hệ thống thông báo phần dữ liệu lỗi và chỉ cho phép nhập các câu hợp lệ, nếu có.
3. Gia sư chọn tệp khác hoặc sửa nội dung rồi thực hiện lại thao tác nhập.

**Quay về:** Bước 2 của luồng A2 (Gia sư chọn lại tệp hoặc nội dung JSON), sau đó tiếp tục bước 3 của A2.

### E4. Quiz không còn khả dụng khi gia sư thao tác

- **Rẽ nhánh từ:** Bất kỳ bước nào từ bước 1 đến bước 12 của luồng chính, hoặc trong các luồng A1–A3, tại thời điểm Gia sư thực hiện thao tác trên quiz.

1. Hệ thống phát hiện quiz đã bị thu hồi, đã được thay đổi bởi thao tác khác hoặc gia sư không còn quyền quản lý.
2. Hệ thống từ chối thao tác, giữ nguyên dữ liệu hiện tại và hiển thị thông báo phù hợp.
3. Gia sư quay lại danh sách quiz hoặc tải lại thông tin trước khi tiếp tục.

**Quay về:** Bước 1 của luồng chính (Gia sư mở lại bài giảng/quiz từ danh sách) hoặc kết thúc use case nếu không còn quyền truy cập.
