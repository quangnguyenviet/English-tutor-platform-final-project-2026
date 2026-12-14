# Kế hoạch đồ án / Thesis plan

Trạng thái / Status: nháp / draft (lập ngày 02/12/2026 từ mã nguồn nhánh `dev` tại commit `5ffcee2`)

**Đề tài:** Nền tảng hỗ trợ vận hành và giảng dạy cá nhân hóa cho mô hình gia sư tiếng Anh 1-1 ứng dụng LLM và Spaced Repetition
**Loại đồ án:** xây dựng hệ thống (build thesis). Chuỗi phải giữ: mục tiêu → yêu cầu → thiết kế → cài đặt → kiểm thử → kết quả → kết luận.
**Đầu vào:** mục lục `Mục_Lục_PHD.md`, bản cập nhật 01/12/2026 có PayOS và 12 UC (hiện ở `docs/my_docs/Claude_Do_An/`, chưa thay bản ở `docs/project/Quyen_DO_AN/`); Mở đầu `docs/project/Quyen_DO_AN/Mở_Đầu.md` §2.1; `docs/project/Tai_Lieu_Docs/` (prd, ARCHITECTURE, mo_ta_de_tai).
**Ghi chú:** mục tiêu O1–O6 được viết **sau** khi hệ thống đã xây xong (lấy từ Mở đầu §2.1 và §4). Quyển cần nói rõ điều này. Mọi ngưỡng đo đặt sau khi đã có kết quả phải đánh dấu `post hoc`.

## Chuỗi luận điểm / Claim chain

Trạng thái / State: `have`, `partial`, `missing`. Ghi `post hoc` cho ngưỡng đặt sau khi đo.

