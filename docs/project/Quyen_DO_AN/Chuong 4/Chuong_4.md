# CHƯƠNG 4. CÀI ĐẶT, KIỂM THỬ VÀ ĐÁNH GIÁ

Chương này trình bày việc cài đặt hệ thống EnglishPath theo thiết kế ở Chương 2 và Chương 3: môi trường phát triển và triển khai, cấu trúc mã nguồn, kết quả cài đặt theo từng cổng người dùng, sau đó là kết quả kiểm thử và đánh giá mô-đun AI cùng cơ chế Elo.

## 4.1. Môi trường cài đặt và triển khai

### 4.1.1. Nền tảng và công nghệ sử dụng

Các nền tảng, công nghệ sử dụng trong hệ thống và lý do lựa chọn đã được trình bày ở mục 1.4 (Bảng 1.5). Bảng 4.1 liệt kê phiên bản cụ thể của từng thành phần, lấy từ các tệp cấu hình của dự án (`pom.xml`, `package.json`, `requirements.txt`, `docker-compose.yml`).

*Bảng 4.1. Phiên bản các công nghệ sử dụng trong hệ thống*

| Khối | Thành phần | Phiên bản |
| --- | --- | --- |
| Backend | Java (JDK) | 21 |
| | Spring Boot (Web, Data JPA, Validation, OAuth2 Resource Server) | 3.2.2 |
| | Flyway (core, PostgreSQL) | theo Spring Boot 3.2.2 |
| | springdoc-openapi (Swagger UI) | 2.3.0 |
| | AWS SDK for Java v2 (S3, auth, regions) – kết nối MinIO | 2.25.50 |
| | Lombok, MapStruct | theo `pom.xml` |
| | Công cụ build | Maven 3.9.8 (ảnh Docker `maven:3.9.8-amazoncorretto-21`) |
| Frontend | React, React DOM | 19.2.x |
| | React Router | 7.11.x |
| | Vite | 8.1.x |
| | Tailwind CSS | 4.3.x |
| | Recharts, lucide-react, qrcode | 3.10.x, 1.26.x, 1.5.x |
| | oxlint (kiểm tra mã) | 1.71.x |
| | Node.js | 20 |
| AI Service | Python | 3.11 |
| | FastAPI, Uvicorn, Pydantic | ≥ 0.110, ≥ 0.28, ≥ 2.6 |
| | OpenAI SDK, requests | ≥ 1.30, ≥ 2.31 |
| | uv (trình quản lý gói) | bản mới nhất từ ảnh chính thức |
| Hạ tầng | PostgreSQL | 16 (ảnh `postgres:16-alpine`) |
| | MinIO | ảnh `minio/minio:latest` |
| | Rocket.Chat | 8.9.1 |
| | MongoDB (cho Rocket.Chat) | 8.0 |
| | NATS (cho Rocket.Chat) | 2.11 |
| | Nginx (phục vụ Frontend đã build) | ảnh `nginx:alpine` |
| Kiểm thử | JUnit 5, Mockito, Spring Boot Test, Spring Security Test | theo Spring Boot 3.2.2 |
| | H2 (CSDL trong bộ nhớ), Testcontainers | 2.2.224, 1.19.7 |
| | JaCoCo (đo độ phủ) | 0.8.12 |
| | Node.js test runner (`node --test`) | tích hợp sẵn trong Node.js 20 |

### 4.1.2. Môi trường phát triển

Nhóm phát triển trên máy cá nhân, mỗi thành viên chạy một bản đầy đủ của hệ thống. Các phần mềm cần có được nêu ở Bảng 4.2.

*Bảng 4.2. Yêu cầu môi trường phát triển*

| Phần mềm | Phiên bản | Dùng để |
| --- | --- | --- |
| Docker và Docker Compose | Docker 24+, Compose 2.20+ | Chạy PostgreSQL, MinIO, Rocket.Chat và các dịch vụ còn lại |
| JDK | 21 | Chạy và biên dịch Backend |
| Maven | 3.9.5 trở lên | Build Backend (có sẵn `mvnw` trong dự án) |
| Node.js | 20 | Chạy Frontend ở chế độ phát triển |
| Python và `uv` | 3.11 | Chạy AI Service ngoài Docker khi cần gỡ lỗi |
| Git | – | Quản lý mã nguồn, làm việc theo quy ước nhánh ở `GIT_CONVENTION.md` |

Cấu hình của toàn bộ hệ thống nằm trong một tệp `.env` ở thư mục gốc, tạo bằng cách sao chép từ `.env.example`. Tệp này khai báo thông tin cơ sở dữ liệu, khóa truy cập MinIO, khóa và địa chỉ của nhà cung cấp LLM, thông tin ứng dụng Google OAuth, tài khoản quản trị Rocket.Chat, khóa HMAC cho các luồng gọi ngược và thông tin PayOS. Tệp `.env` không được đưa lên Git. Riêng thanh toán PayOS mặc định tắt (`PAYOS_ENABLED=false`) để thành viên chưa có khóa thương mại vẫn chạy được phần còn lại của hệ thống.

Cổng mặc định của các dịch vụ khi chạy trên máy phát triển được nêu ở Bảng 4.3.

*Bảng 4.3. Dịch vụ và cổng mặc định khi chạy trên máy phát triển*

| Dịch vụ | Địa chỉ | Ghi chú |
| --- | --- | --- |
| Frontend | `http://localhost:5173` | `npm run dev` hoặc container Nginx |
| Backend | `http://localhost:8080` | Swagger UI tại `/swagger-ui/index.html` |
| AI Service | `http://localhost:8000` | `GET /health` kiểm tra hoạt động; tài liệu OpenAPI tại `/docs` |
| PostgreSQL | `localhost:5432` | CSDL `tutor_db` |
| MinIO | `localhost:9000`, bảng điều khiển `9001` | Kho tệp tương thích S3 |
| Rocket.Chat | `http://localhost:3001` | Chỉ chạy khi bật profile `messaging` |

