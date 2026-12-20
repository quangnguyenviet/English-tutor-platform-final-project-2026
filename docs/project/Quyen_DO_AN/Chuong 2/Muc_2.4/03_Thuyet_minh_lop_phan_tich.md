# THUYẾT MINH BIỂU ĐỒ LỚP THỰC THỂ PHA PHÂN TÍCH

*Viết theo skill `viet-thuyet-minh-class` (mục A). Tên lớp, thuộc tính, quan hệ chép từ `So_Do/02_lop_phan_tich.vpd` (sinh bởi `So_Do/_nguon/gen_class.py`). Mô tả hệ thống đầu vào: `01_Mo_ta_he_thong.md`.*

Quy ước: tên lớp và thuộc tính đặt theo tiếng Anh, khớp tên bảng/cột trong mã nguồn (cột `snake_case` đổi sang `camelCase`) để pha thiết kế và CSDL nối tiếp không phải đổi tên. Lớp "lớp học" đặt là `TutoringClass` vì `Class` trùng từ khóa Java. Pha phân tích chưa có `id`, chưa có kiểu dữ liệu và chưa có phương thức.

---

## 1. Mô tả hệ thống trong một đoạn văn

Trung tâm gia sư dùng hệ thống để quản lý **người dùng** gồm **nhân viên** (nhân viên hỗ trợ, kế toán, quản trị viên), **gia sư** và **học sinh**; **phụ huynh** có thể có tài khoản hoặc chỉ là thông tin liên hệ. Gia sư lập **hồ sơ** gồm **chứng chỉ**, **chuyên môn**, **bảng giá**, **khu vực dạy**, **lịch rảnh** và dùng một **gói lưu trữ** theo các **thuê bao**. Phụ huynh có nhu cầu thì trung tâm tạo, hoặc phụ huynh tự đăng, một **lớp cần gia sư**; gia sư gửi **ứng tuyển**. Phụ huynh và gia sư trao đổi trong **phòng chat**, gia sư gửi **đề xuất lớp học** kèm các **khung lịch**. Khi được đồng ý, hệ thống tạo **lớp học** giữa gia sư và học sinh, có **lịch học cố định** và các **ngoại lệ lịch**, **báo cáo dạy thử**, **việc xử lý dạy thử thất bại**, **bài giảng** với **tài liệu**, **nhật ký buổi học**. Mỗi bài giảng có **quiz** gồm **câu hỏi** gắn **kỹ năng**; học sinh tạo **lượt làm quiz** và **câu trả lời**; câu sai thành **thẻ ôn tập** trong **bộ thẻ**, mỗi lần ôn là một **lượt ôn tập**. Lớp học sinh ra **khoản phí nhận lớp** được trả qua **giao dịch thanh toán** PayOS, mỗi giao dịch có các **sự kiện**; tỷ lệ phí theo **cấu hình phí**. Nhân viên hỗ trợ lập **khiếu nại** kèm **tệp minh chứng**, có thể dẫn tới **hoàn tiền**. Trang web còn có **thông báo**, **nhật ký hoạt động** và tích hợp **PayOS**, **Rocket.Chat**, **dịch vụ AI**.

## 2. Trích danh từ

| Nhóm | Danh từ |
|---|---|
| Người | người dùng, nhân viên, nhân viên hỗ trợ, kế toán, quản trị viên, gia sư, học sinh, phụ huynh, khách |
| Vật | tài liệu, tệp minh chứng, mã QR, phòng chat, gói lưu trữ |
| Thông tin | hồ sơ, chứng chỉ, chuyên môn, bảng giá, khu vực dạy, lịch rảnh, thuê bao, lớp cần gia sư, tin đăng, ứng tuyển, tin nhắn, đề xuất lớp học, khung lịch, lớp học, lịch học cố định, ngoại lệ lịch, báo cáo dạy thử, việc xử lý dạy thử thất bại, bài giảng, nhật ký buổi học, quiz, câu hỏi, kỹ năng, điểm Elo, lượt làm quiz, câu trả lời, bộ thẻ, thẻ ôn tập, lượt ôn tập, khoản phí nhận lớp, tỷ lệ phí, giao dịch thanh toán, sự kiện giao dịch, cấu hình phí, khiếu nại, hoàn tiền, thông báo, nhật ký hoạt động, hệ thống, trang web, PayOS, Rocket.Chat, dịch vụ AI |

