# CHƯƠNG 4. CÀI ĐẶT, KIỂM THỬ VÀ ĐÁNH GIÁ

Chương này trình bày việc cài đặt hệ thống EnglishPath theo thiết kế ở Chương 2 và Chương 3: môi trường phát triển và triển khai, cấu trúc mã nguồn, kết quả cài đặt theo từng cổng người dùng, sau đó là kết quả kiểm thử chức năng.

## 4.1. Môi trường phát triển và triển khai phía server

### 4.1.1. Môi trường phát triển

Nhóm phát triển trên máy cá nhân, mỗi thành viên chạy một bản đầy đủ của hệ thống. Các phần mềm cần có được nêu ở Bảng 4.1.

*Bảng 4.1. Yêu cầu môi trường phát triển*

| Phần mềm | Phiên bản | Dùng để |
| --- | --- | --- |
| Docker và Docker Compose | Docker 24+, Compose 2.20+ | Chạy PostgreSQL, MinIO, Rocket.Chat và các dịch vụ còn lại |
| JDK | 21 | Chạy và biên dịch Backend |
| Maven | 3.9.5 trở lên | Build Backend (có sẵn `mvnw` trong dự án) |
| Node.js | 20 | Chạy Frontend ở chế độ phát triển |
| Python và `uv` | 3.11 | Chạy AI Service ngoài Docker khi cần gỡ lỗi |
| Git | – | Quản lý mã nguồn, làm việc theo quy ước nhánh ở `GIT_CONVENTION.md` |

Cấu hình của toàn bộ hệ thống nằm trong một tệp `.env` ở thư mục gốc, tạo bằng cách sao chép từ `.env.example`. Tệp này khai báo thông tin cơ sở dữ liệu, khóa truy cập MinIO, khóa và địa chỉ của nhà cung cấp LLM, thông tin ứng dụng Google OAuth, tài khoản quản trị Rocket.Chat, khóa HMAC cho các luồng gọi ngược và thông tin PayOS. Tệp `.env` không được đưa lên Git. 

Cổng mặc định của các dịch vụ khi chạy trên máy phát triển được nêu ở Bảng 4.2.

*Bảng 4.2. Dịch vụ và cổng mặc định khi chạy trên máy phát triển*

| Dịch vụ     | Địa chỉ                                  | Ghi chú                                                        |
| ----------- | ---------------------------------------- | -------------------------------------------------------------- |
| Frontend    | `http://localhost:5173`                  | `npm run dev` hoặc container Nginx                             |
| Backend     | `http://localhost:8080`                  | Swagger UI tại `/swagger-ui/index.html`                        |
| AI Service  | `http://localhost:8000`                  | `GET /health` kiểm tra hoạt động; tài liệu OpenAPI tại `/docs` |
| PostgreSQL  | `localhost:5432`                         | CSDL `tutor_db`                                                |
| MinIO       | `localhost:9000`, bảng điều khiển `9001` | Kho tệp tương thích S3                                         |
| Rocket.Chat | `http://localhost:3001`                  | Chỉ chạy khi bật profile `messaging`                           |

Có hai cách chạy dự án. Ở cả hai cách, bước chuẩn bị đầu tiên giống nhau: vào thư mục gốc của dự án và tạo tệp cấu hình từ tệp mẫu (sau đó điền các khóa thật như LLM, Google OAuth, PayOS vào `.env`).

```bash
cd English-tutor-platform-final-project-2026
cp .env.example .env
```

**Cách thứ nhất, dùng khi đang viết mã:** chỉ khởi động các dịch vụ hạ tầng bằng Docker Compose, còn Backend và Frontend chạy trực tiếp trên máy để được tải lại nhanh khi sửa mã.

Bước 1. Khởi động PostgreSQL, MinIO và AI Service:

```bash
docker compose up -d postgres minio ai
```

Bước 2. Chạy Backend (mở một terminal mới). Khi khởi động lần đầu, Flyway tự tạo lược đồ và nạp dữ liệu mẫu:

```bash
cd backend
./mvnw spring-boot:run
```

