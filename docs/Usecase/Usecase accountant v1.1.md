**ĐẶC TẢ USE CASE**  
**KẾ TOÁN (ACCOUNTANT)**

Phiên bản: v1.5 (09/12/2026)  
Thay đổi v1.5 so với v1.4: UC-ACC-04 viết lại thành **"Chuyển khoản theo đơn hủy lớp / ghép lại"** — hệ thống tự tính số tiền, Kế toán chỉ chuyển đúng số đó kèm biên lai hoặc "Trả lại" (đơn sang "Cần bổ sung"); thêm khoản hoàn phí cho gia sư và chi công gia sư theo đơn.

Thay đổi so với v1.3 (đối chiếu mã nguồn nhánh `feature/project-docs`):
- UC-ACC-02: sửa theo trang `PaymentReviewPage` — 6 tab trạng thái, không có lọc tháng/gia sư, modal chi tiết chỉ gồm số tiền, trạng thái, học viên, phụ huynh, thời điểm tạo/thanh toán; sửa câu báo rỗng.
- UC-ACC-03: sửa nhãn thẻ số liệu thứ ba.
- UC-ACC-04: sửa tên nút, luồng từ chối (ô lý do hiện ngay trong modal) và câu popup xác nhận theo `RefundProcessModal`.

Thay đổi của v1.3 so với v1.2:
- Toàn bộ luồng phí nhận lớp viết lại theo **thanh toán tự động qua PayOS** (mã nguồn hiện tại đã bỏ luồng nộp ảnh minh chứng, thu hộ tại quầy và Kế toán bấm xác nhận). Trạng thái khoản phí đổi thành `UNPAID` / `PENDING` / `PAID` / `FAILED` / `CANCELLED` / `EXPIRED`.
- UC-ACC-02: viết lại danh sách tab (Chưa thanh toán / Đang chờ / Đã đóng), sửa thời điểm sinh khoản phí và nguồn tỷ lệ phí (theo đơn hoặc theo bảng cấu hình phí của luồng nhắn tin).
- UC-ACC-03: đổi từ "Đối chiếu và xác nhận khoản phí" thành **"Xử lý giao dịch PayOS bất thường"** (giao dịch mồ côi `ORPHAN` / bất thường `ANOMALY`, gắn thủ công vào khoản phí).
- Bỏ nguyên tắc bốn mắt đối với khoản phí (không còn người nộp minh chứng / người duyệt); giữ nguyên tắc bốn mắt với hoàn tiền (UC-ACC-04).
- UC-ACC-01, UC-ACC-05: giữ trạng thái "chưa triển khai", sửa các chỉ số theo trạng thái PayOS.

# **PHẦN I. MÔ TẢ VAI TRÒ KẾ TOÁN TRONG HỆ THỐNG**

## **1.1 Định nghĩa vai trò**

Kế toán (Accountant) là nhân sự văn phòng phụ trách tài chính, dòng tiền và ngân quỹ của trung tâm gia sư tiếng Anh. Kế toán không tiếp xúc tư vấn ghép lớp như Lễ tân (Receptionist), mà tập trung kiểm soát các dòng tiền đã phát sinh trên hệ thống:

