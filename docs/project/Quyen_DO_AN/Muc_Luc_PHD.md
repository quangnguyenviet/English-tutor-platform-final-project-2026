# MỤC LỤC ĐỒ ÁN TỐT NGHIỆP (ĐỀ XUẤT)

**Đề tài:** Nền tảng hỗ trợ vận hành và giảng dạy cá nhân hóa cho mô hình gia sư tiếng Anh 1-1 ứng dụng LLM và Spaced Repetition

---

## Phần đầu

- Lời cảm ơn
- Mục lục
- Danh mục hình vẽ
- Danh mục bảng biểu
- Danh mục từ viết tắt

## MỞ ĐẦU

1. Lý do chọn đề tài (điểm nghẽn vận hành và giảng dạy, hạn chế của các nền tảng hiện có, hướng tiếp cận của nhóm)
2. Mục tiêu và đối tượng của đề tài (điểm nổi bật: số hóa quy trình ghép lớp và thanh toán, soạn quiz bằng LLM, Elo)
   - 2.1. Mục tiêu
   - 2.2. Đối tượng
3. Phạm vi
4. Ý nghĩa khoa học và thực tiễn
5. Bố cục đồ án

## CHƯƠNG 1. GIỚI THIỆU HỆ THỐNG VÀ CƠ SỞ LÝ THUYẾT

- **1.1. Giới thiệu hệ thống**
  - 1.1.1. Bối cảnh: nhu cầu học tiếng Anh và mô hình gia sư 1-1
  - 1.1.2. Quy trình vận hành hiện tại của trung tâm gia sư
  - 1.1.3. Vấn đề cần giải quyết
  - 1.1.4. Giới thiệu hệ thống EnglishPath *(các cổng, số hóa vận hành, thanh toán tự động, hỗ trợ giảng dạy bằng LLM và Elo)*
- **1.2. Yêu cầu hệ thống**
  - 1.2.1. Mục đích hệ thống
  - 1.2.2. Phạm vi hệ thống
- **1.3. Cơ sở lý thuyết về học tập và đánh giá người học**
  - 1.3.1. Học tập thích ứng và phản hồi tức thì
  - 1.3.2. Khung tham chiếu trình độ CEFR
  - 1.3.3. Hệ thống xếp hạng Elo trong giáo dục
  - 1.3.4. Ôn tập ngắt quãng và ôn tập dựa trên câu sai
  - 1.3.5. Mô hình ngôn ngữ lớn
- **1.4. Nền tảng và công nghệ sử dụng**
- **1.5. Kết luận chương 1**

## CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

- **2.1. Yêu cầu chi tiết hệ thống**
  - 2.1.1. Mô tả hệ thống
  - 2.1.2. Xác định tác nhân
  - 2.1.3. Quy trình nghiệp vụ tổng thể
  - 2.1.4. Yêu cầu chức năng
  - 2.1.5. Yêu cầu phi chức năng
- **2.2. Biểu đồ use case**
  - 2.2.1. Biểu đồ use case tổng quát
  - 2.2.2. UC-01: Đăng tin tìm gia sư và duyệt tin
  - 2.2.3. UC-02: Ứng tuyển và chọn gia sư
  - 2.2.4. UC-03: Nhắn tin và đề xuất lớp học
  - 2.2.5. UC-04: Gia sư quản lý bài giảng
  - 2.2.6. UC-05: Gia sư quản lý nhật ký buổi học
  - 2.2.7. UC-06: Gia sư quản lý quiz của lớp học
  - 2.2.8. UC-07: Học sinh làm quiz
  - 2.2.9. UC-08: Gia sư thanh toán phí nhận lớp
  - 2.2.10. UC-09: Giải quyết khiếu nại hủy lớp hoặc ghép lại gia sư
- **2.3. Máy trạng thái**
  - 2.3.1. Hồ sơ gia sư
  - 2.3.2. Đơn lớp cần gia sư
  - 2.3.3. Lớp học
  - 2.3.4. Hợp đồng lớp học
  - 2.3.5. Đơn khiếu nại
  - 2.3.6. Đơn giao dịch bất thường
- **2.4. Biểu đồ lớp**
  - 2.4.1. Trích rút lớp thực thể
  - 2.4.2. Biểu đồ lớp pha phân tích
  - 2.4.3. Biểu đồ lớp pha thiết kế
