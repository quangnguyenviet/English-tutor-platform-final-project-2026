# Luồng nghiệp vụ: từ đăng tin/nhắn tin đến lớp dạy thử (TRIAL)

Tài liệu này ghi lại **đúng luồng nghiệp vụ hiện tại trong mã nguồn** (không phải tài liệu thiết kế), để
khi viết/sửa `V2__seed_dev_data.sql` (hoặc migration seed sau này) không tạo dữ liệu lệch nghiệp vụ: sai
thứ tự trạng thái, thiếu liên kết khóa ngoại, hoặc dùng lại cột/trạng thái đã bị bỏ.

> Tài liệu sequence diagram cũ ở `docs/sequences/SEQUENCE_SD1-SD3_Workflows.md` (mục SD2/SD3) mô tả **ý
> tưởng chung** nhưng đã lỗi thời ở chỗ: không nêu được đường tạo lớp qua nhắn tin trực tiếp (không qua
> tin đăng). Tài liệu này là nguồn đúng hơn vì bám theo code thật.

## Hai đường tạo ra một lớp `TRIAL`

Có **hai đường** dẫn tới `INSERT INTO classes (... status='TRIAL' ...)`
(`ContractAcceptService.finalize`), khác nhau ở việc có tin đăng (`class_requests`) phía sau hay không:

- **Đường A — qua tin đăng/ứng tuyển**: phụ huynh đăng tin tìm gia sư → nhân viên hỗ trợ duyệt và đăng
  tuyển → gia sư ứng tuyển → phụ huynh (hoặc nhân viên hỗ trợ thay mặt) mở phòng chat theo lượt ứng tuyển
  → **gia sư hoặc nhân viên hỗ trợ** (không phải phụ huynh — phụ huynh chỉ xác nhận/từ chối) gửi đề xuất
  lớp (hợp đồng nháp) → cả hai bên xác nhận → tạo lớp `TRIAL`, tin đăng chuyển `MATCHED`.
- **Đường B — nhắn tin trực tiếp, không qua tin đăng**: phụ huynh tự mở phòng chat trực tiếp với một gia
  sư cụ thể (ví dụ từ trang hồ sơ công khai của gia sư) → gia sư gửi đề xuất lớp trong phòng đó → phụ
  huynh đồng ý → tạo lớp `TRIAL` **không có `class_requests` phía sau** (chỉ có `classes.contract_id`, suy
  luận theo chuỗi JOIN `classes.contract_id → contracts.room_id → chat_rooms.class_application_id →
  class_applications.class_request_id` sẽ ra `NULL`).

Seed data ví dụ: lớp 1, 2, 5, 6, 10, 11, 16, 17, 21, 22, 23 trong `V2__seed_dev_data.sql` là Đường B (hợp
đồng tạo trực tiếp qua `chat_rooms.room_type = 'DIRECT'`); lớp còn lại có `class_requests` phía sau là
Đường A.

## Đường A — chi tiết từng bước, bảng ghi, trạng thái

