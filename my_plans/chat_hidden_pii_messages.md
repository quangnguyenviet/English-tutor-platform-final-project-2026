# Plan: Tin nhắn chứa thông tin liên hệ được gửi nhưng ẩn với bên kia

> Trạng thái: **đã code xong, chờ người dùng kiểm thử và duyệt (chưa commit)**. Nhánh: `feature/chat-hidden-pii-messages` (từ `feature/chat-receptionist-monitoring`).

## 1. Yêu cầu (đã chốt)

1. Gia sư hoặc phụ huynh gửi tin có SĐT, email, link/handle mạng xã hội thì **vẫn gửi được**, không báo lỗi 422 nữa.
2. Người gửi thấy tin của mình hiển thị là "Tin nhắn đã bị xóa". Bên kia (phụ huynh hoặc gia sư) không thấy tin.
3. Lễ tân phụ trách và Admin thấy tin nguyên văn, kèm huy hiệu "Đã chặn".
4. Lễ tân và Admin bấm vào một tin bị chặn (từ danh sách sự kiện PII) thì mở đúng đoạn chat và cuộn đến tin đó.

## 2. Hiện trạng

- `ChatMessageService.send`: phát hiện PII thì ghi `chat_pii_events` (kèm `blocked_text`) rồi ném `PiiBlockedException` (422). Tin chưa từng được gửi lên Rocket.Chat.
- `audience` (`MessageAudience`): 0 cả hai bên, 1 phụ huynh, 2 gia sư. `visibleTo` là nơi duy nhất lọc tin.
- `chat_pii_events` chưa có id tin nhắn, nên không nối được sự kiện với tin.

## 3. Quyết định thiết kế

| Câu hỏi | Chốt |
|---|---|
| Đánh dấu tin bị chặn | Giữ `audience` của người gửi (gia sư = 2, phụ huynh = 1) và thêm `customFields.blocked = true`. Không thêm mã audience mới, không thêm bảng. |
| Vì sao | Cờ tách "ai thấy" khỏi "vì sao ẩn". `visibleTo` không đổi nên bên kia bị ẩn mặc định; `hasTwoWayConversation` và `last_message_at` vốn đã bỏ qua tin có audience khác 0. |
| Nối sự kiện với tin | Thêm cột `chat_pii_events.rc_message_id` (NULL được). Dòng cũ để NULL, không bấm xem được. |
| Nội dung gửi cho người gửi | Server thay `text` bằng "Tin nhắn đã bị xóa", không gửi nguyên văn qua mạng. |
| Lễ tân, Admin | Nhận nguyên văn kèm `blocked = true`. |
| Người dùng tự gán cờ | Không cho. `blocked` do server tự đặt sau khi chạy `PiiDetector`; bỏ qua `blocked` trong request. |

## 4. Các bước

### B1. Backend: gửi tin bị chặn
- `ChatMessageService.send`: khi `detection.blocked()` (phụ huynh hoặc gia sư), gửi lên Rocket.Chat với `customFields = {fromStaff:false, audience:<audience người gửi>, blocked:true}`; ghi `chat_pii_events` kèm `rc_message_id` của tin vừa gửi; trả về `MessageItem` đã thay chữ.
- Người gửi chọn `audience` hợp lệ như cũ (`resolveAudience`); tin bị chặn luôn ép về audience riêng của người gửi (phụ huynh 1, gia sư 2), kể cả khi họ định gửi cho cả phòng.
- Lễ tân/Admin gửi tin có SĐT: giữ nguyên hành vi hiện tại (không áp dụng ẩn).
- Bỏ `PiiBlockedException` khỏi luồng gửi của phụ huynh/gia sư; endpoint `pre-check` vẫn dùng để tô đỏ (xem F1).

### B2. Backend: đọc tin
- `RcMessage` thêm trường `blocked` (đọc từ `customFields`).
- `toItem`: người xem là chính người gửi và `blocked` thì thay `text` và đặt `blocked=true`; người xem là STAFF thì giữ nguyên văn và `blocked=true`.
- `MessageItem` (`ChatDtos`) thêm `blocked`.
- Realtime (`hub.publish`): người nhận là người gửi nhận bản đã thay chữ; staff nhận bản nguyên văn; bên kia không nhận.

