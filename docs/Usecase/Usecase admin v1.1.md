**ĐẶC TẢ USE CASE**  
  **QUẢN TRỊ VIÊN (ADMIN)**

Phiên bản: v1.4 (02/12/2026) — bản v1.3 (01/12), v1.2 (chỉnh khớp mã nguồn) và v1.1 (08/11).

Nội dung cập nhật v1.4 (đối chiếu mã nguồn nhánh `feature/project-docs`, 02/12/2026):

- UC-ADM-03: khoản phí của lớp đang dạy thử (chưa `PAID`) tự chuyển `CANCELLED` khi hủy lớp. UC-ADM-06: bổ sung đường "Ghép lại" trực tiếp trên lớp "Đang dạy thử".
- UC-ADM-07, UC-ADM-08: sửa tên nút, câu xác nhận và thông báo theo trang Quản lý Gia sư.
- UC-ADM-09 (phần B): trang "Hội thoại" đã gỡ tab Bảng phí — cấu hình phí theo loại lớp hiện chỉ có API, chưa có giao diện.
- UC-ADM-12: bổ sung popup "Xác nhận tạo tài khoản" trước khi tạo nhân sự.
- UC-ADM-16: sửa theo trang dùng chung `PaymentReviewPage` — 6 tab trạng thái, không có bộ lọc tháng/gia sư, modal chi tiết chỉ gồm số tiền, trạng thái, học viên, phụ huynh, thời điểm tạo và thanh toán.
- UC-ADM-20, 21, 22: theo trang "Hội thoại" mới (migration V4 — nhận phụ trách hội thoại và nhắn tin trong phòng); duyệt tin đăng thực hiện tại trang Lớp cần gia sư; lớp dạy thử từ nhắn tin trực tiếp chưa có giao diện (xem UC-REC-18/19/20).

Nội dung cập nhật v1.3 (đối chiếu mã nguồn hiện tại, 01/12/2026):

- Luồng phí nhận lớp đổi sang **thanh toán tự động qua PayOS** (mã nguồn đã bỏ các API nộp minh chứng, thu hộ, chỉnh tỷ lệ phí trên khoản phí, xác nhận/yêu cầu nộp lại). Viết lại:
  - UC-ADM-09 → **"Cấu hình tỷ lệ phí nhận lớp"** (tỷ lệ phí theo đơn và bảng cấu hình phí theo loại lớp `platform_fee_policies`).
  - UC-ADM-16 → **"Theo dõi khoản phí nhận lớp"** (trạng thái `UNPAID` / `PENDING` / `PAID`).
  - UC-ADM-17 → **"Xử lý giao dịch PayOS bất thường"** (gắn thủ công giao dịch `ORPHAN` / `ANOMALY`).
- §1.2, §1.3: bỏ "Phê duyệt phí nhận lớp (QR Proof)", LN-2 viết lại theo PayOS; LN-4 sửa — tài khoản học sinh tạo tự động khi ghép lớp, không phụ thuộc thanh toán; thêm LN-8 (tin đăng & nhắn tin).
- UC-ADM-05.1: lớp tạo từ nhắn tin trực tiếp xác nhận qua `POST /api/v1/staff/chat/classes/{id}/complete` (UC-ADM-22), không phải `complete-match`; khoản phí được tính lại ở trạng thái `UNPAID`.
- Bổ sung UC-ADM-20 (Duyệt tin đăng của phụ huynh), UC-ADM-21 (Giám sát hội thoại và kiểm duyệt tin bị chặn), UC-ADM-22 (Xử lý lớp dạy thử tạo từ nhắn tin trực tiếp).
- Ghi chú chung: các mã migration (V27, V30, V31…) trong tài liệu là mã lịch sử; thư mục migration hiện đã gộp thành V1–V3. Sửa lỗi chính tả "ADMMIN".

Lịch sử thay đổi v1.2 (tham khảo — các mục về phí nhận lớp đã được thay thế ở v1.3):

Nội dung cập nhật v1.2 (chỉnh khớp với mã nguồn tại dev):

- UC-ADM-01: bỏ trường "Gia sư chỉ định (tùy chọn)" khỏi form tạo lớp (chức năng gia sư chỉ định đã loại, V27 — 20/11).
- UC-ADM-04: viết lại theo luồng hiện tại — lớp "Chờ xử lý" có nút "Đăng lớp" (bổ sung thông tin rồi đăng, "Lưu và đăng lớp"/"Chỉ lưu"); lớp "Đang ghép lại" có nút "Sửa thông tin" (chỉ sửa học phí/buổi, yêu cầu lớp học, mục tiêu học tập, yêu cầu đối với gia sư); không còn nút "Xác nhận đơn" và các bước đổi gia sư chỉ định.
- UC-ADM-05: đánh dấu "Đã loại khỏi hệ thống (20/11, V27 — thay thế bằng luồng MSG)" — cột `class_requests.requested_tutor_id` đã DROP, không còn endpoint xác nhận đơn chỉ định; phụ huynh đã chọn sẵn gia sư thì đăng tin qua MSG (`POST /api/v1/parent/postings`, Lễ tân duyệt), gia sư được ghép qua chọn từ danh sách ứng tuyển (UC-ADM-02) hoặc đề xuất MSG. Nội dung giữ lại chỉ làm tham khảo.
- UC-ADM-06: cập nhật bước 7 — không còn nhánh "Gia sư chỉ định / Xác nhận đơn" (đã loại); ngoại lệ 7.1 sửa theo API_DESIGN (lớp ghép lại hiển thị với gia sư như lớp đăng tuyển bình thường, không bị tạm ẩn).
- UC-ADM-07: bổ sung quy định bắt buộc — từ chối hồ sơ gia sư phải nhập lý do (rejectionReason; thiếu thì API trả 400 MISSING_REJECTION_REASON).
- UC-ADM-08: sửa danh sách tab thành 4 tab (Tất cả / Chờ duyệt / Đang hoạt động / Ngưng hoạt động; backend còn nhận giá trị REJECTED); bổ sung tính năng quản lý gói lưu trữ tài liệu buổi học (V30): chọn gói FREE (1 GB, vô thời hạn) / PRO (10 GB) / PREMIUM (50 GB) kèm thời hạn 1/3/12 tháng ở form sửa, xem gói hiện hành + lịch sử thuê bao trong modal chi tiết (GET /tutors/{id}/storage-subscriptions).
- UC-ADM-09: viết lại thành "Tiếp nhận và thu hộ minh chứng phí nhận lớp" — trang phí không có nút "Tạo đơn" (PaymentReviewPage không có button tạo); khoản phí do hệ thống tự sinh (bản nháp NEW khi ghép TRIAL, kích hoạt NOT_SUBMITTED khi ghép thành công); minh chứng do Gia sư tải lên hoặc Lễ tân/Admin thu hộ tại quầy (POST /payments/{id}/collect-proof); Admin chỉnh tỷ lệ phí khi khoản chưa có minh chứng.
- UC-ADM-10: sửa mô hình danh sách học sinh — 4 thẻ chỉ số và tab Chờ duyệt / Đã duyệt (gồm "Đã tạo account") / Tất cả; trang chạy trên dữ liệu mock, chưa có API quản lý hồ sơ học sinh; nút "Tạo account" chỉ cập nhật trạng thái mock (username = SĐT phụ huynh, mật khẩu mặc định) — tài khoản học sinh thật được tạo tự động tại bước ghép lớp/chọn gia sư (UC-ADM-02).
- UC-ADM-11: sửa hậu điều kiện — danh sách không có "số khiếu nại của từng Admin" (EmployeeSummaryResponse chỉ gồm mã NV, họ tên, email, SĐT, vai trò, ngày vào làm, trạng thái); thống kê công việc chỉ hiện trong chi tiết theo vai trò.
- UC-ADM-12: sửa tên vai trò thành RECEPTIONIST / ACCOUNTANT (bản v1.1 ghi sai "ADMEPTIONIST, ADMOUNTANT"); bổ sung trường "Vai trò" (Lễ tân / Kế toán, bắt buộc) vào modal thêm nhân sự; cập nhật bước tạo thành modal bàn giao thông tin đăng nhập.
- UC-ADM-13: làm rõ vai trò người tạo (Lễ tân hoặc Admin tại quầy — POST /api/v1/complaints cho phép RECEPTIONIST/ADMIN); trường "Vai trò" trong đơn (complainantRole) mặc định "Phụ huynh", có thể chuyển "Gia sư"; bổ sung ghi chú phạm vi khiếu nại (WBS 6.1 loại khỏi kế hoạch 23/11, module giữ nguyên).
- UC-ADM-14: bổ sung ghi chú phạm vi; làm rõ thao tác sửa chỉ được khi đơn còn "Chờ xử lý" và loại khiếu nại/lớp bị khiếu nại không đổi được sau khi tạo (kèm ngoại lệ 409 COMPLAINT_INVALID_STATE).
- UC-ADM-15: sửa actor — gửi yêu cầu hoàn tiền do Lễ tân (hoặc Admin) thực hiện, xử lý hoàn tiền do Kế toán (hoặc Admin); thêm ghi chú phạm vi.
- UC-ADM-17: viết lại — 1 hành động "Xác nhận" với ô "Số tiền thực nhận"; nếu thực nhận nhỏ hơn phải nộp, hệ thống TỰ ĐỘNG chuyển "Yêu cầu nộp lại" kèm lý do tự sinh; "Yêu cầu gửi lại" là nhánh riêng (lý do tự nhập, không có checklist lý do mẫu); thêm ràng buộc PAYMENT_SAME_ACTOR (người nộp/thu hộ không được tự xác nhận); bỏ mục "Cú pháp chuyển khoản mong đợi" (không có trong UI); bổ sung ghi chú công cụ zoom/xoay ảnh và checklist lý do mẫu chưa có trong UI.
- UC-ADM-18: sửa actor thành Kế toán (hoặc Admin) — mọi endpoint RefundController cho phép hasAnyRole('ACCOUNTANT','ADMIN'); trang "Hoàn tiền" dùng chung AccountantRefunds cho cả /accountant/refunds và /admin/refunds; tham chiếu UC-ACC-04; bổ sung ràng buộc REFUND_SAME_ACTOR (người lập đề xuất không tự xử lý) và điều kiện chuyển khiếu nại về PENDING chỉ khi đang PROCESSING.
- §1.2 / §1.3: bổ sung ghi chú — dashboard, phân tích và nhật ký hoạt động hiện chạy dữ liệu mock (chưa có endpoint đọc audit_logs).


# **PHẦN I. MÔ TẢ VAI TRÒ ADMIN TRONG HỆ THỐNG**

## **1.1 Định nghĩa vai trò**

Admin (Quản trị viên) là người vận hành trung tâm gia sư, chịu trách nhiệm điều phối toàn bộ quy trình từ khi phụ huynh gửi yêu cầu tìm gia sư cho đến khi lớp học vận hành ổn định và phí nhận lớp được đối soát thành công. Admin đóng vai trò trung gian kết nối Phụ huynh — Gia sư — Học sinh, đảm bảo chất lượng dịch vụ, giám sát vận hành và duy trì tính minh bạch tài chính của trung tâm.

