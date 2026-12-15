## 2.2. Biểu đồ use case

### 2.2.1. Biểu đồ use case tổng quát

Hình 2.1 thể hiện các tác nhân và nhóm chức năng chính của hệ thống. Tác nhân *thành viên* là tác nhân tổng quát của mọi người dùng có tài khoản; *nhân viên* tổng quát cho nhân viên hỗ trợ và kế toán; quản trị viên kế thừa quyền của cả nhân viên hỗ trợ và kế toán.

![Biểu đồ use case tổng quát](<UC_Diagram/UC tong quan - EnglishPath.png>)

*Hình 2.1. Biểu đồ use case tổng quát*

Bảng 2.6 mô tả chi tiết các chức năng theo từng đối tượng.

*Bảng 2.6. Mô tả các chức năng của hệ thống*

| STT | Đối tượng | Tên chức năng | Mô tả |
| --- | --- | --- | --- |
| 1 | Thành viên | Đăng nhập | Xác thực người dùng và mở cổng theo vai trò |
| 2 | Thành viên | Đổi mật khẩu | Thay mật khẩu của tài khoản đang đăng nhập |
| 3 | Khách | Đăng ký làm gia sư | Tạo tài khoản gia sư để bắt đầu hoàn thiện hồ sơ |
| 4 | Khách, phụ huynh | Tìm kiếm và xem hồ sơ gia sư | Tra cứu gia sư đang hoạt động và xem thông tin chi tiết |
| 5 | Khách, phụ huynh | Gửi yêu cầu tư vấn | Để lại họ tên, số điện thoại để trung tâm liên hệ tư vấn tìm gia sư |
| 6 | Phụ huynh | Đăng tin tìm gia sư | Nhập nhu cầu học của con để trung tâm duyệt và đăng |
| 7 | Phụ huynh | Phản hồi đề xuất lớp học | Đồng ý hoặc từ chối đề xuất do gia sư gửi |
| 8 | Phụ huynh, gia sư | Nhắn tin trao đổi lớp học | Trao đổi trên nền tảng về nhu cầu, học phí, lịch học |
| 9 | Gia sư | Thiết lập hồ sơ gia sư | Khai thông tin, bằng cấp, học phí và gửi duyệt |
| 10 | Gia sư | Ứng tuyển lớp cần gia sư | Xem các lớp đang tuyển, gửi hoặc hủy đơn ứng tuyển |
| 11 | Gia sư | Gửi đề xuất lớp học | Đề xuất học sinh, lịch học, học phí cho phụ huynh |
| 12 | Gia sư | Thanh toán phí nhận lớp | Xem khoản phí và thanh toán bằng mã QR |
| 13 | Gia sư | Quản lý lịch dạy và dạy thử | Thiết lập ca dạy thử, báo cáo kết quả, chốt lịch cố định |
| 14 | Gia sư | Quản lý bài giảng và nhật ký buổi học | Quản lý bài giảng, tài liệu và ghi nội dung đã dạy |
| 15 | Gia sư | Soạn và giao quiz | Soạn quiz thủ công, nhập từ JSON hoặc có trợ lý AI, rồi giao cho học sinh |
| 16 | Học sinh | Xem lịch học và bài giảng | Xem lịch, bài giảng, tài liệu của lớp |
| 17 | Học sinh | Làm quiz | Trả lời câu hỏi, nộp bài và xem kết quả |
| 18 | Học sinh | Ôn tập ngắt quãng câu hỏi đã lưu | Ôn lại các câu hỏi đã lưu|
| 19 | Nhân viên | Theo dõi khoản phí nhận lớp | Tra cứu trạng thái các khoản phí |
| 20 | Nhân viên hỗ trợ | Quản lý lớp cần gia sư | Tạo, duyệt, đăng, hủy lớp và chọn gia sư |
| 21 | Nhân viên hỗ trợ | Duyệt và quản lý hồ sơ gia sư | Duyệt hoặc từ chối hồ sơ, quản lý trạng thái gia sư |
| 22 | Nhân viên hỗ trợ | Xử lý dạy thử thất bại | Thực hiện lựa chọn ghép lại hoặc hủy của phụ huynh |
| 23 | Nhân viên hỗ trợ | Giám sát hội thoại | Xem, nhận phụ trách và nhắn tin trong phòng chat |
| 24 | Kế toán | Xử lý giao dịch PayOS bất thường | Đối chiếu và gắn thủ công giao dịch không khớp |
| 25 | Quản trị viên | Quản lý nhân sự | Thêm nhân sự, thay đổi trạng thái tài khoản |
| 26 | Quản trị viên | Cấu hình tỷ lệ phí nhận lớp | Thiết lập tỷ lệ phí theo loại lớp |
| 27 | Nhân viên hỗ trợ, quản trị viên | Tiếp nhận và giải quyết khiếu nại | Lập đơn hủy lớp hoặc ghép lại gia sư, xác minh tình huống, xử lý đơn |
| 28 | Kế toán, quản trị viên | Chuyển khoản theo khiếu nại | Chuyển các khoản phát sinh, nộp biên lai hoặc trả lại khi sai thông tin |

Các mục 2.2.2 đến 2.2.10 trình bày chín use case đặc trưng. Mỗi mục gồm biểu đồ use case phân rã, mô tả biểu đồ và kịch bản.
