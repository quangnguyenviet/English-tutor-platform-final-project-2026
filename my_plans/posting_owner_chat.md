# Plan: Lễ tân phụ trách tin đăng và đoạn chat theo tin

Trạng thái: **đã code, chờ người dùng kiểm thử, chưa commit**. Nhánh: `feature/posting-owner-chat` rẽ từ `dev`.
Use case: `USECASE_TIM_GIA_SU.md`.

## Đã chốt

- Mỗi tin phụ huynh đăng có một lễ tân phụ trách; đoạn chat mở từ tin được gán cho người đó.
- Lễ tân không phụ trách chỉ xem được tin sau khi tin đã đăng, không thao tác, không thấy đoạn chat.
- Tin đang chờ duyệt chỉ người phụ trách và Quản trị viên thấy.
- Chỉ Quản trị viên được đổi người phụ trách (tin và đoạn chat).
- Tin không có người phụ trách (tin cũ, tư vấn, nhân viên tạo) giữ quyền như hiện tại.
- Đổi người phụ trách tin thì đổi theo mọi đoạn chat của tin.
- Đổi người phụ trách một đoạn chat thì không đổi người phụ trách tin.
- Vẫn cho chat trực tiếp từ hồ sơ gia sư (cách gán giữ như hiện tại).
- Tin cũ và tin tư vấn không xử lý, không backfill (đang dev, sẽ làm lại DB sau).

## Các bước (mỗi bước kiểm tra xong mới sang bước sau)

1. Migration `V12`: thêm `class_requests.assigned_staff_id` (cho phép trống, FK `users`).
   Không dùng `handled_by` vì bị ghi đè khi đăng, chọn gia sư, ghép lại, hủy.
2. Phụ huynh đăng tin: chọn lễ tân (dùng lại `StaffAssignmentService.pickReceptionist`, tính cả số tin đang giữ),
   lưu vào tin, chỉ thông báo người này. Không có lễ tân hoạt động thì để trống và báo như hiện tại.
3. Gia sư ứng tuyển: chỉ báo lễ tân phụ trách; tin không có người phụ trách thì báo mọi lễ tân.
4. Mở đoạn chat từ tin (`ChatRoomService.openApplicationRoom`): gán lễ tân phụ trách tin.
   Tin không có người phụ trách hoặc người đó bị khóa thì chọn như hiện tại.
5. Quản trị viên đổi người phụ trách tin: API mới, cập nhật tin và mọi đoạn chat của tin,
   ghi lịch sử gán và audit, mời người mới vào phòng Rocket.Chat.
   Gán đoạn chat đơn lẻ (`assignRoom`) giữ nguyên, không đụng tới tin.
6. Phân quyền ở backend: chặn lễ tân không phụ trách đăng, sửa, chọn gia sư, ghép lại, xác nhận ghép, hủy;
   ẩn tin chờ duyệt (danh sách, chi tiết, số đếm). Rà cả các đường khác thao tác lên tin
   (API duyệt/từ chối tin ở màn chat, hàng đợi báo cáo dạy thử, khiếu nại).
7. Giao diện lễ tân/admin: hiện người phụ trách trên tin, ẩn nút thao tác với người không phụ trách; admin có nút **Gán lễ tân** / **Đổi lễ tân**.
8. Kiểm tra lễ tân khác không thấy đoạn chat (danh sách, nội dung, sự kiện realtime).
9. Test BE/FE, build, `docker compose up --build`. Dừng để người dùng kiểm thử, chưa commit.
