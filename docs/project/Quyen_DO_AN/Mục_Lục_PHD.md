# MỤC LỤC ĐỒ ÁN TỐT NGHIỆP (ĐỀ XUẤT)

**Đề tài:** Nền tảng hỗ trợ vận hành và giảng dạy cá nhân hóa cho mô hình gia sư tiếng Anh 1-1 ứng dụng LLM và Spaced Repetition

**Căn cứ:** 4 mẫu đồ án tại `docs/my_docs/Các mẫu đồ án khác/`, tài liệu `docs/project/`, `docs/Usecase/` (bản v1.3 ngày 01/12/2026, đã đối chiếu mã nguồn), mã nguồn hiện tại và yêu cầu của thầy hướng dẫn về bảng quyết định kiến trúc (ADR) và phương án đồng bộ dữ liệu.

**Cập nhật 01/12/2026:** luồng phí nhận lớp đã chuyển sang thanh toán tự động qua PayOS (mã nguồn bỏ luồng nộp minh chứng và Kế toán xác nhận). Chương 2 là trọng tâm của quyển: 2.3 đặc tả 12 UC cốt lõi, 2.4.1 vẽ 12 biểu đồ hoạt động, 2.4.2 vẽ 5 máy trạng thái, 2.5.3 chia 5 biểu đồ lớp thiết kế theo nhóm chức năng, 2.6 vẽ 12 biểu đồ tuần tự (mỗi UC ở 2.3 một biểu đồ, cùng thứ tự); thêm ADR-06 (PayOS) và mục 3.3.4 (đồng bộ trạng thái thanh toán với PayOS).

---

## Phần đầu

- Lời cảm ơn
- Mục lục
- Danh mục hình vẽ
- Danh mục bảng biểu
- Danh mục từ viết tắt

## MỞ ĐẦU

*(Khoảng 2 trang, trình bày bằng lời, không dùng số liệu.)*

1. Lý do chọn đề tài (điểm nghẽn vận hành và giảng dạy, hạn chế của các nền tảng hiện có, hướng tiếp cận của nhóm)
2. Mục tiêu và đối tượng của đề tài (điểm nổi bật: số hóa quy trình ghép lớp và thanh toán, soạn quiz bằng LLM, Elo)
3. Phạm vi
4. Ý nghĩa khoa học và thực tiễn
5. Bố cục đồ án

## CHƯƠNG 1. GIỚI THIỆU HỆ THỐNG VÀ CƠ SỞ LÝ THUYẾT

*(Lấy từ `Mục_Lục_v2.md`. Mạch chương theo Mẫu 1: giới thiệu → yêu cầu → khảo sát hệ thống tương tự → giải pháp; lý thuyết chuyên ngành đặt trong chương 1 như Mẫu 2.)*

- **1.1. Giới thiệu hệ thống**
  - 1.1.1. Bối cảnh: nhu cầu học tiếng Anh và mô hình gia sư 1-1
  - 1.1.2. Quy trình vận hành hiện tại của trung tâm gia sư
  - 1.1.3. Vấn đề cần giải quyết
  - 1.1.4. Giới thiệu hệ thống EnglishPath *(các cổng, số hóa vận hành, thanh toán tự động, hỗ trợ giảng dạy bằng LLM và Elo)*
- **1.2. Yêu cầu hệ thống**
  - 1.2.1. Mục đích hệ thống
  - 1.2.2. Phạm vi hệ thống
- **1.3. Khảo sát các hệ thống tương tự trong thực tế**
  - 1.3.1. Website các trung tâm gia sư trong nước
  - 1.3.2. Hệ thống Preply
  - 1.3.3. Hệ thống Antoree
  - 1.3.4. Ứng dụng Duolingo
  - 1.3.5. So sánh và nhận xét
- **1.4. Cơ sở lý thuyết về học tập và đánh giá người học**
  - 1.4.1. Học tập thích ứng và phản hồi tức thì
  - 1.4.2. Khung tham chiếu trình độ CEFR
  - 1.4.3. Hệ thống xếp hạng Elo trong giáo dục
  - 1.4.4. Ôn tập ngắt quãng và ôn tập dựa trên câu sai
  - 1.4.5. Mô hình ngôn ngữ lớn và kỹ thuật prompt
