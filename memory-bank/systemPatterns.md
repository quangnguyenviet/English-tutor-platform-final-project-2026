# System Patterns — EnglishPath

## Kiến trúc tổng thể
- `frontend/`: SPA React, giao tiếp với Backend.
- `backend/`: cổng API duy nhất, chứa nghiệp vụ, RBAC và audit log.
- `ai/`: FastAPI stateless, chỉ Backend gọi qua mạng nội bộ.
- PostgreSQL: dữ liệu nghiệp vụ, migration bằng Flyway.
- Rocket.Chat: nhắn tin phụ huynh–gia sư.
- MinIO: hạ tầng lưu trữ được khai báo trong Docker Compose.

## Backend
Tổ chức package theo feature dưới `com.mycompany.englishtutor.module`:
`auth`, `user`, `tutor`, `matching`, `classroom`, `quiz`, `payment`, `complaint`, `student`, `staff`, `messaging`, `audit`.

Mỗi module ưu tiên các package `controller`, `service`, `api`, `domain`, `repository`, và `mapper` khi cần. Code dùng chung chỉ đặt trong `shared` khi thực sự được nhiều module sử dụng.

## Bảo mật và phân quyền
- JWT cho xác thực API.
- Vai trò backend: `ADMIN`, `RECEPTIONIST`, `ACCOUNTANT`, `TUTOR`, `STUDENT`; luồng phụ huynh Google được mô tả ở tài liệu sản phẩm.
- Ghi audit log cho hoạt động vận hành quan trọng.
- AI chỉ nhận mã học sinh ẩn danh, hồ sơ kỹ năng và dữ liệu quiz cần thiết; không gửi tên/SĐT.

## Dữ liệu và migration
- Flyway tự chạy khi Backend khởi động.
- Migration mới dùng tên `V<version>__<description>.sql`.
- Không sửa migration đã merge.
- Thay đổi bảng phải cập nhật `docs/project/ERD.md` theo quy ước README; file này hiện chưa có trong working tree và cần xác minh vị trí/phiên bản.

## Frontend UI
- Tailwind CSS v4, design system “Midnight Academic”.
- Tái sử dụng component tại `frontend/src/components/ui/`.
- Icon dùng `lucide-react`, không dùng emoji.
- Mọi màn hình phải hỗ trợ sáng/tối, responsive và nội dung tiếng Việt.
