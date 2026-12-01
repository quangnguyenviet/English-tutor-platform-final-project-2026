# Kế hoạch khóa chiều cao trang `/admin/chat`

## Context
Trang `/admin/chat` hiện nằm trong `AppShell` với `main` luôn `overflow-y-auto`, trong khi trang hội thoại vẫn có wrapper và card chưa chiếm đầy vùng chiều cao còn lại. Kết quả là toàn bộ trang có thể cuộn, còn trải nghiệm mong muốn là vùng main cố định theo chiều cao khả dụng bên dưới TopBar; chỉ danh sách hội thoại và danh sách tin nhắn được cuộn nội bộ. Mục tiêu là áp dụng riêng cho trang chat quản trị (đồng thời không phá trang chat gia sư/phụ huynh), giữ responsive trên mobile.

## Phạm vi và cách sửa đề xuất

1. **Nhận diện đúng các trang chat trong `AppShell`**
   - Mở rộng cờ trang tin nhắn tại [frontend/src/components/layout/AppShell.jsx](frontend/src/components/layout/AppShell.jsx) để bao gồm `/admin/chat` và `/receptionist/chat`, thay vì chỉ `/tutor/messages`.
   - Với các route này, đặt `main` ở trạng thái `overflow-hidden`, `min-h-0`; wrapper chứa `<Outlet />` trở thành flex container và chiếm `h-full`, đồng thời bỏ padding dọc ngoài nếu cần để không tạo thêm chiều cao cuộn. Các route khác giữ nguyên `overflow-y-auto` và spacing hiện tại.
   - Giữ cấu trúc `AppShell` đang dùng `h-screen overflow-hidden`, TopBar và vùng `flex-1 min-h-0`; không thay đổi sidebar hay hành vi của các trang dashboard.

2. **Cho trang quản trị hội thoại lấp đầy vùng main**
   - Cập nhật [frontend/src/pages/messaging/StaffChatPage.jsx](frontend/src/pages/messaging/StaffChatPage.jsx): root của `StaffChatPage` dùng `flex h-full min-h-0 flex-col` và padding hiện có được chuyển thành padding phù hợp nhưng không làm vượt chiều cao; `RoomsTab` và card ngoài cũng nhận `h-full min-h-0`.
   - Đổi grid chính từ chỉ `min-h-[560px]` sang `h-full min-h-0`, để hai cột thực sự co theo vùng main. Cột danh sách giữ `flex h-full min-h-0 flex-col`; vùng list và khu vực phân trang tiếp tục là các vùng nội bộ được cuộn/giữ cố định.
   - Cột transcript dùng `flex h-full min-h-0 flex-col`; thanh phân công cố định ở đầu, còn `ChatRoom` nhận phần chiều cao còn lại. Trên màn hình nhỏ, vẫn cho phép bố cục xếp dọc theo hiện trạng và tránh ép chiều cao gây tràn; chỉ các vùng danh sách/tin nhắn có `overflow-y-auto`.
   - Không thay đổi API, dữ liệu, phân trang hay logic chọn/phân công hội thoại.

3. **Bảo đảm vùng tin nhắn giữ đúng điểm cuộn**
   - Kiểm tra [frontend/src/components/messaging/ChatRoom.jsx](frontend/src/components/messaging/ChatRoom.jsx) giữ `flex h-full min-h-0 flex-col` ở root và `min-h-0 flex-1 overflow-y-auto` ở danh sách tin nhắn.
   - Chỉ chỉnh class tối thiểu nếu cần để transcript không bị co sai khi chứa header, lỗi hoặc form; không dùng `scrollIntoView` hay overflow ở cấp document.
   - Vùng nhập tin nhắn (khi tài khoản được phân quyền) và header không cuộn; chỉ message list cuộn.

## DB tables / dữ liệu
- Không có thay đổi backend hoặc thao tác DB trực tiếp; các thay đổi chỉ là CSS/layout frontend.
- Không đọc/ghi bảng DB mới. Các API messaging hiện tại tiếp tục dùng mapping và quyền truy cập sẵn có; không cần sửa migration, controller, service hay DTO.

## Tệp dự kiến thay đổi
- [frontend/src/components/layout/AppShell.jsx](frontend/src/components/layout/AppShell.jsx): nhận diện route chat và khóa overflow/chiều cao wrapper theo trang.
- [frontend/src/pages/messaging/StaffChatPage.jsx](frontend/src/pages/messaging/StaffChatPage.jsx): áp dụng `h-full min-h-0` cho root/card/grid/các cột, giữ scroll nội bộ.
- [frontend/src/components/messaging/ChatRoom.jsx](frontend/src/components/messaging/ChatRoom.jsx): chỉ chỉnh class nếu kiểm tra thực tế cho thấy cần để bảo đảm flex chain.

## Verification
1. Chạy lint/build frontend hoặc script kiểm tra hiện có.
2. Mở `http://localhost:5173/admin/chat` ở desktop: vùng main không cuộn; card chat vừa vùng bên dưới TopBar; danh sách hội thoại cuộn riêng; transcript cuộn riêng; header, thanh phân công và paginator/input không bị trôi.
3. Kiểm tra danh sách dài và tin nhắn dài; đổi phòng, tìm kiếm, phân trang và tải tin cũ hơn để xác nhận scroll không kéo toàn trang.
4. Kiểm tra mobile và route `/receptionist/chat`; xác nhận bố cục không tràn ngang và các vùng scroll vẫn dùng được.
5. Smoke test các route khác trong `AppShell` (dashboard và `/tutor/messages`) để bảo đảm chúng vẫn giữ hành vi scroll hiện tại.