## **1.2 Trách nhiệm chính**

| Trách nhiệm | Mô tả  |
| :---- | :---- |
| Quản lý Lớp cần gia sư | Tiếp nhận yêu cầu đăng ký học từ Phụ huynh (phụ huynh liên hệ trực tiếp hoặc tự đăng tin sau khi đăng nhập Google), đăng lớp cho gia sư ứng tuyển và chọn gia sư từ danh sách ứng tuyển. Nếu phụ huynh tự chọn gia sư qua nhắn tin và đồng ý đề xuất lớp học, lớp dạy thử được tạo tự động, không qua Admin. Theo dõi dạy thử, xác nhận ghép thành công, ghép lại, hủy lớp. |
| Quản lý hồ sơ Gia sư | Duyệt hồ sơ gia sư đăng ký mới, quản lý trạng thái hoạt động, chỉnh sửa thông tin |
| Quản lý hồ sơ Học sinh | Tra cứu hồ sơ học sinh (trang hiện chạy dữ liệu mock — UC-ADM-10); tài khoản học sinh được tạo tự động khi lớp được ghép gia sư (UC-ADM-02) hoặc khi phụ huynh đồng ý đề xuất lớp học |
| Cấu hình & theo dõi phí nhận lớp | Quản lý tỷ lệ phí nhận lớp (theo đơn và theo loại lớp — UC-ADM-09); theo dõi trạng thái thanh toán PayOS (UC-ADM-16); xử lý giao dịch PayOS bất thường cùng Kế toán (UC-ADM-17) |
| Tin đăng & giám sát nhắn tin | Đăng/hủy tin đăng của phụ huynh tại trang Lớp cần gia sư, xem và nhận phụ trách hội thoại, xử lý lớp dạy thử tạo từ nhắn tin trực tiếp (UC-ADM-20, 21, 22 — UC-ADM-22 mới có API) |
| Giám sát vận hành & báo cáo | Theo dõi doanh thu, tỷ lệ ghép lớp, số lượng gia sư/học sinh mới, xuất báo cáo (chạy trên dữ liệu mock — chưa nối API, xem §1.3 ghi chú) |
| Quản lý thông báo | Nhận thông báo từ hệ thống (backend đã ghi bảng `notifications` nhưng chưa có API đọc — trang Thông báo hiện là giao diện mẫu) |
| Kiểm soát nhật ký hoạt động | Giám sát audit trail, theo dõi mọi thao tác quan trọng trong hệ thống (chạy trên dữ liệu mock — chưa có endpoint đọc audit_logs, xem §1.3 ghi chú) |
| Quản lý nhân sự Lễ tân, Kế toán | Thêm mới, chỉnh sửa thông tin, phân quyền và quản lý trạng thái hoạt động của nhân viên trung tâm. |
| Xử lý khiếu nại & Đối soát tài chính | Giám sát toàn bộ khiếu nại (Hoàn tiền / Không hoàn tiền) do Lễ tân tiếp nhận, duyệt xử lý và đối soát dòng tiền thu \- chi |

 

## **1.3 Các luồng nghiệp vụ chính**

Tóm tắt 8 luồng nghiệp vụ chính:

| Luồng | Tên | Mô tả ngắn |
| :---- | :---- | :---- |
| LN-1 | Quản lý lớp cần gia sư | Từ yêu cầu PH (tin đăng của phụ huynh hoặc phụ huynh liên hệ trực tiếp; form công khai cho khách đã ngừng dùng) → Tư vấn (\<12h) → Đăng lớp và chọn gia sư ứng tuyển (gia sư do phụ huynh chọn sẵn đến từ đề xuất MSG, không phải "gia sư chỉ định" đã loại) → Đang dạy thử → Ghép thành công (nếu dạy thử thất bại: Phụ huynh chọn ghép lại → Đang ghép lại → chọn gia sư mới) |
| LN-2 | Phí nhận lớp (PayOS) | Ghép lớp → hệ thống sinh khoản phí `UNPAID` → lớp chính thức: tính lại số tiền → Gia sư quét QR PayOS → hệ thống tự đóng khoản phí (`PAID`); giao dịch mồ côi/bất thường do Admin/Kế toán gắn thủ công |
| LN-3 | Quản lý Gia sư | Duyệt hồ sơ mới → Quản lý trạng thái → Sửa/Xóa thông tin |
| LN-4 | Quản lý Học sinh | Tài khoản học sinh tạo tự động khi ghép lớp → tra cứu hồ sơ (trang quản lý đang chạy dữ liệu mock) |
| LN-5 | Giám sát & Báo cáo vận hành | Dashboard thống kê, biểu đồ doanh thu, xuất báo cáo (dữ liệu mock — chưa nối API) |
| LN-6 | Quản lý nhân sự  | CRUD, cấp quyền, theo dõi hoạt động và trạng thái nhân sự |
| LN-7 | Giám sát khiếu nại & Đối soát thu chi | Tiếp nhận khiếu nại tại quầy → Phân loại hoàn tiền/không hoàn tiền → Đối soát doanh thu thực |
| LN-8 | Tin đăng & nhắn tin phụ huynh – gia sư | Phụ huynh đăng tin → bổ sung và đăng tin tại trang Lớp cần gia sư (UC-ADM-20) → gia sư ứng tuyển → chat và đề xuất lớp → phụ huynh đồng ý → lớp `TRIAL` tự tạo; giám sát và nhận phụ trách hội thoại (UC-ADM-21); xử lý lớp dạy thử từ nhắn tin trực tiếp (UC-ADM-22). Chi tiết: `Usecase_Messaging_Parent_Tutor.md` |

> **Trạng thái LN-5 (v1.2):** Dashboard thống kê (AdminDashboard), phân tích doanh thu (AdminAnalytics) và trang Nhật ký hoạt động (AdminLogs) hiện chạy trên dữ liệu mock (`data/mockData`: activityLogs, revenueData) — chưa nối API; phía backend có bảng `audit_logs` và service ghi nhận nhưng chưa có endpoint nào để Admin đọc. Phần "Giám sát & báo cáo" ở trên mô tả thiết kế mục tiêu, chưa phải tính năng hoạt động thực tế.

 

# **PHẦN II. BẢNG MÔ TẢ USE CASE CHI TIẾT**

## **UC-ADM-01: Tạo lớp cần gia sư**

| Mã UC | UC-ADM-01 |
| :---- | :---- |
| **Tên UC** | Tạo lớp cần gia sư |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Phụ huynh liên hệ trung tâm để tìm gia sư, có thể đã chọn sẵn gia sư hoặc chưa. Yêu cầu phụ huynh gửi trên website tự tạo lớp ở "Chờ xử lý", không cần Admin tạo lại. |
| **Hậu điều kiện** | Xuất hiện lớp cần gia sư mới ở trạng thái "Chờ xử lý". |
| **Kịch bản chính** | 1\. Admin chọn mục "Quản lý lớp cần gia sư". 2\. Hệ thống hiển thị danh sách lớp với các tab: Tất cả, Chờ xử lý, Đã đăng, Đang dạy thử, Ghép thành công, Đang ghép lại, Đã hủy; có tìm kiếm, sắp xếp theo thời gian và số gia sư ứng tuyển, và nút "Tạo mới lớp". 3\. Admin bấm "Tạo mới lớp". 4\. Hệ thống hiển thị form gồm: Họ tên phụ huynh, SĐT, Họ tên học sinh, Khối lớp, Trường học, Yêu cầu lớp học, Mục tiêu học tập, Hình thức học, Học phí/buổi, Số buổi/tuần, Tỷ lệ phí nhận lớp, Lịch học mong muốn, Yêu cầu đối với gia sư; và 2 nút "Tạo lớp", "Hủy". Thông tin phụ huynh và học sinh không công khai với gia sư. 5\. Admin nhập thông tin và bấm "Tạo lớp". 6\. Hệ thống hiển thị popup xác nhận kèm 2 nút Đồng ý/Hủy. 7\. Admin bấm "Đồng ý". 8\. Hệ thống thông báo thành công, lớp xuất hiện ở tab "Chờ xử lý". Chưa tạo tài khoản học sinh ở bước này. |
| **Ngoại lệ** | 4.1. Admin bấm "Hủy": hệ thống đóng form, không tạo lớp. 5.1. Thiếu thông tin bắt buộc hoặc SĐT sai định dạng: hệ thống báo lỗi, giữ nguyên dữ liệu đã nhập. 7.1. Admin bấm "Hủy" tại popup: hệ thống quay lại form. 5.2. Số điện thoại thuộc về phụ huynh khác tên: hệ thống hiện cảnh báo kèm tên phụ huynh đó và khóa nút "Tạo lớp". Admin xác nhận lại với phụ huynh: nhầm số thì đổi số điện thoại, cùng gia đình thì bấm "Dùng phụ huynh [tên]". Đúng họ tên và số điện thoại đã có thì không cảnh báo, lớp mới gắn với phụ huynh đó. |

## **UC-ADM-02: Chọn gia sư từ danh sách ứng tuyển**

| Mã UC | UC-ADM-02 |
| :---- | :---- |
| **Tên UC** | Chọn gia sư từ danh sách ứng tuyển |
| **Actor** | Admin |
| **Tiền điều kiện** | Admin đã đăng nhập. Lớp ở "Đã đăng" hoặc "Đang ghép lại". Có gia sư ứng tuyển. Admin đã trao đổi với phụ huynh và gia sư, hai bên đồng ý. |
| **Hậu điều kiện** | Lớp chuyển "Đang dạy thử". Lớp học `TRIAL` và khoản phí nhận lớp "Chưa thanh toán" (`UNPAID`, số tiền tạm tính theo 1 buổi/tuần) được tạo. Tài khoản học sinh được tạo nếu chưa có. Các gia sư còn lại được thông báo không được chọn. |
| **Kịch bản chính** | 1\. Admin bấm "Danh sách ứng tuyển" tại lớp tương ứng. 2\. Hệ thống mở modal gồm: Tên gia sư, Thời gian ứng tuyển, Lời nhắn, nút "Chọn gia sư", "Xem chi tiết". 3\. Admin bấm "Chọn gia sư". 4\. Hệ thống hiển thị popup xác nhận kèm 2 nút Đồng ý/Hủy. 5\. Admin bấm "Đồng ý". 6\. Hệ thống thông báo thành công và hiển thị tài khoản học sinh, mật khẩu mặc định nếu vừa tạo để bàn giao cho gia đình. |
| **Ngoại lệ** | 1.1. Chưa có gia sư ứng tuyển: nút "Danh sách ứng tuyển" bị khóa. 5.1. Admin bấm "Hủy" tại popup: hệ thống quay lại danh sách ứng tuyển. 6.1. Chưa có họ tên học sinh hoặc gia sư không còn hoạt động: hệ thống báo lỗi, không đổi dữ liệu. |

## **UC-ADM-03: Hủy lớp cần gia sư**