- **1.5. Giải pháp xây dựng hệ thống**
  - 1.5.1. Kiến trúc monolithic, modular monolith và microservices
  - 1.5.2. Các mẫu thiết kế được áp dụng *(nhất quán dữ liệu giữa nhiều kho, Transactional Outbox, idempotent webhook, máy trạng thái)*
  - 1.5.3. Nền tảng và công nghệ sử dụng
- **1.6. Kết luận chương 1**

## CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

- **2.1. Yêu cầu chi tiết hệ thống**
  - 2.1.1. Mô tả hệ thống
  - 2.1.2. Xác định tác nhân
  - 2.1.3. Quy trình nghiệp vụ tổng thể
  - 2.1.4. Yêu cầu phi chức năng
- **2.2. Biểu đồ use case**
  - 2.2.1. Biểu đồ use case tổng quát
  - 2.2.2. Phân hệ Phụ huynh và khách
  - 2.2.3. Phân hệ Gia sư
  - 2.2.4. Phân hệ Học sinh
  - 2.2.5. Phân hệ Lễ tân
  - 2.2.6. Phân hệ Kế toán
  - 2.2.7. Phân hệ Quản trị viên
- **2.3. Đặc tả use case và kịch bản** *(12 UC cốt lõi)*
  - 2.3.1. Thiết lập hồ sơ gia sư *(UC-T01)*
  - 2.3.2. Duyệt hồ sơ gia sư *(UC-REC-08)*
  - 2.3.3. Đăng tin tìm gia sư và duyệt tin *(MSG §5, UC-REC-18)*
  - 2.3.4. Ứng tuyển và chọn gia sư *(UC-T02, UC-REC-03)*
  - 2.3.5. Nhắn tin và đề xuất lớp học *(MSG §7–9)*
  - 2.3.6. Thiết lập lịch dạy thử và báo cáo kết quả dạy thử *(UC-T08, UC-T09b)*
  - 2.3.7. Xử lý dạy thử thất bại và ghép lại *(UC-REC-17, UC-REC-07)*
  - 2.3.8. Chốt lịch học cố định *(UC-T09)*
  - 2.3.9. Quản lý bài giảng và nhật ký buổi học *(UC-T05)*
  - 2.3.10. Soạn và giao quiz bằng trợ lý AI *(UC-T06)*
  - 2.3.11. Làm quiz và ôn tập câu sai *(UC-ST-08, UC-ST-10)*
  - 2.3.12. Thanh toán phí nhận lớp qua PayOS *(UC-T03, nhánh ngoại lệ UC-ACC-03)*
- **2.4. Biểu đồ hoạt động và máy trạng thái**
  - 2.4.1. Biểu đồ hoạt động các luồng nghiệp vụ chính *(mỗi UC ở 2.3 một biểu đồ; UC gộp hai mã vẽ chung)*
  - 2.4.2. Máy trạng thái các đối tượng chính
    - Hồ sơ gia sư *(INCOMPLETE → PENDING → ACTIVE / REJECTED / INACTIVE)*
    - Đơn lớp cần gia sư *(NEW → OPEN → MATCHED / REMATCH / CANCELLED)*
    - Lớp học *(TRIAL → ACTIVE / TRIAL_FAIL / CANCELLED → COMPLETED)*
    - Đề xuất lớp học *(PENDING → ACCEPTED / REJECTED / CANCELLED / EXPIRED)*
    - Khoản phí và giao dịch PayOS *(UNPAID → PENDING → PAID; giao dịch ORPHAN / ANOMALY)*
- **2.5. Biểu đồ lớp**
  - 2.5.1. Trích rút lớp thực thể
  - 2.5.2. Biểu đồ lớp pha phân tích *(25 lớp thực thể, quan hệ lấy theo khóa ngoại trong migration V1)*
  - 2.5.3. Biểu đồ lớp pha thiết kế *(lớp thực thể có kiểu dữ liệu, enum và service với phương thức; chia 5 hình)*
    - Tài khoản và hồ sơ gia sư
    - Ghép lớp và nhắn tin
    - Lớp học, dạy thử và bài giảng
    - Quiz, trợ lý AI và ôn tập
    - Thanh toán phí nhận lớp qua PayOS
