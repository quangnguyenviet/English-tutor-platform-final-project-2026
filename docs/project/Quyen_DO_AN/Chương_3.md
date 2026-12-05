# CHƯƠNG 3. KIẾN TRÚC VÀ GIẢI PHÁP KỸ THUẬT

Chương này giới thiệu các kiểu kiến trúc phần mềm, sau đó trình bày kiến trúc tổng thể của hệ thống EnglishPath và các quyết định kiến trúc chính, mỗi quyết định kèm bối cảnh, các phương án đã cân nhắc và hệ quả. Phần cuối trình bày phương án đồng bộ dữ liệu giữa các kho.

## 3.1. Các kiểu kiến trúc phần mềm

Trước khi trình bày kiến trúc của hệ thống, mục này tóm tắt ba kiểu kiến trúc thường được cân nhắc cho phần Backend của một ứng dụng Web.

**Monolith** đóng gói toàn bộ ứng dụng thành một khối triển khai và một CSDL. Cách này đơn giản và các nghiệp vụ liên quan dễ nằm chung một giao dịch, nhưng mã nguồn dễ phụ thuộc chéo khi hệ thống lớn dần.

**Microservices** chia ứng dụng thành nhiều dịch vụ nhỏ, mỗi dịch vụ có CSDL riêng và triển khai độc lập [1]. Đổi lại, hệ thống phải giải quyết giao tiếp qua mạng, giao dịch phân tán và vận hành nhiều dịch vụ. Fowler khuyến nghị bắt đầu bằng monolith và chỉ tách khi ranh giới nghiệp vụ đã rõ [2].

**Modular Monolith** là phương án trung gian: một khối triển khai, một CSDL, nhưng mã nguồn chia thành các module theo nghiệp vụ và module chỉ gọi nhau qua giao diện dịch vụ công khai. Cách này để ngỏ khả năng tách dịch vụ về sau.

Bảng 3.1 so sánh ba kiểu kiến trúc theo các tiêu chí liên quan đến đề tài.

*Bảng 3.1. So sánh ba kiểu kiến trúc*

| Tiêu chí | Monolith | Modular Monolith | Microservices |
| --- | --- | --- | --- |
| Đơn vị triển khai | Một | Một | Nhiều |
| Cơ sở dữ liệu | Một, dùng chung | Một, có thể chia theo module | Mỗi dịch vụ một CSDL |
| Giao dịch nhiều nghiệp vụ | Cục bộ, đơn giản | Cục bộ, đơn giản | Phân tán, phức tạp |
| Ranh giới mã nguồn | Dễ bị phá vỡ | Rõ nếu giữ đúng quy tắc | Rõ (tách tiến trình) |
| Chi phí vận hành | Thấp | Thấp | Cao |
| Phù hợp | Ứng dụng nhỏ | Ứng dụng vừa, nhóm nhỏ | Hệ thống lớn, nhiều nhóm |

Hệ thống EnglishPath chọn Modular Monolith cho Backend; bối cảnh, lý do và hệ quả của lựa chọn này được trình bày ở ADR-01 (mục 3.3.2).

## 3.2. Kiến trúc tổng thể

### 3.2.1. Sơ đồ các khối hệ thống

Hệ thống gồm ba khối ứng dụng do nhóm phát triển (Frontend, Backend, AI Service), ba khối hạ tầng tự triển khai (PostgreSQL, MinIO, Rocket.Chat) và ba dịch vụ bên ngoài (nhà cung cấp LLM, cổng thanh toán PayOS, đăng nhập Google). Hình 3.1 thể hiện các khối và hướng gọi giữa chúng; Bảng 3.2 nêu vai trò của từng khối.

*Hình 3.1. Sơ đồ các khối của hệ thống EnglishPath*

```mermaid
flowchart LR
    subgraph Client["Trình duyệt"]
        FE["Frontend<br/>React SPA"]
    end

    subgraph App["Khối ứng dụng"]
        BE["Backend<br/>Spring Boot<br/>(Modular Monolith)"]
        AI["AI Service<br/>FastAPI, không lưu trạng thái"]
    end

    subgraph Infra["Hạ tầng tự triển khai"]
        PG[("PostgreSQL<br/>nguồn sự thật")]
        S3[("MinIO<br/>kho tệp S3")]
        RC["Rocket.Chat<br/>+ ứng dụng pii-guard"]
        MG[("MongoDB, NATS<br/>nội bộ Rocket.Chat")]
    end

    subgraph Ext["Dịch vụ bên ngoài"]
        LLM["Nhà cung cấp LLM"]
        PAY["PayOS"]
        GG["Google OAuth"]
    end

    FE -->|"REST + JWT, SSE"| BE
    FE -.->|"tải tệp theo đường dẫn<br/>Backend trả về"| S3
    FE -.->|"trang đăng nhập"| GG
    FE -.->|"trang thanh toán"| PAY
    BE -->|JDBC| PG
    BE -->|"API S3"| S3
    BE -->|"REST nội bộ"| AI
    AI --> LLM
    BE -->|REST| RC
    RC -->|"webhook ký HMAC"| BE
    RC --- MG
    BE -->|"tạo liên kết thanh toán"| PAY
    PAY -->|"webhook ký HMAC"| BE
    BE -->|"đổi mã xác thực"| GG
```

*Bảng 3.2. Vai trò các khối trong hệ thống*

| Khối | Công nghệ | Vai trò |
| --- | --- | --- |
| Frontend | React 19, React Router 7, Vite, Tailwind CSS v4 | Một ứng dụng trang đơn (SPA) phục vụ mọi cổng; mọi lời gọi API chỉ tới Backend |
| Backend | Java 21, Spring Boot 3.2.2, Spring Security, Spring Data JPA, Flyway | Cổng API duy nhất của hệ thống; chứa toàn bộ nghiệp vụ, phân quyền, ghi lịch sử thao tác; điều phối các khối còn lại |
| AI Service | Python, FastAPI, Pydantic | Nhận yêu cầu soạn quiz từ Backend, gọi LLM, kiểm định câu hỏi theo lược đồ rồi trả kết quả; không có CSDL riêng |
| PostgreSQL | PostgreSQL 16 | CSDL nghiệp vụ duy nhất, là nguồn sự thật của mọi trạng thái |
| MinIO | MinIO (tương thích S3) | Lưu tệp: ảnh đại diện, chứng chỉ, tài liệu buổi học, minh chứng khiếu nại |
| Rocket.Chat | Rocket.Chat 8.9.1, ứng dụng `pii-guard` | Lưu và truyền tin nhắn phụ huynh – gia sư; `pii-guard` phát hiện thông tin liên hệ trong tin nhắn và báo về Backend |
| MongoDB, NATS | MongoDB 8.0, NATS 2.11 | Thành phần nội bộ của Rocket.Chat; hệ thống không đọc hay ghi trực tiếp |
| PayOS | Cổng thanh toán | Sinh mã QR thanh toán phí nhận lớp, báo kết quả qua webhook |
| Google OAuth | OpenID Connect | Phụ huynh đăng nhập bằng tài khoản Google |

