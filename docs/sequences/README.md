# Quy ước viết kịch bản biểu đồ tuần tự

Áp dụng cho các file `SEQUENCE_*.md` trong thư mục này, bao gồm cả `SEQUENCE_SD1-SD3_Workflows.md` (nguồn gốc của quy ước này, gộp nhiều UC trong một luồng).

- Mỗi bước gọi từ một tầng/class sang tầng/class khác phải nêu rõ **tên phương thức cụ thể** được gọi, không chỉ nêu tên class đích. Ví dụ: "Frontend gửi yêu cầu tới phương thức `aiChatQuiz()` của `QuizController`", "`QuizController` gọi phương thức `createClassSkill()` của `QuizService`".
- Không ghi chú tiền tố HTTP method/path (kiểu `POST /...`) kèm theo tên phương thức trong các bước — chỉ cần tên phương thức và tên class là đủ để truy ngược vào mã nguồn.
- Số thứ tự bước khớp với số message trên sơ đồ tương ứng trong Visual Paradigm (`EnglishPath.vpp`).
- Chỉ mô tả luồng chính (happy path); các nhánh rẽ/ngoại lệ ghi chú ngắn gọn ngay trong bước liên quan (ví dụ: "nhánh A1...", "nhánh E5/E6...") thay vì tách thành luồng riêng, trừ khi nhánh đó đủ phức tạp để cần một SD (sub-diagram) riêng.
- Mỗi file nên có mục **Quy ước** riêng ở đầu nếu có quy tắc đặc thù cho use case đó (ví dụ cách suy ra quyền sở hữu dữ liệu, cách xử lý webhook bất đồng bộ).
