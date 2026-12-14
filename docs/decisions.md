# Nhật ký quyết định / Decision log

Ghi các quyết định về thiết kế và phương pháp ngay khi chúng được đưa ra. Đây là nguyên liệu cho phần thiết kế và phương pháp của đồ án, và là câu trả lời khi hội đồng hỏi "vì sao chọn cách này".
Record design and method decisions as they are made. They feed the design and method chapters, and answer the committee when it asks "why this way".

Các dòng dưới đây được ghép lại ngày 02/12/2026 từ các quyết định **đã có** trong tài liệu của nhóm. Cột "Ngày" ghi tài liệu nguồn vì chưa rõ ngày quyết định. Lý do nào chưa có trong tài liệu thì để `[MISSING]` để nhóm tự điền. AI không tự đoán lý do.

| Ngày / Date | Quyết định / Decision | Phương án đã cân nhắc / Options considered | Lý do / Why | Bằng chứng / Evidence | Mục / Section |
|---|---|---|---|---|---|
| theo ARCHITECTURE.md AD-1 | Backend là Modular Monolith | A. Monolith thường · B. Modular Monolith · C. Microservices | Nhóm 3 người, còn 5 tuần; các nghiệp vụ cần giao dịch chung (chọn gia sư rồi tạo đơn và lớp, duyệt phí kèm audit và thông báo), tách dịch vụ thêm rủi ro mà không có lợi (ARCHITECTURE.md dòng 135) | `backend/.../module/` gồm 12 module | 1.5.1, 3.2.2 |
| theo ARCHITECTURE.md AD-2 | AI Service không lưu trạng thái, chỉ Backend gọi vào | [MISSING: các phương án khác, ví dụ gọi LLM trực tiếp từ Backend] | [MISSING: lý do] | `ai/app/` không có CSDL | 3.2.3 |
| theo ARCHITECTURE.md AD-4 | Một lược đồ câu hỏi chung cho cả chat AI và import JSON | [MISSING] | [MISSING: lý do] | `ai/app/schemas.py` | 3.5.1, 3.5.3 |
| theo ghi chú mục lục | Dùng Rocket.Chat làm hạ tầng nhắn tin | [MISSING: các phương án khác, ví dụ tự viết bằng WebSocket hoặc dùng dịch vụ chat khác] | [MISSING: lý do] | `docs/rocketchat-spike.md`, `rocketchat-apps/` | 3.2.4 |
| theo ghi chú mục lục | Đồng bộ PostgreSQL – Rocket.Chat bằng Transactional Outbox | A. 2PC · B. Saga · C. Outbox | Chỉ có một CSDL nghiệp vụ; Rocket.Chat không hỗ trợ giao dịch phân tán; Outbox đơn giản và đủ dùng (bảng câu hỏi bảo vệ trong mục lục) | `ChatOutboxService.java`, `MessagingJobs.reconcile` | 1.5.2, 3.3.2 |
| theo ARCHITECTURE.md AD-6 | Tệp lưu ở MinIO, truy cập qua liên kết ký có hạn | [MISSING] | [MISSING: lý do] | `TutorStorageServiceTest` | 3.2.5 |
| [MISSING] | Quản lý lược đồ CSDL bằng Flyway, Hibernate `ddl-auto: validate` | [MISSING] | [MISSING: lý do] | `db/migration/` V1–V4 | 3.2.6 |
| Usecase v1.3, 01/12/2026 | Thu phí nhận lớp qua PayOS (QR + webhook), bỏ luồng minh chứng và Kế toán xác nhận | A. Giữ minh chứng thủ công · B. Cổng PayOS · C. Đối soát sao kê tự động | Luồng cũ nhiều thao tác thủ công, chậm, dễ sai, có rủi ro biên lai giả (gợi ý ADR-06 trong mục lục). [MISSING: lý do loại phương án C] | `module/payment/`, `PaymentTransactionService.java` | 3.2.7, 3.3.4 |
| theo ARCHITECTURE.md AD-8 | Elo tính trong giao dịch của Backend, K=32, điểm khởi đầu 1000, điểm câu hỏi theo cấp CEFR | [MISSING: các giá trị K khác, các mô hình khác như IRT] | [MISSING: vì sao K=32 và bảng điểm CEFR đang dùng] | `EloProperties.java`, `EloCalculatorTest` | 1.4.3, 3.5.4 |
| [MISSING] | (ĐÃ THAY ngày 13/12/2026, xem dòng cuối) Ôn tập ngắt quãng với khoảng cố định 1 phút / 6 phút / 10 phút / 5 ngày theo tự đánh giá, không dùng SM-2 | A. SM-2 · B. Khoảng cố định theo tự đánh giá | [MISSING: lý do không dùng SM-2] | `SpacedRepetitionScheduler.java` | 1.4.4, 3.5.5 |
| theo ARCHITECTURE.md AD-9 | Mỗi đối tượng có một máy trạng thái duy nhất, chuyển sai trả 409 | [MISSING] | [MISSING: lý do] | [MISSING: lớp máy trạng thái trong code] | 2.4.2, 3.4.1 |
| theo ARCHITECTURE.md AD-10 | Kiểm tra trùng ca của gia sư chạy trong giao dịch có khóa hàng | [MISSING] | [MISSING: lý do] | `ScheduleConflictCheckerTest` | 3.4.2 |
| theo ghi chú mục lục | (ĐÃ THAY ngày 11/12/2026, xem dòng cuối) Không đưa luồng khiếu nại và hoàn tiền vào quyển, dù code có module `complaint` | A. Đưa vào · B. Bỏ, ghi là hướng phát triển | Nhóm không kịp hoàn thiện | `module/complaint/` | Kết luận |
| theo ghi chú mục lục | Chương 2 là trọng tâm, đặc tả 12 UC cốt lõi; các UC khác đưa vào Phụ lục A | A. 8 UC (bản trước) · B. 12 UC | Đủ chuỗi nghiệp vụ từ đăng tin đến thanh toán | `Mục_Lục_PHD.md` | 2.3–2.6 |
| 11/12/2026 | Khiếu nại (hủy lớp, ghép lại gia sư) và các khoản chuyển phát sinh thuộc phạm vi quyển | A. Giữ ngoài quyển · B. Đưa vào | [MISSING: lý do] | `module/complaint/`, migration V8 | 1.2.2, 2.1, UC-09 |
| 13/12/2026 | Khi giải quyết khiếu nại, minh chứng là bắt buộc (giữ BR-20, UC-09) | A. Viết theo mã `06888d8` (minh chứng tùy chọn) · B. Giữ bắt buộc | [MISSING: lý do]. Mã `06888d8` chưa bắt buộc, form giải quyết chưa có ô tải tệp: nhóm cần bổ sung, nếu không Chương 4 phải ghi chỗ lệch | `ComplaintService.MAX_EVIDENCE_FILES` | 2.1.3, UC-09, AD-01 |
| 13/12/2026 | Gọi "hợp đồng lớp học" thay cho "đề xuất lớp học" | A. Giữ "đề xuất" · B. Đổi "hợp đồng" | Khớp với giao diện và bảng `contracts` trên `dev` | `contracts` trong `V1` | toàn quyển, `terms.md` |
| 13/12/2026 | Chưa sửa UC-01–03, hình use case tổng quát và chưa gộp, đánh lại mã use case | A. Sửa ngay · B. Để nhóm làm sau | Nhóm chưa làm xong phần gộp use case (ý 4, 5, 6), sẽ bổ sung sau | — | 2.2 |
| 13/12/2026 | Giao dịch bất thường thành use case riêng UC-10 | A. Gộp vào UC-09 · B. Tách UC-10 | [MISSING: lý do] | `AbnormalTransactionService`, `V3` | 2.2, AD-04 |
| 13/12/2026 (theo mã `dev` `82911c8`) | Ôn tập ngắt quãng theo SM-2; học sinh chỉ chọn đáp án, điểm chất lượng do hệ thống suy từ đúng sai và thời gian trả lời; câu sai tự vào bộ thẻ | A. Khoảng cố định theo tự đánh giá · B. SM-2 với học sinh tự đánh giá · C. SM-2 với điểm suy tự động | [MISSING: lý do chuyển sang SM-2 và bỏ bước tự đánh giá] | `SpacedRepetitionScheduler.java`, `SpacedRepetitionSchedulerTest` | 1.2.2, 1.3.4 |