| Mục tiêu / Objective | Yêu cầu / Requirement | Artifact | Đánh giá, bằng chứng / Evaluation, evidence | Mục / Section | Trạng thái / State |
|---|---|---|---|---|---|
| **O1.** Số hóa quy trình vận hành từ yêu cầu của phụ huynh đến lớp chính thức, có audit log | R1.1 Hồ sơ gia sư 5 bước, gửi duyệt và duyệt (UC-T01, UC-REC-08) | A1 (`tutor`) | Test `TutorProfileServiceTest`, `AdminTutorServiceTest`, `AdminTutorControllerTest`; kịch bản kiểm thử chức năng 4.4.3 | 2.3.1–2.3.2, 2.6.1–2.6.2, 4.3.2, 4.3.4 | partial: có unit test, chưa có bảng kiểm thử chức năng |
| | R1.2 Đăng tin, ứng tuyển, chọn gia sư (MSG §5, UC-REC-18, UC-T02, UC-REC-03) | A1 (`matching`) | `StaffClassRequestServiceTest`, `TutorClassRequestServiceTest`, `TutorClassRequestQueryRepositoryTest` | 2.3.3–2.3.4, 2.6.3–2.6.4 | partial |
| | R1.3 Dạy thử, báo cáo dạy thử, dạy thử thất bại và ghép lại, chốt lịch cố định (UC-T08, UC-T09b, UC-REC-17, UC-REC-07, UC-T09) | A1 (`classroom`) | `TrialSessionPlannerTest`, `TrialReportServiceTest`, `TrialReportTaskServiceTest`, `TutorClassServiceTest`, `ScheduleConflictCheckerTest` | 2.3.6–2.3.8, 2.4.2, 3.4.2 | partial |
| | R1.4 Máy trạng thái tập trung, chuyển sai trả 409 | A1 | Đọc mã máy trạng thái của 5 đối tượng; test chuyển trạng thái sai | 2.4.2, 3.4.1 | partial: [MISSING: liệt kê lớp máy trạng thái trong code và test 409 tương ứng] |
| | R1.5 Audit log cho thao tác nghiệp vụ | A1 (`audit`) | [MISSING: test hoặc truy vấn mẫu chứng minh audit log được ghi] | 2.7, 3.4 | missing |
| **O2.** Thu phí nhận lớp tự động qua PayOS, tách riêng giao dịch bất thường, lịch sử không xóa | R2.1 Tạo QR, dùng lại QR còn hạn (UC-T03) | A1 (`payment`), A5 | `PaymentTransactionServiceTest`, `PaymentServiceTest`, `FeeCalculatorTest`, `FeePolicyServiceTest` | 2.3.12, 2.6.12, 3.3.4 | partial |
| | R2.2 Webhook có kiểm chữ ký, idempotent, không chuyển ngược trạng thái | A1, A5 | `PayosSignatureVerifierTest`; ràng buộc UNIQUE `payment_transaction_events.idempotency_key` trong V1 | 3.3.4, 3.4.3 | partial: [MISSING: test gửi trùng webhook và webhook đến sai thứ tự] |
| | R2.3 Giao dịch thiếu tiền → `ANOMALY`, không khớp mã đơn → `ORPHAN`, Kế toán/Admin gắn thủ công (nhánh ngoại lệ UC-ACC-03) | A1 | `PaymentTransactionService.handleWebhook` dòng 127–156 | 2.3.12, 2.4.2, 4.3.5 | partial |
| | R2.4 PayOS báo hủy hoặc thất bại thì gia sư tạo lại được QR | A1 | **Hiện chưa đạt**: khoản phí vẫn ở `PENDING`, `persistQr` ném `PAYMENT_PENDING` (dòng 108) | 3.3.6, Kết luận | missing: lỗi đã biết, nhóm quyết sửa hay ghi là hạn chế |
| | R2.5 Thống kê tài chính, xuất Excel | A1 | [MISSING: test hoặc UAT chứng minh số liệu thống kê khớp tổng giao dịch (PRD SM-9)] | 4.3.5 | missing |
| **O3.** Hỗ trợ gia sư soạn quiz bằng LLM theo hồ sơ kỹ năng và CEFR | R3.1 Hai chế độ: chat với trợ lý AI và import JSON từ AI ngoài (UC-T06) | A1 (`quiz`), A2 | `AiQuizServiceTest`, `AiPayloadSerializationTest`, `QuizServiceTest` | 2.3.10, 2.6.10, 3.5.1 | partial |
| | R3.2 Prompt dựng từ hồ sơ kỹ năng, ẩn danh trước khi gửi LLM | A2 (`ai/app/prompt.py`), A1 | `InternalPiiServiceTest`; đọc `prompt.py` | 3.5.2, 3.6.4 | partial: [MISSING: chứng minh dữ liệu gửi LLM không chứa định danh] |
| | R3.3 Đầu ra đúng lược đồ câu hỏi, bị từ chối nếu sai | A2 (`schemas.py`), A1 | Kiểm định Pydantic + backend | 3.5.3 | partial |
| | R3.4 Chất lượng câu hỏi: ngưỡng PRD SM-C2 "gia sư giữ nguyên hoặc sửa nhỏ từ 85%" và SM-4 "đủ đáp án, giải thích, CEFR, thẻ kỹ năng 100%" | A2, A6 | [MISSING: bộ câu hỏi mẫu, người chấm, tiêu chí "sửa nhỏ", số mẫu] [MISSING: cơ sở của ngưỡng 85%] | 4.5.1 | missing |
| | R3.5 Thời gian phản hồi: PRD SM-C3 "dưới 60 giây (cứng), mục tiêu dưới 10 giây"; chi phí mỗi lượt | A2, A6 | [MISSING: log thời gian và token của N lượt gọi thật, model đã dùng] [MISSING: cơ sở ngưỡng 10 giây] | 4.5.2 | missing |
| **O4.** Theo dõi năng lực học sinh: phản hồi tức thì, Elo theo kỹ năng, ôn tập ngắt quãng | R4.1 Làm quiz từng câu, khóa đáp án, hiện giải thích (UC-ST-08) | A1 (`student`), A3 | `StudentPortalQuizServiceTest`; test FE `studentModel.test.js` | 2.3.11, 2.6.11, 4.3.3 | partial |
| | R4.2 Cập nhật Elo sau mỗi câu (K=32, điểm khởi đầu 1000, điểm câu theo CEFR) | A1 (`EloCalculator`, `EloProperties`) | `EloCalculatorTest` | 1.4.3, 3.5.4 | partial: [MISSING: lý do chọn K=32 và bảng điểm CEFR, xem decisions.md] |
| | R4.3 Elo hội tụ về năng lực thật | A6 | [MISSING: kịch bản mô phỏng (số học sinh ảo, phân bố năng lực, số câu), kết quả và cách đo hội tụ] | 4.5.3 | missing |
| | R4.4 Câu sai tự vào thẻ ôn; lịch ôn theo SM-2, điểm chất lượng suy từ đúng sai và thời gian trả lời: đúng lần 1 sau 1 ngày, lần 2 sau 3 ngày, sau đó nhân hệ số dễ, tối đa 60 ngày; sai thì ôn lại ngay (UC-ST-10; cập nhật 13/12/2026 theo `82911c8`) | A1 (`SpacedRepetitionScheduler`) | `SpacedRepetitionSchedulerTest` | 1.4.4, 3.5.5 | have (cơ chế); chưa có đánh giá hiệu quả ghi nhớ, nên đưa vào ngoài phạm vi |
| **O5.** Kết nối phụ huynh với quá trình học: nhắn tin và nhật ký buổi học | R5.1 Nhắn tin, gửi và đồng ý đề xuất lớp trong chat (MSG §7–9) | A1 (`messaging`), A4 | `ChatMessageServiceTest`, `ChatRoomWritableTest`, `ProposalServiceTest`, `RocketChatClientContractTest` | 2.3.5, 2.6.5, 4.3.6 | partial |
| | R5.2 Chặn thông tin liên hệ trong chat, Phone Gate | A1 | `PiiDetectorTest`, `PhoneNumbersTest`, `PhoneRateLimiterTest` | 3.6.3 | partial |
| | R5.3 Bài giảng, tài liệu, nhật ký buổi học hiển thị cho học sinh và phụ huynh (UC-T05) | A1 (`classroom`), A5 (MinIO) | `ClassOccurrenceServiceTest`, `ClassOccurrenceControllerTest`, `TutorStorageServiceTest` | 2.3.9, 2.6.9 | partial |
| **O6.** Giữ nhất quán dữ liệu giữa nhiều kho mà không dùng giao dịch phân tán (ý nghĩa khoa học, Mở đầu §4) | R6.1 Transactional Outbox PostgreSQL → Rocket.Chat, thử lại backoff, đối soát hằng giờ | A1 (`ChatOutboxService`, `MessagingJobs`) | [MISSING: test hoặc thí nghiệm làm Rocket.Chat lỗi rồi phục hồi, cho thấy tin được gửi lại] | 3.3.2–3.3.3 | partial: có code, chưa có bằng chứng chạy |
| | R6.2 SSE chỉ phát sau commit | A1 | Đọc `publishAfterCommit` | 3.3.5 | partial |
| | R6.3 Hạn chế đã biết: phòng chat mồ côi, tệp MinIO mồ côi, tin gửi trùng | A1 | Đọc `ChatRoomService.createRoom` | 3.3.6 | have (đã phân tích trong ghi chú mục lục) |
| **Phi chức năng** | NFR-1 API thường dưới 500 ms (prd.md dòng 307) | A6 | [MISSING: phép đo (công cụ, số request, môi trường)] [MISSING: cơ sở ngưỡng 500 ms] | 2.1.4, 4.4.2 | missing |
| | NFR-2 Triển khai bằng Docker Compose, CI trên GitHub Actions | A7 | `docker-compose.yml`, `.github/workflows/ci.yml` | 4.1.2–4.1.3 | partial: CI hiện **chỉ chạy frontend** (build, lint); job backend, AI và docker đang bị comment |