* **Theo dõi các khoản phí nhận lớp**: Xem danh sách, tra cứu và theo dõi trạng thái thanh toán các khoản phí nhận lớp. Khoản phí do hệ thống tự sinh; gia sư tự thanh toán bằng mã QR PayOS trên Cổng Gia sư (UC-T03). Khi PayOS báo giao dịch thành công và đủ tiền, hệ thống **tự động** đóng khoản phí (`PAID`) — Kế toán không cần và không có thao tác "xác nhận đã nhận tiền".  
* **NGUYÊN TẮC VỀ TỶ LỆ PHÍ**: **Kế toán không được phép thay đổi tỷ lệ % phí nhận lớp**. Tỷ lệ phí được xác định trước khi lớp chính thức: (a) với đơn do Lễ tân/Admin tạo — trường `fee_percentage` của lớp cần gia sư (0–50%, mặc định 40%), có thể ghi đè khi xác nhận ghép thành công; (b) với lớp tạo từ đề xuất trong chat — tỷ lệ theo loại lớp lấy từ bảng `platform_fee_policies` (ngắn hạn 25%, thông thường 35%), do Admin quản lý. Trên giao diện Kế toán, tỷ lệ phí và số tiền phải nộp đều **chỉ đọc**.  
* **Xử lý giao dịch PayOS bất thường**: Với giao dịch PayOS đã nhận tiền nhưng hệ thống không tự liên kết được với khoản phí (`ORPHAN`) hoặc có sai lệch (`ANOMALY`, ví dụ số tiền nhận nhỏ hơn số phải nộp), Kế toán đối chiếu thông tin do gia sư cung cấp (số tài khoản gửi, số tiền, thời gian) rồi gắn thủ công giao dịch vào đúng khoản phí. Mọi thao tác được ghi lịch sử sự kiện và audit log; không được sửa hay xóa lịch sử giao dịch.  
* **Xử lý yêu cầu hoàn tiền**: Tiếp nhận đề xuất hoàn tiền do Lễ tân chuyển sang từ các khiếu nại (Complaint loại REFUND); kiểm tra tính hợp lệ và hạn mức còn có thể hoàn; thực hiện chuyển khoản hoàn tiền ngoài hệ thống; tải biên lai hoàn tiền lên để đóng khiếu nại, hoặc từ chối kèm lý do.  
* **Thống kê tài chính & Xuất báo cáo** (chưa triển khai): Theo dõi tổng tiền thu, tổng tiền hoàn, doanh thu thuần, công nợ theo gia sư và xuất báo cáo Excel (.xlsx).

**Nguyên tắc kiểm soát chéo:**

1. Tiền phí nhận lớp chỉ được ghi nhận khi có giao dịch PayOS thành công hợp lệ (tự động qua webhook có kiểm tra chữ ký, hoặc Kế toán/Admin gắn thủ công giao dịch đã nhận tiền). Không có đường nào để đánh dấu "đã thu" mà không có giao dịch.  
2. Người lập đề xuất hoàn tiền (Lễ tân) không được tự chi/hoàn tiền; Kế toán là người thẩm định ngân quỹ độc lập và thực hiện chi tiền (mã lỗi `REFUND_SAME_ACTOR`).  
3. Kế toán không được thay đổi tỷ lệ % phí nhận lớp.

---

## **1.2 Bảng trách nhiệm chính của Kế toán**

| STT | Trách nhiệm | Mô tả chi tiết |
| :---- | :---- | :---- |
| 1 | **Theo dõi khoản phí nhận lớp** | Tra cứu, theo dõi trạng thái thanh toán PayOS của các khoản phí (Chưa thanh toán, Đang chờ, Đã đóng). **Không được chỉnh sửa % phí**. |
| 2 | **Xử lý giao dịch PayOS bất thường** | Xem danh sách giao dịch mồ côi / bất thường, xem lịch sử sự kiện của từng giao dịch, đối chiếu và gắn thủ công vào khoản phí phù hợp. |
| 3 | **Xử lý yêu cầu hoàn tiền** | Kiểm tra đề xuất hoàn tiền từ Lễ tân; đối soát số tiền đã thu và số tiền còn có thể hoàn; chuyển khoản ngoài hệ thống; tải biên lai hoàn tiền hoặc từ chối kèm lý do. |
| 4 | **Thống kê tài chính & Công nợ** (chưa triển khai) | Giám sát doanh thu, dòng tiền thu/hoàn, công nợ của gia sư chưa thanh toán phí. |
| 5 | **Xuất báo cáo tài chính** (chưa triển khai) | Kết xuất dữ liệu tổng hợp và chi tiết giao dịch ra file Excel (.xlsx). |
| 6 | **Tuân thủ nhật ký hệ thống (Audit Trail)** | Thao tác gắn giao dịch thủ công (`MANUAL_LINK_PAYMENT_TRANSACTION`), xử lý/từ chối hoàn tiền (`PAY_REFUND`, `REJECT_REFUND`) được ghi vào `audit_logs`; mọi thay đổi trạng thái giao dịch PayOS được ghi vào `payment_transaction_events` (không sửa, không xóa). |

---

## **1.3 Danh sách Use Case**