Có hai cách chạy Backend và Frontend. Cách thứ nhất, dùng khi đang viết mã: chỉ khởi động các dịch vụ hạ tầng bằng Docker Compose, rồi chạy `mvn spring-boot:run` cho Backend và `npm run dev` cho Frontend để được tải lại nhanh khi sửa mã. Cách thứ hai, dùng khi kiểm tra tích hợp: chạy toàn bộ trong Docker như mục 4.1.3.

Cấu trúc cơ sở dữ liệu được Flyway tạo tự động khi Backend khởi động. Hiện có năm tệp migration (Bảng 4.4); Hibernate chỉ ở chế độ `validate`, không tự tạo hay sửa bảng. Các tài khoản mẫu cho từng vai trò được nạp bởi migration `V2` để thành viên đăng nhập thử ngay trên cơ sở dữ liệu mới.

*Bảng 4.4. Các migration của cơ sở dữ liệu*

| Tệp | Nội dung |
| --- | --- |
| `V1__create_englishpath_schema.sql` | Tạo toàn bộ lược đồ (53 bảng) |
| `V2__seed_dev_data.sql` | Dữ liệu mẫu: tài khoản theo vai trò, hồ sơ gia sư, lớp, quiz |
| `V3__abnormal_transactions.sql` | Bảng giao dịch thanh toán bất thường |
| `V4__rename_receptionist_to_support_staff.sql` | Đổi tên vai trò lễ tân thành nhân viên hỗ trợ (`SUPPORT_STAFF`) |
| `V5__seed_accounting_admin_test_data.sql` | Dữ liệu mẫu cho cổng Kế toán và Quản trị viên |

### 4.1.3. Triển khai bằng Docker Compose

Toàn bộ hệ thống được mô tả trong một tệp `docker-compose.yml` ở thư mục gốc, khởi chạy bằng lệnh `docker compose up --build -d`. Tệp này khai báo các dịch vụ ở Bảng 4.5.

*Bảng 4.5. Các dịch vụ trong `docker-compose.yml`*

| Dịch vụ | Ảnh / cách build | Kiểm tra sức khỏe (healthcheck) | Phụ thuộc |
| --- | --- | --- | --- |
| `postgres` | `postgres:16-alpine`, volume `postgres_data` | `pg_isready` | – |
| `minio` | `minio/minio`, volume `minio_data` | `mc ready local` | – |
| `ai` | Build từ `ai/Dockerfile` (Python 3.11) | `GET /health` | – |
| `backend` | Build từ `backend/Dockerfile` | Kết nối TCP cổng 8080 | `postgres`, `minio`, `ai` ở trạng thái khỏe |
| `frontend` | Build từ `frontend/Dockerfile`, phục vụ bằng Nginx | – | `backend`, `ai` |
| `rocketchat` | `rocket.chat:8.9.1` (profile `messaging`) | Kết nối cổng 3000 | `rocketchat-mongodb-init`, `rocketchat-nats` |
| `rocketchat-mongodb`, `rocketchat-mongodb-init` | MongoDB 8.0 chạy replica set `rs0` (profile `messaging`) | `ping` | Khởi tạo replica set trước khi Rocket.Chat chạy |
| `rocketchat-nats` | `nats:2.11-alpine` (profile `messaging`) | `/healthz` | – |


### 4.1.4. Tích hợp liên tục với GitHub Actions

Nhóm làm việc theo quy ước nhánh trong `GIT_CONVENTION.md`: nhánh `main` chứa mã đã kiểm thử, nhánh `dev` dùng để tích hợp, mỗi tính năng hoặc lỗi được làm trên nhánh `feature/*` hoặc `fix/*` rẽ từ `dev`. Mã chỉ vào `dev` qua Pull Request có ít nhất một thành viên duyệt, và tên commit theo dạng `<loại>: <mô tả>` (`feat`, `fix`, `infra`, `docs`, `refactor`, `test`, `style`).

## 4.2. Cấu trúc mã nguồn

Mã nguồn được quản lý trong một kho Git duy nhất (monorepo), gồm các thư mục ở Bảng 4.7.

*Bảng 4.7. Cấu trúc thư mục của kho mã nguồn*

| Thư mục | Nội dung |
| --- | --- |
| `backend/` | Ứng dụng Spring Boot (Modular Monolith), `Dockerfile`, mã kiểm thử |
| `frontend/` | Ứng dụng React (SPA), `Dockerfile`, cấu hình Nginx, quy chuẩn giao diện |
| `ai/` | AI Service (FastAPI), `Dockerfile`, `requirements.txt` |
| `rocketchat-apps/` | Ứng dụng `pii-guard` cài vào Rocket.Chat để phát hiện thông tin liên hệ trong tin nhắn |
| `docker/`, `scripts/` | Tập lệnh khởi tạo CSDL, nạp dữ liệu thử, kiểm tra nhanh Rocket.Chat |
| `docs/` | Tài liệu dự án: đặc tả use case, ERD, kiến trúc, kế hoạch triển khai, nội dung đồ án |
| `.github/workflows/` | Quy trình CI |
| `docker-compose.yml`, `.env.example` | Khai báo triển khai và mẫu cấu hình |

**Backend.** Mã nguồn tổ chức theo từng tính năng (package-by-feature) dưới gói `com.mycompany.englishtutor`, gồm ba phần: `module` (12 module nghiệp vụ như đã mô tả ở Bảng 3.3), `shared` (định dạng phản hồi, xử lý lỗi, tiện ích) và `infrastructure` (cấu hình bảo mật, Flyway, OpenAPI). Mỗi module tự chia thành `controller`, `api` (DTO), `service`, `repository`, `domain` và `mapper`. Thư mục tài nguyên chứa `application.yaml` và các migration Flyway.