- **2.5. Biểu đồ tuần tự**
  - 2.5.1. Đăng ký gia sư
  - 2.5.2. Đăng lớp tìm gia sư
  - 2.5.3. Phụ huynh chọn gia sư
- **2.6. Thiết kế cơ sở dữ liệu**
- **2.7. Kết luận chương 2**

## CHƯƠNG 3. KIẾN TRÚC VÀ GIẢI PHÁP KỸ THUẬT

- **3.1. Kiến trúc tổng thể**
  - 3.1.1. Sơ đồ các khối hệ thống
  - 3.1.2. Tổ chức module Backend
  - 3.1.3. Chuẩn giao tiếp API
- **3.2. Các quyết định kiến trúc (ADR)**
  - 3.2.1. Mẫu ADR và bảng tổng hợp
  - 3.2.2. ADR-01: Modular Monolith cho Backend
  - 3.2.3. ADR-02: Tách AI Service không lưu trạng thái
  - 3.2.4. ADR-03: Dùng Rocket.Chat làm hạ tầng nhắn tin
  - 3.2.5. ADR-04: Lưu tệp ở MinIO, tệp riêng tư truy cập qua liên kết ký có hạn
  - 3.2.6. ADR-05: Quản lý lược đồ CSDL bằng Flyway
  - 3.2.7. ADR-06: Thanh toán tự động qua PayOS thay cho minh chứng thủ công
- **3.3. Tích hợp với AI Service và cổng thanh toán PayOS**
  - 3.3.1. Tích hợp AI Service
  - 3.3.2. Tích hợp cổng thanh toán PayOS
- **3.4. Phương án đồng bộ dữ liệu**
  - 3.4.1. Các kho dữ liệu và nguyên tắc nguồn sự thật duy nhất
  - 3.4.2. Đồng bộ PostgreSQL – Rocket.Chat bằng Transactional Outbox
  - 3.4.3. Cơ chế thử lại và đối soát định kỳ
  - 3.4.4. Đồng bộ trạng thái thanh toán với PayOS
  - 3.4.5. Phát sự kiện thời gian thực qua SSE
  - 3.4.6. Hạn chế và hướng khắc phục

## CHƯƠNG 4. CÀI ĐẶT, KIỂM THỬ VÀ ĐÁNH GIÁ (PENDING)

- **4.1. Môi trường cài đặt và triển khai**
  - 4.1.1. Môi trường phát triển
  - 4.1.2. Triển khai bằng Docker Compose
  - 4.1.3. Tích hợp liên tục với GitHub Actions
- **4.2. Cấu trúc mã nguồn**
- **4.3. Kết quả cài đặt**
  - 4.3.1. Cổng công khai và phụ huynh
  - 4.3.2. Cổng gia sư *(gồm thanh toán phí bằng QR PayOS)*
  - 4.3.3. Cổng học sinh
  - 4.3.4. Cổng nhân viên hỗ trợ và quản trị viên
  - 4.3.5. Cổng kế toán *(theo dõi phí, giao dịch PayOS bất thường)*
  - 4.3.6. Nhắn tin phụ huynh – gia sư
- **4.4. Kiểm thử**
  - 4.4.1. Kiểm thử đơn vị và tích hợp
  - 4.4.2. Kiểm thử API
  - 4.4.3. Kiểm thử chức năng
- **4.5. Đánh giá mô-đun AI và cơ chế Elo**
  - 4.5.1. Chất lượng câu hỏi sinh ra
  - 4.5.2. Thời gian phản hồi và chi phí
  - 4.5.3. Mô phỏng sự hội tụ của điểm Elo
- **4.6. Kết luận chương 4**

## KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

1. Kết quả đạt được
2. Hạn chế
3. Hướng phát triển

## BẢNG PHÂN CHIA CÔNG VIỆC

## TÀI LIỆU THAM KHẢO

## PHỤ LỤC. MÔ TẢ CHI TIẾT CƠ SỞ DỮ LIỆU

- PL.1. Module Tài khoản
- PL.2. Module Hồ sơ gia sư
- PL.3. Module Yêu cầu lớp và lớp học
- PL.4. Module Nhắn tin và hợp đồng lớp học
- PL.5. Module Học tập, quiz và ôn tập
- PL.6. Module Thanh toán và khiếu nại