Kiến trúc tuân theo hai ràng buộc:

1. **Mọi lời gọi API của trình duyệt chỉ tới Backend.** Frontend không gọi API của AI Service, MinIO hay Rocket.Chat. Tin nhắn được gửi qua API của Backend, sự kiện thời gian thực (tin mới, đề xuất lớp học, trạng thái phòng chat) được đẩy về trình duyệt qua kết nối SSE (Server-Sent Events) cũng của Backend. Trình duyệt chỉ truy cập trực tiếp ba nơi khác, đều theo đường dẫn do Backend trả về (nét đứt trong Hình 3.1): tải tệp từ MinIO (liên kết ký có hạn cho tệp riêng tư, đường dẫn công khai cho ảnh đại diện và chứng chỉ), chuyển tới trang của Google khi phụ huynh đăng nhập, và mở trang thanh toán của PayOS khi gia sư chọn thanh toán qua trang thay vì quét mã QR.
2. **PostgreSQL là nguồn sự thật duy nhất.** Mọi trạng thái nghiệp vụ (hồ sơ, lớp học, quiz, điểm Elo, khoản phí, giao dịch thanh toán, ánh xạ phòng chat) chỉ do Backend ghi vào PostgreSQL. Các kho khác chỉ giữ dữ liệu phụ: Rocket.Chat giữ nội dung tin nhắn, MinIO giữ nội dung tệp, PayOS giữ giao dịch phía ngân hàng. Cách giữ các kho này khớp với PostgreSQL được trình bày ở mục 3.4.

Hai luồng gọi ngược vào Backend đều đi qua endpoint công khai riêng và được xác thực bằng chữ ký HMAC-SHA256 thay vì JWT: ứng dụng `pii-guard` trên Rocket.Chat báo sự kiện chặn thông tin liên hệ về `/api/v1/internal/chat/pii-events`, và PayOS báo kết quả thanh toán về `/api/v1/webhooks/payos`.

Ở môi trường phát triển, các khối hạ tầng và AI Service chạy bằng Docker Compose; Rocket.Chat cùng MongoDB, NATS nằm trong một profile riêng (`messaging`) nên chỉ khởi động khi cần chức năng nhắn tin. Backend và Frontend chạy trực tiếp trên máy phát triển. Chi tiết triển khai được trình bày ở mục 4.1.

### 3.2.2. Tổ chức module Backend

Backend là một ứng dụng Spring Boot duy nhất, tổ chức theo kiểu Modular Monolith: mã nguồn chia thành các module theo nghiệp vụ, tất cả chạy trong cùng một tiến trình và dùng chung một CSDL. Gói gốc gồm ba phần:

- `module`: 12 module nghiệp vụ (Bảng 3.3).
- `shared`: thành phần dùng chung cho mọi module, gồm định dạng phản hồi (`ApiResponse`, `PageResponse`), danh mục mã lỗi (`ErrorCode`), ngoại lệ nghiệp vụ (`AppException`), bộ xử lý lỗi tập trung (`GlobalExceptionHandler`) và các tiện ích kiểm tra dữ liệu.
- `infrastructure`: cấu hình kỹ thuật, gồm cấu hình bảo mật và giải mã JWT, bộ lọc trạng thái tài khoản, tài liệu OpenAPI và khởi tạo dữ liệu ban đầu.

*Bảng 3.3. Các module nghiệp vụ của Backend*

| Module | Nghiệp vụ chính |
| --- | --- |
| `auth` | Đăng nhập, phát hành và thu hồi JWT, đăng nhập Google cho phụ huynh |
| `user` | Tài khoản người dùng |
| `tutor` | Hồ sơ gia sư và các thông tin con (chứng chỉ, chuyên môn, giá, lịch rảnh, khu vực), duyệt hồ sơ, tìm kiếm công khai, dịch vụ lưu tệp |
| `matching` | Yêu cầu tìm gia sư, đăng tin, ứng tuyển, chọn gia sư, tạo tài khoản học sinh |
| `classroom` | Lớp học, lịch dạy thử, báo cáo dạy thử, lịch cố định, kiểm tra trùng ca, buổi học, tài liệu, nhật ký buổi học |
| `quiz` | Quiz và câu hỏi, gọi AI Service, nhập quiz từ JSON |
| `student` | Cổng học sinh: làm quiz, cập nhật Elo, hồ sơ kỹ năng, thẻ ôn tập |
| `messaging` | Phòng chat, đề xuất lớp học, ánh xạ tài khoản Rocket.Chat, outbox tin hệ thống, SSE, phân công lễ tân theo dõi chat |
| `payment` | Khoản phí nhận lớp, giao dịch và sự kiện PayOS, xác thực webhook |
| `complaint` | Khiếu nại và yêu cầu hoàn tiền |
| `staff` | Quản lý nhân sự (lễ tân, kế toán) |
| `audit` | Ghi lịch sử thao tác |

Mỗi module tự chia lớp theo vai trò: `controller` nhận yêu cầu HTTP, `api` chứa DTO yêu cầu và phản hồi, `service` chứa nghiệp vụ và ranh giới giao dịch (`@Transactional`), `repository` truy cập dữ liệu, `domain` chứa entity JPA (với module dùng JPA). Một số module có thêm gói riêng cho tích hợp bên ngoài: `quiz/ai` (client gọi AI Service), `messaging/rocketchat` (client gọi Rocket.Chat), `messaging/pii` (nhận diện thông tin liên hệ), `payment/gateway` (client PayOS và kiểm chữ ký).

Về truy cập dữ liệu, hệ thống dùng hai cách: entity JPA với Spring Data, và câu lệnh SQL viết trực tiếp qua `JdbcTemplate`. Các module `user`, `tutor`, `staff`, `audit` chỉ dùng JPA; `classroom`, `matching`, `messaging`, `quiz`, `student` chỉ dùng `JdbcTemplate`; `auth`, `payment`, `complaint` dùng JPA là chính và có một lớp dùng `JdbcTemplate`. Cả hai cách cùng dùng một nguồn dữ liệu nên vẫn nằm chung giao dịch.