```text
backend/src/main/java/com/mycompany/englishtutor
├── module
│   ├── auth  user  tutor  matching  classroom  quiz
│   ├── student  messaging  payment  complaint  staff  audit
│   └── <module>/{controller, api, service, repository, domain, mapper}
├── infrastructure/config      # bảo mật, JWT, Flyway, OpenAPI
└── shared/{api, exception, util, validation}
```

**Frontend.** Thư mục `frontend/src` chia theo vai trò sử dụng thay vì theo loại tệp (Bảng 4.8). Toàn bộ định tuyến và bảo vệ tuyến theo vai trò đặt tại `App.jsx`; mọi lời gọi API đi qua các tệp trong `lib/`, nên giao diện không chứa mã gọi mạng rải rác.

*Bảng 4.8. Tổ chức thư mục `frontend/src`*

| Thư mục | Nội dung |
| --- | --- |
| `pages/` | Các trang, chia theo cổng: `guest`, `parent`, `tutor`, `student`, `support-staff`, `accountant`, `admin`, `operations`, `messaging` |
| `components/` | Thành phần dùng chung: `ui` (Button, Badge, Card...), `layout` (AppShell), `landing`, `chat`, `payment`, `charts`... |
| `lib/` | Mô hình dữ liệu, hàm gọi API theo từng nghiệp vụ và các tệp kiểm thử `*.test.js` |
| `context/`, `hooks/` | Ngữ cảnh xác thực, giao diện sáng/tối và các hook dùng chung |
| `index.css` | Biến màu và cấu hình Tailwind, dùng chung cho hai chế độ sáng và tối |

**AI Service.** Chỉ gồm năm tệp Python trong `ai/app/`: `main.py` (các endpoint), `prompt.py` (dựng lời nhắc), `llm.py` (gọi nhà cung cấp LLM), `schemas.py` (lược đồ Pydantic của quiz) và `__init__.py`.

## 4.3. Kết quả cài đặt

Mục này giới thiệu kết quả cài đặt qua ảnh chụp màn hình theo từng cổng người dùng (Bảng 1.3). Ảnh được chụp trên môi trường chạy thử với dữ liệu mẫu và ở chế độ giao diện sáng; toàn bộ giao diện hiển thị bằng tiếng Việt và hỗ trợ cả chế độ sáng, tối. Hệ thống phân quyền theo vai trò nên mỗi cổng nằm dưới một đường dẫn riêng: `/` và `/tutors` (công khai), `/parent`, `/tutor`, `/student`, `/support-staff`, `/accountant` và `/admin`.

### 4.3.1. Cổng công khai và Phụ huynh

Cổng công khai cho phép khách xem thông tin mà không cần đăng nhập. Trang chủ giới thiệu quy trình của trung tâm (Hình 4.1). Khách có thể tìm gia sư theo bộ lọc (Hình 4.2) và xem hồ sơ công khai của từng gia sư (Hình 4.3); hồ sơ công khai không hiển thị thông tin liên hệ, mức giá hay trạng thái xác minh nội bộ. Khách cũng xem được các lớp đang cần gia sư (Hình 4.4).

![Hình 4.1](images/Hinh_4.1.png)

*Hình 4.1. Trang chủ*

![Hình 4.2](images/Hinh_4.2.png)

*Hình 4.2. Tìm kiếm gia sư với bộ lọc*

![Hình 4.3](images/Hinh_4.3.png)

*Hình 4.3. Hồ sơ công khai của gia sư*

![Hình 4.4](images/Hinh_4.4.png)

*Hình 4.4. Danh sách lớp đang cần gia sư*

Để đăng tin tìm gia sư hoặc nhắn tin với gia sư, phụ huynh đăng nhập bằng tài khoản Google (Hình 4.5), không phải tạo mật khẩu riêng. Sau khi đăng nhập, phụ huynh đăng tin qua biểu mẫu nhiều bước (Hình 4.6), theo dõi các tin đã đăng cùng danh sách gia sư ứng tuyển (Hình 4.7) và xem nhật ký buổi học do gia sư ghi (Hình 4.8).

![Hình 4.5](images/Hinh_4.5.png)

*Hình 4.5. Màn hình đăng nhập (có đăng nhập bằng Google)*

![Hình 4.6](images/Hinh_4.6.png)

*Hình 4.6. Biểu mẫu đăng tin tìm gia sư của phụ huynh*

![Hình 4.7](images/Hinh_4.7.png)

*Hình 4.7. Quản lý tin đăng và người ứng tuyển*

![Hình 4.8](images/Hinh_4.8.png)

*Hình 4.8. Nhật ký buổi học của con*

### 4.3.2. Cổng Gia sư

Gia sư đăng ký bằng hồ sơ nhiều bước (thông tin cá nhân, chứng chỉ, chuyên môn, lịch rảnh, khu vực), chờ nhân viên duyệt rồi mới xuất hiện ở trang công khai (Hình 4.9). Sau khi đăng nhập, trang tổng quan cho biết lớp đang dạy, buổi học sắp tới và các việc cần làm (Hình 4.10). Gia sư xem các lớp đang cần gia sư và ứng tuyển (Hình 4.11), quản lý lịch dạy thử và lịch cố định (Hình 4.12).

![Hình 4.9](images/Hinh_4.9.png)

*Hình 4.9. Đăng ký hồ sơ gia sư*

![Hình 4.10](images/Hinh_4.10.png)

*Hình 4.10. Trang tổng quan của gia sư*

![Hình 4.11](images/Hinh_4.11.png)

*Hình 4.11. Lớp đang cần gia sư và ứng tuyển*

![Hình 4.12](images/Hinh_4.12.png)

*Hình 4.12. Lịch dạy của gia sư*

