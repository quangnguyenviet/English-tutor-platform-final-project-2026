# Sequence Diagram — Chat Phụ huynh · Gia sư (MSG)

Phạm vi: toàn bộ vòng đời hội thoại phụ huynh – gia sư trong tính năng MSG, kết thúc bằng việc
đồng ý đề xuất tạo lớp `TRIAL`. Nguồn code:
`ChatController`, `ChatRoomService`, `ChatMessageService`, `ProposalService`, `ProposalAcceptService`,
`ChatOutboxService`, `ChatEventHub`, `PiiDetector`, `RocketChatAccountService`, `RocketChatClient`
(backend `module/messaging`); `MessagesPage.jsx`, `ChatRoom`, `messagingApi` (frontend).

> **Nguyên tắc kiến trúc xuyên suốt:** trình duyệt **không bao giờ** gọi thẳng Rocket.Chat.
> Mọi thao tác ghi (gửi tin, tạo/rút đề xuất, đồng ý) đi qua **backend** như cổng duy nhất;
> realtime **nhận** một chiều qua kênh **SSE** của backend (`GET /api/v1/chat/stream`).
> Tin nhắn thường nằm ở Rocket.Chat/MongoDB — PostgreSQL (`chat_rooms`, `proposal_messages`, ...)
> là **nguồn chuẩn** cho mapping và trạng thái nghiệp vụ.

Tham số chính (từ `MessagingProperties` / spec): tối đa **2.000 ký tự**/tin, **10 tin/phút**/người;
đề xuất `PENDING` tự hết hạn sau **7 ngày**; phí `SHORT_TERM` = **25%**, `REGULAR` = **35%**.

---

## 1. Mở phòng chat (DIRECT hoặc APPLICATION)

Chạy khi phụ huynh bấm "Nhắn tin" (room DIRECT) hoặc chọn một ứng viên từ tin đăng (room APPLICATION).
Idempotent: mở lần hai trả lại cùng room, không tạo mới.

```mermaid
sequenceDiagram
    autonumber
    actor P as Phụ huynh (SPA)
    participant API as messagingApi.js
    participant CTL as ChatController
    participant RSV as ChatRoomService
    participant ACC as RocketChatAccountService
    participant RC as RocketChatClient
    participant RCP as Rocket.Chat
    participant DB as PostgreSQL

    P->>API: bấm "Nhắn tin" (tutorId) / "Nhắn tin ứng viên" (applicationId)
    API->>CTL: POST /api/v1/chat/rooms/direct | /rooms/application (Bearer PARENT)

    rect rgba(238,242,255,0.55)
        Note over RSV,DB: openDirectRoom / openApplicationRoom — một transaction
        RSV->>DB: kiểm tra hồ sơ phụ huynh đủ (requireProfileComplete)<br/>+ gia sư ACTIVE (requireActiveTutor)
        alt hồ sơ thiếu / gia sư không ACTIVE
            RCP--xP: CHAT_PARENT_PROFILE_INCOMPLETE / CHAT_TUTOR_NOT_ACTIVE
        end
        alt room APPLICATION
            RSV->>DB: xác minh application thuộc đúng phụ huynh<br/>+ tin OPEN/REMATCH + application APPLIED
        end
        RSV->>DB: pg_advisory_xact_lock("chat-room:...") chống tạo trùng song song
        RSV->>DB: SELECT id WHERE (DIRECT: parent+tutor | APP: class_application_id)
        alt room đã tồn tại
            RSV-->>CTL: trả id cũ (idempotent)
        end
        RSV->>ACC: ensureAccount(parentUser) + ensureAccount(tutorId)
        ACC->>RC: provision lazy tài khoản Rocket.Chat (nếu lần đầu)
        RSV->>RC: createPrivateRoom("ep-...", [parent, tutor, system])
        RC->>RCP: tạo private group
        RCP-->>RC: rocket_room_id
        RSV->>DB: INSERT chat_rooms (room_type, parent_id, tutor_id, class_application_id, rocket_room_id)
    end
    RSV-->>CTL: room.id
    CTL-->>API: 200 { id }
    API-->>P: điều hướng tới /{role}/messages/{id}
```

---

## 2. Gửi tin nhắn văn bản (có kiểm duyệt PII + giới hạn tốc độ)

Backend là **cổng ghi duy nhất**. Tin hợp lệ mới được đẩy lên Rocket.Chat; tin vi phạm PII
**không bao giờ** vào lịch sử, chỉ ghi log để trung tâm kiểm duyệt.