Các module gọi nhau bằng cách gọi thẳng lớp service của module khác, trong cùng giao dịch với nghiệp vụ đang chạy. Hình 3.2 thể hiện các phụ thuộc giữa service của các module (không vẽ `audit`, vì mọi module nghiệp vụ trừ `auth` và `user` đều gọi `AuditLogService`).

*Hình 3.2. Phụ thuộc giữa các module Backend qua lớp service*

```mermaid
flowchart LR
    auth --> messaging
    classroom --> matching
    classroom --> tutor
    complaint --> matching
    complaint --> tutor
    matching --> payment
    messaging --> matching
    messaging --> payment
    quiz --> student
    student --> classroom
```

Đồ thị phụ thuộc giữa các service không có vòng. Ví dụ, khi lễ tân chọn gia sư ứng tuyển (`matching`), các bước tạo lớp học dạy thử, tạo khoản phí nháp (`payment`) và ghi lịch sử thao tác (`audit`) chạy trong cùng một giao dịch, nên nếu một bước lỗi thì toàn bộ bị hủy.

Ranh giới giữa các module chưa được giữ chặt ở tầng truy cập dữ liệu. Quy tắc đặt ra ban đầu là một module chỉ gọi service của module khác, không dùng repository của module khác. Trên thực tế, 10 module dùng trực tiếp `UserRepository` của module `user`, và một số module đọc repository của module khác: `auth`, `matching`, `classroom` đọc `TutorRepository`; `classroom` đọc thêm `StorageTierRepository` (module `tutor`); `tutor` đọc `ClassroomQueryRepository` (module `classroom`); `complaint` đọc `PaymentRepository` (module `payment`) và `StaffClassRequestQueryRepository` (module `matching`). Vì vậy, nếu tính cả các phụ thuộc qua repository thì có vòng giữa `classroom` và `tutor`: `classroom` gọi service của `tutor`, còn `tutor` đọc repository của `classroom`. Ảnh hưởng của điều này được phân tích trong ADR-01 (mục 3.3.2).

### 3.2.3. Chuẩn giao tiếp API

Backend cung cấp REST API cho Frontend theo các quy ước chung ở Bảng 3.4. Hệ thống có 26 controller với 185 phương thức xử lý endpoint.

*Bảng 3.4. Quy ước REST API của Backend*

| Hạng mục | Quy ước |
| --- | --- |
| Tiền tố và phiên bản | Các endpoint nghiệp vụ bắt đầu bằng `/api/v1` (riêng `UserController` còn dùng đường dẫn `/users`, không có tiền tố), nhóm theo đối tượng hoặc cổng: `/api/v1/public/**` (không cần đăng nhập), `/api/v1/tutors/**`, `/api/v1/students/**`, `/api/v1/staff/**`, `/api/v1/admin/**`, `/api/v1/chat/**`, `/api/v1/webhooks/**`… |
| Định dạng phản hồi | Mọi phản hồi bọc trong `ApiResponse` gồm ba trường `code`, `message`, `result`. Thành công có `code = 1000`; trường mang giá trị null không được trả về |
| Phân trang | Danh sách trả về `PageResponse` gồm `items`, `page` (bắt đầu từ 0), `size`, `totalItems`, `totalPages` |
| Lỗi | Nghiệp vụ ném `AppException` kèm một giá trị của `ErrorCode`. `ErrorCode` gắn mỗi lỗi với một mã số, một thông điệp và một mã HTTP; hiện có 209 mã lỗi. `GlobalExceptionHandler` chuyển ngoại lệ thành `ApiResponse` với mã HTTP tương ứng: 400 dữ liệu không hợp lệ, 401 chưa xác thực, 403 không đủ quyền, 404 không tìm thấy, 409 chuyển trạng thái không hợp lệ hoặc xung đột |
| Kiểm tra đầu vào | DTO yêu cầu dùng Bean Validation (`@NotNull`, `@Size`…); lỗi kiểm tra trả 400 |
| Xác thực | JWT ký bằng HS512, gửi trong tiêu đề `Authorization: Bearer`. Token truy cập hết hạn sau 3600 giây; token bị thu hồi khi đăng xuất được lưu lại để từ chối |
| Phân quyền | Vai trò nằm trong JWT dưới dạng `ROLE_<vai trò>`, phần lớn kiểm tra ở từng phương thức bằng `@PreAuthorize`; một số controller (ví dụ API giao dịch PayOS bất thường) kiểm tra vai trò ngay trong mã. Sáu vai trò: `ADMIN`, `RECEPTIONIST`, `ACCOUNTANT`, `TUTOR`, `STUDENT`, `PARENT`. Quan hệ giữa người dùng và dữ liệu (gia sư chỉ xem lớp của mình…) kiểm tra thêm ở service (mục 3.7) |
| Chuyển trạng thái | Dùng động từ trong đường dẫn với `POST`, ví dụ `/approve`, `/reject`, `/cancel` |
| Tài liệu API | Sinh tự động bằng springdoc-openapi, xem qua Swagger UI |

API nội bộ giữa Backend và AI Service dùng tiền tố `/api/v1/ai`; endpoint chính là `POST /api/v1/ai/quiz/chat`. Backend đặt thời gian chờ đọc 60 giây cho lời gọi này; quá thời gian thì trả lỗi để giao diện cho gia sư thử lại.

## 3.3. Các quyết định kiến trúc (ADR)

### 3.3.1. Mẫu ADR và bảng tổng hợp

Mỗi quyết định kiến trúc quan trọng được ghi thành một bản ghi quyết định kiến trúc (ADR, Architecture Decision Record) theo mẫu ở Bảng 3.5. Phần quan trọng nhất là các phương án đã cân nhắc, vì nó cho biết vì sao hệ thống không đi theo hướng khác.

*Bảng 3.5. Mẫu bản ghi quyết định kiến trúc*

| Mục | Nội dung |
| --- | --- |
| Mã, tiêu đề | Mã ADR và tên quyết định |
| Trạng thái | Đã chấp nhận, hoặc bị thay thế bởi một ADR khác |
| Bối cảnh | Vấn đề cần giải quyết và các ràng buộc |
| Các phương án | Các lựa chọn đã cân nhắc |
| Quyết định | Phương án được chọn |
| Lý do | Vì sao chọn phương án đó thay vì các phương án còn lại |
| Hệ quả | Ảnh hưởng tích cực, tiêu cực và điều kiện cần xem lại quyết định |