- **2.6. Biểu đồ tuần tự** *(mỗi UC ở 2.3 một biểu đồ, cùng thứ tự)*
  - 2.6.1. Thiết lập hồ sơ gia sư và gửi duyệt
  - 2.6.2. Duyệt hồ sơ gia sư
  - 2.6.3. Đăng tin tìm gia sư và duyệt tin
  - 2.6.4. Ứng tuyển và chọn gia sư
  - 2.6.5. Nhắn tin, gửi đề xuất và đồng ý đề xuất lớp học
  - 2.6.6. Thiết lập lịch dạy thử và báo cáo kết quả dạy thử
  - 2.6.7. Xử lý dạy thử thất bại và ghép lại
  - 2.6.8. Chốt lịch học cố định
  - 2.6.9. Quản lý bài giảng, tài liệu và nhật ký buổi học
  - 2.6.10. Soạn và giao quiz với trợ lý AI
  - 2.6.11. Làm quiz và ôn tập ngắt quãng
  - 2.6.12. Thanh toán phí nhận lớp qua PayOS *(tạo QR và nhận webhook)*
- **2.7. Thiết kế cơ sở dữ liệu**
  - 2.7.1. Lược đồ quan hệ (ERD)
  - 2.7.2. Mô tả chi tiết các bảng
  - 2.7.3. Ràng buộc toàn vẹn và chỉ mục
- **2.8. Kết luận chương 2**

## CHƯƠNG 3. KIẾN TRÚC VÀ GIẢI PHÁP KỸ THUẬT

- **3.1. Kiến trúc tổng thể**
  - 3.1.1. Sơ đồ các khối hệ thống
  - 3.1.2. Tổ chức module Backend
  - 3.1.3. Chuẩn giao tiếp API
- **3.2. Các quyết định kiến trúc (ADR)**
  - 3.2.1. Mẫu ADR và bảng tổng hợp
  - 3.2.2. ADR-01: Modular Monolith cho Backend
  - 3.2.3. ADR-02: Tách AI Service không lưu trạng thái
  - 3.2.4. ADR-03: Dùng Rocket.Chat làm hạ tầng nhắn tin
  - 3.2.5. ADR-04: Lưu tệp ở MinIO qua liên kết ký có hạn
  - 3.2.6. ADR-05: Quản lý lược đồ CSDL bằng Flyway
  - 3.2.7. ADR-06: Thanh toán tự động qua PayOS thay cho minh chứng thủ công
- **3.3. Phương án đồng bộ dữ liệu**
  - 3.3.1. Các kho dữ liệu và nguyên tắc nguồn sự thật duy nhất
  - 3.3.2. Đồng bộ PostgreSQL – Rocket.Chat bằng Transactional Outbox
  - 3.3.3. Cơ chế thử lại và đối soát định kỳ
  - 3.3.4. Đồng bộ trạng thái thanh toán với PayOS qua webhook
  - 3.3.5. Phát sự kiện thời gian thực qua SSE
  - 3.3.6. Hạn chế và hướng khắc phục
- **3.4. Kiểm soát đồng thời và toàn vẹn giao dịch**
  - 3.4.1. Máy trạng thái tập trung
  - 3.4.2. Khóa hàng khi kiểm tra trùng ca
  - 3.4.3. Ràng buộc duy nhất chống thao tác trùng lặp *(đề xuất lớp, lớp học, sự kiện webhook)*
- **3.5. Mô-đun sinh quiz bằng AI và cơ chế Elo**
  - 3.5.1. Hai chế độ sinh quiz
  - 3.5.2. Xây dựng prompt từ hồ sơ kỹ năng học sinh
  - 3.5.3. Lược đồ câu hỏi và kiểm định đầu ra
  - 3.5.4. Cập nhật Elo và hồ sơ kỹ năng
  - 3.5.5. Danh sách ôn tập và lịch ôn theo mức tự đánh giá
- **3.6. Bảo mật và quyền riêng tư**
  - 3.6.1. Xác thực JWT và đăng nhập Google
  - 3.6.2. Phân quyền theo vai trò và theo quan hệ lớp học
  - 3.6.3. Chặn thông tin liên hệ trong chat và Phone Gate
  - 3.6.4. Ẩn danh dữ liệu khi gửi tới LLM
- **3.7. Kết luận chương 3**

## CHƯƠNG 4. CÀI ĐẶT, KIỂM THỬ VÀ ĐÁNH GIÁ

- **4.1. Môi trường cài đặt và triển khai**
  - 4.1.1. Môi trường phát triển
  - 4.1.2. Triển khai bằng Docker Compose
  - 4.1.3. Tích hợp liên tục với GitHub Actions