```mermaid
sequenceDiagram
    autonumber
    actor U as Người gửi (PARENT/TUTOR SPA)
    participant CTL as ChatController
    participant MS as ChatMessageService
    participant PII as PiiDetector
    participant ACC as RocketChatAccountService
    participant RC as RocketChatClient
    participant RCP as Rocket.Chat
    participant DB as PostgreSQL
    participant HUB as ChatEventHub (SSE)

    Note over U: (tùy chọn) tô đỏ trước khi gửi
    U->>CTL: POST /rooms/{id}/messages/check
    CTL->>MS: preCheck(roomId, text)
    MS->>PII: detect(text)
    PII-->>MS: { blocked, violations[type,start,end] }
    MS-->>U: 200 PreCheckResponse (phần vi phạm để highlight)

    U->>CTL: POST /rooms/{id}/messages { text }
    CTL->>MS: send(roomId, text)
    MS->>DB: requireAccess + kiểm tra room.writable
    MS->>MS: enforceRateLimit (10 tin/phút, sổ tay trong bộ nhớ)
    alt vượt hạn mức
        MS--xU: CHAT_RATE_LIMITED (429)
    end
    MS->>PII: detect(text)
    alt phát hiện SĐT/email/link MXH
        MS->>DB: INSERT chat_pii_events (type=PII_BLOCKED, blocked_text=nguyên văn)
        MS--xU: 422 CHAT_PII_BLOCKED + vị trí vi phạm (tin KHÔNG vào Rocket.Chat)
    end
    MS->>ACC: withUserAuth(senderId, ...) — token tạm của người gửi
    ACC->>RC: sendMessage(token, rocketRoomId, text)
    RC->>RCP: lưu tin, phân phối realtime
    RCP-->>RC: message_id
    MS->>DB: UPDATE chat_rooms.last_message_at
    MS->>HUB: publish(participants, "message", {roomId, message})
    HUB-->>U: SSE event "message" (bên nhận)
    MS-->>CTL: MessageItem (senderRole, mine=true)
    CTL-->>U: 200 { messageId, text, ... }
```

> Mất kết nối SSE: trình duyệt tự nối lại rồi **kéo lịch sử bằng REST**
> (`GET /rooms/{id}/messages?before=<cursor>`) để bắt kịp — xem mục 5.

---

## 3. Gia sư tạo đề xuất (PENDING)

Chỉ gia sư, sau khi room có ≥ 1 tin hai chiều. Tỷ lệ phí được **chụp** vào đề xuất tại thời điểm tạo.
Gửi kèm một tin "thẻ đề xuất" lên Rocket.Chat (nối qua `rocket_message_id`).

```mermaid
sequenceDiagram
    autonumber
    actor T as Gia sư (SPA)
    participant CTL as ChatController
    participant PS as ProposalService
    participant PII as PiiDetector
    participant FEE as FeePolicyService
    participant CON as ProposalConflictChecker
    participant DB as PostgreSQL
    participant ACC as RocketChatAccountService
    participant RC as RocketChatClient
    participant OUT as ChatOutboxService
    participant HUB as ChatEventHub (SSE)

    T->>CTL: POST /rooms/{id}/proposals {student, classType, price, slots, mode, ...}
    CTL->>PS: create(roomId, request)

    rect rgba(238,242,255,0.55)
        Note over PS,OUT: một transaction
        PS->>DB: requireAccess (chỉ TUTOR) + room.writable
        PS->>PS: hasTwoWayConversation? (phụ huynh & gia sư đều đã nhắn)
        alt chưa có hội thoại hai chiều
            PS--xT: PROPOSAL_NEEDS_CONVERSATION
        end
        PS->>PII: quét các trường tự do (note, học sinh mới, trường, mục tiêu)
        alt chứa SĐT/email/link
            PS--xT: 422 CHAT_PII_BLOCKED
        end
        PS->>CON: tutorBusy / studentBusy (khung giờ trùng?)
        alt trùng lịch gia sư hoặc học sinh
            PS--xT: PROPOSAL_TUTOR_BUSY / PROPOSAL_STUDENT_BUSY
        end
        PS->>FEE: currentPercentage(classType) — SHORT_TERM 25% / REGULAR 35%
        PS->>DB: SELECT chat_rooms FOR UPDATE; tính version mới
        PS->>DB: INSERT proposal_messages (status=PENDING, fee_percentage, expires_at=+7 ngày)
        PS->>DB: INSERT proposal_schedule_slots (mỗi thứ một khung giờ)
        alt học sinh mới (chưa có student_id)
            Note over PS: học sinh chỉ được "ensure" khi phụ huynh đồng ý (mục 4)
        end
        PS->>ACC: withUserAuth(tutorId, ...)
        ACC->>RC: sendMessage(thẻ "Đề xuất #N" lên room)
        RC-->>PS: rocket_message_id
        PS->>DB: UPDATE proposal_messages.rocket_message_id
        PS->>OUT: notifyUser(parent, "Đề xuất lớp học mới")
        PS->>OUT: publishAfterCommit(participants, "proposal", {...})
    end
    PS-->>CTL: ProposalItem (PENDING)
    CTL-->>T: 201 { proposal }
    OUT->>HUB: (sau commit) SSE "proposal" tới phụ huynh
```

