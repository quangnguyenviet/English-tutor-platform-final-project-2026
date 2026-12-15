# Mô tả luồng sequence
---

## 1. SD1 — Đăng ký gia sư

![SD1 - Đăng ký gia sư](<SD1 - Đăng ký gia sư.png>)

Mô tả:
1. Gia sư gọi `AuthenticationController.registerTutor(request)`.
2. `AuthenticationController` gọi `AuthenticationService.registerTutor(request)`.
3. `AuthenticationService` gọi `UserRepository.existsByEmail(email)`.
4. `UserRepository` trả `false` — email chưa tồn tại.
5. `AuthenticationService` gọi `UserRepository.save(user)` — tạo user role `TUTOR`, trạng thái `ACTIVE`, `mustChangePassword = true`.
6. `UserRepository` trả `user` đã lưu.
7. `AuthenticationService` gọi `TutorRepository.save(tutor)` — tạo hồ sơ gia sư với `profileStatus = INCOMPLETE`.
8. `TutorRepository` trả `tutor`.
9. `AuthenticationService` trả `response` (chứa token và thông tin user) cho `AuthenticationController`.
10. `AuthenticationController` trả `token` cho Gia sư.
11. Gia sư gọi `TutorProfileController.uploadCredentialFiles(files)`.
12. `TutorProfileController` gọi `TutorProfileService.uploadCredentialFiles(files)`.
13. `TutorProfileService` gọi `StorageService.uploadFile("credentials", file)`.
14. `StorageService` trả `url` của file đã lưu.
15. `TutorProfileService` trả `urls` cho `TutorProfileController`.
16. `TutorProfileController` trả `urls` cho Gia sư.
17. Gia sư gọi `TutorProfileController.upsertProfile(request)`.
18. `TutorProfileController` gọi `TutorProfileService.upsertProfile(request)`.
19. `TutorProfileService` gọi `TutorRepository.save(tutor)` — lưu hồ sơ; service cũng cập nhật user và 6 nhóm dữ liệu con (khu vực dạy, chuyên môn, học phí, lịch rảnh, chứng chỉ, kinh nghiệm).
20. `TutorRepository` trả `tutor`.
21. `TutorProfileService` trả `profile` cho `TutorProfileController`.
22. `TutorProfileController` trả `profile` cho Gia sư.
23. Gia sư gọi `TutorProfileController.submitForReview()`.
24. `TutorProfileController` gọi `TutorProfileService.submitForReview()`.
25. `TutorProfileService` gọi `TutorRepository.save(tutor)` — chuyển `INCOMPLETE → PENDING`.
26. `TutorRepository` trả `tutor`.
27. `TutorProfileService` trả `profile (PENDING)` cho `TutorProfileController`.
28. `TutorProfileController` trả `profile (PENDING)` cho Gia sư.
29. Quản trị viên gọi `AdminTutorController.approve(tutorId)`.
30. `AdminTutorController` gọi `AdminTutorService.approve(tutorId)`.
31. `AdminTutorService` gọi `TutorRepository.save(tutor)` — chuyển `PENDING → ACTIVE`; service ghi audit log (không vẽ).
32. `TutorRepository` trả `tutor`.
33. `AdminTutorService` trả `profile (ACTIVE)` cho `AdminTutorController`.
34. `AdminTutorController` trả `profile (ACTIVE)` cho Nhân viên hỗ trợ.

---

## 2. SD2 — Đăng lớp

![SD2 - Đăng lớp](<SD2 - Đăng lớp.png>)