| Mã UC | Tên Use Case | Mô tả ngắn |
| :---- | :---- | :---- |
| **UC-ACC-01** | Xem Dashboard Kế toán | Xem tổng quan chỉ số tài chính và việc cần xử lý (chưa triển khai — dữ liệu mock) |
| **UC-ACC-02** | Theo dõi khoản phí nhận lớp | Tra cứu, lọc, xem chi tiết khoản phí và trạng thái thanh toán PayOS (tỷ lệ phí chỉ đọc) |
| **UC-ACC-03** | Xử lý giao dịch PayOS bất thường | Xem giao dịch mồ côi/bất thường, xem lịch sử sự kiện, gắn thủ công vào khoản phí |
| **UC-ACC-04** | Chuyển khoản theo đơn hủy lớp / ghép lại | Chuyển đúng số tiền hệ thống đã tính (hoàn phụ huynh, hoàn phí gia sư, chi công gia sư), upload biên lai hoặc trả lại kèm lý do |
| **UC-ACC-05** | Thống kê tài chính và xuất báo cáo | Lọc số liệu thu/chi/công nợ, biểu đồ và xuất Excel (chưa triển khai) |

**Máy trạng thái khoản phí (`payments.status`):**

| Trạng thái | Nhãn hiển thị | Ý nghĩa |
| :---- | :---- | :---- |
| `UNPAID` | Chưa thanh toán | Khoản phí đã có số tiền, chưa có giao dịch thành công. Sinh ra khi lớp được ghép (lớp `TRIAL`, số tiền tạm tính) và được tính lại khi lớp chuyển `ACTIVE`. |
| `PENDING` | Đang chờ | Gia sư đã tạo mã QR PayOS, đang chờ kết quả. |
| `PAID` | Đã đóng | Đã có giao dịch PayOS thành công đủ tiền (tự động hoặc gắn thủ công). Trạng thái cuối, không quay lại. |
| `CANCELLED` | Đã hủy | Lớp dạy thử bị hủy / ghép lại trước khi khoản phí được thanh toán. |
| `FAILED`, `EXPIRED` | Thất bại / Hết hạn | Có trong lược đồ CSDL nhưng hiện chưa được code gán cho khoản phí (kết quả thất bại/hết hạn chỉ ghi ở giao dịch). |

**Máy trạng thái giao dịch PayOS (`payment_transactions.status`):** `PENDING` (đã tạo QR) → `PAID` / `FAILED` / `CANCELLED` / `EXPIRED` theo thông báo PayOS; giao dịch nhận tiền nhưng không xác định được khoản phí → `ORPHAN`; nhận tiền nhưng sai số tiền/không có khoản phí liên kết → `ANOMALY`; `ORPHAN`/`ANOMALY` → `PAID` khi Kế toán/Admin gắn thủ công. Không chuyển ngược, không xóa lịch sử sự kiện.

# **PHẦN II. BẢNG MÔ TẢ USE CASE CHI TIẾT**

## **UC-ACC-01: Xem Dashboard Kế toán**

**Trạng thái: Chưa triển khai — trang `/accountant` hiện chạy dữ liệu mock; backend chưa có endpoint tổng hợp số liệu cho Kế toán (GET /api/v1/accounting/dashboard chỉ được tuyên bố trong API_DESIGN.md, chưa có controller).**

| Thuộc tính | Nội dung đặc tả |
| :---- | :---- |
| **Mã UC** | **UC-ACC-01** |
| **Tên UC** | **Xem Dashboard Kế toán** |
| **Actor** | Kế toán (Accountant) |
| **Tiền điều kiện** | Kế toán đã đăng nhập thành công vào hệ thống với vai trò ACCOUNTANT. |
| **Hậu điều kiện** | Kế toán nắm được khối lượng việc cần xử lý trong ca và bức tranh tài chính tổng quát. |
| **Kịch bản chính** | 1\. Kế toán truy cập trang Tổng quan Kế toán. 2\. Hệ thống hiển thị các thẻ chỉ số (thiết kế mục tiêu): \- **Khoản phí chưa thanh toán**: số khoản phí `UNPAID`. \- **Khoản phí đang chờ**: số khoản phí `PENDING` (gia sư đã mở QR). \- **Giao dịch cần xử lý**: số giao dịch PayOS `ORPHAN` + `ANOMALY` (số liệu thật đã có sẵn qua `GET /api/v1/admin/payment-transactions/counts`). \- **Yêu cầu hoàn tiền chờ xử lý**: số yêu cầu hoàn tiền `PENDING`. \- **Tiền thu trong tháng**: tổng số tiền các khoản phí `PAID` trong tháng. \- **Tiền hoàn trong tháng**: tổng số tiền hoàn `PAID` trong tháng. \- **Doanh thu thuần trong tháng** = Tiền thu − Tiền hoàn. \- **Tổng công nợ hiện tại**: tổng số tiền các khoản phí `UNPAID` và `PENDING`. 3\. Hệ thống hiển thị lối tắt tới "Phí nhận lớp", "Giao dịch thanh toán" và "Hoàn tiền". Hiện các thẻ trên hiển thị dữ liệu mẫu (mock). |
| **Ngoại lệ** | **2.1. Một khối số liệu không tải được:** 2.1.1. Hệ thống hiển thị "Không tải được dữ liệu" kèm nút "Thử lại" tại khối bị lỗi; các khối khác vẫn hiển thị. |