Sáu ADR được trình bày ở các mục 3.3.2 đến 3.3.7 và tổng hợp trong Bảng 3.6. Các quyết định kỹ thuật ở phạm vi hẹp hơn được trình bày cùng phần cài đặt của chúng: đồng bộ PostgreSQL – Rocket.Chat bằng Transactional Outbox (mục 3.4), máy trạng thái tập trung và khóa hàng khi kiểm tra trùng ca (mục 3.5), lược đồ câu hỏi chung cho hai chế độ sinh quiz và tham số Elo (mục 3.6), phân quyền theo vai trò và theo quan hệ lớp học (mục 3.7).

*Bảng 3.6. Tổng hợp các quyết định kiến trúc*

| Mã | Quyết định | Phương án được chọn | Trạng thái |
| --- | --- | --- | --- |
| ADR-01 | Kiểu kiến trúc của Backend | Modular Monolith | Đã chấp nhận |
| ADR-02 | Vị trí gọi LLM | AI Service riêng, không lưu trạng thái | Đã chấp nhận |
| ADR-03 | Hạ tầng nhắn tin | Rocket.Chat tự triển khai | Đã chấp nhận |
| ADR-04 | Nơi lưu tệp | MinIO tương thích S3; tệp riêng tư truy cập qua liên kết ký có hạn | Đã chấp nhận |
| ADR-05 | Quản lý lược đồ CSDL | Flyway, Hibernate chỉ kiểm tra (`validate`) | Đã chấp nhận |
| ADR-06 | Thu phí nhận lớp | Cổng thanh toán PayOS | Đã chấp nhận, thay cho luồng nộp minh chứng thủ công |

### 3.3.2. ADR-01: Modular Monolith cho Backend

Quyết định đầu tiên là cách tổ chức Backend, vì nó chi phối cách các nghiệp vụ giữ nhất quán dữ liệu với nhau (Bảng 3.7).

*Bảng 3.7. ADR-01: Modular Monolith cho Backend*

| Mục | Nội dung |
| --- | --- |
| Trạng thái | Đã chấp nhận |
| Bối cảnh | Nhóm có ba thành viên, quỹ thời gian ngắn, hệ thống phục vụ một trung tâm. Nhiều nghiệp vụ phải ghi đồng thời vào dữ liệu của nhiều nhóm chức năng, ví dụ chọn gia sư phải đổi trạng thái yêu cầu, tạo lớp dạy thử, tạo khoản phí nháp và ghi lịch sử thao tác; các bước này phải cùng thành công hoặc cùng bị hủy |
| Các phương án | A. Monolith thông thường, không chia module. B. Modular Monolith: một ứng dụng, một CSDL, mã chia module theo nghiệp vụ. C. Microservices: mỗi nhóm nghiệp vụ là một dịch vụ có CSDL riêng |
| Quyết định | Chọn B |
| Lý do | So với C, phương án B giữ được giao dịch cục bộ của PostgreSQL cho các nghiệp vụ trải nhiều module, không phải xử lý giao dịch phân tán, và chỉ có một đơn vị triển khai nên phù hợp với nhóm nhỏ. So với A, phương án B có ranh giới mã theo nghiệp vụ (Bảng 3.1) |
| Hệ quả | Tích cực: các nghiệp vụ trải nhiều module chạy trong một giao dịch; chỉ có một ứng dụng Backend để chạy và gỡ lỗi. Tiêu cực: ranh giới module chưa được giữ ở tầng truy cập dữ liệu: 10 module đọc thẳng `UserRepository`, một số module đọc repository của `tutor`, `classroom`, `payment`, `matching`, và giữa `classroom` với `tutor` có phụ thuộc vòng (mục 3.2.2). Muốn tách một module thành dịch vụ riêng thì phải viết lại các truy vấn này thành lời gọi service. Ranh giới hiện chỉ dựa vào quy ước, mã nguồn chưa có công cụ kiểm tra tự động. Xem lại khi hệ thống phục vụ nhiều trung tâm hoặc có nhiều nhóm phát triển độc lập |

Như vậy, với ADR-01 các nghiệp vụ trải nhiều module chạy trong một giao dịch, còn ranh giới module hiện chỉ được giữ ở tầng service.

### 3.3.3. ADR-02: Tách AI Service không lưu trạng thái

Quyết định về nơi đặt lời gọi LLM, phần duy nhất của hệ thống phụ thuộc vào một mô hình bên ngoài, được ghi ở Bảng 3.8.

*Bảng 3.8. ADR-02: Tách AI Service không lưu trạng thái*

| Mục | Nội dung |
| --- | --- |
| Trạng thái | Đã chấp nhận |
| Bối cảnh | Chức năng soạn quiz phải gọi LLM của nhà cung cấp bên ngoài. Lời gọi này chậm hơn nhiều so với một API nghiệp vụ, có thể lỗi hoặc hết thời gian chờ, và cần thử nghiệm prompt nhiều lần trong quá trình phát triển |
| Các phương án | A. Backend Java gọi LLM trực tiếp. B. Tách một AI Service riêng, chỉ Backend gọi vào, không có CSDL |
| Quyết định | Chọn B. AI Service viết bằng Python, FastAPI; nhận yêu cầu soạn quiz kèm hồ sơ kỹ năng của học sinh (định danh bằng mã học sinh thay cho họ tên) và các tin nhắn gần nhất do Backend gửi, trả về danh sách câu hỏi đã kiểm định theo lược đồ |
| Lý do | (1) Cô lập lỗi và độ trễ của LLM: LLM chậm hoặc lỗi chỉ ảnh hưởng chức năng soạn quiz; Backend đặt thời gian chờ 60 giây và các nghiệp vụ khác vẫn chạy bình thường. (2) Giữ PostgreSQL là nguồn sự thật: AI Service không lưu dữ liệu và không gọi ngược Backend, mọi quiz chỉ được lưu sau khi Backend nhận kết quả; đổi nhà cung cấp LLM (API tương thích OpenAI hoặc Anthropic) chỉ bằng biến môi trường. (3) Phân công song song: thành viên phụ trách AI phát triển và thử prompt độc lập với Backend |
| Hệ quả | Tích cực: AI Service không có trạng thái nên khởi động lại hoặc thay thế không mất dữ liệu; lịch sử hội thoại do Backend gửi kèm mỗi lượt. Tiêu cực: thêm một dịch vụ phải triển khai và một bước gọi mạng; hợp đồng dữ liệu giữa hai bên phải giữ khớp ở hai ngôn ngữ (DTO Java và lược đồ Pydantic). Endpoint của AI Service chưa có xác thực, trong khi cổng 8000 đang được mở ra máy chủ trong cấu hình Docker Compose; biến hạn mức chi phí LLM hằng tháng đã khai báo nhưng mã nguồn chưa sử dụng. Khi triển khai thật cần đóng cổng hoặc thêm khóa xác thực giữa Backend và AI Service |