## 3. Đánh giá từng danh từ

**Thành lớp**
- Người dùng → lớp `User`: thông tin đăng nhập và thông tin chung của mọi tài khoản.
- Nhân viên → lớp `Employee`: kế thừa `User`, có thêm mã nhân viên, ngày vào làm.
- Nhân viên hỗ trợ, kế toán, quản trị viên → không thành lớp riêng: không có thuộc tính riêng, phân biệt bằng thuộc tính `role` của `User`.
- Gia sư → lớp `Tutor`: kế thừa `User`, có thêm thông tin hồ sơ (trường, kinh nghiệm, trạng thái hồ sơ...).
- Học sinh → lớp `Student`: kế thừa `User`, có thêm trường, lớp, mục tiêu học tập, điểm Elo.
- Phụ huynh → lớp `Parent`: **không** kế thừa `User` vì phụ huynh có thể chưa có tài khoản (nhân viên hỗ trợ tạo hồ sơ khi phụ huynh liên hệ trực tiếp); thay vào đó `Parent` kết hợp với tối đa một `User`.
- Chứng chỉ → `TutorCredential`; chuyên môn → `TutorSpecialty`; bảng giá → `TutorPrice`; khu vực dạy → `TutorServiceArea`; lịch rảnh → `TutorAvailability`: mỗi gia sư có nhiều giá trị nên tách lớp riêng thay vì làm thuộc tính.
- Gói lưu trữ → `StorageTier`; thuê bao → `TutorStorageSubscription`.
- Lớp cần gia sư, tin đăng → một lớp `ClassRequest`: tin đăng của phụ huynh và yêu cầu tư vấn đều là lớp cần gia sư, phân biệt bằng thuộc tính `source`.
- Ứng tuyển → `ClassApplication`; phòng chat → `ChatRoom`; hợp đồng dạy thử → `Contract`; khung lịch → `ContractScheduleSlot`.
- Lớp học → `TutoringClass`; lịch học cố định → `ClassSchedule`; ngoại lệ lịch → `ScheduleException`; báo cáo dạy thử → `TrialReport`; việc xử lý dạy thử thất bại → `TrialReportTask`.
- Bài giảng → `Lesson`; tài liệu → `LessonMaterial`; nhật ký buổi học → `TeachingLog`.
- Quiz → `Quiz`; câu hỏi → `QuizQuestion`; kỹ năng → `Skill`; lượt làm quiz → `QuizAttempt`; câu trả lời → `QuizAnswer`.
- Bộ thẻ → `ReviewDeck`; thẻ ôn tập → `ReviewCard`; lượt ôn tập → `SpacedRepetitionReview`.
- Khoản phí nhận lớp → `Payment`; giao dịch thanh toán → `PaymentTransaction`; sự kiện giao dịch → `PaymentTransactionEvent`; cấu hình phí → `PlatformFeePolicy`.
- Khiếu nại → `Complaint`; tệp minh chứng → `ComplaintAttachment`; hoàn tiền → `Refund`.

**Thành thuộc tính**
- Hồ sơ → các thuộc tính của `Tutor` và các lớp hồ sơ con.
- Điểm Elo → `Student.elo`. Tỷ lệ phí → `ClassRequest.feePercentage`, `TutoringClass.feePercentage`, `Payment.feePercentage`, `PlatformFeePolicy.feePercentage`.
- Mã QR → `PaymentTransaction.qrCode`, `checkoutUrl`.

**Loại**
- Khách → loại: không lưu thông tin, chỉ là actor.
- Hệ thống, trang web → loại vì quá chung.
- PayOS, Rocket.Chat, dịch vụ AI → loại: hệ thống ngoài. Mã phía ngoài được giữ làm thuộc tính (`ChatRoom.rocketRoomId`, `PaymentTransaction.providerOrderCode`).
- Tin nhắn → loại: nội dung chat lưu ở Rocket.Chat, hệ thống chỉ lưu phòng và đề xuất.
- Thông báo, nhật ký hoạt động → loại khỏi biểu đồ lớp thực thể: là dữ liệu kỹ thuật ghi kèm mọi nghiệp vụ, không có chức năng quản lý riêng. Chúng vẫn có bảng trong CSDL (xem `05_Thuyet_minh_CSDL.md`).

Kết quả có **40 lớp thực thể**.

## 4. Quan hệ số lượng

