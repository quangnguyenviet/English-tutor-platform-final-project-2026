# Plan: Lễ tân phụ trách phòng chat, trạng thái online, cờ giám sát

> Trạng thái: **đã code xong, chờ người dùng kiểm thử và duyệt (chưa commit)**. Nhánh: `feature/chat-receptionist-monitoring` (từ `origin/dev`).

## 1. Yêu cầu

1. Đoạn chat mới được gắn với 1 lễ tân.
2. Phòng chat hiển thị avatar nhỏ của 3 người (phụ huynh, gia sư, lễ tân) kèm trạng thái online.
3. Phụ huynh/gia sư gửi tin vi phạm (SĐT, email, mạng xã hội) thì phòng bị gắn cờ; lễ tân và Admin thấy, phụ huynh và gia sư không thấy.
4. Cờ không cần gỡ; hiển thị số lần vi phạm để tăng mức cảnh báo.
5. Lễ tân nhắn trong phòng, chọn gửi riêng cho phụ huynh hoặc gia sư.
6. Lễ tân vô hiệu và mở lại đoạn chat; đoạn chat bị vô hiệu không mở được ở bất kỳ đâu.

## 2. Hiện trạng (đọc code)

- Đã có `chat_rooms.assigned_staff_id` (V4) nhưng lễ tân phải tự bấm "Nhận xử lý".
- `createRoom` chỉ đưa phụ huynh, gia sư vào group Rocket.Chat; chưa thấy chỗ nào mời nhân viên, nên lễ tân gửi tin nhiều khả năng bị lỗi (cần xác nhận khi chạy thật).
- `ChatRoom.jsx` chặn nút gửi khi bước kiểm tra trước phát hiện vi phạm, nên server **không ghi** `chat_pii_events`. Giữ nguyên thì cờ gần như không bao giờ bật.
- SSE `/api/v1/chat/stream` chỉ cho PARENT, TUTOR; tin mới chỉ phát cho 2 người này. Màn lễ tân không realtime.
- Chưa có khái niệm online.
- `chat_rooms.status` có giá trị `CLOSED` nhưng chưa thấy code nào ghi.

## 3. Quyết định (đã chốt toàn bộ)

| # | Vấn đề | Quyết định |
|---|--------|---------|
| Q1 | Gán lễ tân (đã chốt: gán sẵn khi tạo phòng) | Hệ thống chọn lễ tân `ACTIVE` đang online, ít phòng `ACTIVE` nhất; không ai online thì xét tất cả. Admin không được gán tự động. |
| Q2 | Phòng cũ chưa có lễ tân | Gán bù khi phòng có tin nhắn mới. |
| Q3 | Cờ (đã chốt) | Mọi lễ tân và Admin thấy. Không có thao tác gỡ. Một con số chung: tổng lần vi phạm của phụ huynh và gia sư. |
| Q4 | Mức cảnh báo | Tổng 1-2: vàng "Cần chú ý". 3-4: đỏ "Cảnh báo". Từ 5: đỏ đậm "Nghiêm trọng". Danh sách xếp theo số lần giảm dần. |
| Q5 | Online nghĩa là gì | Đang mở web (bất kỳ trang nào). Ping mỗi 30 giây, quá 70 giây không ping là offline. Lưu trong bộ nhớ backend. |
| Q6 | Người nhận tin của lễ tân | Chọn "Cả hai", "Chỉ phụ huynh" hoặc "Chỉ gia sư". Người không được chọn không thấy tin, không bị tăng số tin chưa đọc. |
| Q7 | Trả lời riêng | Người nhận tin riêng được chọn "Trả lời riêng lễ tân"; mặc định vẫn gửi cả phòng. Trả lời riêng vẫn bị kiểm duyệt như tin thường. |
| Q8 | Phạm vi vô hiệu (đã chốt: chỉ phòng hiện tại) | Phòng bị vô hiệu không mở được từ bất kỳ lối vào nào. Hai bên thấy dòng "Đã bị vô hiệu", không xem được nội dung. Lễ tân, Admin vẫn xem. |
| Q10 | Quyền (đã chốt) | Vô hiệu/mở lại đoạn chat: chỉ lễ tân được gán. Admin toàn quyền (nhắn, vô hiệu, mở lại không cần được gán). Phòng do Admin vô hiệu thì chỉ Admin mở lại. Ghi audit log. |
| Q11 | Quản lý lễ tân (đã chốt) | Theo từng phòng. Lễ tân không tự nhận phòng; bỏ nút "Nhận xử lý" và API `assign`, `release`. |