## Artifact

| Mã / ID | Loại / Type | Vị trí, phiên bản / Location, version |
|---|---|---|
| A1 | Backend Spring Boot, Modular Monolith, 12 module (audit, auth, classroom, complaint, matching, messaging, payment, quiz, staff, student, tutor, user); 54 lớp test | `backend/`, commit `5ffcee2` |
| A2 | AI Service FastAPI, stateless, 2 provider (OpenAI-compatible mặc định `gpt-4o-mini`, Anthropic native) | `ai/app/`, commit `5ffcee2` |
| A3 | Frontend React, 10 file test | `frontend/`, commit `5ffcee2` |
| A4 | Rocket.Chat và app tùy biến | `rocketchat-apps/`, `docker-compose.yml` |
| A5 | Lược đồ CSDL Flyway V1–V4 | `backend/src/main/resources/db/migration/` |
| A6 | Dữ liệu đánh giá: chất lượng quiz, thời gian và chi phí AI, mô phỏng Elo, đo hiệu năng API | **chưa có** |
| A7 | Hạ tầng triển khai và CI | `docker-compose.yml`, `.github/workflows/ci.yml` |
| A8 | Đặc tả use case và tài liệu dự án | `docs/Usecase/` (trên `dev` là v1.1; bản v1.3 có PayOS chỉ ở commit `2dcb024`, nhánh local `feature/docs-chuong-1-mo-dau`), `docs/project/Tai_Lieu_Docs/` |