Mỗi lớp có một không gian làm việc riêng với các thẻ: tổng quan, lộ trình, buổi học, lịch, nhật ký, bài tập, tài liệu và tin nhắn. Hình 4.13 là màn hình quản lý buổi học của một lớp, Hình 4.14 là nhật ký buổi học (nội dung đã học, nhận xét, dặn dò) mà phụ huynh xem được.

![Hình 4.13](images/Hinh_4.13.png)

*Hình 4.13. Không gian lớp học: quản lý buổi học*

![Hình 4.14](images/Hinh_4.14.png)

*Hình 4.14. Nhật ký buổi học*

Chức năng hỗ trợ giảng dạy nằm ở phần soạn quiz. Gia sư trò chuyện với trợ lý AI để sinh hoặc sửa các câu hỏi trắc nghiệm A/B/C/D, mỗi câu có đáp án, lời giải thích, cấp độ CEFR và kỹ năng (Hình 4.15). Gia sư có thể rà soát và chỉnh sửa từng câu trước khi giao cho học sinh. Ngoài ra, gia sư có thể dán bộ câu hỏi soạn bằng công cụ AI bên ngoài (ChatGPT, Claude, Gemini) để hệ thống kiểm tra định dạng (Hình 4.16). Sau khi học sinh làm bài, gia sư xem được kết quả từng bài làm (Hình 4.17).

![Hình 4.15](images/Hinh_4.15.png)

*Hình 4.15. Soạn quiz với trợ lý AI*

![Hình 4.16](images/Hinh_4.16.png)

*Hình 4.16. Nhập quiz từ bộ câu hỏi soạn bằng công cụ AI bên ngoài*

![Hình 4.17](images/Hinh_4.17.png)

*Hình 4.17. Kết quả làm bài của học sinh*

Khi lớp được chốt lịch, gia sư nộp phí nhận lớp ở mục Thanh toán (Hình 4.18). Với mỗi khoản phí, gia sư quét mã QR do PayOS sinh ra (hoặc mở trang thanh toán của PayOS) và chuyển khoản như thông thường (Hình 4.19). Khi PayOS gửi thông báo giao dịch hợp lệ về Backend (webhook, mục 3.4.4), khoản phí tự chuyển sang trạng thái đã thanh toán mà không cần ai đối chiếu thủ công.

![Hình 4.18](images/Hinh_4.18.png)

*Hình 4.18. Danh sách khoản phí nhận lớp của gia sư*

![Hình 4.19](images/Hinh_4.19.png)

*Hình 4.19. Thanh toán phí nhận lớp bằng mã QR PayOS*

### 4.3.3. Cổng Học sinh

Tài khoản học sinh do trung tâm cấp. Trang tổng quan hiển thị điểm Elo hiện tại, các bài tập cần làm và lớp đang học (Hình 4.20). Học sinh vào từng lớp để xem lịch, tài liệu và bài tập (Hình 4.21).

![Hình 4.20](images/Hinh_4.20.png)

*Hình 4.20. Trang tổng quan của học sinh*

![Hình 4.21](images/Hinh_4.21.png)

*Hình 4.21. Không gian lớp học của học sinh: lịch, tài liệu, bài tập*

Khi làm quiz, học sinh trả lời từng câu và nhận ngay kết quả đúng/sai kèm lời giải thích (Hình 4.22). Mỗi câu trả lời cập nhật điểm Elo theo công thức ở mục 1.3.3: độ khó của câu hỏi quy từ cấp CEFR (A1 là 800 đến C2 là 1800), điểm khởi đầu của học sinh là 1000 và hệ số K bằng 32. Màn hình kết quả cho thấy số câu đúng và mức thay đổi điểm Elo (Hình 4.23).

![Hình 4.22](images/Hinh_4.22.png)

*Hình 4.22. Làm quiz từng câu và nhận phản hồi ngay*

![Hình 4.23](images/Hinh_4.23.png)

*Hình 4.23. Kết quả bài làm và thay đổi điểm Elo*

Các câu trả lời sai và câu học sinh chọn lưu được đưa vào bộ thẻ ôn tập. Lịch ôn tiếp theo của mỗi thẻ do Backend tính theo thuật toán SM-2: câu sai đến hạn ôn ngay, hai lần đúng đầu tiên cách 1 ngày và 3 ngày, sau đó khoảng cách nhân với hệ số dễ nhớ (khởi đầu 2,5; tối thiểu 1,3; tối đa 60 ngày). Hình 4.24 là phiên ôn tập, Hình 4.25 là trang tiến độ với hồ sơ kỹ năng của học sinh.

![Hình 4.24](images/Hinh_4.24.png)

*Hình 4.24. Phiên ôn tập ngắt quãng*

![Hình 4.25](images/Hinh_4.25.png)

*Hình 4.25. Tiến độ học tập và hồ sơ kỹ năng*

### 4.3.4. Cổng Lễ tân và Quản trị viên

Sau khi đổi tên vai trò (migration `V4`), lễ tân trong hệ thống mang vai trò nhân viên hỗ trợ (`SUPPORT_STAFF`) và dùng đường dẫn `/support-staff`. Quản trị viên (`/admin`) có đầy đủ chức năng của lễ tân và kế toán, cộng thêm quản lý nhân sự.

Việc chính của lễ tân là điều phối ghép lớp. Màn hình lớp cần gia sư liệt kê các yêu cầu theo trạng thái, kèm danh sách gia sư ứng tuyển để lễ tân hỗ trợ chọn khi phụ huynh cần (Hình 4.26). Lễ tân duyệt hoặc từ chối hồ sơ gia sư đăng ký mới và quản lý danh sách gia sư, học sinh (Hình 4.27).

![Hình 4.26](images/Hinh_4.26.png)

*Hình 4.26. Quản lý lớp cần gia sư*

![Hình 4.27](images/Hinh_4.27.png)

*Hình 4.27. Duyệt hồ sơ và quản lý gia sư, học sinh*