- **4.2. Cấu trúc mã nguồn**
- **4.3. Kết quả cài đặt**
  - 4.3.1. Cổng công khai và Phụ huynh
  - 4.3.2. Cổng Gia sư *(gồm thanh toán phí bằng QR PayOS)*
  - 4.3.3. Cổng Học sinh
  - 4.3.4. Cổng Lễ tân và Quản trị viên
  - 4.3.5. Cổng Kế toán *(theo dõi phí, giao dịch PayOS bất thường)*
  - 4.3.6. Nhắn tin Phụ huynh – Gia sư
- **4.4. Kiểm thử**
  - 4.4.1. Kiểm thử đơn vị và tích hợp
  - 4.4.2. Kiểm thử API
  - 4.4.3. Kiểm thử chức năng
- **4.5. Đánh giá mô-đun AI và cơ chế Elo**
  - 4.5.1. Chất lượng câu hỏi sinh ra
  - 4.5.2. Thời gian phản hồi và chi phí
  - 4.5.3. Mô phỏng sự hội tụ của điểm Elo
- **4.6. Kết luận chương 4**

## KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

1. Kết quả đạt được
2. Hạn chế
3. Hướng phát triển

## TÀI LIỆU THAM KHẢO

## PHỤ LỤC

- A. Đặc tả đầy đủ các use case
- B. Danh sách API
- C. Prompt mẫu
- D. Hướng dẫn cài đặt

---

# GHI CHÚ CHO TEAM

## 1. Vì sao chia chương như trên

- 3/4 mẫu (Sample 1, B21DCCN433, Studocu) gộp **phân tích và thiết kế** thành một chương. Ta làm giống vậy ở **Chương 2**: use case → kịch bản → hoạt động → lớp → tuần tự → CSDL. **Chương 2 là trọng tâm của quyển**, nên đặc tả sâu 12 UC cốt lõi, đủ chuỗi nghiệp vụ: đăng tin → ứng tuyển hoặc nhắn tin → dạy thử → thành công hoặc thất bại → chốt lịch → giảng dạy (bài giảng, quiz AI, ôn tập) → thanh toán.
- Phần kỹ thuật riêng của đề tài (ADR, đồng bộ dữ liệu, thanh toán PayOS, kiểm soát đồng thời, AI, Elo, bảo mật) tách thành **Chương 3**, trình bày gọn, tập trung vào lý do chọn giải pháp và cách cài đặt. Cách này giống B21DCCN433: phần kỹ thuật lõi được trình bày riêng.
- **Lý thuyết** về kiến trúc và Outbox đặt ở mục 1.5; **áp dụng** vào hệ thống ở 3.2–3.3.
- Mở đầu nêu bài toán và hướng giải quyết bằng lời. Chương 1 lấy theo `Mục_Lục_v2.md` (mạch của Mẫu 1): giới thiệu hệ thống có số liệu và giới thiệu EnglishPath (1.1), mục đích và phạm vi (1.2), khảo sát từng hệ thống tương tự (1.3), lý thuyết (1.4), giải pháp kiến trúc và công nghệ (1.5).
- Không có mục "Thiết kế giao diện" riêng. Design system giới thiệu ngắn ở đầu 4.3.
- Phân quyền chỉ viết chi tiết ở 3.6, trong bảng ADR chỉ ghi một dòng.

## 2. Mẫu bảng ADR (mục 3.2)

| Mục | Nội dung |
|---|---|
| Mã, tiêu đề | ADR-01: Modular Monolith cho Backend |
| Trạng thái | Đã chấp nhận / Thay thế bởi ADR-xx |
| Bối cảnh | Vấn đề và ràng buộc (nhóm 3 người, thời gian, quy mô một trung tâm) |
| Các phương án | A. Monolith thường · B. Modular Monolith · C. Microservices |
| Quyết định | Chọn B |
| Lý do | So sánh theo tiêu chí: độ phức tạp, giao dịch, triển khai, khả năng tách sau này |
| Hệ quả | Tích cực / tiêu cực, điều kiện xem lại |

**Phần "Các phương án" là quan trọng nhất**, vì đó là câu trả lời khi hội đồng hỏi "sao không dùng X?".

Bảng tổng hợp ADR (3.2.1) lấy từ AD-1 đến AD-11 trong `docs/project/ARCHITECTURE.md`, cộng thêm các ADR mới: Rocket.Chat, Transactional Outbox, SSE, chặn PII (`pii-guard`) + Phone Gate, Flyway, **PayOS**.