Bước 3. Chạy Frontend (mở một terminal khác):

```bash
cd frontend
npm install
npm run dev
```

Bước 4. Truy cập `http://localhost:5173`. Nếu cần chức năng nhắn tin, bật thêm Rocket.Chat ở terminal gốc:

```bash
docker compose --profile messaging up -d
```

**Cách thứ hai, dùng khi kiểm tra tích hợp:** chạy toàn bộ hệ thống trong Docker, không cần cài JDK hay Node.js trên máy.

```bash
cd English-tutor-platform-final-project-2026
docker compose up --build -d
docker compose ps
```

Sau khi các dịch vụ ở trạng thái `healthy`, truy cập `http://localhost:5173`. Để xem nhật ký của một dịch vụ, dừng hoặc xóa dữ liệu, dùng các lệnh sau:

```bash
docker compose logs -f backend
docker compose down
docker compose down -v
```

Lệnh cuối (`down -v`) xóa cả dữ liệu PostgreSQL và MinIO để khởi tạo lại từ đầu. Trên cơ sở dữ liệu mới, hệ thống có sẵn các tài khoản mẫu cho từng vai trò (`admin`, `support-staff`, `accountant`, `tutor`, `student`, `parent`) với mật khẩu `123456`, dùng để thao tác thử và chụp ảnh ở mục 4.2.

Toàn bộ hệ thống được mô tả trong một tệp `docker-compose.yml` ở thư mục gốc, khởi chạy bằng lệnh `docker compose up --build -d`. Tệp này khai báo các dịch vụ ở Bảng 4.3.

*Bảng 4.3. Các dịch vụ trong `docker-compose.yml`*

| Dịch vụ                                         | Ảnh / cách build                                         | Phụ thuộc                                       |
| ----------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------- |
| `postgres`                                      | `postgres:16-alpine`, volume `postgres_data`             | –                                               |
| `minio`                                         | `minio/minio`, volume `minio_data`                       | –                                               |
| `ai`                                            | Build từ `ai/Dockerfile` (Python 3.11)                   | –                                               |
| `backend`                                       | Build từ `backend/Dockerfile`                            | `postgres`, `minio`, `ai` ở trạng thái khỏe     |
| `frontend`                                      | Build từ `frontend/Dockerfile`, phục vụ bằng Nginx       | `backend`, `ai`                                 |
| `rocketchat`                                    | `rocket.chat:8.9.1` (profile `messaging`)                | `rocketchat-mongodb-init`, `rocketchat-nats`    |
| `rocketchat-mongodb`, `rocketchat-mongodb-init` | MongoDB 8.0 chạy replica set `rs0` (profile `messaging`) | Khởi tạo replica set trước khi Rocket.Chat chạy |
| `rocketchat-nats`                               | `nats:2.11-alpine` (profile `messaging`)                 | –                                               |

### 4.1.2. Môi trường triển khai 

Link server: https://englishpath.io.vn/

Hệ thống được triển khai thực tế trên một máy chủ ảo của Amazon Web Services (AWS) và có thể truy cập công khai tại địa chỉ:

> **https://englishpath.io.vn**

Để thầy cô thao tác thử, hệ thống có sẵn các tài khoản mẫu cho từng vai trò ở Bảng 4.4, cùng dùng mật khẩu `123456`.

*Bảng 4.4. Tài khoản mẫu dùng để thao tác thử*

| Vai trò | Tên đăng nhập |
| --- | --- |
| Quản trị viên | `admin` |
| Nhân viên hỗ trợ | `support-staff` |
| Kế toán | `accountant` |
| Gia sư | `tutor` |
| Học sinh | `student` |
| Phụ huynh | `parent` |

*Bảng 4.5. Cấu hình máy chủ triển khai*

| Hạng mục            | Giá trị                                          |
| ------------------- | ------------------------------------------------ |
| Nhà cung cấp        | AWS EC2 (Sydney, `ap-southeast-2`)               |
| Hệ điều hành        | Ubuntu 26.04 LTS                                 |
| Cấu hình            | 2 vCPU, 4 GB RAM, ổ đĩa 40 GB                    |
| Phần mềm            | Docker 29, Docker Compose 2.40, Caddy 2.11       |
| Tên miền            | `englishpath.io.vn`, quản lý DNS bằng Cloudflare |
| Cổng mở ra Internet | 22 (SSH), 80 (HTTP), 443 (HTTPS)                 |