Sau khi ghép, lớp đi qua các giai đoạn dạy thử và chốt lịch. Màn hình quản lý lớp gom các lớp theo giai đoạn (Hình 4.28); các báo cáo kết quả dạy thử do gia sư gửi được lễ tân xem và xử lý tại danh sách công việc báo cáo dạy thử (Hình 4.29). Khiếu nại của phụ huynh, gia sư về lớp học được tiếp nhận và xử lý ở màn hình riêng (Hình 4.30).

![Hình 4.28](images/Hinh_4.28.png)

*Hình 4.28. Quản lý lớp theo giai đoạn (dạy thử, chờ chốt lịch, đang học)*

![Hình 4.29](images/Hinh_4.29.png)

*Hình 4.29. Công việc báo cáo kết quả dạy thử*

![Hình 4.30](images/Hinh_4.30.png)

*Hình 4.30. Tiếp nhận và xử lý khiếu nại*

Riêng quản trị viên có trang tổng quan toàn trung tâm (Hình 4.31) và màn hình quản lý nhân sự, nơi quản lý tài khoản của lễ tân và kế toán (Hình 4.32). Mọi thao tác quan trọng của các vai trò này đều được ghi vào lịch sử thao tác (module `audit`).

![Hình 4.31](images/Hinh_4.31.png)

*Hình 4.31. Trang tổng quan của quản trị viên*

![Hình 4.32](images/Hinh_4.32.png)

*Hình 4.32. Quản lý nhân sự*

### 4.3.5. Cổng Kế toán

Kế toán theo dõi dòng tiền của phí nhận lớp mà không phải đối chiếu từng giao dịch bằng tay. Trang tổng quan tóm tắt số khoản phí theo trạng thái và các việc cần xử lý (Hình 4.33). Danh sách khoản phí cho biết mỗi lớp đã thanh toán hay chưa, số tiền và thời điểm ghi nhận (Hình 4.34).

![Hình 4.33](images/Hinh_4.33.png)

*Hình 4.33. Trang tổng quan của kế toán*

![Hình 4.34](images/Hinh_4.34.png)

*Hình 4.34. Danh sách khoản phí nhận lớp*

Giao dịch hợp lệ do PayOS báo về được ghi nhận tự động. Giao dịch thiếu tiền hoặc không xác định được khoản phí không làm khoản phí chuyển sang đã đóng mà được đánh dấu bất thường (UC-08, ngoại lệ E4) để kế toán đối chiếu thủ công. Với trường hợp người chuyển tiền gặp sự cố, ví dụ chuyển nhầm, nhân viên hỗ trợ lập đơn giao dịch bất thường; kế toán xác minh, tải lên minh chứng rồi xác nhận hoặc từ chối đơn (Hình 4.35). Đơn được xác nhận sẽ sinh một khoản hoàn tiền cho người chuyển. Ràng buộc trong cơ sở dữ liệu (migration `V3`) bảo đảm người xác minh phải khác người lập đơn. Kế toán xử lý các khoản hoàn tiền ở màn hình riêng (Hình 4.36).

![Hình 4.35](images/Hinh_4.35.png)

*Hình 4.35. Xác minh đơn giao dịch bất thường*

![Hình 4.36](images/Hinh_4.36.png)

*Hình 4.36. Xử lý hoàn tiền*

### 4.3.6. Nhắn tin Phụ huynh – Gia sư

Phụ huynh và gia sư trao đổi trực tiếp trong hệ thống thay vì qua lễ tân. Danh sách cuộc trò chuyện hiển thị các phòng chat theo tin đăng, kèm tin nhắn gần nhất (Hình 4.37). Trong phòng chat, gia sư gửi đề xuất lớp học dưới dạng thẻ có lịch học và mức phí; phụ huynh chấp nhận hoặc từ chối ngay trong cuộc trò chuyện (Hình 4.38). Tin nhắn được hiển thị theo thời gian thực nhờ kết nối SSE của Backend.

![Hình 4.37](images/Hinh_4.37.png)

*Hình 4.37. Danh sách cuộc trò chuyện của phụ huynh*

![Hình 4.38](images/Hinh_4.38.png)

*Hình 4.38. Phòng chat và đề xuất lớp học*

Để tránh việc hai bên trao đổi ngoài nền tảng, ứng dụng `pii-guard` trên Rocket.Chat phát hiện số điện thoại, email hoặc tài khoản mạng xã hội trong tin nhắn. Tin vi phạm bị ẩn với bên nhận, bên gửi nhận được cảnh báo và mức cảnh báo tăng theo số lần vi phạm (Hình 4.39). Lễ tân được phân công theo dõi các phòng chat, đọc được cả tin bị ẩn, và có thể nhắn riêng cho một bên hoặc cả hai (Hình 4.40).

![Hình 4.39](images/Hinh_4.39.png)

*Hình 4.39. Tin nhắn chứa thông tin liên hệ bị chặn và cảnh báo vi phạm*

![Hình 4.40](images/Hinh_4.40.png)

*Hình 4.40. Lễ tân theo dõi và phân công xử lý phòng chat*

## 4.4. Kiểm thử

Hệ thống được kiểm thử ở ba mức, từ nhỏ đến lớn (Bảng 4.10): kiểm thử đơn vị và tích hợp bằng mã (chạy tự động), kiểm thử API ở tầng Controller, và kiểm thử chức năng theo các use case ở Chương 2.

*Bảng 4.10. Các mức kiểm thử*

| Mức | Đối tượng | Công cụ | Cách chạy |
| --- | --- | --- | --- |
| Đơn vị | Lớp nghiệp vụ, công thức, hàm tiện ích | JUnit 5, Mockito; `node --test` cho Frontend | Tự động, `mvn test` / `node --test` |
| Tích hợp | Repository với CSDL, Controller với bộ lọc bảo mật | Spring Boot Test, `@DataJpaTest`, MockMvc, H2 (chế độ PostgreSQL) | Tự động, `mvn test` |
| API | Mã trạng thái, phân quyền, định dạng phản hồi của từng endpoint | MockMvc; Swagger UI | Tự động và thủ công |
| Chức năng | Các luồng use case từ giao diện | Chạy thủ công theo kịch bản | Thủ công |