- `User` – `Parent` là 1-1 (cả hai phía tùy chọn) → giữ hai lớp vì phụ huynh có thể chưa có tài khoản.
- `Parent` – `Student` là 1-n.
- `Tutor` – `TutorCredential`, `TutorSpecialty`, `TutorPrice`, `TutorServiceArea`, `TutorAvailability` đều là 1-n.
- `TutorCredential` – `TutorSpecialty` là 1-n (một chuyên môn được chứng minh bởi tối đa một chứng chỉ).
- `StorageTier` – `Tutor` là 1-n (gói hiện hành).
- `Tutor` – `StorageTier` theo lịch sử là **n-n** → đề xuất lớp `TutorStorageSubscription`, mỗi đối tượng là một lần cấp gói cho một gia sư, có thời hạn. Quan hệ trở thành `Tutor` – `TutorStorageSubscription` 1-n và `StorageTier` – `TutorStorageSubscription` 1-n.
- `Employee` – `Tutor` là 1-n (người duyệt hồ sơ).
- `Parent` – `ClassRequest` là 1-n, phía phụ huynh tùy chọn (yêu cầu tư vấn chưa gắn phụ huynh). `Student` – `ClassRequest` là 1-n tùy chọn. `Employee` – `ClassRequest` là 1-n (người phụ trách).
- `ClassRequest` – `Tutor` là **n-n** (một lớp nhiều gia sư ứng tuyển, một gia sư ứng tuyển nhiều lớp) → đề xuất lớp `ClassApplication`.
- `Parent` – `ChatRoom`, `Tutor` – `ChatRoom` là 1-n. `ClassApplication` – `ChatRoom` là 1-1 tùy chọn (phòng chat trực tiếp không gắn ứng tuyển). `Employee` – `ChatRoom` là 1-n (nhân viên phụ trách).
- `ChatRoom` – `Contract` là 1-n; `Contract` – `ContractScheduleSlot` là 1-n.
- `Tutor` – `Student` là **n-n** (gia sư dạy nhiều học sinh, học sinh học nhiều gia sư) → lớp `TutoringClass` nối một gia sư với một học sinh. Quan hệ trở thành `Tutor` – `TutoringClass` 1-n và `Student` – `TutoringClass` 1-n.
- `ClassRequest` – `TutoringClass` là 1-n (sau mỗi lần ghép lại sinh lớp học mới); `Contract` – `TutoringClass` là 1-1 tùy chọn. Lớp học luôn được tạo qua việc phụ huynh đồng ý một hợp đồng (`Contract`); liên kết tới `ClassRequest` chỉ gắn thêm khi hợp đồng đó phát sinh từ một đơn ứng tuyển cho tin đăng tìm gia sư, dùng để truy vết nguồn gốc chứ không phải một đường tạo lớp riêng.
- `TutoringClass` – `ClassSchedule`, `Lesson`, `TeachingLog`, `Payment`, `Complaint` là 1-n. `ClassSchedule` – `ScheduleException` là 1-n.
- `TutoringClass` – `TrialReport` là 1-1 tùy chọn; `TrialReport` – `TrialReportTask` là 1-1 tùy chọn; `Employee` – `TrialReportTask` là 1-n.
- `Lesson` – `LessonMaterial`, `Lesson` – `Quiz`, `Quiz` – `QuizQuestion`, `Skill` – `QuizQuestion` là 1-n.
- `Quiz` – `Student` là **n-n** (học sinh làm nhiều quiz, mỗi quiz làm nhiều lượt) → lớp `QuizAttempt`, mỗi đối tượng là một lượt làm.
- `QuizAttempt` – `QuizQuestion` là **n-n** → lớp `QuizAnswer` nối một lượt làm với một câu hỏi.
- `Student` – `ReviewDeck`, `ReviewDeck` – `ReviewCard`, `ReviewCard` – `SpacedRepetitionReview` là 1-n.
- `Payment` – `PaymentTransaction` là 1-n, phía khoản phí tùy chọn (giao dịch mồ côi); `PaymentTransaction` – `PaymentTransactionEvent` là 1-n.
- `Employee` – `PlatformFeePolicy` là 1-n (người tạo cấu hình).
- `ClassRequest` – `Complaint`, `Employee` – `Complaint` (người tiếp nhận), `Complaint` – `ComplaintAttachment`, `Payment` – `Refund`, `Complaint` – `Refund` là 1-n (một khiếu nại có thể có yêu cầu hoàn tiền bị từ chối rồi lập yêu cầu mới; quy tắc "tối đa một yêu cầu còn hiệu lực" là ràng buộc của CSDL, không phải bản số).

