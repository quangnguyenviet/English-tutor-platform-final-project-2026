# Kế hoạch thiết kế — Quản lý hội thoại (Quản trị viên)

> Trạng thái: **đang xây dựng từng bước** — business description đã được người dùng duyệt; design plan chưa được duyệt.
>
> Quy ước: tài liệu này được bổ sung theo từng bước nhỏ. Chưa triển khai code cho đến khi toàn bộ design plan được người dùng duyệt.

## 1. Phạm vi và nguyên tắc thiết kế

### 1.1. Phạm vi triển khai

- Cải tổ màn hình dùng chung cho Lễ tân/Admin tại route `/admin/chat`.
- Giữ nguyên các nghiệp vụ hiện có:
  - xem và xử lý tin đăng;
  - xem hội thoại chỉ đọc;
  - xem/ghi nhận sự kiện kiểm duyệt PII;
  - theo dõi và xử lý lớp dạy thử;
  - xem lịch sử và cập nhật bảng phí theo quyền hiện tại.
- Bổ sung trải nghiệm quản trị hội thoại dạng hai-pane:
  - pane trái: danh sách, tìm kiếm, lọc, sắp xếp, trạng thái và xem trước tin nhắn cuối;
  - pane giữa/phải: hội thoại đang chọn;
  - vùng ngữ cảnh: đề xuất, sự kiện kiểm duyệt, tin đăng/lớp liên quan.
- Nhân sự vẫn chỉ xem nội dung phụ huynh–gia sư; không thêm khả năng gửi tin hoặc tham gia phòng chat.

### 1.2. Nguyên tắc tương thích

- Ưu tiên mở rộng API và DTO hiện có thay vì phá vỡ các endpoint đang được sử dụng.
- Các thao tác ghi hiện có tiếp tục dùng đúng service, kiểm tra trạng thái, audit log và cơ chế khóa hiện tại.
- Dữ liệu transcript tiếp tục được lấy qua backend; frontend không kết nối trực tiếp Rocket.Chat.
- Giao diện phải dùng tiếng Việt 100%, hỗ trợ Light/Dark mode và tuân thủ component/design system hiện có.
- Màn hình phải có trạng thái loading, lỗi, rỗng và responsive; trên màn hình hẹp hai pane chuyển thành danh sách → chi tiết.

### 1.3. Quyết định thiết kế sơ bộ đã chốt

| Quyết định | Nội dung | Trạng thái |
|---|---|---|
| Mô hình màn hình | Một màn hình quản trị hội thoại, không mở transcript bằng popup | Đã chốt theo nghiệp vụ |
| Quyền thao tác | Staff/Admin chỉ đọc transcript; các nút nghiệp vụ vẫn gọi action hiện có | Đã chốt theo nghiệp vụ |
| Nguồn dữ liệu | Mở rộng module messaging hiện có, tái sử dụng `StaffMessagingService` và API client hiện có khi phù hợp | Đề xuất chờ duyệt |
| Phân trang | Danh sách hội thoại cần phân trang hoặc cursor; không tiếp tục phụ thuộc giới hạn cố định 200 bản ghi | Đề xuất chờ duyệt |
| Trạng thái chọn | Có thể deep-link bằng query string nếu không làm thay đổi route `/admin/chat` | Đề xuất chờ duyệt |

## 2. Hiện trạng kỹ thuật làm cơ sở

- Backend đã có controller `/api/v1/staff/chat` và các nhóm endpoint cho postings, rooms, transcript, PII events, trial classes và fee policies.
- `StaffMessagingService` hiện đọc danh sách phòng từ các bảng `chat_rooms`, `parents`, `users`, `class_applications`, `proposal_messages`, `chat_pii_events`.
- DTO phòng hiện có thông tin cặp phụ huynh–gia sư, loại phòng, trạng thái, liên kết tin đăng/đơn ứng tuyển, số đề xuất và số tin PII bị chặn, nhưng chưa có nội dung tin nhắn cuối.
- Frontend hiện tập trung trong `StaffChatPage.jsx`, đang tổ chức theo 5 tab và mở `ChatRoom` trong modal khi xem transcript.
- `messagingApi.js` đã có API client cho toàn bộ nhóm nghiệp vụ staff; cần bổ sung API phục vụ tìm kiếm, phân trang và chi tiết ngữ cảnh nếu thiết kế được duyệt.

## 3. Nội dung cần chốt ở bước tiếp theo

- Hợp đồng dữ liệu của danh sách hội thoại và chi tiết hội thoại.
- Cách chọn trạng thái lọc và ý nghĩa chính xác của từng trạng thái.
- Cách phân trang/tìm kiếm và phạm vi tìm kiếm tên phụ huynh, gia sư, nội dung tin nhắn cuối.

> Dừng bước 1 để người dùng phản hồi trước khi bổ sung thiết kế dữ liệu và bản đồ đọc/ghi DB.