### B3. Backend: lấy tin theo mốc để xem tin bị chặn
- `RocketChatClient`: thêm gọi lấy tin xung quanh một tin (ví dụ `groups.history` theo `oldest`/`latest` quanh timestamp của tin, hoặc `chat.getMessage` để lấy timestamp).
- `ChatMessageService`: thêm đường đọc "quanh tin X" chỉ cho STAFF, trả `MessagePage` gồm các tin quanh tin đó.
- `PiiEventItem` (`StaffDtos`) thêm `rcMessageId`; `listPiiEvents` trả cột mới.

### B4. DB (`V6__chat_pii_event_message_id.sql`)
- `ALTER TABLE chat_pii_events ADD COLUMN rc_message_id VARCHAR(64);` (NULL được).

### B5. Rocket.Chat App `pii-guard`
- Kiểm tra app có chặn tin của gia sư/phụ huynh ở phía Rocket.Chat không. Nếu có thì cho bỏ qua tin mang `customFields.blocked`, nếu không tin sẽ không tới được nơi để gắn cờ. Đồng bộ bộ fixture nếu đổi.

### F1. Frontend: phòng chat (`ChatRoom.jsx`)
- Bỏ luồng "bấm gửi, server báo 422". Vẫn tô đỏ phần vi phạm khi đang gõ (pre-check) nhưng cho gửi.
- Tin có `blocked` (phía người gửi): bong bóng xám nhạt, chữ nghiêng "Tin nhắn đã bị xóa", icon `lucide-react`, không emoji.
- Tin có `blocked` (phía staff): nguyên văn, kèm `Badge` tone rose "Đã chặn".
- Hỗ trợ `?focus=<rc_message_id>`: tải trang tin quanh tin đó, cuộn đến tin và làm nổi bật vài giây.

### F2. Frontend: màn lễ tân và Admin
- Danh sách sự kiện PII: mỗi dòng có `rcMessageId` thì bấm vào mở đoạn chat với `?focus=`; dòng cũ không có thì hiện không bấm được.

### T. Kiểm thử
- Backend: gia sư và phụ huynh gửi tin có SĐT thì thành công; bên kia không thấy trong lịch sử và SSE; người gửi thấy chữ thay thế, không có nguyên văn trong response; staff thấy nguyên văn; client không tự đặt được `blocked`; không tính vào `hasTwoWayConversation`.
- Frontend: kiểm thử tay đủ 4 vai trò, Light và Dark, mobile.

## 5. Rủi ro

- Lấy tin quanh một mốc từ Rocket.Chat chưa kiểm chứng; cần thử khi code B3.
- `pii-guard` có thể chặn trước ở Rocket.Chat (B5), phải xử lý trước khi kiểm thử B1.
- Người gửi thấy "đã bị xóa" nhưng vẫn biết hệ thống phát hiện được; chấp nhận theo yêu cầu.

## 6. Kết quả triển khai (02/12/2026)

- Backend: 529 test, 1 lỗi sẵn từ trước (`ClassOccurrenceServiceTest`). Thêm test gửi tin bị chặn (phụ huynh, gia sư), đọc lịch sử theo vai trò, `historyAround`.
- Frontend: build và lint phần đã sửa pass.
- B5: `pii-guard` bỏ qua tin mang `customFields.blocked`; cần build lại và cài lại app trong Rocket.Chat.
- Xem tin bị chặn: `GET /api/v1/chat/rooms/{id}/messages?around=<rcMessageId>` (chỉ nhân viên), trả trang tin kết thúc ngay sau tin đó; frontend có nút "Về tin mới nhất".
- Lưu ý: lễ tân/Admin gửi tin có SĐT vẫn bị chặn 422 như cũ; sự kiện cũ (trước V6) không có `rcMessageId` nên không bấm xem được.