| # | Việc | Service.method | Bảng ghi / cập nhật | Trạng thái sau bước |
|---|------|-----------------|----------------------|----------------------|
| 1 | Phụ huynh đăng tin tìm gia sư | `ParentPostingService.create` | `INSERT class_requests` (`source='POSTING'`), tự gán nhân viên hỗ trợ nếu còn dưới hạn mức (`ClassRequestAssignmentService.autoAssign`) | `class_requests.status = 'NEW'` |
| 1b | *(thay thế bước 1)* Nhân viên hỗ trợ tạo đơn hộ phụ huynh | `StaffClassRequestService.create` | `INSERT class_requests` (`source='STAFF'`) | `'WORKING'` nếu người tạo không phải Quản trị viên (tự nhận xử lý luôn), ngược lại chưa gán |
| 2 | Nhân viên hỗ trợ nhận đơn (đơn tự gán hoặc tự nhận) | — | `assigned_staff_id`, `assigned_at` | `NEW → WORKING` (ngầm qua claim, không đổi status) |
| 3 | Nhân viên hỗ trợ bổ sung thông tin lớp | `StaffClassRequestService.update` | `UPDATE class_requests` | vẫn `WORKING` (hoặc `REMATCH` nếu sửa lúc ghép lại — chỉ sửa được vài trường) |
| 4 | Nhân viên hỗ trợ đăng tuyển | `StaffClassRequestService.publish` | `UPDATE class_requests` | `WORKING → OPEN` — **điều kiện**: `class_requirement` và `teaching_mode` phải có giá trị; **chưa** cần tên/học phí học sinh |
| 5 | Gia sư ứng tuyển | `TutorClassRequestService.apply` → `ClassApplicationRepository.insert` | `INSERT class_applications` | `APPLIED`; mỗi gia sư chỉ 1 lượt/đơn (`UNIQUE(class_request_id, tutor_id)`); gia sư bị `TERMINATED` ở đơn này không ứng tuyển lại được |
| 6 | Mở phòng chat theo lượt ứng tuyển | `ChatRoomService.openApplicationRoom` (phụ huynh bấm) hoặc `ensureApplicationRoomForStaff` (nhân viên hỗ trợ tạo hộ khi tự soạn hợp đồng) | `INSERT chat_rooms` (`room_type='APPLICATION'`, `class_application_id = ...`) | — |
| 7 | Gửi đề xuất lớp (hợp đồng nháp) trong phòng chat | `ContractService.create` (gia sư gửi) hoặc `createByStaff` (nhân viên hỗ trợ tạo hộ cho một lượt ứng tuyển) | `INSERT contracts` + `INSERT contract_schedule_slots` | `contracts.status = 'PENDING'` |
| 8 | Xác nhận | `ContractAcceptService.accept` (phụ huynh ký) / `tutorConfirm` (gia sư xác nhận hợp đồng do staff tạo) | `UPDATE contracts SET parent_confirmed_at / tutor_confirmed_at` | vẫn `PENDING` cho tới khi **cả hai bên** đã xác nhận |
| 9 | Khi cả hai đã xác nhận → chốt hợp đồng, tạo lớp | `ContractAcceptService.finalize` | tạo học sinh nếu chưa có (`StudentAccountService.ensureStudent`) → `INSERT classes` (`status='TRIAL'`) → `INSERT class_schedules` (copy từ `contract_schedule_slots`) → `UPDATE contracts SET status='ACCEPTED'` → `UPDATE class_requests SET status='MATCHED'`, `UPDATE class_applications SET status='SELECTED'` (các lượt `APPLIED` còn lại của đơn này → `REJECTED`, hợp đồng `PENDING` khác của đơn này → `EXPIRED`) | `contracts: ACCEPTED`; `class_requests: MATCHED`; `classes: TRIAL` |

**Chưa có khoản phí nào được tạo ở bước 9** — lớp Online chỉ phát sinh học phí phụ huynh khi nhân viên hỗ
trợ duyệt báo cáo dạy thử thành công; lớp Offline chỉ phát sinh phí nhận lớp của gia sư khi lớp chuyển
`ACTIVE` (`StaffClassRequestService.activateTrialClass` → `completeDirectClass`/`complete`/`tutorActivateTrial`).

## Đường B — nhắn tin trực tiếp (không qua tin đăng)

Giống bước 7-9 ở trên, nhưng:
- Bước mở phòng là `ChatRoomService.openDirectRoom` → `INSERT chat_rooms` (`room_type='DIRECT'`,
  `class_application_id = NULL`).
- Hợp đồng do gia sư tạo qua `ContractService.create` với `access.room().classRequestId() == null`.
- `ContractAcceptService.finalize`: vì `applicationId == null` nên **bỏ qua** toàn bộ phần đóng tin đăng
  (`closeRequest`) — lớp tạo ra có `classes.contract_id` trỏ tới hợp đồng, **không có** `class_requests`
  nào phía sau (tra theo chuỗi `classes.contract_id → contracts.room_id → chat_rooms.class_application_id
  → class_applications.class_request_id` sẽ ra `NULL`).