Các bước triển khai được thực hiện theo thứ tự sau.

**Bước 1. Tạo máy chủ trên AWS.** Tạo một instance EC2 chạy Ubuntu, gán địa chỉ IP công khai và tạo cặp khóa SSH để đăng nhập. Trong Security Group và tường lửa `ufw` của máy chủ chỉ mở các cổng 22, 80 và 443.

**Bước 2. Cài đặt dự án.** Đăng nhập vào máy chủ bằng SSH, cài Docker rồi tải mã nguồn và chạy toàn bộ hệ thống bằng Docker Compose, giống cách thứ hai ở mục 4.1.1:

```bash
ssh -i ~/.ssh/id_ed25519 ubuntu@<địa-chỉ-IP-máy-chủ>
git clone <địa-chỉ-kho-mã-nguồn> && cd English-tutor-platform-final-project-2026
cp .env.example .env        # điền khóa LLM, Google OAuth, PayOS, mật khẩu CSDL...
docker compose --profile messaging up --build -d
```

Sau bước này, các container `tutor-frontend`, `tutor-backend`, `tutor-ai`, `tutor-postgres`, `tutor-minio` và nhóm Rocket.Chat đều ở trạng thái `healthy`; Frontend lắng nghe ở cổng nội bộ 5173.

**Bước 3. Mua tên miền và trỏ DNS qua Cloudflare.** Mua tên miền `englishpath.io.vn`, chuyển phần quản lý DNS sang Cloudflare, tạo bản ghi `A` cho `englishpath.io.vn` và `www` trỏ về địa chỉ IP của máy chủ. Cloudflare đứng trước máy chủ nên che địa chỉ IP gốc và cung cấp thêm lớp bảo vệ cơ bản.

**Bước 4. Cài Caddy làm reverse proxy.** Caddy nhận các kết nối từ Internet ở cổng 80 và 443, tự động xin và gia hạn chứng chỉ TLS, rồi chuyển yêu cầu vào Frontend ở cổng 5173 (Nginx trong container Frontend tiếp tục chuyển các yêu cầu API đến Backend). Toàn bộ cấu hình chỉ gồm một tệp `/etc/caddy/Caddyfile`:

```text
englishpath.io.vn, www.englishpath.io.vn {
    reverse_proxy 127.0.0.1:5173
}
```

**Bước 5. Cài đặt CI/CD bằng GitHub Actions.** Quy trình được khai báo trong `.github/workflows/ci.yml` gồm hai giai đoạn:

- *CI*: mỗi lần đẩy mã hoặc tạo Pull Request vào nhánh `main` hoặc `dev`, GitHub tự cài phụ thuộc, build và chạy kiểm tra lỗi cú pháp (lint) cho Frontend.
- *CD*: khi mã được gộp vào `main` và CI thành công, job `deploy` kết nối SSH vào máy chủ (địa chỉ, tài khoản và khóa SSH lưu trong GitHub Secrets `SERVER_HOST`, `SERVER_USER`, `SERVER_SSH_KEY`), cập nhật mã nguồn bằng `git pull` rồi chạy `docker compose up -d --build` để dựng lại các dịch vụ và dọn các ảnh Docker cũ.

Nhờ quy trình này, mỗi lần gộp mã vào `main` hệ thống trên `https://englishpath.io.vn` được cập nhật tự động mà không cần thao tác thủ công trên máy chủ.

## 4.2. Kết quả cài đặt

Mục này giới thiệu kết quả cài đặt qua ảnh chụp màn hình theo từng cổng người dùng. 
### 4.2.1. Cổng công khai và Phụ huynh

![Hình 4.1](<Chuong 4/images/Hinh_4.1.png>)

*Hình 4.1. Tìm kiếm gia sư với bộ lọc*