### 4.4.1. Kiểm thử đơn vị và tích hợp

**Backend.** Mã kiểm thử nằm trong `backend/src/test`, đặt cùng cấu trúc gói với mã nguồn. Phần lớn là kiểm thử đơn vị của lớp `service`: các phụ thuộc (repository, client bên ngoài) được thay bằng đối tượng giả của Mockito để chỉ kiểm tra nghiệp vụ. Các hàm tính toán thuần túy được kiểm thử trực tiếp, trong đó đáng chú ý là:

- `EloCalculatorTest`, `SpacedRepetitionSchedulerTest`: công thức Elo và lịch ôn tập SM-2 (giá trị Elo không xuống dưới 0, khoảng cách ôn không vượt 60 ngày, hệ số dễ nhớ không dưới 1,3);
- `FeeCalculatorTest`, `SettlementCalculatorTest`: tính phí nhận lớp và số tiền quyết toán khi hủy lớp;
- `PiiDetectorTest`: nhận diện số điện thoại, email, liên kết mạng xã hội trong tin nhắn;
- `PayosSignatureVerifierTest`: kiểm tra chữ ký HMAC của webhook PayOS;
- `ScheduleConflictCheckerTest`, `TrialSessionPlannerTest`: kiểm tra trùng ca và lập lịch dạy thử.

Lớp truy cập dữ liệu được kiểm thử tích hợp bằng `@DataJpaTest` trên H2 ở chế độ tương thích PostgreSQL (tệp `test.properties` tắt Flyway và để Hibernate tạo lược đồ trong bộ nhớ). Ngoài ra có kiểm thử hợp đồng cho client Rocket.Chat (`RocketChatClientContractTest`) và bộ kiểm thử khởi động ứng dụng (`EnglishTutorApplicationTests`).

**Frontend.** Giao diện không kiểm thử từng thành phần mà kiểm thử phần logic được tách ra thành các hàm thuần trong `src/lib/`: mô hình học phí, mức cảnh báo vi phạm của tin nhắn, đọc mã QR VietQR, mô hình nhập quiz, nhóm khoản phí... Có 19 tệp `*.test.js`, chạy bằng trình chạy kiểm thử tích hợp sẵn của Node.js (`node --test`), không cần cài thêm thư viện.

**Kết quả.** Hai bộ kiểm thử được chạy ngày 14/12/2026 trên máy phát triển; kết quả ở Bảng 4.11 và Bảng 4.12.

*Bảng 4.11. Kết quả chạy kiểm thử Backend theo module*

| Module | Lớp kiểm thử | Số ca | Đạt | Không đạt |
| --- | --- | --- | --- | --- |
| `auth` | 2 | 9 | 9 | 0 |
| `classroom` | 7 | 154 | 120 | 34 |
| `complaint` | 7 | 74 | 62 | 12 |
| `matching` | 12 | 104 | 72 | 32 |
| `messaging` | 14 | 87 | 87 | 0 |
| `payment` | 4 | 31 | 31 | 0 |
| `quiz` | 4 | 37 | 37 | 0 |
| `staff` | 1 | 12 | 12 | 0 |
| `student` | 3 | 51 | 51 | 0 |
| `tutor` | 6 | 40 | 28 | 12 |
| `user` | 2 | 6 | 0 | 6 |
| `shared`, `infrastructure`, khởi động ứng dụng | 4 | 17 | 17 | 0 |
| **Tổng** | **66** | **622** | **526 (84,6%)** | **96** |

*Bảng 4.12. Kết quả chạy kiểm thử Backend theo loại*

| Loại | Số ca | Đạt | Không đạt |
| --- | --- | --- | --- |
| Đơn vị, không dùng đối tượng giả | 107 | 107 | 0 |
| Đơn vị, dùng Mockito | 421 | 417 | 4 |
| Repository (`@DataJpaTest`) | 2 | 2 | 0 |
| Controller (MockMvc) | 88 | 0 | 88 |
| Khởi động toàn ứng dụng (`@SpringBootTest`) | 4 | 0 | 4 |
| **Tổng** | **622** | **526** | **96** |

Trong 528 ca kiểm thử đơn vị, 524 ca đạt; 4 ca còn lại thuộc `StaffClassRequestServiceTest`, nơi câu lệnh SQL mà ca kiểm thử mong đợi đã khác với mã hiện tại. Các ca không đạt còn lại đều nằm ở những bài kiểm thử phải khởi tạo ngữ cảnh Spring đầy đủ (Controller và khởi động ứng dụng) và chung hai nguyên nhân môi trường, không phải lỗi nghiệp vụ:

1. H2 chưa nhận kiểu dữ liệu `JSONB` của PostgreSQL mà một số thực thể sử dụng, nên không tạo được lược đồ thử nghiệm;
2. Bean `MinIOStorageService` kết nối tới MinIO ở `localhost:9000` ngay khi khởi tạo, nên lỗi khi MinIO chưa chạy.

Do vậy, mức bao phủ của kiểm thử tầng Controller hiện chưa được xác nhận bằng kết quả chạy. Hướng xử lý (chạy kiểm thử trên PostgreSQL thật bằng Testcontainers, tách kết nối MinIO khỏi lúc khởi tạo bean, cập nhật 4 ca lệch SQL) được nêu ở phần Hạn chế của đồ án.

Bộ kiểm thử Frontend gồm 186 ca, đạt 183 và không đạt 3: ca đọc mã VietQR (`vietQr.test.js`), vì kết quả trả về nay có thêm trường mã ngân hàng và tên đầy đủ so với giá trị kỳ vọng cũ; ca phân loại bài theo trạng thái làm (`quizWorkState`); và ca kiểm tra bố cục responsive của hai trang. Cả ba ca đều cho thấy kiểm thử đã lệch so với mã hiện tại và cần rà soát để quyết định sửa kiểm thử hay sửa mã.

