# Bản đồ chức năng → Controller / Service

Liệt kê controller, service và hàm xử lý cho các chức năng theo vai trò. Chỉ gồm tầng controller và service.

Gốc mã nguồn: `backend/src/main/java/com/mycompany/englishtutor/module/` (viết tắt `module/`).
Tiền tố URL chung: `/api/v1`.

---

## 1. Phụ huynh (PARENT)

### 1.1 Đăng tin tìm gia sư
- Controller: `module/messaging/controller/ParentController.java`
- Service: `module/messaging/service/ParentPostingService.java`

| Endpoint | Hàm controller | Hàm service |
|---|---|---|
| `POST /parent/postings` | `create` | `ParentPostingService.create` |
| `GET /parent/postings` | `postings` | `ParentPostingService.listMine` |
| `GET /parent/postings/{postingId}/applicants` | `applicants` | `ParentPostingService.applicants` |
| `POST /parent/postings/{postingId}/cancel` | `cancel` | `ParentPostingService.cancel` |
| `DELETE /parent/postings/{postingId}` | `delete` | `ParentPostingService.delete` |

Hồ sơ phụ huynh (đi kèm) dùng `ParentProfileService`:

| Endpoint | Hàm controller | Hàm service |
|---|---|---|
| `GET /parents/me` | `me` | `ParentProfileService.getMyProfile` |
| `GET /parents/me/children/{studentId}/account` | `childAccount` | `ParentProfileService.getChildAccount` |
| `PUT /parents/me/profile` | `saveProfile` | `ParentProfileService.saveProfile` |

### 1.2 Nhắn tin với gia sư
- Controller: `module/messaging/controller/ChatController.java` (`/chat`)
- Service: `ChatRoomService`, `ChatMessageService` (cùng thư mục `module/messaging/service/`)

| Endpoint | Hàm controller | Hàm service |
|---|---|---|
| `GET /chat/rooms` | `rooms` | `ChatRoomService.listMyRooms` |
| `POST /chat/rooms/direct` | `openDirect` | `ChatRoomService.openDirectRoom` |
| `POST /chat/rooms/application` | `openApplication` | `ChatRoomService.openApplicationRoom` |
| `DELETE /chat/rooms/{roomId}` | `hide` | `ChatRoomService.hideForParent` |
| `GET /chat/rooms/{roomId}` | `room` | `ChatRoomService.getDetail` |
| `GET /chat/rooms/{roomId}/participants` | `participants` | `ChatRoomService.participants` |
| `GET /chat/rooms/{roomId}/messages` | `messages` | `ChatMessageService.history` / `historyAround` |
| `POST /chat/rooms/{roomId}/messages` | `send` | `ChatMessageService.send` |
| `POST /chat/rooms/{roomId}/messages/check` | `check` | `ChatMessageService.preCheck` |
| `POST /chat/rooms/{roomId}/read` | `read` | `ChatMessageService.markRead` |
| `GET /chat/stream` (SSE) | `stream` | `ChatEventHub` (theo dõi thời gian thực) |

Các hàm kiểm tra quyền truy cập phòng dùng chung: `ChatRoomService.requireAccess`, `canManage`.

### 1.3 Đồng ý / từ chối hợp đồng lớp học
- Controller: `module/messaging/controller/ChatController.java`
- Service: `ContractAcceptService`, `ContractService`

| Endpoint | Hàm controller | Hàm service |
|---|---|---|
| `GET /chat/contracts` | `myContracts` | `ContractService.listMine` |
| `GET /chat/rooms/{roomId}/contracts` | `contracts` | `ContractService.listByRoom` |
| `GET /chat/contracts/{contractId}/student-account` | (trong `ChatController`) | `ContractService.studentAccount` |
| `POST /chat/contracts/{contractId}/accept` | `accept` | `ContractAcceptService.accept` |
| `POST /chat/contracts/{contractId}/reject` | `reject` | `ContractService.reject` |

### 1.4 Xem tiến độ học của con
- Controller: `module/student/controller/ParentProgressController.java`
- Service: `module/student/service/ParentProgressService.java`