Mô tả:
1. Phụ huynh gọi `ParentController.createPosting(request)`.
2. `ParentController` gọi `ParentPostingService.create(request)`.
3. `ParentPostingService` gọi `JdbcTemplate.queryForObject(insertSql, Long.class, args)` — `INSERT class_requests` trạng thái `NEW`, `RETURNING id`.
4. `JdbcTemplate` trả `classRequestId`.
5. `ParentPostingService` gọi `ClassRequestAssignmentService.autoAssign(classRequestId)` — chọn nhân viên hỗ trợ đang trực.
6. `ClassRequestAssignmentService` trả `ownerId` (có thể rỗng nếu chưa có nhân viên).
7. `ParentPostingService` gọi `JdbcTemplate.update(notificationSql, args)` — tạo thông báo cho nhân viên hỗ trợ.
8. `JdbcTemplate` trả `rowsAffected`.
9. `ParentPostingService` trả `posting` (trạng thái `NEW`) cho `ParentController`.
10. `ParentController` trả `posting` cho Phụ huynh.
11. Nhân viên hỗ trợ gọi `StaffClassRequestController.update(id, request)`.
12. `StaffClassRequestController` gọi `StaffClassRequestService.update(id, request)`.
13. `StaffClassRequestService` gọi `PostingOwnerService.requireOwnsRequest(id)` — kiểm tra đúng người phụ trách.
14. `PostingOwnerService` trả `ok`.
15. `StaffClassRequestService` gọi `JdbcTemplate.update(requestSql, args)` — cập nhật thông tin lớp (chỉ khi tin ở `WORKING`/`REMATCH`).
16. `JdbcTemplate` trả `rowsAffected`.
17. `StaffClassRequestService` trả `detail` cho `StaffClassRequestController`.
18. `StaffClassRequestController` trả `detail` cho Nhân viên hỗ trợ.
19. Nhân viên hỗ trợ gọi `StaffClassRequestController.publish(id)`.
20. `StaffClassRequestController` gọi `StaffClassRequestService.publish(id)`.
21. `StaffClassRequestService` gọi `PostingOwnerService.requireOwnsRequest(id)`.
22. `PostingOwnerService` trả `ok`.
23. `StaffClassRequestService` gọi `JdbcTemplate.update(statusSql, args)` — chuyển `WORKING → OPEN`, gán `parent_id` và `handled_by`.
24. `JdbcTemplate` trả `rowsAffected`.
25. `StaffClassRequestService` gọi `JdbcTemplate.update(notificationSql, args)` — thông báo phụ huynh tin đã được đăng.
26. `JdbcTemplate` trả `rowsAffected`.
27. `StaffClassRequestService` trả `detail` cho `StaffClassRequestController`.
28. `StaffClassRequestController` trả `detail` cho Nhân viên hỗ trợ.

---

## 3. SD3 — Trao đổi và chốt lớp dạy thử

![SD3 - Trao đổi và chốt lớp dạy thử](<SD3 - Trao đổi và chốt lớp dạy thử.png>)
Mô tả:
1. Phụ huynh gọi `ChatController.openApplication(request)`.
2. `ChatController` gọi `ChatRoomService.openApplicationRoom(applicationId)`.
3. `ChatRoomService` gọi `RocketChatClient.createPrivateRoom(namePrefix, usernames)` — tạo phòng chat riêng trên Rocket.Chat.
4. `RocketChatClient` trả `rocketRoomId`.
5. `ChatRoomService` gọi `JdbcTemplate.queryForObject(insertRoomSql, Long.class, args)` — lưu `chat_rooms`, `RETURNING id`.
6. `JdbcTemplate` trả `roomId`.
7. `ChatRoomService` trả `roomId` cho `ChatController`.
8. `ChatController` trả `roomId` cho Phụ huynh.
9. Phụ huynh gọi `ChatController.send(roomId, request)`.
10. `ChatController` gọi `ChatMessageService.send(roomId, text, audience)`.
11. `ChatMessageService` gọi `RocketChatClient.sendMessage(roomId, text)`.
12. `RocketChatClient` trả `messageId`.
13. `ChatMessageService` trả `message` cho `ChatController`.
14. `ChatController` trả `message` cho Phụ huynh.
15. Gia sư gọi `ChatController.send(roomId, request)`.
16. `ChatController` gọi `ChatMessageService.send(roomId, text, audience)`.
17. `ChatMessageService` gọi `RocketChatClient.sendMessage(roomId, text)`.
18. `RocketChatClient` trả `messageId`.
19. `ChatMessageService` trả `message` cho `ChatController`.
20. `ChatController` trả `message` cho Gia sư.
21. Gia sư gọi `ChatController.createContract(roomId, request)`.
22. `ChatController` gọi `ContractService.create(roomId, request)`.
23. `ContractService` gọi `JdbcTemplate.queryForObject(insertContractSql, Long.class, args)` — `INSERT contracts`, `RETURNING id`.
24. `JdbcTemplate` trả `contractId`.
25. `ContractService` gọi `RocketChatClient.sendMessage(roomId, contractCardText)` — gửi thẻ hợp đồng vào phòng chat.
26. `RocketChatClient` trả `messageId`.
27. `ContractService` trả `contract` cho `ChatController`.
28. `ChatController` trả `contract` cho Gia sư.
29. Phụ huynh gọi `ChatController.accept(contractId)`.
30. `ChatController` gọi `ContractAcceptService.accept(contractId)`.
31. `ContractAcceptService` gọi `StudentAccountService.ensureStudent(parentId, studentName, phone, grade)` — tạo hoặc lấy tài khoản học sinh.
32. `StudentAccountService` trả `studentId`.
33. `ContractAcceptService` gọi `JdbcTemplate.queryForObject(insertClassSql, Long.class, args)` — tạo lớp `TRIAL`, `RETURNING id`.
34. `JdbcTemplate` trả `classId`.
35. `ContractAcceptService` gọi `JdbcTemplate.update(acceptContractSql, args)` — chuyển hợp đồng sang `ACCEPTED`.
36. `JdbcTemplate` trả `rowsAffected`.
37. `ContractAcceptService` trả `classInfo` cho `ChatController`.
38. `ChatController` trả `classInfo` cho Phụ huynh.
---

