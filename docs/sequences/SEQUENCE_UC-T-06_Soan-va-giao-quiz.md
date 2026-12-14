# Kịch bản biểu đồ tuần tự — UC-T-06: Gia sư soạn quiz với Trợ lý AI

Mô tả chi tiết các bước xử lý phía sau của luồng "Gia sư nhờ Trợ lý AI đề xuất câu hỏi" trong [UC-T-06: Gia sư soạn và giao quiz cho học sinh](../Usecase/UC-T-06_Soan-va-giao-quiz.md), theo cùng quy ước với `docs/sequence1,2,3/SEQUENCE_SCENARIOS.md`. Chỉ mô tả luồng chính.

**Quy ước:**

- Quyền sở hữu bài giảng/quiz được suy ra từ chuỗi `lessons.class_id → classes.tutor_id`.
- Trợ lý AI chỉ sinh nội dung nháp; việc ghi quiz/câu hỏi vào Database do gia sư xác nhận và thực hiện qua thao tác lưu/giao bài riêng (không nằm trong kịch bản này).
- Cuộc trò chuyện là **nhiều lượt**: AI Service không tự lưu lịch sử hội thoại, mỗi lượt gửi Frontend đều kèm theo lịch sử các tin nhắn trước đó (tối đa 10 tin gần nhất) để AI hiểu ngữ cảnh đã trao đổi.

## Soạn quiz với Trợ lý AI (SD4)

1. Gia sư mở màn hình soạn quiz, nhập yêu cầu cho Trợ lý AI (chủ đề, trình độ, kỹ năng cần ôn tập cho học sinh).
2. Frontend gửi yêu cầu trò chuyện AI tới `QuizController`, kèm các câu hỏi đang có trên màn hình soạn quiz (nếu có) và lịch sử hội thoại của các lượt trước đó trong cùng phiên soạn quiz (tối đa 10 tin gần nhất; lượt đầu tiên thì lịch sử rỗng).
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
