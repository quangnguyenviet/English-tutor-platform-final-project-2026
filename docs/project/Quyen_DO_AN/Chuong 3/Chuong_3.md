<style>table, th, td { border: 2px solid #000 !important; border-collapse: collapse; }</style>

# CHƯƠNG 3. KIẾN TRÚC VÀ GIẢI PHÁP KỸ THUẬT

Chương này trình bày kiến trúc tổng thể của hệ thống EnglishPath và các quyết định kiến trúc chính, mỗi quyết định kèm bối cảnh, các phương án đã cân nhắc và hệ quả. Tiếp đó, chương mô tả cách Backend tích hợp với AI Service và cổng thanh toán PayOS. Phần cuối trình bày phương án đồng bộ dữ liệu giữa các kho.

## 3.1. Kiến trúc tổng thể

### 3.1.1. Sơ đồ các khối hệ thống

Hệ thống gồm ba khối ứng dụng do nhóm phát triển (Frontend, Backend, AI Service), ba khối hạ tầng tự triển khai (PostgreSQL, MinIO, Rocket.Chat) và ba dịch vụ bên ngoài (nhà cung cấp LLM, cổng thanh toán PayOS, đăng nhập Google). Hình 3.1 thể hiện các khối và hướng gọi giữa chúng. Bảng 3.1 nêu vai trò của từng khối.

![Hình 3.1](Diagram/Hinh_3.1.png)

*Hình 3.1. Sơ đồ các khối của hệ thống EnglishPath*

| Khối | Công nghệ | Vai trò |
| --- | --- | --- |
| Frontend | React 19, React Router 7, Vite, Tailwind CSS v4 | Một ứng dụng trang đơn (SPA) phục vụ mọi cổng. Mọi lời gọi API chỉ tới Backend |
| Backend | Java 21, Spring Boot 3.2.2, Spring Security, Spring Data JPA, Flyway | Cổng API duy nhất của hệ thống, chứa toàn bộ nghiệp vụ, phân quyền, ghi lịch sử thao tác và điều phối các khối còn lại |
| AI Service | Python, FastAPI, Pydantic | Nhận yêu cầu soạn quiz từ Backend, gọi LLM, kiểm định câu hỏi theo lược đồ rồi trả kết quả, không có CSDL riêng |
| PostgreSQL | PostgreSQL 16 | CSDL nghiệp vụ duy nhất, là nguồn sự thật của mọi trạng thái |
| MinIO | MinIO (tương thích S3) | Lưu tệp: ảnh đại diện, chứng chỉ, tài liệu buổi học, minh chứng khiếu nại và minh chứng chuyển khoản |
| Rocket.Chat | Rocket.Chat 8.9.1, ứng dụng `pii-guard` | Lưu và truyền tin nhắn phụ huynh – gia sư. Ứng dụng `pii-guard` phát hiện thông tin liên hệ trong tin nhắn và báo về Backend |
| MongoDB, NATS | MongoDB 8.0, NATS 2.11 | Thành phần nội bộ của Rocket.Chat. Hệ thống không đọc hay ghi trực tiếp |
| PayOS | Cổng thanh toán | Sinh mã QR thanh toán phí nhận lớp của gia sư và học phí của phụ huynh, báo kết quả qua webhook |
| Google OAuth | OpenID Connect | Phụ huynh đăng nhập bằng tài khoản Google |

*Bảng 3.1. Vai trò các khối trong hệ thống*

Kiến trúc tuân theo hai ràng buộc:

1. **Mọi lời gọi API của trình duyệt chỉ tới Backend.** Frontend không gọi API của AI Service, MinIO hay Rocket.Chat. Tin nhắn được gửi qua API của Backend, sự kiện thời gian thực (tin mới, hợp đồng lớp học, trạng thái phòng chat) được đẩy về trình duyệt qua kết nối SSE (Server-Sent Events) cũng của Backend. Trình duyệt chỉ truy cập trực tiếp ba nơi khác, đều theo đường dẫn do Backend trả về (nét đứt trong Hình 3.1): tải tệp từ MinIO (liên kết ký có hạn cho tệp riêng tư, đường dẫn công khai cho ảnh đại diện và chứng chỉ), chuyển tới trang của Google khi phụ huynh đăng nhập, và mở trang thanh toán của PayOS khi người thanh toán chọn thanh toán qua trang thay vì quét mã QR.
2. **PostgreSQL.** Mọi trạng thái nghiệp vụ (hồ sơ, lớp học, quiz, điểm Elo, khoản phí, giao dịch thanh toán, ánh xạ phòng chat) chỉ do Backend ghi vào PostgreSQL. Các kho khác chỉ giữ dữ liệu phụ: Rocket.Chat giữ nội dung tin nhắn, MinIO giữ nội dung tệp, PayOS giữ giao dịch phía ngân hàng. Cách giữ các kho này khớp với PostgreSQL được trình bày ở mục 3.4.

Hai luồng gọi ngược vào Backend đều đi qua endpoint công khai riêng và được xác thực bằng chữ ký HMAC-SHA256 thay vì JWT: ứng dụng `pii-guard` trên Rocket.Chat báo sự kiện chặn thông tin liên hệ về `/api/v1/internal/chat/pii-events`, và PayOS báo kết quả thanh toán về `/api/v1/webhooks/payos`.

Ở môi trường phát triển, các khối hạ tầng và AI Service chạy bằng Docker Compose. Rocket.Chat cùng MongoDB, NATS nằm trong một profile riêng (`messaging`) nên chỉ khởi động khi cần chức năng nhắn tin. Backend và Frontend chạy trực tiếp trên máy phát triển. Chi tiết triển khai được trình bày ở mục 4.1.

### 3.1.2. Tổ chức module Backend

Backend là một ứng dụng Spring Boot duy nhất, tổ chức theo kiểu Modular Monolith: mã nguồn chia thành các module theo nghiệp vụ, tất cả chạy trong cùng một tiến trình và dùng chung một CSDL. Gói gốc gồm ba phần:

- `module`: 14 module nghiệp vụ (Bảng 3.2).
- `shared`: thành phần dùng chung cho mọi module, gồm định dạng phản hồi (`ApiResponse`, `PageResponse`), danh mục mã lỗi (`ErrorCode`), ngoại lệ nghiệp vụ (`AppException`), bộ xử lý lỗi tập trung (`GlobalExceptionHandler`) và các tiện ích kiểm tra dữ liệu.
- `infrastructure`: cấu hình kỹ thuật, gồm cấu hình bảo mật và giải mã JWT, bộ lọc trạng thái tài khoản, tài liệu OpenAPI và khởi tạo dữ liệu ban đầu.

| Module | Nghiệp vụ chính |
| --- | --- |
| `auth` | Đăng nhập, phát hành và thu hồi JWT, đăng nhập Google cho phụ huynh |
| `user` | Tài khoản người dùng |
| `tutor` | Hồ sơ gia sư và các thông tin con (chứng chỉ, chuyên môn, kinh nghiệm, giá, lịch rảnh, khu vực, tài khoản nhận tiền), duyệt hồ sơ, tìm kiếm công khai, dịch vụ lưu tệp |
| `matching` | Yêu cầu tìm gia sư, phân công nhân viên hỗ trợ phụ trách đơn, đăng tin, ứng tuyển, tạo tài khoản phụ huynh và học sinh |
| `classroom` | Lớp học, lịch dạy thử, báo cáo dạy thử và xử lý dạy thử không thành công, lịch cố định, kiểm tra trùng ca, buổi học, tài liệu, nhật ký buổi học |
| `quiz` | Quiz và câu hỏi, kỹ năng của lớp, gọi AI Service, nhập quiz từ JSON |
| `student` | Cổng học sinh: làm quiz, cập nhật Elo, hồ sơ kỹ năng, ôn tập SM-2, tiến độ học cho phụ huynh, nhắc lịch học |
| `messaging` | Phòng chat, hợp đồng lớp học và thống kê hợp đồng, chính sách phí, chính sách hợp đồng có phiên bản, ánh xạ tài khoản Rocket.Chat, outbox tin hệ thống, SSE, phân công nhân viên hỗ trợ theo dõi chat |
| `classchat` | Phòng chat chung của lớp học |
| `payment` | Khoản phí nhận lớp, học phí của phụ huynh, tiền công gia sư, giao dịch và sự kiện PayOS, xác thực webhook |
| `complaint` | Khiếu nại, khoản chi hoàn tiền, đơn giao dịch bất thường |
| `notification` | Thông báo trong ứng dụng |
| `staff` | Quản lý nhân sự (nhân viên hỗ trợ, kế toán) |
| `audit` | Ghi lịch sử thao tác |

*Bảng 3.2. Các module nghiệp vụ của Backend*

Mỗi module tự chia lớp theo vai trò: `controller` nhận yêu cầu HTTP, `api` chứa DTO yêu cầu và phản hồi, `service` chứa nghiệp vụ và ranh giới giao dịch (`@Transactional`), `repository` truy cập dữ liệu, `domain` chứa entity JPA (với module dùng JPA). Một số module có thêm gói riêng cho tích hợp bên ngoài: `quiz/ai` (client gọi AI Service), `messaging/rocketchat` (client gọi Rocket.Chat), `messaging/pii` (nhận diện thông tin liên hệ), `payment/gateway` (client PayOS và kiểm chữ ký).

Về truy cập dữ liệu, hệ thống dùng hai cách: entity JPA với Spring Data, và câu lệnh SQL viết trực tiếp qua `JdbcTemplate`.
### 3.1.3. Chuẩn giao tiếp API

Backend cung cấp REST API cho Frontend theo các quy ước chung ở Bảng 3.3. 

| Hạng mục             | Quy ước                                                                                                                                                                                                                                                                                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tiền tố và phiên bản | Các endpoint nghiệp vụ bắt đầu bằng `/api/v1` (riêng `UserController` còn dùng đường dẫn `/users`, không có tiền tố), nhóm theo đối tượng hoặc cổng: `/api/v1/public/**` (không cần đăng nhập), `/api/v1/tutors/**`, `/api/v1/students/**`, `/api/v1/staff/**`, `/api/v1/admin/**`, `/api/v1/chat/**`, `/api/v1/webhooks/**`… |
| Định dạng phản hồi   | Mọi phản hồi bọc trong `ApiResponse` gồm ba trường `code`, `message`, `result`. Thành công có `code = 1000`. Trường mang giá trị null không được trả về                                                                                                                                                                       |
| Phân trang           | Danh sách trả về `PageResponse` gồm `items`, `page` (bắt đầu từ 0), `size`, `totalItems`, `totalPages`                                                                                                                                                                                                                        |
| Lỗi                  | Nghiệp vụ ném `AppException` kèm một giá trị của `ErrorCode`. `ErrorCode` gắn mỗi lỗi với một mã số, một thông điệp và một mã HTTP.                                                                                                                                                                                           |
| Kiểm tra đầu vào     | DTO yêu cầu dùng Bean Validation (`@NotNull`, `@Size`…). Lỗi kiểm tra trả 400                                                                                                                                                                                                                                                 |
| Xác thực             | JWT ký bằng HS512, gửi trong tiêu đề `Authorization: Bearer`. Token truy cập hết hạn sau 3600 giây. Token bị thu hồi khi đăng xuất được lưu lại để từ chối                                                                                                                                                                    |
| Phân quyền           | Vai trò nằm trong JWT dưới dạng `ROLE_<vai trò>`, kiểm tra ở từng phương thức bằng `@PreAuthorize`.                                                                                                                                                                                                                           |
| Tài liệu API         | Sinh tự động bằng springdoc-openapi, xem qua Swagger UI                                                                                                                                                                                                                                                                       |

*Bảng 3.3. Quy ước REST API của Backend*

API nội bộ giữa Backend và AI Service, và luồng thanh toán với PayOS được trình bày ở mục 3.3.

## 3.2. Các quyết định kiến trúc (ADR)

### 3.2.1. Mẫu ADR và bảng tổng hợp

Mỗi quyết định kiến trúc quan trọng được ghi thành một bản ghi quyết định kiến trúc (ADR, Architecture Decision Record) theo mẫu ở Bảng 3.4. Phần quan trọng nhất là các phương án đã cân nhắc, vì nó cho biết vì sao hệ thống không đi theo hướng khác.

| Mục           | Nội dung                                                         |
| ------------- | ---------------------------------------------------------------- |
| Mã, tiêu đề   | Mã ADR và tên quyết định                                         |
| Trạng thái    | Đã chấp nhận, hoặc bị thay thế bởi một ADR khác                  |
| Bối cảnh      | Vấn đề cần giải quyết và các ràng buộc                           |
| Các phương án | Các lựa chọn đã cân nhắc                                         |
| Quyết định    | Phương án được chọn                                              |
| Lý do         | Vì sao chọn phương án đó thay vì các phương án còn lại           |
| Hệ quả        | Ảnh hưởng tích cực, tiêu cực và điều kiện cần xem lại quyết định |

*Bảng 3.4. Mẫu bản ghi quyết định kiến trúc*

Sáu ADR được trình bày ở các mục 3.2.2 đến 3.2.7 và tổng hợp trong Bảng 3.5. Riêng quyết định đồng bộ PostgreSQL – Rocket.Chat bằng Transactional Outbox được trình bày cùng phương án đồng bộ dữ liệu ở mục 3.4.

| Mã     | Quyết định                  | Phương án được chọn                           |
| ------ | --------------------------- | --------------------------------------------- |
| ADR-01 | Kiểu kiến trúc của Backend  | Modular Monolith                              |
| ADR-02 | Vị trí gọi LLM              | AI Service riêng, không lưu trạng thái        |
| ADR-03 | Hạ tầng nhắn tin            | Rocket.Chat                                   |
| ADR-04 | Nơi lưu tệp                 | MinIO tương thích S3                          |
| ADR-05 | Quản lý lược đồ CSDL        | Flyway, Hibernate chỉ kiểm tra (`validate`)   |
| ADR-06 | Thu phí nhận lớp và học phí | Cổng thanh toán PayOS                         |
| ADR-07 | Lưu chính sách hợp đồng     | Bảng phiên bản, mỗi hợp đồng lưu một bản chụp |

*Bảng 3.5. Tổng hợp các quyết định kiến trúc*

### 3.2.2. ADR-01: Modular Monolith cho Backend

Quyết định đầu tiên là cách tổ chức Backend, vì nó chi phối cách các nghiệp vụ giữ nhất quán dữ liệu với nhau (Bảng 3.6).

| Mục | Nội dung |
| --- | --- |
| Bối cảnh | Nhóm có ba thành viên, quỹ thời gian ngắn, hệ thống phục vụ một trung tâm. Nhiều nghiệp vụ phải ghi đồng thời vào dữ liệu của nhiều nhóm chức năng, ví dụ khi hợp đồng lớp học được xác nhận phải đổi trạng thái yêu cầu, tạo tài khoản học sinh, tạo lớp dạy thử, tạo khoản phí nháp và ghi lịch sử thao tác. Các bước này phải cùng thành công hoặc cùng bị hủy |
| Các phương án | A. Monolith thông thường, không chia module. B. Modular Monolith: một ứng dụng, một CSDL, mã chia module theo nghiệp vụ. C. Microservices: mỗi nhóm nghiệp vụ là một dịch vụ có CSDL riêng |
| Quyết định | Chọn B |
| Lý do | So với C, phương án B giữ được giao dịch cục bộ của PostgreSQL cho các nghiệp vụ trải nhiều module, không phải xử lý giao dịch phân tán, và chỉ có một đơn vị triển khai nên phù hợp với nhóm nhỏ. So với A, phương án B chia mã nguồn theo nghiệp vụ, nên mỗi module có phạm vi rõ ràng và dễ phân công cho từng thành viên |

*Bảng 3.6. ADR-01: Modular Monolith cho Backend*

Như vậy, với ADR-01 các nghiệp vụ trải nhiều module chạy trong một giao dịch, còn ranh giới module hiện chỉ dựa vào quy ước và đã có những chỗ bị phá vỡ.

### 3.2.3. ADR-02: Tách AI Service

Quyết định về nơi đặt lời gọi LLM, phần duy nhất của hệ thống phụ thuộc vào một mô hình bên ngoài, được ghi ở Bảng 3.7.

| Mục           | Nội dung                                                                                                                                                                                                                                                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bối cảnh      | Chức năng soạn quiz phải gọi LLM của nhà cung cấp bên ngoài. Lời gọi này chậm hơn nhiều so với một API nghiệp vụ, có thể lỗi hoặc hết thời gian chờ, và cần thử nghiệm prompt nhiều lần trong quá trình phát triển                                                                                                                                                       |
| Các phương án | A. Backend Java gọi LLM trực tiếp. B. Tách một AI Service riêng, chỉ Backend gọi vào, không có CSDL                                                                                                                                                                                                                                                                      |
| Quyết định    | Chọn B. AI Service tách riêng.                                                                                                                                                                                                                                                                                                                                           |
| Lý do         | Cô lập lỗi và độ trễ của LLM: LLM chậm hoặc lỗi chỉ ảnh hưởng chức năng soạn quiz. Backend đặt thời gian chờ 60 giây và các nghiệp vụ khác vẫn chạy bình thường. AI Service sẽ không lưu dữ liệu và không gọi ngược Backend, mọi quiz chỉ được lưu sau khi Backend nhận kết quả. Đổi nhà cung cấp LLM (API tương thích OpenAI hoặc Anthropic) chỉ bằng biến môi trường.  |

*Bảng 3.7. ADR-02: Tách AI Service 

Điểm cốt lõi của ADR-02 là AI Service không giữ dữ liệu nào, nên mọi kết quả của LLM chỉ trở thành dữ liệu của hệ thống sau khi Backend nhận và lưu.

### 3.2.4. ADR-03: Dùng Rocket.Chat làm hạ tầng nhắn tin

Quyết định về hạ tầng nhắn tin giữa phụ huynh và gia sư được ghi ở Bảng 3.8.

| Mục           | Nội dung                                                                                                                                                                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bối cảnh      | Phụ huynh và gia sư cần nhắn tin trực tiếp, có lịch sử và cập nhật thời gian thực. Trước khi lớp được ghép chính thức, trung tâm cần ngăn hai bên trao đổi số điện thoại, email để giữ quá trình ghép lớp trên hệ thống                                                              |
| Các phương án | A. Tự viết chức năng chat bằng WebSocket trong Spring. B. Dùng dịch vụ chat trả phí (Firebase, Stream, Sendbird…). C. Rocket.Chat mã nguồn mở, tự triển khai                                                                                                                         |
| Quyết định    | Chọn C. Rocket.Chat chỉ giữ nội dung tin nhắn. Phòng chat, hợp đồng lớp học và quyền truy cập do Backend quản lý trong PostgreSQL. Người dùng không đăng nhập Rocket.Chat trực tiếp mà đi qua API của Backend                                                                        |
| Lý do         | Có sẵn tính năng chat: lưu lịch sử, truyền tin thời gian thực, REST API. Nhóm không phải tự viết và kiểm thử phần này như ở phương án A. Chặn thông tin liên hệ trên máy chủ: cơ chế ứng dụng (Apps-Engine) cho phép ứng dụng `pii-guard` kiểm tra tin nhắn ngay trên máy chủ chat.  |

*Bảng 3.8. ADR-03: Dùng Rocket.Chat làm hạ tầng nhắn tin*

Với ADR-03, nội dung tin nhắn nằm ở Rocket.Chat còn mọi dữ liệu nghiệp vụ của chức năng nhắn tin vẫn nằm ở PostgreSQL. Cái giá phải trả là bài toán đồng bộ giữa hai kho được giải quyết ở mục 3.4.

### 3.2.5. ADR-04: Lưu tệp ở MinIO

Quyết định về nơi lưu tệp và cách người dùng truy cập tệp được ghi ở Bảng 3.9.

| Mục           | Nội dung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bối cảnh      | Hệ thống lưu nhiều loại tệp: ảnh đại diện và chứng chỉ của gia sư, tài liệu buổi học, minh chứng khiếu nại. Một yêu cầu tải lên tối đa 60 MB. Một số tệp chỉ được xem bởi người có quan hệ với lớp học, ví dụ học sinh chỉ lấy được tài liệu của buổi học của mình                                                                                                                                                                                                                                                                |
| Các phương án | A. Lưu trên đĩa của máy chạy Backend. B. Lưu dạng BLOB trong PostgreSQL. C. Dịch vụ lưu trữ S3 trên đám mây. D. MinIO tự triển khai, tương thích API S3                                                                                                                                                                                                                                                                                                                                                                           |
| Quyết định    | Chọn D. Tệp tải lên đi qua Backend để kiểm tra định dạng và dung lượng rồi được ghi vào MinIO. CSDL chỉ lưu khóa của tệp. Tệp riêng tư (tài liệu buổi học, minh chứng khiếu nại) được tải xuống bằng liên kết ký có hạn do Backend cấp sau khi kiểm tra quyền. Liên kết tài liệu buổi học hết hạn sau 10 phút. Hai thư mục ảnh đại diện và chứng chỉ được đặt quyền đọc công khai                                                                                                                                                 |
| Lý do         | Không làm nặng CSDL: nội dung tệp không nằm trong PostgreSQL như phương án B, nên sao lưu CSDL gọn. Dùng API S3: Backend gọi MinIO qua thư viện AWS SDK, có thể chuyển sang dịch vụ S3 đám mây (phương án C) chỉ bằng biến môi trường. Chạy cục bộ, không tốn phí: MinIO chạy trong Docker Compose, môi trường của ba thành viên giống nhau, không cần tài khoản đám mây. Phân quyền bằng liên kết ký: với tệp riêng tư, Backend chỉ kiểm tra quyền và cấp liên kết, nội dung tệp được tải thẳng từ MinIO mà không đi qua Backend |

*Bảng 3.9. ADR-04: Lưu tệp ở MinIO*

Theo ADR-04, quyền truy cập tệp được chia làm hai mức: tệp hiển thị trên hồ sơ công khai được đọc tự do, còn tệp gắn với lớp học và khiếu nại chỉ tải được qua liên kết ký sau khi Backend kiểm tra quyền.

### 3.2.6. ADR-05: Quản lý lược đồ CSDL bằng Flyway

Quyết định về cách quản lý thay đổi lược đồ CSDL được ghi ở Bảng 3.10.

| Mục           | Nội dung                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bối cảnh      | Ba thành viên cùng thay đổi lược đồ CSDL trong suốt quá trình phát triển.                                                                                                                                                                                                                                                                                                                 |
| Các phương án | A. Để Hibernate tự tạo và sửa bảng (`ddl-auto: update`). B. Liquibase. C. Flyway với các tệp SQL thuần                                                                                                                                                                                                                                                                                    |
| Quyết định    | Chọn C. Mỗi thay đổi lược đồ là một tệp SQL có số phiên bản, Flyway chạy khi Backend khởi động. Hibernate đặt ở chế độ `validate`, chỉ kiểm tra entity khớp với bảng chứ không sửa bảng                                                                                                                                                                                                   |
| Lý do         | Lược đồ có phiên bản: mọi thay đổi là một tệp trong Git, được xem lại qua Pull Request, máy của ba thành viên cùng một lược đồ. Viết được các ràng buộc như chỉ mục duy nhất một phần bằng SQL thuần, điều mà phương án A không tạo ra. Tránh Hibernate tự sửa bảng: ở chế độ `validate`, entity lệch với bảng thì ứng dụng báo lỗi ngay khi khởi động thay vì tự thay đổi dữ liệu thật.  |

*Bảng 3.10. ADR-05: Quản lý lược đồ CSDL bằng Flyway*

ADR-05 làm cho lược đồ CSDL tái tạo được từ mã nguồn. Đổi lại, các lần gộp migration nêu trên buộc mọi CSDL đã tạo trước đó phải tạo lại từ đầu.

### 3.2.7. ADR-06: Thanh toán tự động qua PayOS thay cho minh chứng thủ công

Quyết định thay luồng thu phí nhận lớp thủ công bằng cổng thanh toán được ghi ở Bảng 3.11. Sau khi có PayOS, học phí 4 tuần đầu của lớp online do phụ huynh đóng cũng đi qua cùng luồng này.

| Mục           | Nội dung                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bối cảnh      | Trong luồng cũ, gia sư chuyển khoản rồi nộp ảnh biên lai, nhân viên hỗ trợ có thể thu hộ, kế toán đối chiếu sao kê rồi bấm xác nhận. Luồng này nhiều thao tác thủ công, chậm, dễ sai và có rủi ro biên lai giả                                                                                                                                                                                                                        |
| Các phương án | A. Giữ luồng nộp minh chứng và kế toán xác nhận thủ công. B. Cổng thanh toán PayOS: sinh mã QR có sẵn số tiền và mã đơn, nhận kết quả qua webhook. C. Đối soát sao kê ngân hàng tự động: đọc sao kê rồi khớp nội dung chuyển khoản với khoản phí                                                                                                                                                                                      |
| Quyết định    | Chọn B                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Lý do         | So với A: khoản phí chỉ được ghi nhận đã thanh toán khi có giao dịch PayOS hợp lệ, loại bỏ bước duyệt tay và rủi ro biên lai giả. So với C: Khó có API sao kê của ngân hàng cho tài khoản thông thường. Khớp theo nội dung chuyển khoản dễ sai khi người chuyển gõ nhầm, trong khi mã QR của PayOS có sẵn mã đơn và số tiền. PayOS báo kết quả qua webhook có chữ ký và có môi trường thử, hệ thống không phải tự quét sao kê định kỳ |

*Bảng 3.11. ADR-06: Thanh toán phí nhận lớp qua PayOS*
### 3.2.8. ADR-07: Lưu bản chụp chính sách theo từng hợp đồng

Điều khoản hợp đồng có thể thay đổi theo thời gian. Cách lưu được ghi ở Bảng 3.12.

| Mục           | Nội dung                                                                                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bối cảnh      | Ban đầu nội dung chính sách viết sẵn trong mã nguồn, muốn sửa phải triển khai lại. Hợp đồng đã tạo không được đổi theo khi chính sách mới ra đời                             |
| Các phương án | A. Giữ nội dung trong mã nguồn. B. Lưu các phiên bản trong CSDL, hợp đồng chỉ ghi số phiên bản. C. Lưu các phiên bản trong CSDL, mỗi hợp đồng chép thêm nội dung đã hiển thị |
| Quyết định    | Chọn C                                                                                                                                                                       |
| Lý do         | Quản trị viên sửa được chính sách trên giao diện mà không cần triển khai lại. Hợp đồng đọc nội dung từ bản chụp của chính nó, nên hai bên luôn thấy đúng điều khoản lúc lập  |

*Bảng 3.12. ADR-07: Lưu chính sách hợp đồng*

## 3.3. Tích hợp với AI Service và cổng thanh toán PayOS

Hai tích hợp có ảnh hưởng lớn nhất đến nghiệp vụ là lời gọi AI Service khi gia sư soạn quiz và luồng thanh toán qua PayOS. Mục này mô tả giao tiếp, dữ liệu trao đổi, cách xử lý thời gian chờ và lỗi của từng tích hợp.

### 3.3.1. Tích hợp AI Service

Trình duyệt không gọi AI Service. Gia sư gửi yêu cầu tới Backend qua `POST /api/v1/lessons/{lessonId}/quizzes/ai-chat/stream`. Giao diện soạn quiz hiện dùng endpoint này, còn `POST /api/v1/lessons/{lessonId}/quizzes/ai-chat` trả kết quả một lần vẫn được giữ. Backend kiểm tra gia sư sở hữu buổi học, dựng ngữ cảnh rồi gọi AI Service. Các endpoint của AI Service được liệt kê ở Bảng 3.13.

| Endpoint                           | Phản hồi                                                           | Bên gọi                               |
| ---------------------------------- | ------------------------------------------------------------------ | ------------------------------------- |
| `POST /api/v1/ai/quiz/chat`        | Một đối tượng JSON                                                 | Backend, endpoint trả kết quả một lần |
| `POST /api/v1/ai/quiz/chat/stream` | Luồng SSE gồm các sự kiện `status`, `reply_delta`, `done`, `error` | Backend, endpoint giao diện đang dùng |


*Bảng 3.13. Các endpoint của AI Service*

Dữ liệu trao đổi được kiểm định bằng lược đồ Pydantic ở AI Service và DTO tương ứng ở Backend (Bảng 3.14).

| Chiều    | Trường                                | Ý nghĩa                                                                                                                                          |
| -------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Yêu cầu  | `student_code`                        | Mã ẩn danh của học sinh, không gửi họ tên hay số điện thoại                                                                                      |
|          | `grade`, `learning_goal`, `cefr_hint` | Khối lớp, mục tiêu học, bậc CEFR gợi ý                                                                                                           |
|          | `skill_profile`, `class_skills`       | Thống kê kỹ năng của học sinh (tỷ lệ sai, lần luyện gần nhất) và các kỹ năng đang dùng của lớp                                                   |
|          | `current_draft`                       | Các câu hỏi hiện có khi gia sư sửa một quiz                                                                                                      |
|          | `recent_messages`                     | Tối đa 10 tin hội thoại gần nhất. AI Service không lưu lịch sử                                                                                   |
|          | `message`                             | Yêu cầu của gia sư.                                                                                                                              |
| Phản hồi | `reply`                               | Nhận xét của trợ lý                                                                                                                              |
|          | `questions`                           | Danh sách câu hỏi: nội dung, bốn phương án A–D, đáp án đúng, lời giải thích, bậc CEFR, kỹ năng của lớp, vị trí cần thay hoặc chèn trong bản nháp |
|          | `skill_action`, `proposed_skill`      | Đề xuất tạo kỹ năng mới cho lớp, chỉ được ghi khi gia sư xác nhận                                                                                |
|          | `delete_indexes`                      | Các câu gia sư yêu cầu xóa khỏi bản nháp                                                                                                         |

*Bảng 3.14. Dữ liệu yêu cầu và phản hồi của AI Service*

Câu hỏi chỉ là bản nháp: quiz chỉ được lưu khi gia sư bấm lưu, đúng như ADR-02.

Thời gian chờ và lỗi được xử lý theo Bảng 3.15.

| Tình huống | Xử lý |
| --- | --- |
| Kết nối tới AI Service | Chờ tối đa 5 giây |
| Chờ phản hồi | Tối đa 60 giây (cấu hình `app.ai.timeout-seconds`) |
| AI Service lỗi 5xx hoặc lỗi mạng, endpoint trả một lần | Backend thử lại một lần. Vẫn lỗi thì trả mã `AI_SERVICE_UNAVAILABLE` (1416, HTTP 502) để giao diện hiện nút thử lại |
| Lỗi trong luồng SSE | Backend gửi sự kiện `error` cho trình duyệt rồi đóng luồng, không thử lại. Kết nối SSE giữa trình duyệt và Backend đóng sau tối đa 135 giây |
| LLM lỗi hoặc trả nội dung không đọc được | AI Service trả HTTP 502 (endpoint một lần) hoặc sự kiện `error` (luồng SSE) |
| Yêu cầu sai lược đồ | AI Service trả HTTP 422 |

*Bảng 3.15. Thời gian chờ và xử lý lỗi khi gọi AI Service*

Hình 3.3 thể hiện trình tự một lượt soạn quiz qua luồng SSE.

![Hình 3.3](Diagram/Hinh_3.3_tuan_tu_quiz.png)

*Hình 3.3. Biểu đồ tuần tự soạn quiz với trợ lý AI*

### 3.3.2. Tích hợp cổng thanh toán PayOS

Hệ thống dùng PayOS cho hai loại khoản phải thu: phí nhận lớp do gia sư nộp và học phí 4 tuần đầu của lớp online do phụ huynh đóng. Các endpoint tạo mã QR được liệt kê ở Bảng 3.16.

| Endpoint                                                          | Người gọi                                                               |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `POST /api/v1/tutor/payments/{paymentId}/payos-qr`                | Gia sư nộp phí nhận lớp                                                 |
| `POST /api/v1/parent/tuition/{paymentId}/payos-qr`                | Phụ huynh đã đăng nhập đóng học phí                                     |
| `POST /api/v1/public/payments/{token}/payos-qr`                   | Người mở liên kết thanh toán công khai của học phí, không cần đăng nhập |
| `POST /api/v1/staff/classes/{classId}/tuition/payos-qr`           | Nhân viên hỗ trợ tạo mã học phí thay phụ huynh                          |
| `POST .../sync` (phụ huynh, liên kết công khai, nhân viên hỗ trợ) | Hỏi lại PayOS trạng thái mã đang chờ của học phí                        |
| `POST /api/v1/webhooks/payos`                                     | PayOS báo kết quả, xác thực bằng chữ ký                                 |

*Bảng 3.16. Các endpoint thanh toán qua PayOS*

**Tạo mã QR.** Khoản phí chưa thanh toán ở trạng thái `UNPAID` và giữ nguyên trạng thái này trong lúc chờ. Nếu khoản phí đang có giao dịch `PENDING` còn hạn và số tiền không đổi, Backend trả lại mã cũ. Trong lúc mã QR đang mở, giao diện hỏi lại Backend mỗi 15 giây để hiển thị kết quả.

**Nhận webhook.** Khi nhận thông báo từ PayOS, Backend xử lý theo bốn bước:

1. **Kiểm chữ ký:** Backend sắp các trường trong phần `data` của thông báo theo tên, tính HMAC-SHA256 bằng khóa checksum và so sánh với chữ ký đi kèm bằng phép so sánh thời gian hằng. Sai chữ ký thì từ chối, không ghi gì vào CSDL.
2. **Tìm giao dịch** theo mã đơn và khóa hàng giao dịch, để hai thông báo của cùng một đơn không được xử lý đồng thời.
3. **Chống xử lý lặp** bằng khóa lũy đẳng ghép từ mã đơn và trạng thái: khóa đã tồn tại thì bỏ qua. Cột `idempotency_key` còn có ràng buộc duy nhất.
4. **Cập nhật trong một giao dịch** trạng thái giao dịch, khoản phí và bản ghi sự kiện.

Kết quả phụ thuộc vào tình huống của thông báo (Bảng 3.17).

| Tình huống                                                              | Kết quả                                                                                                                                   |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Thành công, số tiền không nhỏ hơn khoản phí                             | Giao dịch và khoản phí chuyển `PAID`. Nếu là học phí của phụ huynh, lớp dạy thử chuyển sang chính thức và nhân viên hỗ trợ được thông báo |
| Thành công nhưng thiếu tiền, không gắn khoản phí, hoặc khoản phí đã hủy | Giao dịch `ANOMALY`, khoản phí không đổi                                                                                                  |
| Không tìm thấy mã đơn                                                   | Tạo giao dịch `ORPHAN`                                                                                                                    |
| Hủy, hết hạn hoặc thất bại                                              | Giao dịch chuyển trạng thái tương ứng, khoản phí vẫn `UNPAID` nên người thanh toán tạo được mã mới                                        |
| Giao dịch đã rời `PENDING`                                              | Chỉ ghi thêm sự kiện, không đổi trạng thái                                                                                                |

*Bảng 3.17. Xử lý thông báo từ PayOS*


![Hình 3.4](Diagram/Hinh_3.4_PayOS.png)

*Hình 3.4. Biểu đồ tuần tự thanh toán qua PayOS*

## 3.4. Phương án đồng bộ dữ liệu

### 3.4.1. Các kho dữ liệu và nguyên tắc nguồn sự thật duy nhất

Dù Backend chỉ có một CSDL nghiệp vụ, một số thao tác phải ghi cả ra bên ngoài CSDL đó. Bảng 3.18 liệt kê các kho dữ liệu và cách mỗi kho liên hệ với PostgreSQL.

| Kho         | Dữ liệu lưu giữ                                  | Liên hệ với PostgreSQL                                         |
| ----------- | ------------------------------------------------ | -------------------------------------------------------------- |
| PostgreSQL  | Mọi dữ liệu và trạng thái nghiệp vụ              | Nguồn sự thật                                                  |
| Rocket.Chat | Nội dung tin nhắn                                | Cột `chat_rooms.rocket_room_id` trỏ tới phòng trên Rocket.Chat |
| MinIO       | Nội dung tệp                                     | PostgreSQL lưu khóa của tệp                                    |
| PayOS       | Đơn thanh toán và giao dịch phía cổng thanh toán | Mã đơn (`provider_order_code`) trong bảng giao dịch            |

*Bảng 3.18. Các kho dữ liệu của hệ thống*

Hệ thống giữ nguyên tắc: trạng thái nghiệp vụ chỉ được quyết định bởi dữ liệu trong PostgreSQL, dữ liệu ở các kho khác là dữ liệu phụ. MinIO được phân tích trong ADR-04. Mục này tập trung vào Rocket.Chat, PayOS và việc báo thay đổi tới trình duyệt.

### 3.4.2. Đồng bộ PostgreSQL – Rocket.Chat bằng Transactional Outbox

Ba cách xử lý ghi kép được cân nhắc ở Bảng 3.19.

| Phương án | Cách làm | Đánh giá với hệ thống |
| --- | --- | --- |
| Giao dịch hai pha (2PC) | Các bên cùng chuẩn bị rồi cùng xác nhận | Rocket.Chat chỉ được gọi qua REST, không tham gia được giao thức này |
| Saga [1] | Chuỗi giao dịch cục bộ, lỗi thì chạy thao tác bù trừ | Phù hợp khi nhiều dịch vụ cùng sở hữu dữ liệu nghiệp vụ. Hệ thống chỉ có một CSDL nghiệp vụ |
| Transactional Outbox [2] | Ghi thông điệp cần gửi vào CSDL cùng giao dịch nghiệp vụ, gửi sau | Chỉ cần thêm một bảng và một tác vụ định kỳ |

*Bảng 3.19. Các phương án xử lý ghi kép*

Hệ thống chọn **Transactional Outbox**. Khi một hợp đồng lớp học được xác nhận, bị từ chối, được rút lại hoặc hết hiệu lực, service ghi nội dung tin hệ thống vào bảng `chat_outbox` với trạng thái `PENDING`, trong cùng giao dịch đổi trạng thái hợp đồng. Giao dịch bị hủy thì dòng outbox cũng mất. Giao dịch thành công thì tin chắc chắn đã được ghi lại để gửi. Một tác vụ định kỳ của Backend đọc các dòng đến hạn và gọi API của Rocket.Chat (Hình 3.5).

![Hình 3.5](Diagram/Hinh_3.3.png)

*Hình 3.5. Gửi tin hệ thống qua Transactional Outbox*

Tác vụ dùng cách thăm dò định kỳ nên không cần thêm hạ tầng, đổi lại tin hệ thống đến phòng chat trễ vài giây.

Outbox chỉ áp dụng cho tin hệ thống nói trên. Tin do người dùng gõ và thẻ hợp đồng mới được gửi thẳng tới Rocket.Chat trong lúc xử lý yêu cầu, vì người gửi đang chờ kết quả: gửi lỗi thì họ nhận thông báo lỗi và thử lại. Thông báo trong ứng dụng không cần outbox vì được ghi vào bảng `notifications` của chính PostgreSQL.

### 3.4.3. Cơ chế thử lại và đối soát định kỳ

Khi gửi lỗi, dòng outbox không bị bỏ mà được hẹn gửi lại với khoảng chờ tăng gấp đôi (exponential backoff), theo các tham số ở Bảng 3.20.

| Tham số                      | Giá trị                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------- |
| Chu kỳ tác vụ gửi            | 4 giây sau khi lượt trước kết thúc                                                        |
| Số dòng tối đa mỗi lượt      | 20, theo thứ tự tạo                                                                       |
| Khoảng chờ trước lần thử lại | 20 giây sau lần lỗi đầu, mỗi lần lỗi tiếp theo gấp đôi, tối đa 2560 giây (khoảng 43 phút) |
| Số lần gửi tối đa            | 10, sau đó chuyển `FAILED`                                                                |
| Đối soát                     | Mỗi giờ, vào phút 15                                                                      |

*Bảng 3.20. Tham số gửi và thử lại của outbox*

Cơ chế này giúp bảo đảm gửi **ít nhất một lần** (at-least-once), không bảo đảm đúng một lần: nếu Rocket.Chat đã nhận tin nhưng Backend lỗi hoặc hết thời gian chờ trước khi đánh dấu `SENT`, tin sẽ được gửi lại.

### 3.4.4. Đồng bộ trạng thái thanh toán với PayOS

Với PayOS, chiều đồng bộ ngược với Rocket.Chat: thay đổi xảy ra ở bên ngoài và PayOS báo về Backend bằng webhook (mục 3.3.2). Trạng thái thanh toán vẫn chỉ do PostgreSQL quyết định: khoản phí chỉ chuyển `PAID` trong cùng giao dịch với việc ghi nhận giao dịch PayOS hợp lệ. Một thông báo có thể đến nhiều lần hoặc đến cùng lúc với lời hỏi lại PayOS, nên mọi đường cập nhật đều đi qua cùng một hàm xử lý có khóa hàng và khóa lũy đẳng. Mỗi thay đổi được ghi thêm một bản ghi sự kiện, giữ lại lịch sử để đối chiếu.

### 3.4.5. Phát sự kiện thời gian thực qua SSE

Trình duyệt cũng là nơi giữ một bản sao dữ liệu cần được cập nhật. Backend dùng SSE (Server-Sent Events), kênh một chiều từ máy chủ tới trình duyệt, để báo có tin mới, hợp đồng thay đổi hoặc trạng thái phòng chat thay đổi.

Với sự kiện gắn với một giao dịch, như hợp đồng hay trạng thái phòng, Backend chỉ phát **sau khi giao dịch đã commit**, nên trình duyệt không nhận sự kiện về một thay đổi đã bị hủy. Tin nhắn của người dùng được phát sau khi Rocket.Chat nhận tin, tin hệ thống được phát sau khi outbox gửi thành công.

SSE không được coi là kênh bảo đảm: sự kiện phát lúc trình duyệt mất kết nối sẽ không được gửi lại. Thay vào đó, trình duyệt tự kết nối lại sau 3 giây và tải lại danh sách phòng cùng tin nhắn qua REST. Backend gửi tín hiệu giữ kết nối mỗi 25 giây.

### 3.4.6. Hạn chế và hướng khắc phục

Phương án đồng bộ hiện tại còn các hạn chế ở Bảng 3.21.

| Hạn chế                                                                                                                                                                                                 | Hướng khắc phục                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Thông báo thành công đến sau khi giao dịch đã hết hạn hoặc bị hủy chỉ được ghi sự kiện: khoản phí không được ghi nhận và giao dịch không vào danh sách bất thường                                       | Chuyển trường hợp này thành `ANOMALY` để kế toán xử lý                                     |
| Backend chỉ hỏi lại PayOS khi người dùng gọi `sync` cho học phí. Phí nhận lớp của gia sư chưa có đường hỏi lại, và chưa có tác vụ định kỳ, nên webhook bị mất thì trạng thái có thể không được cập nhật | Thêm tác vụ định kỳ đối soát các giao dịch `PENDING` với PayOS cho mọi loại khoản phí      |
| Tin hệ thống có thể bị gửi trùng                                                                                                                                                                        | Gắn cho mỗi tin một mã cố định theo dòng outbox để Rocket.Chat nhận ra tin đã gửi          |
| Tác vụ gửi outbox không khóa dòng và kết nối SSE được giữ trong bộ nhớ, nên hệ thống chỉ chạy đúng với một bản Backend                                                                                  | Khóa dòng bằng `FOR UPDATE SKIP LOCKED`. Chuyển sự kiện qua một kênh trung gian dùng chung |

*Bảng 3.21. Hạn chế của phương án đồng bộ và hướng khắc phục*

---

## Tài liệu tham khảo của chương

[1] H. Garcia-Molina, K. Salem, "Sagas", *Proceedings of ACM SIGMOD*, pp. 249–259, 1987.

[2] C. Richardson, *Microservices Patterns*, Manning, 2018, "Pattern: Transactional outbox". https://microservices.io/patterns/data/transactional-outbox.html