## Các nhánh rẽ quan trọng cần seed đúng nếu dùng tới

| Tình huống | Method | Kết quả |
|---|---|---|
| Phụ huynh từ chối đề xuất | `ContractService.reject` | `contracts.status = 'REJECTED'` |
| Gia sư rút đề xuất do mình tạo | `ContractService.withdraw` | `contracts.status = 'CANCELLED'` |
| Gia sư từ chối hợp đồng do staff tạo | `ContractService.tutorDecline` | `contracts.status = 'REJECTED'` |
| Đề xuất quá hạn (`expires_at < NOW()`) hoặc trùng lịch gia sư lúc accept | `ContractAcceptService.doAccept`/`finalize` | `contracts.status = 'EXPIRED'` |
| Nhân viên hỗ trợ gỡ đăng tuyển để sửa lại | `StaffClassRequestService.unpublish` | `OPEN → WORKING` hoặc `NEW`; các lượt `APPLIED` bị xoá (không phải `REJECTED`) |
| Nhân viên hỗ trợ hủy đơn | `StaffClassRequestService.cancel`/`cancelRequest` | `class_requests.status = 'CANCELLED'`; lớp `OPEN` (TRIAL/ACTIVE) gắn với đơn bị đóng, gia sư `TERMINATED` |
| Dạy thử thất bại → ghép lại gia sư khác | `StaffClassRequestService.rematch`/`rematchClass` | lớp `TRIAL` cũ → `CANCELLED` hoặc `TRIAL_FAIL`, gia sư cũ `class_applications.status='TERMINATED'`, đơn → `class_requests.status = 'REMATCH'` (các lượt `REJECTED` trước đó được mở lại `APPLIED`, trừ gia sư vừa bị `TERMINATED`) |
| Dạy thử thành công → chính thức | `StaffClassRequestService.activateTrialClass` (gọi từ `complete`, `completeDirectClass`, `tutorActivateTrial`) | `classes.status = 'TRIAL' → 'ACTIVE'`; tạo phí nhận lớp (Offline) hoặc đặt hạn nộp phí (Online, nếu gia sư tự thu) |
| Dạy thử thất bại, hủy thẳng (không ghép lại) | `cancelDirectTrialClass` (Đường B) / phần tương ứng trong khiếu nại | `classes.status = 'CANCELLED'`, hủy phí nháp, ẩn bài giảng |

## Ràng buộc dữ liệu seed cần tuân thủ

- **`class_requests`** hiện tại (sau V3-V8): **không còn** các cột `student_id`, `student_name`,
  `student_school`, `student_learning_goal`, `no_applicant_reminded_at`, `contact_name`, `contact_phone`.
  `purpose` đã gộp vai trò của `student_learning_goal` cũ. `parent_id` **bắt buộc** (not null).
  `source` chỉ còn `STAFF` hoặc `POSTING`. `status` chỉ còn `NEW, WORKING, OPEN, MATCHED, REMATCH,
  CANCELLED` — **không có** trạng thái "đã publish nhưng chưa ai ứng tuyển" riêng, `OPEN` dùng chung.
- **Không có cột `classes.class_request_id` hay `class_requests.student_id` để tra trực tiếp** (đã bỏ ở
  V3) — seed khi cần biết lớp nào thuộc đơn nào phải tự suy luận qua đúng chuỗi JOIN thật:
  `classes.contract_id → contracts.room_id → chat_rooms.class_application_id →
  class_applications.class_request_id` (xem `ParentPostingService.LATEST_CLASS_JOIN` hoặc
  `StaffClassRequestService.CLASS_REQUEST_ID_SUBQUERY` để chép đúng).
