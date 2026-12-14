# UC-ST-08: Học sinh làm quiz

## Use Case:
Học sinh làm quiz được gia sư giao.

## Actor:
Học sinh.

## Description:
Học sinh mở quiz, trả lời từng câu hỏi trắc nghiệm và nhận kết quả ngay sau mỗi câu. Sau khi hoàn thành, học sinh nộp bài để xem tổng kết, có thể xem lại câu trả lời hoặc làm lại quiz.

## Preconditions:

- Học sinh đã đăng nhập và tài khoản đang hoạt động.
- Học sinh thuộc lớp có quiz được giao.
- Quiz đã được gia sư hoàn tất và có câu hỏi.
- Quiz chưa bị thu hồi.

## Postconditions:

- Các câu trả lời của học sinh được lưu lại.
- Mỗi câu được chấm đúng hoặc sai và có phản hồi.
- Bài làm được chốt sau khi học sinh nộp bài.
- Học sinh xem được kết quả tổng hợp.
- Lịch sử các lần làm trước được giữ lại nếu học sinh làm lại.

## Main Flow

1. Học sinh mở danh sách bài tập và chọn một quiz.
2. Hệ thống hiển thị tên quiz, số lượng câu hỏi và tiến độ hiện tại.
3. Học sinh chọn **Bắt đầu** hoặc **Làm tiếp**.
4. Hệ thống hiển thị từng câu hỏi cùng các phương án trả lời.
5. Học sinh chọn một phương án.
6. Hệ thống chấm câu trả lời và hiển thị đáp án đúng, kết quả đúng/sai và lời giải thích.
7. Học sinh chuyển sang câu tiếp theo và tiếp tục làm bài.
8. Học sinh chọn **Nộp bài**.
9. Hệ thống hiển thị kết quả tổng hợp gồm số câu đúng, số câu sai và điểm Elo thay đổi.
10. Học sinh có thể xem lại từng câu, quay về danh sách bài hoặc chọn **Làm lại**.

## Alternative Flow

### A1. Học sinh làm bài dở

1. Học sinh rời khỏi quiz trước khi nộp bài.
2. Hệ thống giữ lại các câu đã trả lời.
3. Khi quay lại, học sinh chọn **Làm tiếp** và tiếp tục từ câu chưa trả lời.

### A2. Học sinh nộp bài khi còn câu bỏ trống

1. Hệ thống cảnh báo số câu chưa trả lời.
2. Học sinh xác nhận nộp bài.
3. Các câu bỏ trống được tính là chưa đúng.
4. Hệ thống hiển thị kết quả tổng hợp.

### A3. Học sinh làm lại quiz

1. Học sinh chọn **Làm lại** sau khi đã hoàn thành.
2. Hệ thống mở một lần làm mới từ đầu.
3. Kết quả lần làm trước vẫn được lưu trong lịch sử.

## Exception

### E1. Quiz không còn khả dụng

1. Hệ thống thông báo quiz đã bị thu hồi hoặc không còn khả dụng.
2. Học sinh không thể bắt đầu hoặc làm lại quiz.
3. Học sinh quay lại danh sách bài tập.

### E2. Lỗi khi làm bài

1. Hệ thống thông báo không thể lưu câu trả lời hoặc nộp bài.
2. Học sinh chọn **Thử lại**.
3. Các câu trả lời đã lưu trước đó không bị mất.

### E3. Phiên đăng nhập hết hạn

1. Hệ thống yêu cầu học sinh đăng nhập lại.
2. Các câu trả lời đã lưu trước đó vẫn được bảo toàn.
3. Sau khi đăng nhập lại, học sinh có thể tiếp tục bài đang làm.