---

## 4. Phụ huynh đồng ý đề xuất → tạo lớp TRIAL (transaction lõi)

Đây là sự kiện quan trọng nhất: một **transaction duy nhất** khóa dòng đề xuất (idempotent chống
double-click), tạo học sinh nếu mới, sinh lớp `TRIAL` + phí nháp, đóng tin đăng, mở khóa SĐT.
Điểm đặc biệt: **trùng lịch gia sư** vẫn **commit** trạng thái `EXPIRED` (nên transaction dùng
`noRollbackFor = ExpiredOnAccept`); mọi lỗi khác rollback toàn bộ.

```mermaid
sequenceDiagram
    autonumber
    actor P as Phụ huynh (SPA)
    participant CTL as ChatController
    participant AS as ProposalAcceptService
    participant DB as PostgreSQL
    participant SA as StudentAccountService
    participant PAY as PaymentService
    participant OUT as ChatOutboxService
    participant AUD as AuditLogService
    participant HUB as ChatEventHub (SSE)

    P->>CTL: POST /proposals/{id}/accept
    CTL->>AS: accept(proposalId)

    rect rgba(238,242,255,0.55)
        Note over AS,HUB: @Transactional(noRollbackFor = ExpiredOnAccept)
        AS->>DB: SELECT proposal_messages ... FOR UPDATE (khóa dòng)
        alt status = ACCEPTED (đồng ý rồi)
            AS-->>CTL: trả kết quả lớp đã có (idempotent, không tạo lại)
        else không PENDING / đã quá hạn
            AS--xP: PROPOSAL_NOT_PENDING
        end
        AS->>DB: kiểm tra gia sư ACTIVE + phụ huynh có SĐT
        alt room APPLICATION (có tin đăng)
            AS->>DB: SELECT class_applications JOIN class_requests FOR UPDATE OF cr<br/>đòi tin OPEN/REMATCH + application APPLIED
            alt tin đã MATCHED/CANCELLED
                AS--xP: PROPOSAL_REQUEST_CLOSED
            end
        end
        AS->>AS: planTrialSession (buổi thử = buổi đầu trong lịch từ start_date)
        AS->>AS: tutorBusy?
        alt trùng lịch
            AS->>DB: UPDATE proposal_messages SET status = EXPIRED
            AS->>OUT: enqueueSystemMessage("PROPOSAL_EXPIRED") + notifyUser(gia sư)
            AS-->>CTL: throw ExpiredOnAccept (commit EXPIRED, không rollback)
        end
        alt học sinh mới (student_id = NULL)
            AS->>SA: ensureStudent(parent, họ tên, SĐT, ...)
            SA->>DB: tìm theo (parent, họ tên); có thì dùng lại, chưa có thì tạo users(STUDENT)+students
            SA-->>AS: studentId + initialPassword (hiện thị phụ huynh 1 lần)
        end
        AS->>DB: chặn học sinh đã có lớp TRIAL/ACTIVE với cùng gia sư
        AS->>DB: INSERT classes (TRIAL, class_request_id?, proposal_id, fee_percentage, ...)
        AS->>DB: INSERT class_schedules (chụp lịch tuần từ đề xuất, valid_from = ngày thử)
        AS->>PAY: createDraftForClass(classId, fee, price) — phí nháp
        AS->>DB: UPDATE proposal_messages SET status = ACCEPTED, decided_at = NOW()
        alt room APPLICATION
            AS->>DB: class_requests → MATCHED; application chọn → SELECTED;<br/>các APPLIED còn lại → REJECTED; proposal PENDING cùng tin → EXPIRED
        end
        AS->>DB: INSERT chat_pii_events (PHONE_UNLOCKED)
        AS->>OUT: enqueueSystemMessage("PROPOSAL_ACCEPTED") + notifyUser(gia sư, phụ huynh)
        AS->>AUD: log(ACCEPT_PROPOSAL)
        AS->>OUT: publishAfterCommit(participants, "proposal", {...})
    end
    AS-->>CTL: AcceptResult { classId, studentId, username, initialPassword?, created? }
    CTL-->>P: 200 { ... } (mật khẩu học sinh mới chỉ hiện 1 lần)
    OUT->>HUB: (sau commit) SSE "proposal" + tin hệ thống từ outbox (mục 5)
```

> **Phone Gate:** sau bước trên, SĐT phụ huynh được mở trong room đó
> (`parentInfo` trả `phone` khi room đã có đề xuất `ACCEPTED`). Trước đó gia sư chỉ thấy
> mục đích + khu vực + con có sẵn, SĐT **không nằm trong payload**.

---

## 5. Tin hệ thống, realtime (SSE) và đối soát outbox