### 4.4.2. Kiểm thử API

Các endpoint được kiểm thử ở tầng Controller bằng MockMvc: gửi yêu cầu HTTP giả lập vào Controller cùng chuỗi bộ lọc bảo mật thật, kiểm tra mã trạng thái và nội dung phản hồi mà không cần máy chủ chạy. Mỗi endpoint thường có các ca theo cùng một khuôn:

- **Thành công:** vai trò hợp lệ nhận `200` hoặc `201` kèm dữ liệu đúng định dạng (`ApiResponse`, `PageResponse`);
- **Chưa đăng nhập:** nhận `401`;
- **Sai vai trò:** nhận `403`, ví dụ học sinh gọi API danh sách lớp cần gia sư của gia sư, hoặc kế toán đọc nhật ký buổi học;
- **Dữ liệu không hợp lệ:** nhận `400`, ví dụ thiếu lý do khi từ chối hồ sơ gia sư, thiếu ngày khi tạo buổi dạy thử;
- **Không tìm thấy hoặc sai trạng thái:** nhận `404` hoặc `409`, ví dụ ứng tuyển lần hai vào cùng một tin, duyệt hồ sơ không ở trạng thái chờ duyệt.

Có chín lớp kiểm thử Controller (88 ca) bao gồm các nhóm API: cổng công khai, ứng tuyển và quản lý lớp cần gia sư, lịch học và buổi học, duyệt hồ sơ gia sư, khiếu nại, tài khoản người dùng. Một số ca kiểm tra nguyên tắc bảo mật dữ liệu, chẳng hạn API công khai không trả về giá hay trạng thái xác minh chuyên môn của gia sư, và API tin tuyển không lộ thông tin liên hệ của phụ huynh. Như đã nêu ở mục 4.4.1, các ca này hiện chưa chạy được do lỗi môi trường.

Với các endpoint chưa có kiểm thử tự động, nhóm gọi thử qua Swagger UI do springdoc sinh ra (`/swagger-ui/index.html`), dùng tài khoản mẫu của từng vai trò để kiểm tra phân quyền bằng tay. Hai luồng gọi ngược vào Backend được kiểm tra riêng: chữ ký webhook PayOS bằng `PayosSignatureVerifierTest`, và đường đi tin nhắn qua Rocket.Chat cùng `pii-guard` bằng tập lệnh kiểm tra nhanh `scripts/rocketchat-smoke.mjs`.

### 4.4.3. Kiểm thử chức năng

Kiểm thử chức năng kiểm tra từng use case ở Chương 2 theo hướng hộp đen: thao tác trên giao diện, so sánh kết quả với đặc tả gồm cả luồng chính và ngoại lệ. Bảng 4.13 nêu các kịch bản đại diện; cột cuối ghi bộ kiểm thử tự động bao phủ phần nghiệp vụ tương ứng ở tầng Service.

*Bảng 4.13. Kịch bản kiểm thử chức năng*

