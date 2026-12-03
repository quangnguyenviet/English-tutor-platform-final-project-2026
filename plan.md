# Kế hoạch: Route riêng xem chi tiết bài làm học sinh

## Context

Modal lịch sử hiện tại chỉ phù hợp để xem nhanh. Gia sư muốn xem sâu từng lượt làm bài trên một trang riêng, có URL để mở lại/chia sẻ trong phạm vi phiên làm việc, không bị giới hạn chiều cao modal và có không gian hiển thị đầy đủ câu hỏi, bốn lựa chọn, đáp án học sinh, đáp án đúng, giải thích, kỹ năng/CEFR và thống kê lượt làm.

Backend đã có endpoint chi tiết dành cho gia sư:
`GET /api/v1/tutor/quizzes/{quizId}/attempts/{attemptId}`.
Endpoint này đã kiểm tra role/ownership và trả `TutorAttemptDetail` cùng danh sách câu hỏi. Phạm vi lần này tập trung chuyển frontend từ modal chi tiết sang route riêng và làm màn hình chi tiết hoàn chỉnh.

## Route đề xuất

- Route mới: `/tutor/classes/:classId/exercises/:quizId/attempts/:attemptId`
- Component mới: `frontend/src/pages/tutor/TutorQuizAttemptDetail.jsx`.
- Đặt route cụ thể trước route cũ `/tutor/classes/:classId/exercises/:exerciseId` để không bị route tổng quát bắt nhầm.
- Trang dùng AppShell/TutorClassWorkspace hiện có, vì vậy vẫn giữ sidebar lớp học, dark mode và layout chung; không tạo shell mới.
- Từ danh sách lịch sử, nút **Xem chi tiết** dùng `Link`/`navigate` tới route mới. Có nút quay lại lịch sử quiz và quay lại danh sách bài tập.

## Phạm vi triển khai

### 1. Màn hình chi tiết riêng

Trang sẽ lazy-load bằng `apiGetTutorQuizAttemptDetail(token, quizId, attemptId)` và có đầy đủ trạng thái:

- Skeleton khi tải.
- Lỗi quyền/không tìm thấy với nút thử lại và quay lại danh sách.
- Dữ liệu rỗng hoặc attempt không có câu trả lời.
- Nội dung hoàn chỉnh trên desktop/mobile.

Bố cục đề xuất theo Midnight Academic:

1. Breadcrumb/quay lại: “Bài tập” → tên quiz → “Chi tiết lượt làm”.
2. Header card: tên quiz, trạng thái lượt (`Đang làm`, `Đã hoàn thành`, `Quá hạn`), mã lượt, thời gian bắt đầu/kết thúc.
3. Stat cards: số câu đúng, số câu sai, chưa trả lời, tỷ lệ đúng; dùng `Card`, `Badge`, `ProgressBar`, `StatCard` nếu phù hợp.
4. Khu vực “Chi tiết từng câu”: mỗi câu hiển thị nội dung, metadata kỹ năng/CEFR, bốn lựa chọn A–D với đánh dấu rõ lựa chọn của học sinh và đáp án đúng, trạng thái đúng/sai/chưa trả lời, giải thích.
5. Khu vực tổng kết: điểm Elo thay đổi và ghi chú dữ liệu chỉ đọc nếu có.
6. Có thể bổ sung bộ lọc nhanh `Tất cả / Đúng / Sai / Chưa trả lời` ở client để gia sư rà soát nhanh; không gọi API thêm.

Tất cả text UI bằng tiếng Việt, icon chỉ dùng `lucide-react`, hỗ trợ Light/Dark và không tràn ngang trên mobile.

### 2. Điều chỉnh trang quản lý bài tập

- `ManageAssignments.jsx` giữ modal lịch sử ở mức summary.
- Nút “Xem chi tiết” chuyển thành `Link` tới route mới, truyền `classId`, `quizId`, `attemptId` và có `from` nếu cần quay lại đúng trang.
- Xóa state/detail loading và phần render chi tiết trong modal vì không còn cần tải chi tiết trong modal.
- Sau khi điều hướng, modal đóng tự nhiên; nút quay lại route dùng `navigate(-1)` an toàn hoặc URL quản lý quiz rõ ràng.
- Modal vẫn giữ loading/error/empty cho danh sách attempts.

### 3. Đăng ký route và dữ liệu