## Còn thiếu / Gaps

| Cần gì / What is needed | Lấy từ đâu / Where from | Thuộc mục / For section |
|---|---|---|
| **Rủi ro cao nhất:** đánh giá chất lượng câu hỏi AI (bộ đề mẫu, người chấm, tiêu chí, số mẫu) | Nhóm tự chạy, gia sư thật hoặc thành viên chấm | 4.5.1 |
| Log thời gian phản hồi và token của các lượt gọi AI thật, ghi rõ model và provider đã dùng | Chạy AI Service với cấu hình demo, ghi log | 4.5.2 |
| Kịch bản và kết quả mô phỏng hội tụ Elo | Script mô phỏng do nhóm viết và chạy | 4.5.3 |
| Cơ sở của các ngưỡng PRD: 85% (SM-C2), 10 giây (SM-C3), 500 ms (NFR) | Hỏi nhóm: lấy từ đâu? Không có cơ sở thì ghi là ngưỡng tự đặt, hoặc bỏ | 2.1.4, 4.5 |
| Đo hiệu năng API | Công cụ đo (k6, JMeter…) trên môi trường Docker Compose | 4.4.2 |
| Bảng kiểm thử chức năng cho 12 UC (bước, dữ liệu, kết quả mong đợi, kết quả thực tế) | Nhóm chạy thủ công trên bản demo | 4.4.3 |
| Báo cáo chạy test backend (số test, pass/fail, độ phủ nếu có) | `mvn test` tại commit sẽ nộp | 4.4.1 |
| Bật lại CI backend, hoặc sửa mục 4.1.3 cho đúng hiện trạng | `.github/workflows/ci.yml` | 4.1.3 |
| Quyết định về lỗi PayOS hủy/thất bại không trả khoản phí về `UNPAID` | Nhóm: sửa trước demo hay ghi là hạn chế | 3.3.6, Kết luận |
| Test idempotency webhook (gửi trùng, đến sai thứ tự) | Viết thêm test hoặc chạy thủ công với PayOS sandbox | 3.3.4, 3.4.3 |
| Bằng chứng Outbox chịu được Rocket.Chat lỗi | Thí nghiệm dừng container Rocket.Chat rồi bật lại, ghi log | 3.3.2–3.3.3 |
| Bằng chứng audit log được ghi | Truy vấn mẫu hoặc test | 2.7, 3.4 |
| Ghi chép khảo sát trung tâm gia sư thật (Mở đầu nói "qua khảo sát quy trình vận hành của một trung tâm gia sư đang hoạt động") | Biên bản phỏng vấn hoặc ghi chú của nhóm | Mở đầu, 1.1.2 |
| Nguồn cho khảo sát hệ thống tương tự (Preply, Antoree, Duolingo, website trung tâm) và tiêu chí so sánh | Trang web, tài liệu nhóm đã đọc, ngày truy cập | 1.3 |
| Tài liệu tham khảo cho lý thuyết (CEFR, Elo trong giáo dục, ôn tập ngắt quãng, LLM, Outbox) | Bài báo, sách nhóm đã đọc | 1.4, 1.5 |
| Đưa Use Case v1.3 (PayOS) vào nhánh làm việc | Commit `2dcb024` | 2.2–2.3 |
| Thống nhất tỷ lệ phí: code mặc định 40%, tối đa 50% (`PaymentProperties`); `mo_ta_de_tai.md` ghi 35–40%; `prd.md` ghi 0–50% | Lấy theo code, sửa tài liệu lệch | 2.3.12 |
| Chọn một mô tả cho lịch sử chat AI: `ERD.md` §2.8 nói lưu MongoDB, code không lưu | Sửa ERD hoặc ghi một quyết định "hoãn lưu" | 2.7, 3.2 |
| Phân công: ai viết phần nào, mỗi người một quyển hay chung một quyển | Nhóm quyết định | Toàn quyển |

