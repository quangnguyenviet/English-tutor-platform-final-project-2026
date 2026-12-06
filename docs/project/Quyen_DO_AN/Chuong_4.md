# CHƯƠNG 4. CÀI ĐẶT, KIỂM THỬ VÀ ĐÁNH GIÁ

## 4.1. Môi trường cài đặt và triển khai

### 4.1.1. Nền tảng và công nghệ sử dụng

Các công nghệ được chọn cho từng khối của hệ thống và lý do lựa chọn được ghi ở Bảng 4.1.

*Bảng 4.1. Công nghệ sử dụng trong hệ thống*

| Khối | Công nghệ | Vai trò và lý do lựa chọn |
| --- | --- | --- |
| Frontend | React 19, React Router 7, Vite, Tailwind CSS v4 | SPA phục vụ mọi cổng; tuyến bảo vệ theo vai trò; Vite khởi động và cập nhật nóng nhanh; Tailwind giúp giao diện đồng nhất, hỗ trợ sáng/tối |
| Backend | Java 21, Spring Boot 3.2, Spring Security, Spring Data JPA, Flyway | Hỗ trợ sẵn giao dịch khai báo (`@Transactional`) và tác vụ định kỳ (`@Scheduled`); JWT, đăng nhập Google, phân quyền `@PreAuthorize`; khóa bi quan `SELECT ... FOR UPDATE`; Flyway quản lý phiên bản lược đồ, Hibernate chạy chế độ `validate` |
| AI Service | Python 3.11, FastAPI, Pydantic | Tận dụng hệ sinh thái AI; Pydantic kiểm định đầu ra LLM theo schema; hỗ trợ API tương thích OpenAI và Anthropic, đổi nhà cung cấp bằng biến môi trường |
| CSDL | PostgreSQL 16 | Giao dịch ACID, khóa mức hàng, chỉ mục một phần, khóa tư vấn; nguồn sự thật duy nhất |
| Lưu tệp | MinIO | Kho đối tượng tương thích S3; tệp riêng tư truy cập qua liên kết ký có hạn; dễ chuyển sang dịch vụ đám mây |
| Nhắn tin | Rocket.Chat 8.9 (MongoDB nội bộ), ứng dụng `pii-guard` | Chat mã nguồn mở tự triển khai, có REST API; MongoDB chỉ là CSDL nội bộ của Rocket.Chat, hệ thống không truy cập trực tiếp; `pii-guard` phát hiện số điện thoại, email trong tin nhắn và báo về Backend |
| Triển khai | Docker Compose, GitHub Actions | Docker Compose khởi chạy các dịch vụ hạ tầng (PostgreSQL, MinIO, Rocket.Chat cùng MongoDB, NATS) và AI Service, giúp môi trường ba thành viên giống nhau; Backend và Frontend hiện chạy trực tiếp trên máy phát triển. GitHub Actions hiện chỉ chạy kiểm tra cho Frontend; các bước kiểm tra Backend và AI Service đã viết nhưng đang tắt |

Bảng 4.1 cho thấy hệ thống dùng các công nghệ mã nguồn mở, tự triển khai được, trừ cổng thanh toán PayOS và nhà cung cấp LLM là dịch vụ bên ngoài. Phần triển khai hiện chưa hoàn chỉnh: Backend và Frontend chưa được đóng gói vào Docker Compose, và CI mới kiểm tra Frontend.