| Mã UC | UC-ADM-03 |
| :---- | :---- |
| **Tên UC** | Hủy lớp cần gia sư |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Lớp ở bất kỳ trạng thái nào trừ "Đã hủy". 3\. Lớp "Ghép thành công" phải còn trong 7 ngày kể từ ngày lớp chính thức (Quy định website I.3). |
| **Hậu điều kiện** | Lớp chuyển "Đã hủy" và gỡ khỏi trang gia sư. Lớp học đang `TRIAL`/`ACTIVE` bị hủy, gia sư đang dạy bị loại khỏi lớp. Gia sư đã ứng tuyển, gia sư đang dạy và học sinh nhận được thông báo kèm lý do. Tiền dạy do phụ huynh và gia sư tự thanh toán. Khoản phí của lớp đang dạy thử (`TRIAL`) chưa thanh toán chuyển "Đã hủy" (`CANCELLED`); khoản phí của lớp đã chính thức (`ACTIVE`) không tự hủy. |
| **Kịch bản chính** | 1\. Hệ thống hiển thị danh sách lớp kèm nút "Hủy lớp". Lớp "Ghép thành công" hiển thị đếm ngược "Còn N ngày để hủy lớp, đến hết ngày dd/mm/yyyy". 2\. Admin bấm "Hủy lớp". 3\. Hệ thống hiển thị ô nhập lý do. 4\. Admin nhập lý do và bấm "Đồng ý hủy". 5\. Hệ thống hiển thị popup xác nhận kèm 2 nút. 6\. Admin bấm "Đồng ý hủy". 7\. Hệ thống cập nhật trạng thái, gửi thông báo và báo thành công. |
| **Ngoại lệ** | 1.1. Lớp "Ghép thành công" đã quá 7 ngày: nút "Hủy lớp" bị làm mờ, hệ thống hiển thị "Đã hết hạn hủy lớp", nếu vẫn gửi yêu cầu thì từ chối. 4.1. Để trống lý do: nút xác nhận bị khóa. 6.1. Admin bấm "Hủy" tại popup: hệ thống quay lại, không thay đổi. |

## **UC-ADM-04: Bổ sung thông tin và đăng lớp**

| Mã UC | UC-ADM-04 |
| :---- | :---- |
| **Tên UC** | Bổ sung thông tin và đăng lớp (v1.2: nút "Xác nhận đơn" và các bước đổi gia sư chỉ định đã loại khỏi hệ thống — 20/11, V27; xem UC-ADM-05) |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Lớp ở "Chờ xử lý" (luồng đăng lớp) hoặc "Đang ghép lại" (luồng sửa thông tin — xem UC-ADM-06). 3\. Với lớp "Chờ xử lý": Admin đã gọi tư vấn phụ huynh. |
| **Hậu điều kiện** | Thông tin lớp được cập nhật. Với luồng đăng lớp: lớp chuyển "Đã đăng", hiển thị trên trang gia sư và trang công khai. Với luồng đang ghép lại: chỉ lưu thông tin đã sửa (học phí/buổi, yêu cầu lớp học, mục tiêu học tập, yêu cầu đối với gia sư — không sửa được thông tin phụ huynh/học sinh), gia sư đang ứng tuyển nhận thông báo thay đổi. |
| **Kịch bản chính** | 1\. Admin mở tab "Chờ xử lý" và bấm "Đăng lớp" (hoặc tab "Đang ghép lại" và bấm "Sửa thông tin"). 2\. Hệ thống hiển thị form thông tin lớp: họ tên phụ huynh, SĐT, email, địa chỉ; họ tên học sinh, khối lớp, trường học; yêu cầu lớp học, mục tiêu học tập, hình thức học, học phí/buổi, số buổi/tuần, tỷ lệ phí nhận lớp, lịch học mong muốn, yêu cầu đối với gia sư. Khi đăng lớp, SĐT phụ huynh không sửa được; khi đang ghép lại chỉ sửa được học phí, mục tiêu học tập, yêu cầu đối với gia sư và yêu cầu lớp học. 3\. Admin nhập thông tin rồi bấm "Lưu và đăng lớp" (đang ghép lại: "Lưu thay đổi"); bấm "Chỉ lưu" nếu chưa đủ thông tin để chuyển trạng thái (chỉ có ở luồng đăng lớp). 4\. Hệ thống hiển thị popup xác nhận ("Lưu thông tin và đăng lớp [mã lớp] lên trang gia sư chứ?" / "Xác nhận cập nhật lớp"). 5\. Admin bấm "Đồng ý". 6\. Hệ thống lưu thông tin và đăng lớp lên trang gia sư, lớp chuyển "Đã đăng"; khi đang ghép lại, gia sư đang ứng tuyển nhận thông báo thay đổi; hệ thống báo thành công. |
| **Ngoại lệ** | 3.1. Thiếu thông tin bắt buộc hoặc sai định dạng (họ tên phụ huynh, họ tên học sinh, SĐT, email sai định dạng, học phí thiếu hoặc nhỏ hơn 10.000₫): hệ thống báo lỗi và giữ nguyên dữ liệu đã nhập. 3.2. Đăng lớp (nút "Lưu và đăng lớp") khi thiếu yêu cầu lớp học hoặc hình thức học: hệ thống báo "Vui lòng nhập yêu cầu lớp học trước khi đăng lớp." / "Vui lòng chọn hình thức học trước khi đăng lớp." (nút "Chỉ lưu" thì bỏ qua 2 điều kiện này). 4.1. Admin bấm "Hủy" tại popup: hệ thống quay lại form, không thay đổi. |

## **UC-ADM-05: Xác nhận lớp có gia sư chỉ định** (Đã loại khỏi hệ thống — 20/11, V27)

> **Lưu ý v1.2 (Tính năng đã bị loại — không còn trong hệ thống):** Chức năng "gia sư chỉ định" đã được loại bỏ hoàn toàn (migration V27: DROP COLUMN `class_requests.requested_tutor_id`; nút "Xác nhận đơn" đã xóa khỏi trang Lớp cần gia sư; backend không còn endpoint xác nhận đơn chỉ định). Khi phụ huynh đã chọn sẵn gia sư, gia sư được ghép qua đề xuất MSG (`POST /api/v1/parent/postings`, Lễ tân duyệt tin đăng) hoặc qua chọn từ danh sách ứng tuyển (UC-ADM-02). Nội dung bên dưới chỉ còn giá trị tham khảo, không mô tả luồng hiện tại.

| Mã UC | UC-ADM-05 |
| :---- | :---- |
| **Tên UC** | Xác nhận lớp có gia sư chỉ định |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Lớp ở "Chờ xử lý" hoặc "Đang ghép lại" và có gia sư chỉ định. 3\. Admin đã trao đổi, phụ huynh và gia sư đồng ý. |
| **Hậu điều kiện** | Lớp chuyển "Đang dạy thử". Lớp học `TRIAL` và khoản phí nhận lớp "Chưa thanh toán" (`UNPAID`, số tiền tạm tính theo 1 buổi/tuần) được tạo. Tài khoản học sinh được tạo nếu chưa có. Các gia sư đang ứng tuyển (nếu có) được thông báo không được chọn. |
| **Kịch bản chính** | 1\. Admin bấm "Xác nhận đơn" tại lớp tương ứng. 2\. Hệ thống hiển thị popup xác nhận kèm 2 nút Đồng ý/Hủy. 3\. Admin bấm "Đồng ý". 4\. Hệ thống thông báo thành công, gửi thông báo tới gia sư, hiển thị tài khoản học sinh và mật khẩu mặc định nếu vừa tạo. |
| **Ngoại lệ** | 1.1. Chưa có họ tên học sinh hoặc học phí: hệ thống yêu cầu bổ sung và mở form thông tin. 3.1. Admin bấm "Hủy" tại popup: hệ thống quay lại, không thay đổi. 4.1. Gia sư không còn hoạt động: hệ thống báo lỗi, Admin đổi gia sư theo UC-ADM-04. |

## **UC-ADM-05.1: Xác nhận ghép thành công**

| Mã UC | UC-ADM-05.1 |
| :---- | :---- |
| **Tên UC** | Xác nhận ghép thành công |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Lớp ở "Đang dạy thử". 3\. Gia sư đã hoàn thành buổi dạy thử và hai bên thống nhất học chính thức. |
| **Hậu điều kiện** | 1\. Lớp chuyển "Ghép thành công". 2\. Lớp học chuyển từ `TRIAL` sang `ACTIVE`, ghi ngày chính thức. 3\. Khoản phí nhận lớp được tính lại theo số buổi/tuần và học phí chính thức, ở trạng thái "Chưa thanh toán" (`UNPAID`). 4\. Bắt đầu đếm ngược 7 ngày được hủy lớp. |
| **Kịch bản chính** | 1\. Ưu tiên chính (V31): Gia sư tự gửi **báo cáo kết quả dạy thử** "Thành công" (`POST /classes/{id}/trial-report`); hệ thống tự kích hoạt lớp `TRIAL` → `ACTIVE`. 2\. Trường hợp gia sư chưa gửi báo cáo: Admin mở tab "Đang dạy thử", bấm "Xác nhận ghép thành công" (endpoint `POST /api/v1/class-requests/{id}/complete-match`), nhập (nếu lớp còn thiếu) số buổi/tuần, học phí/buổi, có thể ghi đè tỷ lệ phí (0–50%), rồi xác nhận. Lớp tạo từ nhắn tin trực tiếp (không có đơn) xác nhận theo UC-ADM-22. 3\. Hệ thống thông báo thành công và chuyển lớp sang tab "Ghép thành công". |
| **Ngoại lệ** | 2.1. Admin bấm "Ghép lại": chuyển sang UC-ADM-06. 2.2. Admin bấm "Hủy lớp": chuyển sang UC-ADM-03. 3.1. Lớp đã có báo cáo chính thức: không kích hoạt lại; nếu kết quả "Không thành công" lớp ở `TRIAL_FAIL`, xử lý theo UC-ADM-19. 5.1. Thiếu số buổi/tuần hoặc học phí: hệ thống báo lỗi, không kích hoạt. |

## **UC-ADM-06: Ghép lại lớp**

