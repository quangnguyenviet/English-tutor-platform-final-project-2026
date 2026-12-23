# KẾ HOẠCH ÔN TẬP BẢO VỆ ĐỒ ÁN — PHẦN VIỆC CỦA DƯƠNG

- **Căn cứ:** quyển `docs/project/Quyen_DO_AN/Full_Quyen/Quyen_Do_An_v4_Final.docx`, mã nguồn nhánh `main` trên remote (commit `6ec5143`, ngày 21/12/2026) (nhánh `docs/project-docs`), migration `V1`–`V7`.
- **Bộ câu hỏi lấy theo khung "hội đồng giả"** của skill `bachelor-thesis-review` (`references/defense.md`): 6 kiểu câu hỏi — *Đo bằng cách nào*, *Vì sao làm thế này*, *Giới hạn ở đâu*, *Chỉ vào code*, *Kết quả có thật sự chứng minh kết luận*, *Dùng AI ra sao*.
- **Nguyên tắc học:** file này **không phải đáp án để học thuộc**. Mỗi câu hỏi chỉ ra *chỗ tìm bằng chứng* (mục trong quyển, file code, bảng DB). Bạn tự mở ra, tự trả lời thành lời, rồi đối chiếu. Hội đồng kiểm tra bạn có hiểu, không kiểm tra bạn có thuộc.
- Ngày lập: 19/12/2026. Ngày bảo vệ chưa rõ: điền vào đây `____` rồi dàn lịch ở Mục 7.

---

<a id="pham-vi"></a>

## 1. PHẠM VI PHẦN VIỆC CẦN BẢO VỆ