Cờ suy ra từ `chat_pii_events` (`PII_BLOCKED`, người gửi là phụ huynh hoặc gia sư).

### Nơi lưu tin của lễ tân và tin riêng

Lưu trong phòng Rocket.Chat hiện có, đánh dấu bằng `customFields` (`fromStaff`, `audience`), xem mục 7.2. Thay cho hai phương án bảng PostgreSQL và phòng phụ trước đó.

Đã đọc mã nguồn Rocket.Chat 8.9.1 (chưa chạy thử):
- `chat.sendMessage` nhận `message.customFields`.
- Phải bật `Message_CustomFields_Enabled`; đang tắt thì gửi **báo lỗi**, không âm thầm bỏ trường.
- `Message_CustomFields` là JSON Schema dùng chung toàn hệ thống, không cho khóa ngoài danh sách.

Ghi qua REST API của Rocket.Chat, không ghi thẳng MongoDB. Quyền xem do backend lọc: về phía Rocket.Chat cả hai vẫn là thành viên phòng, nên không được cấp token cho trình duyệt và không mở cổng Rocket.Chat ra ngoài ở production.

## 4. Các bước triển khai (mỗi bước sửa nhỏ, kiểm tra ngay)

### B1. Backend: gán lễ tân
- Service mới `StaffAssignmentService`: chọn lễ tân, ghi `assigned_staff_id`, mời vào group Rocket.Chat.
- Giữ nguyên `assigned_by`: hệ thống gán thì ghi id lễ tân được gán, không ghi `reason`. Mỗi phòng gán độc lập.
- Gọi ngay trong lúc tạo phòng; lễ tân là thành viên Rocket.Chat từ `createPrivateRoom`.
- Dự phòng: lúc tạo không có lễ tân nào, phòng cũ, hoặc lễ tân bị khóa thì gán lại khi phòng có tin mới.
- Gỡ `assignRoom`, `releaseRoom` (backend), `apiStaffAssignRoom`, `apiStaffReleaseRoom` và nút "Nhận xử lý" (frontend).

### B2. Backend: trạng thái online
- `PresenceService` (bộ nhớ) và `POST /api/v1/presence/ping` cho mọi người đã đăng nhập.
- `RoomDetail` thêm `participants`: userId, họ tên, avatar, vai trò, online.

### B3. Backend: cờ và realtime cho lễ tân
- `StaffRoomItem` đếm tổng vi phạm của phụ huynh và gia sư (không tính nhân viên); lọc "Bị gắn cờ", xếp theo số lần.
- Cho RECEPTIONIST, ADMIN đăng ký SSE; tin mới phát thêm cho lễ tân phụ trách; sự kiện cờ không phát cho phụ huynh, gia sư.

### B4. Backend: tin của lễ tân và trả lời riêng
- `docker-compose.yml`: bật `Message_CustomFields_Enabled` và khai báo schema bằng `OVERWRITE_SETTING_...`.
- `RocketChatClient`: gửi và đọc `customFields`; thêm `inviteToRoom` (`groups.invite`).
- `SendMessageRequest` thêm `audience`; server tự đặt `fromStaff`, phụ huynh chỉ được chọn 0 hoặc 1, gia sư 0 hoặc 2.
- `history` lọc theo người xem, lấy thêm trang nếu sau khi lọc còn quá ít tin; SSE chỉ phát cho người được thấy.
- Tin của lễ tân thiếu hoặc sai `audience`: ẩn với phụ huynh, gia sư.
- Chưa đọc: phòng Rocket.Chat báo có tin mới thì chỉ đếm tin người đó được thấy, tính từ lần xem cuối (`ls`).
- Tin riêng không cập nhật `last_message_at`; `hasTwoWayConversation` chỉ tính tin `audience` = 0.