- **`contracts`**: bắt buộc `room_id`, `tutor_id`, `version` (tăng dần theo từng `room_id`), `class_type`
  (`SHORT_TERM`/`REGULAR`), `fee_percentage`, `price_per_session` (> 0), `trial_date`/`trial_time_from`/
  `trial_time_to` (from < to), `class_mode` (`AT_HOME`/`ONLINE`), `expires_at`, `start_date`,
  `created_by` (`TUTOR`/`STAFF`), `policy_version`, `policy_snapshot`. Phải có `student_id` **hoặc**
  `student_name` (ràng buộc `chk_contract_student`); học sinh có hồ sơ rồi thì dùng `student_id`, chưa có
  thì dùng tên tự do `student_name`/`student_grade`/`student_learning_goal` — **không nên** dùng tên tự do
  khi học sinh đó đã có sẵn hồ sơ của đúng phụ huynh đó (xem mục "Lưu ý" bên dưới).
  `status` chỉ còn `PENDING, ACCEPTED, REJECTED, CANCELLED, EXPIRED`.
- **`classes`**: bắt buộc `tutor_id`, `student_id`, `teaching_mode`, và **một trong hai** `class_request_id`
  hoặc `contract_id` (ràng buộc `chk_classes_origin`) — do luồng thật luôn tạo từ `contracts` nên seed cũng
  nên luôn set `contract_id`, không set `class_request_id` trực tiếp (cột đó chỉ còn ở lớp cũ chưa dọn, xem
  trên). `status` hợp lệ theo schema: `TRIAL, ACTIVE, LOCKED, COMPLETED, CANCELLED, TRIAL_FAIL` — **nhưng
  `LOCKED` chưa có nghiệp vụ nào dùng, không seed trạng thái này** (xem ghi chú trong
  `V2__seed_dev_data.sql`).
- **`contract_schedule_slots`**: lịch học hằng tuần của hợp đồng; khi lớp được tạo, `class_schedules` của
  lớp copy nguyên từ đây (`ContractAcceptService.createClassSchedules`) — seed lớp `ACTIVE`/`TRIAL` nên
  giữ `class_schedules` khớp với `contract_schedule_slots` của hợp đồng tương ứng, không tự đặt lịch khác.
- **`class_applications`**: `status` chỉ còn `APPLIED, SELECTED, REJECTED, TERMINATED`; mỗi
  `(class_request_id, tutor_id)` chỉ một dòng.
- **`chat_rooms`**: `room_type` chỉ còn `DIRECT` hoặc `APPLICATION`; phòng `APPLICATION` luôn có
  `class_application_id`, phòng `DIRECT` thì không.
- Vai trò nhân viên vận hành hiện tại chỉ còn `SUPPORT_STAFF` (không còn `RECEPTIONIST`/"lễ tân" trong
  code, dù một số tài liệu cũ còn nhắc).

## Lưu ý khi viết seed (rút từ các lỗi đã gặp)

- Nếu một phụ huynh trong room/contract đã có sẵn học sinh cùng tên trong `students`, hãy gán thẳng
  `contracts.student_id` vào học sinh đó thay vì lặp lại `student_name` dạng tự do — luồng thật
  (`ContractService.validate`) chỉ cho dùng `student_name` khi phụ huynh **chưa** có học sinh đó trong hệ
  thống.
- Số tiền hoàn/thu ở `payments`/`disbursements` phải tính đúng theo `SettlementCalculator.calculate`: hủy
  lớp trong tháng đầu (dù lỗi bên nào) → hoàn phụ huynh **100%** phần học phí của các buổi chưa dạy (lớp
  Online), không giữ lại phần trăm nào theo `caseType`; gia sư (Offline) được hoàn phần phí nhận lớp đã
  nộp dư so với số buổi thực tế. Xem `platform_fee_policies` cho phần trừ phí gia sư trên phần đã dạy.
- Không seed `classes.status = 'LOCKED'` hay vai trò `RECEPTIONIST` — hai thứ này không còn nghiệp vụ.