| Endpoint | Hàm controller | Hàm service |
|---|---|---|
| `GET /parent/progress` | `progress` | `ParentProgressService.listProgress` |

---

## 2. Gia sư (TUTOR)

### 2.1 Tạo hợp đồng lớp học (gia sư tự đề xuất trong chat)
- Controller: `module/messaging/controller/ChatController.java`
- Service: `ContractService`

| Endpoint | Hàm controller | Hàm service |
|---|---|---|
| `GET /chat/contract-policy/preview` | (trong `ChatController`) | `ContractPolicyService.current`, `ContractPolicyService.render`, `FeePolicyService.currentPercentage` |
| `POST /chat/rooms/{roomId}/contracts` | `create` (trong `ChatController`) | `ContractService.create` |
| `POST /chat/contracts/{contractId}/withdraw` | (trong `ChatController`) | `ContractService.withdraw` |

Các service hỗ trợ trong `module/messaging/service/`: `ContractConflictChecker` (kiểm tra trùng lịch), `TrialSessionPlanner` (lên lịch buổi dạy thử), `FeePolicyService`, `ContractPolicyService`, `ContractReader`.

### 2.2 Xác nhận hợp đồng do trung tâm tạo
Trung tâm (nhân viên hỗ trợ/Admin) tạo hợp đồng, gia sư và phụ huynh cùng xác nhận.

| Bước | Controller | Hàm controller | Hàm service |
|---|---|---|---|
| Trung tâm tạo hợp đồng: `POST /class-requests/{id}/applications/{applicationId}/contracts` (cũng nhận tiền tố `/admin/class-requests`) | `module/matching/controller/StaffClassRequestController.java` | `createContract` | `ContractService.createByStaff` (gọi `ChatRoomService.ensureApplicationRoomForStaff`) |
| Gia sư xác nhận: `POST /chat/contracts/{contractId}/tutor-confirm` | `module/messaging/controller/ChatController.java` | `tutorConfirm` | `ContractAcceptService.tutorConfirm` |
| Gia sư từ chối: `POST /chat/contracts/{contractId}/tutor-decline` | `module/messaging/controller/ChatController.java` | (trong `ChatController`) | `ContractService.tutorDecline` |

Khi cả hai bên xác nhận, lớp dạy thử được tạo qua `ContractAcceptService` (kết quả trả về `AcceptResult`).

---

## 3. Học sinh (STUDENT)

Toàn bộ chức năng học sinh đi qua một controller và một service:
- Controller: `module/student/controller/StudentPortalController.java` (`@PreAuthorize("hasRole('STUDENT')")`)
- Service: `module/student/service/StudentPortalService.java`

### 3.1 Xem lịch học
| Endpoint | Hàm service |
|---|---|
| `GET /students/me/schedule` | `getSchedule(weekStart, classId)` |
| `GET /students/me/sessions` | `getSessionHistory` |
| `GET /students/me/classes` | `getClasses` |
| `GET /students/me/classes/{classId}` | `getClassDetail` |
| `GET /students/me/tutors` | `getTutors` |
| `GET /students/me/dashboard` | `getDashboard` |

### 3.2 Xem bài giảng và tài liệu
| Endpoint | Hàm service |
|---|---|
| `GET /students/me/classes/{classId}/lessons` | `getClassLessons` |
| `GET /students/me/classes/{classId}/materials` | `getClassWorkspaceMaterials` |
| `GET /students/me/sessions/{logId}/materials` | `getClassMaterials` |

### 3.3 Làm quiz
| Endpoint | Hàm service |
|---|---|
| `GET /students/me/quizzes` | `getQuizzes(status, sessionId, classId)` |
| `GET /students/me/quizzes/{id}` | `getQuizIntro` |
| `POST /quizzes/{id}/attempts/start` | `startAttempt` |
| `POST /quizzes/{id}/questions/{questionId}/answer` | `answer` |
| `POST /quizzes/{id}/attempts/submit` | `submitAttempt` |
| `GET /quizzes/{id}/result` | `getResult` |
| `GET /quizzes/{id}/attempts` | `getAttempts` |

Học sinh cũng xem chi tiết quiz qua `QuizController.getQuizDetail` (`GET /quizzes/{id}`), gọi `StudentPortalService.getQuizDetail`. Controller đó nằm ở `module/quiz/controller/QuizController.java`.