| Mã | Use case | Kịch bản | Kết quả mong đợi | Kết quả | Kiểm thử tự động liên quan |
| --- | --- | --- | --- | --- | --- |
| TC-01 | UC-01 | Phụ huynh điền đủ biểu mẫu đăng tin hợp lệ | Tin được gửi, chờ lễ tân duyệt | [Điền] | `PostingOwnerServiceTest` |
| TC-02 | UC-01 | Mô tả mục đích học chứa số điện thoại | Hệ thống từ chối nhận tin, yêu cầu xóa thông tin liên hệ | [Điền] | `PiiDetectorTest` |
| TC-03 | UC-01 | Nhập học phí dưới 10.000 đồng | Báo lỗi ngay tại bước đang nhập | [Điền] | – |
| TC-04 | UC-02 | Gia sư đủ điều kiện ứng tuyển vào tin đang mở | Đơn ứng tuyển được ghi nhận, phụ huynh thấy gia sư trong danh sách | [Điền] | `TutorClassRequestServiceTest` |
| TC-05 | UC-02 | Gia sư ứng tuyển lần hai vào cùng tin | Hệ thống từ chối, báo đã ứng tuyển | [Điền] | `TutorClassRequestControllerTest` |
| TC-06 | UC-03 | Gửi tin nhắn có email trong phòng chat | Tin bị ẩn với bên nhận, người gửi nhận cảnh báo, lễ tân vẫn xem được | [Điền] | `ChatMessageServiceTest`, `InternalPiiServiceTest` |
| TC-07 | UC-03 | Gia sư gửi đề xuất lớp học, phụ huynh đồng ý | Lớp học được tạo, đề xuất chuyển sang đã đồng ý | [Điền] | `ProposalServiceTest` |
| TC-08 | UC-03 | Phụ huynh đồng ý khi lịch của gia sư đã bị trùng | Không tạo lớp, đề xuất hết hiệu lực, báo gia sư gửi lại | [Điền] | `ScheduleConflictCheckerTest` |
| TC-09 | UC-04 | Gia sư tạo bài giảng kèm tệp tài liệu | Bài giảng và tệp được lưu, học sinh của lớp xem được | [Điền] | `ClassOccurrenceServiceTest` |
| TC-10 | UC-04 | Tạo bài giảng với tiêu đề trống | Báo lỗi, không lưu | [Điền] | – |
| TC-11 | UC-05 | Gia sư ghi nhật ký cho buổi học đã diễn ra | Nhật ký được lưu, phụ huynh xem được | [Điền] | `ClassOccurrenceServiceTest` |
| TC-12 | UC-05 | Ghi nhật ký với cả hai phần nội dung để trống | Báo nhật ký không được để trống cả hai phần | [Điền] | – |
| TC-13 | UC-06 | Gia sư nhờ trợ lý AI soạn 5 câu hỏi theo kỹ năng và cấp CEFR | Trả về đúng 5 câu có đủ A/B/C/D, đáp án, lời giải thích, CEFR, kỹ năng | [Điền] | `AiQuizServiceTest`, `AiPayloadSerializationTest` |
| TC-14 | UC-06 | Trợ lý AI không phản hồi (quá 60 giây hoặc thiếu khóa API) | Báo lỗi, cho thử lại, nội dung đang soạn được giữ nguyên | [Điền] | `AiQuizServiceTest` |
| TC-15 | UC-06 | Thêm hoặc bớt câu của quiz đã giao | Hệ thống từ chối | [Điền] | `QuizServiceTest` |
| TC-16 | UC-07 | Học sinh (Elo 1000) trả lời đúng câu A2 | Hiện đúng và lời giải thích; Elo tăng 16 (1000 lên 1016) | [Điền] | `EloCalculatorTest` |
| TC-17 | UC-07 | Học sinh (Elo 1000) trả lời sai câu A2 | Elo giảm 16; câu sai vào bộ thẻ ôn tập, đến hạn ôn ngay | [Điền] | `EloCalculatorTest`, `SpacedRepetitionSchedulerTest` |
| TC-18 | UC-07 | Học sinh (Elo 1000) trả lời đúng câu B2 | Elo tăng 29 (câu khó hơn nên được nhiều điểm hơn) | [Điền] | `EloCalculatorTest` |
| TC-19 | UC-07 | Mở quiz chưa được giao hoặc đã bị thu hồi | Báo quiz không còn khả dụng | [Điền] | `StudentPortalQuizServiceTest` |
| TC-20 | UC-08 | Gia sư mở khoản phí chưa đóng và quét mã QR để chuyển đúng số tiền | Khoản phí tự chuyển sang đã thanh toán sau khi PayOS gửi webhook | [Điền] | `PaymentServiceTest`, `PayosSignatureVerifierTest` |
| TC-21 | UC-08 | Gửi webhook có chữ ký sai | Hệ thống từ chối, không ghi nhận thanh toán | [Điền] | `PayosSignatureVerifierTest` |
| TC-22 | UC-08 | Chuyển thiếu tiền | Giao dịch bị đánh dấu bất thường, khoản phí vẫn chưa đóng | [Điền] | `PaymentTransactionServiceTest` |
| TC-23 | UC-08 | Mở lại khoản phí đã thanh toán | Không tạo mã QR mới, báo đã thanh toán | [Điền] | `PaymentServiceTest` |
| TC-24 | Giao dịch bất thường | Nhân viên hỗ trợ lập đơn, kế toán xác minh và xác nhận | Sinh khoản hoàn tiền; người xác minh khác người lập đơn | [Điền] | `AbnormalTransactionServiceTest` |
| TC-25 | Phân quyền | Học sinh đăng nhập rồi truy cập đường dẫn `/admin` | Không vào được trang quản trị; API quản trị trả 403 | [Điền] | `ClassOccurrenceControllerTest` |

## 4.5. Đánh giá mô-đun AI và cơ chế Elo

> **[CHƯA THỰC HIỆN]** Mục này sẽ được bổ sung sau, gồm: 4.5.1. Chất lượng câu hỏi sinh ra; 4.5.2. Thời gian phản hồi và chi phí; 4.5.3. Mô phỏng sự hội tụ của điểm Elo.

## 4.6. Kết luận chương 4

Chương 4 đã trình bày việc cài đặt hệ thống EnglishPath. Về môi trường, toàn bộ hệ thống chạy được bằng Docker Compose với các dịch vụ PostgreSQL, MinIO, AI Service, Backend, Frontend và nhóm dịch vụ nhắn tin Rocket.Chat (bật riêng bằng profile `messaging`); lược đồ cơ sở dữ liệu gồm 53 bảng được Flyway tạo tự động. Quy trình tích hợp liên tục hiện chỉ chạy kiểm tra Frontend, các công việc cho Backend, AI Service và Docker đã viết nhưng đang tắt.

Mã nguồn tổ chức thành bốn khối trong một kho duy nhất: Backend Modular Monolith với 12 module nghiệp vụ, Frontend React chia theo cổng người dùng, AI Service FastAPI và ứng dụng `pii-guard`. Kết quả cài đặt bao phủ các cổng công khai, phụ huynh, gia sư, học sinh, lễ tân, quản trị viên và kế toán, cùng nhắn tin phụ huynh – gia sư. Các luồng chính ở Chương 2 đã chạy được trên giao diện: đăng tin và ứng tuyển, đề xuất lớp học ngay trong cuộc trò chuyện, nhật ký buổi học, soạn quiz với trợ lý AI, làm quiz với điểm Elo và ôn tập ngắt quãng, thu phí nhận lớp bằng mã QR PayOS kèm xử lý giao dịch bất thường.

Về kiểm thử, Backend có 622 ca, trong đó 526 ca đạt (84,6%); 96 ca chưa đạt, gồm 92 ca khởi tạo ngữ cảnh Spring (Controller, khởi động ứng dụng) lỗi do môi trường kiểm thử (H2 không nhận kiểu `JSONB`, MinIO chưa chạy) và 4 ca đơn vị có kỳ vọng đã lệch so với mã. Frontend có 186 ca, đạt 183. Toàn bộ các ca kiểm thử nghiệp vụ thuần (Elo, ôn tập ngắt quãng, tính phí, nhận diện thông tin liên hệ, kiểm tra chữ ký PayOS) đều đạt. Phần đánh giá riêng cho mô-đun AI và cơ chế Elo (mục 4.5) sẽ được bổ sung sau. Phần Kết luận tiếp theo tổng hợp kết quả đạt được, hạn chế và hướng phát triển của đề tài.
