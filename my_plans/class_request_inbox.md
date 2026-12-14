# Plan: Quản lý lớp cần gia sư dạng hộp thư (3 cột), tự gán lễ tân

Trạng thái: **đã code, chờ người dùng kiểm thử, chưa commit**. Nhánh: tách từ `dev` (đề xuất `feature/class-request-inbox`).
Mockup đã duyệt: `my_plans/mockup_class_requests_inbox.html`.

## Đã chốt

- Bỏ submenu. Sidebar chỉ còn một mục "Quản lý lớp cần gia sư"; badge = số đơn **Chờ xử lý của riêng lễ tân đó**.
- Trong trang: 3 tab **Của tôi / Chưa gán / Tất cả** (ai giữ) + ô lọc trạng thái (mặc định "Đang hoạt động").
- 6 trạng thái: Chờ xử lý, Đang xử lý, Đã đăng, Ghép thành công, Đang ghép lại, Đã hủy. Bỏ "Đang dạy thử" khỏi màn này.
- Chờ xử lý -> Đang xử lý: lễ tân chuyển **thủ công**. Đã đăng / Ghép thành công **không đổi tay**: tự nhảy khi bấm
  Đăng lớp / Chọn gia sư. Dropdown chuyển trạng thái chỉ còn Bắt đầu xử lý và Hủy.
- Chỉ sửa được thông tin đơn khi đơn **của mình và đang Đang xử lý**. Đơn người khác: chỉ xem.
- Tự gán khi phụ huynh đăng tin hoặc gửi đơn tư vấn: chỉ lễ tân **đang đăng nhập** (dùng `PresenceService`),
  chọn người ít đơn nhất, bỏ ai đã đủ **10 đơn** (Chờ xử lý + Đang xử lý). Không ai đủ điều kiện -> đơn **Chưa gán**.
- Lễ tân tự nhận đơn Chưa gán (nút Nhận xử lý) và trả lại được. Lễ tân tắt web/đăng xuất: **giữ nguyên** đơn của họ.
- Đơn Chưa gán quá lâu: **nhắc Quản trị viên**.
- Lễ tân xem được đơn của người khác. Quản trị viên vẫn đổi người phụ trách (API `POST /{id}/assign` đã có).

## Hiện trạng cần biết (đã đọc code)

- `class_requests.assigned_staff_id` đã có (V12). `StaffAssignmentService.pickPostingOwner()` đang chọn **cả lễ tân offline**
  khi không ai online và tính cả OPEN/REMATCH + đoạn chat -> phải viết lại theo quy tắc mới.
- Chỉ `ParentPostingService:78` gọi `pickPostingOwner`; đơn tư vấn (`ConsultationService`) **chưa tự gán**, phải thêm.
- Status chỉ có `NEW/OPEN/MATCHED/REMATCH/CANCELLED` (ràng buộc `chk_class_requests_status` và `chk_class_requests_ready`
  ở V1). Cần thêm `WORKING`.
- Quyền "lễ tân chỉ thấy tin NEW của mình" đang ở `StaffClassRequestQueryRepository.applyViewerFilter` và
  `StaffClassRequestService:705` (`canOperate`) -> đổi thành xem tất cả, thao tác chỉ chủ đơn/Admin.
  Việc này **đảo ngược** một dòng trong `posting_owner_chat.md` ("tin chờ duyệt chỉ người phụ trách thấy"); đoạn chat vẫn ẩn như cũ.
- Job nền dùng `@Scheduled` (xem `MessagingJobs`); thông báo Admin dùng `MatchingLifecycleSupport.notifyAdmins`.
- FE `ClassRequests.jsx` dài ~2050 dòng, form nằm trong modal; presence do `PresenceHeartbeat.jsx` (cần xác nhận chạy ở mọi trang lễ tân).

## Các bước (mỗi bước kiểm tra xong mới sang bước sau)

### Backend

