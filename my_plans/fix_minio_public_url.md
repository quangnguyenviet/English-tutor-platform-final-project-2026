# Plan: Sửa ảnh đại diện và tài liệu không hiển thị (S3_PUBLIC_ENDPOINT)

## Context

`docker-compose.yml` đặt `S3_ENDPOINT=http://minio:9000`. `MinIOStorageService` dùng địa chỉ này cho cả
kết nối nội bộ lẫn link trả cho trình duyệt. Trình duyệt không phân giải được `minio` nên ảnh và tài liệu lỗi.

**Mục tiêu:** tách hai địa chỉ. Kết nối nội bộ giữ `S3_ENDPOINT`, link cho trình duyệt dùng `S3_PUBLIC_ENDPOINT`.

## Bản đồ DB theo thao tác

| Thao tác | Bảng đọc | Bảng ghi |
|---|---|---|
| Upload avatar / chứng chỉ, rồi lưu hồ sơ | `users`, `tutors` | `users.avatar_url`, `tutor_credentials.file_url` (chỉ đổi host của URL lưu) |
| Upload / xem tài liệu buổi học, minh chứng | không đổi | không đổi (link tạm ký lại mỗi lần từ URL đã lưu) |
| Sửa dữ liệu cũ | `users` | `users.avatar_url` (hiện 1 dòng chứa `minio:9000`) |

Không đổi schema, không thêm migration.

## Quyết định thiết kế

1. `FileStorageProperties` thêm `publicEndpoint`. Để trống thì dùng `endpoint`, nên chạy backend ngoài Docker
   và Testcontainers không cần cấu hình gì thêm. Bỏ dấu `/` thừa ở cuối.
2. `storeFile()` ghép URL bằng địa chỉ công khai.
3. `presignedUrl()` cấu hình `S3Presigner` bằng địa chỉ công khai. Ký link không gọi mạng nên backend
   không cần truy cập được địa chỉ này. Không đổi host sau khi ký (sai chữ ký).
4. `s3Client` (tạo bucket, upload, xóa) giữ `endpoint` nội bộ.
5. Dữ liệu cũ sửa bằng một câu SQL chạy tay, không dùng Flyway vì địa chỉ công khai khác nhau theo môi trường.

## Các bước

- **B0.** Tạo nhánh `fix/minio-public-url` từ `dev` (kiểm tra `dev` có đủ các commit cần thiết trước).
- **B1.** `FileStorageProperties.java`: thêm `publicEndpoint` và hàm lấy địa chỉ công khai có fallback.
- **B2.** `MinIOStorageService.java`: sửa `storeFile()`.
- **B3.** `MinIOStorageService.java`: sửa `presignedUrl()`.
- **B4.** `application.yaml`: `public-endpoint: ${S3_PUBLIC_ENDPOINT:}`.
- **B5.** `docker-compose.yml` (service backend):
  `S3_PUBLIC_ENDPOINT: ${S3_PUBLIC_ENDPOINT:-http://localhost:${MINIO_PORT:-9000}}`.
- **B6.** `.env.example`: thêm `S3_PUBLIC_ENDPOINT` kèm chú thích (deploy server phải đặt domain/IP công khai).
- **B7.** Viết test, chạy `cd backend && ./mvnw test`.
- **B8.** `docker compose up -d --build backend`, rồi sửa dòng cũ:
  ```sql
  UPDATE users SET avatar_url = replace(avatar_url, 'http://minio:9000/', 'http://localhost:9000/')
  WHERE avatar_url LIKE 'http://minio:9000/%';
  ```

## Test case (`MinIOStorageServiceTest`, mock `S3Client`, không gọi MinIO thật)

| Hàm | Trường hợp | Kết quả mong đợi |
|---|---|---|
| lấy địa chỉ công khai | có cấu hình | dùng `publicEndpoint` |
| | `null`, rỗng, chỉ khoảng trắng | dùng `endpoint` |
| | có `/` ở cuối | bị bỏ, URL không có `//` |
| `uploadFile` (2 overload) | thành công | URL bắt đầu bằng địa chỉ công khai; `putObject` đúng bucket, key |
| | tệp `null` / rỗng | `IllegalArgumentException`, không gọi `putObject` |
| | dung lượng đúng bằng giới hạn / vượt 1 byte | nhận / từ chối |
| | thiếu hoặc sai content type (overload có kiểm tra) | từ chối |
| `presignedUrl` | đầu vào là key | host công khai, có chữ ký |
| | đầu vào là URL cũ `http://minio:9000/...` | tách đúng key, host công khai |
| | có `contentDisposition`, `contentType` | có trong query |
| `deleteFile` | URL công khai và key trần | xóa đúng key |

## Kiểm thử tay (người dùng)

1. Đăng nhập gia sư, đổi ảnh đại diện, tải lại trang: ảnh hiện.
2. Upload chứng chỉ, bấm mở: xem được.
3. Upload tài liệu PDF và ảnh cho buổi học, xem trên web và tải về.
4. Ảnh đại diện cũ hiện lại sau B8.

## Ngoài phạm vi

- Lưu object key thay vì URL đầy đủ trong DB.
- Chính sách đọc công khai của `credentials/` (ai có link đều xem được, đáng xem lại ở task riêng).

Sau khi xong: dừng chờ người dùng kiểm thử, chưa commit.