Điểm cốt lõi của ADR-02 là AI Service không giữ dữ liệu nào, nên mọi kết quả của LLM chỉ trở thành dữ liệu của hệ thống sau khi Backend nhận và lưu.

### 3.3.4. ADR-03: Dùng Rocket.Chat làm hạ tầng nhắn tin

Quyết định về hạ tầng nhắn tin giữa phụ huynh và gia sư được ghi ở Bảng 3.9.

*Bảng 3.9. ADR-03: Dùng Rocket.Chat làm hạ tầng nhắn tin*

| Mục | Nội dung |
| --- | --- |
| Trạng thái | Đã chấp nhận |
| Bối cảnh | Phụ huynh và gia sư cần nhắn tin trực tiếp, có lịch sử và cập nhật thời gian thực. Trước khi lớp được ghép chính thức, trung tâm cần ngăn hai bên trao đổi số điện thoại, email để giữ quá trình ghép lớp trên hệ thống |
| Các phương án | A. Tự viết chức năng chat bằng WebSocket trong Spring. B. Dùng dịch vụ chat trả phí (Firebase, Stream, Sendbird…). C. Rocket.Chat mã nguồn mở, tự triển khai |
| Quyết định | Chọn C. Rocket.Chat chỉ giữ nội dung tin nhắn; phòng chat, đề xuất lớp học và quyền truy cập do Backend quản lý trong PostgreSQL. Người dùng không đăng nhập Rocket.Chat trực tiếp mà đi qua API của Backend |
| Lý do | (1) Có sẵn tính năng chat: lưu lịch sử, truyền tin thời gian thực, REST API; nhóm không phải tự viết và kiểm thử phần này như ở phương án A. (2) Chặn thông tin liên hệ trên máy chủ: cơ chế ứng dụng (Apps-Engine) cho phép ứng dụng `pii-guard` kiểm tra tin nhắn ngay trên máy chủ chat. (3) Dữ liệu ở máy chủ của trung tâm: tự triển khai, không tính phí theo người dùng, tin nhắn không nằm ở bên thứ ba như phương án B. (4) Nhóm đã chạy thử nghiệm (spike) trước khi chọn: dựng Rocket.Chat bằng Docker, kiểm tra tạo phòng, gửi tin, đọc lịch sử qua REST và nhận tin thời gian thực |
| Hệ quả | Tích cực: giảm khối lượng tự viết; tách được nội dung tin nhắn khỏi CSDL nghiệp vụ. Tiêu cực: thêm ba thành phần hạ tầng (Rocket.Chat, MongoDB, NATS); dữ liệu nằm ở hai kho nên phải có cơ chế đồng bộ, được giải quyết bằng Transactional Outbox và đối soát định kỳ (mục 3.4). Rocket.Chat 8.9 chặn gửi tin nếu máy chủ không gửi được báo cáo sử dụng về nhà phát triển và không có giấy phép, nên môi trường không có Internet cần giấy phép phù hợp trước khi triển khai |

Với ADR-03, nội dung tin nhắn nằm ở Rocket.Chat còn mọi dữ liệu nghiệp vụ của chức năng nhắn tin vẫn nằm ở PostgreSQL; cái giá phải trả là bài toán đồng bộ giữa hai kho được giải quyết ở mục 3.4.

### 3.3.5. ADR-04: Lưu tệp ở MinIO, tệp riêng tư truy cập qua liên kết ký có hạn

Quyết định về nơi lưu tệp và cách người dùng truy cập tệp được ghi ở Bảng 3.10.

*Bảng 3.10. ADR-04: Lưu tệp ở MinIO*

| Mục | Nội dung |
| --- | --- |
| Trạng thái | Đã chấp nhận |
| Bối cảnh | Hệ thống lưu nhiều loại tệp: ảnh đại diện và chứng chỉ của gia sư, tài liệu buổi học, minh chứng khiếu nại; một yêu cầu tải lên tối đa 60 MB. Một số tệp chỉ được xem bởi người có quan hệ với lớp học, ví dụ học sinh chỉ lấy được tài liệu của buổi học của mình |
| Các phương án | A. Lưu trên đĩa của máy chạy Backend. B. Lưu dạng BLOB trong PostgreSQL. C. Dịch vụ lưu trữ S3 trên đám mây. D. MinIO tự triển khai, tương thích API S3 |
| Quyết định | Chọn D. Tệp tải lên đi qua Backend để kiểm tra định dạng và dung lượng rồi được ghi vào MinIO; CSDL chỉ lưu khóa của tệp. Tệp riêng tư (tài liệu buổi học, minh chứng khiếu nại) được tải xuống bằng liên kết ký có hạn do Backend cấp sau khi kiểm tra quyền; liên kết tài liệu buổi học hết hạn sau 10 phút. Hai thư mục ảnh đại diện và chứng chỉ được đặt quyền đọc công khai |
| Lý do | (1) Không làm nặng CSDL: nội dung tệp không nằm trong PostgreSQL như phương án B, nên sao lưu CSDL gọn. (2) Dùng API S3: Backend gọi MinIO qua thư viện AWS SDK, có thể chuyển sang dịch vụ S3 đám mây (phương án C) chỉ bằng biến môi trường. (3) Chạy cục bộ, không tốn phí: MinIO chạy trong Docker Compose, môi trường của ba thành viên giống nhau, không cần tài khoản đám mây. (4) Phân quyền bằng liên kết ký: với tệp riêng tư, Backend chỉ kiểm tra quyền và cấp liên kết, nội dung tệp được tải thẳng từ MinIO mà không đi qua Backend |
| Hệ quả | Tích cực: tách dữ liệu tệp khỏi CSDL nghiệp vụ; liên kết bị lộ chỉ dùng được trong thời gian ngắn. Ảnh đại diện và chứng chỉ được chủ ý để đọc công khai vì trang hồ sơ gia sư công khai cần hiển thị chúng cho phụ huynh. Tiêu cực: chứng chỉ của hồ sơ chưa được duyệt cũng đọc được nếu biết đường dẫn. Nếu giao dịch nghiệp vụ bị hủy sau khi tệp đã được ghi vào MinIO thì tệp trở thành tệp mồ côi; hệ thống chưa có tác vụ dọn các tệp này |