### B5. Backend: vô hiệu và mở lại đoạn chat
- `POST /api/v1/staff/chat/rooms/{id}/disable` (kèm lý do) và `/enable`.
- `V5` thêm ba cột vô hiệu vào `chat_rooms` (mục 7.3).
- Quyền: lễ tân được gán hoặc Admin. `disabled_by` là Admin (xét `users.role`) thì `/enable` từ chối lễ tân; màn lễ tân ẩn nút "Mở lại".
- Chỉ phòng đó bị khóa. Chặn ở server: xem chi tiết, lịch sử, gửi, kiểm tra tin, đề xuất (tạo, đồng ý); `openDirectRoom`, `openApplicationRoom` báo lỗi nếu phòng trả về đang bị vô hiệu.
- Khi vô hiệu: đề xuất đang chờ của phòng chuyển `EXPIRED` (mở lại không khôi phục); phát SSE để khóa ngay phòng đang mở.

### F1. Frontend: phòng chat
- Hook ping gắn ở cấp `App` (phụ huynh không dùng AppShell).
- Component `ParticipantAvatars` trong `ChatRoomHeader`: 3 avatar nhỏ, chấm xanh/xám, tooltip tên và vai trò; chưa có lễ tân thì hiện ô chờ phân công. Làm mới mỗi 30 giây.
- `ChatRoom.jsx`: vẫn tô đỏ cảnh báo nhưng cho bấm gửi, server chặn (422) và ghi sự kiện.

- Ô chọn người nhận cho lễ tân; nhãn "Riêng tư" trên tin riêng; lựa chọn "Trả lời riêng lễ tân".
- Phòng bị vô hiệu: dòng trạng thái ở danh sách, màn thông báo thay nội dung; nút "Nhắn tin" ở hồ sơ gia sư và tin đăng báo lỗi rõ ràng.

### F2. Frontend: màn lễ tân và Admin
- Icon cờ (lucide `Flag`) kèm số lần và màu theo mức, bộ lọc "Bị gắn cờ", dải cảnh báo trong phòng liệt kê nội dung bị chặn.
- Nút "Vô hiệu đoạn chat" / "Mở lại", có hộp xác nhận và ô lý do.
- Đăng ký SSE để tin nhắn và cờ cập nhật ngay.
- Hỗ trợ Light/Dark, mobile.

## 5. Kiểm thử

- Unit test: chọn lễ tân (online, tải ít nhất, không có ai), hết hạn presence, cờ không lộ cho phụ huynh/gia sư, đếm vi phạm, lễ tân gửi vi phạm không bật cờ.
- Unit test: tin riêng không lộ cho bên kia (lịch sử, SSE, chưa đọc, giờ tin cuối); trả lời riêng không tính là hội thoại hai chiều; phòng vô hiệu bị chặn ở mọi API, phòng khác vẫn dùng được.
- `mvn test`, `npm run build`, `docker compose --profile messaging up --build`.
- Thủ công 3 trình duyệt: tạo phòng mới, xem avatar và online, gửi SĐT nhiều lần để thấy cờ tăng mức, nhắn riêng từng bên, vô hiệu rồi mở lại phòng.
- Cập nhật `backend/API_DESIGN.md`. Xong thì **dừng chờ người dùng duyệt, không commit**.

### Kết quả triển khai (02/12/2026)

- Backend: 521 test, 1 lỗi sẵn từ trước (`ClassOccurrenceServiceTest`). Sửa 4 test `ChatMessageServiceTest` vốn đang lỗi.
- Frontend: build, lint phần đã sửa pass; 2 test lỗi sẵn ở `paymentModel.test.js`.
- Kiểm tra đầu-cuối (PostgreSQL tạm, Rocket.Chat **giả lập**): 56/56 pass; giao diện chạy trên Chrome headless không lỗi console.
- Chưa kiểm tra với Rocket.Chat thật.
- Thay đổi theo yêu cầu sau khi code: lễ tân **chỉ thấy đoạn chat được gán cho mình** (kể cả cờ, thống kê, sự kiện bị chặn); Admin thấy tất cả và gán/chuyển lễ tân bằng danh sách xếp từ ít đến nhiều đoạn chat (`GET /staff/chat/receptionists`, `POST /staff/chat/rooms/{id}/assign`). Phòng cũ chưa gán chỉ Admin thấy. Q3 (mọi lễ tân thấy cờ) đổi thành chỉ lễ tân được gán và Admin.
- Lệch so với plan: thành viên phòng lấy qua `GET /rooms/{id}/participants` thay vì nằm trong `RoomDetail`.

## 6. Ngoài phạm vi