Không còn quan hệ n-n nào chưa tách.

## 5. Quan hệ đối tượng

- **Kế thừa**: `Employee`, `Tutor`, `Student` là người dùng chuyên biệt hóa → kế thừa `User`.
- **Hợp thành** (bộ phận không tồn tại khi mất toàn thể):
  - Chứng chỉ, chuyên môn, bảng giá, khu vực dạy, lịch rảnh là thành phần hồ sơ của `Tutor`.
  - Hợp đồng dạy thử là thành phần của `ChatRoom`; khung lịch là thành phần của `Contract`.
  - Lịch học cố định, bài giảng, nhật ký buổi học là thành phần của `TutoringClass`; ngoại lệ lịch là thành phần của `ClassSchedule`.
  - Tài liệu và quiz là thành phần của `Lesson`; câu hỏi là thành phần của `Quiz`.
  - Thẻ ôn tập là thành phần của `ReviewDeck`.
  - Sự kiện giao dịch là thành phần của `PaymentTransaction`; tệp minh chứng là thành phần của `Complaint`.
- **Lớp liên kết**:
  - Lớp cần gia sư và gia sư liên kết tạo ra một ứng tuyển duy nhất (mỗi cặp chỉ ứng tuyển một lần) → `ClassApplication` là lớp liên kết của `ClassRequest` – `Tutor`.
  - Lượt làm và câu hỏi liên kết tạo ra một câu trả lời duy nhất (mỗi câu chỉ trả lời một lần trong một lượt) → `QuizAnswer` là lớp liên kết của `QuizAttempt` – `QuizQuestion`.
  - `QuizAttempt`, `TutoringClass`, `TutorStorageSubscription` **không** vẽ là lớp liên kết vì một cặp đối tượng có thể sinh nhiều đối tượng (nhiều lượt làm cùng quiz, nhiều lớp giữa cùng gia sư – học sinh, nhiều lần cấp cùng gói); chúng là lớp trung gian nối hai quan hệ 1-n.
- **Kết hợp**: các quan hệ còn lại (người phụ trách, người duyệt, phụ huynh của lớp cần gia sư, lớp học của khoản phí...) là kết hợp; sang pha thiết kế sẽ chuyển thành kết tập.

Lược bớt có chủ đích: hợp đồng dạy thử có tham chiếu tùy chọn tới học sinh đã có tài khoản và tới gia sư, nhưng gia sư suy ra được qua phòng chat và học sinh được ghi lại bằng thông tin học sinh trong hợp đồng, nên biểu đồ không vẽ hai đường này. CSDL vẫn giữ hai khóa ngoại (`contracts.tutor_id`, `student_id`).

## 6. Biểu đồ

Do có 40 lớp, biểu đồ được trình bày thành sáu hình:

- *Hình 2.x: Biểu đồ lớp thực thể pha phân tích – toàn hệ thống* (chỉ tên lớp và quan hệ, để thấy liên kết giữa các nhóm).
- *Hình 2.x: … – 1. Tài khoản và hồ sơ gia sư* (12 lớp).
- *Hình 2.x: … – 2. Ghép lớp và nhắn tin* (10 lớp).
- *Hình 2.x: … – 3. Lớp học, dạy thử và bài giảng* (11 lớp).
- *Hình 2.x: … – 4. Quiz, trợ lý AI và ôn tập* (10 lớp).
- *Hình 2.x: … – 5. Thanh toán phí nhận lớp và khiếu nại* (10 lớp).

Một lớp có thể xuất hiện ở nhiều hình (ví dụ `TutoringClass`, `Employee`), các quan hệ của nó trong mỗi hình giống hệt hình toàn hệ thống. Kết quả thu được biểu đồ lớp thực thể pha phân tích như các hình trên.

### Thuộc tính các lớp (pha phân tích)

