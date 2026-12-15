# Thuật ngữ / Terms

Mỗi khái niệm một cách gọi, dùng thống nhất trong văn bản, bảng và nhãn hình. Thêm dòng khi đặt tên cho một khái niệm mới; sinh viên quyết định tên dùng.
One name per concept, used the same way in the text, tables and figure labels. Add a row when a new concept is named; the student decides which name to use.

| Dùng / Use | Không dùng / Avoid | Nghĩa, ghi chú / Meaning, note |
|---|---|---|
| ADR (bản ghi quyết định kiến trúc) | AD-x, quyết định thiết kế | Mã ADR-01…ADR-06 trong Chương 3 |
| liên kết ký có hạn | presigned URL, link tạm | Liên kết tải tệp MinIO do Backend cấp, có thời hạn |
| khoản phí nhận lớp | phí môi giới, phí ghép lớp | Bảng `payments` |
| nguồn sự thật | source of truth (trong văn bản) | PostgreSQL |
| lũy đẳng, khóa lũy đẳng | idempotent, khóa idempotency (trong văn bản) | Xử lý lặp lại không đổi kết quả; tên cột `idempotency_key` giữ nguyên |
| ghi kép (dual write) | double write | Một nghiệp vụ ghi vào hai hệ thống không chung giao dịch |
| tác vụ gửi, bảng outbox | tiến trình gửi, relay, worker | Tác vụ định kỳ đọc `chat_outbox` và gửi sang Rocket.Chat |
| đơn lớp cần gia sư | yêu cầu tìm gia sư (khi chỉ bản ghi) | Bảng `class_requests`; tin phụ huynh đăng cũng là đơn này |
| hợp đồng lớp học | đề xuất lớp học, proposal (trong văn bản) | Bảng `contracts`. Gia sư tạo trong phòng chat, phụ huynh đồng ý; hoặc nhân viên hỗ trợ tạo, gia sư và phụ huynh cùng xác nhận. Trong mã tên là `Contract` |
| nhân viên hỗ trợ | lễ tân | Vai trò `SUPPORT_STAFF` (nhận xét của thầy, ý 1) |
| khoản chi | refund, payout (trong văn bản) | Bảng `disbursements`: hoàn phụ huynh, hoàn phí gia sư, chi công gia sư, hoàn giao dịch bất thường |
| giao dịch bất thường | abnormal transaction | Bảng `abnormal_transactions`; nhân viên hỗ trợ lập đơn, kế toán xác minh và hoàn tiền (UC-10) |
| đơn khiếu nại | complaint (trong văn bản) | Bảng `complaints`; yêu cầu hủy lớp hoặc ghép lại gia sư (UC-09) |
| lớp dạy thử | lớp thử, trial class | Trạng thái `TRIAL` |