1. **Migration `V15`**: cho phép `WORKING` (sửa 2 CHECK; `WORKING` không bắt buộc `student_id`, cần `class_requirement`
   như `OPEN`... chốt khi viết, xem câu hỏi 2); thêm `assigned_at`, `unassigned_reminded_at`;
   bảng `class_request_events` (id, class_request_id, actor_id, action: AUTO_ASSIGN/CLAIM/RELEASE/START/TRANSFER, created_at)
   để hiện "Lịch sử". Cấu hình `app.class-request.max-active-per-receptionist=10` trong `application.yml`.
2. **Tự gán**: viết lại `pickPostingOwner` (chỉ online, đếm `NEW+WORKING`, `< giới hạn`, ít nhất trước, rỗng nếu không ai).
   Gọi cho cả đăng tin (`ParentPostingService`) và đơn tư vấn (`ConsultationService`). Ghi event `AUTO_ASSIGN`.
   Chọn người + gán trong một transaction, khóa theo người được chọn để hai đơn đến cùng lúc không vượt 10.
3. **API thao tác** (lễ tân/Admin):
   `POST /{id}/claim` (UPDATE có điều kiện `assigned_staff_id IS NULL`, kiểm tra < 10, 409 nếu đã bị nhận),
   `POST /{id}/release` (chủ đơn trả về Chưa gán), `POST /{id}/start` (NEW -> WORKING, chỉ chủ đơn).
   `/assign` của Admin giữ nguyên, ghi thêm event `TRANSFER` và không bị giới hạn 10.
4. **Quy tắc sửa/đăng/hủy**: sửa đơn (`PUT`) chỉ khi `WORKING` và là chủ đơn (đang ghép lại giữ quy tắc cũ: chỉ
   học phí, mục đích học, yêu cầu gia sư); `publish` chỉ từ `WORKING`; hủy: chủ đơn từ NEW/WORKING/OPEN/REMATCH.
   Sửa các chỗ đang kiểm `"NEW"` ở `StaffClassRequestService` (~181, ~235, ~705) và `ClassApplicationRepository`.
5. **API danh sách/đếm**: `GET /class-requests?view=mine|unassigned|all&status=ACTIVE|NEW|WORKING|OPEN|REMATCH|MATCHED|CANCELLED&keyword&page`
   (bỏ tab `trial`); `GET /class-requests/inbox-summary` trả số đếm theo tab và trạng thái, `myLoad`, `limit`.
   Chi tiết trả thêm người phụ trách, `assignedAt`, lịch sử event. Gỡ `applyViewerFilter` (lễ tân xem tất cả).
6. **Nhắc Admin**: job `@Scheduled` mỗi phút, đơn `NEW` chưa gán quá 30 phút và chưa nhắc -> `notifyAdmins`, đặt `unassigned_reminded_at`.
7. **Test BE**: tự gán (chỉ online, bỏ người đủ 10, không ai thì null, đua nhau không vượt 10), claim 409, release, start,
   chặn sửa khi không phải WORKING/không phải chủ đơn, job nhắc. Chạy `mvn test`.

### Frontend (theo `frontend/AGENTS.md`: Light/Dark, Vietnamese, lucide, tái dùng `components/ui`)

8. **Menu và route**: `receptionistMenu.js` / `adminMenu.js` bỏ `children`; `App.jsx` đổi `class-requests/:tab` thành
   `class-requests` (giữ redirect cho đường cũ `/class-requests/new` ...); xóa `classRequestChildren` nếu hết nơi dùng
   (`AdminDashboard`, `ReceptionistDashboard`, `notificationLinks` đang trỏ tới `/class-requests/...`, sửa link).
9. **API client**: `staffClassRequestApi.js` thêm claim/release/start/inbox-summary, đổi tham số danh sách.
10. **Tách form**: rút form trong modal (`ClassRequests.jsx` ~1270-1420) thành `ClassRequestForm` dùng lại cho
    modal "Tạo lớp" và cho cột giữa. Làm nhỏ từng bước, mỗi lần kiểm tra build, không đổi hành vi modal.
