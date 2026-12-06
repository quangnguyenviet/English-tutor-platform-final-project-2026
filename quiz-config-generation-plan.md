# Context

Prototype [prototypes/quiz-structured-form.html](prototypes/quiz-structured-form.html) mô tả một luồng soạn quiz có cấu hình rõ ràng: gia sư nhập thông tin quiz (tiêu đề, mục tiêu, bài giảng, số câu, CEFR), cấu hình sinh (độ khó, chủ điểm, nhóm kỹ năng), bấm **Sinh bản xem trước**, sau đó xem các câu AI đề xuất ở vùng làm việc và duyệt từng câu hoặc toàn bộ trước khi đưa vào quiz. Chat AI vẫn được giữ để chỉnh sửa linh hoạt sau đó; không câu AI nào tự động được lưu/gộp nếu gia sư chưa duyệt.

Code hiện tại đã có nền tảng phù hợp: [QuizAuthoring.jsx](frontend/src/pages/tutor/manage/QuizAuthoring.jsx) quản lý câu hỏi, preview-diff, undo, lưu/giao quiz; [QuizAiAssistant.jsx](frontend/src/components/tutor/QuizAiAssistant.jsx) gọi endpoint chat stateless; [quizMergeModel.js](frontend/src/lib/quizMergeModel.js) xử lý mapping câu mới/thay thế; backend `AiQuizService` đã gom hồ sơ kỹ năng ẩn danh và AI service đã có schema chat. Vì vậy không tạo luồng AI hoặc bảng dữ liệu mới; bổ sung lớp cấu hình lên luồng chat hiện hữu và tái sử dụng cơ chế preview/duyệt.

## Phạm vi đề xuất

- Tích hợp form cấu hình vào màn soạn quiz, bám layout prototype nhưng theo design system React hiện tại.
- Nút sinh cấu hình sẽ tạo một yêu cầu có cấu trúc gửi qua endpoint `POST /api/v1/lessons/{lessonId}/quizzes/ai-chat`, kèm `cefrHint` và ngữ cảnh cấu hình trong message.
- Hiển thị trạng thái đang sinh/lỗi/thử lại; kết quả đi vào `aiProposals`, không tự động thay đổi `questions`.
- Duyệt từng câu / duyệt tất cả / từ chối / hoàn tác vẫn dùng model hiện tại.
- Giữ tab chat và hồ sơ kỹ năng; khi gửi chat, cấu hình hiện tại vẫn là nguồn tham chiếu để chat tiếp tục hiểu quiz đang soạn.
- Không thêm migration, bảng, lịch sử chat hoặc endpoint AI riêng trong lát cắt này.

# Files và cách triển khai

## 1. Model cấu hình và API contract

- Mở rộng [frontend/src/lib/quizApi.js](frontend/src/lib/quizApi.js) để `apiAiChatQuiz` nhận `cefrHint` (hiện backend payload đã có trường này nhưng frontend service đang truyền `null` từ backend) và giữ nguyên `pendingQuestions`/`recentMessages`.
- Tạo pure model mới, ví dụ [frontend/src/lib/quizGenerationConfig.js](frontend/src/lib/quizGenerationConfig.js), chứa giá trị mặc định, danh sách lựa chọn, validation và hàm dựng message từ cấu hình. Model phải:
  - chuẩn hóa `count` trong giới hạn UI/backend;
  - yêu cầu chủ điểm hợp lệ và ít nhất một kỹ năng;
  - giữ `title`, `learningGoal`, `topic`, `difficulty`, `cefr`, `count`, `skills`;
  - tạo yêu cầu tiếng Việt rõ ràng, có số câu/chủ điểm/CEFR/độ khó/kỹ năng, không đưa PII;
  - không mutate state.
- Bổ sung unit tests cho model: mặc định, trim/giới hạn số câu, kỹ năng rỗng, prompt chứa đầy đủ cấu hình và prompt không làm mất yêu cầu tự do.