| Mã UC | UC-ADM-06 |
| :---- | :---- |
| **Tên UC** | Ghép lại lớp khi dạy thử không thành công |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Dạy thử không thành công, gia sư đã báo cáo kết quả "Không thành công" (lớp `TRIAL_FAIL`, hệ thống tạo task trong hàng đợi). 3\. Admin đã xử lý task và hỏi ý kiến phụ huynh. |
| **Hậu điều kiện** | Đơn `class_request` chuyển "Đang ghép lại" (`REMATCH`), gia sư cũ bị loại và không ứng tuyển lại được. Các gia sư trước đó không được chọn tự quay lại danh sách ứng tuyển và nhận thông báo. Lớp cũ giữ `TRIAL_FAIL`. Gia sư và khách thấy đơn như đơn đăng tuyển bình thường. |
| **Kịch bản chính** | 1\. Admin mở task "Dạy thử thất bại cần xử lý" (UC-ADM-19) và xử lý trạng thái task. 2\. Phụ huynh đồng ý tìm gia sư khác (Admin hỏi ý kiến ngoài hệ thống). 3\. Admin bấm **"Ghép lại"** tại chi tiết task (hệ thống mở lại đơn `class_request`, đưa đơn về `REMATCH`; thao tác an toàn lặp lại nếu đơn đã `OPEN`/`REMATCH`, không đổi trạng thái task). 4\. Đơn hiển thị trong tab "Đang ghép lại"; nếu phụ huynh không muốn tìm nữa, Admin hủy đơn theo UC-ADM-03 (đơn `CANCELLED`, điền sẵn lý do). 5\. Admin chọn gia sư từ danh sách ứng tuyển (UC-ADM-02); nếu phụ huynh tự chọn được gia sư qua tin nhắn (đề xuất MSG), lớp được ghép thành công khi gia sư chấp nhận đề xuất. |
| **Luồng thay thế: Ghép lại khi gia sư chưa báo cáo** | 1a. Lớp vẫn ở "Đang dạy thử" (gia sư chưa gửi báo cáo) nhưng phụ huynh báo dạy thử không thành công. 1a.1. Admin bấm "Ghép lại" ngay tại lớp trên trang Lớp cần gia sư, nhập lý do và xác nhận (`POST /api/v1/class-requests/{id}/rematch`). 1a.2. Hệ thống hủy lớp `TRIAL` (lớp chuyển `CANCELLED`, không phải `TRIAL_FAIL`), hủy khoản phí chưa thanh toán, loại gia sư cũ (`TERMINATED`), đưa đơn về `REMATCH`, đưa các gia sư từng ứng tuyển quay lại danh sách và gửi thông báo. Tiếp tục bước 4. |
| **Ngoại lệ** | 3.1. Phụ huynh chọn "Không tìm nữa": chuyển sang UC-ADM-03, điền sẵn lý do. 3.2. Lớp không có đơn (tạo từ nhắn tin trực tiếp, không có `class_request_id`): không thể ghép lại qua task; phụ huynh liên hệ gia sư khác qua tin nhắn trực tiếp. 5.1. Đơn đang ghép lại (REMATCH) được API gia sư trả về như trạng thái "Đã đăng": gia sư và khách thấy đơn như đơn đăng tuyển bình thường và nhận ứng tuyển bình thường (V27: không còn cơ chế tạm ẩn đơn). 5.2. Admin bấm "Sửa thông tin" (UC-ADM-04): chỉ sửa được học phí, mục tiêu học tập, yêu cầu đối với gia sư; gia sư đang ứng tuyển nhận thông báo thay đổi. Lớp chuyển "Đang dạy thử" khi gia sư mới được chọn (UC-ADM-02 / đề xuất MSG), không phải sau bước sửa thông tin. |

## **UC-ADM-19: Xử lý hàng đợi dạy thử thất bại**

| Mã UC | UC-ADM-19 |
| :---- | :---- |
| **Tên UC** | Xử lý hàng đợi dạy thử thất bại (dùng chung trang với lễ tân) |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Tồn tại task từ báo cáo `FAILED` của gia sư. |
| **Hậu điều kiện** | Task được theo dõi qua `PENDING`, `IN_PROGRESS`, `RESOLVED`. Khi vào `RESOLVED`, ghi `resolved_by`/`resolved_at`; khi mở lại thì xóa hai trường này. Lớp cũ giữ `TRIAL_FAIL`. |
| **Kịch bản chính** | Trang và thao tác **giống UC-REC-17** (menu *Quản lý lớp học → Dạy thử thất bại cần xử lý*, thống kê, danh sách phân trang + lọc, chi tiết task, gán/bỏ gán, dropdown 3 trạng thái, nút Ghép lại khi có `class_request_id`, lịch sử thao tác); khác actor: Admin thay vì Lễ tân, dùng chung trang `ClassManagement` / `TrialReportTasks` của lễ tân. |
| **Ngoại lệ** | Như UC-REC-17: lớp không có `class_request_id` thì không ghép được; trạng thái ngoài 3 giá trị bị từ chối; phụ huynh không muốn tìm nữa thì hủy lớp (UC-ADM-03). |

## **UC-ADM-07: Duyệt hồ sơ Gia sư đăng ký mới**

| Mã UC | UC-ADM-07 |
| :---- | :---- |
| **Tên UC** | Duyệt hồ sơ Gia sư đăng ký mới |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập 2\. Tồn tại ít nhất 1 hồ sơ Gia sư ở trạng thái Chờ duyệt |
| **Hậu điều kiện** | 1\. Nếu Duyệt: Hồ sơ GS chuyển trạng thái → Đang hoạt động, GS có thể nhận Match Offer 2\. Nếu Từ chối: Hồ sơ bị loại, GS nhận thông báo từ chối (Lưu ý: trạng thái hoạt động (profile_status) là riêng với cờ "Đang mở nhận lớp" (is_open_to_teaching) do gia sư tự bật/tắt trên hồ sơ — tắt cờ thì gia sư không thấy đơn ghép lớp đang mở và không ứng tuyển, nhưng vẫn giữ các lớp đang dạy.) |
| **Kịch bản chính** | 1\. Admin truy cập trang "Quản lý Gia sư", chọn tab "Chờ duyệt" 2\. Hệ thống hiển thị danh sách Gia sư chờ duyệt. 3\. Admin bấm vào một hồ sơ GS. 4\. Hệ thống hiển thị thông tin chi tiết: họ tên, SĐT, ngày tháng năm sinh, quê quán, email, chuyên môn, kinh nghiệm, khu vực dạy, bảng giá, bằng cấp/chứng chỉ, ảnh đính kèm. Và 2 nút "Duyệt", "Từ chối" (cũng có trên từng dòng danh sách). 5\. Admin bấm nút "Duyệt". 6\. Hệ thống hiển thị popup "Xác nhận duyệt hồ sơ gia sư" kèm 2 nút "Duyệt hồ sơ"/Hủy. 7\. Admin bấm "Duyệt hồ sơ". 8\. Hệ thống cập nhật trạng thái GS sang "Đang hoạt động", ghi Audit Log và báo "Đã duyệt thành công hồ sơ của gia sư [tên]!". |
| **Ngoại lệ** | 5.1. Admin bấm nút “Từ chối”: hệ thống mở modal “Lý do từ chối” bắt buộc nhập (ô văn bản “Lý do từ chối *”, kèm các gợi ý lý do nhanh tự điền vào ô; để trống thì hệ thống chặn với thông báo “Vui lòng nhập lý do từ chối cụ thể!”; thiếu lý do khi gọi API thì hệ thống trả 400 MISSING_REJECTION_REASON) và 2 nút “Hủy bỏ” / “Xác nhận từ chối”. 5.1.1. Admin nhập lý do (hoặc bấm 1 gợi ý nhanh) và bấm “Xác nhận từ chối”. 5.1.1.1. Hệ thống cập nhật hồ sơ về trạng thái “Bị từ chối”, gửi thông báo từ chối kèm lý do tới Gia sư và ghi Audit Log. 5.1.2. Admin bấm “Hủy bỏ” tại modal: hệ thống quay trở lại trang cũ. 7.1. Admin bấm nút Hủy tại popup xác nhận Duyệt: hệ thống quay trở lại trang cũ (Trang chờ duyệt). |

## **UC-ADM-08: Quản lý thông tin gia sư**

| Mã UC | UC-ADM-08 |
| :---- | :---- |
| **Tên UC** | Quản lý thông tin Gia sư |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập 2\. Tồn tại ít nhất 1 Gia sư trong hệ thống |
| **Hậu điều kiện** | 1\. Hồ sơ gia sư sẽ không thay đổi nếu chỉ xem.2\. Hồ sơ gia sư sẽ được cập nhật khi Admin chỉnh sửa, bao gồm cả gói lưu trữ tài liệu buổi học (V30). (Lưu ý: trạng thái hoạt động (profile_status) là riêng với cờ "Đang mở nhận lớp" (is_open_to_teaching) do gia sư tự bật/tắt trên hồ sơ — tắt cờ thì gia sư không thấy đơn ghép lớp đang mở và không ứng tuyển, nhưng vẫn giữ các lớp đang dạy.) |
| **Kịch bản chính** | 1\. Admin truy cập trang "Quản lý Gia sư" từ trang chủ Admin. 2\. Hệ thống hiển thị danh sách GS với 4 tab: Tất cả / Chờ duyệt / Đang hoạt động / Ngưng hoạt động (backend còn nhận giá trị REJECTED — hồ sơ "Bị từ chối" — không có tab riêng trong UI) và nút xem chi tiết từng hồ sơ. 3\. Admin bấm nút "Chi tiết" ở 1 hồ sơ gia sư bất kỳ. 4\. Hệ thống hiển thị modal thông tin chi tiết GS gồm: họ tên, SĐT, ngày tháng năm sinh, quê quán, email, trạng thái hoạt động, chuyên môn, kinh nghiệm, khu vực dạy, bảng giá, bằng cấp/chứng chỉ, ảnh đính kèm; kèm khối "Gói lưu trữ tài liệu buổi học" (V30): gói hiện hành (FREE/PRO/PREMIUM), ngày hết hạn (gói miễn phí là vô thời hạn) và lịch sử các lần cấp/gia hạn gói trả phí. Nút thao tác theo trạng thái: hồ sơ "Chờ duyệt" có "Duyệt" và "Không duyệt" (từ chối bắt buộc kèm lý do — UC-ADM-07), "Đang hoạt động" có "Ngưng hoạt động" và nút "Sửa", "Ngưng hoạt động" có "Kích hoạt lại". 5\. Với hồ sơ "Đang hoạt động", Admin bấm nút "Sửa": form chỉnh sửa gồm thông tin hồ sơ và khối gói lưu trữ (V30) — chọn gói: FREE "Miễn phí (1 GB)", PRO "Pro (10 GB)", PREMIUM "Premium (50 GB)"; nếu chọn gói trả phí thì chọn thời hạn (1, 3 hoặc 12 tháng), qua hạn gói tự về Miễn phí. Sau đó ấn nút "Lưu thay đổi". 6\. Hệ thống hiển thị popup "Xác nhận lưu thay đổi thông tin": "Bạn có chắc chắn muốn cập nhật thông tin hồ sơ gia sư [tên]?" và 2 nút "Xác nhận lưu"/Hủy. 7\. Admin bấm "Xác nhận lưu". 8\. Hệ thống lưu và báo "Cập nhật thông tin hồ sơ gia sư thành công!". |
| **Luồng thay thế: Đổi trạng thái hoạt động** | 5a. Admin bấm "Ngưng hoạt động" hoặc "Kích hoạt lại" (trong modal hoặc trên dòng danh sách). 5a.1. Hệ thống hiển thị popup "Xác nhận đổi trạng thái hoạt động": "Bạn chắc chắn muốn chuyển trạng thái gia sư [tên] sang "[trạng thái mới]"?" và 2 nút "Lưu thay đổi"/Hủy. 5a.2. Admin bấm "Lưu thay đổi"; hệ thống cập nhật và báo "Đã cập nhật trạng thái gia sư [tên] thành "[trạng thái mới]"." |
| **Ngoại lệ** | 7.1. Admin bấm nút Hủy tại popup. 7.1.1. Hệ thống đóng popup, không thay đổi dữ liệu. |

