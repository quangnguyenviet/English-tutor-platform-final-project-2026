## 2.4. Biểu đồ lớp

### 2.4.1. Trích rút lớp thực thể

Các lớp thực thể được trích rút từ mô tả nghiệp vụ ở mục 2.1. Tên lớp và thuộc tính đặt bằng tiếng Anh, khớp tên bảng và cột trong cơ sở dữ liệu (cột dạng `snake_case` đổi sang `camelCase`) để pha thiết kế và cơ sở dữ liệu dùng tiếp mà không phải đổi tên. Lớp "lớp học" đặt tên `TutoringClass` vì `Class` trùng từ khóa của Java. Ở pha phân tích, các lớp chưa có định danh, kiểu dữ liệu và phương thức. Bảng 2.22 liệt kê các lớp thực thể cùng thuộc tính nghiệp vụ tiêu biểu.

*Bảng 2.22. Các lớp thực thể pha phân tích*

| Lớp | Thuộc tính | Mô tả |
|---|---|---|
| User | username, password, fullName, email, phone, dateOfBirth, gender, avatarUrl, role, status, mustChangePassword | Tài khoản đăng nhập và thông tin chung của mọi người dùng; `role` phân biệt vai trò |
| Employee (kế thừa User) | employeeCode, hiredDate | Nhân sự của trung tâm: nhân viên hỗ trợ, kế toán, quản trị viên |
| Tutor (kế thừa User) | address, hometown, university, major, educationStatus, bio, videoUrl, profileStatus, rejectionReason, submittedAt, reviewedAt, openToTeaching, bankAccountName, bankName, bankAccountNumber, storageTierExpiresAt | Hồ sơ gia sư và trạng thái duyệt; tài khoản ngân hàng dùng khi trung tâm chuyển tiền công hoặc hoàn phí |
| Student (kế thừa User) | school, grade, learningGoal, elo | Học sinh; `elo` là điểm trình độ dùng để trò chơi hóa kết quả luyện tập |
| Parent | fullName, phone, email, purpose, province, district, ward, address | Phụ huynh; có thể chưa có tài khoản đăng nhập |
| TutorCredential | credentialType, title, score, description, issuedAt, fileUrl, verified, verifiedAt | Bằng cấp, chứng chỉ, thành tích gia sư khai, kèm tệp minh chứng |
| TutorSpecialty | specialty, gradeLevel, verified, verifiedAt | Chuyên môn giảng dạy theo cấp học |
| TutorExperience | role, organization, period | Kinh nghiệm giảng dạy trước đây của gia sư |
| TutorPrice | teachingMode, pricePerSession, program | Học phí mỗi buổi gia sư đề nghị theo hình thức và chương trình |
| TutorServiceArea | province, district | Khu vực gia sư nhận dạy offline |
| TutorAvailability | dayOfWeek, timeSlot | Khung giờ rảnh trong tuần của gia sư |
| StorageTier | code, name, quotaBytes, isDefault, isPaid | Gói dung lượng lưu trữ tài liệu |
| TutorStorageSubscription | durationMonths, grantedAt, expiresAt | Một lần cấp gói lưu trữ cho gia sư, có thời hạn |
| ClassRequest | source, purpose, classRequirement, teachingMode, pricePerSession, sessionsPerWeek, sessionDurationMinutes, durationType, preferredSchedule, tutorRequirement, genderRequirement, feePercentage, studentName, studentGrade, contactName, contactPhone, province, district, address, status, cancelReason, assignedAt | Đơn lớp cần gia sư; `source` phân biệt tin phụ huynh đăng, đơn nhân viên hỗ trợ tạo và yêu cầu tư vấn |
| ClassApplication | message, status, appliedAt | Lượt ứng tuyển của gia sư vào một đơn lớp cần gia sư |
| ChatRoom | roomType, rocketRoomId, status, lastMessageAt, assignedAt, disabledAt, disabledReason | Phòng trao đổi giữa phụ huynh và gia sư; nội dung tin nhắn lưu ở Rocket.Chat |
| Contract | version, createdBy, studentName, studentGrade, studentLearningGoal, classType, feePercentage, pricePerSession, startDate, trialDate, trialTimeFrom, trialTimeTo, classMode, learningAddress, note, status, rejectionReason, tutorConfirmedAt, parentConfirmedAt, expiresAt, decidedAt, policyVersion, policySnapshot | Hợp đồng lớp học; `createdBy` cho biết gia sư hay nhân viên hỗ trợ lập, hai mốc xác nhận ghi việc xác nhận của từng bên |
| ContractScheduleSlot | dayOfWeek, startTime, endTime | Một buổi học hằng tuần trong hợp đồng |
| ContractPolicyVersion | version, content, note | Một phiên bản chính sách hợp đồng do quản trị viên tạo; hợp đồng lưu lại số phiên bản và nội dung tại lúc lập |
| TutoringClass | className, classType, status, teachingMode, pricePerSession, sessionsPerWeek, feePercentage, activeFrom, endDate, trialDate, trialStartTime, trialEndTime, trialMeetingUrl, trialLocation | Lớp học giữa một gia sư và một học sinh, từ dạy thử đến khi kết thúc |
| ClassSchedule | dayOfWeek, startTime, endTime, validFrom, validTo | Lịch học cố định hằng tuần, có thời gian hiệu lực |
| ScheduleException | exceptionDate, exceptionType, newDate, newStartTime, newEndTime, reason | Buổi nghỉ hoặc dời lịch so với lịch cố định |
| TrialReport | outcome, note, createdAt | Kết quả dạy thử gia sư báo cáo |
| TrialReportTask | status, resolution, resolvedAt | Việc nhân viên hỗ trợ xử lý lớp dạy thử thất bại |
| Lesson | title, status | Bài giảng của lớp |
| LessonMaterial | fileName, fileUrl, fileType, fileSize | Tệp tài liệu đính kèm bài giảng |
| TeachingLog | logDate, startTime, endTime, knowledge, homework | Nhật ký một buổi dạy |
| ClassSkill | name, description, status | Kỹ năng gia sư đặt cho lớp, dùng để phân loại câu hỏi |
| Quiz | title, status, source, totalQuestions, deadline | Bài quiz của bài giảng; `source` là nguồn câu hỏi |
| QuizQuestion | questionNumber, questionText, optionA, optionB, optionC, optionD, correctAnswer, explanation, cefrLevel | Câu hỏi trắc nghiệm bốn lựa chọn, có cấp CEFR |
| QuizAttempt | startedAt, completedAt, status, correctCount, totalQuestions, eloChange | Một lượt làm quiz của học sinh |
| QuizAnswer | selectedAnswer, isCorrect, eloBefore, eloAfter, answeredAt | Câu trả lời trong một lượt làm, ghi điểm Elo trước và sau |
| ReviewDeck | name, isDefault | Bộ thẻ ôn tập của học sinh |
| ReviewCard | questionText, correctAnswer, explanation, cefrLevel, nextReview, reviewCount, lastRating, reviewIntervalSeconds, easinessFactor, repetitions, lapses | Thẻ ôn chép nội dung câu hỏi; các thuộc tính cuối là tham số lịch ôn SM-2 |
| SpacedRepetitionReview | selectedAnswer, isCorrect, rating, answeredAt, nextReview, intervalSeconds | Một lượt ôn thẻ |
| Payment | payerType, feePercentage, amount, paymentMethod, status, dueDate, paidAt | Khoản thu của lớp: phí nhận lớp gia sư nộp, hoặc học phí tháng đầu phụ huynh đóng |
| PaymentTransaction | provider, providerOrderCode, requestedAmount, receivedAmount, payerAccount, status, qrCode, anomalyNote, paidAt, expiresAt | Một lần thanh toán qua PayOS |
| PaymentTransactionEvent | previousStatus, newStatus, eventType, providerEventId, idempotencyKey, createdAt | Sự kiện đổi trạng thái của giao dịch, chỉ thêm không sửa |
| PlatformFeePolicy | classType, feePercentage, effectiveFrom, active | Tỷ lệ phí nhận lớp theo loại lớp, có ngày hiệu lực |
| Complaint | complainantName, complainantPhone, complainantRole, desiredOutcome, complaintContent, caseType, sessionsTaught, requestOutcome, status, resolution, rejectReason, resolvedAt | Đơn khiếu nại hủy lớp hoặc ghép lại gia sư |
| ComplaintAttachment | fileUrl, fileName | Tệp minh chứng của đơn khiếu nại |
| Disbursement | type, amount, paidAmount, dueDate, recipientName, bankName, bankAccountNumber, status, rejectReason, proofUrl, processedAt | Khoản tiền trung tâm phải chuyển: hoàn phụ huynh, hoàn phí gia sư, tiền công gia sư, hoàn giao dịch bất thường |
| AbnormalTransaction | requesterRole, requesterName, requesterPhone, amount, reason, recipientName, bankName, bankAccountNumber, status, verifyProofUrl, rejectReason, verifiedAt | Đơn giao dịch bất thường cần trung tâm hoàn tiền |