- Thông báo đẩy/email cho lễ tân, lưu lịch sử online, chạy nhiều instance backend.
- **Tạm hoãn:** vô hiệu tài khoản gia sư. Ghi chú khi làm sau: `PATCH /api/v1/tutors/{id}/status` hiện chỉ đổi `tutors.profile_status`, gia sư vẫn đăng nhập được vì `AccountStateFilter` chặn theo `users.status`.

## 7. Quan hệ giữa các bảng

### 7.1 Hiện tại (V1 + V4, chỉ các bảng và cột liên quan)

```mermaid
erDiagram
    users ||--o| parents : "parents.user_id"
    users ||--o| tutors : "tutors.id = users.id"
    users ||--o| rocket_chat_accounts : "user_id"
    parents ||--o{ chat_rooms : "parent_id"
    tutors ||--o{ chat_rooms : "tutor_id"
    users |o--o{ chat_rooms : "assigned_staff_id, assigned_by"
    class_applications |o--o| chat_rooms : "class_application_id"
    chat_rooms ||--o{ chat_room_assignments : "room_id"
    users ||--o{ chat_room_assignments : "staff_id, assigned_by"
    chat_rooms ||--o{ chat_pii_events : "room_id"
    users |o--o{ chat_pii_events : "user_id (người vi phạm)"
    chat_rooms ||--o{ proposal_messages : "room_id"
    tutors ||--o{ proposal_messages : "tutor_id"
    proposal_messages |o--o| classes : "classes.proposal_id"
    chat_rooms ||--o{ chat_outbox : "room_id"

    users {
        bigint id PK
        varchar role
        varchar status "ACTIVE, INACTIVE"
    }
    parents {
        bigint id PK
        bigint user_id FK "UNIQUE"
    }
    tutors {
        bigint id PK "FK users"
        varchar profile_status
    }
    chat_rooms {
        bigint id PK
        varchar room_type "DIRECT, APPLICATION"
        bigint parent_id FK
        bigint tutor_id FK
        bigint class_application_id FK "UNIQUE"
        varchar rocket_room_id "UNIQUE"
        varchar status "ACTIVE, CLOSED"
        bigint assigned_staff_id FK
    }
    chat_room_assignments {
        bigint id PK
        bigint room_id FK
        bigint staff_id FK
        bigint assigned_by FK "NOT NULL"
        varchar action
    }
    chat_pii_events {
        bigint id PK
        bigint room_id FK
        bigint user_id FK
        varchar type
        text blocked_text
    }
    rocket_chat_accounts {
        bigint user_id PK
        varchar rocket_username "UNIQUE"
    }
```

**Số liệu suy ra, không cần bảng mới:**

- Số lần vi phạm của phòng = đếm `chat_pii_events` có `type = 'PII_BLOCKED'` và `user_id` là phụ huynh hoặc gia sư của phòng.
- Lễ tân (avatar thứ 3) = `chat_rooms.assigned_staff_id`.
- Online: lưu trong bộ nhớ backend, không có bảng.
- Hai cột `assigned_by` giữ nguyên. Hệ thống tự gán thì ghi id của chính lễ tân được gán (vì `chat_room_assignments.assigned_by` đang `NOT NULL`), không ghi `reason`.

### 7.2 Lưu tin riêng

Không thêm bảng, không thêm cột trong PostgreSQL. Tin nằm trong phòng Rocket.Chat hiện có (MongoDB), kèm `customFields`:

```json
{ "msg": "...", "customFields": { "fromStaff": true, "audience": 1 } }
```

| `audience` | Ai thấy (lễ tân phụ trách và Admin luôn thấy) |
|---|---|
| 0 | Cả phụ huynh và gia sư |
| 1 | Phụ huynh (tin lễ tân gửi riêng, hoặc phụ huynh trả lời riêng) |
| 2 | Gia sư (tương tự) |

### 7.3 Vô hiệu đoạn chat theo phòng (`V5`)

```mermaid
erDiagram
    users |o--o{ chat_rooms : "disabled_by (mới)"

    chat_rooms {
        bigint id PK
        timestamptz disabled_at "mới, NULL = đang mở"
        bigint disabled_by FK "mới"
        varchar disabled_reason "mới"
    }
```

Mở lại thì đặt cả ba cột về `NULL`; lịch sử vô hiệu/mở lại nằm trong `audit_logs`. Phòng khác của cùng cặp phụ huynh - gia sư không bị ảnh hưởng.
