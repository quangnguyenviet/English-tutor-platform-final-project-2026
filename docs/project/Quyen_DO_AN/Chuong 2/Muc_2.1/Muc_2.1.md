## 2.1. Yêu cầu chi tiết hệ thống

### 2.1.1. Mô tả hệ thống

EnglishPath là nền tảng Web phục vụ một trung tâm gia sư tiếng Anh 1-1. Hệ thống gồm hai mảng nghiệp vụ dùng chung một nguồn dữ liệu:

- **Vận hành:** quản lý hồ sơ gia sư, tiếp nhận nhu cầu của phụ huynh, ghép lớp, dạy thử, chốt lịch học, thu phí nhận lớp và theo dõi trạng thái từng lớp.
- **Giảng dạy:** quản lý bài giảng, tài liệu và nhật ký buổi học; soạn và giao quiz có trợ lý AI; cập nhật điểm Elo để trò chơi hóa kết quả luyện tập; ôn tập các câu hỏi đã lưu bằng phương pháp ngắt quãng.

Người dùng truy cập hệ thống bằng trình duyệt. Giao diện Web gọi API của Backend; Backend xử lý nghiệp vụ, phân quyền và lưu dữ liệu. Dịch vụ AI được tách riêng, chỉ sinh nội dung quiz theo yêu cầu của Backend. Dữ liệu nghiệp vụ lưu trong PostgreSQL, tệp lưu trong MinIO, nội dung tin nhắn do Rocket.Chat đảm nhận. Bên ngoài, hệ thống kết nối với Google để đăng nhập, PayOS để thanh toán và dịch vụ mô hình ngôn ngữ lớn để sinh câu hỏi. Kiến trúc và lý do lựa chọn các thành phần này được trình bày ở Chương 3.

### 2.1.2. Xác định tác nhân

Hệ thống có bảy tác nhân (Bảng 2.1). Trừ Khách, mỗi tác nhân tương ứng với một vai trò tài khoản dùng để phân quyền.

*Bảng 2.1. Các tác nhân của hệ thống*

| STT | Tác nhân | Cách truy cập | Trách nhiệm chính trong hệ thống |
| --- | --- | --- | --- |
| 1 | Khách | Không đăng nhập | Xem trang giới thiệu, tìm và xem hồ sơ gia sư, gửi yêu cầu tư vấn, đăng ký làm gia sư |
| 2 | Phụ huynh | Đăng nhập bằng Google | Hoàn thiện hồ sơ, đăng tin tìm gia sư, nhắn tin với gia sư, đồng ý hoặc từ chối đề xuất lớp học |
| 3 | Gia sư | Tài khoản gia sư | Thiết lập hồ sơ, ứng tuyển lớp, gửi đề xuất, dạy thử và chốt lịch, quản lý bài giảng và nhật ký, soạn quiz, thanh toán phí nhận lớp |
| 4 | Học sinh | Tài khoản được tạo khi có lớp | Xem lịch học, bài giảng và tài liệu, làm quiz, xem điểm Elo, ôn tập |
| 5 | Lễ tân | Tài khoản nhân sự | Duyệt hồ sơ gia sư, tạo và duyệt đơn lớp cần gia sư, ghép lớp, xử lý dạy thử thất bại, giám sát hội thoại |
| 6 | Kế toán | Tài khoản nhân sự | Theo dõi khoản phí nhận lớp, xử lý giao dịch thanh toán bất thường |
| 7 | Quản trị viên | Tài khoản nhân sự | Thực hiện các nghiệp vụ của Lễ tân và Kế toán, quản lý nhân sự, cấu hình tỷ lệ phí |

### 2.1.3. Quy trình nghiệp vụ tổng thể

Quy trình tổng thể đi từ lúc gia sư và phụ huynh tham gia hệ thống đến khi lớp học được giảng dạy chính thức, gồm năm giai đoạn (Bảng 2.2).

*Bảng 2.2. Các giai đoạn của quy trình nghiệp vụ tổng thể*