## **UC-ACC-02: Theo dõi khoản phí nhận lớp**

| Thuộc tính | Nội dung đặc tả |
| :---- | :---- |
| **Mã UC** | **UC-ACC-02**  |
| **Tên UC** | **Theo dõi khoản phí nhận lớp** |
| **Actor** | Kế toán (Accountant). Admin và Lễ tân dùng chung màn hình này (`GET /api/v1/payments` cho phép RECEPTIONIST, ACCOUNTANT, ADMIN). |
| **Tiền điều kiện** | 1\. Kế toán đã đăng nhập hệ thống. 2\. Tồn tại ít nhất một khoản phí. Khoản phí do hệ thống tự sinh: (a) khi lớp được ghép gia sư và chuyển dạy thử (Lễ tân chọn gia sư — UC-REC-03, hoặc phụ huynh đồng ý đề xuất trong chat), khoản phí `UNPAID` được tạo với số tiền tạm tính theo 1 buổi/tuần; (b) khi lớp chuyển `ACTIVE` (gia sư báo dạy thử thành công — UC-T09b, hoặc Lễ tân/Admin xác nhận ghép thành công), số tiền được tính lại theo công thức: **Số tiền phải nộp = Tỷ lệ phí (%) × Số buổi/tuần × 4 × Học phí mỗi buổi**. Bước chốt lịch cố định (UC-T09) không làm thay đổi khoản phí. |
| **Hậu điều kiện** | 1\. Kế toán nắm được thông tin chi tiết của khoản phí. 2\. **Tỷ lệ phí và số tiền phải nộp không bị thay đổi** bởi Kế toán. |
| **Kịch bản chính** | 1\. Kế toán chọn mục **"Phí nhận lớp"** (`/accountant/payments`). 2\. Hệ thống hiển thị trang "Đối chiếu phí nhận lớp" với ghi chú *"Xem các khoản phí và trạng thái thanh toán PayOS. Giao dịch bất thường được xử lý tại mục Giao dịch thanh toán."*, gồm 3 thẻ số liệu (Chưa thanh toán, Đang chờ, Đã đóng) và 6 tab trạng thái: \- **Chưa thanh toán** (`UNPAID`) \- **Đang chờ** (`PENDING`) — gia sư đã tạo mã QR, chờ kết quả PayOS \- **Đã đóng** (`PAID`) \- **Thất bại** (`FAILED`), **Đã huỷ** (`CANCELLED`), **Hết hạn** (`EXPIRED`) \- Ô tìm kiếm khớp theo **mã lớp, tên gia sư hoặc SĐT phụ huynh** (không có lọc theo tháng hay theo gia sư). \- Mỗi dòng hiển thị lớp, gia sư, số tiền phải nộp và trạng thái. 3\. Kế toán bấm vào một khoản phí. 4\. Hệ thống hiển thị modal **"Chi tiết khoản phí"** (tiêu đề phụ là tên lớp) gồm: Số tiền, Trạng thái, Học viên, Phụ huynh (kèm SĐT), Tạo lúc, Thời điểm thanh toán — tất cả **chỉ đọc**. Tỷ lệ phí, học phí/buổi, số buổi/tuần chưa hiển thị trong modal này (gia sư xem được ở trang chi tiết khoản phí của mình — UC-T03). 5\. Kế toán bấm "Đóng"; không dữ liệu nào bị thay đổi. |
| **Luồng rẽ nhánh** | **2a. Khoản phí đã có tiền nhưng chưa tự đóng:** nếu gia sư báo đã chuyển tiền mà khoản phí vẫn `UNPAID`/`PENDING`, Kế toán chuyển sang mục "Giao dịch thanh toán" để tìm giao dịch mồ côi/bất thường và xử lý theo UC-ACC-03. |
| **Ngoại lệ** | **2.1. Không có khoản phí nào phù hợp với bộ lọc:** 2.1.1. Hệ thống hiển thị "Không có khoản phí nào trong mục này.". **4.1. Không tải được chi tiết:** 4.1.1. Hệ thống hiển thị "Không tải được chi tiết khoản phí." và cho phép thử lại. |

