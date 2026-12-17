# Kịch bản biểu đồ tuần tự — UC-T-06: Gia sư soạn quiz với Trợ lý AI

Mô tả chi tiết các bước xử lý phía sau của luồng "Gia sư nhờ Trợ lý AI đề xuất câu hỏi" trong [UC-T-06: Gia sư soạn và giao quiz cho học sinh](../Usecase/UC-T-06_Soan-va-giao-quiz.md), theo cùng quy ước với `docs/sequence1,2,3/SEQUENCE_SCENARIOS.md`. Chỉ mô tả luồng chính.

**Quy ước:**

- Quyền sở hữu bài giảng/quiz được suy ra từ chuỗi `lessons.class_id → classes.tutor_id`.
- Trợ lý AI chỉ sinh nội dung nháp; việc ghi quiz/câu hỏi vào Database do gia sư xác nhận và thực hiện qua thao tác lưu/giao bài riêng (không nằm trong kịch bản này).
- Cuộc trò chuyện là **nhiều lượt**: AI Service không tự lưu lịch sử hội thoại, mỗi lượt gửi Frontend đều kèm theo lịch sử các tin nhắn trước đó (tối đa 10 tin gần nhất) để AI hiểu ngữ cảnh đã trao đổi.

## Soạn quiz với Trợ lý AI (SD4)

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

**Lặp lại** bước 1–18 mỗi khi gia sư gửi thêm yêu cầu cho Trợ lý AI (ví dụ: đổi trình độ câu hỏi, thêm câu về kỹ năng khác, sửa câu AI vừa đề xuất) cho đến khi hài lòng với nội dung quiz — mỗi lượt gửi kèm theo lịch sử hội thoại đã tích lũy từ các lượt trước.

## AI đề xuất tạo kỹ năng (skill) mới cho lớp

Khi gia sư yêu cầu soạn câu hỏi cho một kỹ năng mà danh mục kỹ năng của lớp (bước 8–9 ở trên) chưa có, AI không tự ý gắn bừa vào kỹ năng có sẵn mà đề xuất tạo kỹ năng mới và chờ gia sư xác nhận trước khi ghi vào Database.

19. Ở bước 16 của luồng trên, `AiQuizService` nhận từ AI Service kết quả có `skillAction = PROPOSE_NEW` kèm `proposedSkill` (tên, mô tả); theo đúng hợp đồng prompt, AI **không soạn câu hỏi** ở lượt này (`draftQuestions` rỗng) — kỹ năng chưa tồn tại nên chưa có gì để gắn câu hỏi vào.
20. `QuizController` trả về Frontend nội dung đề xuất kỹ năng cùng `skillAction = PROPOSE_NEW`.
21. Frontend hiển thị thẻ đề xuất kỹ năng mới trong khung chat (tên, mô tả) kèm hai lựa chọn **Thêm kỹ năng** và **Bỏ qua**.

### Gia sư chọn "Thêm kỹ năng"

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

### Gia sư chọn "Bỏ qua"

33. Gia sư bấm **Bỏ qua**.
34. Frontend đánh dấu đề xuất là đã bỏ qua trên giao diện, **không** gọi API tạo kỹ năng và **không** gửi ngay một yêu cầu tới Trợ lý AI. Frontend chỉ thêm vào lịch sử hội thoại (phía client) một tin nhắn ẩn (không hiển thị bong bóng chat) ghi nhận rằng gia sư đã từ chối tạo kỹ năng này.
35. Ở lượt chat kế tiếp mà gia sư chủ động gửi, Frontend gửi kèm tin nhắn ẩn đó trong lịch sử hội thoại (bước 2) để Trợ lý AI biết đề xuất kỹ năng trước đó đã bị từ chối, tránh đề xuất lại đúng kỹ năng này.