Tin nghiệp vụ (đồng ý/từ chối/rút/hết hạn) không gửi thẳng Rocket.Chat trong transaction,
mà ghi **outbox** rồi job định kỳ đẩy sang — Rocket.Chat lỗi không làm hỏng nghiệp vụ.

```mermaid
sequenceDiagram
    autonumber
    participant OUT as ChatOutboxService
    participant DB as PostgreSQL
    participant RC as RocketChatClient
    participant RCP as Rocket.Chat
    participant HUB as ChatEventHub (SSE)
    actor C as Trình duyệt (PARENT/TUTOR)

    Note over OUT: trong transaction nghiệp vụ
    OUT->>DB: INSERT chat_outbox (event_type, room_id, payload) — status PENDING

    Note over OUT: job @Scheduled (mỗi 4s)
    OUT->>DB: SELECT các dòng PENDING đến hạn (LIMIT 20)
    loop mỗi dòng
        OUT->>RC: sendSystemMessage(rocket_room_id, text)
        alt gửi thành công
            RC->>RCP: ghi tin hệ thống (tài khoản system)
            OUT->>DB: status=SENT, attempts+1, cập nhật last_message_at
            OUT->>HUB: publish(participants, "refresh", {roomId})
        else lỗi (Rocket.Chat tạm недоступно)
            OUT->>DB: backoff (10·2^n, trần 1h); ≥10 lần → FAILED
        end
    end

    Note over C,HUB: kênh realtime nhận một chiều
    C->>HUB: GET /api/v1/chat/stream (SSE, fetch + Bearer)
    HUB-->>C: event "ready"
    HUB-->>C: event "message" / "proposal" / "refresh" (khi có tin mới)
    Note over C: mất kết nối → tự nối lại, rồi kéo REST<br/>GET /rooms/{id}/messages?before=<cursor> để bắt kịp
```

> Reconciliation: `retryFailed()` đặt lại các dòng `FAILED` thành `PENDING` để chạy lại.
> Job đối soát kiểm tra phòng Rocket.Chat còn tồn tại so với `chat_rooms`.

---

## 6. Từ chối / Rút đề xuất

- **Từ chối** (`POST /proposals/{id}/reject`, chỉ PARENT): `PENDING → REJECTED` kèm lý do ≤ 500.
  SĐT vẫn ẩn, chat tiếp tục. Ghi `chat_pii_events` không có (chỉ hệ thống message "PROPOSAL_REJECTED").
- **Rút lại** (`POST /proposals/{id}/withdraw`, chỉ TUTOR, chỉ khi `PENDING`): `PENDING → CANCELLED`,
  lý do ≥ 5 ký tự. Cả hai đều khóa dòng `FOR UPDATE`, ghi outbox tin hệ thống + audit, rồi phát SSE.

Cấu trúc nhánh (rút gọn từ `ProposalService.reject/withdraw`):

```mermaid
sequenceDiagram
    autonumber
    participant ACTOR as Người thao tác
    participant CTL as ChatController
    participant PS as ProposalService
    participant DB as PostgreSQL
    participant OUT as ChatOutboxService
    participant HUB as ChatEventHub (SSE)

    ACTOR->>CTL: POST /proposals/{id}/reject | /withdraw { reason }
    CTL->>PS: reject / withdraw
    PS->>DB: SELECT ... FOR UPDATE (lockPending)
    alt không PENDING / đã EXPIRED
        PS--xACTOR: PROPOSAL_NOT_PENDING
    else sai vai trò (chỉ PARENT reject / chỉ TUTOR withdraw)
        PS--xACTOR: CHAT_PARENT_ONLY / CHAT_TUTOR_ONLY
    end
    PS->>DB: UPDATE status = REJECTED | CANCELLED, decided_at = NOW()
    PS->>OUT: enqueueSystemMessage("PROPOSAL_REJECTED"/"PROPOSAL_WITHDRAWN")
    PS->>OUT: auditLog + publishAfterCommit(participants, "proposal")
    OUT->>HUB: (sau commit) SSE "proposal"
    PS-->>CTL: ProposalItem (mới)
    CTL-->>ACTOR: 200 { proposal }
```

---

## Ghi chú đối chiếu spec

- Các trạng thái đề xuất `EXPIRED` còn do job `MessagingJobs` tự động: quá hạn 7 ngày, tin đóng
  (`MATCHED`), gia sư `INACTIVE` (room khóa).
- Dạy thử thất bại: lớp từ tin POSTING → tin `REMATCH`; lớp từ room DIRECT (không đơn) → lớp `CANCELLED`.
- Lễ tân/Admin chỉ **xem transcript read-only** + log PII qua `StaffMessagingService`/service account,
  không tham gia hội thoại (không cấp token Rocket.Chat cho trình duyệt).