## 4. SD4 -Thanh toán phí nhận lớp qua QR PayOS

Mô tả:

1. Gia sư mở màn hình **Phí nhận lớp**, chọn một khoản phí **Chưa thanh toán** rồi bấm **Mở mã QR thanh toán**.
2. Frontend mở hộp thoại **Thanh toán bằng QR PayOS** và ngay lập tức gửi yêu cầu tới phương thức `createPayosQr()` của `PaymentController`.
3. `PaymentController` gọi phương thức `createQr()` của `PaymentTransactionService`.
4. `PaymentTransactionService` gọi phương thức `findByIdForUpdate()` của `PaymentRepository` để khóa dòng khoản phí, sau đó kiểm tra khoản phí thuộc đúng lớp của gia sư đang đăng nhập.
5. Database trả thông tin khoản phí và gia sư phụ trách lớp.
6. `PaymentTransactionService` kiểm tra trạng thái khoản phí (từ chối nếu đã `PAID` hoặc `CANCELLED`/chưa có số tiền), sau đó gọi phương thức `findPendingByPaymentIdForUpdate()` của `PaymentTransactionRepository` để tìm giao dịch `PENDING` gần nhất của khoản phí này.
7. Database trả giao dịch `PENDING` đang có (nếu có).
8. **Nếu** giao dịch `PENDING` đó còn hạn và đúng số tiền hiện tại của khoản phí: `PaymentTransactionService` trả lại luôn thông tin mã QR đã lưu của giao dịch này, **bỏ qua bước 9–15** (nhánh A1 của use case).
9. **Ngược lại**, nếu có giao dịch `PENDING` cũ nhưng đã hết hạn hoặc sai số tiền: `PaymentTransactionService` chuyển giao dịch đó sang `EXPIRED` bằng phương thức `saveAndFlush()` của `PaymentTransactionRepository`, rồi ghi sự kiện lịch sử `STATUS_CHANGED` bằng phương thức `save()` của `PaymentTransactionEventRepository` (nhánh A2).
10. `PaymentTransactionService` sinh mã đơn hàng (`orderCode`) mới và gọi `PayosGateway.createPayment()`.
11. `PayosGateway` ký chữ ký HMAC-SHA256 cho yêu cầu rồi gọi API `POST /v2/payment-requests` của PayOS.
12. PayOS trả về mã QR, đường dẫn thanh toán (`checkoutUrl`), thời điểm hết hạn và thông tin tài khoản ngân hàng nhận tiền.
13. `PayosGateway` trả kết quả cho `PaymentTransactionService`.
14. `PaymentTransactionService` gọi phương thức `saveAndFlush()` của `PaymentTransactionRepository` để lưu giao dịch mới với trạng thái `PENDING`.
15. Database xác nhận đã lưu giao dịch; `PaymentTransactionService` ghi tiếp sự kiện lịch sử `QR_CREATED` bằng phương thức `save()` của `PaymentTransactionEventRepository`.
16. `PaymentTransactionService` trả thông tin mã QR (mã giao dịch, mã QR, số tiền, hạn, thông tin chuyển khoản tay) cho `PaymentController`.
17. `PaymentController` trả kết quả về Frontend.
18. Frontend hiển thị mã QR, nút mở trang thanh toán PayOS và khối chuyển khoản tay; bắt đầu vòng lặp làm mới trạng thái mỗi 15 giây (SD3).
19. Gia sư quét mã QR và chuyển khoản bằng ứng dụng ngân hàng (ngoài hệ thống).
20. PayOS gửi webhook kèm payload JSON báo trạng thái giao dịch tới phương thức `receive()` của `PayosWebhookController`.
21. `PayosWebhookController` gọi `PayosGateway.verifyAndParseWebhook()` để kiểm tra chữ ký của payload và tách lấy mã đơn hàng, trạng thái, số tiền nhận được.
22. `PayosGateway` trả về đối tượng thông báo đã xác thực; nếu chữ ký sai hoặc payload thiếu trường bắt buộc thì báo lỗi ngay, không gọi bước 23.
23. `PayosWebhookController` gọi phương thức `handleWebhook()` của `PaymentTransactionService`.
24. `PaymentTransactionService` gọi phương thức `findByProviderAndProviderOrderCode()` của `PaymentTransactionRepository` để tìm giao dịch theo `providerOrderCode` trong webhook.
25. Database trả giao dịch tương ứng (nhánh E7: nếu không tìm thấy, `PaymentTransactionService` lưu luôn một giao dịch `ORPHAN` không gắn khoản phí và dừng xử lý).
26. `PaymentTransactionService` gọi phương thức `findByIdForUpdate()` của `PaymentTransactionRepository` để khóa dòng giao dịch, sau đó gọi phương thức `existsByIdempotencyKey()` của `PaymentTransactionEventRepository` để kiểm tra khóa chống xử lý trùng (idempotency key ghép từ mã đơn hàng + trạng thái webhook).
27. Database trả kết quả khóa đã tồn tại hay chưa; nếu đã tồn tại (webhook gửi lặp) hoặc giao dịch không còn `PENDING`, `PaymentTransactionService` chỉ ghi lại sự kiện `WEBHOOK_RECEIVED` rồi dừng, không xử lý lại.
28. `PaymentTransactionService` cập nhật số tiền nhận được vào giao dịch, đối chiếu với số tiền khoản phí đang cần thu.
29. **Nếu** số tiền nhận đủ và khoản phí còn hợp lệ: `PaymentTransactionService` gọi `markPaid()` của `PaymentService`.
30. `PaymentService` gọi phương thức `findByIdForUpdate()` của `PaymentRepository` để khóa dòng khoản phí, chuyển trạng thái sang `PAID`, lưu thời điểm thanh toán và mã giao dịch đã thanh toán, rồi gọi phương thức `saveAndFlush()` của `PaymentRepository` để lưu lại.
31. Database lưu khoản phí đã cập nhật.
32. `PaymentTransactionService` chuyển trạng thái giao dịch sang `PAID` bằng phương thức `saveAndFlush()` của `PaymentTransactionRepository`, rồi ghi sự kiện lịch sử `STATUS_CHANGED` bằng phương thức `save()` của `PaymentTransactionEventRepository` (nhánh E5/E6: nếu số tiền không đủ, khoản phí đã hủy, hoặc giao dịch không còn gắn khoản phí nào, giao dịch chuyển `ANOMALY` thay vì `PAID`, kèm ghi chú nguyên nhân, và khoản phí vẫn giữ **Chưa thanh toán**).
33. `PayosWebhookController` trả `200 OK` cho PayOS để xác nhận đã xử lý, PayOS ngừng gửi lại webhook này.
34. Trong lúc hộp thoại QR đang mở, cứ mỗi 15 giây (hoặc khi Gia sư bấm **Làm mới**), Frontend gọi phương thức `getTransactions()` của `PaymentController`.
35. `PaymentController` gọi phương thức `findForPayment()` của `PaymentTransactionService`.
36. `PaymentTransactionService` kiểm tra khoản phí thuộc đúng gia sư rồi gọi phương thức `findByPaymentId()` của `PaymentTransactionRepository` để truy vấn danh sách giao dịch của khoản phí.
37. Database trả danh sách giao dịch, kèm trạng thái mới nhất của giao dịch đang theo dõi.
38. `PaymentTransactionService` trả kết quả cho `PaymentController`; `PaymentController` trả về Frontend.
39. Frontend đối chiếu trạng thái giao dịch đang theo dõi: nếu vẫn `PENDING` thì tiếp tục vòng lặp; nếu đã chuyển sang trạng thái khác (`PAID`, `CANCELLED`, `FAILED`, `EXPIRED`, `ANOMALY`...) thì dừng vòng lặp, hiển thị kết quả tương ứng và tải lại chi tiết khoản phí.