| Giai đoạn | Nội dung | Tác nhân | Kết quả |
| --- | --- | --- | --- |
| 1. Chuẩn bị nguồn gia sư | Gia sư đăng ký, hoàn thiện hồ sơ và gửi duyệt; Lễ tân duyệt hoặc từ chối | Gia sư, Lễ tân | Hồ sơ được duyệt, gia sư được nhận lớp |
| 2. Ghép phụ huynh với gia sư | Theo một trong ba cách trình bày bên dưới | Phụ huynh, Gia sư, Lễ tân | Lớp dạy thử và khoản phí nhận lớp chưa thanh toán |
| 3. Dạy thử và chốt lớp | Gia sư thiết lập lịch dạy thử, dạy và báo cáo kết quả | Gia sư, Phụ huynh, Lễ tân | Lớp chính thức, hoặc dạy thử thất bại |
| 4. Giảng dạy | Chốt lịch cố định, quản lý bài giảng và nhật ký, giao quiz, ôn tập | Gia sư, Học sinh | Dữ liệu học tập và điểm Elo theo kỹ năng |
| 5. Thu phí nhận lớp | Gia sư quét mã QR; hệ thống ghi nhận theo thông báo của PayOS | Gia sư, Kế toán | Khoản phí đã thanh toán, hoặc giao dịch cần xử lý |

**Ba cách ghép lớp ở giai đoạn 2:**

- **Phụ huynh đăng tin.** Phụ huynh đăng nhập và điền thông tin lớp cần gia sư. Lễ tân gọi điện xác nhận lại với phụ huynh rồi mới đăng lớp. Gia sư ứng tuyển; phụ huynh chọn ứng viên để nhắn tin. Gia sư gửi đề xuất lớp học, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Phụ huynh nhắn tin trực tiếp.** Phụ huynh chọn một gia sư trong danh sách và nhắn tin. Hai bên trao đổi, gia sư gửi đề xuất, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Qua Lễ tân.** Phụ huynh liên hệ trực tiếp trung tâm, Lễ tân tạo đơn và đăng lớp. Gia sư ứng tuyển, Lễ tân trao đổi với hai bên rồi chọn gia sư.

Trong khi trao đổi trên nền tảng, số điện thoại của phụ huynh chỉ hiển thị cho gia sư sau khi đề xuất được đồng ý; tin nhắn chứa thông tin liên hệ không được chuyển đến bên kia.

### 2.1.4. Yêu cầu phi chức năng

Các yêu cầu phi chức năng và cách thiết kế đáp ứng được tổng hợp ở Bảng 2.3.

*Bảng 2.3. Yêu cầu phi chức năng*

| Mã | Nhóm | Yêu cầu | Cách đáp ứng trong thiết kế |
| --- | --- | --- | --- |
| NFR-01 | Xác thực | Chỉ người dùng hợp lệ truy cập được chức năng riêng; phiên đăng nhập có thời hạn và thu hồi được | Token JWT hạn 1 giờ, làm mới trong 10 giờ; đăng xuất đưa token vào danh sách thu hồi; mật khẩu băm bằng BCrypt; phụ huynh đăng nhập qua Google |
| NFR-02 | Phân quyền | Mỗi vai trò chỉ thực hiện được nghiệp vụ của mình | Phân quyền theo vai trò ở Backend; tài khoản không còn hoạt động bị chặn; nhân sự phải đổi mật khẩu ở lần đăng nhập đầu |
| NFR-03 | Bảo vệ thông tin liên hệ | Không lộ số điện thoại, email qua kênh nhắn tin trước khi hai bên thỏa thuận | Quét nội dung trước khi gửi, ẩn số điện thoại phụ huynh đến khi đề xuất được đồng ý; giới hạn 10 tin mỗi phút, 2000 ký tự mỗi tin |
| NFR-04 | Toàn vẹn thanh toán | Một thông báo giao dịch không được ghi nhận hai lần; giao dịch sai lệch không tự đóng khoản phí | Kiểm tra chữ ký webhook, khóa lũy đẳng, tách giao dịch thiếu tiền hoặc không khớp để Kế toán xử lý |
| NFR-05 | Độ tin cậy | Lỗi của dịch vụ phụ không làm hỏng nghiệp vụ đã ghi nhận | Tin hệ thống gửi qua bảng outbox có thử lại và đối soát định kỳ |
| NFR-06 | Truy vết | Thao tác nghiệp vụ quan trọng phải tra cứu lại được | Ghi bảng `audit_logs`; lịch sử sự kiện giao dịch thanh toán chỉ thêm, không sửa |
| NFR-07 | Dễ sử dụng | Giao diện tiếng Việt, dùng được trên máy tính | Giao diện dễ nhìn, có chế độ sáng và tối |
| NFR-08 | Bảo trì | Thay đổi được từng phần và kiểm soát được phiên bản lược đồ dữ liệu | Backend tổ chức theo module nghiệp vụ; lược đồ quản lý bằng Flyway |
| NFR-09 | Triển khai | Dựng được môi trường chạy lặp lại được | Các dịch vụ hạ tầng và dịch vụ AI khai báo bằng Docker Compose |