Gợi ý nội dung ADR-06 (PayOS): *Bối cảnh* — luồng cũ gia sư nộp ảnh biên lai, Lễ tân thu hộ, Kế toán đối chiếu sao kê rồi bấm xác nhận: nhiều thao tác thủ công, chậm, dễ sai, có rủi ro biên lai giả. *Phương án* — A. giữ minh chứng thủ công · B. cổng thanh toán PayOS (QR + webhook) · C. đối soát sao kê ngân hàng tự động. *Quyết định* — chọn B. *Hệ quả* — tích cực: tự đóng khoản phí, bỏ bước duyệt, có lịch sử sự kiện bất biến; tiêu cực: phụ thuộc dịch vụ ngoài, phải xử lý giao dịch mồ côi/bất thường bằng tay, hoàn tiền vẫn làm ngoài hệ thống.

## 3. Phương án đồng bộ dữ liệu (mục 3.3) — đối chiếu mã nguồn

Hệ thống **không dùng Microservices**, nhưng dữ liệu nằm ở **3 kho**: PostgreSQL, Rocket.Chat (dữ liệu nội bộ nằm trong MongoDB của Rocket.Chat) và MinIO.

- **Nguồn sự thật duy nhất:** PostgreSQL giữ mọi dữ liệu nghiệp vụ. Rocket.Chat chỉ giữ nội dung tin nhắn. Hai bên nối qua `chat_rooms.rocket_room_id`; username Rocket.Chat là `ep_u<userId>`.
- **Transactional Outbox** (`module/messaging/service/ChatOutboxService.java`):
  1. Tin hệ thống được ghi vào bảng `chat_outbox` **cùng transaction** với thay đổi nghiệp vụ.
  2. Job `@Scheduled` chạy mỗi 4 giây, lấy tối đa 20 dòng `PENDING` đến hạn và gọi API Rocket.Chat.
  3. Gửi thành công thì đánh dấu `SENT` và phát SSE cho hai thành viên phòng.
  4. Gửi lỗi thì thử lại với backoff 10 s × 2ⁿ (tối đa 1 giờ). Quá 10 lần thì đánh dấu `FAILED`.
- **Đối soát** (`MessagingJobs.reconcile`, chạy mỗi giờ ở phút 15): đưa các dòng `FAILED` về `PENDING`, và cảnh báo phòng có trong PostgreSQL nhưng đã mất trên Rocket.Chat.
- **SSE sau commit:** `publishAfterCommit` dùng `TransactionSynchronization.afterCommit()`, nên trình duyệt không nhận sự kiện của một transaction đã rollback.

- **Đồng bộ với PayOS** (`module/payment/service/PaymentTransactionService.java`), PayOS là kho dữ liệu bên ngoài thứ tư:
  1. Gia sư bấm thanh toán → hệ thống tạo giao dịch `PENDING` với mã đơn PayOS, khoản phí chuyển `PENDING`. Mã QR còn hạn thì dùng lại, không tạo giao dịch song song.
  2. PayOS gọi webhook (kiểm tra chữ ký). Mỗi thông báo có khóa idempotency `webhook:<mã đơn>:<trạng thái>` (ràng buộc UNIQUE ở `payment_transaction_events`), nên PayOS gửi lại nhiều lần cũng chỉ xử lý một lần.
  3. Thành công và đủ tiền → giao dịch và khoản phí `PAID` trong cùng transaction. Thiếu tiền → `ANOMALY`; không tìm thấy mã đơn → `ORPHAN`. Hai loại này Kế toán/Admin gắn thủ công (`/admin/payment-transactions/{id}/link`).
  4. Mọi thay đổi trạng thái ghi vào `payment_transaction_events`, không sửa, không xóa.

**Câu hỏi bảo vệ cần chuẩn bị:**

