# Plan: Thông báo và badge (tin nhắn, đăng tin)

Trạng thái: **đã code, chờ kiểm thử**. Nhánh: `fix/parent-ui` rẽ từ `fix/posting-trial-flow`.

## 0. Gốc nhánh (đã rẽ lại theo đề xuất)

Đã rẽ lại `fix/parent-ui` từ `fix/posting-trial-flow` để có commit `41bc10c`. Cần merge nhánh đó vào `dev` trước PR này.

## 1. Phạm vi đã chốt

- Đăng tin xong chỉ hiện toast. Chuông và badge chỉ dành cho dữ liệu từ người khác gửi đến; tin nhắn không cần toast.
- Tin nhắn mới: chỉ chuông và badge, không toast.
- Gia sư cũng nhận thông báo và badge tin nhắn.

## 2. Backend (không cần migration)

1. `ChatMessageService.send`: tạo thông báo `CHAT_ROOM` tiêu đề "Tin nhắn mới" cho phụ huynh/gia sư **được thấy tin và không phải người gửi**.
   - Tin nhân viên gửi: báo theo `audience`. Tin bị chặn PII: không báo.
   - Mỗi người, mỗi phòng chỉ một thông báo "Tin nhắn mới" chưa đọc: có rồi thì cập nhật nội dung và thời gian.
   - Nội dung: "<Tên người gửi> vừa nhắn tin cho bạn." (không chép nội dung tin nhắn).
   - Lỗi khi ghi thông báo chỉ ghi log, không làm hỏng việc gửi tin.
2. `ChatMessageService.markRead`: đánh dấu đã đọc mọi thông báo `CHAT_ROOM` của người đó ở phòng này.
3. `ParentPostingService`: không tạo thông báo cho chính người đăng.
4. Không thêm API: frontend dùng `POST /notifications/{id}/read` sẵn có.
5. `ProposalAcceptService`: bỏ thông báo "Đã tạo lớp dạy thử" gửi cho chính phụ huynh, frontend hiện toast thay thế. Gia sư vẫn nhận thông báo.

## 3. Frontend

1. Dùng chung một nguồn thông báo (provider) cho chuông và menu, tránh nhiều vòng polling 20 giây.
2. `NotificationBell`: thay chấm đỏ bằng số chưa đọc, quá 9 hiện `9+` (áp dụng cho cả phụ huynh, gia sư, lễ tân vì dùng chung).
3. `parent-menu.jsx`:
   - "Phòng chat": số **phòng** có thông báo chưa đọc.
   - "Tin của tôi": số thông báo `CLASS_REQUEST` chưa đọc.
   - Nút "Khu vực phụ huynh": chấm đỏ khi một trong hai > 0.
4. `AppShell` (gia sư): badge ở mục "Tin nhắn", cùng cách đếm với "Phòng chat".
5. `ParentPostings`: chấm đỏ trên từng tin có thông báo; chỉ hết khi xem tin đó (Xem chi tiết, Xem ứng viên, mở từ chuông).
7. `MessagesPage`: mỗi cuộc trò chuyện chưa đọc có badge.
6. Đăng tin xong hiện toast "Đã gửi tin đăng, đang chờ trung tâm duyệt."

Ghi chú: badge cập nhật theo polling, chậm tối đa 20 giây. Đang mở đúng phòng thì `ChatRoom` đã tự gọi đánh dấu đã đọc.

## 4. Thứ tự làm và kiểm tra

1. Backend mục 2.1, 2.2 + test.
2. Backend mục 2.3, 2.4 + test.
3. Provider + chuông.
4. Badge phụ huynh, badge gia sư.
5. Đánh dấu đã đọc ở "Tin của tôi".
6. Chạy test backend, build/lint frontend, rồi dừng chờ người dùng kiểm thử. Không commit trước khi được duyệt.

## 5. Kịch bản kiểm thử tay

- Gia sư nhắn 3 tin: phụ huynh có đúng 1 thông báo, badge "Phòng chat" = 1; mở phòng thì mất.
- Phụ huynh nhắn gia sư: chuông và badge "Tin nhắn" của gia sư hiện; mở phòng thì mất.
- Tin bị chặn PII: bên kia không có thông báo.
- Đăng tin: chỉ có toast, không chuông, không badge.
- Gia sư ứng tuyển hoặc lễ tân duyệt tin: có chuông, badge "Tin của tôi" và chấm đỏ trên tin; bấm xem tin đó mới mất.
- Chế độ sáng/tối và màn hình điện thoại.
