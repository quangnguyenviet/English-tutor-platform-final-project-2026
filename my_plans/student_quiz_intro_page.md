# Plan: Trang giới thiệu bài tập cho học sinh

## 1. Vấn đề
Bấm một bài tập là vào thẳng trang làm bài và tạo lượt làm ngay (kể cả bài đã xong cũng thành lượt làm lại). Học sinh không được xem bài giảng trước.

## 2. Phạm vi
- Tài liệu của bài giảng tương ứng, xem ngay trên trang.
- Số câu, tiến độ, kỹ năng được kiểm tra.
- Lịch sử các lần làm (điểm, Elo).
- Hạn nộp và lời dặn của gia sư (cả hai không bắt buộc).

## 3. Quy tắc hạn nộp (đề xuất, chờ duyệt)
- Quá hạn **vẫn làm được**, hiện nhãn "Quá hạn"; lượt nộp sau hạn hiện "Nộp muộn". Không khóa bài, không đổi cách tính Elo.
- Hạn phải ở tương lai lúc giao.
- Không dùng trạng thái `EXPIRED` của quiz (hiện chưa có code nào dùng).

## 4. Các bước
Mỗi bước sửa nhỏ, kiểm tra xong mới sang bước sau.

1. Database: `V19__quiz_tutor_note.sql` thêm `quizzes.tutor_note` (VARCHAR 500). Cột `quizzes.deadline` đã có.
2. Backend gia sư: API giao quiz nhận `deadline`, `tutorNote` (bỏ trống được).
3. Frontend gia sư: bấm "Giao bài" trong `QuizAuthoring.jsx` mở hộp thoại nhập hạn nộp và lời dặn.
4. Backend học sinh: API thông tin giới thiệu một quiz (bài giảng, tài liệu, kỹ năng, hạn, lời dặn, tiến độ). Chỉ học sinh của lớp, quiz đã giao. **Không** tạo lượt làm.
5. Frontend học sinh:
   - `/student/exercises/:id` là trang giới thiệu.
   - `/student/exercises/:id/take` là trang làm bài (`ExerciseTaking`).
   - Nút: "Bắt đầu làm bài" / "Làm tiếp (x/y)" / "Làm lại" + "Xem kết quả" (không tạo lượt mới).
   - Thẻ bài tập hiện hạn nộp.
6. Thông báo quiz mới giữ ngắn: tên bài, thêm "· hạn dd/MM" nếu có.

## 5. Kiểm thử
- Mở trang giới thiệu không sinh lượt làm mới.
- Giao bài có và không có hạn, lời dặn.
- Bài quá hạn vẫn nộp được và có nhãn.
- Bài giảng không có tài liệu.
- Học sinh khác không xem được.

## 6. Ngoài phạm vi
- Sửa hạn/lời dặn sau khi đã giao.
- Nhắc sắp đến hạn qua chuông.