## **UC-ADM-09: Cấu hình tỷ lệ phí nhận lớp**

> Cập nhật v1.3: thay cho "Tiếp nhận và thu hộ minh chứng phí nhận lớp". Mã nguồn đã bỏ thu hộ/nộp minh chứng và API chỉnh tỷ lệ phí trên khoản phí (`PATCH /payments/{id}/fee-percentage`). Tỷ lệ phí được xác định ở hai nơi dưới đây.

| Mã UC | UC-ADM-09 |
| :---- | :---- |
| **Tên UC** | Cấu hình tỷ lệ phí nhận lớp |
| **Actor** | Admin (Lễ tân dùng được phần A; phần B chỉ Admin) |
| **Tiền điều kiện** | Admin đã đăng nhập. |
| **Hậu điều kiện** | **A.** Tỷ lệ phí của lớp cần gia sư được lưu (`class_requests.fee_percentage`, 0–50%, mặc định 40%) và được dùng khi tính khoản phí của lớp. **B.** Một dòng cấu hình phí mới được thêm vào `platform_fee_policies` (không sửa dòng cũ để giữ lịch sử); ghi audit log. Đề xuất lớp học tạo **sau** thời điểm này sẽ chụp tỷ lệ mới; đề xuất và lớp đã có không đổi. |
| **Kịch bản chính A — Tỷ lệ phí theo đơn (luồng Lễ tân/Admin ghép lớp)** | 1\. Admin tạo lớp cần gia sư (UC-ADM-01) hoặc bổ sung thông tin đơn (UC-ADM-04). 2\. Hệ thống hiển thị trường "Tỷ lệ phí nhận lớp (%)", mặc định 40%. 3\. Admin nhập tỷ lệ (0–50%) và lưu đơn. 4\. Khi xác nhận ghép thành công (UC-ADM-05.1), Admin có thể ghi đè tỷ lệ một lần nữa; sau đó hệ thống tính khoản phí: Tỷ lệ × Số buổi/tuần × 4 × Học phí/buổi. |
| **Kịch bản chính B — Bảng cấu hình phí theo loại lớp (luồng nhắn tin/đề xuất)** | *(Hiện trạng v1.4: chưa có giao diện — tab "Bảng phí" đã gỡ khỏi trang "Hội thoại"; chỉ còn API.)* 1\. Admin lấy lịch sử cấu hình phí (`GET /api/v1/staff/chat/fee-policies`): loại lớp (`SHORT_TERM` — ngắn hạn 1 tháng, `REGULAR` — thông thường), tỷ lệ, ngày hiệu lực. Giá trị mặc định: ngắn hạn 25%, thông thường 35%. 2\. Admin gửi loại lớp và tỷ lệ mới (`POST /api/v1/staff/chat/fee-policies`, chỉ ADMIN). 3\. Hệ thống thêm dòng cấu hình mới có hiệu lực từ thời điểm lưu. |
| **Ngoại lệ** | A.3.1. Tỷ lệ ngoài khoảng 0–50%: hệ thống báo lỗi, không lưu. A.4.1. Khoản phí đã thanh toán (`PAID`) hoặc đang chờ (`PENDING`): hệ thống không tính lại khoản phí. B.2.1. Lễ tân gọi API thêm cấu hình phí: hệ thống từ chối (chỉ ADMIN). B.2.2. Thiếu loại lớp hoặc tỷ lệ: hệ thống báo lỗi. |

## **UC-ADM-10: Quản lý thông tin Học sinh** 

| Mã UC | UC-ADM-10 |
| :---- | :---- |
| **Tên UC** | Quản lý thông tin Học sinh (chạy trên dữ liệu mock — chưa có API quản lý hồ sơ học sinh phía backend) |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Tồn tại ít nhất 1 hồ sơ học sinh (hiện trang dùng danh sách mẫu trong hệ thống, chưa nối API). |
| **Hậu điều kiện** | Admin nắm được chi tiết hồ sơ học sinh, thông tin phụ huynh và gia sư phụ trách hiện tại (trên dữ liệu mock). |
| **Kịch bản chính** | 1\. Admin truy cập trang "Quản lý Học sinh". 2\. Hệ thống hiển thị 4 thẻ chỉ số (Tổng số học sinh, Chờ duyệt, Đã duyệt, Đã tạo account), danh sách học sinh phân theo 3 tab duyệt: Chờ duyệt / Đã duyệt (gồm cả "Đã tạo account") / Tất cả, cùng thanh tìm kiếm (tên, mục tiêu, phụ huynh, trình độ) và bộ lọc gia sư phụ trách. 3\. Admin bấm nút Xem chi tiết (icon mắt) của 1 học sinh cần xem. 4\. Hệ thống hiển thị modal chi tiết: banner trạng thái duyệt (Chờ duyệt thanh toán phí kết nối / Đã duyệt / Đã cấp tài khoản), thông tin phụ huynh (họ tên, SĐT/Zalo, tỉnh thành), thông tin học sinh (trình độ, khối lớp, mục tiêu, lịch học), lớp đang tham gia và gia sư phụ trách. 5\. Với học sinh "Đã duyệt" (chưa có tài khoản), nút "Tạo account" hiện nổi bật: Admin bấm, hệ thống xác nhận rồi đánh dấu học sinh "Đã tạo account" (username = SĐT phụ huynh, mật khẩu mặc định) — thao tác này hiện chỉ cập nhật dữ liệu mock. 6\. Với học sinh "Đã duyệt"/"Đã tạo account", Admin chỉnh sửa thông tin (nút bút) hoặc xóa hồ sơ (nút thùng rác) trên dữ liệu mock. |
| **Ngoại lệ** | 5.1. Học sinh ở tab "Chờ duyệt": nút "Tạo account", "Chỉnh sửa" và "Xóa" không hiển thị (chỉ xem chi tiết). |

## **UC-ADM-11: Quản lý nhân sự** 

| Mã UC | UC-ADM-11 |
| :---- | :---- |
| **Tên UC** | Quản lý nhân sự Lễ tân / Kế toán |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập hệ thống. 2\. Tồn tại nhân sự Lễ tân/Kế toán trong hệ thống. |
| **Hậu điều kiện** | Admin nắm được danh sách nhân sự (Mã NV, họ tên, email, SĐT, vai trò, ngày vào làm, trạng thái hoạt động) và thông tin công tác chi tiết (kèm số liệu công việc theo vai trò); trạng thái hoạt động của nhân sự có thể được đổi. |
| **Kịch bản chính** | 1\. Admin chọn mục "Quản lý nhân sự" (menu "Nhân sự"; tên trang quản lý Lễ tân và Kế toán) từ menu Admin. 2\. Hệ thống hiển thị danh sách nhân sự kèm bộ lọc vai trò (Tất cả vai trò / Lễ tân / Kế toán) và 3 tab trạng thái: Tất cả / Đang hoạt động / Ngưng hoạt động, thanh tìm kiếm (tên, email, SĐT, mã NV) và nút "Thêm nhân sự". 3\. Admin bấm nút xem chi tiết của 1 nhân viên. 4\. Hệ thống hiển thị modal chi tiết: Họ tên, Mã NV, Email, Số điện thoại, Vai trò (Lễ tân / Kế toán), Ngày vào làm, Trạng thái hoạt động, kèm số liệu công việc theo vai trò (Lễ tân: lớp đã xử lý, khiếu nại đã tiếp nhận, khoản phí đã duyệt; Kế toán: khoản phí đã duyệt, hoàn tiền đã xử lý) cùng ô đổi trạng thái và nút Đóng. 5\. Admin đổi trạng thái hoạt động (Đang hoạt động ↔ Ngưng hoạt động) tại ô chọn trong modal và bấm "Lưu thay đổi" (API chỉ cho phép đổi trạng thái, không chỉnh sửa các trường khác — tài khoản "Ngưng hoạt động" bị khóa quyền đăng nhập). 6\. Hệ thống hiển thị xác nhận: "Bạn có chắc chắn muốn thay đổi trạng thái của nhân sự này không?" và 2 nút Đồng ý / Hủy. 7\. Admin ấn nút Đồng ý. 8\. Hệ thống hiển thị thông báo "Đã lưu thông tin nhân sự." và cập nhật lại danh sách. |
| **Ngoại lệ** | 7.1. Admin bấm nút Hủy. 7.1.1. Hệ thống giữ nguyên trạng thái cũ và quay lại modal chi tiết nhân sự. |

## **UC-ADM-12: Thêm mới nhân sự**

| Mã UC | UC-ADM-12 |
| :---- | :---- |
| **Tên UC** | Thêm mới nhân sự Lễ tân / Kế toán |
| **Actor** | Admin |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập hệ thống. 2\. Trung tâm có nhu cầu cấp tài khoản làm việc cho nhân viên mới |
| **Hậu điều kiện** | Tài khoản nhân sự mới được tạo trong hệ thống (role: RECEPTIONIST — Lễ tân, hoặc ACCOUNTANT — Kế toán) có thể đăng nhập làm việc; nhân sự mới ở trạng thái "Đang hoạt động". |
| **Kịch bản chính** | 1\. Admin truy cập trang "Quản lý nhân sự". 2\. Hệ thống hiển thị danh sách nhân sự và nút "Thêm nhân sự". 3\. Admin bấm nút "Thêm nhân sự". 4\. Hệ thống hiển thị modal thêm mới gồm các trường: Vai trò (Lễ tân / Kế toán, bắt buộc), Họ và tên, Email làm việc, Số điện thoại, Ngày vào làm (để trống hệ thống lấy ngày hôm nay) và 2 nút "Tạo tài khoản", "Hủy bỏ"; kèm ghi chú hệ thống tự sinh Mã nhân viên (NV-xxxx), tên đăng nhập (lt_/kt_ theo SĐT) và mật khẩu mặc định. 5\. Admin chọn vai trò và nhập đầy đủ thông tin nhân viên, bấm "Tạo tài khoản". 5b\. Hệ thống hiển thị popup "Xác nhận tạo tài khoản": "Bạn có chắc chắn muốn tạo tài khoản nhân sự này không?"; Admin bấm Đồng ý. 6\. Hệ thống báo "Đã tạo tài khoản nhân sự thành công!" và hiển thị modal bàn giao thông tin đăng nhập (tài khoản, mật khẩu mặc định — nhân viên bắt buộc đổi mật khẩu lần đầu) và ghi Audit Log. |
| **Ngoại lệ** | 5.1. Admin để trống Họ tên hoặc Email. 5.1.1. Hệ thống hiển thị cảnh báo (vui lòng nhập họ và tên / email đúng định dạng) và không cho phép tạo. 5.2. Admin bấm nút "Hủy bỏ" tại modal thêm mới. 5.2.1. Hệ thống đóng modal và không lưu dữ liệu. 5.3. Email hoặc Số điện thoại đã trùng với tài khoản khác trong hệ thống. 5.3.1. Hệ thống hiển thị thông báo lỗi "Email hoặc Số điện thoại đã được đăng ký trong hệ thống". |

## **UC-ADM-13: Tạo đơn khiếu nại**

