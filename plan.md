# Kế hoạch: chỉ nộp quiz khi học sinh bấm “Nộp bài”

## Context
Hiện tại mỗi lần học sinh trả lời câu cuối, backend tự đóng `quiz_attempts` thành `COMPLETED`, cập nhật quiz thành `COMPLETED` và frontend tải ngay tổng kết. Yêu cầu mới: việc lưu/chấm từng câu vẫn diễn ra ngay để học sinh nhận phản hồi, nhưng hoàn thành bài chỉ xảy ra sau thao tác rõ ràng bằng nút **Nộp bài**. Vì vậy, học sinh có thể đã trả lời đủ câu nhưng vẫn ở lượt `ACTIVE`, chưa được tính là đã nộp và chưa được tạo kết quả hoàn tất/retake.

## Mục tiêu và quy tắc nghiệp vụ
- Trả lời câu cuối không tự hoàn thành attempt.
- Nút `Nộp bài` xuất hiện trong màn làm bài và cho phép nộp bất kỳ lúc nào, kể cả khi còn câu chưa trả lời; frontend phải cảnh báo rõ số câu bỏ trống trước khi xác nhận.
- Khi bấm `Nộp bài`, backend kiểm tra quyền sở hữu, deadline và attempt `ACTIVE`; các câu chưa trả lời được giữ là bỏ trống và không tính đúng, sau đó chốt attempt thành `COMPLETED`, cập nhật quiz thành `COMPLETED`, giữ nguyên điểm/Elo đã ghi nhận và trả về trạng thái/kết quả.
- Bắt buộc có hộp xác nhận trước khi gọi API submit, nêu số câu đã trả lời và số câu chưa trả lời.
- Nếu chưa trả lời đủ, không chốt bài; API trả lỗi nghiệp vụ để frontend thông báo còn thiếu câu.
- Rời trang sau khi làm đủ nhưng chưa bấm nộp vẫn resume đúng attempt `ACTIVE`; mở lại không tạo retake.
- Attempt đã `COMPLETED` mới được xem là đã nộp và mới cho phép retake.
- Expiry vẫn xử lý attempt `ACTIVE` thành `EXPIRED`; attempt quá hạn không thể nộp.
- Không cần migration mới: trạng thái `ACTIVE` hiện có đã biểu diễn đúng bài đang làm; chỉ thay đổi thời điểm chuyển trạng thái.

## Phạm vi file chính
- Backend:
  - `backend/src/main/java/com/mycompany/englishtutor/module/student/service/StudentPortalService.java`
  - `backend/src/main/java/com/mycompany/englishtutor/module/student/repository/StudentPortalRepository.java`
  - `backend/src/main/java/com/mycompany/englishtutor/module/student/controller/StudentPortalController.java`
  - `backend/src/main/java/com/mycompany/englishtutor/module/student/api/StudentPortalResponses.java` nếu response submit cần dùng lại/bổ sung.
  - `backend/src/test/java/com/mycompany/englishtutor/module/student/StudentPortalQuizServiceTest.java`
- Frontend:
  - `frontend/src/lib/studentApi.js`
  - `frontend/src/pages/student/ExerciseTaking.jsx`
- Có thể cập nhật tài liệu trạng thái trong `memory-bank/activeContext.md` và `memory-bank/progress.md` sau khi triển khai/test; không sửa migration đã tồn tại.

## Thiết kế backend
1. Tách logic chốt attempt hiện đang nằm trong `answer()` thành một thao tác submit dùng chung hoặc helper rõ nghĩa trong `StudentPortalService`.
2. Trong `answer()`:
   - vẫn validate quiz/question/attempt và lưu đáp án, Elo, review card như hiện tại;
   - trả `completed: false` kể cả khi `answeredCount == totalQuestions`;
   - không gọi `completeAttempt()` và không gọi `markQuizCompleted()`.
3. Thêm method service `submitAttempt(Long quizId)`:
   - lấy học sinh hiện tại và `requireOwnedQuiz`;
   - lấy attempt `ACTIVE` hiện tại, nếu không có thì báo bài không khả dụng/đã nộp;
   - gọi `requireNotExpired`;
   - lấy `totalQuestions` và `summarizeAttempt(attemptId)`;
   - cho phép nộp dù số câu đã trả lời nhỏ hơn tổng số câu; `summarizeAttempt` giữ số câu đúng/đã trả lời, các câu bỏ trống không được tính đúng;
   - gọi `completeAttempt(attemptId, correctCount, total, eloChange)`, rồi `markQuizCompleted(quizId)`;
   - trả `AttemptStateResponse` hoặc một response submit chứa `attemptId`, `completed`, tiến độ và/hoặc summary. Ưu tiên tái sử dụng response hiện có nếu frontend có thể gọi `GET result` sau submit.
   - xử lý idempotency: submit lại attempt đã hoàn tất không tạo attempt mới và không nhân đôi Elo; có thể trả kết quả đã hoàn tất hoặc lỗi trạng thái rõ ràng, nhưng phải được test cố định.