| Câu hỏi | Hướng trả lời |
|---|---|
| Sao không dùng 2PC hay Saga? | Chỉ có một CSDL nghiệp vụ; Rocket.Chat không hỗ trợ giao dịch phân tán; Outbox đơn giản và đủ dùng |
| Gửi trùng tin thì sao? | Outbox đảm bảo gửi ít nhất một lần; trùng tin có thể xảy ra nếu bước cập nhật `SENT` lỗi. Đây là hạn chế đã biết |
| Tạo phòng chat đồng bộ thế nào? | `ChatRoomService.createRoom` gọi Rocket.Chat trước rồi mới INSERT, có advisory lock. Nếu INSERT lỗi thì còn lại phòng mồ côi; tên phòng cố định theo khóa (`ep-app-<id>`) giúp nhận diện. Nên chủ động nêu trong phần hệ quả của ADR |
| Tệp MinIO thì sao? | DB chỉ lưu đường dẫn; nếu transaction rollback sau khi tải tệp lên thì còn tệp mồ côi. Chưa có job dọn, đưa vào hướng phát triển |
| Webhook PayOS gửi trùng hoặc đến không đúng thứ tự thì sao? | Khóa idempotency UNIQUE chặn xử lý lặp; giao dịch đã rời `PENDING` thì chỉ ghi nhận sự kiện, không đổi trạng thái (không chuyển ngược) |
| Gia sư chuyển sai nội dung hoặc thiếu tiền? | Giao dịch thành `ORPHAN`/`ANOMALY`, khoản phí không tự đóng; Kế toán/Admin đối chiếu rồi gắn thủ công, có audit log |
| Vì sao không cho Kế toán bấm "đã nhận tiền" như trước? | Chỉ ghi nhận tiền khi có giao dịch PayOS hợp lệ, loại bỏ rủi ro biên lai giả và thao tác thủ công (ADR-06) |

## 4. Những điểm cần thống nhất trước khi viết

- **Tên đề tài có "Spaced Repetition"**, nhưng hệ thống không dùng SM-2. Ở 1.4.4 và 3.5.5 cần viết đúng cơ chế trong code (`SpacedRepetitionScheduler`): câu sai được đưa vào thẻ ôn (có bộ thẻ/deck), mỗi lần ôn học sinh tự đánh giá Lại / Khó / Tốt / Dễ và lần ôn kế tiếp cách **1 phút / 6 phút / 10 phút / 5 ngày** — khoảng cố định, không tăng dần qua các lần ôn. Phần hạn chế nên nêu: chưa có khoảng tăng dần kiểu SM-2.
- **`docs/project/ERD.md` mục 2.8** ghi lịch sử chat AI lưu ở MongoDB (`ai_chat_messages`), nhưng `AiQuizService.java` không lưu (lịch sử do frontend gửi kèm). Cần bỏ mục đó khỏi ERD, hoặc viết một ADR "hoãn lưu lịch sử chat AI".
- Ghi rõ MongoDB trong `docker-compose` là CSDL nội bộ của Rocket.Chat, hệ thống không đọc hay ghi trực tiếp, để hội đồng không hiểu nhầm là "CSDL phân tán".
- Mục 2.2 vẽ đủ mọi UC còn trong phạm vi (1 sơ đồ tổng quát + 6 sơ đồ theo tác nhân). Mục 2.3–2.6 đặc tả và vẽ biểu đồ cho 12 UC lõi; các UC còn lại đưa vào Phụ lục A. Không đưa lên sơ đồ các UC đánh dấu "chưa triển khai": UC-ACC-01, UC-ACC-05, UC-T04, UC-T06b, UC-ST-09, UC-PA-06.
- **Luồng phí nhận lớp viết theo PayOS** (Usecase v1.3): UC-T03, UC-ACC-02/03, UC-ADM-09/16/17, UC-REC-10. `docs/project/ERD.md`, `API_DESIGN.md`, `ARCHITECTURE.md` vẫn tả luồng minh chứng cũ — lấy ERD từ migration `V1__create_englishpath_schema.sql` (bảng `payments`, `payment_transactions`, `payment_transaction_events`) thay vì ERD.md.
- Hạn chế đã biết của luồng thanh toán (đưa vào 3.3.6 hoặc phần Kết luận): khi PayOS báo hủy/thất bại, khoản phí chưa được trả về `UNPAID` nên gia sư không tạo lại được mã QR — nhóm nên sửa trước khi demo.
- **Luồng khiếu nại và hoàn tiền không đưa vào quyển** vì nhóm không kịp hoàn thiện. Không đặc tả, không vẽ biểu đồ và không chụp màn hình các use case UC-REC-14 đến UC-REC-16, UC-ACC-04, UC-ADM-13 đến UC-ADM-15 và UC-ADM-18. Nếu hội đồng hỏi thì trả lời đây là hướng phát triển.
- Nếu mỗi thành viên nộp một quyển riêng: giữ nguyên khung này, Chương 2–3 đi sâu vào phân hệ mình phụ trách, phần còn lại tóm tắt.