## **UC-ACC-03: Xử lý giao dịch PayOS bất thường**

| Thuộc tính | Nội dung đặc tả |
| :---- | :---- |
| **Mã UC** | **UC-ACC-03** |
| **Tên UC** | **Xử lý giao dịch PayOS bất thường** |
| **Actor** | Kế toán (Accountant). Admin có cùng quyền (UC-ADM-17). |
| **Tiền điều kiện** | 1\. Kế toán đã đăng nhập hệ thống. 2\. Tồn tại giao dịch PayOS ở trạng thái **mồ côi** (`ORPHAN` — PayOS báo đã nhận tiền cho một mã đơn mà hệ thống không có) hoặc **bất thường** (`ANOMALY` — đã nhận tiền nhưng số tiền nhỏ hơn số phải nộp hoặc giao dịch không còn khoản phí liên kết). 3\. Thông thường gia sư đã liên hệ trung tâm và cung cấp thông tin đối chiếu (số tài khoản gửi, số tiền, thời gian giao dịch, lớp cần thanh toán). Hệ thống không tự tìm và gắn giao dịch mồ côi. |
| **Hậu điều kiện** | 1\. **Nếu gắn thành công:** giao dịch chuyển `PAID`, lưu người gắn (`linked_by`) và thời điểm (`linked_at`); khoản phí được gắn chuyển `PAID`; ghi sự kiện `MANUAL_LINKED` vào `payment_transaction_events` và audit log `MANUAL_LINK_PAYMENT_TRANSACTION`. 2\. **Nếu không gắn:** giao dịch giữ nguyên trạng thái và vẫn nằm trong danh sách cần xử lý (không có thời hạn tự hủy). |
| **Kịch bản chính** | 1\. Kế toán chọn mục **"Giao dịch thanh toán"** (`/accountant/payment-transactions`). 2\. Hệ thống hiển thị 3 thẻ số liệu: **Giao dịch mồ côi** (`ORPHAN`), **Giao dịch bất thường** (`ANOMALY`), **Đã thanh toán, chờ đối soát** (`PAID`) và danh sách các giao dịch `ORPHAN`/`ANOMALY` (mã đơn PayOS, số tiền nhận, thời điểm, trạng thái, ghi chú bất thường) kèm nút **"Xem chi tiết"**. 3\. Kế toán bấm **"Xem chi tiết"** tại một giao dịch. 4\. Hệ thống hiển thị modal **"Chi tiết giao dịch"** gồm thông tin giao dịch và **dòng thời gian sự kiện** bất biến (tạo QR, nhận webhook, phát hiện bất thường...). Modal không có thao tác sửa/xóa trạng thái trực tiếp. 5\. Kế toán đối chiếu thông tin giao dịch với thông tin gia sư cung cấp và sao kê ngân hàng của trung tâm (ngoài hệ thống). 6\. Kế toán nhập mã lớp, tên gia sư hoặc SĐT phụ huynh vào ô tìm khoản phí; hệ thống gợi ý các khoản phí **chưa thanh toán** phù hợp. 7\. Kế toán bấm chọn khoản phí cần gắn; hệ thống hiển thị dòng xác nhận "Gắn vào [tên lớp]". 8\. Kế toán bấm **"Xác nhận gắn khoản phí"**. 9\. Hệ thống kiểm tra (giao dịch vẫn là `ORPHAN`/`ANOMALY`; khoản phí chưa `PAID`; số tiền đã nhận ≥ số tiền phải nộp), chuyển giao dịch và khoản phí sang `PAID`, ghi lịch sử sự kiện và audit log, rồi thông báo *"Đã gắn giao dịch vào khoản phí [tên lớp]."* |
| **Ngoại lệ** | **9.1. Số tiền giao dịch nhỏ hơn số tiền phải nộp:** hệ thống từ chối (`WEBHOOK_AMOUNT_MISMATCH`); khoản tiền thiếu phải xử lý với gia sư ngoài hệ thống (chuyển bổ sung bằng mã QR mới hoặc hoàn lại). **9.2. Khoản phí đã được thanh toán:** hệ thống từ chối (`PAYMENT_ALREADY_PAID`). Theo nguyên tắc nghiệp vụ, giao dịch trùng không được cấn trừ sang khoản phí khác mà phải hoàn lại cho gia sư theo quy trình hoàn tiền. **9.3. Giao dịch không còn ở trạng thái có thể gắn** (đã được người khác gắn): hệ thống từ chối (`TRANSACTION_NOT_LINKABLE`). **6.1. Không tìm thấy khoản phí phù hợp:** hệ thống hiển thị "Không có khoản phí nào phù hợp."; giao dịch giữ nguyên trong danh sách. **4.1. Không tải được lịch sử giao dịch:** hệ thống hiển thị "Không tải được lịch sử giao dịch." và cho phép thử lại. |