> **Ghi chú phạm vi (v1.2):** Tính năng khiếu nại đã được loại khỏi phạm vi triển khai (WBS 6.1, commit 1624a9f) nhưng module backend và trang Admin/Lễ tân giữ nguyên trong codebase — UC này mô tả chức năng hiện có trong mã nguồn, không phải hạng mục bắt buộc hoàn thiện.

| Mã UC | UC-ADM-13 |
| :---- | :---- |
| **Tên UC** | Tạo đơn khiếu nại (khiếu nại tại quầy — API cho phép cả Lễ tân và Admin) |
| **Actor** | Admin (hoặc Lễ tân) |
| **Tiền điều kiện** | 1\. Admin (hoặc Lễ tân) đã đăng nhập hệ thống. 2\. Phụ huynh / gia sư có yêu cầu khiếu nại tại quầy |
| **Hậu điều kiện** | Khiếu nại ở trạng thái "Chờ xử lý" (PENDING), lưu nội dung cần xử lý, người tạo đơn và thời điểm tạo đơn; người khiếu nại được gắn vai trò (mặc định "Phụ huynh"). Trạng thái lớp cần gia sư và lớp học chưa thay đổi. |
| **Kịch bản chính** | 1\. Admin (hoặc Lễ tân) truy cập trang "Xử lý khiếu nại". 2\. Hệ thống hiển thị danh sách các khiếu nại chia thành 4 tab: "Chờ xử lý", "Chờ hoàn tiền", "Đã xử lý", "Đã hủy" và nút "Tạo đơn". 3\. Admin bấm nút "Tạo đơn" để tạo khiếu nại mới. 4\. Hệ thống hiển thị modal đơn khiếu nại gồm: Họ tên người khiếu nại, SĐT, Vai trò (complainantRole — mặc định "Phụ huynh" theo ROLE_LABEL, có thể chuyển "Gia sư"), Loại khiếu nại (Hoàn tiền, Không hoàn tiền), lớp cần gia sư bị khiếu nại (tìm theo mã lớp hoặc tên học sinh, SĐT phụ huynh) và Lí do khiếu nại; 2 nút "Tạo khiếu nại", "Hủy". Nếu chọn Hoàn tiền: chỉ chọn được lớp Online đã có lớp học. Nếu chọn Không hoàn tiền: chọn được lớp ở mọi trạng thái trừ Đã hủy; lớp Ghép thành công hiển thị số ngày còn được khiếu nại (quá 7 ngày thì chặn). 5\. Admin nhập thông tin và ấn "Tạo khiếu nại". 6\. Hệ thống hiển thị thông báo đã tạo khiếu nại thành công, đơn ở trạng thái "Chờ xử lý". |
| **Ngoại lệ** | 4.1. Lớp đã ghép thành công quá 7 ngày: hệ thống chặn (COMPLAINT_WINDOW_EXPIRED) — "Lớp đã ghép thành công quá 7 ngày, không thể tiếp nhận khiếu nại hủy lớp hoặc ghép lại." 5.1. Admin bấm nút Hủy. 5.1.1. Hệ thống hiển thị thông báo "Bạn xác nhận hủy đi đơn khiếu nại này chứ?" và 2 nút Đồng ý, Hủy. 5.1.1.1. Admin bấm Đồng ý: hệ thống quay trở lại danh sách khiếu nại. 5.1.1.2. Admin bấm Hủy: hệ thống quay trở lại modal đơn khiếu nại. |

## **UC-ADM-14: Xem, sửa các đơn khiếu nại**

> **Ghi chú phạm vi (v1.2):** Tính năng khiếu nại đã được loại khỏi phạm vi triển khai (WBS 6.1, commit 1624a9f) nhưng module backend và trang Admin/Lễ tân giữ nguyên trong codebase — UC này mô tả chức năng hiện có trong mã nguồn, không phải hạng mục bắt buộc hoàn thiện.

| Mã UC | UC-ADM-14 |
| :---- | :---- |
| **Tên UC** | Xem, sửa các đơn khiếu nại |
| **Actor** | Admin (hoặc Lễ tân) |
| **Tiền điều kiện** | 1\. Admin (hoặc Lễ tân) đã đăng nhập hệ thống. 2\. Tồn tại khiếu nại được tiếp nhận tại quầy |
| **Hậu điều kiện** | 1\. Admin nắm được toàn bộ chi tiết đơn khiếu nại. 2\. Khi đơn còn "Chờ xử lý", có thể sửa thông tin người khiếu nại và nội dung; loại khiếu nại, lớp bị khiếu nại và trạng thái đơn không đổi qua thao tác sửa (chỉ đổi qua giải quyết/hủy). |
| **Kịch bản chính** | 1\. Admin chọn mục "Xử lý khiếu nại" từ menu Admin. 2\. Hệ thống hiển thị danh sách các khiếu nại chia thành 4 tab: "Chờ xử lý", "Chờ hoàn tiền", "Đã xử lý", "Đã hủy" và nút "Tạo đơn". 3\. Admin bấm nút "Xem chi tiết" ở một đơn khiếu nại. 4\. Hệ thống hiển thị modal chi tiết gồm: Mã đơn, loại khiếu nại, lớp cần gia sư bị khiếu nại, mục "Người khiếu nại" (họ tên, vai trò — hiển thị theo ROLE_LABEL, SĐT), nội dung chi tiết, ngày giờ tiếp nhận; với khiếu nại hoàn tiền: mục "Yêu cầu hoàn tiền gần nhất" (số đề xuất, số đã hoàn, tài khoản nhận, trạng thái, lý do từ chối nếu Kế toán từ chối, biên lai) và các khoản phí có thể hoàn; mục "Kết quả xử lý" nếu đơn đã giải quyết. 5\. Khi đơn còn "Chờ xử lý", Admin bấm "Sửa": modal sửa (theo UC-ADM-13) cho chỉnh họ tên, SĐT, vai trò (Phụ huynh / Gia sư), nội dung; loại khiếu nại và lớp bị khiếu nại bị khóa (không đổi được sau khi tạo). 6\. Admin bấm "Lưu": hệ thống hiện xác nhận "Bạn có chắc muốn lưu thay đổi đơn khiếu nại này?" (Đồng ý/Hủy); sau đó xác nhận "Đã lưu thay đổi đơn khiếu nại", đơn giữ nguyên trạng thái "Chờ xử lý". Đơn "Chờ hoàn tiền", "Đã xử lý", "Đã hủy" chỉ xem. |
| **Ngoại lệ** | 2.1. Không có khiếu nại nào trong hệ thống: hệ thống hiển thị "Chưa có khiếu nại nào". 4a. Người khiếu nại rút yêu cầu khi đơn còn "Chờ xử lý". 4a.1. Admin bấm "Hủy khiếu nại". 4a.2. Hệ thống hiển thị thông báo xác nhận và 2 nút Đồng ý, Hủy. 4a.3. Admin bấm Đồng ý. 4a.4. Khiếu nại chuyển "Đã hủy" (CANCELLED), lớp cần gia sư và lớp học giữ nguyên trạng thái. 6.1. Khi đơn không còn "Chờ xử lý": các thao tác sửa/hủy/giải quyết không khả dụng (API trả 409 COMPLAINT_INVALID_STATE). |

## **UC-ADM-15: Xác nhận giải quyết khiếu nại**

> **Ghi chú phạm vi (v1.2):** Tính năng khiếu nại đã được loại khỏi phạm vi triển khai (WBS 6.1, commit 1624a9f) nhưng module backend và trang Admin/Lễ tân giữ nguyên trong codebase — UC này mô tả chức năng hiện có trong mã nguồn, không phải hạng mục bắt buộc hoàn thiện.

| Mã UC | UC-ADM-15 |
| :---- | :---- |
| **Tên UC** | Xác nhận giải quyết khiếu nại |
| **Actor** | Admin (hoặc Lễ tân — API giải quyết khiếu nại / gửi yêu cầu hoàn tiền cho phép cả RECEPTIONIST và ADMIN) |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập hệ thống. 2\. Tồn tại khiếu nại ở trạng thái "Chờ xử lý". 3\. Với khiếu nại không hoàn tiền, Admin đã liên hệ bên còn lại (gia sư hoặc phụ huynh) để xác nhận yêu cầu |
| **Hậu điều kiện** | 1\. **Không hoàn tiền:** khiếu nại chuyển "Đã xử lý" (RESOLVED), lưu kết quả xử lý, kết quả với lớp (Hủy lớp hoặc Ghép lại), minh chứng, người xử lý và thời điểm giải quyết; lớp cần gia sư đổi trạng thái theo kết quả nếu chưa được xử lý trước đó. 2\. **Hoàn tiền:** khiếu nại chuyển "Chờ hoàn tiền" (PROCESSING), tạo yêu cầu hoàn tiền chờ Kế toán; trạng thái khiếu nại tự cập nhật khi Kế toán (hoặc Admin) xử lý (UC-ACC-04). |
| **Kịch bản chính: Không hoàn tiền** | 1\. Admin truy cập trang "Xử lý khiếu nại", chọn tab "Chờ xử lý". 2\. Hệ thống hiển thị danh sách các khiếu nại cần giải quyết. 3\. Admin liên hệ bên còn lại để xác nhận yêu cầu (thao tác ngoài hệ thống). 4\. Admin bấm nút "Giải quyết" tại khiếu nại tương ứng. 5\. Hệ thống hiển thị modal giải quyết gồm thông tin đơn, thông tin lớp cần gia sư bị khiếu nại (trạng thái hiện tại, gia sư, số ngày còn được xử lý nếu đã ghép thành công), ô "Kết quả với lớp" gồm "Hủy lớp" và "Ghép lại", ô nhập "Kết quả xử lý & Ghi chú", "Đính kèm minh chứng" và 2 nút "Xác nhận", "Hủy". Lớp chưa có gia sư (Chờ xử lý, Đã đăng, Đang ghép lại) chỉ có "Hủy lớp" và được chọn sẵn. Lớp Đang dạy thử hoặc Ghép thành công bắt buộc chọn một trong hai. 6\. Admin nhập thông tin rồi bấm "Xác nhận". 7\. Hệ thống hiển thị popup xác nhận theo trường hợp, Admin bấm "Đồng ý". 8\. Hệ thống thực hiện chuỗi xử lý tự động: \- **Hủy lớp:** lớp cần gia sư và lớp đang học (nếu có) bị hủy, gia sư đang dạy bị loại. \- **Ghép lại:** lớp chuyển "Đang ghép lại" (REMATCH), lớp đang học bị hủy, gia sư cũ bị loại khỏi lớp. \- Khiếu nại chuyển "Đã xử lý", lưu thời gian giải quyết, gửi thông báo tới các bên và ghi Audit Log (RESOLVE\_COMPLAINT). |
| **Kịch bản thay thế: Xử lý thủ công** | 3a. Admin tự thao tác hủy hoặc ghép lại tại trang Lớp cần gia sư. 3a.1. Sau đó Admin quay lại khiếu nại, bấm "Giải quyết", chọn kết quả tương ứng và nhập kết quả xử lý. 3a.2. Hệ thống nhận ra lớp đã được xử lý, hiển thị nhãn "Đã xử lý thủ công" và yêu cầu đính kèm minh chứng đã xử lý (bắt buộc ít nhất 1 tệp). 3a.3. Admin đính kèm minh chứng và xác nhận. Hệ thống chỉ đóng khiếu nại, không thao tác lại trên lớp và không gửi lại thông báo. |
| **Kịch bản chính: Hoàn tiền** | 1\. Lễ tân (hoặc Admin) thống nhất số tiền hoàn đề xuất và tài khoản nhận với người khiếu nại. 2\. Bấm nút "Gửi yêu cầu hoàn tiền" tại khiếu nại tương ứng. 3\. Hệ thống hiển thị modal gồm các khoản phí đã được xác nhận của lớp (kèm số tiền còn có thể hoàn), ô nhập "Số tiền đề xuất hoàn" (không vượt số còn có thể hoàn), tên chủ tài khoản, ngân hàng, số tài khoản. 4\. Nhập thông tin và bấm "Gửi". 5\. Hệ thống tạo yêu cầu hoàn tiền, chuyển khiếu nại sang "Chờ hoàn tiền", thông báo cho Kế toán và ghi Audit Log (REQUEST\_REFUND). 6\. Kế toán (hoặc Admin) xử lý theo UC-ACC-04 / UC-ADM-18. Khi hoàn tiền được xác nhận, khiếu nại tự chuyển "Đã xử lý"; khi bị từ chối, khiếu nại quay về "Chờ xử lý" kèm lý do để xử lý lại. |
| **Ngoại lệ** | 6.1. Admin để trống ô "Kết quả xử lý". 6.1.1. Hệ thống hiển thị cảnh báo "Vui lòng nhập kết quả xử lý." và không cho phép xác nhận. 6.2. Admin chưa chọn ô "Kết quả với lớp" khi lớp đang dạy thử hoặc ghép thành công. 6.2.1. Hệ thống hiển thị cảnh báo "Vui lòng chọn Hủy lớp hoặc Ghép lại." 6.3. Lớp chưa có gia sư. 6.3.1. Hệ thống không cho chọn "Ghép lại". 6.4. Lớp đã được xử lý thủ công nhưng chưa có minh chứng. 6.4.1. Hệ thống hiển thị cảnh báo "Lớp đã được xử lý trước đó. Vui lòng đính kèm minh chứng đã xử lý." 6.5. Lớp đã ghép thành công quá 7 ngày và chưa được xử lý. 6.5.1. Hệ thống báo "Lớp đã ghép thành công quá 7 ngày, không thể hủy lớp hoặc ghép lại.", Admin hủy khiếu nại và giải thích với người khiếu nại. 8.1. Lớp không còn ở trạng thái có thể xử lý. 8.1.1. Hệ thống báo lỗi và không thay đổi dữ liệu. 4.1 (Hoàn tiền). Số tiền đề xuất vượt số tiền còn có thể hoàn. 4.1.1. Hệ thống báo lỗi và không cho gửi. 5.1. Admin bấm "Hủy" hoặc icon "X" tại modal. 5.1.1. Hệ thống đóng modal và giữ nguyên trạng thái "Chờ xử lý". |