## 2. UI form cấu hình

- Sửa [frontend/src/pages/tutor/manage/QuizAuthoring.jsx](frontend/src/pages/tutor/manage/QuizAuthoring.jsx):
  - thêm `generationConfig` state được khởi tạo từ `title`, `detail.title`, CEFR mặc định và kỹ năng catalog;
  - thêm tab **Cấu hình** trong khung điều khiển bên phải, cạnh **Trợ lý AI** và **Hồ sơ kỹ năng**;
  - dựng các section tương ứng prototype: thông tin quiz, sinh câu hỏi, chủ điểm, độ khó, CEFR, số câu, nhóm kỹ năng; tái sử dụng `Card`, `Badge`, `Button`, icon `lucide-react`, input styles và dark mode hiện có;
  - summary cố định ở header/footer (số câu, CEFR, độ khó, kỹ năng) để gia sư không phải cuộn lên kiểm tra;
  - nút **Sinh bản xem trước** bị disable khi form chưa hợp lệ, đang gọi API hoặc quiz không còn ở trạng thái có thể chỉnh;
  - đồng bộ tiêu đề cấu hình với tiêu đề quiz nhưng không ghi đè tiêu đề gia sư đã sửa ngoài ý muốn;
  - khi sinh thành công, chuyển về tab AI hoặc vùng proposal đang có, giữ config để sinh lại/chỉnh tiếp;
  - khi đổi cấu hình sau khi đã có proposal, không tự xóa proposal; hiển thị thông báo rõ rằng lần sinh kế tiếp dùng cấu hình mới.
- Tách panel thành component mới nếu `QuizAuthoring.jsx` trở nên quá dài, ví dụ [frontend/src/components/tutor/QuizGenerationConfigPanel.jsx](frontend/src/components/tutor/QuizGenerationConfigPanel.jsx). Component chỉ nhận config/options/callback, không gọi API trực tiếp.
- Chỉnh [frontend/src/components/tutor/QuizAiAssistant.jsx](frontend/src/components/tutor/QuizAiAssistant.jsx) để nhận `initialMessage`/hàm gửi yêu cầu cấu hình hoặc để cha gọi chung một callback; tránh nhân đôi logic gọi API. Chat thường vẫn giữ quick prompts, retry, timeout và lịch sử.
- Đảm bảo mobile không tạo thêm cột tràn ngang; trên desktop giữ tỷ lệ 3/2 và vùng panel cuộn nội bộ như hiện tại, tránh người dùng phải cuộn toàn trang quá nhiều.

## 3. Backend truyền cấu hình qua contract hiện có

- Sửa [backend/src/main/java/com/mycompany/englishtutor/module/quiz/api/request/AiChatQuizRequest.java](backend/src/main/java/com/mycompany/englishtutor/module/quiz/api/request/AiChatQuizRequest.java) nếu cần thêm một object cấu hình typed (khuyến nghị `GenerationConfig`) thay vì nhồi mọi dữ liệu vào message. Object chỉ chứa `count`, `cefr`, `difficulty`, `topic`, `skills`, `learningGoal`; thêm validation giới hạn độ dài/số lượng.
- Sửa [AiQuizService.java](backend/src/main/java/com/mycompany/englishtutor/module/quiz/service/AiQuizService.java) để:
  - validate cấu hình trước khi gọi AI;
  - map `cefr` vào `AiChatPayload.cefrHint` (thay vì luôn truyền `null`);
  - dựng message cấu hình an toàn hoặc truyền config thành phần vào prompt payload theo contract đã thống nhất;
  - vẫn ưu tiên `pendingQuestions` do frontend gửi, giới hạn recent messages 10, giữ guard sở hữu và ẩn danh học sinh.