## **UC-ACC-04: Chuyển khoản theo đơn hủy lớp / ghép lại**

Ghi chú: thay cho "Xử lý yêu cầu hoàn tiền" cũ. Kế toán **không nhập hay chỉnh số tiền**; số tiền do hệ thống tính từ `SettlementCalculator` khi Lễ tân giải quyết đơn (UC-REC-16).

| Thuộc tính | Nội dung đặc tả |
| :---- | :---- |
| **Mã UC** | **UC-ACC-04** |
| **Tên UC** | **Chuyển khoản theo đơn hủy lớp / ghép lại** |
| **Actor** | Kế toán (Accountant); Admin có cùng quyền |
| **Tiền điều kiện** | 1\. Kế toán đã đăng nhập. 2\. Tồn tại khoản chuyển "Chờ xử lý" (`PENDING`) do Lễ tân tạo khi giải quyết đơn. Loại khoản: **Hoàn tiền phụ huynh** (`PARENT_REFUND`) hoặc **Hoàn phí cho gia sư** (`TUTOR_FEE_REFUND`). Tiền công gia sư theo đơn nằm ở trang "Chi cho gia sư". |
| **Hậu điều kiện** | 1\. **Xác nhận đã chuyển:** khoản chuyển sang "Đã chuyển" (`PAID`), lưu biên lai, Kế toán xử lý (`processed_by`) và thời điểm; khi không còn khoản chờ chuyển hay chi công nào của đơn, đơn tự sang "Đã xử lý"; thông báo cho Lễ tân và người nhận; audit `PAY_REFUND`. 2\. **Trả lại:** khoản chuyển sang "Đã từ chối" (`REJECTED`) kèm lý do, đơn sang "Cần bổ sung" (`NEEDS_INFO`) để Lễ tân sửa thông tin nhận tiền; audit `REJECT_REFUND`. |
| **Kịch bản chính** | 1\. Kế toán chọn mục **"Hoàn tiền"**. 2\. Hệ thống hiển thị danh sách 3 tab: **Chờ xử lý**, **Đã chuyển**, **Đã từ chối**; mỗi dòng gồm mã đơn (KN-x), lớp, loại khoản, người nhận, số tiền, ngày tạo, trạng thái. 3\. Kế toán bấm vào một khoản "Chờ xử lý". 4\. Hệ thống hiển thị modal gồm: thông tin đơn, **số tiền cần chuyển (chỉ đọc)**, thông tin tài khoản nhận (tên, ngân hàng, số tài khoản), bảng đối soát số tiền đã thu của lớp, khung tải **biên lai chuyển khoản** (JPG, PNG hoặc PDF, tối đa 5 MB), nút **"Xác nhận đã chuyển"** và **"Trả lại"**. Nếu đơn còn **công gia sư (lớp Online)**, modal hiện thêm khối "Chi công cho gia sư" (số tiền, tài khoản do Lễ tân nhập có thể sửa, ô biên lai riêng) và nút xác nhận chuyển cả hai khoản một lượt; nếu chi công lỗi sau khi hoàn tiền đã ghi, hệ thống báo và Kế toán hoàn tất ở trang "Chi cho gia sư" (đã điền sẵn tài khoản). Nếu Kế toán là người tạo khoản này: modal ẩn nút và báo "Bạn là người tạo yêu cầu này nên không được tự xử lý." (`REFUND_SAME_ACTOR`). 5\. Kế toán chuyển khoản ngoài hệ thống **đúng số tiền hiển thị** tới đúng tài khoản, tải biên lai lên. 6\. Kế toán bấm "Xác nhận đã chuyển"; popup: "Xác nhận đã chuyển [X]₫ cho [Tên] ([Ngân hàng] [Số TK])?" với Đồng ý / Hủy. 7\. Hệ thống lưu trạng thái, biên lai, người xử lý, đóng đơn nếu hết khoản chờ, gửi thông báo, ghi audit và báo "Đã xác nhận chuyển khoản." |
| **Luồng rẽ nhánh: Trả lại** | 5a. Kế toán phát hiện thông tin nhận tiền sai hoặc không chính chủ. 5a.1. Bấm "Trả lại", ô "Lý do" (bắt buộc) hiện ngay trong modal. 5a.2. Nhập lý do, bấm "Xác nhận trả lại", popup: "Khoản chuyển sẽ bị trả lại và đơn chuyển sang Cần bổ sung để Lễ tân bổ sung thông tin. Bạn có chắc không?" 5a.3. Hệ thống cập nhật như hậu điều kiện 2 và thông báo lý do cho Lễ tân. |
| **Kịch bản bổ sung: Chi công gia sư theo đơn** | 8\. Tại trang **"Chi cho gia sư"**, khoản chi có nhãn "Theo đơn KN-x" là tiền công buổi đã dạy (đã trừ phí) của gia sư. Khoản này chi đúng số đã tính, không trừ khoản hoàn phụ huynh và không chờ đến hạn như khoản chi thường. Kế toán chuyển và tải biên lai; chi xong, đơn tự đóng nếu hết khoản chờ. |
| **Ngoại lệ** | **4.1. Số tiền vượt số đã thu của lớp:** hệ thống từ chối (`REFUND_AMOUNT_EXCEEDED`). **5.1. Chưa tải biên lai:** "Vui lòng đính kèm biên lai chuyển khoản trước khi xác nhận." (`REFUND_PROOF_REQUIRED`). **5a.2.1. Để trống lý do trả lại:** "Vui lòng nhập lý do." (`REFUND_REJECT_REASON_REQUIRED`). **6.1. Bấm "Hủy" ở popup:** đóng popup, giữ nguyên dữ liệu. **7.1. Khoản đã được xử lý bởi người khác:** từ chối (`REFUND_INVALID_STATE`). |