## Độ dài / Length

Giới hạn / Limit: tối thiểu / minimum —, tối đa / maximum — trang / pages (nguồn / source: [MISSING: quy định của khoa hoặc giảng viên hướng dẫn])

| Chương / Chapter | Số trang dự kiến / Planned pages |
|---|---|
| Mở đầu | |
| Chương 1 | |
| Chương 2 (trọng tâm) | |
| Chương 3 | |
| Chương 4 | |
| Kết luận | |

Chưa chia vì chưa biết giới hạn. Khi biết, nên dành nhiều trang nhất cho Chương 2 và Chương 4, vì đây là hai chương mang bằng chứng.

## Thứ tự và mốc / Order and milestones

Thứ tự đề xuất, làm phần rủi ro trước:

1. Thu thập dữ liệu đánh giá AI và mô phỏng Elo (4.5). Nếu không làm được thì phải sửa mục tiêu O3, O4 và mục 4.5 ngay từ bây giờ.
2. Quyết định về lỗi PayOS và CI backend, vì hai việc này đổi nội dung 3.3.6 và 4.1.3.
3. Chương 2 (12 UC và biểu đồ), viết trước vì đã có đủ code để đối chiếu.
4. Chương 3, sau đó Chương 4 (kiểm thử chức năng và kết quả đo).
5. Viết lại Chương 1 và Mở đầu cho khớp với kết quả, cuối cùng là Kết luận.

| Mốc / Milestone | Ngày / Date | Gặp giảng viên / Advisor meeting |
|---|---|---|
| Duyệt kế hoạch này | | |
| Xong dữ liệu đánh giá (4.5) | | |
| Xong Chương 2 | | |
| Xong Chương 3–4 | | |
| Bản đầy đủ gửi giảng viên | | |
| Hạn nộp quyển | [MISSING: hạn nộp] | |

## Kế hoạch sửa theo nhận xét của giảng viên (lập ngày 11/12/2026)

Đối chiếu với quyển trên nhánh `docs/project-docs` (tách từ `dev` tại `2a69138`). Nhận xét chung: quyển đang viết theo kiểu mô tả code, chưa phải phân tích và thiết kế hệ thống. Mục này thay cho phần "Thứ tự và mốc" ở trên.

Số trong ngoặc là số thứ tự ý nhận xét của thầy.

### Bước 1. Tên vai trò và danh sách module (ý 1)

- [x] Đổi "Lễ tân" thành "Nhân viên hỗ trợ" trong Mở đầu, Chương 1–3, mục lục (cả bản `.md` và file trong thư mục `Chương 2/`).
- [x] Quyết định cách ghi vai trò `RECEPTIONIST` trong ERD và mã nguồn. Đề xuất: giữ giá trị, thêm một câu ghi chú nó ứng với "Nhân viên hỗ trợ".
- [x] Phân biệt với tác nhân khái quát "Nhân viên" đã có trong biểu đồ use case tổng quát.
- [x] Chốt danh sách module, dùng chung cho FR, UC và biểu đồ. Đề xuất theo 6 nhóm ở mục 2.6.2: Tài khoản; Hồ sơ gia sư; Yêu cầu lớp và lớp học; Nhắn tin và đề xuất; Học tập và quiz; Thanh toán và khiếu nại.
- Tên vai trò trong hình sửa khi vẽ lại ở bước 4 và 6, để mỗi hình chỉ vẽ một lần.