## 5. SD5 — Gia sư soạn quiz với Trợ lý AI
Mô tả:

1. Gia sư mở màn hình soạn quiz, nhập yêu cầu cho Trợ lý AI (chủ đề, trình độ, kỹ năng cần ôn tập cho học sinh).
2. Frontend gửi yêu cầu trò chuyện AI tới phương thức `aiChatQuiz()` của `QuizController`, kèm các câu hỏi đang có trên màn hình soạn quiz (nếu có) và lịch sử hội thoại của các lượt trước đó trong cùng phiên soạn quiz (tối đa 10 tin gần nhất; lượt đầu tiên thì lịch sử rỗng).
3. `QuizController` gọi phương thức `aiChatQuiz()` của `AiQuizService`.
4. `AiQuizService` kiểm tra bài giảng có thuộc lớp của gia sư.
5. Database trả kết quả bài giảng thuộc gia sư.
6. `AiQuizService` lấy hồ sơ và thống kê kỹ năng của học sinh trong lớp (ẩn danh: chỉ dùng mã số học sinh, không kèm tên hay số điện thoại).
7. Database trả dữ liệu hồ sơ kỹ năng.
8. `AiQuizService` lấy danh mục kỹ năng đang dùng của lớp.
9. Database trả danh mục kỹ năng.
10. `AiQuizService` gọi `AiClient.quizChat()` gửi ngữ cảnh và yêu cầu sang AI Service.
11. AI Service gọi mô hình ngôn ngữ (LLM) để sinh nội dung câu hỏi.
12. LLM trả về nội dung đề xuất.
13. AI Service trả kết quả cho `AiClient`.
14. `AiClient` trả kết quả cho `AiQuizService`.
15. `AiQuizService` chuyển đổi kết quả thành danh sách câu hỏi đề xuất kèm vị trí chèn.
16. `AiQuizService` trả nội dung đề xuất cho `QuizController`.
17. `QuizController` trả kết quả đề xuất về Frontend.
18. Frontend hiển thị nội dung AI đề xuất và lưu tin nhắn của hai bên vào lịch sử hội thoại trên màn hình; gia sư xem xét, giữ nguyên, chỉnh sửa hoặc loại bỏ từng câu trước khi lưu vào quiz.
19. Ở bước 16 của luồng trên, `AiQuizService` nhận từ AI Service kết quả có `skillAction = PROPOSE_NEW` kèm `proposedSkill` (tên, mô tả); theo đúng hợp đồng prompt, AI **không soạn câu hỏi** ở lượt này (`draftQuestions` rỗng) — kỹ năng chưa tồn tại nên chưa có gì để gắn câu hỏi vào.
20. `QuizController` trả về Frontend nội dung đề xuất kỹ năng cùng `skillAction = PROPOSE_NEW`.
21. Frontend hiển thị thẻ đề xuất kỹ năng mới trong khung chat (tên, mô tả) kèm hai lựa chọn **Thêm kỹ năng** và **Bỏ qua**.
22. Gia sư bấm **Thêm kỹ năng**.
23. Frontend gửi yêu cầu tạo kỹ năng riêng của lớp tới phương thức `createClassSkill()` của `QuizController`.
24. `QuizController` gọi phương thức `createClassSkill()` của `QuizService`.
25. `QuizService` kiểm tra lớp có thuộc gia sư.
26. Database trả kết quả lớp thuộc gia sư.
27. `QuizService` lưu kỹ năng mới vào danh mục kỹ năng của lớp.
28. Database trả về mã kỹ năng vừa tạo.
29. `QuizService` trả thông tin kỹ năng vừa tạo cho `QuizController`.
30. `QuizController` trả kết quả tạo kỹ năng thành công về Frontend.
31. Frontend thêm kỹ năng mới vào danh sách kỹ năng của lớp.
32. Frontend tự động gửi tiếp một yêu cầu ngầm (không hiện thành tin nhắn của gia sư) nhắc Trợ lý AI soạn câu hỏi theo đúng yêu cầu ban đầu — yêu cầu này lặp lại luồng "Soạn quiz với Trợ lý AI" ở trên (bước 2–18), lần này danh mục kỹ năng của lớp đã có kỹ năng mới nên AI gắn đúng mã kỹ năng thật cho từng câu thay vì bỏ trống hoặc đoán; gia sư vẫn kiểm tra lại các câu được soạn trước khi lưu vào quiz.
33. Gia sư bấm **Bỏ qua**.
34. Frontend đánh dấu đề xuất là đã bỏ qua trên giao diện, **không** gọi API tạo kỹ năng và **không** gửi ngay một yêu cầu tới Trợ lý AI. Frontend chỉ thêm vào lịch sử hội thoại (phía client) một tin nhắn ẩn (không hiển thị bong bóng chat) ghi nhận rằng gia sư đã từ chối tạo kỹ năng này.
35. Ở lượt chat kế tiếp mà gia sư chủ động gửi, Frontend gửi kèm tin nhắn ẩn đó trong lịch sử hội thoại (bước 2) để Trợ lý AI biết đề xuất kỹ năng trước đó đã bị từ chối, tránh đề xuất lại đúng kỹ năng này.