| # | Role | Chức năng | Mã trong quyển |
|---|---|---|---|
| [A1](#a1) | Khách | [Tìm kiếm và xem hồ sơ gia sư](#a1) | FR-05, Bảng 2.6 dòng 4, Hình 4.1–4.2 |
| [A2](#a2) | Khách | [Gửi yêu cầu tư vấn](#a2) | FR-08, Bảng 2.6 dòng 5, BR-02 |
| [A3](#a3) | Khách | [Đăng ký làm gia sư](#a3) | FR-03, BR-01, Bảng 2.6 dòng 3, SD 2.5.1 |
| [B1](#b1) | Gia sư | [Thiết lập hồ sơ (khai, tải minh chứng, gửi duyệt, rút duyệt, bật/tắt nhận lớp)](#b1) | FR-06, BR-04/05, Hình 4.6, SM 2.3.1 |
| [C1](#c1) | Nhân viên hỗ trợ | [Duyệt hồ sơ gia sư](#c1) | FR-07, BR-04, SM 2.3.1, Hình 4.22 |
| [C2](#c2) | Nhân viên hỗ trợ | [Tạo và duyệt đơn lớp cần gia sư](#c2) | FR-10, BR-02/06/07, SM 2.3.2, Hình 4.21 |
| [C3](#c3) | Nhân viên hỗ trợ | [Tiếp nhận và giải quyết khiếu nại](#c3) | FR-29/30, BR-18–23, Hình 2.1, SM 2.3.5 |
| [D1](#d1) | Kế toán | [Theo dõi khoản thu, hoàn tiền và chi tiền](#d1) | FR-26, FR-35, FR-43, BR-13–17, BR-22, UC-ACC-02/03/04, Hình 4.24 |

Các phần liên quan **không phải của bạn** nhưng hay bị hỏi nối sang (chỉ cần nói được ranh giới): hợp đồng lớp học (UC-T02, PA02), PayOS (tạo mã QR, webhook, phụ huynh và gia sư thanh toán), chat Rocket.Chat.

Bấm vào mã hoặc tên chức năng để nhảy tới phần chi tiết.

---

## 2. BẢN ĐỒ TRUY VẾT: NGHIỆP VỤ → SƠ ĐỒ → DB → BACKEND → FRONTEND

Hiểu được *bản đồ này* là quan trọng nhất: hội đồng chỉ vào bất kỳ điểm nào (một nút trên web, một mũi tên trên sơ đồ, một bảng trong DBeaver, một hàm trong code), bạn phải nhảy được sang các tầng còn lại.

**Đường dẫn gốc** (viết tắt trong mục này):
- `BE/` = `backend/src/main/java/com/mycompany/englishtutor/`
- `FE/` = `frontend/src/`
- `V1` = `backend/src/main/resources/db/migration/V1__create_englishpath_schema.sql` (schema gốc; `V2` là dữ liệu mẫu; **`V3`–`V7` xóa cột thừa của `class_requests` và `classes`**, xem C2)

Số dòng ghi theo `origin/main` (commit `6ec5143`). Nếu code đổi thì dòng có thể lệch vài dòng, tìm theo tên hàm.

### 2.0. Kiến trúc chung: nói được trước khi đi vào từng chức năng

**Backend chia theo module, mỗi module chia theo lớp.** Ví dụ module `tutor` (`BE/module/tutor/`):

| Lớp (package) | Vai trò | Quy ước trong dự án | Ví dụ |
|---|---|---|---|
| `controller/` | Nhận HTTP request, kiểm tra quyền, gọi service, bọc kết quả | `@RestController`, `@RequestMapping("/api/v1/...")`, `@PreAuthorize("hasRole('...')")`, trả `ApiResponse<T>` `{code, message, result}`; `@Valid` để kiểm tra DTO | `AdminTutorController` |
| `api/request/` | DTO dữ liệu gửi lên | Lombok `@Data`/`record`, Bean Validation `@NotBlank`, `@Size`, `@Email` | `TutorRegistrationRequest` |
| `api/response/` | DTO dữ liệu trả về | Chỉ chứa trường được phép lộ ra ngoài | `PublicTutorResponse` |
| `service/` | Nghiệp vụ: kiểm tra trạng thái, ghi DB, ghi audit, gửi thông báo | `@Service`, `@Transactional` (đọc thì `readOnly = true`); lỗi nghiệp vụ ném `AppException(ErrorCode.X)` | `AdminTutorService` |
| `repository/` | Truy cập DB | **Hai kiểu** (xem bên dưới) | `TutorRepository`, `StaffClassRequestQueryRepository` |
| `domain/` | Entity JPA ánh xạ bảng + `enums/` | `@Entity @Table(name=...)`; Hibernate `ddl-auto: validate` nên Entity phải khớp V1 | `Tutor`, `Complaint` |
| mapper | Chuyển Entity → DTO | Phần của bạn viết tay (`TutorProfileMapper` là `@Component`), không dùng MapStruct (MapStruct chỉ có ở `module/user/mapper/UserMapper`) | `TutorProfileMapper.mapToResponse()` |

**Hai kiểu Repository**, dễ bị hỏi "repository của em đâu":
1. **Spring Data JPA**: interface `extends JpaRepository<Entity, Long>`. Hàm tự sinh theo tên (`findByTutorId`, `countByProfileStatus`), hoặc tự viết `@Query` JPQL, `@EntityGraph` (nạp kèm quan hệ, tránh N+1), `@Lock(PESSIMISTIC_WRITE)` (khóa dòng khi cập nhật). Dùng cho: `tutor`, `complaint` (`Complaint`, `ComplaintAttachment`, `Refund`), `payment` (`Payment`, `PaymentTransaction`).
2. **Query Repository / JdbcTemplate**: class `@Repository` viết SQL thuần qua `JdbcTemplate`/`NamedParameterJdbcTemplate`. Dùng cho truy vấn nhiều bảng, lọc động, đếm theo tab. Module `matching` (đơn lớp, tư vấn) **không có Entity cho `class_requests`**: service gọi thẳng `jdbcTemplate.update("UPDATE class_requests ...")`. Lý do nên trả lời: bảng nhiều cột tùy nguồn, câu lệnh cập nhật có điều kiện trạng thái, cần `SELECT ... FOR UPDATE` và `RETURNING id` của PostgreSQL.

**Thành phần dùng chung** (`BE/shared/`, `BE/module/audit/`):
- `shared/exception/ErrorCode.java`: enum mã lỗi (mã số, thông điệp tiếng Việt, HTTP status). `GlobalExceptionHandler.java` dòng 35 bắt `AppException` và trả `ApiResponse` với `code` tương ứng.
- `module/audit/service/AuditLogService.log(userId, action, entityType, entityId, details, request)` (dòng 33): ghi bảng `audit_logs` (`details` kiểu `jsonb`, có `ip_address`).
- `infrastructure/config/SecurityConfig.java`: `/api/v1/public/**` và `POST /api/v1/auth/...` (đăng nhập, đăng ký gia sư) không cần token; còn lại cần JWT.
- Lưu tệp: interface `module/tutor/service/StorageService` → `impl/MinIOStorageService` (dòng 135 `uploadFile`: kiểm tra rỗng, ≤ 50MB, kiểu ảnh/PDF/video, đặt tên `folder/UUID.ext`, trả URL).

**Frontend chia lớp:** `App.jsx` (khai báo route) → `pages/<role>/` (trang) → `components/<miền>/` (modal, drawer, bảng) → `lib/*Api.js` (hàm gọi `fetch` tới `/api/v1/...`, gắn token) → `lib/*Model.js` (hằng số trạng thái, nhãn tiếng Việt, hàm kiểm tra dữ liệu, có file `.test.js`). Token lấy từ `context/AuthContext.jsx`.

**Cách đọc mỗi chức năng bên dưới:** ① Nghiệp vụ & sơ đồ trong quyển → ② DB → ③ BE theo lớp → ④ FE → ⑤ Một thao tác đi từ nút bấm đến DB → ⑥ Điểm cần biết (chỗ yếu, chỗ dễ bị hỏi).

---

<a id="a1"></a>

### A1. Tìm kiếm và xem hồ sơ gia sư (Khách)

[↑ Về bảng phạm vi](#pham-vi)

**① Nghiệp vụ & sơ đồ:** FR-05; Bảng 2.6 dòng 4; Hình 4.1, 4.2. Khách không cần đăng nhập, chỉ thấy gia sư đã được duyệt (BR-05). Không có sơ đồ trạng thái riêng; dựa vào trạng thái `ACTIVE` của SM hồ sơ gia sư (Hình 2.10).

**★ Luồng gắn hàm (chức năng chỉ đọc, không đổi trạng thái)**

```text
 tutors.profile_status
   INCOMPLETE | PENDING | REJECTED | INACTIVE ──►  KHÔNG hiện với khách
   ACTIVE ─────────────────────────────────────►  hiện ở danh sách và trang chi tiết
```

**① Tìm kiếm danh sách**
```text
FE   GuestTutorExplorePage (debounce) → apiGetPublicTutors
API  GET /api/v1/public/tutors?keyword&province&...
CTL  PublicTutorController.getTutors()
SVC  PublicTutorService.searchActiveTutors()
       clampPage/clampSize → buildSpecification()  (WHERE ACTIVE + bộ lọc)
       → TutorRepository.findAll() → mapToPublicResponses() (nạp bảng con theo lô) → PageResponse
```
**② Xem chi tiết**
```text
FE   GuestTutorDetailPage → apiGetPublicTutor        API  GET /api/v1/public/tutors/{id}
SVC  getActiveTutor()   không ACTIVE → TUTOR_PROFILE_UNAVAILABLE (404)
```

**② DB** (`V1`)
| Bảng | Cột dùng ở chức năng này | Ràng buộc / chỉ mục đáng nói |
|---|---|---|
| `users` | `full_name`, `gender`, `avatar_url` | `chk_users_gender` (`MALE/FEMALE/OTHER`) |
| `tutors` | `id` (= `users.id`), `profile_status`, `university`, `education_status`, `bio`, `hometown`, `address`, `video_url`, `updated_at` | FK `tutors_id_fkey` → `users(id)` ON DELETE CASCADE (khóa chính chung, quan hệ 1-1, ánh xạ "Tutor kế thừa User"); `chk_tutors_profile_status`; index `idx_tutors_profile_status` |
| `tutor_service_areas` | `province`, `district` | index `idx_tutor_service_areas_location (province, district)` |
| `tutor_specialties` | `specialty`, `grade_level` | index `idx_tutor_specialties_search (specialty, grade_level)` |
| `tutor_prices` | `teaching_mode` (`ONLINE`/`AT_HOME`) | `chk_tutor_prices_teaching_mode`; `price_per_session > 0` |
| `tutor_availabilities` | `day_of_week` (1–7), `time_slot` (`MORNING/AFTERNOON/EVENING`) | `uq_tutor_availabilities (tutor_id, day_of_week, time_slot)` |
| `tutor_credentials` | `title`, `credential_type`, `score`, `file_url` | — |

Mọi bảng `tutor_*` có FK `tutor_id → tutors(id) ON DELETE CASCADE`. Truy vấn chỉ ĐỌC, không ghi gì.

**③ BE theo lớp**
| Lớp | File · hàm | Mô tả |
|---|---|---|
| Controller | `BE/module/tutor/controller/PublicTutorController.java` · `getTutors()` (dòng 30) | Nhận `GET /api/v1/public/tutors`. Không có `@PreAuthorize` và `SecurityConfig` cho phép mọi `/api/v1/public/**`, nên Khách gọi được không cần token.<br>• Đọc 9 tham số tùy chọn (`@RequestParam(required=false)`): `page, size, keyword, province, district, gender, teachingMode, specialty` (danh sách), `gradeGroup`.<br>• Gom 7 tiêu chí lọc vào `record Filter`, truyền `page/size` riêng.<br>• Gọi `searchActiveTutors`, bọc kết quả vào `ApiResponse{result: PageResponse}`, trả HTTP 200.<br>Controller không chứa nghiệp vụ. |
| Controller | cùng file · `getTutor()` (dòng 49) | Nhận `GET /api/v1/public/tutors/{tutorId}`, lấy `tutorId` từ URL (`@PathVariable`), gọi `getActiveTutor`, trả một hồ sơ. |
| Service | `BE/module/tutor/service/PublicTutorService.java` · `searchActiveTutors()` (dòng 72) | Hàm điều phối tìm kiếm:<br>1. `clampPage`: `page` trống hoặc âm thì về 0. `clampSize`: trống hoặc < 1 thì 20, tối đa 100 (chống kéo cả bảng).<br>2. Tạo `PageRequest`, sắp `updatedAt` giảm dần rồi `id` giảm dần (thứ tự ổn định giữa các trang).<br>3. `tutorRepository.findAll(buildSpecification(filter), pageable)`: Hibernate sinh câu `SELECT ... LIMIT/OFFSET` và câu `COUNT`.<br>4. Đổi Entity sang DTO công khai (`mapToPublicResponses`).<br>5. Trả `PageResponse` (danh sách, số trang, cỡ trang, tổng số). |
| Service | `buildSpecification()` (dòng 91) | Dựng mệnh đề `WHERE` động; tiêu chí trống thì bỏ qua, các tiêu chí nối bằng `AND`.<br>• Luôn có `profile_status='ACTIVE'`.<br>• `keyword`: tên gia sư **hoặc** tên trường, tìm không dấu.<br>• `gender`: so bằng chính xác với `users.gender`.<br>• `province/district`: `EXISTS` trên `tutor_service_areas`, tỉnh và quận phải khớp **cùng một khu vực**.<br>• `teachingMode`: `EXISTS` trên `tutor_prices`; giá trị sai thì bỏ qua bộ lọc.<br>• `specialty` (nhiều giá trị, `OR` với nhau) và `gradeGroup`: `EXISTS` trên `tutor_specialties`.<br>Dùng `EXISTS` thay `JOIN` để một gia sư không bị lặp dòng, phân trang đúng. |
| Service | `verifiedSpecialtyExists()` (dòng 157) | Truy vấn con dùng chung cho `specialty` và `gradeGroup`: "gia sư này có chuyên môn mà cột đã chọn chứa một trong các cụm từ". **Dù tên có chữ verified, code không kiểm `is_verified`.** |
| Service | `likeUnaccent()` (dòng 167), `parseTeachingMode()` (172) | `unaccent(lower(cột)) LIKE mẫu` (hàm `unaccent` của PostgreSQL, gõ `nguyen` ra `Nguyễn`). `parseTeachingMode` đổi chuỗi sang enum, sai thì trả `null`. |
| Shared | `BE/shared/util/PublicSearchSupport.java` | `normalize()`: bỏ dấu, đổi `đ→d`, chữ thường, rỗng thành `null`. `likeContains()`: thêm `%...%` và escape `% _ \` để người dùng gõ ký tự đặc biệt không phá truy vấn. `gradePatterns()`: đổi nhóm `tieuhoc/thcs/thpt/nguoidilam` thành danh sách cụm "lop 1", "cap 2"... |
| Service | `getActiveTutor()` (dòng 84) | Lấy hồ sơ bằng `findPublicByIdAndProfileStatus(id,"ACTIVE")`. Gia sư không tồn tại hoặc chưa/không còn `ACTIVE` đều trả cùng lỗi `TUTOR_PROFILE_UNAVAILABLE` (1101, 404), nên không lộ trạng thái hồ sơ. |
| Service | `mapToPublicResponses()` (dòng 184) | Với cả trang gia sư, mỗi bảng con chỉ truy vấn **một lần** bằng `findByTutorIdIn(ids)` (khu vực, chuyên môn, giá, lịch rảnh, bằng cấp) rồi gom theo `tutorId`. Tránh lỗi N+1 (mỗi gia sư 5 truy vấn). |
| Service | `mapToPublicResponse()` (một hồ sơ) | Chọn trường công khai. Bảng giá chỉ đổi thành danh sách **hình thức dạy** (`teachingModes`), không đưa mức học phí. **Vẫn đưa `address` và `fileUrl` bằng cấp** (R14). |
| Repository | `BE/module/tutor/repository/TutorRepository.java` | `JpaRepository` + `JpaSpecificationExecutor`. `findAll(spec, pageable)` gắn `@EntityGraph(attributePaths="user")` để lấy luôn `users` trong một truy vấn. `findPublicByIdAndProfileStatus` là `@Query` JPQL. |
| Repository | `TutorServiceArea/Specialty/Price/Availability/CredentialRepository` | Mỗi cái có `findByTutorIdIn(Collection<Long>)` phục vụ bước nạp hàng loạt. |
| Entity | `BE/module/tutor/domain/Tutor.java` | `@MapsId @OneToOne User`: khóa chính `tutors.id` chính là `users.id`. |
| DTO | `api/response/PublicTutorResponse.java` | Không có email, SĐT, ngày sinh, mức học phí, lý do từ chối. |

**④ FE**
| Lớp | File | Ghi chú |
|---|---|---|
| Route | `FE/App.jsx` dòng 149–150: `/tutors`, `/tutors/:tutorId` | Học sinh xem lại qua route `tutors/:tutorId` với `studentView` (dòng 330) |
| Page | `FE/pages/guest/GuestTutorExplorePage.jsx` | State `filters`, `debouncedSearch` (chờ người dùng gõ xong mới gọi API), `currentPage`; `buildTutorQuery()` đổi trang từ 1-based sang 0-based |
| Page | `FE/pages/guest/GuestTutorDetailPage.jsx` | Gọi `apiGetPublicTutor(tutorId)` |
| API | `FE/lib/tutorApi.js` · `apiGetPublicTutors()` (dòng 52), `apiGetPublicTutor()` (dòng 84) | `fetch` không gắn token |
| Mapper | `FE/lib/publicTutorMapper.js` · `mapPublicTutor()` | Đổi dữ liệu API sang dạng thẻ hiển thị |

**⑤ Một thao tác:** Khách gõ "IELTS" + chọn Hà Nội → `GuestTutorExplorePage` (debounce) → `apiGetPublicTutors({keyword, province, page:0})` → `PublicTutorController.getTutors` → `PublicTutorService.searchActiveTutors` → `TutorRepository.findAll(spec, pageable)` (SQL: `WHERE profile_status='ACTIVE' AND unaccent(lower(full_name)) LIKE ... AND EXISTS(SELECT ... FROM tutor_service_areas ...)`) → nạp bảng con theo lô → `PageResponse{items, page, size, totalElements}`.

**⑥ Điểm cần biết**
- Hàm `verifiedSpecialtyExists()` có chữ "verified" trong tên nhưng **không lọc `is_verified`**. Lúc duyệt, mọi chuyên môn được đánh dấu verified, nhưng gia sư `ACTIVE` sửa chuyên môn sau đó thì dòng mới có `is_verified=false` mà **vẫn lọt vào kết quả tìm kiếm** (R15).
- DTO công khai **vẫn có `address` và `fileUrl` của bằng cấp**, dù comment trong DTO ghi "không chứa địa chỉ chi tiết". Nếu bị hỏi về lộ thông tin cá nhân, trả lời thẳng: địa chỉ do gia sư tự khai, nên tách thành "khu vực" (hướng phát triển). Xem Mục 6.
- API public chưa có giới hạn tần suất; chỉ có giới hạn `size` tối đa 100 (`shared/util/PublicSearchSupport.MAX_PAGE_SIZE`).

<a id="a2"></a>

### A2. Gửi yêu cầu tư vấn (Khách / phụ huynh)

[↑ Về bảng phạm vi](#pham-vi)

**① Nghiệp vụ & sơ đồ:** FR-08; BR-02; mục 2.1.3 cách ghép "Qua nhân viên hỗ trợ". Khách chỉ để lại **họ tên + SĐT**; nhân viên hỗ trợ gọi lại, hỏi nhu cầu, rồi biến yêu cầu đó thành đơn lớp cần gia sư (xem C2). Trên SM đơn lớp (Hình 2.11) đây là điểm vào trạng thái `NEW`.

**★ Máy trạng thái gắn hàm** — `class_requests.status` (đoạn đầu, phần tiếp theo ở C2)

```text
 Khách bấm gửi ── ① submit() ──► NEW ── ② autoAssign() (chỉ gán NV, vẫn NEW)
                                  │
                                  └── ③ start() (C2) ──► WORKING ──► ...
```

**① Tạo yêu cầu → `NEW`**
```text
FE   parent-contact-modal → apiSubmitConsultation     API  POST /api/v1/public/consultations
CTL  PublicConsultationController.submit()
SVC  ConsultationService.submit()
       chuẩn hóa SĐT → kiểm mẫu → PhoneRateLimiter.tryAcquire() (5 lần/giờ)
       → đã có đơn CONSULT đang NEW/WORKING cùng SĐT → return im lặng
       → INSERT class_requests (source=CONSULT, status=NEW)
```
**② Tự gán NV** (trong cùng transaction)
```text
SVC  ClassRequestAssignmentService.autoAssign()
       advisory lock → NV SUPPORT_STAFF online, ít đơn nhất, dưới giới hạn
       → có: UPDATE assigned_staff_id + event AUTO_ASSIGN + báo người đó
       → không: để "Chưa gán" + báo cả nhóm; quá 30 phút job báo Admin
```

**② DB:** **không có bảng "yêu cầu tư vấn" riêng.** Mỗi yêu cầu là 1 dòng `class_requests`.
| Bảng | Cột ghi khi gửi | Ràng buộc liên quan |
|---|---|---|
| `class_requests` | `source='CONSULT'`, `status='NEW'`, `contact_name`, `contact_phone`, `parent_id` (NULL nếu khách chưa đăng nhập), sau đó `assigned_staff_id`, `assigned_at` | `chk_class_requests_parent`: `parent_id` được NULL **chỉ khi** `source='CONSULT'` **và** `status IN ('NEW','WORKING','CANCELLED')` **và** `contact_phone IS NOT NULL` (muốn đăng lớp thì bắt buộc đã có phụ huynh). `chk_class_requests_source`, `chk_class_requests_status`. Index `idx_class_requests_contact_phone` (partial, `WHERE contact_phone IS NOT NULL`) phục vụ câu kiểm tra trùng |
| `class_request_events` | `action='AUTO_ASSIGN'`, `target_staff_id` | `class_request_events_action_check` (`AUTO_ASSIGN/CLAIM/RELEASE/START/TRANSFER`); FK → `class_requests` ON DELETE CASCADE |
| `notifications` | thông báo cho NV được gán (hoặc cả nhóm NV) | — |

**③ BE theo lớp**
| Lớp | File · hàm | Mô tả |
|---|---|---|
| Controller | `BE/module/matching/controller/PublicConsultationController.java` · `submit()` (dòng 29) | Nhận `POST /api/v1/public/consultations`, không cần token.<br>• `@Valid @RequestBody` kiểm tra DTO trước khi vào service.<br>• Gọi `consultationService.submit(request)` rồi trả **HTTP 201** với thông điệp "Đã nhận yêu cầu, trung tâm sẽ gọi lại cho bạn" (không trả dữ liệu đơn). |
| DTO | `api/request/ConsultationRequest.java` (record) | `fullName` `@NotBlank @Size(2..100)`, `phone` `@NotBlank`. Định dạng SĐT kiểm ở service. |
| Service | `BE/module/matching/service/ConsultationService.java` · `submit()` (dòng 38, `@Transactional`) | 1. `PhoneNumbers.normalize()` đưa SĐT về một dạng chuẩn.<br>2. So mẫu `^0[35789]\d{8}$`, sai → `CHAT_INVALID_PHONE`.<br>3. `rateLimiter.tryAcquire(phone)`: quá giới hạn → `TOO_MANY_REQUESTS`.<br>4. Đếm đơn `CONSULT` đang `NEW/WORKING` cùng SĐT; đã có thì **`return` im lặng** (không tạo trùng, người gọi vẫn thấy thành công).<br>5. `INSERT INTO class_requests (..., 'NEW', 'CONSULT', ...) RETURNING id`; `parent_id` lấy từ `currentParentId()`.<br>6. `assignment.autoAssign(id)` gán NV.<br>7. Gán được thì báo riêng người đó, không thì báo cả nhóm NV hỗ trợ.<br>Cả chuỗi nằm trong một transaction: lỗi giữa chừng thì không có đơn dở dang. |
| Service | `currentParentId()` (dòng 69) | Nếu người gửi đang đăng nhập bằng tài khoản `PARENT` thì tìm `parents.id` để gắn vào đơn; Khách thì trả `null`. |
| Service | `BE/module/matching/service/PhoneRateLimiter.java` · `tryAcquire()` (dòng 33) | Giới hạn **5 lần / 1 giờ / 1 SĐT** kiểu cửa sổ trượt: giữ hàng đợi thời điểm các lần gửi, bỏ những lần cũ hơn 1 giờ, còn chỗ thì ghi thêm và trả `true`, đầy thì trả `false` (lần bị chặn không được ghi). Khi quá 10.000 SĐT thì dọn các hàng đợi đã hết hạn. Dữ liệu nằm **trong bộ nhớ** (khởi động lại là mất). |
| Service | `BE/module/matching/service/ClassRequestAssignmentService.java` · `autoAssign()` (dòng 66) | Tự chia đơn mới cho NV:<br>1. `lock()` = `pg_advisory_xact_lock(71001)`: hai đơn đến cùng lúc phải xếp hàng, không gán vượt giới hạn.<br>2. Lấy NV `SUPPORT_STAFF` `ACTIVE` kèm số đơn `NEW/WORKING` đang giữ, sắp tăng dần (ít việc trước, hòa thì id nhỏ).<br>3. Lọc người còn dưới giới hạn (`maxActive`, mặc định 10) **và đang online**.<br>4. Người đầu tiên được gán: UPDATE `assigned_staff_id, assigned_at`; ghi event `AUTO_ASSIGN`.<br>5. Không ai đủ điều kiện → đơn để "Chưa gán". |
| Service | `BE/module/messaging/service/PresenceService.java` · `ping()`, `isOnline()` (dòng 35) | `ping` lưu thời điểm cuối NV còn mở web; "online" nghĩa là lần ping gần nhất chưa quá 70 giây (lưu trong bộ nhớ). |
| Service | `BE/module/matching/service/MatchingLifecycleSupport.java` · `notifyUser()` (155), `notifySupportStaffs()` (173) | Chèn dòng vào bảng `notifications`. `notifySupportStaffs` tạo một thông báo cho **mỗi** NV `SUPPORT_STAFF` đang hoạt động. |
| Repository | (không có class riêng) | SQL viết trực tiếp bằng `JdbcTemplate` trong service, tham số `?` nên an toàn trước SQL injection. |
| Job | `BE/module/matching/service/UnassignedClassRequestReminderJob.java` | Chạy mỗi 60 giây: đơn `NEW` chưa ai nhận quá **30 phút** (cấu hình `app.class-request.unassigned-remind-minutes`) thì ghi `unassigned_reminded_at` và **báo Admin**, mỗi đơn một lần. |

**④ FE**
| Lớp | File | Ghi chú |
|---|---|---|
| Route / Page | `FE/App.jsx` dòng 156 `/contact` → `FE/pages/guest/GuestContactPage.jsx` | Trang chỉ mở modal; modal cũng được gọi từ `LandingPage.jsx`, `components/guest/GuestLayout.jsx` |
| Component | `FE/components/landing/parent-contact-modal.jsx` | Kiểm tra phía trình duyệt: họ tên ≥ 2 ký tự, `PHONE_PATTERN` (dòng 7) cho phép `0`/`+84`/`84`; bỏ khoảng trắng, dấu chấm, gạch; phụ huynh đăng nhập thì gửi kèm token |
| API | `FE/lib/messagingApi.js` · `apiSubmitConsultation()` (dòng 58) | `POST /api/v1/public/consultations` |

**⑤ Một thao tác: phụ huynh gửi yêu cầu tư vấn** (ví dụ chị Lê Thị Hoa, SĐT `0912345678`)

**Giai đoạn 1: Phụ huynh gửi yêu cầu (trạng thái `NEW`)**
| # | Người / màn hình | FE | BE | DB thay đổi |
|---|---|---|---|---|
| 1 | Phụ huynh mở modal "Tư vấn" (trang chủ, `/contact`), nhập **chỉ họ tên và SĐT** | `ConsultationForm` trong `parent-contact-modal.jsx`: bỏ khoảng trắng/dấu trong SĐT, kiểm họ tên ≥ 2 ký tự và `PHONE_PATTERN`; phụ huynh đã đăng nhập thì gửi kèm token | — | — |
| 2 | Bấm gửi | `apiSubmitConsultation` → `POST /api/v1/public/consultations` | `ConsultationService.submit`: chuẩn hóa SĐT, giới hạn 5 lần/giờ, chống trùng, INSERT | `class_requests`: `source=CONSULT`, `status=NEW`, `contact_name`, `contact_phone`, `parent_id` = null nếu là khách |
| 3 | Hệ thống tự chia đơn | — | `autoAssign`: NV đang online, giữ ít đơn nhất, dưới giới hạn | `assigned_staff_id`, `assigned_at`; `class_request_events(AUTO_ASSIGN)`; `notifications` |
| 4 | Phụ huynh thấy "Đã nhận yêu cầu. Trung tâm sẽ gọi lại" | đổi sang màn hình thành công | trả HTTP 201 | — |

Phần NV tiếp nhận, gọi điện, hoàn thiện form và đăng lớp thuộc chức năng **C2**, xem mục ⑤ của C2.

**Câu dễ bị hỏi**
- *Vì sao form phụ huynh chỉ có 2 trường?* Để gửi nhanh; thông tin chi tiết do NV hỏi qua điện thoại và xác nhận (BR-06).
- *Lúc nào phụ huynh có tài khoản?* Chưa phải lúc này mà là lúc NV **đăng lớp** (C2), nên gửi thử hoặc sai số không tạo tài khoản rác.

**⑥ Điểm cần biết**
- Giới hạn tần suất lưu **trong RAM**: khởi động lại server thì mất; chạy nhiều máy chủ thì không chia sẻ. Hướng phát triển: Redis.
- Chống trùng dựa vào SĐT, không dựa vào tên.
- `lock()` dùng advisory lock toàn cục (một khóa cho mọi đơn), đơn giản nhưng tuần tự hóa việc gán; chấp nhận được vì lượng yêu cầu nhỏ.

<a id="a3"></a>

### A3. Đăng ký làm gia sư (Khách)

[↑ Về bảng phạm vi](#pham-vi)

**① Nghiệp vụ & sơ đồ:** FR-03, BR-01; **SD 2.5.1 Biểu đồ tuần tự Đăng ký gia sư** (đối chiếu lifeline: Khách → `TutorRegisterPage` → `AuthenticationController` → `AuthenticationService` → `UserRepository` / `TutorRepository` → DB). Đăng ký chỉ tạo tài khoản; hồ sơ ở `INCOMPLETE`, chưa ứng tuyển được (điểm bắt đầu của SM Hình 2.10).

**★ Máy trạng thái gắn hàm** — `tutors.profile_status` (điểm khởi đầu)

```text
 (chưa có tài khoản) ── ① registerTutor() ──► INCOMPLETE ── gửi duyệt (B1) ──► PENDING
                                              users.status = ACTIVE (đăng nhập được ngay)
```

**① Đăng ký → `INCOMPLETE`**
```text
FE   TutorRegisterPage.handleRegister → registerAsTutor → apiRegisterTutor
API  POST /api/v1/auth/register-tutor
CTL  AuthenticationController.registerTutor()
SVC  AuthenticationService.registerTutor()
       existsByEmail → EMAIL_EXISTED → deriveUsername() → băm BCrypt
       → save User (role TUTOR) → save Tutor (INCOMPLETE) → issueToken() (đăng nhập luôn)
```

**② DB**
| Bảng | Dòng được tạo | Ràng buộc liên quan |
|---|---|---|
| `users` | `username` (sinh từ phần trước `@` của email), `password_hash` (BCrypt), `full_name`, `email`, `role='TUTOR'`, `status='ACTIVE'`, `must_change_password=true` | `users_username_key`, `users_email_key`, `users_phone_key` (UNIQUE); `chk_users_role`, `chk_users_status` |
| `tutors` | `id` = `users.id`, `profile_status='INCOMPLETE'`, `is_open_to_teaching=true`, `storage_tier_id=1` (mặc định) | FK `tutors_id_fkey` → `users(id)` ON DELETE CASCADE; `chk_tutors_profile_status` |

**③ BE theo lớp**
| Lớp | File · hàm | Mô tả |
|---|---|---|
| Controller | `BE/module/auth/controller/AuthenticationController.java` · `registerTutor()` (dòng 85) | Nhận `POST /api/v1/auth/register-tutor`, không cần token (khai báo public trong `SecurityConfig`). `@Valid` kiểm DTO, gọi service, bọc kết quả vào `ApiResponse`. |
| DTO | `api/request/TutorRegistrationRequest.java` | `fullName` `@NotBlank @Size(2..100)`, `email` `@NotBlank @Email`, `password` `@NotBlank @Size(6..100)`. |
| DTO | `api/response/TutorRegistrationResponse.java` | `token` (JWT), `userId`, `username`, `fullName`, `email`, `role`, `status`, `profileStatus`. Nhờ có `token`, FE đăng nhập luôn, không bắt gia sư gõ lại. |
| Service | `BE/module/auth/service/AuthenticationService.java` · `registerTutor()` (dòng 166) | 1. `existsByEmail` → có rồi thì `EMAIL_EXISTED` (1009).<br>2. `deriveUsername(email)` sinh tên đăng nhập.<br>3. Băm mật khẩu `BCryptPasswordEncoder(10)` (không lưu mật khẩu thô).<br>4. Tạo `User` với `role=TUTOR`, `status=ACTIVE`, `mustChangePassword=true`. Cờ này **không ép gia sư đổi mật khẩu** vì `FORCE_PASSWORD_PATHS` ở FE không có vai trò gia sư.<br>5. `userRepository.save`; nếu hai người đăng ký cùng email cùng lúc, ràng buộc UNIQUE ném `DataIntegrityViolationException` → đổi thành `EMAIL_EXISTED`.<br>6. Tạo `Tutor` `profile_status=INCOMPLETE`, không tự đặt id (`@MapsId` lấy từ User).<br>7. `issueToken(user)` phát JWT, trả response.<br>**Không có `@Transactional`** (R11). |
| Service | `deriveUsername()` (cùng file) | Lấy phần trước `@`, chuyển chữ thường, ký tự ngoài `a-z0-9_` đổi thành `_`, cắt tối đa 40 ký tự. Trùng thì thêm `_1`, `_2`...; quá 999 lần → `TUTOR_REGISTRATION_FAILED`. |
| Repository | `module/user/repository/UserRepository` (`existsByEmail`, `existsByUsername`, `save`), `module/tutor/repository/TutorRepository` (`save`) | JPA. |
| Entity | `module/user/domain/User`, `module/tutor/domain/Tutor` | Quan hệ `@OneToOne @MapsId`: một dòng `users` + một dòng `tutors` cùng id. |

**④ FE**
| Lớp | File | Ghi chú |
|---|---|---|
| Route / Page | `FE/App.jsx` dòng 187 `/tutor/register` → `FE/pages/tutor/TutorRegisterPage.jsx` · `handleRegister()` (dòng 43) | Kiểm tra mật khẩu ≥ 6 ký tự và khớp ô nhập lại; thành công thì `navigate("/tutor/profile")` |
| Context | `FE/context/AuthContext.jsx` · `registerAsTutor()` (dòng 313) | Gọi API, giải mã JWT, lưu phiên đăng nhập |
| API | `FE/lib/authApi.js` · `apiRegisterTutor()` (dòng 170) | `POST /api/v1/auth/register-tutor` |

**⑤ Một thao tác:** Nhập họ tên, email `khoi.nguyen@gmail.com`, mật khẩu → `handleRegister` → `registerAsTutor` → `apiRegisterTutor` → `registerTutor()` → INSERT `users(username='khoi_nguyen', role='TUTOR')` + INSERT `tutors(INCOMPLETE)` → trả JWT → FE chuyển sang trang hồ sơ (demo bước 3, Q3).

**⑥ Điểm cần biết**
- `registerTutor()` **không có `@Transactional`**: lưu `users` rồi mới lưu `tutors`; nếu bước 2 lỗi thì còn tài khoản không có hồ sơ. Hội đồng hỏi "hai bảng ghi có nguyên tử không" thì trả lời thật và nêu cách sửa (thêm `@Transactional`).
- Dấu `.` trong email đổi thành `_` ở username vì regex chỉ giữ `a-z0-9_`.
- `must_change_password=true` cho cả tài khoản tự đăng ký (không chỉ tài khoản hệ thống tạo).

<a id="b1"></a>

### B1. Gia sư thiết lập hồ sơ

[↑ Về bảng phạm vi](#pham-vi)

**① Nghiệp vụ & sơ đồ:** FR-06; BR-04, BR-05; SM hồ sơ gia sư Hình 2.10; Hình 4.6; lớp `Tutor`, `TutorCredential`, `TutorSpecialty`, `TutorExperience`, `TutorPrice` (Bảng 2.13 / Hình 2.17); ERD 2.6.2. Gia sư khai thông tin, tải bằng cấp, **Lưu** nhiều lần, rồi **Gửi duyệt**. Được sửa gì phụ thuộc trạng thái:

| `profile_status` | Chế độ sửa (FE `getEditMode`) | BE xử lý trong `upsertProfile` |
|---|---|---|
| `INCOMPLETE`, `REJECTED` | `full`: sửa mọi trường | Ghi mọi trường |
| `PENDING` | `locked`: không sửa | Ném `TUTOR_PROFILE_PENDING` (1030, 409) |
| `ACTIVE` | `restricted`: khóa họ tên, ngày sinh, giới tính, quê, trường, chuyên ngành (`LOCKED_FIELDS_WHEN_ACTIVE`) | `updateAllowedFieldsOnly()` (dòng 163): chỉ ghi SĐT, ảnh, địa chỉ, học vấn, giới thiệu, video + 6 danh sách con; trường bị khóa **bỏ qua, không báo lỗi** |
| `INACTIVE` | `locked` | (FE chặn; BE coi như sửa đầy đủ vì không có nhánh riêng) |

**★ Máy trạng thái gắn hàm** — `tutors.profile_status` nhìn từ phía gia sư

```text
              ① upsertProfile() (sửa mọi trường)
                   ┌──┐
                   ▼  │
 registerTutor ► INCOMPLETE ── ② submitForReview() ──► PENDING (khóa, không sửa được)
                   ▲                                     │ │
                   └──── ③ cancelProfileForReview() ─────┘ │
                                                           ├── NV approve() ──► ACTIVE ── ④ upsertProfile()
          REJECTED ◄──────────── NV reject() ──────────────┘                        (sửa hạn chế)
             └── ① sửa, rồi ② gửi lại ──► PENDING
```

**① Lưu hồ sơ** (không đổi trạng thái)
```text
FE   TutorProfile.persist() → upload ảnh, bằng cấp (MinIO) → apiSubmitTutorProfile
API  POST /api/v1/tutors/me/profile
SVC  TutorProfileService.upsertProfile()
       PENDING → TUTOR_PROFILE_PENDING | ACTIVE → ④ | còn lại: ghi mọi trường
       → 6 hàm update...(): xóa danh sách cũ, chèn lại
```
**② Gửi duyệt: `INCOMPLETE/REJECTED → PENDING`**
```text
FE   handleSubmitForReview → persist(data, true) → apiSubmitProfileForReview
API  POST /api/v1/tutors/me/profile/submit
SVC  submitForReview()   PENDING/ACTIVE → lỗi 1012 → PENDING + submitted_at, xóa kết quả duyệt cũ
```
**③ Rút duyệt: `PENDING → INCOMPLETE`** (có API, chưa có nút)
```text
API  POST /api/v1/tutors/me/profile/cancel       SVC  cancelProfileForReview()
```
**④ Sửa khi đã `ACTIVE`**
```text
SVC  upsertProfile() → updateAllowedFieldsOnly()
       khóa họ tên, ngày sinh, giới tính, quê, trường, ngành (bỏ qua, không báo lỗi)
```
Ngoài máy trạng thái: `setOpenToTeaching()` (`PATCH /me/open-to-teaching`) chỉ bật/tắt nhận lớp.

**② DB**
| Bảng | Cột chính | Ràng buộc / ghi chú |
|---|---|---|
| `users` | `full_name`, `date_of_birth`, `gender`, `phone`, `avatar_url` | `users_phone_key` UNIQUE (service kiểm tra trước, báo `PHONE_EXISTED` 1300) |
| `tutors` | `address`, `hometown`, `university`, `major`, `education_status`, `bio`, `video_url`, `profile_status`, `rejection_reason`, `reviewed_by`, `reviewed_at`, `submitted_at`, `is_open_to_teaching` | `chk_tutors_education_status` (`STUDENT/GRADUATED/LECTURER`); index `idx_tutors_pending (profile_status, submitted_at)` cho hàng đợi duyệt; partial index `idx_tutors_open_teaching` |
| `tutor_service_areas` | `province` (bắt buộc), `district` | FK CASCADE |
| `tutor_specialties` | `specialty`, `grade_level`, `credential_id`, `is_verified`, `verified_by`, `verified_at` | FK `credential_id → tutor_credentials` ON DELETE SET NULL |
| `tutor_prices` | `teaching_mode`, `price_per_session` `numeric(12,0)`, `program` | `chk_tutor_prices_price_positive`, `chk_tutor_prices_teaching_mode` |
| `tutor_availabilities` | `day_of_week`, `time_slot` | `chk_tutor_availabilities_day` (1–7), `chk_..._slot`, `uq_tutor_availabilities` |
| `tutor_credentials` | `credential_type` (`CERTIFICATE/ACHIEVEMENT`), `title`, `score`, `file_url` (NOT NULL), `is_verified` | `chk_tutor_credentials_type` |
| `tutor_experiences` | `role`, `organization`, `period` | FK CASCADE |

Tệp ảnh và bằng cấp nằm trên **MinIO** (thư mục `avatars/`, `credentials/`); DB chỉ giữ URL.

**③ BE theo lớp**
| Lớp | File · hàm | Mô tả |
|---|---|---|
| Controller | `BE/module/tutor/controller/TutorProfileController.java` (`/api/v1/tutors`, mọi hàm `@PreAuthorize("hasRole('TUTOR')")`) | `GET /me/profile` (dòng 51) lấy hồ sơ · `POST /me/profile` (63) lưu · `POST /me/profile/avatar` (80) · `POST /me/profile/credentials/upload` (95, nhiều tệp) · `POST /me/profile/submit` (110) gửi duyệt · `PATCH /me/open-to-teaching` (122) · `POST /me/profile/cancel` (136) rút duyệt.<br>Không nhận `tutorId` từ URL: luôn lấy người dùng từ JWT nên gia sư chỉ sửa được hồ sơ của mình. Trả thẳng DTO, **không bọc `ApiResponse`** (R17). |
| DTO | `api/request/TutorProfileUpsertRequest.java` | Trường đơn (họ tên, ngày sinh, SĐT, trường, ngành, giới thiệu...) + 6 danh sách lồng: khu vực dạy, chuyên môn, giá, lịch rảnh, bằng cấp, kinh nghiệm. |
| DTO | `api/response/TutorProfileResponse.java` | Có `profileStatus`, `rejectionReason`, `openToTeaching` để FE hiện banner trạng thái. |
| Service | `BE/module/tutor/service/TutorProfileService.java` · `getProfile()` (dòng 53, `readOnly`) | Lấy `userId` từ JWT, đọc `users` và `tutors`, không thấy thì `TUTOR_PROFILE_NOT_FOUND`, rồi mapper gom thành DTO. |
| Service | `upsertProfile()` (dòng 66) | Hàm lưu hồ sơ, xử lý theo trạng thái:<br>• Chưa có bản ghi `tutors` thì tạo `INCOMPLETE`.<br>• `PENDING`: từ chối sửa (`TUTOR_PROFILE_PENDING`).<br>• `ACTIVE`: chuyển sang `updateAllowedFieldsOnly`.<br>• `INCOMPLETE`/`REJECTED`: sửa mọi trường. Trường đơn **chỉ ghi khi khác `null`**; riêng SĐT qua `changePhone`. Sau đó thay cả 6 danh sách. |
| Service | `updateAllowedFieldsOnly()` (dòng 163) | Hồ sơ đã duyệt chỉ sửa được SĐT, ảnh, địa chỉ, tình trạng học, giới thiệu, video và 6 danh sách. Họ tên, ngày sinh, giới tính, quê quán, trường, ngành trong request **bị lặng lẽ bỏ qua**, không báo lỗi. |
| Service | `changePhone()` (dòng 151) | SĐT mới khác số cũ mà đã có người dùng khác → `PHONE_EXISTED`. |
| Service | `updateServiceAreas/Specialties/Prices/Credentials/Experiences` (dòng 304–438) | Kiểu **xóa hết rồi chèn lại** (`deleteByTutorId` + `saveAll`).<br>**Lưu ý:** xóa chạy trước khi kiểm tra danh sách rỗng, nên request không gửi một danh sách thì dữ liệu cũ của danh sách đó **mất hết**. FE luôn gửi đủ nên không lộ, nhưng gọi API trực tiếp thì có thể bị.<br>Chuyên môn và bằng cấp chèn mới luôn có `is_verified=false` (R15). |
| Service | `updateAvailabilities()` (dòng 360) | Cùng ý tưởng nhưng đọc dòng cũ, `deleteAll` rồi `flush()` để lệnh xóa xuống DB trước khi chèn, tránh vướng UNIQUE `(tutor_id, day_of_week, time_slot)`. |
| Service | `updateCredentials()` (dòng 385) | Mỗi bằng cấp bắt buộc có `fileUrl` (tải lên trước bằng endpoint upload), thiếu thì ném `IllegalArgumentException`. |
| Service | `uploadAvatar()` (203), `uploadCredentialFiles()` (213) | Đẩy tệp lên MinIO (thư mục `avatars` / `credentials`) và chỉ **trả URL**; chưa ghi DB. URL được FE đưa vào request lưu hồ sơ sau đó. |
| Service | `submitForReview()` (dòng 231) | Đang `PENDING`/`ACTIVE` → `TUTOR_PROFILE_ALREADY_SUBMITTED` (1012, 409). Ngược lại đặt `PENDING`, xóa `rejection_reason`, `reviewed_by`, `reviewed_at`, ghi `submitted_at`. **Không kiểm hồ sơ đủ thông tin** (R13). |
| Service | `cancelProfileForReview()` (dòng 280) | Chỉ khi `PENDING` (không thì `TUTOR_PROFILE_NOT_PENDING` 1031) → về `INCOMPLETE`, xóa thông tin duyệt cũ. Giao diện chưa gọi (R12). |
| Service | `setOpenToTeaching()` (dòng 263) | Chỉ bật/tắt `is_open_to_teaching`; không đổi `profile_status` và không kiểm trạng thái. |
| Service | `BE/module/tutor/service/impl/MinIOStorageService.java` · `uploadFile()` (135), `validateFile()` (224) | Chặn tệp rỗng, > 50MB, kiểu khác ảnh (jpeg/png/gif/webp), PDF, video (mp4/mpeg/quicktime). Kiểm theo `Content-Type` client gửi. |
| Mapper | `BE/module/tutor/service/TutorProfileMapper.java` · `mapToResponse()` (73) | Viết tay: gom `User` + `Tutor` + 6 danh sách thành DTO trả về FE. |
| Repository | `TutorRepository`, `UserRepository` (`existsByPhone`), 6 repository bảng con (`findByTutorId`, `deleteByTutorId`, `saveAll`) | JPA. |
| Entity | `Tutor` và 6 bảng con (`BE/module/tutor/domain/`); enum `ProfileStatus`, `TeachingMode`, `TimeSlot`, `CredentialType`, `EducationStatus` | `profileStatus` lưu dạng chuỗi, so với `ProfileStatus.X.name()`. |

**④ FE**
| Lớp | File | Ghi chú |
|---|---|---|
| Route / Page | `FE/App.jsx` dòng 294 `/tutor/profile` → `FE/pages/tutor/TutorProfile.jsx` · `persist()` (dòng 86), `handleSave()`, `handleSubmitForReview()` (dòng 157), `handleToggleOpenToTeaching()` | `persist(data, thenSubmit)` chạy 5 bước: kiểm tra → tải ảnh → tải tệp bằng cấp mới, ghép URL → `apiSubmitTutorProfile` → (nếu gửi duyệt) `apiSubmitProfileForReview` |
| Component | `FE/components/tutor/profile/ProfileView.jsx`, `ProfileEditForm.jsx`, `ProfileStatusBanner.jsx` (banner lý do từ chối), `ProfileCompletionCard.jsx` (% hoàn thiện), `sections/` | |
| Model | `FE/lib/tutorProfileModel.js` · `PROFILE_STATUS`, `LOCKED_FIELDS_WHEN_ACTIVE` (dòng 22), `getEditMode()` (dòng 56), `validate()` (dòng 243), `validateRows()` (dòng 288), `validateCollections()` (dòng 316), `buildUpsertPayload()` (dòng 199) | Bắt buộc ≥ 1 khu vực dạy và ≥ 1 khung giờ rảnh; chuyên môn và bằng cấp **không bắt buộc**. Có `tutorProfileModel.test.js` |
| API | `FE/lib/tutorApi.js` · `apiGetTutorProfile` (105), `apiSubmitTutorProfile` (266), `uploadTutorAvatar` (196), `uploadTutorCredentials` (230), `apiSubmitProfileForReview` (353), `apiSetOpenToTeaching` (323), `cancelProfileForReview` (293) | |

**⑤ Một thao tác:** Gia sư bấm "Gửi duyệt" → `handleSubmitForReview` → `persist(data, true)` → `POST /me/profile/credentials/upload` (MinIO, nhận URL) → `POST /me/profile` (xóa/chèn lại 6 bảng con, bằng cấp `is_verified=false`) → `POST /me/profile/submit` → UPDATE `tutors SET profile_status='PENDING', rejection_reason=NULL, submitted_at=now()` (demo bước 4, Q3).

**⑥ Điểm cần biết**
- **Backend không kiểm tra hồ sơ đủ thông tin khi gửi duyệt**: `submitForReview` chỉ xét trạng thái. Việc bắt buộc (họ tên, ngày sinh, khu vực, lịch rảnh...) do FE (`validate`, `validateCollections`) và người duyệt đảm nhận. Gọi API trực tiếp thì gửi duyệt được hồ sơ trống.
- **Hàm "Rút duyệt" có ở BE (`/me/profile/cancel`) và có hàm `cancelProfileForReview` trong `tutorApi.js`, nhưng chưa trang nào gọi.** Nếu hội đồng hỏi gia sư rút hồ sơ thế nào: API có, giao diện chưa nối.
- Gia sư `ACTIVE` sửa danh sách bằng cấp/chuyên môn thì các dòng bị xóa và chèn lại với `is_verified=false`, nhưng trạng thái vẫn `ACTIVE` (không phải duyệt lại). Đây là chỗ hở BR-04; xem Mục 6.
- Tệp tải lên MinIO trước khi lưu hồ sơ; nếu lưu hồ sơ lỗi thì tệp còn lại trên MinIO (không dọn như phần khiếu nại).
- Chặn kiểu tệp dựa vào `Content-Type` trình duyệt gửi lên, không đọc nội dung tệp.

<a id="c1"></a>

### C1. Nhân viên hỗ trợ duyệt hồ sơ gia sư

[↑ Về bảng phạm vi](#pham-vi)

**① Nghiệp vụ & sơ đồ:** FR-07, BR-04; SM Hình 2.10; Hình 4.22. NV xem hồ sơ và tệp minh chứng, quyết định **Duyệt** hoặc **Từ chối kèm lý do**; sau này có thể **Ngưng / Mở lại** hoạt động.

**Máy trạng thái `tutors.profile_status` và hàm thực hiện mỗi mũi tên** (nói được bảng này là trả lời được hầu hết câu về SM):
| Từ | Đến | Ai | Hàm | Sai trạng thái thì |
|---|---|---|---|---|
| (mới) | `INCOMPLETE` | Khách đăng ký | `AuthenticationService.registerTutor()` | — |
| `INCOMPLETE` / `REJECTED` | `PENDING` | Gia sư | `TutorProfileService.submitForReview()` | `TUTOR_PROFILE_ALREADY_SUBMITTED` 1012 / 409 |
| `PENDING` | `INCOMPLETE` | Gia sư rút | `TutorProfileService.cancelProfileForReview()` | `TUTOR_PROFILE_NOT_PENDING` 1031 / 409 |
| `PENDING` | `ACTIVE` | NV / Admin | `AdminTutorService.approve()` | `TUTOR_PROFILE_NOT_PENDING` 1031 / 409 |
| `PENDING` | `REJECTED` | NV / Admin | `AdminTutorService.reject()` | `TUTOR_PROFILE_NOT_PENDING` 1031 / 409; thiếu lý do → `MISSING_REJECTION_REASON` 1033 / 400 |
| `ACTIVE` ⇄ `INACTIVE` | | NV / Admin | `AdminTutorService.updateStatus()` | `INVALID_STATUS_TRANSITION` 1032 / 409 |

Cột cuối là bằng chứng cho câu "chuyển sai trạng thái thì sao": BE kiểm tra trạng thái hiện tại trước khi đổi, và ràng buộc `chk_tutors_profile_status` ở DB chặn giá trị ngoài 5 trạng thái.

**★ Máy trạng thái gắn hàm (đọc phần này trước để hình dung luồng)** — `tutors.profile_status`

```text
 registerTutor()
       ▼
  INCOMPLETE ── ① submitForReview() ──► PENDING ── ③ approve() ──► ACTIVE ⇄ INACTIVE
       ▲                                 │  ▲                        ⑤ updateStatus()
       └──── ② cancelProfileForReview() ─┘  │
                                            │ ① gửi lại
                         REJECTED ◄── ④ reject() ── (từ PENDING)
                             └──────────────┘
```

**① `INCOMPLETE/REJECTED → PENDING`: gia sư gửi duyệt**
```text
FE   TutorProfile.jsx  handleSubmitForReview → persist(data, true)
API  POST /api/v1/tutors/me/profile  rồi  POST /api/v1/tutors/me/profile/submit
SVC  TutorProfileService.submitForReview()
       đang PENDING/ACTIVE → TUTOR_PROFILE_ALREADY_SUBMITTED
       → PENDING, xóa rejection_reason / reviewed_by / reviewed_at, ghi submitted_at
```
**② `PENDING → INCOMPLETE`: gia sư rút** (có API, giao diện chưa gọi)
```text
API  POST /api/v1/tutors/me/profile/cancel
SVC  TutorProfileService.cancelProfileForReview()   không PENDING → TUTOR_PROFILE_NOT_PENDING
```
**③ `PENDING → ACTIVE`: NV duyệt**
```text
FE   TutorPanel.approve() → runEach(apiApproveTutor)
API  POST /api/v1/tutors/{id}/approve
CTL  AdminTutorController → adminTutorService.approve(id)
SVC  AdminTutorService.approve()
       1. getPendingTutor()           không PENDING → TUTOR_PROFILE_NOT_PENDING (409)
       2. ACTIVE, xóa lý do, ghi reviewed_by + reviewed_at
       3. mọi chuyên môn và bằng cấp → is_verified = true
       4. audit APPROVE_TUTOR
```
**④ `PENDING → REJECTED`: NV từ chối**
```text
FE   RejectTutorModal → TutorPanel.reject(reason) → runEach(apiRejectTutor)
API  POST /api/v1/tutors/{id}/reject
SVC  AdminTutorService.reject()
       1. getPendingTutor()
       2. lý do trống → MISSING_REJECTION_REASON (400)
       3. REJECTED + rejection_reason, reviewed_by, reviewed_at
       4. audit REJECT_TUTOR
```
**⑤ `ACTIVE ⇄ INACTIVE`: ngưng / mở lại**
```text
FE   TutorPanel.toggle() → apiUpdateTutorStatus      API  PATCH /api/v1/tutors/{id}/status
SVC  AdminTutorService.updateStatus()
       chỉ ACTIVE→INACTIVE hoặc INACTIVE→ACTIVE, khác → INVALID_STATUS_TRANSITION (409)
       → audit UPDATE_TUTOR_STATUS (không đụng lớp đang dạy)
```

**② DB**
| Bảng | Cột thay đổi khi duyệt / từ chối | Ghi chú |
|---|---|---|
| `tutors` | `profile_status`, `rejection_reason` (xóa khi duyệt, ghi khi từ chối), `reviewed_by` (FK `tutors_reviewed_by_fkey` → `users`), `reviewed_at` | Hàng đợi sắp theo `submitted_at` tăng dần (chờ lâu lên đầu), index `idx_tutors_pending` |
| `tutor_specialties` | `is_verified=true`, `verified_by`, `verified_at` (chỉ khi duyệt) | FK `verified_by → users` |
| `tutor_credentials` | `is_verified=true`, `verified_by`, `verified_at` (chỉ khi duyệt) | |
| `audit_logs` | `action` = `APPROVE_TUTOR` / `REJECT_TUTOR` / `UPDATE_TUTOR_STATUS`, `entity_type='TUTOR'`, `entity_id`, `details` jsonb (`oldStatus`, `newStatus`, `reason`/`note`), `ip_address` | index `idx_audit_logs_entity (entity_type, entity_id)` |

**③ BE theo lớp**
| Lớp | File · hàm | Mô tả |
|---|---|---|
| Controller | `BE/module/tutor/controller/AdminTutorController.java` (`/api/v1/tutors` và `/api/v1/admin/tutors`; mọi hàm `hasRole('SUPPORT_STAFF') or hasRole('ADMIN')`) | `GET ?status&keyword&page&size` (50) danh sách · `GET /counts` (73) số theo trạng thái · `GET /pending` (84) · `GET /{id}` (104) chi tiết · `POST /{id}/approve` (124) · `POST /{id}/reject` (145) · `PATCH /{id}/status` (164) ngưng/mở · `PATCH /{id}` (178) sửa hồ sơ và gói lưu trữ · `GET /{id}/classes` lớp đang dạy. Controller chỉ nhận request và gọi service. |
| DTO | `TutorProfileRejectRequest` (`rejectionReason`), `TutorStatusUpdateRequest` (`status`, `note`), `TutorAdminUpdateRequest`; response `TutorPendingSummaryResponse` | Dữ liệu vào của từ chối, đổi trạng thái, sửa hồ sơ; dòng danh sách (tên, trường, chuyên môn, số lớp). |
| Service | `BE/module/tutor/service/AdminTutorService.java` · `getTutors()` (dòng 79) | 1. `status` trống hoặc `ALL` thì không lọc; `SUBMITTED` = `PENDING, ACTIVE, INACTIVE, REJECTED`; `APPROVED` = `ACTIVE, INACTIVE`; còn lại là một trạng thái.<br>2. Kẹp `size` trong 1–100, `page` ≥ 0.<br>3. `findTutorsWithFilter` lấy trang gia sư.<br>4. Nạp tên chuyên môn và số lớp đang dạy **theo lô** cho cả trang (tránh N+1).<br>5. Trả `PageResponse`. |
| | `getActiveClasses()` (dòng 111) | Gia sư không tồn tại → `TUTOR_PROFILE_NOT_FOUND`. Truy vấn SQL `classes JOIN users` lấy lớp `TRIAL/ACTIVE` (tên lớp, tên học sinh, ngày bắt đầu) để NV biết gia sư đang dạy gì trước khi ngưng. |
| | `approve()` (dòng 231, `@Transactional`) | 1. `getPendingTutor()` bắt buộc `PENDING`.<br>2. Đặt `ACTIVE`, xóa `rejection_reason`, ghi `reviewed_by`, `reviewed_at`.<br>3. Đánh dấu **mọi** chuyên môn và **mọi** bằng cấp `is_verified=true` kèm người và thời điểm xác minh.<br>4. Ghi `audit_logs` `APPROVE_TUTOR` (trạng thái cũ, mới).<br>5. Trả hồ sơ đã cập nhật.<br>Lỗi ở bước nào thì rollback cả chuỗi. |
| | `reject()` (dòng 287) | 1. `getPendingTutor()`.<br>2. Lý do trống hoặc toàn khoảng trắng → `MISSING_REJECTION_REASON`.<br>3. Đặt `REJECTED`, lưu lý do đã `trim()`, người duyệt, thời điểm.<br>4. Audit `REJECT_TUTOR` kèm lý do.<br>Kiểm trạng thái trước lý do, nên hồ sơ không còn `PENDING` thì báo lỗi trạng thái trước. |
| | `updateStatus()` (dòng 325) | Chỉ cho `ACTIVE→INACTIVE` hoặc `INACTIVE→ACTIVE`, khác thì `INVALID_STATUS_TRANSITION` (409). Lưu trạng thái, ghi audit `UPDATE_TUTOR_STATUS` kèm ghi chú nếu có. Không đụng tới lớp đang dạy. |
| | `updateProfile()` (`PATCH /{id}`) | NV/Admin sửa thay gia sư: họ tên, SĐT, trường, tình trạng học, quê, địa chỉ, giới thiệu, video (chỉ trường khác `null`). Nếu có `storageTier` thì đổi gói lưu trữ, gói trả phí được tính hạn theo số tháng và ghi thêm một dòng lịch sử thuê bao. Audit `UPDATE_TUTOR_PROFILE`. |
| | `getPendingTutor()` (dòng 460) | Hàm chốt cửa cho duyệt/từ chối: không thấy → `TUTOR_PROFILE_NOT_FOUND`; không phải `PENDING` → `TUTOR_PROFILE_NOT_PENDING` (409). Ngăn hai NV cùng duyệt một hồ sơ hoặc duyệt lại hồ sơ đã xử lý. |
| Repository | `BE/module/tutor/repository/TutorRepository.java` · `findTutorsWithFilter()`, `countByProfileStatus(In)()`, `findPendingByProfileStatus()`, `findDetailById()`; `TutorSpecialtyRepository`, `TutorCredentialRepository` (`findByTutorId`, `saveAll`) | `findTutorsWithFilter` là `@Query` JPQL có `countQuery`: tìm theo tên/email/SĐT/trường, hồ sơ `PENDING` chờ lâu (`submittedAt` cũ) lên trước. |
| Shared | `module/audit/service/AuditLogService.log()` | Ghi một dòng `audit_logs`: ai, hành động gì, đối tượng nào, chi tiết JSON, IP. |

**④ FE**
| Lớp | File | Ghi chú |
|---|---|---|
| Route / Page | `FE/App.jsx` dòng 370: `/support-staff/tutors` → `FE/pages/support-staff/people/SupportStaffTutors.jsx` | Gọi `apiGetTutorCounts` làm số trên tab, nhúng `TutorPanel` |
| Component | `FE/pages/support-staff/people/TutorPanel.jsx` · `approve()` (dòng 81), `reject()` (88), `setActive`/`toggle()` (107) | Mặc định lọc `SUBMITTED`; **chọn nhiều hồ sơ duyệt/từ chối hàng loạt**: `runEach()` (`people/utils.js` dòng 62) gọi API cho từng hồ sơ bằng `Promise.allSettled`, rồi báo "x thành công, y lỗi" |
| Component | `TutorDrawer.jsx` | Gọi song song `apiGetTutorDetail` + `apiGetTutorClasses`; bấm vào bằng cấp để xem ảnh hoặc mở PDF |
| Component | `RejectTutorModal.jsx` | Ô lý do bắt buộc (`reason.trim()` rỗng thì không gửi) |
| Page (Admin) | `FE/pages/admin/TutorManagement.jsx` | Admin dùng cùng API |
| API | `FE/lib/tutorApi.js` · `apiGetTutors` (378), `apiGetTutorCounts` (408), `apiGetTutorDetail` (433), `apiApproveTutor` (460), `apiRejectTutor` (488), `apiUpdateTutorStatus` (517), `apiGetTutorClasses` (575) | |

**⑤ Một thao tác:** NV chọn hồ sơ → "Từ chối" → nhập lý do → `RejectTutorModal` → `TutorPanel.reject(reason)` → `runEach(apiRejectTutor)` → `POST /api/v1/tutors/{id}/reject` → `AdminTutorService.reject` → UPDATE `tutors SET profile_status='REJECTED', rejection_reason=..., reviewed_by, reviewed_at` + INSERT `audit_logs(REJECT_TUTOR)` → gia sư thấy lý do trên `ProfileStatusBanner` (demo bước 5–7, Q3, Q8).

**⑥ Điểm cần biết**
- Duyệt đánh dấu verified **toàn bộ** chuyên môn và bằng cấp, không duyệt riêng từng tệp. NV xem tệp bằng mắt; hệ thống không tự xác thực bằng cấp (C1.4).
- Ngưng gia sư (`INACTIVE`) **không đụng tới lớp đang dạy**; chỉ chặn ứng tuyển lớp mới (`TutorClassRequestService` dòng 162 yêu cầu `ACTIVE`). Trả lời câu C1.5 bằng điểm này.
- Không có thông báo riêng cho gia sư trong `approve/reject` (chỉ có audit). Gia sư thấy kết quả khi mở trang hồ sơ. Nếu bị hỏi "gia sư biết bằng cách nào" thì trả lời đúng như vậy.

<a id="c2"></a>

### C2. Tạo và duyệt đơn lớp cần gia sư

[↑ Về bảng phạm vi](#pham-vi)

**① Nghiệp vụ & sơ đồ:** FR-10; BR-02 (tạo tài khoản phụ huynh theo SĐT), BR-06 (tin phải được NV xác nhận mới đăng), BR-07 (mỗi đơn có một NV phụ trách); SM Hình 2.11; Hình 4.21; 3 cách ghép lớp ở 2.1.3.

**Ba nguồn đơn (`class_requests.source`)** và trạng thái khởi đầu:
| `source` | Ai tạo | Nơi INSERT trong code | Trạng thái đầu | Người phụ trách ban đầu |
|---|---|---|---|---|
| `CONSULT` | Khách gửi tư vấn (A2) | `ConsultationService.submit()` | `NEW` | `autoAssign` (có thể chưa gán) |
| `POSTING` | Phụ huynh tự đăng tin | `module/messaging/service/ParentPostingService.java` dòng ~88 | `NEW` | Chưa gán / tự gán |
| `STAFF` | NV tạo hộ phụ huynh | `StaffClassRequestService.create()` | **`WORKING`** (bỏ qua `NEW`) | Chính NV đó; Admin tạo thì để trống |

**Máy trạng thái `class_requests.status` và hàm thực hiện mỗi mũi tên:**
| Từ | Đến | Ai / khi nào | Hàm | Điều kiện, lỗi |
|---|---|---|---|---|
| `NEW` | `WORKING` | NV phụ trách bấm "Bắt đầu xử lý" (đã gọi điện) | `ClassRequestAssignmentService.start()` (dòng 130) | Phải là chủ đơn (`POSTING_NOT_OWNER` 1757), phải `NEW` (`CLASS_REQUEST_INVALID_STATE` 1183) |
| `NEW`/`WORKING` | `NEW` (bỏ người phụ trách) | NV trả đơn | `release()` (dòng 112) | Chỉ khi chưa đăng |
| `WORKING` | `OPEN` | NV bấm "Đăng lớp" | `StaffClassRequestService.publish()` (dòng 273) | Phải `WORKING` (đang `NEW` thì `CLASS_REQUEST_NOT_WORKING` 1184); phải có `class_requirement` + `teaching_mode` (`CLASS_REQUEST_NOT_READY`); đơn tư vấn chưa có phụ huynh thì **tạo tài khoản phụ huynh lúc này** |
| `OPEN` | `WORKING` hoặc `NEW` | NV gỡ đăng để sửa | `unpublish()` (dòng 311) | Phải `OPEN` (`CLASS_REQUEST_NOT_PUBLISHED` 1185); **xóa** các lượt `APPLIED`, báo gia sư |
| `OPEN`/`REMATCH` | `MATCHED` | Gia sư **và** phụ huynh cùng chấp nhận hợp đồng | `module/messaging/service/ContractAcceptService.closeRequest()` (dòng 298) | Đơn chỉ đổi trạng thái (không còn cột `student_id`); lượt được chọn → `SELECTED`, các lượt `APPLIED` khác → `REJECTED`; tạo lớp `classes` ở `TRIAL` |
| `MATCHED` | (vẫn `MATCHED`) | Lớp tại nhà: **tự động** khi gia sư báo dạy thử đạt; lớp online: **tự động** khi phụ huynh đóng đủ học phí (`openClassAfterPaid`); NV cũng bấm xác nhận được | `complete()` (dòng 338) → `activateTrialClass()` (dòng 486) | Lớp phải `TRIAL` (`MATCH_REQUEST_NOT_TRIAL` 1111); **đổi lớp `TRIAL → ACTIVE` và sinh khoản phí**, không đổi trạng thái đơn |
| `MATCHED` | `REMATCH` | Dạy thử không đạt, hoặc khiếu nại chọn "Ghép lại" | `rematch()` (578) → `rematchClass()` (600) | Đóng lớp, gia sư cũ → `TERMINATED`, mở lại các lượt bị từ chối trước đó |
| mọi trạng thái chưa hủy | `CANCELLED` | NV hủy (bắt buộc lý do) | `cancel()` (662) → `cancelRequest()` (672) | Lớp đã `ACTIVE` thì chỉ hủy qua khiếu nại (`CLASS_REQUEST_CANCEL_EXPIRED` 1169) |

**Lượt ứng tuyển `class_applications.status`:** `APPLIED` (gia sư ứng tuyển, `TutorClassRequestService.apply()`) → `SELECTED` (hợp đồng được chấp nhận) / `REJECTED` (người khác được chọn, hoặc đơn bị hủy) / `TERMINATED` (gia sư bị thay khi ghép lại, không ứng tuyển lại được).

**★ Máy trạng thái gắn hàm (đọc phần này trước để hình dung luồng)**

Sơ đồ 1: đơn lớp `class_requests.status`

```text
 Khách gửi tư vấn                Phụ huynh đăng tin              NV tạo hộ
 ConsultationService.submit()    ParentPostingService            StaffClassRequestService.create()
          │                              │                                  │
          └──────────────┬───────────────┘                                  │
                         ▼                                                  │
                  ┌─────────────┐     ① start()            ┌─────────────┐  │
                  │     NEW     │ ───────────────────────► │   WORKING   │◄─┘
                  └─────────────┘ ◄─────────────────────── └─────────────┘
                     ▲  claim() /      ② release()           │         ▲
                     │  autoAssign()                ③ publish()     ④ unpublish()
                     └─ (chỉ gán người, không đổi trạng thái)▼         │
                                                           ┌─────────────┐
                                                           │    OPEN     │ ◄─ gia sư apply()
                                                           └─────────────┘
                                                                 │ ⑤ accept() hợp đồng
                                                                 ▼
                              ⑤ accept() lại               ┌─────────────┐
                  ┌─────────────┐ ───────────────────────► │   MATCHED   │
                  │   REMATCH   │ ◄─────────────────────── └─────────────┘
                  └─────────────┘     ⑦ rematchClass()           │ ⑥ kết quả dạy thử (xem sơ đồ 2)

 Mọi trạng thái chưa hủy ── ⑧ cancel() ──► CANCELLED
```

Sơ đồ 2: lớp `classes.status` (xảy ra trong lúc đơn đang `MATCHED`)

```text
 accept() tạo lớp
        ▼
     TRIAL ── gia sư báo ĐẠT, lớp tại nhà ──► tutorActivateTrial() ─────────────► ACTIVE (sinh phí nhận lớp)
       │ ├─── gia sư báo ĐẠT, lớp online ──► NV request() học phí ─► phụ huynh đóng đủ ─► ACTIVE
       │ └─── NV bấm xác nhận ──────────────► complete() ────────────────────────► ACTIVE
       └───── gia sư báo KHÔNG ĐẠT ─────────► TRIAL_FAIL ─► NV quyết định: ghép lại / hủy / bác báo cáo
```

**① `NEW → WORKING`: NV bấm "Bắt đầu xử lý"**
```text
FE   ClassRequests.jsx  handleStart → apiStartClassRequest
API  POST /api/v1/class-requests/{id}/start
CTL  StaffClassRequestController → assignmentService.start(id)
SVC  ClassRequestAssignmentService.start()
       1. lockRequest(id)      SELECT ... FOR UPDATE (khóa đơn)
       2. requireOwner()       không phải người phụ trách/Admin → POSTING_NOT_OWNER
       3. status != NEW        → CLASS_REQUEST_INVALID_STATE
       4. UPDATE status='WORKING'
       5. event START + audit START_CLASS_REQUEST
```
**② `NEW/WORKING → NEW`: NV trả đơn**
```text
FE   handleRelease → apiReleaseClassRequest        API  POST /{id}/release
SVC  ClassRequestAssignmentService.release()
       khóa đơn → kiểm chủ đơn → chỉ NEW/WORKING
       → xóa assigned_staff_id, status='NEW' → event RELEASE + audit
```
**③ `WORKING → OPEN`: NV bấm "Đăng lớp"** (trước đó lưu form bằng `update()`, không đổi trạng thái)
```text
FE   handleFormSubmit → apiUpdateClassRequest rồi apiPublishClassRequest
API  PUT /{id}   rồi   POST /{id}/publish
SVC  StaffClassRequestService.publish()
       1. lockRequest + requireOwnsRequest
       2. đang NEW → CLASS_REQUEST_NOT_WORKING
       3. thiếu class_requirement hoặc teaching_mode → CLASS_REQUEST_NOT_READY
       4. chưa có parent_id → ParentAccountService.ensureParent()  (tạo tài khoản phụ huynh)
       5. UPDATE status='OPEN', parent_id, handled_by
       6. notifyParent + audit PUBLISH_CLASS_REQUEST
```
**④ `OPEN → WORKING` hoặc `NEW`: NV gỡ đăng**
```text
FE   handleUnpublish → apiUnpublishClassRequest    API  POST /{id}/unpublish?status=WORKING|NEW
SVC  StaffClassRequestService.unpublish()
       phải OPEN (không thì CLASS_REQUEST_NOT_PUBLISHED) → báo ứng viên
       → XÓA các lượt APPLIED → UPDATE status → audit
```
**⑤ `OPEN/REMATCH → MATCHED`: chọn gia sư bằng hợp đồng**
```text
     Gia sư ứng tuyển:  POST /api/v1/tutors/me/open-requests/{id}/apply
                        TutorClassRequestService.apply()        → class_applications APPLIED
     NV tạo đề xuất:    POST /api/v1/class-requests/{id}/applications/{applicationId}/contracts
                        ContractService.createByStaff()         → contracts (chờ đồng ý)
     Hai bên đồng ý:    ContractAcceptService.accept()
                          → tạo tài khoản học sinh nếu chưa có
                          → INSERT classes (TRIAL) + lịch học
                          → closeRequest(): đơn MATCHED, lượt chọn SELECTED, lượt khác REJECTED
```
**⑥ Lớp `TRIAL → ACTIVE`** (đơn vẫn `MATCHED`)
```text
Cách 1  Gia sư nộp báo cáo: POST .../classes/{id}/trial-report   TrialReportService
          ĐẠT + tại nhà  → tutorActivateTrial() → activateTrialClass()   (tự động, NV không cần bấm)
          ĐẠT + online   → chờ NV: ParentTuitionService.request() → phụ huynh đóng → openClassAfterPaid()
          KHÔNG ĐẠT      → lớp TRIAL_FAIL + tạo việc cho NV
Cách 2  NV xác nhận: POST /{id}/complete-match → complete() → activateTrialClass()
activateTrialClass(): lớp ACTIVE + active_from → tạo phí nhận lớp / công gia sư → audit, thông báo
```
**⑦ `MATCHED → REMATCH`: ghép lại**
```text
FE   handleRematchSubmit → apiRematchClassRequest   API  POST /{id}/rematch  (bắt buộc lý do)
SVC  StaffClassRequestService.rematch() → rematchClass()
       đơn MATCHED + lớp TRIAL (khiếu nại được cả ACTIVE), không thì MATCH_REQUEST_NOT_TRIAL
       → closeOpenClasses → terminateTutor (TERMINATED) → reopenRejectedApplications
       → UPDATE status='REMATCH' → audit + thông báo
```
**⑧ `→ CANCELLED`: hủy đơn**
```text
FE   handleCancelSubmit → apiCancelClassRequest     API  POST /{id}/cancel  (bắt buộc lý do)
SVC  StaffClassRequestService.cancel() → cancelRequest()
       đã hủy → lỗi; lớp đã ACTIVE → CLASS_REQUEST_CANCEL_EXPIRED (phải qua khiếu nại)
       → đóng lớp, chấm dứt gia sư, từ chối lượt APPLIED → status='CANCELLED' + cancel_reason
```

**② DB**
| Bảng | Cột chính | Ràng buộc / chỉ mục |
|---|---|---|
| `class_requests` | `source`, `status`, `parent_id`, `contact_name/phone`, `class_requirement`, `teaching_mode`, `price_per_session`, `sessions_per_week`, `session_duration_minutes`, `fee_percentage` `numeric(5,2)` mặc định 35, `duration_type` (`SHORT_TERM/REGULAR`), `province/ward/address`, `gender_requirement`, `tutor_requirement`, `preferred_schedule`, `student_grade`, `purpose` (mục tiêu học), `assigned_staff_id`, `assigned_at`, `created_by`, `handled_by`, `cancel_reason`, `unassigned_reminded_at` | `chk_class_requests_status` (6 giá trị), `chk_class_requests_source`, **`chk_class_requests_parent`** (xem A2), `chk_class_requests_fee_percentage` (0–50), `chk_class_requests_price` (> 0), `chk_class_requests_mode`, `chk_class_requests_gender_req`, `chk_class_requests_duration_type`; FK `parent_id → parents`, `assigned_staff_id/created_by/handled_by → users`; index `idx_class_requests_status_assigned (status, assigned_staff_id)` cho hộp thư NV. **Không còn `chk_class_requests_ready`** (mất theo cột `student_id` ở V3) |
| `class_request_events` | `action` (`AUTO_ASSIGN/CLAIM/RELEASE/START/TRANSFER`), `actor_id`, `target_staff_id` | Lịch sử ai nhận / trả / chuyển đơn |
| `class_applications` | `class_request_id`, `tutor_id`, `message`, `status`, `applied_at` | **`uq_class_applications (class_request_id, tutor_id)`**: một gia sư chỉ một lượt cho một đơn; `chk_class_applications_status`; FK `class_request_id` ON DELETE CASCADE |
| `parents` | `full_name`, `phone`, `user_id` | `uq_parents_phone`, `parents_user_id_key` (UNIQUE) |
| `users` (phụ huynh do hệ thống tạo) | `username = SĐT`, `phone`, `role='PARENT'`, mật khẩu mặc định, `must_change_password=true` | |
| `classes` | `contract_id`, `tutor_id`, `student_id`, `status` (`TRIAL/ACTIVE/LOCKED/COMPLETED/CANCELLED/TRIAL_FAIL`), `active_from` | **Không còn `class_request_id`** và unique `uq_classes_one_current_per_request`. Lớp nối về đơn qua hợp đồng (xem dưới bảng) |
| `platform_fee_policies` | `class_type`, `fee_percentage`, `effective_from`, `active` | Nguồn tỷ lệ phí mặc định (`GET /fee-rates`) |
| `audit_logs` | `CREATE/UPDATE/PUBLISH/UNPUBLISH/COMPLETE/REMATCH/CANCEL_CLASS_REQUEST`, `CLAIM/RELEASE/START_CLASS_REQUEST` | |

**Lớp nối về đơn thế nào (đổi từ V3, rất dễ bị hỏi)**
```text
classes.contract_id → contracts.room_id → chat_rooms.class_application_id → class_applications.class_request_id → class_requests
```
```sql
SELECT c.id AS class_id, c.status, ca.class_request_id
FROM classes c
JOIN contracts ctr ON ctr.id = c.contract_id
JOIN chat_rooms room ON room.id = ctr.room_id
JOIN class_applications ca ON ca.id = room.class_application_id
ORDER BY c.id;
```
Vì sao bỏ cột: `classes.class_request_id` và `class_requests.student_id` là bản sao của dữ liệu suy ra được. Đổi lại truy vấn dài hơn và DB mất hai ràng buộc. Code dùng chung đoạn nối ở `MatchingLifecycleSupport.CLASS_BY_REQUEST_JOIN`.

**③ BE theo lớp**
| Lớp | File · hàm | Mô tả |
|---|---|---|
| Controller | `BE/module/matching/controller/StaffClassRequestController.java` (`/api/v1/class-requests` và `/api/v1/admin/class-requests`; cả lớp `hasAnyRole('SUPPORT_STAFF','ADMIN')`) | `GET /` (64) · `/fee-rates` (79) · `/counts` (85) · `/inbox-summary` (93) · `/{id}` (101) · `/{id}/applications` (109) · `POST /` tạo (117) · `/parent-check` (128) · `PUT /{id}` (136) · `/publish` (146) · `/unpublish?status=` (158) · `/applications/{applicationId}/contracts` (175) · `/complete-match` (186) · `/rematch` (196) · `/cancel` (206) · `/assign` chỉ ADMIN (217) · `/claim` chỉ NV hỗ trợ (228) · `/release` (235) · `/start` (242). |
| DTO | `CreateClassRequest` | `parentName` bắt buộc; `phone` đúng mẫu SĐT Việt Nam; `teachingMode` `ONLINE/AT_HOME`; `pricePerSession` bắt buộc, ≥ 10.000; `feePercentage` 0–50; `sessionsPerWeek` ≥ 1; `genderRequirement` `MALE/FEMALE/ANY`. |
| DTO | `UpdateClassRequest`, `CancelClassRequest`, `RematchMatchRequest`, `ParentCheckRequest`; response `ClassRequestSummary/DetailResponse`, `ClassApplicationResponse`, `InboxSummaryResponse`, `ParentCheckResponse` | |
| Service | `StaffClassRequestService.lockRequest()` (721) | Hầu hết thao tác ghi bắt đầu bằng hàm này: `SELECT ... FOR UPDATE` khóa dòng đơn, hai người thao tác cùng lúc thì xếp hàng; không thấy → `CLASS_REQUEST_NOT_FOUND`. Sau đó `postingOwner.requireOwnsRequest` kiểm quyền. |
| | `checkParent()` (132) | Chỉ đọc: tra SĐT đã chuẩn hóa. Trả `exists`, `nameMatches` (so tên bỏ dấu, không phân biệt hoa thường), tên phụ huynh và tên các con. SĐT chưa có thì `exists=false`. Dùng cho FE cảnh báo ngay khi NV nhập. |
| | `create()` (147) | 1. `ParentResolver.resolve` tìm hoặc tạo hồ sơ phụ huynh theo SĐT.<br>2. Tên nhập khác tên chủ SĐT → `PARENT_PHONE_BELONGS_TO_OTHER`.<br>3. `ensureParent` bảo đảm có tài khoản đăng nhập.<br>4. NV tạo thì tự phụ trách; Admin tạo thì để chưa gán.<br>5. INSERT `class_requests` trạng thái **`WORKING`**; tỷ lệ phí `COALESCE(?, 40)`; "yêu cầu lớp" trống thì tự sinh từ mục tiêu, không có thì tên phụ huynh.<br>6. Audit `CREATE_CLASS_REQUEST`, trả chi tiết đơn. |
| | `update()` (213) | Chỉ sửa đơn `WORKING` hoặc `REMATCH` (đơn `NEW` → `CLASS_REQUEST_NOT_WORKING`). `REMATCH` sửa trường bị khóa → `CLASS_REQUEST_FIELD_LOCKED`. UPDATE dùng `COALESCE(?, cột)` nên chỉ ghi trường có gửi; cập nhật thông tin phụ huynh/học sinh; audit; nếu `REMATCH` thì báo cho ứng viên biết đơn đã đổi. |
| | `publish()` (273) | 1. Phải `WORKING`.<br>2. Phải có `class_requirement` và `teaching_mode` (`CLASS_REQUEST_NOT_READY`); học phí chốt sau.<br>3. Đơn tư vấn chưa có `parent_id` thì tạo phụ huynh từ `contact_name/phone`.<br>4. UPDATE `status='OPEN'`, `handled_by`.<br>5. Báo phụ huynh, audit `PUBLISH_CLASS_REQUEST`. |
| | `unpublish()` (311) | Đích là `WORKING` (mặc định) hoặc `NEW`, khác → lỗi. Đơn phải `OPEN`. Báo ứng viên, **xóa** các lượt `APPLIED` (không chuyển `REJECTED`), đổi trạng thái, audit. |
| | `complete()` (338) | Lấy lớp mới nhất của đơn (khóa dòng); phải `TRIAL` (`MATCH_REQUEST_NOT_TRIAL`) rồi gọi `activateTrialClass`. Đơn đã hủy → lỗi. |
| | `completeDirectClass()` | Như trên nhưng cho lớp tạo thẳng từ đề xuất (không có đơn). |
| | `activateTrialClass()` (486) | 1. Lớp phải có hợp đồng; lấy giá, tỷ lệ phí, số buổi **từ hợp đồng** (không cho sửa tay).<br>2. Lớp thu học phí phụ huynh mà chưa đóng → `PARENT_TUITION_UNPAID`.<br>3. Lớp `ACTIVE`, ghi `active_from`; lớp `SHORT_TERM` có `end_date` +3 tháng.<br>4. Lớp offline: tạo khoản phí nhận lớp, hạn **hôm nay + 37 ngày**. Lớp có học phí: tạo khoản chi công gia sư.<br>5. Audit, báo gia sư và học sinh. |
| | `rematch()` (578) → `rematchClass()` (600) | Đơn phải `MATCHED` và lớp `TRIAL` (khiếu nại được phép cả `ACTIVE`). Đóng lớp và phí nháp, gia sư cũ → `TERMINATED`, mở lại các lượt `REJECTED`, đơn → `REMATCH`, audit kèm lý do, báo gia sư cũ, học sinh và các gia sư được mở lại. |
| | `cancel()` (662) / `cancelForComplaint()` → `cancelRequest()` | Đã hủy rồi → lỗi. Hủy từ trang đơn mà lớp đang `ACTIVE` → `CLASS_REQUEST_CANCEL_EXPIRED` (phải qua khiếu nại). Báo ứng viên, đóng lớp đang mở, chấm dứt gia sư, từ chối lượt `APPLIED`, đơn `CANCELLED` kèm lý do, audit, báo gia sư và học sinh. |
| Service | `ClassRequestAssignmentService.claim()` (94) | Lấy advisory lock và khóa dòng đơn. Đã là chủ → `CLASS_REQUEST_ALREADY_ASSIGNED`. Đơn phải `NEW/WORKING`. Gán mình làm phụ trách (**kể cả đơn đang do NV khác giữ**), ghi event `CLAIM` + audit. |
| | `release()` (112) | Chỉ chủ đơn hoặc Admin; đơn `NEW/WORKING`. Xóa người phụ trách, đưa về `NEW`, reset cờ nhắc, event `RELEASE`. |
| | `start()` (130) | Chỉ chủ đơn hoặc Admin, đơn phải `NEW` (`CLASS_REQUEST_INVALID_STATE`); đổi `WORKING`, event `START`. |
| Service | `messaging/PostingOwnerService.requireOwnsRequest()` (58) | BR-07: chỉ NV đang phụ trách hoặc Admin được thao tác; đơn chưa gán phải "Nhận" trước, không thì `POSTING_NOT_OWNER`. |
| Service | `ParentAccountService.ensureParent()` (73) | SĐT đã có tài khoản → dùng lại. Có hồ sơ phụ huynh chưa có tài khoản → tạo tài khoản rồi gắn. Chưa có gì → tạo `users` và `parents`. |
| | `createUser()`, `feeRates()` | Tên đăng nhập là SĐT, mật khẩu mặc định, phải đổi lần đầu; SĐT đã bị tài khoản khác dùng → `PHONE_EXISTED`. `feeRates()` lấy tỷ lệ phí mới nhất còn hiệu lực cho từng loại lớp. |
| Service | `ParentResolver.resolve()` | Tìm theo SĐT, chưa có thì `INSERT ... ON CONFLICT (phone) DO NOTHING` rồi đọc lại, an toàn khi hai yêu cầu đến cùng lúc. |
| Service | `TutorClassRequestService.apply()` (78) | Gia sư phải `ACTIVE` và đang mở nhận lớp. Khóa đơn, đơn phải `OPEN`/`REMATCH`. Đã có lượt: `TERMINATED`/`REJECTED`/`APPLIED` báo lỗi riêng. Chèn `APPLIED` (UNIQUE chặn bấm hai lần), báo NV và phụ huynh. |
| Service (liên module) | `messaging/ContractService.createByStaff()` (195) | NV tạo đề xuất hợp đồng cho một lượt `APPLIED` của đơn `OPEN`/`REMATCH`; kiểm phòng chat, trùng lịch gia sư/học sinh, chặn thông tin liên hệ, đánh số phiên bản. Phần hợp đồng do thành viên khác làm. |
| | `ContractAcceptService.closeRequest()` (298) | Khi hai bên chấp nhận: đơn `MATCHED`, lượt được chọn `SELECTED`, lượt khác `REJECTED` kèm thông báo, đề xuất đang chờ khác thành `EXPIRED`. |
| Repository | `StaffClassRequestQueryRepository` (`findClassRequests` 144, `findDetailById` 178, `findApplications` 223, `getTabCounts` 227, `getInboxCounts` 243, `findEvents` 294) | SQL thuần, ghép điều kiện theo tab, từ khóa, sắp xếp. |
| Repository | `ClassApplicationRepository` (`lockRequestStatus`, `insert`, `findByRequestAndTutor`) | |

**④ FE**
| Lớp | File | Ghi chú |
|---|---|---|
| Route / Page | `FE/App.jsx`: `/support-staff/class-requests` → `FE/pages/support-staff/SupportStaffClassRequests.jsx` | File này chỉ có 1 dòng `export { default } from "../admin/ClassRequests"`: **NV và Admin dùng chung một trang**. Chọn học `ONLINE` thì form ẩn và xóa địa chỉ, chỉ học tại nhà mới bắt nhập |
| Page | `FE/pages/admin/ClassRequests.jsx` (~2.465 dòng) | Danh sách + hộp thư "Của tôi / Chưa gán / Tất cả" (`apiGetClassRequests` dòng 468, `apiGetInboxSummary` 471); tỷ lệ phí mặc định `apiGetFeeRates` (497) |
| | `handleOpenCreate()` (500), `handleFormSubmit()` (590) | Form tạo/sửa: khi nhập SĐT gọi `apiCheckParent` (442) để báo "SĐT đã có phụ huynh X, con: ..."; lưu gọi `apiCreateClassRequest` (625) hoặc `apiUpdateClassRequest` (648); "Lưu và đăng" gọi tiếp `apiPublishClassRequest` (671) |
| | `handleClaim` (969), `handleStart` (970), `handleRelease` (971), `handleUnpublish` (985) | Nhận đơn, bắt đầu xử lý, trả đơn, gỡ đăng |
| | `handlePreviewTutor` (696), `handleContractCreated` (717) | Xem hồ sơ ứng viên; tạo hợp đồng qua `components/messaging/StaffCreateContractModal.jsx` (`apiCreateStaffContract`) |
| | `handleActivateSubmit` (739), `handleRematchSubmit` (765), `handleCancelSubmit` (816) | Xác nhận dạy thử đạt (`apiCompleteClassRequest`), ghép lại, hủy (bắt buộc lý do) |
| | Component con: `ParentAccountNotice` (183, báo SĐT đã thuộc phụ huynh nào, tài khoản đã có hay sẽ được tạo), `QuickSummaryStrip` (262, dải tóm tắt học phí, tỷ lệ phí, số buổi, hình thức), `CancelCountdown` (125, nhắc lớp đã chính thức thì hủy/ghép lại phải qua trang khiếu nại) | |
| API | `FE/lib/staffClassRequestApi.js`: `apiGetClassRequests` (42), `apiGetInboxSummary` (55), `apiClaimClassRequest` (60), `apiReleaseClassRequest` (65), `apiStartClassRequest` (70), `apiGetClassRequestDetail` (80), `apiGetClassApplications` (85), `apiCheckParent` (90), `apiCreateClassRequest` (99), `apiUpdateClassRequest` (104), `apiGetFeeRates` (109), `apiPublishClassRequest` (114), `apiUnpublishClassRequest` (119), `apiCompleteClassRequest` (128), `apiRematchClassRequest` (137), `apiCreateStaffContract` (146), `apiCancelClassRequest` (155) | |
| Model | `FE/lib/postingOptions.js` (+ `.test.js`), `FE/lib/feeDefaults.js` (+ `.test.js`) | Danh mục lựa chọn của form, tỷ lệ phí mặc định |

**⑤ Luồng đầy đủ: NV tiếp nhận đơn tư vấn → gọi điện → hoàn thiện form → đăng lớp** (tiếp nối A2, đơn đang `NEW`)

```
NEW ──(Bắt đầu xử lý)──► WORKING ──(Lưu form)──► WORKING ──(Đăng lớp)──► OPEN
```

**Giai đoạn 1: NV tiếp nhận (`NEW → WORKING`)**
| # | Người / màn hình | FE | BE | DB thay đổi |
|---|---|---|---|---|
| 5 | NV mở `/support-staff/class-requests`, thấy đơn ở "Của tôi" | `ClassRequests.jsx`: `apiGetClassRequests`, `apiGetInboxSummary` | `StaffClassRequestQueryRepository.findClassRequests` | chỉ đọc |
| 5b | *Nhánh:* không ai online, đơn ở "Chưa gán" | `handleClaim` | `claim()`: advisory lock + khóa dòng | `assigned_staff_id`; event `CLAIM`. Quá 30 phút chưa ai nhận thì job báo Admin |
| 6 | NV chọn "Bắt đầu xử lý" | `handleStart` → `POST /{id}/start` | `start()`: phải là chủ đơn và đơn `NEW` | `status=WORKING`; event `START`; `audit_logs START_CLASS_REQUEST` |
| 7 | NV **gọi điện** cho phụ huynh (ngoài hệ thống), hỏi khối lớp, mục tiêu, hình thức học, số buổi, học phí, khu vực | — | — | — |

Chưa bấm "Bắt đầu xử lý" thì không sửa được đơn: `update()` trả `CLASS_REQUEST_NOT_WORKING`.

**Giai đoạn 2: NV hoàn thiện form (vẫn `WORKING`)**
| # | Người / màn hình | FE | BE | DB thay đổi |
|---|---|---|---|---|
| 8 | NV mở form bổ sung | `handleOpenEdit`: `apiGetClassRequestDetail`, điền sẵn họ tên và SĐT; tỷ lệ phí mặc định từ `apiGetFeeRates` | `GET /{id}` | chỉ đọc |
| 9 | NV nhập thông tin lớp và học sinh | `QuickSummaryStrip` tóm tắt học phí/phí; `validateForm` (học phí ≥ 10.000; khi đăng phải có hình thức học) | — | — |
| 10 | Lưu | `buildPayload` chỉ gửi trường có giá trị → `apiUpdateClassRequest` (`PUT /{id}`); SĐT đổi thì gửi thêm `contactPhone` | `update()`: khóa dòng, kiểm chủ đơn, UPDATE bằng `COALESCE` | `class_requests`: yêu cầu lớp, hình thức, học phí, số buổi, phí %, địa chỉ, `purpose`, `student_grade` (khối lớp lưu tạm khi chưa có tài khoản học sinh); `contact_name` vì chưa có `parent_id`; audit `UPDATE_CLASS_REQUEST` |

**Giai đoạn 3: NV đăng lớp (`WORKING → OPEN`)**
| # | Người / màn hình | FE | BE | DB thay đổi |
|---|---|---|---|---|
| 11 | Bấm "Đăng lớp", xác nhận trong hộp thoại "Lưu và đăng lớp" | `handleFormSubmit`: gọi **hai API nối tiếp** `PUT /{id}` rồi `apiPublishClassRequest`. Nếu "yêu cầu lớp" trống thì FE tự sinh một câu | — | — |
| 12 | Kiểm tra điều kiện | — | `publish()`: chủ đơn; đơn `WORKING`; có `class_requirement` và `teaching_mode` | — |
| 13 | Tạo tài khoản phụ huynh | — | `ensureParent(contact_name, contact_phone)` | `users` (username = SĐT, mật khẩu mặc định, `must_change_password=true`) + `parents`; SĐT đã có thì dùng lại |
| 14 | Đăng | — | UPDATE trạng thái, thông báo, audit | `status=OPEN`, `parent_id`, `handled_by`; `notifications`; audit `PUBLISH_CLASS_REQUEST` |
| 15 | NV đọc tài khoản cho phụ huynh | popup hiện SĐT + mật khẩu mặc định (đơn tư vấn chưa có phụ huynh trước đó) | `ClassRequestDetailResponse.parentInitialPassword` | — |
| 16 | Gia sư thấy lớp và ứng tuyển | trang lớp đang tuyển | `TutorClassRequestService.apply` | `class_applications(APPLIED)` |

**Kiểm chứng trên DBeaver** (chạy lại sau mỗi giai đoạn):
```sql
SELECT id, source, status, contact_name, parent_id, assigned_staff_id, teaching_mode, price_per_session
FROM class_requests WHERE contact_phone = '0912345678' ORDER BY id DESC;

SELECT e.action, e.actor_id, e.target_staff_id, e.created_at
FROM class_request_events e JOIN class_requests cr ON cr.id = e.class_request_id
WHERE cr.contact_phone = '0912345678' ORDER BY e.id;
```

**Câu dễ bị hỏi về luồng này**
- *Lúc nào phụ huynh có tài khoản?* Với đơn tư vấn là lúc **đăng lớp**; đơn NV tự tạo thì ngay lúc tạo.
- *Lưu được nhưng đăng lỗi thì sao?* Hai request là hai transaction riêng: thông tin đã lưu, đơn vẫn `WORKING`, sửa rồi đăng lại.
- *SĐT đã thuộc phụ huynh khác tên?* `create()` chặn, nhưng `publish()` chỉ gọi `ensureParent` và gắn vào hồ sơ sẵn có, **không so tên**.

**⑥ Điểm cần biết**
- Module này **không có Entity/JpaRepository cho `class_requests`**: SQL trực tiếp. Chuẩn bị câu trả lời vì sao (mục 2.0).
- Chống đua: mọi thao tác ghi đều `SELECT ... FOR UPDATE` dòng đơn; gán/nhận đơn thêm advisory lock; DB còn `uq_class_applications`. Ràng buộc "một đơn một lớp đang mở" **đã mất ở V3**, giờ chỉ dựa vào code và khóa dòng.
- Đơn do NV tạo **bỏ qua `NEW`**, vào thẳng `WORKING` vì NV đã nói chuyện với phụ huynh.
- `MATCHED` đạt được khi **hợp đồng được hai bên chấp nhận**, không phải khi NV bấm "hoàn tất". Plan cũ ghi sai chỗ này, đã sửa.
- Tỷ lệ phí mặc định không thống nhất: DTO mặc định 35, câu INSERT trong `create()` dùng `COALESCE(?, 40)`, cột DB mặc định 35. Thực tế FE luôn gửi tỷ lệ lấy từ `/fee-rates` nên không lộ ra.
- Gỡ đăng **xóa** lượt `APPLIED` (không chuyển `REJECTED`), nên đăng lại thì gia sư phải ứng tuyển lại.

<a id="c3"></a>

### C3. Tiếp nhận và giải quyết khiếu nại

[↑ Về bảng phạm vi](#pham-vi)

**① Nghiệp vụ & sơ đồ:** FR-29, FR-30; BR-18 → BR-23; **Hình 2.1 Activity "khiếu nại – hủy lớp – hoàn tiền"**; SM Hình 2.14. Phụ huynh hoặc gia sư liên hệ trung tâm; **NV hỗ trợ lập đơn** cho một lớp đang dạy thử hoặc trong tháng đầu học chính thức, chọn mong muốn **Hủy lớp** hoặc **Ghép lại**. Khi giải quyết, NV chốt tình huống và số buổi đã dạy; hệ thống tính tiền. Khoản nào phải chuyển thì **Kế toán** chuyển và nộp biên lai.

**Máy trạng thái `complaints.status` và hàm thực hiện mỗi mũi tên:**
| Từ | Đến | Ai | Hàm | Điều kiện |
|---|---|---|---|---|
| (mới) | `PENDING` | NV / Admin | `ComplaintService.create()` (dòng 201) | Lớp chưa có đơn mở (BR-19); lớp còn trong hạn (BR-18) |
| `PENDING` | `PENDING` (sửa) | NV / Admin | `update()` (244) | |
| `PENDING` | `CANCELLED` | NV / Admin (rút đơn) | `cancel()` (266) | Lớp giữ nguyên |
| `PENDING` | `REJECTED` | NV phụ trách lớp / Admin | `reject()` (277) | Bắt buộc lý do; lớp giữ nguyên |
| `PENDING` | `RESOLVED` | NV phụ trách lớp / Admin | `resolve()` (319) | Không phát sinh khoản nào kế toán phải chuyển |
| `PENDING` | `PROCESSING` | NV phụ trách lớp / Admin | `resolve()` | Có khoản hoàn phụ huynh, hoàn phí gia sư, hoặc chi công gia sư |
| `PROCESSING` | `NEEDS_INFO` | Kế toán trả lại (sai tài khoản…) | `RefundService.reject()` (171) | Bắt buộc lý do |
| `NEEDS_INFO` | `PROCESSING` | NV sửa thông tin nhận tiền | `ComplaintService.updateTransferInfo()` (454) | Tạo **khoản chuyển mới**, khoản cũ giữ `REJECTED` làm lịch sử |
| `PROCESSING` | `RESOLVED` | Kế toán nộp biên lai khoản cuối | `RefundService.pay()` (94) → `ComplaintSettlementCloser.closeIfSettled()` | Khi không còn khoản `disbursements` nào `PENDING` |

**Tình huống (`case_type`)** do `ComplaintTargetEvaluator.evaluate()` (dòng 41) quyết định theo trạng thái lớp: lớp `TRIAL` → chỉ `TRIAL` (không phát sinh tiền); lớp `ACTIVE` trong hạn (hoặc lớp online còn ghi `TRIAL` nhưng phụ huynh đã đóng học phí) → `FIRST_MONTH_CANCEL`; quá hạn → không được khiếu nại (`COMPLAINT_WINDOW_EXPIRED`). Hạn = `activeFrom.plusMonths(1)` (`windowEnd`, dòng 79). **Hướng xử lý (`request_outcome`):** `CANCELLED` luôn được; `REMATCH` chỉ khi lớp có đơn `class_request`.

**★ Máy trạng thái gắn hàm (đọc phần này trước để hình dung luồng)** — `complaints.status`

```text
 create()
    ▼
 PENDING ── ② update() (sửa, giữ PENDING)
    ├── ③ cancel()  ──► CANCELLED
    ├── ④ reject()  ──► REJECTED
    └── ⑤ resolve() ──┬── không có tiền phải chuyển ──► RESOLVED
                      └── có tiền phải chuyển ──────► PROCESSING
                                                       │   ▲
                        ⑥ RefundService.reject()       ▼   │ ⑦ updateTransferInfo()
                        (kế toán trả lại)            NEEDS_INFO

 PROCESSING ── ⑧ RefundService.pay() khoản cuối → closeIfSettled() ──► RESOLVED
```

Khoản tiền `disbursements.status`: `PENDING ── pay() ──► PAID`; `PENDING ── reject() ──► REJECTED` (giữ làm lịch sử).

**① Lập đơn → `PENDING`**
```text
FE   ComplaintFormModal + ClassPicker → apiCreateComplaint     API  POST /api/v1/complaints
SVC  ComplaintService.create()
       khóa lớp → lớp đã có đơn mở → COMPLAINT_ALREADY_OPEN → kiểm hạn (requireEligible)
       → đếm số buổi → lưu PENDING, received_by → audit
```
**②③ Sửa / rút đơn** (chỉ khi `PENDING`)
```text
API  PUT /{id}            SVC  ComplaintService.update()   giữ PENDING
API  POST /{id}/cancel    SVC  ComplaintService.cancel()   → CANCELLED, lớp giữ nguyên
```
**④ `PENDING → REJECTED`**
```text
FE   RejectComplaintModal → apiRejectComplaint                 API  POST /{id}/reject
SVC  ComplaintService.reject()
       lý do bắt buộc → phải PENDING → NV phụ trách lớp hoặc Admin → REJECTED + lý do → báo người lập
```
**⑤ `PENDING → PROCESSING/RESOLVED`: giải quyết**
```text
FE   ResolveComplaintModal: apiPreviewComplaint (xem tiền) → ConfirmModal → apiResolveComplaint
API  POST /{id}/preview   rồi   POST /{id}/resolve (multipart, kèm minh chứng)
SVC  ComplaintService.resolve()
       1. đủ tình huống, số buổi, hướng xử lý; kiểm tệp
       2. khóa đơn (PENDING) → kiểm quyền → khóa lớp → ComplaintTargetEvaluator
       3. SettlementCalculator.calculate()   tính tiền
       4. closeClass()   CANCELLED → cancelForComplaint() | REMATCH → rematchClass()
       5. applyMoney()   tạo / sửa khoản tiền
       6. có việc cho kế toán → PROCESSING, không thì RESOLVED
       7. lưu minh chứng lên MinIO → audit → báo kế toán
```
**⑥ `PROCESSING → NEEDS_INFO`: kế toán trả lại**
```text
FE   RefundProcessModal → apiRejectRefund          API  POST /api/v1/refunds/{id}/reject
SVC  RefundService.reject()   lý do bắt buộc → khoản REJECTED, đơn NEEDS_INFO → báo người lập
```
**⑦ `NEEDS_INFO → PROCESSING`: NV sửa tài khoản**
```text
FE   TransferInfoModal → apiUpdateTransferInfo     API  PUT /{id}/transfer-info
SVC  ComplaintService.updateTransferInfo()   tạo khoản chuyển MỚI → đơn PROCESSING → báo kế toán
```
**⑧ `PROCESSING → RESOLVED`: kế toán chuyển tiền**
```text
FE   RefundProcessModal → apiPayRefund             API  POST /api/v1/refunds/{id}/pay (biên lai)
SVC  RefundService.pay()
       biên lai hợp lệ → khóa khoản PENDING → kế toán ≠ người lập → không vượt tiền đã thu
       → PAID → ComplaintSettlementCloser.closeIfSettled()  hết khoản PENDING → RESOLVED
```

**② DB**
| Bảng | Cột chính | Ràng buộc / chỉ mục |
|---|---|---|
| `complaints` | `class_id`, `class_request_id`, `complainant_name/phone/role` (`PARENT/TUTOR/STUDENT`), `complaint_content`, `desired_outcome` (mong muốn lúc lập), `case_type`, `sessions_taught`, `request_outcome` (kết quả khi giải quyết), `status`, `resolution`, `reject_reason`, `received_by`, `resolved_by`, `resolved_at` | `chk_complaints_status` (6 giá trị: thêm `CANCELLED`), `chk_complaints_case_type`, `chk_complaints_outcome`, `chk_complaints_desired_outcome`, `chk_complaints_role`, `chk_complaints_sessions_taught` (≥ 0), `chk_complaints_target` (phải có `class_id` hoặc `class_request_id`), **`chk_complaints_resolved`** (`RESOLVED` phải có `resolved_by` + `resolved_at`); **unique index `uq_complaints_one_open_per_class (class_id) WHERE desired_outcome IS NOT NULL AND status IN ('PENDING','PROCESSING','NEEDS_INFO')`**: BR-19 được chặn **ngay ở DB**, không chỉ ở code |
| `complaint_attachments` | `complaint_id`, `file_url`, `file_name`, `uploaded_by` | FK `complaint_id` ON DELETE CASCADE |
| `disbursements` (Entity Java tên `Refund`) | `complaint_id`, `payment_id`, `type` (`PARENT_REFUND/TUTOR_FEE_REFUND/TUTOR_PAYOUT/ABNORMAL_REFUND`), `amount`, `paid_amount`, `recipient_name`, `bank_name`, `bank_account_number`, `status` (`PENDING/PAID/REJECTED`), `reject_reason`, `proof_url`, `requested_by`, `processed_by`, `processed_at` | **`chk_disbursements_separation_of_duties`** (`processed_by <> requested_by`: người lập ≠ người chuyển, BR-22); **`chk_disbursements_paid`** (`PAID` phải có `paid_amount`, `proof_url`, `processed_by`, `processed_at`); `chk_disbursements_paid_amount` (≤ `amount`); `chk_disbursements_rejected` (phải có lý do); `chk_disbursements_bank` (khoản chuyển phải có tài khoản); `chk_disbursements_source`; unique `uq_disbursements_one_open_or_paid_per_type (payment_id, type)` |
| `classes`, `class_requests`, `class_applications` | Bị đổi khi hủy lớp / ghép lại (qua `StaffClassRequestService`) | |
| `payments` | Khoản chưa đóng được sửa số tiền hoặc hủy (`CANCELLED`) | |
| `users`, `tutors` | Khóa gia sư bỏ lớp: cả hai thành `INACTIVE` (`SettlementRepository.lockTutor`, dòng 81) | |
| `audit_logs` | `CREATE/UPDATE/CANCEL/REJECT/RESOLVE_COMPLAINT`, `UPDATE_TRANSFER_INFO`, `LOCK_TUTOR_BY_COMPLAINT`, `PAY_REFUND`, `REJECT_REFUND` | |

Tệp minh chứng ở MinIO thư mục `complaints/evidence`, biên lai ở `refunds/proofs`. Giới hạn biên lai và minh chứng: ≤ 5MB, `image/jpeg`, `image/png`, `application/pdf` (`application.yaml` dòng 38–39).

**③ BE theo lớp**
| Lớp | File · hàm | Mô tả |
|---|---|---|
| Controller | `BE/module/complaint/controller/ComplaintController.java` (`/api/v1/complaints`) | Xem (`GET /` 54, `/counts` 68, `/{id}` 96): NV hỗ trợ, Admin, Kế toán. Còn lại chỉ NV hỗ trợ và Admin: `/eligible-classes` (76), `/estimate` (85), `POST /` (103), `PUT /{id}` (112), `/preview` (121), `/resolve` multipart (130), `/reject` (153), `/tutor-classes` (161), `/lock-tutor` (168), `/transfer-info` (176), `/cancel` (185). |
| Controller | `BE/module/complaint/controller/RefundController.java` (`/api/v1/refunds`, Kế toán/Admin) | `GET /` (36), `/counts` (46), `/{id}` (54), `POST /{id}/pay` kèm biên lai (61), `/{id}/reject` (70). |
| DTO | `ComplaintCreate/Update/Preview/RejectRequest`, `TransferInfoRequest`, `RefundRejectRequest`; response `ComplaintDetailResponse`, `SettlementPreviewResponse`, `EligibleClassResponse`, `ComplaintEstimateResponse`, `RefundResponse` | `record ResolveCommand` (dòng 103) gom các trường multipart của thao tác giải quyết. |
| Service | `ComplaintService.create()` (201, `@Transactional`) | 1. `loadClassContext(classId, forUpdate=true)`: khóa lớp; không thấy → `CLASS_NOT_FOUND`.<br>2. Lớp đã có đơn đang mở → `COMPLAINT_ALREADY_OPEN` (BR-19).<br>3. `requireEligible`: còn hạn và mong muốn (hủy/ghép lại) hợp lệ.<br>4. Số buổi: lấy số NV nhập, không có thì lớp `ACTIVE` đếm bằng `SessionCounter`, còn lại 0.<br>5. Tình huống (nếu gửi) phải nằm trong danh sách hợp lệ (`COMPLAINT_CASE_INVALID`).<br>6. Lưu `PENDING`, `received_by`; audit. |
| | `update()` (244) | Chỉ đơn `PENDING` theo luồng mới; kiểm hạn theo **ngày lập đơn**; sửa thông tin người khiếu nại, mong muốn, nội dung; audit. |
| | `cancel()` (266) | `PENDING` → `CANCELLED` (rút đơn), lớp giữ nguyên; audit. |
| | `reject()` (277) | Bắt buộc lý do; đơn `PENDING`; người thao tác phải là NV phụ trách lớp hoặc Admin. Ghi `REJECTED`, lý do, người và thời điểm; audit; báo người lập đơn. Lớp giữ nguyên. |
| | `preview()` (298, chỉ đọc) | Đơn `PENDING`; đánh giá tình huống rồi `calculate` để trả số tiền (hoàn phụ huynh, công gia sư, phí còn nộp, hoàn phí) và cờ cần nhập tài khoản nào. Không ghi DB. |
| | `resolve()` (319, `@Transactional`) | 1. Phải có tình huống, số buổi, hướng xử lý.<br>2. Lọc tệp rỗng, `validateEvidence` (tối đa 5 tệp, cỡ, kiểu).<br>3. Khóa đơn, phải `PENDING`; kiểm quyền phụ trách; khóa lớp; kiểm tình huống hợp lệ.<br>4. `calculate` tiền.<br>5. Có tiền chuyển mà thiếu tài khoản phụ huynh/gia sư → `COMPLAINT_BANK_REQUIRED`.<br>6. Lớp online đã chi công gia sư rồi → `COMPLAINT_PAYOUT_ALREADY_PAID`.<br>7. `closeClass`: hủy lớp hoặc ghép lại.<br>8. `applyMoney`: tạo khoản chuyển / sửa khoản chưa đóng.<br>9. Có việc cho Kế toán → `PROCESSING`, không thì `RESOLVED`.<br>10. Tải minh chứng lên MinIO và lưu; lỗi thì xóa tệp đã tải.<br>11. Audit kèm số tiền; báo nhóm Kế toán. |
| | `closeClass()` (476) | Lớp không có đơn lớp → hủy trực tiếp; `CANCELLED` → `cancelForComplaint`; `REMATCH` → `rematchClass(..., allowActive=true)`. Đi qua `StaffClassRequestService` nên còn bị kiểm người phụ trách đơn. |
| | `applyMoney()` (490) | **Online:** chưa đóng học phí → sửa khoản về đúng số đã học (0 thì hủy) và công gia sư theo đó. Đã đóng → ghi công gia sư, có tiền thừa thì tạo khoản `PARENT_REFUND`.<br>**Offline:** đã nộp phí → tạo `TUTOR_FEE_REFUND` nếu nộp dư; chưa nộp → sửa số phí còn phải nộp. Lớp còn `TRIAL` thì không làm gì. |
| | `calculate()` (565), `newTransfer()` (546) | Chuẩn bị dữ liệu cho `SettlementCalculator`; lớp chưa có khoản thu → 0 đồng; thiếu học phí/tỷ lệ → lỗi. `newTransfer` tạo dòng `disbursements` `PENDING` kèm người lập (`requestedBy`). |
| | `requireResponsible()` / `canHandle()` (613) | BR-21: Admin luôn được; NV chỉ khi là người phụ trách lớp; lớp chưa ai phụ trách thì NV nào cũng được. |
| | `updateTransferInfo()` (454) | Đơn `NEEDS_INFO`, khoản mới nhất phải `REJECTED`. Tạo **khoản mới** với tài khoản mới, đơn về `PROCESSING`, báo Kế toán. |
| | `lockTutor()` (431) | Chỉ với tình huống cũ `TUTOR_ABANDONED` (luồng mới không tạo tình huống này). Khóa cả `users` và `tutors` thành `INACTIVE`. |
| Service | `ComplaintTargetEvaluator.evaluate()` (41), `requireEligible()`, `require()`, `windowEnd()` (79) | Hàm thuần: lớp `TRIAL` → chỉ tình huống `TRIAL` (online đã đóng học phí thì tính như đã chính thức); lớp `ACTIVE` trong 1 tháng → `FIRST_MONTH_CANCEL`; quá hạn → không còn lựa chọn; lớp khác → không khiếu nại được. `REMATCH` chỉ khi lớp có đơn. |
| Service | `SettlementCalculator.calculate()` (59) | Hàm thuần tính tiền; công thức ở bảng dưới. |
| Service | `SessionCounter.count()` (33) | Đếm buổi từ lịch tuần `class_schedules` từ ngày chính thức đến nay, có tính buổi hủy/dời (`schedule_exceptions`). Chỉ là gợi ý. |
| Service | `RefundService.pay()` (94) | 1. Bắt buộc biên lai, đúng cỡ và kiểu.<br>2. Khóa khoản đang `PENDING`; **Kế toán khác người lập** (BR-22).<br>3. Khóa đơn rồi khoản thu (thứ tự cố định để tránh deadlock).<br>4. Số hoàn không vượt tiền còn lại đã thu (`REFUND_AMOUNT_EXCEEDED`).<br>5. Tải biên lai, đánh dấu `PAID`, gọi `closeIfSettled`; lỗi thì xóa biên lai.<br>6. Audit, báo NV và người khiếu nại.<br>Khoản của "giao dịch bất thường" đi nhánh `payAbnormal`. |
| | `reject()` (171) | Bắt buộc lý do; khoản `REJECTED`; đơn `PROCESSING` → `NEEDS_INFO`; audit, báo người lập. |
| Service | `ComplaintSettlementCloser.closeIfSettled()` | Một câu UPDATE: đơn `PROCESSING` và không còn khoản `PENDING` nào → `RESOLVED`. |
| Repository | `ComplaintRepository` (`findByIdForUpdate`), `ComplaintAttachmentRepository`, `RefundRepository` (bảng `disbursements`), `ComplaintQueryRepository` (`search` 128, `loadClassContext` 188, `findResponsibleStaff` 255, `findOpenComplaintId` 293, `findEligibleClasses` 305), `SettlementRepository` (`lockTutor` 81 …) | Hai kho đầu là JPA; hai kho "Query"/"Settlement" là SQL viết tay. |
| Entity | `Complaint`, `ComplaintAttachment`, `Refund` | Enum lưu dạng chuỗi. |

**Công thức tiền (`SettlementCalculator.calculate`)**, gọi `P` = số tiền khoản thu đã phát hành, `A` = số buổi đã dạy × học phí/buổi:
| Lớp | Đã đóng | Kết quả |
|---|---|---|
| Tình huống `TRIAL` | — | Không tiền nào; khoản chưa đóng bị hủy |
| Online (phụ huynh trả học phí) | Đã đóng | `used = min(A, P)`; **hoàn phụ huynh** `P − used`; **công gia sư** `used − used × tỷ lệ%` |
| Online | Chưa đóng | Sửa khoản học phí còn `used` (bằng 0 thì hủy); công gia sư tính theo đó |
| Offline (gia sư trả phí nhận lớp) | Đã nộp | Phí phải nộp `= min(A × tỷ lệ%, P)`; **hoàn gia sư** phần nộp dư |
| Offline | Chưa nộp | Sửa khoản phí còn đúng phí phải nộp |
Làm tròn đến đồng (`HALF_UP`); buổi dạy vượt cam kết **không truy thu** (chặn ở `P`). Tự tính tay một ví dụ từ `SettlementCalculatorTest`.

**④ FE**
| Lớp | File | Ghi chú |
|---|---|---|
| Route / Page | `FE/App.jsx`: `/support-staff/complaints` → `FE/pages/support-staff/SupportStaffComplaints.jsx` (chỉ bọc `ComplaintWorkspace`); Admin: `FE/pages/admin/ComplaintManagement.jsx` | |
| Component | `FE/components/complaint/ComplaintWorkspace.jsx` | Hai tab: "Hủy lớp / ghép lại" và "Giao dịch bất thường" (`?tab=abnormal`, phần khác); bảng đơn `apiGetComplaints` (164), số đếm `apiGetComplaintCounts` (175); tự tải lại khi quay lại tab trình duyệt để thấy kế toán vừa xử lý |
| Component | `ComplaintFormModal.jsx` + `ClassPicker.jsx` | Chọn lớp từ `apiGetEligibleClasses` (chỉ lớp còn khiếu nại được), ước tính `apiEstimateComplaint` (66), tạo `apiCreateComplaint` (152) |
| Component | `ComplaintDrawer.jsx` | Chi tiết đơn (`apiGetComplaint`, 139); hiện nút theo `canResolve`, `canFixTransfer`, `canLockTutor` |
| Component | `ResolveComplaintModal.jsx` | Đổi tình huống/số buổi thì gọi `apiPreviewComplaint` (105) để xem tiền → `validateResolve` (126) → `ConfirmModal` hiện số tiền (`resolveConfirmMessage`, 289) → `apiResolveComplaint` (138) gửi multipart kèm tệp, có thanh tiến trình |
| Component | `ComplaintActionModals.jsx` | `RejectComplaintModal` (`apiRejectComplaint`), `TransferInfoModal` (`apiUpdateTransferInfo`), `LockTutorConfirm` |
| Page (Kế toán) | `FE/pages/accountant/AccountantRefunds.jsx` (`/accountant/refunds`) + `components/complaint/RefundProcessModal.jsx` | Danh sách khoản chuyển theo tab (`apiGetRefunds`, 43); modal chuyển tiền: tải biên lai `apiPayRefund` (158) hoặc trả lại `apiRejectRefund` (171); `isRefundRequester` khóa nút nếu kế toán chính là người lập |
| API | `FE/lib/complaintApi.js`: `apiGetComplaints` (89), `apiGetComplaintCounts` (95), `apiGetEligibleClasses` (98), `apiEstimateComplaint` (101), `apiGetComplaint` (105), `apiCreateComplaint` (107), `apiUpdateComplaint` (109), `apiCancelComplaint` (112), `apiRejectComplaint` (114), `apiPreviewComplaint` (118), `apiResolveComplaint` (122, dùng `XMLHttpRequest` để có tiến trình tải), `apiUpdateTransferInfo` (144), `apiLockTutor` (150), `apiGetRefunds` (154), `apiPayRefund` (162), `apiRejectRefund` (166) | |
| Model | `FE/lib/complaintModel.js` (+ `.test.js`): `COMPLAINT_STATUS` (9), `COMPLAINT_CASE` (18), `MAX_EVIDENCE_FILES = 5` (38), `canResolve` (171), `canFixTransfer` (175), `classEligibility` (191), `validateBank` (225), `validateResolve` (233), `resolveConfirmMessage` (265), `validateEvidenceFile` (290), `isRefundRequester` (297) | |

**⑤ Một thao tác (giải quyết có hoàn tiền):** NV mở đơn `PENDING` → "Giải quyết" → chọn `FIRST_MONTH_CANCEL`, 3 buổi, Hủy lớp → `apiPreviewComplaint` hiện "Hoàn phụ huynh X đ, công gia sư Y đ" → nhập tài khoản phụ huynh, đính kèm ảnh → xác nhận → `POST /complaints/{id}/resolve` (multipart) → `resolve()` khóa đơn + lớp → `cancelForComplaint` (lớp `CANCELLED`, đơn lớp `CANCELLED`, ứng tuyển `REJECTED`) → INSERT `disbursements(PARENT_REFUND, PENDING, requested_by=NV)` + ghi công gia sư → UPDATE `complaints SET status='PROCESSING'` → INSERT `complaint_attachments` → audit → thông báo Kế toán. Kế toán mở "Hoàn tiền" → tải biên lai → `pay()` → `disbursements PAID` → `closeIfSettled` → `complaints RESOLVED` (demo bước 12–14, Q7).

**⑥ Điểm cần biết**
- **Minh chứng không bắt buộc trong code**: BE chỉ chặn quá 5 tệp, sai kiểu, quá cỡ; mã lỗi `COMPLAINT_EVIDENCE_REQUIRED` có khai báo nhưng không dùng; FE `validateResolve` cũng không đòi ít nhất 1 tệp. Quyển (BR-20) ghi bắt buộc → xem Mục 6. Chuẩn bị câu trả lời thật.
- BR-19 được bảo vệ **hai lớp**: code (`findOpenComplaintId`) và DB (unique index có điều kiện). Hai NV lập cùng lúc thì một người bị DB chặn.
- BR-22 cũng hai lớp: code (`requireDifferentActor`) và DB (`chk_disbursements_separation_of_duties`).
- Hạn khiếu nại trong code là **1 tháng lịch** (`plusMonths(1)`), quyển ghi "4 tuần"; xem Mục 6.
- Sai tài khoản: không sửa khoản cũ mà tạo khoản mới, giữ lịch sử.
- Phụ huynh không tự gửi khiếu nại trên web; TC-18 ghi ngược (Mục 6).

<a id="d1"></a>

### D1. Kế toán: theo dõi khoản thu, hoàn tiền và chi tiền

[↑ Về bảng phạm vi](#pham-vi)

> **Phạm vi D1 (đã thu hẹp):** chỉ phần việc của vai trò **Kế toán**: (1) xem và tổng hợp các khoản thu, (2) xác minh đơn giao dịch bất thường, (3) chuyển khoản hoàn tiền, (4) chuyển khoản công gia sư, kèm biên lai. **Không nằm trong D1:** phụ huynh/gia sư thanh toán, tạo mã QR PayOS, webhook (chỉ nói được ranh giới ở dòng "Ranh giới" bên dưới).

**① Nghiệp vụ & sơ đồ:** FR-26, FR-35, FR-43; BR-13 → BR-17 (phần tiền), BR-22 (bốn mắt); UC-ACC-02, 03, 04 (UC-ACC-01 Dashboard và UC-ACC-05 Thống kê **chưa triển khai**, dữ liệu mock); Hình 4.24; ERD 2.6.6. Kế toán có 4 việc, mỗi việc một trang:

| # | Việc của Kế toán | Trang FE | API chính (đều `ACCOUNTANT` / `ADMIN`) | Dữ liệu |
|---|---|---|---|---|
| 1 | **Xem khoản thu** (lọc, tổng tiền, xuất Excel) | `/accountant/payments` | `GET /payments`, `/payments/total`, `/payments/transfers` | `payments` |
| 2 | **Xác minh đơn giao dịch bất thường** (xác nhận kèm ảnh, hoặc từ chối kèm lý do) | `/accountant/payment-transactions` | `POST /abnormal-transactions/{id}/confirm`, `/reject` | `abnormal_transactions` |
| 3 | **Chuyển khoản hoàn tiền** (nộp biên lai, hoặc trả lại kèm lý do) | `/accountant/refunds` | `POST /refunds/{id}/pay`, `/reject` | `disbursements` (3 loại hoàn) |
| 4 | **Chuyển khoản công gia sư** | `/accountant/payouts` | `POST /payouts/{id}/pay` | `disbursements` (`TUTOR_PAYOUT`) |

**Ranh giới (chỉ cần nói được):** các khoản thu do hệ thống tự sinh và tự chuyển `PAID` khi tiền về qua PayOS; Kế toán **không tạo, không sửa, không bấm "đã thu" bằng tay**. Bốn loại khoản chuyển (`disbursements.type`):

| `type` | Chuyển cho ai | Sinh ra khi | Số tiền |
|---|---|---|---|
| `PARENT_REFUND` | Phụ huynh | Giải quyết khiếu nại, lớp online đã đóng học phí (C3) | Do `SettlementCalculator` tính |
| `TUTOR_FEE_REFUND` | Gia sư | Giải quyết khiếu nại, lớp tại nhà đã nộp phí nhận lớp (C3) | Phần nộp dư so với số buổi thực tế |
| `TUTOR_PAYOUT` | Gia sư | Lớp online chính thức, hoặc theo khiếu nại | Học phí đã thu − phí nhận lớp; hạn `active_from + 1 tháng` |
| `ABNORMAL_REFUND` | Người chuyển nhầm | Kế toán xác nhận đơn giao dịch bất thường | Đúng số tiền ghi trên đơn |

**Máy trạng thái:**
| Bảng | Trạng thái | Chuyển |
|---|---|---|
| `payments` (Kế toán chỉ đọc) | `UNPAID → PAID` · `UNPAID → CANCELLED` · `EXPIRED`, `FAILED` có trong CHECK | `PAID` là cuối; chỉ do PayOS xác nhận, nên `chk_payments_paid_state` bắt buộc `paid_at` + `paid_transaction_id` |
| `disbursements` (Kế toán xử lý) | `PENDING → PAID` (nộp biên lai) · `PENDING → REJECTED` (trả lại, kèm lý do; giữ làm lịch sử) | Khoản bị trả lại: khiếu nại về `NEEDS_INFO`, NV hỗ trợ bổ sung thông tin (xem C3) |
| `abnormal_transactions` (Kế toán xử lý) | `PENDING → AWAITING_REFUND → REFUNDED` · `PENDING → REJECTED` · `AWAITING_REFUND → NEEDS_INFO → AWAITING_REFUND` | Xác nhận thì tự tạo khoản `ABNORMAL_REFUND` |
| `complaints` (bị ảnh hưởng) | `PROCESSING → RESOLVED` khi hết khoản `PENDING` · `PROCESSING → NEEDS_INFO` khi Kế toán trả lại | Xem C3 |

**★ Máy trạng thái gắn hàm (đọc phần này trước để hình dung luồng)**

```text
 (a) Xem khoản thu (chỉ đọc)
        FE  AccountantPayments → PaymentReviewPage → apiSearchPayments / apiGetPaymentTotal / exportPayments
        API GET /api/v1/payments , /payments/total , /payments/transfers
        SVC PaymentService.search() / total() / transfers() → PaymentQueryRepository

 (b) Xác minh đơn giao dịch bất thường
        PENDING ── confirm(id, ảnh) ──► AWAITING_REFUND ──(tạo khoản ABNORMAL_REFUND PENDING)
           └────── reject(id, lý do) ──► REJECTED
        NEEDS_INFO ◄── (c) Kế toán trả lại khoản hoàn ;  NV sửa tài khoản nhận → updateTransferInfo() → AWAITING_REFUND

 (c) Chuyển khoản hoàn tiền (disbursements loại hoàn)
        PENDING ── pay(id, biên lai) ──► PAID      → hết khoản PENDING thì khiếu nại PROCESSING → RESOLVED
           └────── reject(id, lý do) ──► REJECTED  → khiếu nại PROCESSING → NEEDS_INFO

 (d) Chuyển khoản công gia sư (TUTOR_PAYOUT)
        PENDING ── pay(id, tên + ngân hàng + số TK + biên lai) ──► PAID   (phải đến hạn, hết chờ hoàn, phụ huynh đã đóng)
```

**(a) Xem khoản thu**
```text
FE   AccountantPayments (5 dòng, bọc PaymentReviewPage)
       → apiSearchPayments, apiGetPaymentTotal (lọc, tổng) ; exportPayments (Xuất Excel ở trình duyệt)
API  GET /api/v1/payments ?keyword&status&month&tutorId&payerType&overdue&paidFrom&paidTo&byPayer&page&size
     GET /api/v1/payments/total   (cùng bộ lọc)
     GET /api/v1/payments/transfers?paymentIds=...  (giao dịch đã nhận tiền, để đối soát)
SVC  PaymentService.search() (dòng 128) / total() (140) / transfers() (135) → chỉ chuyển xuống PaymentQueryRepository
```

**(b) Xác minh đơn giao dịch bất thường**
```text
FE   PaymentTransactions → AbnormalList (canVerify) → apiGetAbnormalCounts ; nút xác nhận / từ chối trong AbnormalDetailModal
API  POST /api/v1/abnormal-transactions/{id}/confirm   (multipart: ảnh xác minh)   ACCOUNTANT, ADMIN
     POST /api/v1/abnormal-transactions/{id}/reject    (lý do)
SVC  AbnormalTransactionService.confirm() (118): kiểm ảnh → khóa đơn đang PENDING → requireDifferentActor
       → lưu ảnh → AWAITING_REFUND → createRefund() (khoản ABNORMAL_REFUND PENDING) → audit → báo người lập đơn
     AbnormalTransactionService.reject() (146): khóa đơn PENDING → REJECTED + lý do → báo người lập đơn
```

**(c) Chuyển khoản hoàn tiền**
```text
FE   AccountantRefunds → RefundProcessModal → apiPayRefund(id, file) / apiRejectRefund(id, reason)
API  POST /api/v1/refunds/{id}/pay      (multipart: biên lai)   ACCOUNTANT, ADMIN
     POST /api/v1/refunds/{id}/reject   (lý do)
SVC  RefundService.pay() (94) / reject() (171)
       đơn bất thường (có abnormalTransactionId) → payAbnormal() (206) / rejectAbnormal() (235)
```

**(d) Chuyển khoản công gia sư**
```text
FE   TutorPayouts → apiGetPayouts(tab) , apiPayPayout(id, {recipientName, bankName, bankAccountNumber, file})
API  GET  /api/v1/payouts?status=PENDING|PAID
     POST /api/v1/payouts/{id}/pay   (multipart)
SVC  TutorPayoutService.list() (62) / pay() (77)
```

**② DB**
| Bảng | Cột chính | Ràng buộc / chỉ mục |
|---|---|---|
| `payments` (Kế toán chỉ đọc) | `class_id`, `payer_type` (`TUTOR/PARENT`), `fee_percentage`, `amount`, `status`, `due_date`, `paid_at`, `paid_transaction_id` | **`chk_payments_paid_state`** (`PAID` ⇔ có `paid_at` + `paid_transaction_id`); `idx_payments_class_id`, `idx_payments_status`; FK `class_id → classes` |
| `disbursements` (Entity Java tên `Refund`) | `payment_id`, `complaint_id`, `abnormal_transaction_id`, `type`, `amount`, `paid_amount`, `due_date`, `recipient_name`, `bank_name`, `bank_account_number`, `status`, `reject_reason`, `proof_url`, `requested_by`, `processed_by`, `processed_at` | **`chk_disbursements_paid`** (`PAID` ⇒ phải có `paid_amount`, `proof_url`, `processed_by`, `processed_at`: không có biên lai thì DB từ chối); **`chk_disbursements_separation_of_duties`** (`processed_by <> requested_by`: bốn mắt ở DB); `chk_disbursements_rejected` (từ chối phải có lý do); `chk_disbursements_bank` (trừ `TUTOR_PAYOUT` phải đủ tên + ngân hàng + số TK); `chk_disbursements_source` (`ABNORMAL_REFUND` ⇒ có `abnormal_transaction_id`, các loại khác ⇒ có `payment_id`); **UNIQUE một phần `(payment_id, type)`** khi `PENDING/PAID` (một khoản thu không bị hoàn hai lần cùng loại); index `idx_disbursements_status (status, type)` |
| `abnormal_transactions` | `class_id`, `requester_role`, `amount`, `reason`, `recipient_name/bank_name/bank_account_number`, `status`, `verify_proof_url`, `reject_reason`, `created_by`, `verified_by/at` | `chk_abnormal_separation_of_duties` (`verified_by <> created_by`); `chk_abnormal_verified` (đã xác minh thì có ảnh); `chk_abnormal_rejected`; `idx_abnormal_transactions_status` |
| `payment_transactions`, `payment_transaction_events` | Xem phần PayOS | Kế toán chỉ cần biết: bảng chỉ thêm, có `ANOMALY/ORPHAN` (ranh giới, không thuộc D1) |
| `notifications`, `audit_logs` | Báo người lập đơn khi đã chuyển / trả lại; nhật ký `PAY_REFUND`, `REJECT_REFUND`, `PAY_TUTOR_PAYOUT`, `CONFIRM_ABNORMAL_TRANSACTION`, `REJECT_ABNORMAL_TRANSACTION` | |

**③ BE theo lớp**
| Lớp | File · hàm | Mô tả |
|---|---|---|
| Controller | `BE/module/payment/controller/PaymentController.java` (`/api/v1`) | Phần Kế toán: `GET /payments` (NV, Kế toán, Admin; lọc `keyword, status, month, tutorId, payerType, overdue, paidFrom, paidTo, byPayer, page, size`), `GET /payments/transfers?paymentIds` và `GET /payments/total` (Kế toán, Admin), `GET /payments/{id}` (xem chi tiết một khoản). |
| Controller | `BE/module/complaint/controller/RefundController.java` (`/api/v1/refunds`) | `GET` (lọc theo tab), `GET /counts`, `GET /{id}`; `POST /{id}/pay` (multipart biên lai) và `POST /{id}/reject`. Tất cả `hasAnyRole('ACCOUNTANT','ADMIN')`. |
| Controller | `BE/module/payment/controller/TutorPayoutController.java` | `GET /payouts?status=PENDING\|PAID`, `POST /payouts/{id}/pay` (multipart); gia sư xem của mình ở `GET /tutor/payouts`. |
| Controller | `BE/module/complaint/controller/AbnormalTransactionController.java` (`/api/v1/abnormal-transactions`) | Kế toán: `GET`, `/counts`, `/{id}`; `POST /{id}/confirm` (multipart ảnh), `POST /{id}/reject`. NV hỗ trợ: tạo đơn, sửa tài khoản nhận. |
| Service | `RefundService.pay()` (94) | 1. Kiểm biên lai: có, ≤ giới hạn cỡ, đúng loại tệp.<br>2. **Khóa theo thứ tự refund → complaint → payment** (giống `reject`, tránh deadlock); khoản phải còn `PENDING` (`REFUND_INVALID_STATE`).<br>3. `requireDifferentActor`: người lập khoản không tự duyệt (`REFUND_SAME_ACTOR`).<br>4. Đơn bất thường → `payAbnormal()` rẽ nhánh riêng.<br>5. `remaining()` = tiền khoản thu đã nhận − các khoản đã hoàn; vượt thì `REFUND_AMOUNT_EXCEEDED`.<br>6. Tải biên lai lên MinIO, đặt `PAID`, `approved_amount`, `proof_url`, `processed_by/at`.<br>7. `closeIfSettled()`: hết khoản `PENDING` thì khiếu nại `PROCESSING → RESOLVED`.<br>8. Audit `PAY_REFUND`, báo người nhận khiếu nại, người lập khoản và người khiếu nại. Lỗi ở bước 6–7 thì xóa biên lai vừa tải. |
| | `RefundService.reject()` (171) | Bắt buộc có lý do (`REFUND_REJECT_REASON_REQUIRED`); khoản `REJECTED`; khiếu nại `PROCESSING → NEEDS_INFO`; audit; báo người lập khoản. Đơn bất thường → `rejectAbnormal()` (235): đơn về `NEEDS_INFO`. |
| | `payAbnormal()` (206) | Đặt khoản `PAID` + đơn bất thường `REFUNDED`; không có khoản thu nào để đối soát nên bỏ bước `remaining()`. |
| Service | `TutorPayoutService.pay()` (77) | 1. Phải đủ tên người nhận, ngân hàng, số TK (`PAYOUT_BANK_REQUIRED`) và biên lai (đúng cỡ, đúng loại).<br>2. Khóa khoản chi **rồi** khoản thu (hoàn tiền khóa khoản thu nên không chen vào giữa).<br>3. Điều kiện chi: còn `PENDING`, **đến hạn**, **không còn khoản hoàn chờ**, **phụ huynh đã đóng**; không thì `PAYOUT_NOT_READY`.<br>4. `UPDATE disbursements` → `PAID` kèm `paid_amount`, thông tin TK, `proof_url`, `processed_by/at`.<br>5. Audit `PAY_TUTOR_PAYOUT`; khoản theo khiếu nại thì `closeIfSettled()`; báo gia sư. |
| | `list()` (62) | Lọc theo `PENDING` hoặc `PAID`, sắp theo hạn. Số "phải chi" = số đã tính trừ các khoản hoàn đã trả (khoản không theo khiếu nại). |
| Service | `AbnormalTransactionService.confirm()` (118) / `reject()` (146) | `confirm`: kiểm ảnh, khóa đơn `PENDING`, `requireDifferentActor`, lưu ảnh, đơn `AWAITING_REFUND`, `createRefund()` tạo khoản `ABNORMAL_REFUND` `PENDING`; lỗi thì xóa ảnh. `reject`: đơn `REJECTED` kèm lý do. |
| | `updateTransferInfo()` (163) | NV hỗ trợ sửa tài khoản nhận: `NEEDS_INFO → AWAITING_REFUND` và tạo lại khoản hoàn. |
| Service | `PaymentService.search()` (128) / `total()` (140) / `transfers()` (135) | Chỉ đọc, chuyển xuống `PaymentQueryRepository`. |
| Service | `ComplaintSettlementCloser.closeIfSettled()` | `UPDATE complaints SET status='RESOLVED' ... WHERE status='PROCESSING' AND NOT EXISTS (khoản PENDING)`: một câu SQL, an toàn khi gọi nhiều lần. |
| Repository | `RefundRepository` (`findByIdForUpdate`), `ComplaintQueryRepository` (`searchRefunds`, `countRefundsByStatus`, `findRefund`, `sumPaidRefunds`), `PaymentQueryRepository` (`search`, `sumAmount`, `findTransfers`) | Sắp xếp danh sách khoản thu: quá hạn trước, rồi `UNPAID` theo hạn gần, rồi mới trả; tổng tiền dùng cùng bộ lọc. |

**④ FE**
| Lớp | File | Ghi chú |
|---|---|---|
| Route | `FE/App.jsx` dòng 383–396: `/accountant` (Dashboard), `payments`, `payment-transactions`, `refunds`, `payouts`, `settings`; bọc `RequireRole role="accountant"` | |
| Page | `pages/accountant/AccountantPayments.jsx` → `components/payment/PaymentReviewPage.jsx` | Lọc tháng / trạng thái / quá hạn / loại người nộp; `apiSearchPayments`; tổng tiền `apiGetPaymentTotal`; nhóm theo lớp `ClassPaymentGroups`; **Xuất Excel** `exportPayments` |
| Page | `pages/accountant/PaymentTransactions.jsx` (28 dòng) | Dùng `AbnormalList canVerify` + `AbnormalDetailModal` để xác nhận / từ chối đơn giao dịch bất thường |
| Page | `pages/accountant/AccountantRefunds.jsx` (123 dòng) | Tab theo trạng thái, `PaymentTabs`; `apiGetRefunds`, `apiGetRefundCounts`; mở `RefundProcessModal` |
| Component | `components/complaint/RefundProcessModal.jsx` | Xem 3 số đối soát (A: trung tâm đã thu, B: đã hoàn trước đó, A−B: còn có thể chuyển), số cần chuyển và tài khoản nhận; chọn ảnh biên lai (`apiPayRefund` dòng 158) hoặc nhập lý do trả lại (`apiRejectRefund` dòng 171); nút "Xác nhận đã chuyển" / "Xác nhận trả lại"; cùng đơn có khoản công gia sư thì gọi luôn `apiPayPayout` (dòng 161) |
| Page | `pages/accountant/TutorPayouts.jsx` (179 dòng) | Tab `PENDING`/`PAID`, `apiGetPayouts(tab)`, `apiPayPayout` (nhập tên, ngân hàng, số TK, ảnh biên lai); hàm ghi chú trạng thái (dòng 84–86) hiện "Chờ chuyển khoản hoàn" / "Chờ phụ huynh đóng học phí" / "Đến hạn …" khi chưa đủ điều kiện chi |
| Page | `pages/accountant/AccountantDashboard.jsx` | **Dữ liệu mock** (UC-ACC-01 chưa triển khai) |
| API | `lib/complaintApi.js`: `apiGetRefunds` (154), `apiGetRefundCounts` (157), `apiPayRefund` (162), `apiRejectRefund` (166), `apiGetAbnormalCounts` (179); `lib/paymentApi.js`: `apiSearchPayments` (117), `apiGetPayouts` (193), `apiPayPayout` (196) | |
| Model | `lib/paymentModel.js` (nhãn trạng thái, quá hạn), `paymentGroups.js` (gom theo lớp), `paymentExport.js` (`write-excel-file` tạo `.xlsx` **ở trình duyệt**, FR-35) | Có `.test.js` |

**⑤ Một thao tác (chuyển khoản hoàn tiền, demo bước 14):** Kế toán vào `/accountant/refunds`, tab trạng thái `PENDING` → mở khoản của đơn khiếu nại ở C3 → xem số tiền (hệ thống đã tính bằng `SettlementCalculator`, Kế toán **không sửa số**) và tài khoản nhận → chuyển khoản **ngoài hệ thống** bằng ngân hàng → chọn ảnh biên lai → bấm xác nhận → `POST /refunds/{id}/pay`: `RefundService.pay()` khóa khoản, kiểm người xử lý khác người lập, kiểm không hoàn quá số đã thu, tải biên lai lên MinIO, `UPDATE disbursements` thành `PAID`, `closeIfSettled()` đóng khiếu nại nếu hết khoản chờ, ghi `audit_logs` và báo người lập đơn. Chuyển DBeaver chạy `SELECT id, complaint_id, type, amount, status, requested_by, processed_by, proof_url FROM disbursements ORDER BY id DESC LIMIT 10;` thấy dòng `PAID` có `proof_url`.

**⑥ Điểm cần biết**
- **Kế toán không tạo và không sửa số tiền.** Số tiền do hệ thống tính ở C3 (`SettlementCalculator`) hoặc ghi trên đơn bất thường; Kế toán chỉ **chuyển đúng số** và nộp bằng chứng, hoặc trả lại kèm lý do. Đây là chủ ý để một người không vừa tính vừa chi.
- **Nguyên tắc bốn mắt có hai lớp:** code (`requireDifferentActor`, `REFUND_SAME_ACTOR`) và DB (`chk_disbursements_separation_of_duties`, `chk_abnormal_separation_of_duties`). Admin cũng bị chặn nếu chính họ là người lập.
- **Không có biên lai thì không thể `PAID`:** `chk_disbursements_paid` buộc `proof_url`, `paid_amount`, `processed_by`, `processed_at`.
- **Hoàn không vượt số đã thu** (`remaining()`); mỗi khoản thu chỉ bị hoàn một lần mỗi loại nhờ UNIQUE một phần `(payment_id, type)`.
- **Khóa theo thứ tự cố định** (refund → complaint → payment) ở cả `pay` và `reject`; chi công gia sư khóa khoản chi rồi khoản thu. Hai luồng cùng khóa theo một thứ tự nên không deadlock.
- **Biên lai nằm trên MinIO, ngoài transaction DB.** `RefundService.pay()` xóa tệp nếu lỗi trong khối `try`; `TutorPayoutService.pay()` thì **không có `try/catch`**, nên `UPDATE` lỗi sau khi đã tải tệp sẽ để lại tệp mồ côi. Hướng cải tiến: bọc `try/catch` xóa tệp như `RefundService`.
- **Chi công gia sư chỉ khi đủ 3 điều kiện** (đến hạn, hết chờ hoàn, phụ huynh đã đóng), không thì `PAYOUT_NOT_READY` (409).
- **Phí nhận lớp làm tròn đến nghìn** (BR-13); còn số tiền khiếu nại (C3) làm tròn **đến đồng**. Đừng nhầm khi bị hỏi.
- **Màn hình "giao dịch PayOS bất thường" chưa nối:** BE có `GET /admin/payment-transactions/anomalies`, `/link`, `/timeline` (cho phép `ADMIN` và `ACCOUNTANT`), FE có `apiGetTransactionAnomalies`, `apiLinkTransaction` và `PaymentTransactionDetailModal`, nhưng **không trang nào import modal này**. Trang `/accountant/payment-transactions` thực chất là danh sách *đơn* giao dịch bất thường (`abnormal_transactions`), khác `ANOMALY` của PayOS (R5). Nếu bị hỏi, nói rõ đã có API nhưng chưa đưa lên giao diện.
- `FE/lib/paymentApi.js` còn các hàm của luồng cũ "nộp biên lai, kế toán duyệt" (`apiSubmitProof`, `apiCollectProof`, `apiUpdateFeePercentage`, `apiApprovePayment`, `apiRequestResubmit`); **BE không còn endpoint tương ứng và không trang nào gọi**: code chết. Nếu mở file này khi show code, chủ động nói đã chuyển sang PayOS và các hàm này chưa dọn.
- UC-ACC-01 (Dashboard) và UC-ACC-05 (Thống kê, xuất báo cáo) **chưa triển khai**: nói thật là trang dashboard còn dữ liệu mock, tránh bị bắt bẻ.

---

## 3. NGÂN HÀNG CÂU HỎI DỰ KIẾN

Ký hiệu kiểu câu hỏi: **[Đo]** đo/kiểm bằng cách nào · **[Vì sao]** sao chọn cách này · **[Giới hạn]** ngoài phạm vi thì sao · **[Code]** chỉ vào code · **[Nghĩa]** kết quả có chứng minh kết luận · **[AI]** dùng AI thế nào.
Cột "Tìm bằng chứng ở" là nơi bạn mở ra để tự trả lời. Đánh dấu ✅ khi trả lời trôi chảy được thành lời không nhìn tài liệu.

### 3.1. Câu hỏi chung (hội đồng gần như chắc chắn hỏi)
| # | Câu hỏi | Kiểu | Tìm bằng chứng ở | ✅ |
|---|---|---|---|---|
| G1 | Em làm những phần nào? Trình bày 1 luồng end-to-end em làm từ đầu đến cuối. | Code | Mục 1, 2 file này; chọn **C3 khiếu nại** hoặc **C2 đơn lớp** để kể | |
| G2 | Hệ thống có mấy tác nhân, phân quyền ra sao? Nhân viên hỗ trợ khác quản trị viên chỗ nào? | Nghĩa | Bảng 2.1; `@PreAuthorize` trong các controller; `chk_users_role` | |
| G3 | Phân quyền được kiểm ở FE hay BE? Nếu gọi thẳng API bằng Postman thì sao? | Giới hạn | `@PreAuthorize` (BE quyết định), FE chỉ ẩn menu/route; TC-19 | |
| G4 | Vì sao Modular Monolith mà không microservice? Module của em nằm ở đâu? | Vì sao | ADR-01 (3.2.2); `module/tutor`, `matching`, `complaint`, `payment` | |
| G5 | Chuẩn response API? Lỗi nghiệp vụ trả về thế nào? | Code | 3.1.3; `ApiResponse {code,message,result}`; `shared/exception/ErrorCode.java`, `GlobalExceptionHandler` | |
| G6 | Vì sao dùng Flyway, `ddl-auto: validate`? Muốn thêm cột thì làm gì? | Vì sao | ADR-05; thêm file `V3__...sql`, không sửa file cũ (checksum) | |
| G7 | Trạng thái lưu dạng gì trong DB? Làm sao chặn giá trị sai? | Code | `varchar` + `CHECK` constraint (vd `chk_complaints_status`), Java enum | |
| G8 | Thao tác quan trọng có truy vết không? | Code | NFR-06; bảng `audit_logs`; `AuditLogService.log(...)` trong `approve/reject/resolve` | |
| G9 | Em kiểm thử thế nào? Có unit test không? Bao nhiêu test pass? | Đo | Bảng 4.5 (TC-01..20); test BE ở Mục 2. **Tự chạy `mvnw test` và ghi con số thật trước buổi bảo vệ** | |
| G10 | Phần nào AI hỗ trợ, em kiểm lại thế nào? | AI | `docs/ai-log.md`; trả lời trung thực: AI gợi ý code/văn bản, bạn đọc, chạy, kiểm thử | |
| G11 | Hạn chế phần của em là gì, hướng phát triển? | Giới hạn | Kết luận mục 2–3; tự nêu thêm: chưa có kiểm thử tải, minh chứng chỉ lưu tệp chưa xác thực nội dung | |

### 3.2. Khách: tìm và xem hồ sơ gia sư (A1)
| # | Câu hỏi | Kiểu | Tìm bằng chứng ở | ✅ |
|---|---|---|---|---|
| A1.1 | Khách thấy được gia sư nào? Gia sư đang chờ duyệt có hiện không? | Nghĩa | Chỉ `profile_status='ACTIVE'` (BR-05, FR-05); `PublicTutorService` | |
| A1.2 | Lọc theo tiêu chí nào? Phân trang làm ở đâu? | Code | Tham số `GET /public/tutors`; `PageResponse`; `GuestTutorExplorePage.jsx` | |
| A1.3 | Hồ sơ công khai có lộ SĐT, địa chỉ, tài khoản ngân hàng gia sư không? Kiểm chứng? | Giới hạn | DTO `PublicTutorResponse`: **không** có email, SĐT, ngày sinh, tài khoản ngân hàng. **Nhưng vẫn có `address` và đường dẫn tệp bằng cấp (`credentials[].fileUrl`, thư mục `credentials` để đọc công khai, `application.yaml` dòng 103)**. Trả lời thật, xem R14. Mở tab Network khi demo để kiểm chứng | |
| A1.4 | API public không cần token thì làm sao chống cào dữ liệu? | Giới hạn | Thành thật: chỉ trả dữ liệu công khai, có phân trang; chưa có rate limit cho API này → hướng phát triển | |

### 3.3. Khách: gửi yêu cầu tư vấn (A2)
| # | Câu hỏi | Kiểu | Tìm bằng chứng ở | ✅ |
|---|---|---|---|---|
| A2.1 | Yêu cầu tư vấn lưu ở bảng nào? Sao không tạo bảng riêng? | Vì sao | `class_requests` `source='CONSULT'`: tư vấn xong sẽ thành đơn lớp, tránh copy dữ liệu sang bảng khác; ràng buộc `chk_class_requests_parent` | |
| A2.2 | Một người bấm gửi 50 lần thì sao? | Giới hạn | `ConsultationService.submit()`: `rateLimiter.tryAcquire(phone)` + kiểm tra đơn `NEW/WORKING` trùng SĐT; `ConsultationServiceTest` | |
| A2.3 | Ai nhận yêu cầu? Hệ thống chia việc cho nhân viên thế nào? | Code | `ClassRequestAssignmentService.autoAssign()`: NV `ACTIVE`, đang online, ít đơn `NEW/WORKING` nhất, dưới `maxActive`; không ai → thông báo cả nhóm, nằm "Chưa gán" | |
| A2.4 | Hai NV cùng bấm nhận một đơn một lúc? | Giới hạn | `claim()` gọi `lock()` trước khi cập nhật; `ClassRequestAssignmentServiceTest` | |
| A2.5 | Từ yêu cầu tư vấn đến khi có lớp thì đi qua những bước nào? | Nghĩa | 2.1.3 "Qua nhân viên hỗ trợ"; BR-02 tạo tài khoản phụ huynh theo SĐT; SM Hình 2.11 | |

### 3.4. Khách: đăng ký làm gia sư (A3) và Gia sư thiết lập hồ sơ (B1)
| # | Câu hỏi | Kiểu | Tìm bằng chứng ở | ✅ |
|---|---|---|---|---|
| B.1 | Đăng ký xong gia sư ở trạng thái gì, làm được gì? | Nghĩa | `INCOMPLETE`; chưa ứng tuyển được (BR-05); SM Hình 2.10 | |
| B.2 | Trình bày biểu đồ tuần tự đăng ký gia sư: các lớp/đối tượng nào tham gia? | Code | SD 2.5.1 ↔ `TutorRegisterPage` → `authApi` → `AuthenticationController.register-tutor` → `AuthenticationService` → `UserRepository`/`TutorRepository` | |
| B.3 | Mật khẩu lưu thế nào? Trùng username/email thì sao? | Code | BCrypt (NFR-01); `ErrorCode` USER_EXISTED; unique constraint trong `users` | |
| B.4 | Vì sao `tutors` dùng chung khóa chính với `users` (kế thừa)? | Vì sao | Bảng 2.13: `Tutor kế thừa User`; ánh xạ kế thừa sang bảng 1-1 | |
| B.5 | Tệp bằng cấp lưu ở đâu? DB lưu gì? Vì sao MinIO? | Vì sao | ADR-04; `MinIOStorageService`; DB chỉ lưu `tutor_credentials.file_url` | |
| B.6 | Giới hạn loại/dung lượng tệp? Tải file `.exe` thì sao? | Giới hạn | `TutorProfileService.uploadCredentialFiles` (dòng 213) không tự kiểm tra; việc chặn nằm ở `MinIOStorageService`: chỉ nhận ảnh `jpeg/png/gif/webp`, `application/pdf`, video `mp4/mpeg/quicktime` (dòng 36–38). Tệp `.exe` bị từ chối. Mỗi tệp tối đa **50MB**, mỗi request 60MB (`application.yaml` dòng 30–31). Điểm yếu: kiểm theo `Content-Type` trình duyệt gửi, không đọc nội dung tệp | |
| B.7 | Gửi duyệt hai lần? Đang PENDING sửa hồ sơ được không? Rút duyệt? | Code | `submitForReview` chặn `PENDING/ACTIVE` (`TUTOR_PROFILE_ALREADY_SUBMITTED`); rút duyệt `cancelProfileForReview` `PENDING → INCOMPLETE` **có ở BE (`/me/profile/cancel`) nhưng giao diện chưa có nút** (R12) | |
| B.8 | Bị từ chối rồi gửi lại, lý do cũ còn không? | Code | `submitForReview` xóa `rejection_reason`, `reviewed_by/at` | |
| B.9 | "Đang mở nhận lớp" khác "INACTIVE" thế nào? | Nghĩa | `is_open_to_teaching` do gia sư tự bật/tắt, chỉ chặn ứng tuyển lớp mới; `INACTIVE` do NV khóa | |

### 3.5. Nhân viên hỗ trợ: duyệt hồ sơ gia sư (C1)
| # | Câu hỏi | Kiểu | Tìm bằng chứng ở | ✅ |
|---|---|---|---|---|
| C1.1 | Vẽ/giải thích máy trạng thái hồ sơ gia sư. Chuyển sai trạng thái trả mã gì? | Nghĩa | Hình 2.10; bảng mũi tên ở C1. Duyệt/từ chối hồ sơ không ở `PENDING` → `getPendingTutor()` ném **409 `TUTOR_PROFILE_NOT_PENDING` (1031)**; đổi `ACTIVE⇄INACTIVE` sai → **409 `INVALID_STATUS_TRANSITION` (1032)**; từ chối thiếu lý do → 400 `MISSING_REJECTION_REASON` (1033) | |
| C1.2 | Duyệt hồ sơ thì hệ thống thay đổi những bảng nào? | Code | `approve()`: `tutors` (status, reviewed_by/at), `tutor_specialties`/`tutor_credentials` (verified), `audit_logs` — chạy trong `@Transactional` | |
| C1.3 | Từ chối không nhập lý do? | Code | `MISSING_REJECTION_REASON`; FE `RejectTutorModal.jsx` | |
| C1.4 | NV duyệt dựa trên tiêu chí gì? Hệ thống có tự xác minh bằng cấp không? | Giới hạn | Thành thật: NV xem tệp minh chứng và quyết định thủ công, hệ thống không xác thực tự động | |
| C1.5 | Khóa (INACTIVE) gia sư đang có lớp thì lớp ra sao? | Giới hạn | `updateStatus()`; `GET /tutors/{id}/classes` — **tự đọc lại code** | |
| C1.6 | Sao gia sư không tự duyệt / admin và NV đều duyệt được? | Vì sao | `@PreAuthorize("hasRole('SUPPORT_STAFF') or hasRole('ADMIN')")`; Bảng 2.1 (admin làm được việc NV) | |

### 3.6. Nhân viên hỗ trợ: tạo và duyệt đơn lớp cần gia sư (C2)
| # | Câu hỏi | Kiểu | Tìm bằng chứng ở | ✅ |
|---|---|---|---|---|
| C2.1 | Có mấy nguồn tạo đơn lớp? Khác nhau ở đâu trong DB? | Code | `source`: `POSTING`/`CONSULT`/`STAFF`; 3 cách ghép ở 2.1.3 | |
| C2.2 | Giải thích máy trạng thái đơn lớp: NEW, WORKING, OPEN, MATCHED, REMATCH, CANCELLED. | Nghĩa | Hình 2.11; `publish()` chỉ từ `WORKING`; `unpublish()` chỉ từ `OPEN` | |
| C2.3 | Vì sao tin phụ huynh đăng phải qua NV gọi điện xác nhận? | Vì sao | BR-06: tránh tin ảo, kiểm nhu cầu thật | |
| C2.4 | NV tạo đơn cho phụ huynh chưa có tài khoản thì sao? Mật khẩu? | Code | BR-02; `/parent-check`; `ParentAccountService` — SĐT làm username, mật khẩu mặc định, `must_change_password=true` | |
| C2.5 | Ai được thao tác trên một đơn? NV khác sửa được không? | Code | BR-07; `assigned_staff_id`; `claim/release/assign`(assign chỉ ADMIN) | |
| C2.6 | Tỷ lệ phí của đơn lấy ở đâu? Admin đổi tỷ lệ thì đơn cũ có đổi không? | Vì sao | `GET /fee-rates`, `platform_fee_policies` (chỉ thêm dòng mới); `class_requests.fee_percentage` chốt riêng cho từng đơn | |
| C2.7 | Gia sư thấy thông tin gì của đơn? Có thấy SĐT phụ huynh không? | Giới hạn | `PublicClassRequestController`, UC-T01 bước 2: ẩn SĐT, địa chỉ chi tiết (BR-09) | |
| C2.8 | Khi chọn ứng viên, NV tạo hợp đồng → sau đó đơn chuyển gì? Các đơn ứng tuyển khác ra sao? | Nghĩa | `POST /{id}/applications/{appId}/contracts`; BR-08 (cần gia sư + phụ huynh xác nhận); `class_applications` → SELECTED/REJECTED | |
| C2.9 | Dạy thử thất bại → ghép lại (REMATCH) hay hủy? | Code | FR-14; `rematch()`, `cancel()` | |
| C2.10 | Không có gia sư nào ứng tuyển thì sao? | Giới hạn | Hệ thống **không còn job nhắc phụ huynh** (bỏ ở V7). Đơn giữ `OPEN`; NV gỡ đăng, sửa học phí/yêu cầu rồi đăng lại, hoặc hủy đơn | |

### 3.7. Nhân viên hỗ trợ: tiếp nhận và giải quyết khiếu nại (C3) — phần dễ bị hỏi sâu nhất
| # | Câu hỏi | Kiểu | Tìm bằng chứng ở | ✅ |
|---|---|---|---|---|
| C3.1 | Trình bày Activity Diagram khiếu nại (Hình 2.1): ai làm gì, rẽ nhánh ở đâu? | Nghĩa | Hình 2.1; đối chiếu `create → preview → resolve → (kế toán) → RESOLVED` | |
| C3.2 | Phụ huynh có tự gửi khiếu nại trên web không? | Nghĩa | **Không**: NV lập đơn khi phụ huynh/gia sư liên hệ (2.1.3, FR-29). ⚠ TC-18 ghi ngược — xem Mục 6 | |
| C3.3 | Lớp nào được khiếu nại? Quá hạn thì sao? | Code | BR-18; `ComplaintTargetEvaluator.evaluate()`; `COMPLAINT_WINDOW_EXPIRED`; ⚠ code dùng `plusMonths(1)`, quyển ghi 4 tuần — Mục 6 | |
| C3.4 | Một lớp có 2 đơn khiếu nại cùng lúc? | Code | BR-19; `findOpenComplaintId` → `COMPLAINT_ALREADY_OPEN`; đơn "mở" = `PENDING/PROCESSING/NEEDS_INFO` | |
| C3.5 | Tính tiền hoàn thế nào? Cho ví dụ số cụ thể lớp online đã đóng học phí, dạy 3 buổi. | Đo | BR-23; `SettlementCalculator`; `SettlementCalculatorTest` — **tự lấy 1 ca test ra tính tay** | |
| C3.6 | Số buổi đã dạy lấy ở đâu? NV nhập sai thì sao? | Code | `SessionCounter.count()` gợi ý theo lịch; NV xác nhận với bên kia; `preview` trước khi giải quyết | |
| C3.7 | Vì sao bắt buộc minh chứng? Minh chứng lưu đâu? | Vì sao | **Cẩn thận: code KHÔNG bắt buộc minh chứng.** `validateEvidence()` (dòng 702) chỉ chặn > 5 tệp, sai kiểu, quá 5MB; `COMPLAINT_EVIDENCE_REQUIRED` khai báo nhưng không dùng; FE `validateResolve` cũng không đòi. Quyển BR-20 ghi bắt buộc → xem R10, trả lời thật. Lưu: MinIO `complaints/evidence` + bảng `complaint_attachments`; `resolve` gửi multipart; lỗi giữa chừng thì `deleteQuietly` xóa tệp vừa tải | |
| C3.8 | Lưu tệp lên MinIO thành công nhưng lưu DB lỗi thì sao? | Giới hạn | `resolve()`: `try … catch → deleteQuietly(uploaded)` rồi ném lại — dọn tệp mồ côi; transaction DB rollback | |
| C3.9 | Vì sao có trạng thái PROCESSING? Khi nào RESOLVED ngay? | Nghĩa | `awaitsAccountant` (có `refund` hoặc `payout`) → PROCESSING; không phát sinh tiền → RESOLVED | |
| C3.10 | NV có tự chuyển tiền được không? | Vì sao | BR-22 tách nhiệm vụ; ràng buộc DB `chk_disbursements_separation_of_duties` (`processed_by <> requested_by`) | |
| C3.11 | Kế toán thấy tài khoản sai thì sao? | Code | `RefundService` → `NEEDS_INFO`; NV `PUT /transfer-info` → `PROCESSING` | |
| C3.12 | Ghép lại gia sư (REMATCH) thì lớp cũ, đơn lớp, gia sư cũ ra sao? | Code | `closeClass()`, `StaffClassRequestService.rematchClass()`; `lock-tutor` khóa gia sư | |
| C3.13 | Hai NV cùng giải quyết một đơn? | Giới hạn | `lockWithStatus(id, PENDING)` khóa dòng + kiểm trạng thái | |
| C3.14 | Ai được giải quyết đơn? | Code | BR-21; `requireResponsible(actor, classId)` | |

### 3.8. Kế toán: theo dõi khoản thu, hoàn tiền và chi tiền (D1)
| # | Câu hỏi | Kiểu | Tìm bằng chứng ở | ✅ |
|---|---|---|---|---|
| D1.1 | Kế toán làm những việc gì trong hệ thống? Việc nào chưa làm? | Nghĩa | UC-ACC-02/03/04; 4 trang `/accountant/*`; UC-ACC-01, 05 chưa triển khai (Dashboard mock) | |
| D1.2 | Vì sao Kế toán không được sửa số tiền hoàn, chỉ chuyển đúng số? | Vì sao | Số do `SettlementCalculator` tính ở C3 hoặc ghi trên đơn; tách người tính và người chi | |
| D1.3 | Có mấy loại khoản chuyển? Chuyển cho ai, sinh ra khi nào? | Nghĩa | `disbursements.type`: `PARENT_REFUND`, `TUTOR_FEE_REFUND`, `TUTOR_PAYOUT`, `ABNORMAL_REFUND` | |
| D1.4 | Nguyên tắc bốn mắt thực hiện ở đâu? Admin có bị chặn không? | Code | `requireDifferentActor` (`REFUND_SAME_ACTOR`); `chk_disbursements_separation_of_duties`, `chk_abnormal_separation_of_duties`; BR-22 | |
| D1.5 | Không có biên lai thì có đặt `PAID` được không? | Giới hạn | `chk_disbursements_paid` (cần `proof_url`, `paid_amount`, `processed_by/at`); `REFUND_PROOF_REQUIRED` | |
| D1.6 | Hoàn tiền vượt số trung tâm đã thu thì sao? | Code | `RefundService.remaining()`, `REFUND_AMOUNT_EXCEEDED`; UNIQUE một phần `(payment_id, type)` | |
| D1.7 | Hai Kế toán cùng bấm "Xác nhận đã chuyển" một khoản thì sao? | Giới hạn | `lockPending` khóa dòng; người sau gặp `REFUND_INVALID_STATE`; UNIQUE một phần ở DB | |
| D1.8 | Kế toán trả lại khoản hoàn thì trạng thái nào đổi? Rồi ai làm tiếp? | Code | `reject()`: khoản `REJECTED`, khiếu nại `PROCESSING → NEEDS_INFO`; đơn bất thường → `NEEDS_INFO` rồi `updateTransferInfo()` | |
| D1.9 | Khi nào khiếu nại tự chuyển `RESOLVED`? | Code | `ComplaintSettlementCloser.closeIfSettled()`: hết khoản `PENDING` | |
| D1.10 | Khi nào được chi công gia sư? Chi sớm thì sao? | Code | `TutorPayoutService.pay()`: đến hạn + hết chờ hoàn + phụ huynh đã đóng, không thì `PAYOUT_NOT_READY` (409) | |
| D1.11 | Vì sao khóa theo thứ tự refund → complaint → payment? | Vì sao | Tránh deadlock; comment trong `RefundService.pay()` | |
| D1.12 | Biên lai lưu ở đâu? Lỗi giữa chừng thì tệp ra sao? | Giới hạn | MinIO ngoài transaction; `RefundService` xóa tệp khi lỗi; `TutorPayoutService` không có `try/catch` (điểm yếu) | |
| D1.13 | Đơn giao dịch bất thường khác giao dịch `ANOMALY` của PayOS thế nào? | Nghĩa | `abnormal_transactions` (do NV gửi, Kế toán xác minh) khác `payment_transactions.status='ANOMALY'`; R5 | |
| D1.14 | Kế toán lọc, tổng hợp, xuất Excel ra sao? | Code | `GET /payments` + `/payments/total`; `paymentExport.js` (FR-35) tạo `.xlsx` ở trình duyệt | |
| D1.15 | Vì sao dùng `numeric(12,0)` và `BigDecimal`, không dùng `double`? | Vì sao | Tránh sai số dấu phẩy động; VNĐ không có phần lẻ; `RoundingMode.HALF_UP` | |
| D1.16 | Phí nhận lớp làm tròn khác số tiền khiếu nại chỗ nào? | Đo | Phí nhận lớp tròn **nghìn** (BR-13, `FeeCalculator`); khiếu nại tròn **đồng** (`SettlementCalculator.round`) | |

---

## 4. KỊCH BẢN DEMO (CHẠY THỬ ÍT NHẤT 2 LẦN TRƯỚC NGÀY BẢO VỆ)

**Chuẩn bị:** DB local `tutor_db_v8` (dữ liệu mẫu có sẵn, mọi tài khoản mật khẩu `123456`: `support-staff`, `accountant`, `tutor`, `parent`, `admin`); Rocket.Chat phải bật (chat, hợp đồng); MinIO bật (tệp minh chứng). Mở sẵn 4 cửa sổ trình duyệt ẩn danh: Khách, Gia sư, Nhân viên hỗ trợ, Kế toán. Mở sẵn DBeaver với các truy vấn ở Mục 5, IDE mở sẵn các file ở Mục 2.

Mỗi bước demo đi theo nhịp **Web → DB → Code**: bấm trên web, chuyển DBeaver chạy truy vấn thấy dòng đổi, mở code chỉ đúng hàm.

| Bước | Role | Thao tác trên web | Xem DB (Mục 5) | Mở code |
|---|---|---|---|---|
| 1 | Khách | `/tutors` lọc, mở 1 hồ sơ | Q1 | `PublicTutorService` |
| 2 | Khách | `/contact` gửi tư vấn (thử gửi 2 lần cùng SĐT) | Q2: chỉ 1 dòng `CONSULT` | `ConsultationService.submit()` |
| 3 | Khách | `/tutor/register` đăng ký | Q3: `INCOMPLETE` | `AuthenticationController` |
| 4 | Gia sư | Hồ sơ: khai, tải bằng cấp, Gửi duyệt | Q3: `PENDING`, `submitted_at` | `TutorProfileService.submitForReview()` |
| 5 | NV hỗ trợ | Gia sư → Từ chối (không lý do → lỗi; có lý do → OK) | Q3: `REJECTED` + lý do; Q8 audit | `AdminTutorService.reject()` |
| 6 | Gia sư | Sửa, gửi lại | Q3: lý do bị xóa | — |
| 7 | NV hỗ trợ | Duyệt | Q3: `ACTIVE`; credentials verified; Q8 `APPROVE_TUTOR` | `AdminTutorService.approve()` |
| 8 | NV hỗ trợ | Lớp cần gia sư: mở đơn tư vấn bước 2 → Bắt đầu → điền thông tin → Đăng lớp | Q4: `NEW → WORKING → OPEN`; Q4b events | `StaffClassRequestService.publish()` |
| 9 | Gia sư | Ứng tuyển lớp vừa đăng | Q5 `APPLIED` | — |
| 10 | NV hỗ trợ | Chọn ứng viên → tạo hợp đồng → **gia sư + phụ huynh chấp nhận: đơn `MATCHED`, lớp `TRIAL`** → dạy thử → gia sư báo đạt (lớp tại nhà tự chuyển) hoặc NV xác nhận: **lớp `ACTIVE`, sinh khoản phí** (đơn vẫn `MATCHED`) | Q4 `MATCHED` (sau bước chấp nhận hợp đồng); Q6 khoản phí `UNPAID`, `due_date` (sau bước xác nhận đạt) | `ContractAcceptService.closeRequest()`, `complete()` → `activateTrialClass()`, `FeeCalculator` |
| 11 | Kế toán | Khoản phí: lọc, xem tổng, xuất Excel | Q6 | `PaymentController.search/total` |
| 12 | NV hỗ trợ | Khiếu nại: lập đơn cho lớp trên → Xem trước tiền → Giải quyết kèm minh chứng | Q7 `PENDING → PROCESSING`; `complaint_attachments`; `disbursements PENDING` | `ComplaintService.resolve()`, `SettlementCalculator` |
| 13 | NV hỗ trợ | Thử lập đơn thứ hai cho cùng lớp → lỗi | — | `COMPLAINT_ALREADY_OPEN` |
| 14 | Kế toán | Hoàn tiền: chuyển + nộp biên lai | Q7 `RESOLVED`; `disbursements PAID`, `proof_url` | `RefundService` |

**Phương án dự phòng:** quay video màn hình toàn bộ kịch bản; chụp ảnh từng bước. Nếu PayOS/Rocket.Chat lỗi lúc demo, chuyển sang video và giải thích bằng sơ đồ tuần tự.

---

## 5. TRUY VẤN DBEAVER CHUẨN BỊ SẴN

```sql
-- Q1. Gia sư công khai (chỉ ACTIVE)
SELECT u.id, u.full_name, t.profile_status, t.university, t.is_open_to_teaching
FROM tutors t JOIN users u ON u.id = t.id
WHERE t.profile_status = 'ACTIVE' ORDER BY u.id DESC;

-- Q2. Yêu cầu tư vấn
SELECT id, source, status, contact_name, contact_phone, parent_id, assigned_staff_id, created_at
FROM class_requests WHERE source = 'CONSULT' ORDER BY id DESC;

-- Q3. Vòng đời hồ sơ gia sư + bằng cấp
SELECT u.username, t.profile_status, t.rejection_reason, t.submitted_at, t.reviewed_by, t.reviewed_at
FROM tutors t JOIN users u ON u.id = t.id ORDER BY t.updated_at DESC LIMIT 10;
SELECT tutor_id, title, file_url, is_verified, verified_at FROM tutor_credentials ORDER BY id DESC LIMIT 10;

-- Q4. Đơn lớp cần gia sư theo nguồn và trạng thái
SELECT id, source, status, assigned_staff_id, fee_percentage, teaching_mode, price_per_session, sessions_per_week
FROM class_requests ORDER BY updated_at DESC LIMIT 10;
-- Q4b. Lịch sử phân công
SELECT * FROM class_request_events ORDER BY id DESC LIMIT 10;

-- Q5. Đơn ứng tuyển
SELECT id, class_request_id, tutor_id, status, applied_at FROM class_applications ORDER BY id DESC LIMIT 10;

-- Q6. Khoản phí nhận lớp / học phí
SELECT id, class_id, payer_type, fee_percentage, amount, status, due_date, paid_at, paid_transaction_id
FROM payments ORDER BY id DESC LIMIT 10;
SELECT id, payment_id, status, requested_amount, received_amount, anomaly_note FROM payment_transactions ORDER BY id DESC LIMIT 10;

-- Q7. Khiếu nại, minh chứng, khoản chi
SELECT id, class_id, complainant_role, case_type, request_outcome, sessions_taught, status, received_by, resolved_by
FROM complaints ORDER BY id DESC LIMIT 10;
SELECT complaint_id, file_name, file_url FROM complaint_attachments ORDER BY id DESC LIMIT 10;
SELECT id, complaint_id, type, amount, status, requested_by, processed_by, proof_url FROM disbursements ORDER BY id DESC LIMIT 10;

-- Q8. Nhật ký thao tác
SELECT created_at, user_id, action, entity_type, entity_id, details FROM audit_logs ORDER BY id DESC LIMIT 15;

-- Q9. Xem ràng buộc CHECK của một bảng (khi bị hỏi "chặn trạng thái sai thế nào")
SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'complaints'::regclass AND contype = 'c';
```
Chạy thử từng câu một lần trên `tutor_db_v8`; câu nào lỗi tên cột thì sửa ngay trong file này.

---

## 6. CHỖ QUYỂN LỆCH VỚI CODE / DỄ BỊ BẮT BẺ (đọc kỹ, chuẩn bị cách giải thích)

Đây là các điểm mình thấy khi đối chiếu quyển v4_Final với mã `origin/main` (`6ec5143`). Quyển đã nộp thì không sửa được nữa, nên bạn cần **biết trước và trả lời thẳng thắn** nếu bị hỏi (nói rõ cái nào là bản chuẩn).

| # | Vị trí trong quyển | Vấn đề | Thực tế trong code |
|---|---|---|---|
| R1 | Bảng 4.5, TC-18 "Phụ huynh gửi khiếu nại" | Mâu thuẫn với 2.1.3, FR-29: NV hỗ trợ lập đơn khi phụ huynh liên hệ | `POST /complaints` chỉ `SUPPORT_STAFF, ADMIN` |
| R2 | BR-18, 2.1.3 "4 tuần đầu" | Code tính hạn **1 tháng** | `ComplaintTargetEvaluator` dòng 80 `activeFrom.plusMonths(1)` |
| R3 | Bảng 4.5 TC-07, Kết luận "đề xuất lớp học" | Thuật ngữ cũ; đã đổi thành "hợp đồng lớp học" | `contracts` |
| R4 | Bảng 2.6 dòng 19 "Ôn tập câu hỏi đã lưu"; Kết luận "câu được lưu lại" | Học sinh không còn tự lưu câu (theo bàn giao) — FR-24 lại ghi "thêm hoặc bỏ câu" | Phần của thành viên khác, chỉ cần biết |
| R5 | Bảng 2.6 dòng 25 "Kế toán: Xử lý giao dịch PayOS bất thường" | Khác với "Đơn giao dịch bất thường" (FR-32/33). Thực ra là 2 thứ: giao dịch PayOS lệch (`ANOMALY`) và đơn hoàn tiền bất thường (`abnormal_transactions`) | Phân biệt rõ khi trả lời |
| R6 | Bảng 2.6 không có dòng "Kế toán theo dõi học phí" riêng; 4.2.5 chỉ có Hình 4.24 phí nhận lớp | Phần học phí phụ huynh (lớp online) chưa có ảnh cổng kế toán | Chuẩn bị demo trực tiếp `payer_type='PARENT'` |
| R7 | 2.3.5 có dấu "." thừa sau Hình 2.14 | Lỗi trình bày nhỏ | — |
| R8 | Bảng 4.5 toàn bộ "Đạt" nhưng quyển không nêu ngày chạy, môi trường | Hỏi "[Đo] kiểm thử khi nào, ai chạy" | Ghi lại ngày, môi trường bạn đã chạy |
| R9 | `ComplaintCaseType` còn 3 giá trị cũ, `ComplaintType` chỉ còn `REFUND` trong enum nhưng DB cho `NON_REFUND` | Có thể bị hỏi khi mở code | Giải thích: giữ để tương thích dữ liệu cũ |

**Điểm yếu trong code tìm thấy khi viết lại Mục 2** (quyển không nhắc, nhưng mở code là thấy; chuẩn bị câu "nếu làm tiếp sẽ sửa thế nào"):
| # | Ở đâu | Vấn đề | Cách trả lời / hướng sửa |
|---|---|---|---|
| R10 | `ComplaintService.validateEvidence()` dòng 702; `complaintModel.validateResolve` | BR-20 ghi minh chứng **bắt buộc**, code chỉ giới hạn tối đa 5 tệp; `COMPLAINT_EVIDENCE_REQUIRED` không dùng | Thừa nhận; sửa bằng một dòng kiểm tra `files.isEmpty()` ở BE + FE |
| R11 | `AuthenticationService.registerTutor()` dòng 166 | Không có `@Transactional`: tạo `users` xong mà tạo `tutors` lỗi thì còn tài khoản mồ côi | Thêm `@Transactional` |
| R12 | `TutorProfileService.cancelProfileForReview`, `tutorApi.cancelProfileForReview` | Rút duyệt có API, **giao diện chưa có nút** | "API đã có, giao diện chưa nối" |
| R13 | `TutorProfileService.submitForReview` | BE không kiểm tra hồ sơ đủ thông tin; chỉ FE kiểm. Gọi API thẳng thì gửi duyệt được hồ sơ trống | NV duyệt vẫn chặn được bằng mắt; sửa bằng hàm kiểm tra phía BE |
| R14 | `PublicTutorResponse` | Hồ sơ công khai trả `address` và `fileUrl` tệp bằng cấp (thư mục `credentials` đọc công khai) | Bỏ `address` khỏi DTO công khai; dùng presigned URL cho bằng cấp |
| R15 | `TutorProfileService` lưu chuyên môn / bằng cấp | Gia sư `ACTIVE` sửa bằng cấp → các dòng thành `is_verified=false` nhưng hồ sơ vẫn `ACTIVE`, không quay lại hàng duyệt | Hở BR-04; hướng sửa: chuyển về `PENDING` hoặc đánh dấu "cần duyệt lại" |
| R16 | `PhoneRateLimiter` (gửi tư vấn) | Giới hạn tần suất lưu **trong bộ nhớ**: khởi động lại là mất, chạy nhiều máy chủ thì không chia sẻ | Đủ cho một máy chủ; mở rộng thì dùng Redis |
| R17 | `TutorProfileController` | Trả DTO trực tiếp, không bọc `ApiResponse{code,message,result}` như các controller khác | Không thống nhất định dạng phản hồi; nếu bị hỏi thì nhận là chưa đồng bộ |
| R18 | `FE/lib/paymentApi.js` dòng 153–171 | Hàm của luồng "nộp biên lai, kế toán duyệt" cũ, BE không còn endpoint | Code chết, chưa dọn |
| R19 | `StaffClassRequestService.create()` vs `CreateClassRequest` | Tỷ lệ phí mặc định 40 (SQL) khác 35 (DTO, cột DB) | FE luôn gửi tỷ lệ từ `/fee-rates` nên không lộ; nên thống nhất |
| R20 | Tệp tải lên ở hồ sơ gia sư | Tải tệp trước, lưu hồ sơ sau; lưu lỗi thì tệp mồ côi trên MinIO (phần khiếu nại thì có dọn) | Thêm dọn tệp khi lỗi như `ComplaintService` |
| R21 | `V3__drop_redundant_class_request_links.sql` | Bỏ cột thừa làm DB mất `chk_class_requests_ready` và `uq_classes_one_current_per_request` | Code vẫn kiểm (`publish()`, khóa dòng đơn); hướng sửa: thêm lại ràng buộc bằng migration hoặc trigger |
| R22 | ERD / bảng trong quyển | Có thể còn `class_requests.student_id`, `student_name`, `student_school`, `student_learning_goal`, `classes.class_request_id` | Nói rõ: quyển chốt trước khi chuẩn hóa schema (V3–V7), bản chuẩn là code |

Nếu muốn rà kỹ hơn cả quyển, mở một phiên mới và yêu cầu "luyện bảo vệ / hội đồng giả" (skill `bachelor-thesis-review`), ghi kết quả vào `docs/defense-notes.md`.

---

## 7. LỊCH HỌC ĐỀ XUẤT (7 BUỔI, MỖI BUỔI 2–3 GIỜ)

Nếu còn ít ngày hơn, gộp B1+B2 và B5+B6.

| Buổi | Nội dung | Đầu ra kiểm được |
|---|---|---|
| **B1** | Nghiệp vụ tổng thể: đọc lại 2.1 (Bảng 2.1–2.4, BR-01→25, FR), 3 cách ghép lớp, Hình 2.1 | Kể lại không nhìn: 5 giai đoạn, 3 cách ghép, luồng khiếu nại |
| **B2** | Sơ đồ: UC tổng quát (Hình 2.3) chỉ ra UC của bạn; 4 máy trạng thái Hình 2.10, 2.11, 2.14 (+ trạng thái `payments`); SD 2.5.1, 2.5.4; Activity Hình 2.1 | Vẽ tay lại 3 máy trạng thái C1, C2, C3 trên giấy, ghi tên hàm chuyển trạng thái cạnh mỗi mũi tên |
| **B3** | Class + ERD: Bảng 2.13, Hình 2.17 (Hồ sơ gia sư), 2.18 (Yêu cầu lớp), 2.21/ERD 2.6.6 (Thanh toán, khiếu nại). Đối chiếu từng lớp ↔ bảng ↔ Entity Java | Với mỗi bảng trong Mục 2: nói được khóa ngoại và 1 ràng buộc CHECK |
| **B4** | Code BE: A1–A3, B1, C1 (đọc controller → service → repository), chạy `AdminTutorServiceTest`, `TutorProfileServiceTest`, `ConsultationServiceTest` | Trả lời được 3.2–3.5 |
| **B5** | Code BE: C2, C3, D1 (`StaffClassRequestService`, `ComplaintService`, `SettlementCalculator`, `RefundService`, `TutorPayoutService`), chạy các test tương ứng, tự tính tay 2 ca tiền | Trả lời được 3.6–3.8; ghi số test pass thật |
| **B6** | Code FE: lần theo 1 nút bấm từ trang `.jsx` → `lib/*Api.js` → endpoint. Làm cho 4 chức năng: gửi tư vấn, duyệt hồ sơ, giải quyết khiếu nại, danh sách khoản phí | Mở được file FE đúng trong <15 giây khi được hỏi |
| **B7** | Tổng duyệt: chạy kịch bản demo Mục 4 bấm giờ (mục tiêu ≤10 phút), chạy SQL Mục 5, nhờ bạn hỏi ngẫu nhiên 15 câu từ Mục 3; xem lại Mục 6 | Toàn bộ cột ✅ được tích; có video dự phòng |

### Mẹo trả lời
- Câu hỏi về **"tại sao"** → trả lời theo khung: *vấn đề nghiệp vụ → phương án đã cân nhắc → lý do chọn → đánh đổi*.
- Câu hỏi **"chỉ code"** → luôn đi theo đường: route FE → hàm trong `lib/` → `@...Mapping` controller → service → bảng DB.
- Không biết → nói thật "phần này em chưa xử lý / thuộc phần bạn X", rồi nêu hướng sẽ làm. Không bịa kết quả chưa có.