### Bước 2. Bảng quy tắc nghiệp vụ (ý 3)

- [x] Bảng gồm: mã BR-nn, nội dung, module, UC áp dụng, nơi kiểm chứng.
- [x] Trả lời từ mã nguồn và tài liệu, không tự đặt giá trị: ai tạo được tài khoản gia sư; hồ sơ gia sư qua mấy bước, ai duyệt; ai phải thanh toán khoản nào, trong bao nhiêu ngày; điều kiện và thời hạn khiếu nại, minh chứng; tỷ lệ phí nhận lớp.

### Bước 3. Bảng yêu cầu chức năng (ý 2)

- [x] Bảng FR-nn chia theo module, mỗi FR dẫn tác nhân và BR liên quan. Đặt trước NFR ở mục 2.1.

### Bước 4. Gộp use case và đặt mã (ý 4, 5)

- [ ] Gộp theo mục tiêu nghiệp vụ trọn vẹn của tác nhân. Biểu đồ tổng quát hiện có 29 UC; biểu đồ UC-01 tách "Xem", "Sửa", "Duyệt", "Hủy" thành UC riêng.
- [ ] Rà 8 biểu đồ chi tiết, đưa thao tác con vào luồng của UC cha, vẽ lại trên Visual Paradigm.
- [ ] Chốt cách đặt mã (thầy lấy ví dụ `UC-REC-08`; "REC" là viết tắt của vai trò cũ) và ghi mã vào tiêu đề mục.

### Bước 5. Viết lại đặc tả use case (ý 6)

- [ ] Mỗi nhánh ghi rẽ từ bước nào (4a, 4a.1, 4a.2), kết thúc quay về bước nào hoặc dừng use case.
- [ ] Mỗi UC trích dẫn BR liên quan.
- [ ] Rà máy trạng thái (2.3) và biểu đồ tuần tự (2.5) cho khớp với UC mới.

### Bước 6. Biểu đồ lớp và ERD theo module (ý 7, 8)

Chốt ngày 11/12/2026: 6 module, vẽ cả biểu đồ lớp pha phân tích, pha thiết kế và ERD (18 hình). Mã nguồn `dev` (`2a69138`) là chuẩn, tài liệu cũ đã lỗi thời. Bước 4, 5 tạm hoãn.

| # | Module | Bảng vẽ trong quyển | Chỉ ở phụ lục | Hộp tên từ module khác |
|---|---|---|---|---|
| 1 | Tài khoản | users, employees, parents, students, oauth_accounts | invalidated_token, rocket_chat_accounts, notifications, audit_logs, student_settings | tutors |
| 2 | Hồ sơ gia sư | tutors, tutor_credentials, tutor_specialties, tutor_prices, tutor_service_areas, tutor_availabilities, tutor_experiences, storage_tiers, tutor_storage_subscriptions | – | users |
| 3 | Yêu cầu lớp và lớp học | class_requests, class_request_events, class_applications, classes, class_schedules, schedule_exceptions, trial_reports, trial_report_tasks | trial_report_task_histories | parents, students, tutors, users, proposal_messages |
| 4 | Nhắn tin và đề xuất | chat_rooms, chat_room_assignments, proposal_messages, proposal_schedule_slots, class_chat_rooms | chat_pii_events, chat_outbox | parents, tutors, students, users, class_applications, classes |
| 5 | Học tập, quiz và ôn tập | lessons, lesson_materials, teaching_logs, class_skills, quizzes, quiz_questions, quiz_attempts, quiz_answers, review_decks, review_cards, spaced_repetition_reviews | – | classes, students, users |
| 6 | Thanh toán và khiếu nại | payments, payment_transactions, payment_transaction_events, platform_fee_policies, tutor_payouts, complaints, complaint_attachments, refunds | – | classes, class_requests, users |