4. Thêm endpoint `POST /api/v1/quizzes/{id}/attempts/submit`, chỉ role `STUDENT`.
5. Cập nhật OpenAPI/comment để mô tả answer chỉ lưu/chấm câu, submit mới hoàn tất lượt.
6. Kiểm tra các đường dẫn đọc trạng thái:
   - `buildAttemptState()` không được tự hoàn tất chỉ vì không còn câu chưa trả lời; nếu dữ liệu ACTIVE đã đủ câu thì trả state ACTIVE đủ tiến độ để chờ nút submit.
   - `startAttempt()` resume ACTIVE đủ câu, không đóng attempt.
   - `getQuizDetail()` trả đúng câu đã trả lời và trạng thái quiz/attempt để frontend hiển thị nút nộp.
   - `getResult()` chỉ dùng sau submit/COMPLETED; không coi attempt ACTIVE đủ câu là kết quả đã nộp.

## DB tables đọc/ghi theo operation
- **Trả lời câu (`POST .../questions/{questionId}/answer`)**:
  - Đọc: `quizzes`, `quiz_attempts`, `quiz_questions`, `quiz_answers`, `students/users`, cấu hình review/deck.
  - Ghi: `quiz_answers`; `students`/hồ sơ Elo; `review_cards` và lịch sử review nếu câu sai và bật auto-review.
  - Không ghi trạng thái hoàn tất vào `quiz_attempts` hoặc `quizzes`.
- **Nộp bài (`POST .../attempts/submit`)**:
  - Đọc: `quizzes`, `quiz_attempts`, `quiz_answers`, `quiz_questions`, `students/users` để ownership, deadline, tiến độ và tổng điểm.
  - Ghi: `quiz_attempts.status`, `completed_at`, `correct_count`, `total_questions`, `elo_change`; `quizzes.status` thành `COMPLETED`.
  - Không ghi lại đáp án, không cộng Elo lần hai, không tạo review card lần hai.
- **Resume/detail/result**:
  - Đọc `quizzes`, `quiz_attempts`, `quiz_answers`, `quiz_questions`, `students/users`; không ghi ngoài các xử lý expiry đã có.

## Thiết kế frontend
1. Thêm `apiSubmitAttempt(token, quizId)` gọi endpoint submit.
2. Trong `ExerciseTaking.jsx`:
   - bỏ nhánh `feedback.completed` tự tải kết quả/chuyển trạng thái hoàn tất;
   - cập nhật `attempt.answeredCount`, nhưng `attempt.completed` vẫn false sau câu cuối;
   - hiển thị nút **Nộp bài** ở khu vực điều hướng/tóm tắt tiến độ, dùng `Button` và icon `CheckCircle2`/`Send` từ `lucide-react`;
   - disabled khi đang lưu câu hoặc đang submit; luôn hiển thị số câu đã trả lời và số câu còn thiếu;
   - khi bấm, mở hộp xác nhận bắt buộc; nếu còn câu trống, cảnh báo các câu này sẽ được bỏ qua/tính không đúng;
   - sau khi xác nhận, gọi API submit, rồi gọi `loadResult()`, cập nhật `attempt.completed = true`, `run.finished = true`, chuyển sang summary;
   - nếu submit lỗi do thiếu câu/deadline/attempt không còn ACTIVE, giữ màn câu hỏi và hiển thị lỗi tiếng Việt;
   - sau reload/resume attempt đủ câu nhưng chưa submit, vẫn hiển thị nút Nộp bài và không hiển thị summary.
3. Badge trạng thái dùng “Đã trả lời đủ — chờ nộp” khi `answered === total && !attempt.completed`; “Đã nộp”/summary chỉ sau submit.
4. Giữ nguyên retake, lịch sử, review từng câu, dark mode, mobile responsive và ngôn ngữ UI tiếng Việt.

## Kiểm thử
- Backend unit test:
  - trả lời câu cuối không gọi `completeAttempt`/`markQuizCompleted`, response `completed=false`;
  - submit khi đủ câu chuyển attempt/quiz sang hoàn tất, trả đúng summary;
  - submit khi còn thiếu câu vẫn chốt thành `COMPLETED`, các câu bỏ trống không được tính đúng;
  - resume attempt đủ câu hoặc chưa đủ câu vẫn `ACTIVE` nếu chưa submit;
  - submit quá hạn bị từ chối/attempt expired theo rule hiện có;
  - ownership và submit lặp không thể làm sai trạng thái hoặc cộng Elo lần hai;
  - retake chỉ tạo sau submit hoàn tất.
- Frontend:
  - `npm run lint`;
  - `npm run build`.
- E2E thủ công:
  1. Làm đủ câu nhưng không bấm nộp → không có summary, quiz vẫn đang làm.
  2. Reload/rời vào lại → vẫn lượt ACTIVE, tất cả câu đã trả lời, nút Nộp bài còn hiện.
  3. Bấm Nộp bài → mới chuyển summary/COMPLETED.
  4. Vào lại sau khi nộp → retake tạo lượt mới; lịch sử giữ lượt cũ.
  5. Thử nộp thiếu, expired, mobile/dark và trường hợp API lỗi.
- Không commit cho tới khi người dùng tự kiểm thử và xác nhận kết quả.