### 2.4.2. Biểu đồ lớp pha phân tích

Biểu đồ lớp pha phân tích được vẽ theo từng module nghiệp vụ (Hình 2.16 đến Hình 2.20). Mỗi hình gồm các lớp thực thể của module, cùng lớp của module khác mà nó tham chiếu.

![Biểu đồ lớp pha phân tích module Tài khoản](<Class_Diagram/CD-PT-1_Tai_khoan.png>)

*Hình 2.16. Biểu đồ lớp pha phân tích module Tài khoản*

![Biểu đồ lớp pha phân tích module Yêu cầu lớp và lớp học](<Class_Diagram/CD-PT-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.17. Biểu đồ lớp pha phân tích module Yêu cầu lớp và lớp học*

![Biểu đồ lớp pha phân tích module Nhắn tin và hợp đồng lớp học](<Class_Diagram/CD-PT-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.18. Biểu đồ lớp pha phân tích module Nhắn tin và hợp đồng lớp học*

![Biểu đồ lớp pha phân tích module Học tập, quiz và ôn tập](<Class_Diagram/CD-PT-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.19. Biểu đồ lớp pha phân tích module Học tập, quiz và ôn tập*

![Biểu đồ lớp pha phân tích module Thanh toán và khiếu nại](<Class_Diagram/CD-PT-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.20. Biểu đồ lớp pha phân tích module Thanh toán và khiếu nại*

### 2.4.3. Biểu đồ lớp pha thiết kế

Ở pha thiết kế, mỗi module được bổ sung định danh, kiểu dữ liệu, phương thức và các lớp giao diện, điều khiển (Hình 2.21 đến Hình 2.25). Riêng lớp `Disbursement` của pha phân tích có tên trong mã là `Refund`, ánh xạ tới bảng `disbursements`.

![Biểu đồ lớp pha thiết kế module Tài khoản](<Class_Diagram/CD-TK-1_Tai_khoan.png>)

*Hình 2.21. Biểu đồ lớp pha thiết kế module Tài khoản*

![Biểu đồ lớp pha thiết kế module Yêu cầu lớp và lớp học](<Class_Diagram/CD-TK-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.22. Biểu đồ lớp pha thiết kế module Yêu cầu lớp và lớp học*

![Biểu đồ lớp pha thiết kế module Nhắn tin và hợp đồng lớp học](<Class_Diagram/CD-TK-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.23. Biểu đồ lớp pha thiết kế module Nhắn tin và hợp đồng lớp học*

![Biểu đồ lớp pha thiết kế module Học tập, quiz và ôn tập](<Class_Diagram/CD-TK-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.24. Biểu đồ lớp pha thiết kế module Học tập, quiz và ôn tập*

![Biểu đồ lớp pha thiết kế module Thanh toán và khiếu nại](<Class_Diagram/CD-TK-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.25. Biểu đồ lớp pha thiết kế module Thanh toán và khiếu nại*