- `frontend/src/App.jsx`: import page mới và thêm route dưới nhóm Tutor.
- `frontend/src/lib/quizApi.js`: tái sử dụng API detail đã có; không thêm endpoint mới nếu contract backend hiện tại đủ.
- Nếu cần hiển thị tên lớp hoặc tên bài giảng, page có thể dùng `classId` chỉ cho đường dẫn quay lại; không gọi thêm API không cần thiết.
- Không tạo migration mới và không thay đổi logic làm bài của học sinh.

## File dự kiến thay đổi

- `frontend/src/App.jsx`: import và đăng ký route cụ thể.
- `frontend/src/pages/tutor/TutorQuizAttemptDetail.jsx`: trang mới.
- `frontend/src/pages/tutor/manage/ManageAssignments.jsx`: đổi nút modal detail thành link route, loại bỏ state/render detail inline.
- `frontend/src/lib/quizApi.js`: chỉ chỉnh nếu cần chuẩn hóa tên hàm/API detail hiện có.
- Có thể thêm test model/helper nếu logic lọc trạng thái được tách riêng; hiện frontend chưa có test runner cho page.
- Backend hiện đã có endpoint/detail response; chỉ chỉnh backend nếu kiểm tra contract thực tế phát hiện thiếu trường cần cho giao diện.

## Mapping bảng DB theo từng thao tác

| Thao tác | Bảng đọc | Điều kiện/ghi chú | Bảng ghi |
|---|---|---|---|
| Tải chi tiết lượt | `quizzes`, `lessons`, `classes` | Backend xác minh quiz thuộc lớp do tutor hiện tại sở hữu và suy ra học sinh của lớp | Không ghi |
| Xác minh lượt | `quiz_attempts` | Khớp đồng thời `attempt_id`, `quiz_id`, `student_id`; chặn truy cập chéo quiz/lớp | Không ghi |
| Thống kê lượt | `quiz_attempts` | Đọc trạng thái, thời gian, số đúng/tổng, Elo thay đổi | Không ghi |
| Danh sách câu | `quiz_questions`, `skills` | Đọc nội dung, lựa chọn, kỹ năng, CEFR, đáp án đúng/giải thích | Không ghi |
| Bài làm học sinh | `quiz_answers` | Join theo `question_id` và `attempt_id`; câu chưa trả lời vẫn hiển thị từ `quiz_questions` | Không ghi |

Không ghi vào `quizzes`, `quiz_attempts`, `quiz_answers`, `audit_logs` hoặc bảng khác. Không tạo migration.

## Quyết định kỹ thuật

1. Dùng route lồng dưới workspace lớp để gia sư giữ nguyên ngữ cảnh lớp và sidebar.
2. Dùng `attemptId` bắt buộc, không dùng result “lượt mới nhất”, nhằm tránh trộn dữ liệu giữa các lần retake.
3. Trang detail chỉ đọc; không cho sửa/chấm lại/nộp bài.
4. Nút từ modal dùng route trực tiếp thay vì mở modal con; modal chỉ đảm nhiệm lịch sử summary.
5. Dùng component UI sẵn có và tách các hàm trình bày lựa chọn/trạng thái nhỏ trong page để dễ kiểm thử và bảo trì.

## Verification

- Chạy `npm run lint` và `npm run build` trong `frontend`.
- Kiểm thử thủ công:
  - Từ `/tutor/classes/:classId/exercises`, mở Lịch sử và chọn “Xem chi tiết”; URL đúng và trang tải độc lập sau refresh.
  - Kiểm tra lượt `COMPLETED`, `ACTIVE` có câu bỏ trống, `EXPIRED`, nhiều lượt retake.
  - Đối chiếu từng câu: lựa chọn học sinh, đáp án đúng, đúng/sai, giải thích, skill/CEFR.
  - Kiểm tra filter câu hỏi, quay lại lịch sử, quay lại danh sách, mobile/dark mode.
  - Thử quiz/attempt khác lớp hoặc không tồn tại để xác nhận backend từ chối.
- Backend: không thay đổi contract nếu endpoint hiện tại đủ; chạy compile/test liên quan để đảm bảo API đang dùng vẫn hoạt động.

Sau khi hoàn tất và kiểm tra build/lint, dừng để người dùng tự kiểm thử và duyệt; không tự commit.