## **UC-ADM-16: Theo dõi khoản phí nhận lớp**

> Cập nhật v1.3: viết lại theo thanh toán PayOS. Trang dùng chung với Kế toán (`/admin/payments` và `/accountant/payments`); kịch bản đầy đủ xem **UC-ACC-02**.

| Thuộc tính | Nội dung đặc tả |
| :---- | :---- |
| **Mã UC** | **UC-ADM-16** |
| **Tên UC** | **Theo dõi khoản phí nhận lớp** |
| **Actor** | Admin (Kế toán và Lễ tân có cùng quyền xem) |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Tồn tại khoản phí do hệ thống tự sinh: tạo `UNPAID` khi lớp được ghép gia sư (số tiền tạm tính theo 1 buổi/tuần), tính lại khi lớp chuyển `ACTIVE` (báo cáo dạy thử thành công hoặc xác nhận ghép thành công): Số tiền = Tỷ lệ phí × Số buổi/tuần × 4 × Học phí/buổi. Bước chốt lịch cố định (UC-T09) không đổi khoản phí. |
| **Hậu điều kiện** | Admin nắm được trạng thái thanh toán; dữ liệu không thay đổi. |
| **Kịch bản chính** | 1\. Admin chọn mục **"Phí nhận lớp"**. 2\. Hệ thống hiển thị trang "Đối chiếu phí nhận lớp" gồm 3 thẻ số liệu (Chưa thanh toán, Đang chờ, Đã đóng), 6 tab trạng thái: **Chưa thanh toán** (`UNPAID`), **Đang chờ** (`PENDING` — gia sư đã mở mã QR), **Đã đóng** (`PAID`), **Thất bại** (`FAILED`), **Đã huỷ** (`CANCELLED`), **Hết hạn** (`EXPIRED`), kèm ô tìm kiếm theo mã lớp, tên gia sư, SĐT phụ huynh (không có lọc theo tháng hay theo gia sư). 3\. Admin bấm vào một khoản phí. 4\. Hệ thống hiển thị modal "Chi tiết khoản phí" (tiêu đề phụ là tên lớp): số tiền, trạng thái, học viên, phụ huynh (kèm SĐT), thời điểm tạo, thời điểm thanh toán; tất cả chỉ đọc. 5\. Admin bấm "Đóng", không dữ liệu nào thay đổi. |
| **Ngoại lệ** | 2.1. Không có khoản phí trong tab đang chọn: "Không có khoản phí nào trong mục này.". 4.0. Không tải được chi tiết: "Không tải được chi tiết khoản phí.". 4.1. Gia sư báo đã chuyển tiền nhưng khoản phí chưa đóng: chuyển sang UC-ADM-17. |

## **UC-ADM-17: Xử lý giao dịch PayOS bất thường**

> Cập nhật v1.3: thay cho "Đối chiếu và xác nhận khoản phí nhận lớp". Không còn bước xác nhận thủ công khoản phí; Admin/Kế toán chỉ gắn thủ công giao dịch PayOS đã nhận tiền nhưng hệ thống chưa tự liên kết được. Kịch bản đầy đủ xem **UC-ACC-03** (trang dùng chung `/admin/payment-transactions` và `/accountant/payment-transactions`).

| Thuộc tính | Nội dung đặc tả |
| :---- | :---- |
| **Mã UC** | **UC-ADM-17** |
| **Tên UC** | **Xử lý giao dịch PayOS bất thường** |
| **Actor** | Admin (Kế toán có cùng quyền) |
| **Tiền điều kiện** | 1\. Admin đã đăng nhập. 2\. Tồn tại giao dịch PayOS `ORPHAN` (đã nhận tiền, không có mã đơn trong hệ thống) hoặc `ANOMALY` (đã nhận tiền nhưng số tiền nhỏ hơn số phải nộp / không có khoản phí liên kết). 3\. Gia sư đã liên hệ và cung cấp thông tin đối chiếu (số tài khoản gửi, số tiền, thời gian, lớp). |
| **Hậu điều kiện** | Gắn thành công: giao dịch và khoản phí chuyển `PAID`, lưu người gắn và thời điểm, ghi sự kiện `MANUAL_LINKED` và audit log `MANUAL_LINK_PAYMENT_TRANSACTION`. Không gắn: giao dịch giữ nguyên trong danh sách cần xử lý. |
| **Kịch bản chính** | 1\. Admin mở mục **"Giao dịch thanh toán"**. 2\. Hệ thống hiển thị thẻ số liệu (mồ côi, bất thường, đã thanh toán) và danh sách giao dịch `ORPHAN`/`ANOMALY`. 3\. Admin bấm "Xem chi tiết". 4\. Hệ thống hiển thị thông tin giao dịch và dòng thời gian sự kiện (không sửa/xóa được). 5\. Admin đối chiếu với thông tin gia sư cung cấp và sao kê ngân hàng. 6\. Admin tìm khoản phí chưa thanh toán theo mã lớp, tên gia sư hoặc SĐT phụ huynh, chọn khoản phí đúng. 7\. Admin bấm "Xác nhận gắn khoản phí". 8\. Hệ thống kiểm tra và chuyển giao dịch, khoản phí sang `PAID`, báo "Đã gắn giao dịch vào khoản phí [tên lớp]." |
| **Ngoại lệ** | 8.1. Số tiền giao dịch nhỏ hơn số phải nộp: từ chối (`WEBHOOK_AMOUNT_MISMATCH`). 8.2. Khoản phí đã thanh toán: từ chối (`PAYMENT_ALREADY_PAID`); tiền trùng phải hoàn lại cho gia sư, không cấn trừ sang khoản khác. 8.3. Giao dịch đã được người khác gắn: từ chối (`TRANSACTION_NOT_LINKABLE`). 6.1. Không tìm thấy khoản phí phù hợp: giao dịch giữ nguyên trong danh sách. |

## **UC-ADM-18: Xử lý yêu cầu hoàn tiền**

> **Ghi chú phạm vi (v1.2):** Tính năng khiếu nại đã được loại khỏi phạm vi triển khai (WBS 6.1, commit 1624a9f) nhưng module backend và trang Admin/Lễ tân giữ nguyên trong codebase — UC này mô tả chức năng hiện có trong mã nguồn, không phải hạng mục bắt buộc hoàn thiện. **Actor chính là Kế toán** (trang "Hoàn tiền" dùng chung /accountant/refunds và /admin/refunds); mọi endpoint hoàn tiền (RefundController) cho phép cả ACCOUNTANT và ADMIN. UC này ghi nhận vai trò của Admin khi tham gia; kịch bản đầy đủ xem **UC-ACC-04**.