Theo ADR-04, quyền truy cập tệp được chia làm hai mức: tệp hiển thị trên hồ sơ công khai được đọc tự do, còn tệp gắn với lớp học và khiếu nại chỉ tải được qua liên kết ký sau khi Backend kiểm tra quyền.

### 3.3.6. ADR-05: Quản lý lược đồ CSDL bằng Flyway

Quyết định về cách quản lý thay đổi lược đồ CSDL được ghi ở Bảng 3.11.

*Bảng 3.11. ADR-05: Quản lý lược đồ CSDL bằng Flyway*

| Mục | Nội dung |
| --- | --- |
| Trạng thái | Đã chấp nhận |
| Bối cảnh | Ba thành viên cùng thay đổi lược đồ CSDL trong suốt quá trình phát triển. Lược đồ dùng nhiều ràng buộc ở mức CSDL: phiên bản 1 có 102 ràng buộc CHECK và 10 chỉ mục duy nhất một phần (partial unique index) của PostgreSQL, ví dụ mỗi cặp phụ huynh – gia sư chỉ có một phòng chat trực tiếp (`uq_chat_rooms_direct_pair`, chỉ áp dụng cho dòng có `room_type = 'DIRECT'`) |
| Các phương án | A. Để Hibernate tự tạo và sửa bảng (`ddl-auto: update`). B. Liquibase. C. Flyway với các tệp SQL thuần |
| Quyết định | Chọn C. Mỗi thay đổi lược đồ là một tệp SQL có số phiên bản, Flyway chạy khi Backend khởi động; Hibernate đặt ở chế độ `validate`, chỉ kiểm tra entity khớp với bảng chứ không sửa bảng |
| Lý do | (1) Lược đồ có phiên bản: mọi thay đổi là một tệp trong Git, được xem lại qua Pull Request, máy của ba thành viên cùng một lược đồ. (2) Viết được các ràng buộc như chỉ mục duy nhất một phần bằng SQL thuần, điều mà phương án A không tạo ra. (3) Tránh Hibernate tự sửa bảng: ở chế độ `validate`, entity lệch với bảng thì ứng dụng báo lỗi ngay khi khởi động thay vì tự thay đổi dữ liệu thật. (4) Flyway đơn giản hơn Liquibase: không phải học định dạng changelog riêng, Spring Boot tích hợp sẵn |
| Hệ quả | Tích cực: lược đồ tái tạo được trên mọi máy từ các tệp migration. Tiêu cực: quy tắc không sửa tệp migration đã chạy chỉ là quy ước của nhóm. Trong quá trình phát triển, khi chuyển luồng thu phí sang PayOS (ADR-06), nhóm đã gộp toàn bộ các tệp migration cũ thành một tệp lược đồ mới để loại bỏ các bảng và cột của luồng nộp minh chứng; CSDL phát triển tạo từ lược đồ cũ phải tạo lại. Lược đồ hiện tại gồm sáu phiên bản: phiên bản 1 tạo 48 bảng, phiên bản 2 nạp dữ liệu mẫu, các phiên bản 3 đến 6 là thay đổi phát sinh sau đó. Khi đã có dữ liệu thật, mọi thay đổi phải thêm tệp migration mới, không được gộp lại |

ADR-05 làm cho lược đồ CSDL tái tạo được từ mã nguồn; đổi lại, lần gộp migration nêu trên buộc mọi CSDL đã tạo trước đó phải tạo lại từ đầu.

### 3.3.7. ADR-06: Thanh toán tự động qua PayOS thay cho minh chứng thủ công

Quyết định thay luồng thu phí nhận lớp thủ công bằng cổng thanh toán được ghi ở Bảng 3.12.

*Bảng 3.12. ADR-06: Thanh toán phí nhận lớp qua PayOS*

| Mục | Nội dung |
| --- | --- |
| Trạng thái | Đã chấp nhận, thay cho luồng nộp minh chứng thủ công |
| Bối cảnh | Trong luồng cũ, gia sư chuyển khoản rồi nộp ảnh biên lai, lễ tân có thể thu hộ, kế toán đối chiếu sao kê rồi bấm xác nhận. Luồng này nhiều thao tác thủ công, chậm, dễ sai và có rủi ro biên lai giả |
| Các phương án | A. Giữ luồng nộp minh chứng và kế toán xác nhận thủ công. B. Cổng thanh toán PayOS: sinh mã QR có sẵn số tiền và mã đơn, nhận kết quả qua webhook. C. Đối soát sao kê ngân hàng tự động: đọc sao kê rồi khớp nội dung chuyển khoản với khoản phí |
| Quyết định | Chọn B |
| Lý do | So với A: khoản phí chỉ được ghi nhận đã thanh toán khi có giao dịch PayOS hợp lệ, loại bỏ bước duyệt tay và rủi ro biên lai giả. So với C: (1) khó có API sao kê của ngân hàng cho tài khoản thông thường; (2) khớp theo nội dung chuyển khoản dễ sai khi người chuyển gõ nhầm, trong khi mã QR của PayOS có sẵn mã đơn và số tiền; (3) PayOS báo kết quả qua webhook có chữ ký và có môi trường thử, hệ thống không phải tự quét sao kê định kỳ |
| Hệ quả | Tích cực: khoản phí tự chuyển sang đã thanh toán khi webhook báo thành công và đủ tiền; mỗi thay đổi trạng thái giao dịch được ghi thành một bản ghi mới trong bảng sự kiện (ứng dụng chỉ thêm bản ghi, không cập nhật hay xóa; CSDL chưa có ràng buộc chặn việc sửa); webhook được kiểm chữ ký HMAC-SHA256 và xử lý lũy đẳng nhờ ràng buộc duy nhất trên khóa lũy đẳng (cột `idempotency_key`, chi tiết ở mục 3.4.4). Tiêu cực: phụ thuộc một dịch vụ bên ngoài; giao dịch thiếu tiền (`ANOMALY`) hoặc không khớp mã đơn (`ORPHAN`) vẫn phải được kế toán hoặc quản trị viên gắn thủ công. Khi PayOS báo giao dịch bị hủy hoặc thất bại, khoản phí vẫn ở trạng thái đang chờ nên gia sư chưa tạo lại được mã QR; hạn chế này được phân tích ở mục 3.4.6 |

Với ADR-06, trạng thái đã thanh toán của khoản phí chỉ do webhook PayOS hợp lệ hoặc thao tác gắn thủ công của kế toán, quản trị viên tạo ra, không còn do người dùng tự khai báo.

## 3.4. Phương án đồng bộ dữ liệu