11. **Trang mới** `pages/admin/classRequests/ClassRequestInbox.jsx` + `InboxList`, `InboxDetail`, `InboxSidePanel`:
    cột trái (tab, tìm kiếm, ô lọc), cột giữa (thanh tiến trình, form, nút Hủy đơn / Lưu / Đăng lớp, địa chỉ chỉ hiện khi học tại nhà),
    cột phải (người phụ trách, gia sư ứng tuyển + nút Chọn, nguồn đơn, lịch sử). Tái dùng modal ứng tuyển / chọn gia sư /
    hủy / ghép lại hiện có; Đăng lớp và Chọn gia sư tự đổi trạng thái theo kết quả API.
12. **Responsive**: dưới `lg` hiện danh sách -> bấm vào mở chi tiết (nút quay lại), cột phải thành khối dưới form.
13. **Presence**: xác nhận `PresenceHeartbeat` chạy ở mọi trang của lễ tân (không chỉ màn tin nhắn); sửa nếu thiếu.
14. **Kiểm tra**: test FE, `npm run build`, rà checklist AGENTS.md mục 6, `docker compose up --build`.
    Dừng để người dùng tự kiểm thử, **chưa commit**.

## Câu hỏi còn mở (đề xuất mặc định, bạn chỉ cần sửa chỗ khác ý)

1. **Trang Quản trị viên** dùng chung bố cục này (thấy tất cả, đổi người phụ trách, không bị giới hạn 10)? *Mặc định: có.*
2. **Đơn đã đăng / ghép thành công / đã hủy**: khóa hẳn form, không có đường quay lại Đang xử lý? *Mặc định: khóa.*
3. **Chỗ trong giới hạn 10**: chỉ tính Chờ xử lý + Đang xử lý (đã đăng thì giải phóng chỗ)? *Mặc định: đúng vậy.*
4. **Giới hạn 10 và ngưỡng nhắc 30 phút**: để trong `application.yml`, Admin không chỉnh trên giao diện? *Mặc định: đúng.*
5. **Nhắc Admin**: chỉ nhắc một lần mỗi đơn? *Mặc định: một lần.*
6. **"Đăng nhập" = đang mở web** (ping 70 giây của `PresenceService`), không phải còn phiên đăng nhập. Chấp nhận?
   *Mặc định: chấp nhận; lễ tân đóng tab là coi như offline và không được gán đơn mới, đơn cũ vẫn giữ.*
7. **Đơn Chưa gán, "Đăng lớp" khi chưa Bắt đầu xử lý**: không cho (phải Chờ xử lý -> Đang xử lý trước). *Mặc định: không cho.*
8. **Dữ liệu cũ**: đơn `NEW` hiện có giữ nguyên là Chờ xử lý, không backfill (đang dev). *Mặc định: đúng.*

## Khác với plan khi code

- Đơn **Đang ghép lại** không có nút Đăng lớp (đã hiển thị cho gia sư); chỉ có nút Lưu và sửa 3 trường như cũ.
- Đơn dạy thử (Ghép thành công, lớp đang TRIAL) vẫn có "Xác nhận ghép thành công" và "Ghép lại" trong menu Chuyển trạng thái, để không mất chức năng.
- Lễ tân tạo đơn hộ phụ huynh: đơn vào thẳng Đang xử lý và gán cho người tạo (Quản trị viên tạo thì để Chưa gán).
- Admin đổi người phụ trách giờ áp dụng cho mọi nguồn đơn (không chỉ tin đăng).
- Đã chạy: `mvn test` (trừ 1 test giờ dạy không liên quan), `vite build`, kiểm tra V1..V15 trên DB tạm. Chưa thử trên trình duyệt với backend mới.