- Sửa DTO AI tương ứng nếu chọn object typed; wire format phải khớp [ai/app/schemas.py](ai/app/schemas.py). Nếu không mở rộng schema AI, backend sẽ biến config thành message có cấu trúc và chỉ cần bật `cefr_hint`; đây là phương án ít thay đổi nhất.
- Cập nhật [ai/app/prompt.py](ai/app/prompt.py) và [ai/app/llm.py](ai/app/llm.py) để ưu tiên các tham số cấu hình rõ ràng, đặc biệt số lượng câu, CEFR, kỹ năng và độ khó; mock provider phải tạo đúng số câu được yêu cầu trong giới hạn, không luôn trả 3–5 câu.
- Cập nhật schema/test AI nếu thêm trường typed; vẫn giữ AD-2 (không PII) và AD-4 (4 lựa chọn, đáp án, explanation, CEFR, skill hợp lệ).

## 4. Lưu quiz và source

- Không đổi flow lưu/giao trong [QuizAuthoring.jsx](frontend/src/pages/tutor/manage/QuizAuthoring.jsx): chỉ sau khi gia sư duyệt proposal, `hasAiContent` mới bật và payload tạo mới có `source: AI_DIRECT`.
- Không ghi cấu hình vào database ở lượt này; cấu hình là state phiên soạn. API create/update hiện có tiếp tục ghi `quizzes` và `quiz_questions` như hiện tại.
- Nếu yêu cầu sản phẩm sau này cần mở lại cấu hình, lập task riêng với migration forward-only và ERD; không thêm migration cho phạm vi hiện tại.

# Mapping database theo operation

| Operation | Tables/views read | Tables written |
|---|---|---|
| Sinh quiz từ form (`POST /lessons/{lessonId}/quizzes/ai-chat`) | `lessons`, `classes`, `students`, `v_student_skill_stats`, `skills`; `quizzes`, `quiz_questions` chỉ fallback khi không có `pendingQuestions`/đang sửa quiz | Không ghi (chat stateless) |
| Đọc catalog/hồ sơ kỹ năng | `skills`; `classes`, `students`, `v_student_skill_stats` (view dùng dữ liệu quiz) | Không ghi |
| Lưu quiz sau khi duyệt (`POST /lessons/{lessonId}/quizzes`) | `lessons`, `classes`, `skills` để kiểm tra quyền và mã kỹ năng | `quizzes`, `quiz_questions` |
| Sửa quiz nháp (`PUT /quizzes/{id}`) | `quizzes`, `quiz_questions`, `skills` | `quizzes`, `quiz_questions` (ghi đè câu hỏi theo nghiệp vụ) |
| Giao quiz (`POST /quizzes/{id}/assign`) | `quizzes`, `classes` | `quizzes`, `notifications` |

# Verification

1. Chạy unit tests frontend cho `quizGenerationConfig`, `quizMergeModel` và các test hiện có; chạy `npm run lint` và `npm run build`.
2. Chạy test backend `AiQuizServiceTest` và test request/serialization; chạy `mvn test` module quiz.
3. Chạy test AI schema/prompt/mock; gọi endpoint AI mock với cấu hình 1, 5 và 10 câu, xác minh đúng số lượng, CEFR, skill và 4 options.
4. Kiểm thử UI end-to-end: mở soạn quiz → nhập cấu hình → sinh → proposal xuất hiện → duyệt một câu/tất cả → sửa thủ công → undo → lưu nháp; xác minh chỉ câu đã duyệt mới nằm trong payload.
5. Kiểm thử lỗi: AI timeout/5xx hiện **Thử lại**, form đang có câu không mất; cấu hình thiếu chủ điểm/kỹ năng bị chặn phía client; quiz ASSIGNED không thể sinh/thêm/xóa.
6. Kiểm thử responsive/light-dark trên desktop và mobile, đặc biệt vùng panel cấu hình không làm trang tràn ngang hoặc phát sinh cuộn không cần thiết.
7. Xác minh database sau lưu: `quizzes.source = AI_DIRECT` khi có ít nhất một câu AI được duyệt; số dòng `quiz_questions` đúng; thao tác sinh chưa tạo dòng nào.