---

## **UC-ACC-05: Thống kê tài chính và xuất báo cáo**

**Trạng thái: Chưa triển khai — chưa có endpoint thống kê/xuất báo cáo trong hệ thống hiện tại (frontend chỉ có các route /accountant, /accountant/payments, /accountant/payment-transactions, /accountant/refunds, /accountant/settings; backend chưa có endpoint GET /api/v1/accounting/statistics — chỉ được tuyên bố trong API_DESIGN.md — và không có chức năng xuất tệp .xlsx).**

| Thuộc tính | Nội dung đặc tả |
| :---- | :---- |
| **Mã UC** | **UC-ACC-05** |
| **Tên UC** | **Thống kê tài chính và xuất báo cáo** |
| **Actor** | Kế toán (Accountant) |
| **Tiền điều kiện** | Kế toán đã đăng nhập thành công vào hệ thống. |
| **Hậu điều kiện** | 1\. Kế toán nắm bắt đầy đủ bức tranh tài chính đa chiều theo các tiêu chí lọc. 2\. Nếu chọn xuất báo cáo: Tệp bảng tính Excel (.xlsx) chuẩn hóa được tải về máy tính; hệ thống ghi nhận nhật ký audit\_logs (EXPORT\_FINANCIAL\_REPORT). |
| **Kịch bản chính** | 1\. Kế toán chọn mục **"Thống kê tài chính"** từ menu Kế toán. 2\. Hệ thống hiển thị thanh công cụ lọc dữ liệu chuyên sâu: \- Khoảng thời gian: Chọn nhanh theo Tháng hiện tại, Quý hiện tại, Năm hiện tại, hoặc Tùy chọn (Từ ngày ... Đến ngày ...). \- Đối tượng nộp tiền: Tất cả, Gia sư (TUTOR), Phụ huynh (PARENT) — hiện hệ thống chỉ sinh khoản phí cho Gia sư. \- Hình thức lớp học: Tất cả, Online, Tại nhà (Offline). \- Trạng thái khoản phí: Tất cả, Đã đóng (PAID), Đang chờ (PENDING), Chưa thanh toán (UNPAID). 3\. Kế toán thiết lập các tiêu chí lọc mong muốn và bấm nút **"Lọc dữ liệu"** (hoặc xem mặc định theo tháng hiện tại). 4\. Hệ thống tải và hiển thị giao diện báo cáo tài chính toàn diện gồm 4 phân khu: \- **Phân khu 1: Các thẻ tóm lược chỉ số tài chính (Financial Metric Cards)**: \+ **Tổng tiền thu**: Tổng số tiền của các khoản phí đã đóng (PAID) trong kỳ lọc. \+ **Tổng tiền hoàn**: Tổng số tiền đã hoàn trả cho các khiếu nại trong kỳ lọc. \+ **Doanh thu thuần**: Bằng (Tổng tiền thu \- Tổng tiền hoàn). \+ **Số lượng giao dịch thành công**: Tổng số giao dịch PayOS thành công. \+ **Tổng công nợ tồn đọng**: Tổng tiền của các khoản phí chưa hoàn tất thu tiền. \- **Phân khu 2: Biểu đồ trực quan hóa**: \+ Biểu đồ cột chồng/cột đôi thể hiện dòng tiền thu và dòng tiền hoàn theo từng mốc thời gian (theo ngày hoặc theo tháng trong kỳ). \+ Biểu đồ tròn cơ cấu doanh thu theo hình thức dạy (Online vs Tại nhà) và theo đối tượng (Gia sư vs Phụ huynh). \- **Phân khu 3: Bảng theo dõi công nợ theo gia sư**: \+ Danh sách các gia sư có phát sinh lớp trong kỳ: Tên gia sư, Mã gia sư, Số điện thoại, Số lớp đã nhận, Số tiền phí đã nộp, Số tiền phí còn nợ, Trạng thái công nợ. \- **Phân khu 4: Bảng nhật ký giao dịch chi tiết (có phân trang)**: \+ Danh sách chi tiết từng giao dịch: Ngày giờ giao dịch, Loại giao dịch (THU\_PHI / HOAN\_TIEN), Mã lớp, Người nộp / Người nhận, Số tiền (VNĐ), Phương thức (QR PayOS / Chuyển khoản hoàn tiền), Người gắn/xử lý (hệ thống tự động hoặc Kế toán/Admin), Thao tác xem nhanh. 5\. Kế toán có thể bấm vào một dòng giao dịch bất kỳ để mở modal xem lại chi tiết chứng từ (ở chế độ **Chỉ đọc**). 6\. Kế toán bấm nút **"Xuất báo cáo Excel"**. 7\. Hệ thống tiến hành tổng hợp dữ liệu theo đúng bộ lọc đang chọn, tự động sinh tệp Excel định dạng .xlsx với cấu trúc chuẩn gồm 3 Sheet: \- **Sheet 1: Tổng quan chỉ số**: Thống kê doanh thu, thu, hoàn, công nợ theo kỳ báo cáo. \- **Sheet 2: Nhật ký giao dịch**: Toàn bộ danh sách giao dịch thu/hoàn tiền chi tiết trong kỳ. \- **Sheet 3: Chi tiết công nợ**: Bảng theo dõi công nợ chi tiết theo từng gia sư và lớp học. 8\. Trình duyệt tự động tải tệp về máy tính (Tên tệp chuẩn hóa: Bao\_Cao\_Tai\_Chinh\_\[TuNgay\]\_\[DenNgay\].xlsx). 9\. Hệ thống ghi nhật ký vào bảng audit\_logs với hành động EXPORT\_FINANCIAL\_REPORT, kèm thông tin bộ lọc và thời điểm xuất. |
| **Ngoại lệ** | **3.1. Khoảng thời gian lọc không hợp lệ (Ngày bắt đầu lớn hơn Ngày kết thúc):** 3.1.1. Hệ thống hiển thị cảnh báo: *"Khoảng thời gian không hợp lệ. Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc."* và không thực hiện tải lại dữ liệu. **4.1. Không có dữ liệu giao dịch nào trong khoảng thời gian đã chọn:** 4.1.1. Hệ thống hiển thị thông báo: *"Không có dữ liệu tài chính trong khoảng thời gian này."* và tạm thời vô hiệu hóa nút "Xuất báo cáo Excel". **7.1. Quá trình tạo tệp Excel trên máy chủ gặp sự cố gián đoạn:** 7.1.1. Hệ thống hiển thị thông báo lỗi: *"Không thể tạo báo cáo Excel vào lúc này. Vui lòng thử lại sau ít phút hoặc thu hẹp khoảng thời gian lọc."* |

---