![Hình 4.2](<Chuong 4/images/Hinh_4.2.png>)

*Hình 4.2. Hồ sơ công khai của gia sư*

![Hình 4.3](<Chuong 4/images/Hinh_4.3.png>)

*Hình 4.3. Biểu mẫu đăng tin tìm gia sư của phụ huynh*

![Hình 4.4](<Chuong 4/images/Hinh_4.4.png>)

*Hình 4.4. Quản lý tin đăng và người ứng tuyển*

![Hình 4.5](<Chuong 4/images/Hinh_4.5.png>)

*Hình 4.5. Nhật ký buổi học của con*

### 4.2.2. Cổng Gia sư

![Hình 4.6](<Chuong 4/images/Hinh_4.6.png>)

*Hình 4.6. Đăng ký hồ sơ gia sư*

![Hình 4.7](<Chuong 4/images/Hinh_4.7.png>)

*Hình 4.7. Lịch dạy của gia sư*

![Hình 4.8](<Chuong 4/images/Hinh_4.8.png>)

*Hình 4.8. Không gian lớp học: quản lý buổi học*

![Hình 4.9](<Chuong 4/images/Hinh_4.9.png>)

*Hình 4.9. Nhật ký buổi học*

![Hình 4.10](<Chuong 4/images/Hinh_4.10.png>)

*Hình 4.10. Soạn quiz với trợ lý AI*

![Hình 4.11](<Chuong 4/images/Hinh_4.11.png>)

*Hình 4.11. Nhập quiz từ bộ câu hỏi soạn bằng công cụ AI bên ngoài*

![Hình 4.12](<Chuong 4/images/Hinh_4.12.png>)

*Hình 4.12. Kết quả làm bài của học sinh*

![Hình 4.13](<Chuong 4/images/Hinh_4.13.png>)

*Hình 4.13. Danh sách khoản phí nhận lớp của gia sư*

![Hình 4.14](<Chuong 4/images/Hinh_4.14.png>)

*Hình 4.14. Thanh toán phí nhận lớp bằng mã QR PayOS*

### 4.2.3. Cổng Học sinh

![Hình 4.15](<Chuong 4/images/Hinh_4.15.png>)

*Hình 4.15. Trang tổng quan của học sinh*

![Hình 4.16](<Chuong 4/images/Hinh_4.16.png>)

*Hình 4.16. Không gian lớp học của học sinh: lịch, tài liệu, bài tập*

![Hình 4.17](<Chuong 4/images/Hinh_4.17.png>)

*Hình 4.17. Làm quiz từng câu và nhận phản hồi ngay*

![Hình 4.18](<Chuong 4/images/Hinh_4.18.png>)

*Hình 4.18. Kết quả bài làm và thay đổi điểm Elo*

![Hình 4.19](<Chuong 4/images/Hinh_4.19.png>)

*Hình 4.19. Phiên ôn tập ngắt quãng*

![Hình 4.20](<Chuong 4/images/Hinh_4.20.png>)

*Hình 4.20. Tiến độ học tập và hồ sơ kỹ năng*

### 4.2.4. Cổng Nhân viên hỗ trợ và Quản trị viên

![Hình 4.21](<Chuong 4/images/Hinh_4.21.png>)

*Hình 4.21. Quản lý lớp cần gia sư*

![Hình 4.22](<Chuong 4/images/Hinh_4.22.png>)

*Hình 4.22. Duyệt hồ sơ và quản lý gia sư, học sinh*

![Hình 4.23](<Chuong 4/images/Hinh_4.23.png>)

*Hình 4.23. Quản lý lớp theo giai đoạn (dạy thử, chờ chốt lịch, đang học)*

### 4.2.5. Cổng Kế toán

![Hình 4.24](<Chuong 4/images/Hinh_4.24.png>)

*Hình 4.24. Danh sách khoản phí nhận lớp*

### 4.2.6. Nhắn tin Phụ huynh – Gia sư

![Hình 4.25](<Chuong 4/images/Hinh_4.25.png>)

*Hình 4.25. Phòng chat và đề xuất lớp học*

![Hình 4.26](<Chuong 4/images/Hinh_4.26.png>)