Điểm lỗi thời phải sửa: bỏ `skills`, `quiz_questions.skill_id`, `tutors.experience_years`, `payment_transactions.expired_at`, `Student.autoReviewWrong`; thêm 5 bảng `tutor_experiences`, `class_request_events`, `class_chat_rooms`, `class_skills`, `tutor_payouts` và các cột mới từ V3–V14.

- [ ] Đặc tả hình (`docs/project/diagrams/module-class-erd.md`)
- [ ] Module 2 (mẫu, chờ duyệt): phân tích, thiết kế, ERD
- [ ] Module 1: phân tích, thiết kế, ERD
- [ ] Module 3: phân tích, thiết kế, ERD
- [ ] Module 4: phân tích, thiết kế, ERD
- [ ] Module 5: phân tích, thiết kế, ERD (tách đôi nếu không đọc được ở A4)
- [ ] Module 6: phân tích, thiết kế, ERD
- [ ] Cập nhật 2.4, 2.6, 2.7; phụ lục `Phu_Luc_CSDL.md`; đánh lại số hình, bảng

### Bước 7. Kiến trúc và tích hợp (ý 9, 10)

- [ ] Bỏ mục 3.1; giữ ADR ở mục 3.3 (đã có), bổ sung phương án đã loại nếu còn thiếu.
- [ ] Mục AI service: giao thức, endpoint, request, response, chức năng sử dụng, lỗi và timeout, kèm biểu đồ tuần tự.
- [ ] Mục PayOS: danh sách API, tạo giao dịch, webhook, kiểm chữ ký, trạng thái thanh toán, kèm biểu đồ tuần tự.
- Nội dung đã có rải rác ở mục 3.2 và 3.4; gom lại và đối chiếu với mã trên `dev` mới nhất.

### Bước 8. Cài đặt, kết quả, kết luận (ý 11)

- [ ] Chương 4: công nghệ, cấu trúc dự án, giao diện chính, triển khai.
- [ ] Kết quả: chức năng đã làm, kết quả kiểm thử, số liệu, ảnh màn hình. Số nào chưa đo thì ghi `[MISSING]`.
- [ ] Kết luận: tổng kết, hạn chế, hướng phát triển.
- Ảnh màn hình và kết quả kiểm thử có thể thu thập song song từ bây giờ.

### Điểm lệch với kế hoạch ngày 02/12, cần nhóm quyết

- Khiếu nại **thuộc phạm vi** đề tài (sinh viên quyết ngày 11/12/2026, thay quyết định cũ). Đã thêm UC-09 vào quyển.
- [ ] Còn lại cho khiếu nại: biểu đồ use case UC-09; cập nhật bảng `complaints`, `refunds`, `tutor_payouts` ở 2.6, lớp ở 2.4 và máy trạng thái đơn ở 2.3 theo migration V8; thêm module khiếu nại vào mô tả ở Chương 3 nếu thiếu.
- Quy định trong mã là khiếu nại trong **một tháng** kể từ ngày học chính thức, tối đa 5 tệp. Sinh viên xác nhận minh chứng **bắt buộc** khi giải quyết (BR-20, UC-09 đã ghi vậy); mã nguồn tại `2a69138` chưa bắt buộc, **cần sửa mã**. Ví dụ "7 ngày" của thầy chỉ là minh họa, không áp vào dự án.
- Kế hoạch cũ ghi 12 UC đặc tả, quyển hiện có 8. [MISSING: số UC đặc tả sau khi gộp]
- Biên bản rà ngày 04/12 (`docs/gate-record.md`) ghi có đoạn chỉ dẫn dành cho AI trong Mở đầu và Chương 1. Chưa kiểm lại; cần rà trước khi gửi thầy.
- [MISSING: hạn nộp lại cho thầy]

## Quyết định của giảng viên / Advisor's decision

Sinh viên tự ghi. Công cụ AI không ghi thay.
The student records this. An AI tool must not write it.