### 3.4.1. Các kho dữ liệu và nguyên tắc nguồn sự thật duy nhất

Dù Backend chỉ có một CSDL nghiệp vụ, một số thao tác phải ghi cả ra bên ngoài CSDL đó. Bảng 3.13 liệt kê các kho dữ liệu và cách mỗi kho liên hệ với PostgreSQL.

*Bảng 3.13. Các kho dữ liệu của hệ thống*

| Kho | Dữ liệu lưu giữ | Liên hệ với PostgreSQL |
| --- | --- | --- |
| PostgreSQL | Mọi dữ liệu và trạng thái nghiệp vụ | Nguồn sự thật |
| Rocket.Chat | Nội dung tin nhắn | Cột `chat_rooms.rocket_room_id` trỏ tới phòng trên Rocket.Chat |
| MinIO | Nội dung tệp | PostgreSQL lưu khóa của tệp |
| PayOS | Đơn thanh toán và giao dịch phía cổng thanh toán | Mã đơn (`provider_order_code`) trong bảng giao dịch |

Khi một nghiệp vụ phải ghi vào hai hệ thống không chung giao dịch, ta có bài toán **ghi kép** (dual write): một bên ghi thành công còn bên kia lỗi, hai bên lệch nhau. Ví dụ, phụ huynh từ chối đề xuất lớp học thì Backend phải đổi trạng thái đề xuất trong PostgreSQL và gửi một tin hệ thống vào phòng chat trên Rocket.Chat. Nếu gửi tin ngay trong lúc xử lý, Rocket.Chat tạm lỗi sẽ làm hỏng thao tác từ chối; còn nếu tin đã gửi mà giao dịch bị hủy thì phòng chat báo một việc không xảy ra.

Hệ thống giữ nguyên tắc: trạng thái nghiệp vụ chỉ được quyết định bởi dữ liệu trong PostgreSQL, dữ liệu ở các kho khác là dữ liệu phụ. MinIO được phân tích trong ADR-04; mục này tập trung vào Rocket.Chat, PayOS và việc báo thay đổi tới trình duyệt.

### 3.4.2. Đồng bộ PostgreSQL – Rocket.Chat bằng Transactional Outbox

Ba cách xử lý ghi kép được cân nhắc ở Bảng 3.14.

*Bảng 3.14. Các phương án xử lý ghi kép*

| Phương án | Cách làm | Đánh giá với hệ thống |
| --- | --- | --- |
| Giao dịch hai pha (2PC) | Các bên cùng chuẩn bị rồi cùng xác nhận | Rocket.Chat chỉ được gọi qua REST, không tham gia được giao thức này |
| Saga [3] | Chuỗi giao dịch cục bộ, lỗi thì chạy thao tác bù trừ | Phù hợp khi nhiều dịch vụ cùng sở hữu dữ liệu nghiệp vụ; hệ thống chỉ có một CSDL nghiệp vụ |
| Transactional Outbox [4] | Ghi thông điệp cần gửi vào CSDL cùng giao dịch nghiệp vụ, gửi sau | Chỉ cần thêm một bảng và một tác vụ định kỳ |

Hệ thống chọn **Transactional Outbox**. Khi một đề xuất lớp học được đồng ý, bị từ chối, được rút lại hoặc hết hiệu lực, service ghi nội dung tin hệ thống vào bảng `chat_outbox` với trạng thái `PENDING`, trong cùng giao dịch đổi trạng thái đề xuất. Giao dịch bị hủy thì dòng outbox cũng mất; giao dịch thành công thì tin chắc chắn đã được ghi lại để gửi. Một tác vụ định kỳ của Backend đọc các dòng đến hạn và gọi API của Rocket.Chat (Hình 3.3).

*Hình 3.3. Gửi tin hệ thống qua Transactional Outbox*

```mermaid
sequenceDiagram
    participant S as Service nghiệp vụ
    participant DB as PostgreSQL
    participant W as Tác vụ gửi
    participant RC as Rocket.Chat
    S->>DB: Một giao dịch: đổi trạng thái đề xuất, thêm dòng outbox PENDING
    loop 4 giây sau mỗi lượt
        W->>DB: Lấy tối đa 20 dòng PENDING đến hạn
        W->>RC: Gửi tin hệ thống
        alt Gửi thành công
            W->>DB: Đánh dấu SENT
        else Gửi lỗi
            W->>DB: Tăng số lần thử, hẹn lần sau hoặc đánh dấu FAILED
        end
    end
```

Tác vụ dùng cách thăm dò định kỳ nên không cần thêm hạ tầng, đổi lại tin hệ thống đến phòng chat trễ vài giây.

Outbox chỉ áp dụng cho tin hệ thống nói trên. Tin do người dùng gõ và thẻ đề xuất mới được gửi thẳng tới Rocket.Chat trong lúc xử lý yêu cầu, vì người gửi đang chờ kết quả: gửi lỗi thì họ nhận thông báo lỗi và thử lại. Thông báo trong ứng dụng không cần outbox vì được ghi vào bảng `notifications` của chính PostgreSQL.

### 3.4.3. Cơ chế thử lại và đối soát định kỳ

Khi gửi lỗi, dòng outbox không bị bỏ mà được hẹn gửi lại với khoảng chờ tăng gấp đôi (exponential backoff), theo các tham số ở Bảng 3.15.

*Bảng 3.15. Tham số gửi và thử lại của outbox*

| Tham số | Giá trị |
| --- | --- |
| Chu kỳ tác vụ gửi | 4 giây sau khi lượt trước kết thúc |
| Số dòng tối đa mỗi lượt | 20, theo thứ tự tạo |
| Khoảng chờ trước lần thử lại | 20 giây sau lần lỗi đầu, mỗi lần lỗi tiếp theo gấp đôi, tối đa 2560 giây (khoảng 43 phút) |
| Số lần gửi tối đa | 10, sau đó chuyển `FAILED` |
| Đối soát | Mỗi giờ, vào phút 15 |

Tác vụ đối soát làm hai việc. Thứ nhất, đưa mọi dòng `FAILED` về `PENDING` và đặt lại số lần thử, nên tin vẫn được gửi khi Rocket.Chat hoạt động trở lại sau một thời gian dài. Thứ hai, kiểm tra các phòng đang hoạt động có cập nhật trong 7 ngày gần nhất xem còn tồn tại trên Rocket.Chat không; phòng bị mất chỉ được ghi vào log để người vận hành xử lý, hệ thống không tự tạo lại.