*Hình 4.26. Tin nhắn chứa thông tin liên hệ bị chặn và cảnh báo vi phạm*

![Hình 4.27](<Chuong 4/images/Hinh_4.27.png>)

*Hình 4.27. Nhân viên hỗ trợ theo dõi và phân công xử lý phòng chat*

## 4.3. Kiểm thử

### 4.3.1. Kiểm thử chức năng

*Bảng 4.6. Kịch bản kiểm thử chức năng*

| Mã | Tên trường hợp kiểm thử | Các bước thực hiện | Dữ liệu đầu vào | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| TC-01 | Phụ huynh điền đủ biểu mẫu đăng tin hợp lệ | Đăng nhập phụ huynh → Đăng tin → điền biểu mẫu → Gửi | Môn, trình độ, lịch học, học phí 200.000 đồng/buổi hợp lệ | Tin được tạo ở trạng thái chờ duyệt, hiển thị trong danh sách tin của phụ huynh | Đạt |
| TC-02 | Đăng tin có số điện thoại trong phần mô tả | Điền biểu mẫu, ghi số điện thoại vào mô tả → Gửi | Mô tả chứa `0912 345 678` | Hệ thống từ chối và báo không được ghi thông tin liên hệ | Đạt |
| TC-03 | Nhập học phí dưới 10.000 đồng | Điền biểu mẫu với học phí thấp → Gửi | Học phí 5.000 | Báo lỗi học phí tối thiểu, tin không được tạo | Đạt |
| TC-04 | Gia sư đủ điều kiện ứng tuyển vào tin đang mở | Đăng nhập gia sư (hồ sơ đã duyệt) → Lớp đang cần gia sư → Ứng tuyển | Tin ở trạng thái đang mở, lịch không trùng | Ứng tuyển thành công, phụ huynh thấy gia sư trong danh sách người ứng tuyển | Đạt |
| TC-05 | Gia sư ứng tuyển lần hai vào cùng tin | Ứng tuyển lại vào tin đã ứng tuyển | Cùng gia sư, cùng tin | Hệ thống từ chối, không tạo bản ghi ứng tuyển thứ hai | Đạt |
| TC-06 | Gửi tin nhắn có email trong phòng chat | Phụ huynh mở phòng chat → nhập tin → Gửi | `abc@gmail.com` | Tin bị chặn, bên kia không thấy; người gửi thấy cảnh báo, ghi nhận một vi phạm | Đạt |
| TC-07 | Gia sư gửi đề xuất lớp học, phụ huynh đồng ý | Gia sư gửi đề xuất trong phòng chat → phụ huynh bấm Đồng ý | Lịch học và học phí hợp lệ | Lớp được tạo ở giai đoạn dạy thử, hợp đồng và các buổi học được sinh ra | Đạt |
| TC-08 | Gia sư tạo bài giảng kèm tệp tài liệu | Vào lớp → Bài giảng → Tạo mới → đính kèm tệp | Tiêu đề hợp lệ, tệp PDF | Bài giảng được lưu, học sinh xem và tải được tài liệu | Đạt |
| TC-09 | Tạo bài giảng với tiêu đề trống | Để trống tiêu đề → Lưu | Tiêu đề rỗng | Báo lỗi bắt buộc nhập tiêu đề, không lưu | Đạt |
| TC-10 | Gia sư ghi nhật ký cho buổi học đã diễn ra | Vào lớp → Nhật ký buổi học → chọn buổi → nhập → Lưu | Nội dung đã dạy và nhận xét | Nhật ký được lưu, phụ huynh xem được ở trang nhật ký của con | Đạt |
| TC-11 | Ghi nhật ký với cả hai phần nội dung để trống | Mở form nhật ký → Lưu ngay | Cả hai phần rỗng | Báo lỗi yêu cầu nhập ít nhất một phần, không lưu | Đạt |
| TC-12 | Gia sư nhờ trợ lý AI soạn 5 câu hỏi theo kỹ năng và cấp CEFR | Trang soạn quiz → nhập yêu cầu cho trợ lý | Kỹ năng Từ vựng, cấp A2, 5 câu | Trợ lý trả về đúng 5 câu có đáp án và lời giải thích; gia sư xem lại trước khi lưu | Đạt |
| TC-13 | Học sinh (Elo 1000) trả lời đúng câu A2 | Học sinh làm quiz → chọn đáp án đúng | Elo 1000, câu A2 | Elo tăng 16 điểm (1016), hiện lời giải thích ngay | Đạt |
| TC-14 | Học sinh (Elo 1000) trả lời sai câu A2 | Chọn đáp án sai | Elo 1000, câu A2 | Elo giảm 16 điểm (984), câu sai được đưa vào lịch ôn tập | Đạt |
| TC-15 | Gia sư mở khoản phí chưa đóng và quét mã QR để chuyển đúng số tiền | Gia sư → Thanh toán → mở khoản phí → quét mã bằng ứng dụng ngân hàng | Số tiền đúng như mã QR | PayOS báo thành công, khoản phí chuyển sang đã đóng | Đạt |
| TC-16 | Chuyển thiếu tiền | Quét mã QR nhưng sửa số tiền thấp hơn | Số tiền nhỏ hơn khoản phí | Khoản phí không chuyển sang đã đóng, giao dịch được ghi nhận là bất thường để kế toán xác minh | Đạt |
| TC-17 | Kế toán xử lý hoàn tiền | Kế toán → Hoàn tiền → chọn yêu cầu → Xác nhận | Yêu cầu hoàn tiền hợp lệ | Trạng thái chuyển sang đã hoàn, có ghi nhật ký kiểm toán | Đạt |
| TC-18 | Phụ huynh gửi khiếu nại, nhân viên hỗ trợ tiếp nhận | Phụ huynh gửi khiếu nại → nhân viên hỗ trợ mở và xử lý | Nội dung khiếu nại về một buổi học | Khiếu nại xuất hiện ở danh sách của nhân viên hỗ trợ, đổi trạng thái theo xử lý | Đạt |
| TC-19 | Truy cập trang không đúng vai trò | Đăng nhập học sinh, nhập địa chỉ `/admin` | Tài khoản học sinh | Bị chuyển hướng hoặc báo không có quyền, không xem được dữ liệu | Đạt |
| TC-20 | Đăng nhập sai mật khẩu | Nhập đúng tên đăng nhập, sai mật khẩu | Mật khẩu sai | Báo sai thông tin đăng nhập, không cấp phiên | Đạt |