| Lớp | Thuộc tính |
|---|---|
| User | username, password, fullName, email, phone, dateOfBirth, gender, avatarUrl, role, status, mustChangePassword |
| Employee (kế thừa User) | employeeCode, hiredDate |
| Tutor (kế thừa User) | address, hometown, university, educationStatus, experienceYears, bio, videoUrl, profileStatus, rejectionReason, submittedAt, reviewedAt, openToTeaching, storageTierExpiresAt |
| Student (kế thừa User) | school, grade, learningGoal, elo, autoReviewWrong |
| Parent | fullName, phone, email, purpose, province, district, ward, address |
| TutorCredential | credentialType, title, score, description, issuedAt, fileUrl, verified, verifiedAt |
| TutorSpecialty | specialty, gradeLevel, verified, verifiedAt |
| TutorPrice | teachingMode, pricePerSession, program |
| TutorServiceArea | province, district |
| TutorAvailability | dayOfWeek, timeSlot |
| StorageTier | code, name, quotaBytes, isDefault, isPaid |
| TutorStorageSubscription | durationMonths, grantedAt, expiresAt |
| ClassRequest | source, purpose, classRequirement, teachingMode, pricePerSession, sessionsPerWeek, durationType, preferredSchedule, tutorRequirement, genderRequirement, feePercentage, studentName, studentGrade, contactName, contactPhone, province, district, address, status, cancelReason |
| ClassApplication | message, status, appliedAt |
| ChatRoom | roomType, rocketRoomId, status, lastMessageAt, assignedAt, disabledAt, disabledReason |
| Contract | version, studentName, studentGrade, classType, feePercentage, pricePerSession, startDate, trialDate, trialTimeFrom, trialTimeTo, classMode, learningAddress, status, rejectionReason, expiresAt |
| ContractScheduleSlot | dayOfWeek, startTime, endTime |
| TutoringClass | className, classType, status, teachingMode, pricePerSession, sessionsPerWeek, feePercentage, activeFrom, endDate, trialDate, trialStartTime, trialEndTime, trialMeetingUrl, trialLocation |
| ClassSchedule | dayOfWeek, startTime, endTime, validFrom, validTo |
| ScheduleException | exceptionDate, exceptionType, newDate, newStartTime, newEndTime, reason |
| TrialReport | outcome, note, createdAt |
| TrialReportTask | status, resolution, resolvedAt |
| Lesson | title, status |
| TeachingLog | logDate, startTime, endTime, knowledge, homework |
| LessonMaterial | fileName, fileUrl, fileType, fileSize |
| Quiz | title, status, source, totalQuestions |
| QuizQuestion | questionNumber, questionText, optionA, optionB, optionC, optionD, correctAnswer, explanation, cefrLevel |
| Skill | skillCode, skillName, category, description |
| QuizAttempt | startedAt, completedAt, status, correctCount, totalQuestions, eloChange |
| QuizAnswer | selectedAnswer, isCorrect, eloBefore, eloAfter, answeredAt |
| ReviewDeck | name, isDefault |
| ReviewCard | questionText, correctAnswer, explanation, cefrLevel, nextReview, reviewCount, lastRating, reviewIntervalSeconds |
| SpacedRepetitionReview | selectedAnswer, isCorrect, rating, answeredAt, nextReview, intervalSeconds |
| Payment | payerType, feePercentage, amount, paymentMethod, status, paidAt |
| PaymentTransaction | provider, providerOrderCode, requestedAmount, receivedAmount, payerAccount, status, checkoutUrl, qrCode, anomalyNote, paidAt, expiresAt |
| PaymentTransactionEvent | previousStatus, newStatus, eventType, providerEventId, idempotencyKey, createdAt |
| PlatformFeePolicy | classType, feePercentage, effectiveFrom, active |
| Complaint | complainantName, complainantPhone, complainantRole, complaintType, complaintContent, status, requestOutcome, resolution, resolvedAt |
| ComplaintAttachment | fileUrl, fileName |
| Refund | requestedAmount, approvedAmount, recipientName, bankName, bankAccountNumber, status, rejectReason, proofUrl, processedAt |

Bảng trên chỉ giữ thuộc tính nghiệp vụ tiêu biểu. Một số cột trong CSDL không đưa vào lớp: cột phụ của bản chụp thông tin (`class_requests.student_school`, `ward`...), cột phục vụ tính năng nhỏ (`class_requests.parent_hidden_at`, `quiz_answers.easiness_factor`...), dữ liệu kỹ thuật (`createdAt`, `updatedAt` ở hầu hết bảng, `rawPayload` của giao dịch) hoặc trùng với quan hệ (`quiz_answers.student_id`, `review_cards.student_id`, `schedule_exceptions.class_id` suy ra được qua lớp chứa).