### 3.4 Xem điểm Elo
| Endpoint | Hàm service |
|---|---|
| `GET /students/me/elo-history` | `getEloHistory` |
| `GET /students/me/recent-results` | `getRecentResults` |
| `GET /students/me/elo-leaderboard` | `getEloLeaderboard` |

Tính Elo nằm ở `module/student/service/EloCalculator.java` (`questionRating`, `apply`), được gọi khi chấm câu trả lời trong `StudentPortalService.answer`.

### 3.5 Ôn tập (lặp lại ngắt quãng)
| Endpoint | Hàm service |
|---|---|
| `GET /students/me/review-list` | `getReviewList` |
| `GET /students/me/reviews/due` | `getDueReviews` |
| `GET /students/me/reviews/stats` | `getReviewStats` |
| `POST /students/me/reviews/{cardId}/answer` | `answerReview` |
| `POST /students/me/review-cards` | `addReviewCard` |
| `DELETE /students/me/review-cards` | `removeReviewCard` |
| `GET /students/me/review-decks` | `getReviewDecks` |
| `POST /students/me/review-decks` | `createReviewDeck` |
| `PUT /students/me/review-decks/{deckId}` | `renameReviewDeck` |
| `DELETE /students/me/review-decks/{deckId}` | `deleteReviewDeck` |

Lịch ôn tập dùng `module/student/service/SpacedRepetitionScheduler.java` (`quality`, `schedule`, `lapse`).

---

## 4. Nhân viên hỗ trợ (SUPPORT_STAFF) — Giám sát hội thoại
- Controller: `module/messaging/controller/StaffMessagingController.java` (`/staff/chat`, quyền `SUPPORT_STAFF`/`ADMIN`)
- Service: `module/messaging/service/StaffMessagingService.java`

| Endpoint | Hàm controller | Hàm service |
|---|---|---|
| `GET /staff/chat/rooms` | `rooms` | `StaffMessagingService.listRooms` |
| `GET /staff/chat/rooms/{roomId}/transcript` | `transcript` | `StaffMessagingService.transcript` |
| `POST /staff/chat/rooms/{roomId}/disable` | `disable` | `StaffMessagingService.disableRoom` |
| `POST /staff/chat/rooms/{roomId}/enable` | `enable` | `StaffMessagingService.enableRoom` |
| `POST /staff/chat/rooms/{roomId}/assign` (chỉ Admin) | `assign` | `StaffMessagingService.assignRoom` |
| `GET /staff/chat/support-staff` (chỉ Admin) | `supportStaff` | `StaffAssignmentService.supportStaffOptions` |
| `GET /staff/chat/pii-events` | `piiEvents` | `StaffMessagingService.listPiiEvents` |
| `POST /staff/chat/pii-events/{eventId}/review` | `review` | `StaffMessagingService.reviewPiiEvent` |
| `GET /staff/chat/contracts` | `contracts` | `StaffMessagingService.listContracts` |
| `GET /staff/chat/contracts/{id}` | `contractDetail` | `StaffMessagingService.contractDetail` |

Chức năng liên quan trong cùng controller (duyệt tin đăng của phụ huynh):

| Endpoint | Hàm controller | Hàm service |
|---|---|---|
| `GET /staff/chat/postings` | `postings` | `StaffMessagingService.listPostings` |
| `POST /staff/chat/postings/{id}/approve` | `approve` | `StaffMessagingService.approvePosting` |
| `POST /staff/chat/postings/{id}/reject` | `reject` | `StaffMessagingService.rejectPosting` |

Service hỗ trợ giám sát: `PresenceService`, `ChatEventHub`, `InternalPiiService` (kiểm duyệt PII), `RocketChatAccountService`.

---

## Ghi chú
- Các bảng ánh xạ endpoint → hàm lấy từ lời gọi trực tiếp trong controller. Tên hàm controller trong ngoặc "(trong `ChatController`)" là những hàm tôi chưa ghi lại tên chính xác.
- Chưa đọc thân hàm của service, nên file này không mô tả logic nghiệp vụ bên trong.
