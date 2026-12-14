# KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## 1. Kết quả đạt được

Đề tài đã xây dựng được **EnglishPath**, nền tảng Web hỗ trợ vận hành và giảng dạy cho một trung tâm gia sư tiếng Anh 1-1. Đối chiếu với các mục tiêu đặt ra ở phần Mở đầu, kết quả như sau.

**Về vận hành trung tâm.**

- Số hóa được quy trình từ khi phụ huynh có nhu cầu đến khi lớp học diễn ra: phụ huynh đăng tin, gia sư ứng tuyển, lễ tân duyệt hồ sơ và điều phối, dạy thử có báo cáo kết quả, chốt lịch học cố định. Trạng thái của hồ sơ gia sư, tin tìm gia sư, lớp học và đề xuất lớp học được quản lý bằng máy trạng thái (Chương 2).
- Phụ huynh và gia sư trao đổi trực tiếp trong hệ thống qua Rocket.Chat và gửi đề xuất lớp học ngay trong cuộc trò chuyện, giảm việc lễ tân phải chuyển lời. Tin nhắn chứa số điện thoại, email hoặc tài khoản mạng xã hội bị ẩn và được ghi nhận để nhân viên xử lý.
- Thu phí nhận lớp bằng mã QR của cổng thanh toán PayOS: khoản phí tự chuyển sang đã thanh toán khi nhận được webhook hợp lệ (xác thực chữ ký HMAC), giao dịch bất thường được tách riêng để kế toán xác minh và hoàn tiền; mọi thao tác quan trọng được ghi lịch sử.

**Về hỗ trợ giảng dạy.**

- Gia sư soạn quiz trắc nghiệm với trợ lý AI (LLM) theo kỹ năng và cấp độ CEFR, có thể chỉnh sửa từng câu hoặc nhập bộ câu hỏi soạn từ công cụ AI bên ngoài; AI Service không lưu dữ liệu và chỉ nhận dữ liệu đã ẩn danh.
- Học sinh làm quiz và nhận phản hồi, lời giải thích ngay sau từng câu; điểm Elo cập nhật theo độ khó câu hỏi quy từ CEFR như một yếu tố trò chơi hóa; câu sai và câu được lưu lại với lịch ôn theo thuật toán SM-2.
- Gia sư ghi nhật ký sau mỗi buổi học để phụ huynh theo dõi quá trình học tập của con.

**Về kỹ thuật.**

- Kiến trúc Modular Monolith cho Backend với 12 module, AI Service tách riêng, PostgreSQL là nguồn sự thật duy nhất; mẫu Transactional Outbox cùng cơ chế thử lại và đối soát giữ dữ liệu khớp giữa PostgreSQL và Rocket.Chat mà không cần giao dịch phân tán (Chương 3).
- Hệ thống gồm Java ở Backend, 53 bảng cơ sở dữ liệu, giao diện React và chạy được toàn bộ bằng một lệnh Docker Compose.
- Bộ kiểm thử tự động gồm 622 ca ở Backend (526 ca đạt, toàn bộ phần nghiệp vụ tính toán đều đạt) và 186 ca ở Frontend (183 ca đạt).

## 2. Hạn chế
- **Phạm vi AI còn hẹp.** Trợ lý AI chỉ sinh câu hỏi trắc nghiệm A/B/C/D; chưa dùng nội dung tài liệu bài giảng của lớp làm ngữ cảnh khi soạn (phần truy xuất tài liệu đã được tạm hoãn); chưa có cơ chế kiểm duyệt nội dung đầu vào và đầu ra, và chưa giới hạn hay thống kê chi phí LLM theo ngân sách hằng tháng. Chất lượng câu hỏi do LLM sinh vẫn phụ thuộc vào việc gia sư rà soát.
- **Điểm Elo mới ở mức trò chơi hóa.** Elo chỉ ghi nhận kết quả luyện tập, chưa được dùng để chọn câu hỏi thích ứng cho từng học sinh.

## 3. Hướng phát triển

- **Chức năng nạp tiền cho gia sư.** Xây dựng tính năng cho phép gia sư nạp tiền vào tài khoản trên hệ thống, tận dụng cổng thanh toán PayOS và cơ chế xác nhận bằng webhook đã có ở phần thu phí nhận lớp. Số dư này là cơ sở để thanh toán các dịch vụ phát sinh theo mức sử dụng như hai chức năng dưới đây.
- **Tính chi phí sử dụng AI dựa trên token.** Ghi nhận số token đầu vào và đầu ra của mỗi lượt gọi LLM khi gia sư soạn quiz, quy đổi thành chi phí theo đơn giá của nhà cung cấp và trừ vào số dư của gia sư; đồng thời thống kê mức sử dụng và đặt hạn mức để kiểm soát chi phí của toàn hệ thống.
- **Mở rộng bộ nhớ lưu trữ khi gia sư tải tài liệu lên.** Khi gia sư tải tài liệu bài giảng lên hệ thống và dung lượng được cấp đã hết, cho phép gia sư mua thêm dung lượng lưu trữ bằng số dư trong tài khoản, theo từng gói dung lượng.
- **Mở rộng phạm vi mô-đun AI.** Dùng nội dung tài liệu bài giảng làm ngữ cảnh khi sinh câu hỏi (khởi đầu bằng phương án gọn: tách tài liệu theo mục để gia sư chọn mục cần soạn, chưa cần cơ sở dữ liệu vector); bổ sung kiểm duyệt nội dung đầu vào và đầu ra; mở rộng thêm các dạng bài ngoài trắc nghiệm như điền từ, nghe, viết.
- **Mở rộng sang nhiều môn học ngoài tiếng Anh.** Tổng quát hóa mô hình hiện tại cho các môn khác như Toán, Vật lý, Hóa học: thay thang CEFR bằng thang trình độ và danh mục kỹ năng riêng của từng môn, điều chỉnh lời nhắc gửi LLM theo đặc thù môn học (công thức, bài toán nhiều bước), và giữ nguyên các thành phần dùng chung như ghép lớp, nhắn tin, nhật ký buổi học, điểm Elo, ôn tập ngắt quãng và thanh toán.