Cách làm này bảo đảm gửi **ít nhất một lần** (at-least-once), không bảo đảm đúng một lần: nếu Rocket.Chat đã nhận tin nhưng Backend lỗi hoặc hết thời gian chờ trước khi đánh dấu `SENT`, tin sẽ được gửi lại.

### 3.4.4. Đồng bộ trạng thái thanh toán với PayOS qua webhook

Với PayOS, chiều đồng bộ ngược lại: thay đổi xảy ra ở bên ngoài và PayOS báo về Backend bằng webhook. Khi gia sư yêu cầu thanh toán, Backend tạo đơn trên PayOS, lưu giao dịch `PENDING` kèm mã đơn và chuyển khoản phí sang `PENDING`; nếu mã QR trước đó còn hạn thì dùng lại, không tạo đơn mới. Khi nhận webhook, Backend xử lý theo bốn bước:

1. **Kiểm chữ ký** HMAC-SHA256 trên phần dữ liệu của thông báo; sai chữ ký thì từ chối, không ghi gì vào CSDL.
2. **Tìm giao dịch** theo mã đơn và khóa hàng giao dịch, để hai thông báo của cùng một đơn không được xử lý đồng thời.
3. **Chống xử lý lặp** bằng khóa lũy đẳng ghép từ mã đơn và trạng thái: khóa đã tồn tại thì bỏ qua; cột `idempotency_key` còn có ràng buộc duy nhất.
4. **Cập nhật trong một giao dịch** trạng thái giao dịch, khoản phí và bản ghi sự kiện.

Kết quả phụ thuộc vào tình huống của thông báo (Bảng 3.16).

*Bảng 3.16. Xử lý thông báo từ PayOS*

| Tình huống | Kết quả |
| --- | --- |
| Thành công, số tiền không nhỏ hơn khoản phí | Giao dịch và khoản phí chuyển `PAID` |
| Thành công nhưng thiếu tiền | Giao dịch `ANOMALY`, khoản phí không đổi |
| Không tìm thấy mã đơn | Tạo giao dịch `ORPHAN` |
| Hủy, hết hạn hoặc thất bại | Giao dịch chuyển trạng thái tương ứng, khoản phí vẫn `PENDING` |
| Giao dịch đã rời `PENDING` | Chỉ ghi thêm sự kiện, không đổi trạng thái |

Giao dịch `ANOMALY` và `ORPHAN` được kế toán hoặc quản trị viên gắn thủ công vào một khoản phí chưa thanh toán, với điều kiện số tiền nhận được không nhỏ hơn khoản phí; thao tác này được ghi lịch sử. Trong lúc mã QR đang mở, giao diện của gia sư hỏi lại Backend mỗi 15 giây để hiển thị kết quả.

### 3.4.5. Phát sự kiện thời gian thực qua SSE

Trình duyệt cũng là nơi giữ một bản sao dữ liệu cần được cập nhật. Backend dùng SSE (Server-Sent Events), kênh một chiều từ máy chủ tới trình duyệt, để báo có tin mới, đề xuất thay đổi hoặc trạng thái phòng chat thay đổi.

Với sự kiện gắn với một giao dịch, như đề xuất hay trạng thái phòng, Backend chỉ phát **sau khi giao dịch đã commit**, nên trình duyệt không nhận sự kiện về một thay đổi đã bị hủy. Tin nhắn của người dùng được phát sau khi Rocket.Chat nhận tin, tin hệ thống được phát sau khi outbox gửi thành công.

SSE không được coi là kênh bảo đảm: sự kiện phát lúc trình duyệt mất kết nối sẽ không được gửi lại. Thay vào đó, trình duyệt tự kết nối lại sau 3 giây và tải lại danh sách phòng cùng tin nhắn qua REST. Backend gửi tín hiệu giữ kết nối mỗi 25 giây.

### 3.4.6. Hạn chế và hướng khắc phục

Phương án đồng bộ hiện tại còn các hạn chế ở Bảng 3.17.

*Bảng 3.17. Hạn chế của phương án đồng bộ và hướng khắc phục*

| Hạn chế | Hướng khắc phục |
| --- | --- |
| PayOS báo hủy hoặc thất bại nhưng khoản phí vẫn `PENDING`, gia sư không tạo lại được mã QR | Trả khoản phí về `UNPAID` khi giao dịch kết thúc không thành công |
| Thông báo thành công đến sau khi giao dịch đã hết hạn hoặc bị hủy chỉ được ghi sự kiện: khoản phí không được ghi nhận và giao dịch không vào danh sách bất thường | Chuyển trường hợp này thành `ANOMALY` để kế toán xử lý |
| Backend không chủ động hỏi lại PayOS, nên webhook bị mất thì trạng thái không được cập nhật | Thêm tác vụ đối soát các giao dịch `PENDING` với PayOS |
| Thẻ đề xuất và việc tạo phòng chat gọi Rocket.Chat trước khi giao dịch commit; giao dịch hủy thì còn lại tin hoặc phòng mồ côi | Chuyển sang gửi sau commit; khi tạo phòng, dùng lại phòng cùng tên đã có |
| Tin hệ thống có thể bị gửi trùng | Gắn cho mỗi tin một mã cố định theo dòng outbox để Rocket.Chat nhận ra tin đã gửi |
| Tác vụ gửi outbox không khóa dòng và kết nối SSE được giữ trong bộ nhớ, nên hệ thống chỉ chạy đúng với một bản Backend | Khóa dòng bằng `FOR UPDATE SKIP LOCKED`; chuyển sự kiện qua một kênh trung gian dùng chung |

[MISSING: kết quả kiểm chứng phương án đồng bộ, gồm thí nghiệm dừng Rocket.Chat rồi bật lại để thấy tin được gửi lại, và kiểm thử webhook gửi trùng hoặc đến sai thứ tự; nguồn: nhóm tự chạy, trình bày ở mục 4.4]

---

## Tài liệu tham khảo của chương

*(Đánh số tạm theo chương; khi ghép quyển sẽ gộp vào danh mục Tài liệu tham khảo chung.)*

[1] J. Lewis, M. Fowler, "Microservices", 2014. https://martinfowler.com/articles/microservices.html

[2] M. Fowler, "MonolithFirst", 2015. https://martinfowler.com/bliki/MonolithFirst.html

[3] H. Garcia-Molina, K. Salem, "Sagas", *Proceedings of ACM SIGMOD*, pp. 249–259, 1987.

[4] C. Richardson, *Microservices Patterns*, Manning, 2018; "Pattern: Transactional outbox". https://microservices.io/patterns/data/transactional-outbox.html