| Thuộc tính | Nội dung đặc tả |
| :---- | :---- |
| **Mã UC** | **UC-ADM-18** |
| **Tên UC** | **Xử lý yêu cầu hoàn tiền (do Kế toán thực hiện; Admin có cùng quyền)** |
| **Actor** | Kế toán (hoặc Admin) |
| **Tiền điều kiện** | 1\. Kế toán (hoặc Admin) đã đăng nhập hệ thống. 2\. Tồn tại ít nhất một yêu cầu hoàn tiền ở trạng thái **"Chờ xử lý"** (PENDING) do Lễ tân (hoặc Admin) lập từ một khiếu nại loại Hoàn tiền (complaint\_type \= REFUND). |
| **Hậu điều kiện** | 1\. **Nếu chấp thuận hoàn tiền**: Yêu cầu hoàn tiền chuyển sang PAID ("Đã hoàn tiền"); lưu số tiền hoàn thực tế, ảnh biên lai chuyển khoản hoàn tiền, người hoàn (processed\_by — Kế toán hoặc Admin), thời điểm (processed\_at); khiếu nại liên quan tự động chuyển sang RESOLVED ("Đã xử lý"); gửi thông báo tới người lập đề xuất (Lễ tân) và người khiếu nại; ghi audit\_logs (PAY\_REFUND). 2\. **Nếu từ chối hoàn tiền**: Yêu cầu hoàn tiền chuyển sang REJECTED ("Đã từ chối") kèm lý do; nếu khiếu nại đang ở "Chờ hoàn tiền" (PROCESSING) thì quay về PENDING ("Chờ xử lý"); gửi thông báo kèm lý do cho Lễ tân tiếp nhận để xử lý lại với khách hàng; ghi audit\_logs (REJECT\_REFUND). |
| **Kịch bản chính** | 1\. Kế toán (hoặc Admin) chọn mục **"Hoàn tiền"** từ thanh điều hướng. 2\. Hệ thống hiển thị danh sách các yêu cầu hoàn tiền được chia 3 tab: \- Tab 1: **Chờ xử lý** (PENDING) \- Tab 2: **Đã hoàn tiền** (PAID) \- Tab 3: **Đã từ chối** (REJECTED) \- Mỗi dòng hiển thị: Mã khiếu nại, mã yêu cầu hoàn tiền, Người khiếu nại (kèm tên học sinh nếu có), Số tiền (đề xuất, hoặc số đã hoàn khi yêu cầu ở trạng thái Đã hoàn tiền), Lễ tân đề xuất, Ngày tạo và Trạng thái. 3\. Kế toán (hoặc Admin) bấm vào 1 dòng ở tab "Chờ xử lý" để mở modal xử lý. 4\. Hệ thống hiển thị modal **"Xử lý yêu cầu hoàn tiền"** gồm: \- Thông tin khiếu nại: Người khiếu nại, Học sinh, Lớp, nội dung khiếu nại ban đầu, số tiền Lễ tân đề xuất. \- Bảng đối soát tài chính của lớp (ô [A]/[B]/[A-B]): \+ Tổng số tiền trung tâm đã thực nhận từ khoản phí của lớp: \[A\]₫. \+ Tổng số tiền đã hoàn trong các lần trước (nếu có): \[B\]₫. \+ **Số tiền tối đa còn có thể hoàn**: \[A \- B\]₫. \- Thông tin tài khoản thụ hưởng: Chủ tài khoản, Ngân hàng, Số tài khoản (đang ở trạng thái chờ; nếu yêu cầu đã hoàn/đã từ chối thì hiển thị kết quả, biên lai, người xử lý, lý do từ chối). \- Ô nhập: **"Số tiền hoàn thực tế"** (mặc định gợi ý min(số Lễ tân đề xuất, số còn có thể hoàn); không vượt quá giới hạn) và khung tải tệp **"Biên lai chuyển khoản"** (JPG, PNG, PDF, tối đa 5 MB). \- Các nút hành động: **"Xác nhận đã hoàn tiền"**, **"Từ chối"**, **"Đóng"**. Người lập đề xuất (Lễ tân) không được tự xử lý yêu cầu của mình (REFUND\_SAME\_ACTOR) — hệ thống hiện cảnh báo "Bạn là người tạo yêu cầu này nên không được tự xử lý. Vui lòng chuyển cho Kế toán khác." 5\. Kế toán (hoặc Admin) thực hiện lệnh chuyển khoản hoàn tiền qua tài khoản ngân hàng của trung tâm (thao tác ngoài hệ thống) tới đúng số tài khoản thụ hưởng. Sau đó chụp/lưu lại ảnh biên lai chuyển khoản thành công, tải tệp lên khung đính kèm, kiểm tra số tiền hoàn thực tế và bấm **"Xác nhận đã hoàn tiền"**. 6\. Hệ thống hiển thị popup xác nhận: *"Xác nhận đã chuyển \[X\]₫ cho \[Tên chủ tài khoản\] (\[Ngân hàng\] \[Số TK\])? Khiếu nại sẽ chuyển sang Đã xử lý."* kèm 2 nút **Đồng ý** / **Hủy**. 7\. Kế toán (hoặc Admin) bấm **"Đồng ý"**. 8\. Hệ thống thực hiện chuỗi xử lý tự động: \- Lưu trạng thái yêu cầu hoàn tiền là PAID kèm số tiền hoàn, URL ảnh biên lai, người xử lý, thời điểm. \- Cập nhật khiếu nại tương ứng thành RESOLVED kèm kết quả tự động: *"Đã hoàn trả \[X\]₫ qua ngân hàng \[Tên NH\] ngày \[DD/MM/YYYY\] bởi Kế toán \[Họ tên\]."*. \- Gửi thông báo cho người lập đề xuất (Lễ tân) và người khiếu nại. \- Ghi nhật ký hệ thống: Action PAY\_REFUND, Entity REFUND. \- Hiển thị "Đã xác nhận hoàn tiền, khiếu nại chuyển sang Đã xử lý." và đóng modal. |
| **Luồng rẽ nhánh: Từ chối yêu cầu hoàn tiền** | **5a. Kế toán (hoặc Admin) phát hiện yêu cầu hoàn tiền không hợp lệ:** 5a.1. Kiểm tra và phát hiện một trong các lý do không thể duyệt hoàn tiền: Thông tin số tài khoản thụ hưởng bị sai/không chính chủ, khiếu nại chưa đủ căn cứ, phát hiện gian lận, số tiền vượt giới hạn,... 5a.2. Bấm nút **"Từ chối"**. 5a.3. Hệ thống hiện ô nhập "Lý do từ chối" (bắt buộc) kèm nút **"Xác nhận từ chối"**. 5a.4. Nhập lý do cụ thể và bấm "Xác nhận từ chối". 5a.5. Hệ thống cập nhật yêu cầu hoàn tiền thành REJECTED, nếu khiếu nại đang ở "Chờ hoàn tiền" (PROCESSING) thì chuyển về PENDING ("Chờ xử lý"), gửi thông báo kèm lý do tới người lập đề xuất (Lễ tân) để làm việc lại với khách hàng, ghi audit\_logs (REJECT\_REFUND), hiển thị "Đã từ chối yêu cầu, khiếu nại quay về Chờ xử lý." và quay lại danh sách. |
| **Ngoại lệ** | **5.1. Số tiền hoàn thực tế vượt quá giới hạn (min(số Lễ tân đề xuất, số còn có thể hoàn)):** 5.1.1. Hệ thống báo lỗi: *"Số tiền hoàn ([X]₫) vượt quá giới hạn tiền trung tâm đã thu của lớp này (còn lại: [Y]₫)."* hoặc *"Số tiền hoàn không được vượt số Lễ tân đề xuất ([Z]₫)."* và không cho xác nhận. **5.2. Chưa tải tệp biên lai chuyển khoản hoàn tiền:** 5.2.1. Hệ thống báo lỗi: "Vui lòng đính kèm ảnh biên lai chuyển khoản hoàn tiền trước khi xác nhận." và không cho tiếp tục. **5a.4.1. Để trống ô lý do từ chối:** 5a.4.1.1. Hệ thống báo lỗi: *"Vui lòng nhập lý do từ chối hoàn tiền để Lễ tân nắm được thông tin."* và không cho gửi. **7.1. Bấm "Hủy" tại popup xác nhận:** 7.1.1. Hệ thống đóng popup và giữ nguyên dữ liệu trong modal để rà soát lại. **5.3. Người lập đề xuất (Lễ tân) tự mở yêu cầu của mình:** hệ thống chặn (REFUND\_SAME\_ACTOR) — "Bạn là người tạo yêu cầu này nên không được tự xử lý. Vui lòng chuyển cho Kế toán khác." |

---

## **UC-ADM-20: Duyệt tin đăng "Lớp cần gia sư" của phụ huynh**

Admin có cùng quyền và cùng kịch bản với Lễ tân — xem **UC-REC-18** (`/admin/class-requests`, tab "Chờ xử lý": "Đăng lớp" → `POST /api/v1/class-requests/{id}/publish` để đưa `NEW → OPEN`, "Hủy lớp" → `POST /api/v1/class-requests/{id}/cancel`; ghi audit `PUBLISH_CLASS_REQUEST`). API riêng `.../staff/chat/postings/{id}/approve|reject` vẫn còn nhưng chưa có giao diện.

| Mã UC | UC-ADM-20 |
| :---- | :---- |
| **Tên UC** | Duyệt tin đăng "Lớp cần gia sư" của phụ huynh |
| **Actor** | Admin |
| **Tiền điều kiện** | Admin đã đăng nhập; có tin đăng `NEW` (nguồn `POSTING`) do phụ huynh tạo sau khi đăng nhập Google. |
| **Hậu điều kiện** | Đăng: tin `OPEN`, gia sư thấy và ứng tuyển. Hủy: tin `CANCELLED` kèm lý do, các lượt ứng tuyển đang chờ chuyển `REJECTED` và gia sư ứng tuyển nhận thông báo. |
| **Kịch bản chính** | Như UC-REC-18, bước 1–5. |
| **Ngoại lệ** | Như UC-REC-18. |

## **UC-ADM-21: Giám sát hội thoại và kiểm duyệt tin bị chặn**

Admin có cùng quyền và cùng kịch bản với Lễ tân — xem **UC-REC-19** (bản v1.4: trang "Hội thoại", nhận phụ trách và nhắn tin trong phòng; log kiểm duyệt chỉ còn API).

| Mã UC | UC-ADM-21 |
| :---- | :---- |
| **Tên UC** | Giám sát và phụ trách hội thoại phụ huynh – gia sư |
| **Actor** | Admin |
| **Tiền điều kiện** | Admin đã đăng nhập; tồn tại phòng chat phụ huynh – gia sư. |
| **Hậu điều kiện** | Admin xem được nội dung hội thoại; nếu nhận xử lý thì phòng được gán cho Admin và Admin được nhắn tin trong phòng. Tin bị chặn do chứa thông tin liên hệ không bao giờ công khai lại. |
| **Kịch bản chính** | Như UC-REC-19, bước 1–6 (`/admin/chat`, menu con "Tất cả hội thoại" / "Tin nhắn trực tiếp" / "Từ tin đăng" lọc theo loại phòng; `GET /api/v1/staff/chat/rooms`, `POST .../rooms/{roomId}/assign`, `POST /api/v1/chat/rooms/{roomId}/messages`). |
| **Ngoại lệ** | Như UC-REC-19. |

## **UC-ADM-22: Xử lý lớp dạy thử tạo từ nhắn tin trực tiếp**

Admin có cùng quyền và cùng kịch bản với Lễ tân — xem **UC-REC-20**. *(Hiện trạng v1.4: chưa có giao diện, chỉ có API.)*

| Mã UC | UC-ADM-22 |
| :---- | :---- |
| **Tên UC** | Xử lý lớp dạy thử tạo từ nhắn tin trực tiếp |
| **Actor** | Admin |
| **Tiền điều kiện** | Có lớp `TRIAL` tạo từ đề xuất trong phòng chat `DIRECT` (không có `class_request_id`). |
| **Hậu điều kiện** | Xác nhận: lớp `ACTIVE`, khoản phí tính lại ở `UNPAID`. Hủy: lớp `CANCELLED` kèm lý do, khoản phí chưa thanh toán chuyển `CANCELLED`. |
| **Kịch bản chính** | Như UC-REC-20 (`GET /api/v1/staff/chat/trial-classes`, `POST /api/v1/staff/chat/classes/{classId}/complete`, `POST /api/v1/staff/chat/classes/{classId}/cancel-trial`). |
| **Ngoại lệ** | Như UC-REC-20. |