## 4.4. Kết luận chương 4

Chương này đã trình bày việc cài đặt hệ thống EnglishPath. Toàn bộ hệ thống chạy được bằng một tệp Docker Compose duy nhất, đồng thời hỗ trợ cách chạy từng dịch vụ trên máy phát triển để sửa mã nhanh. Giao diện đã được cài đặt cho đủ các cổng người dùng: cổng công khai, Phụ huynh, Gia sư, Học sinh, Nhân viên hỗ trợ, Quản trị viên và Kế toán, cùng chức năng nhắn tin giữa phụ huynh và gia sư, đều dùng dữ liệu thật qua API.

Các kịch bản kiểm thử chức năng ở mục 4.3 bao quát những luồng chính của hệ thống, từ đăng tin, ứng tuyển, nhắn tin, quản lý lớp học, soạn và làm quiz đến thanh toán phí nhận lớp, kèm các tình huống ngoại lệ như dữ liệu không hợp lệ, tin nhắn chứa thông tin liên hệ, chuyển thiếu tiền hay truy cập sai vai trò. Kết quả cho thấy hệ thống xử lý đúng theo đặc tả ở Chương 2.

Về hạn chế, việc kiểm thử hiện tập trung vào chức năng và chưa có kiểm thử hiệu năng hay kiểm thử với số lượng người dùng lớn; mô-đun AI cũng mới được đánh giá qua các tình huống sử dụng đại diện chứ chưa trên một tập dữ liệu đủ rộng. Đây là cơ sở để đề xuất hướng phát triển ở phần Kết luận và hướng phát triển của quyển đồ án.
