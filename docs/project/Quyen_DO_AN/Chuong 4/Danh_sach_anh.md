# Danh sách ảnh cần chụp cho Chương 4 (mục 4.3)

Đặt ảnh vào `Chuong 4/images/` với đúng tên `Hinh_4.<số>.png`. Chụp ở chế độ giao diện sáng, dữ liệu mẫu tiếng Việt, ẩn thông tin cá nhân thật.

| Tên tệp | Chú thích hình | Đường dẫn / màn hình | Vai trò, trạng thái cần chụp |
| --- | --- | --- | --- |
| `Hinh_4.1.png` | Trang chủ | / | Chưa đăng nhập |
| `Hinh_4.2.png` | Tìm kiếm gia sư với bộ lọc | /tutors | Chưa đăng nhập; mở bộ lọc |
| `Hinh_4.3.png` | Hồ sơ công khai của gia sư | /tutors/:tutorId | Chưa đăng nhập |
| `Hinh_4.4.png` | Danh sách lớp đang cần gia sư | /classes | Chưa đăng nhập |
| `Hinh_4.5.png` | Màn hình đăng nhập (có đăng nhập bằng Google) | /login | Hiện nút đăng nhập Google |
| `Hinh_4.6.png` | Biểu mẫu đăng tin tìm gia sư của phụ huynh | /parent/postings (mở biểu mẫu đăng tin) | Phụ huynh |
| `Hinh_4.7.png` | Quản lý tin đăng và người ứng tuyển | /parent/postings | Phụ huynh; có tin và người ứng tuyển |
| `Hinh_4.8.png` | Nhật ký buổi học của con | /parent/progress/log | Phụ huynh |
| `Hinh_4.9.png` | Đăng ký hồ sơ gia sư | /tutor/register | Gia sư mới, chụp một bước của hồ sơ |
| `Hinh_4.10.png` | Trang tổng quan của gia sư | /tutor | Gia sư |
| `Hinh_4.11.png` | Lớp đang cần gia sư và ứng tuyển | /tutor/available-classes | Gia sư |
| `Hinh_4.12.png` | Lịch dạy của gia sư | /tutor/schedule | Gia sư |
| `Hinh_4.13.png` | Không gian lớp học: quản lý buổi học | /tutor/classes/:classId/lessons | Gia sư |
| `Hinh_4.14.png` | Nhật ký buổi học | /tutor/classes/:classId/teaching-logs | Gia sư |
| `Hinh_4.15.png` | Soạn quiz với trợ lý AI | /tutor/classes/:classId/lessons/quiz/:lessonId | Gia sư; có hội thoại với trợ lý AI và câu hỏi sinh ra |
| `Hinh_4.16.png` | Nhập quiz từ bộ câu hỏi soạn bằng công cụ AI bên ngoài | Màn hình nhập quiz (trong trang soạn quiz) | Gia sư; hộp nhập JSON và thông báo kiểm tra |
| `Hinh_4.17.png` | Kết quả làm bài của học sinh | /tutor/classes/:classId/exercises/:quizId/attempts/:attemptId | Gia sư |
| `Hinh_4.18.png` | Danh sách khoản phí nhận lớp của gia sư | /tutor/payments | Gia sư; có khoản phí chờ và đã đóng |
| `Hinh_4.19.png` | Thanh toán phí nhận lớp bằng mã QR PayOS | /tutor/payments/:id | Gia sư; hiện mã QR PayOS |
| `Hinh_4.20.png` | Trang tổng quan của học sinh | /student | Học sinh; thấy điểm Elo |
| `Hinh_4.21.png` | Không gian lớp học của học sinh: lịch, tài liệu, bài tập | /student/classes/:classId/overview (hoặc exercises/materials) | Học sinh |
| `Hinh_4.22.png` | Làm quiz từng câu và nhận phản hồi ngay | /student/exercises/:exerciseId/take | Học sinh; sau khi chọn đáp án, có lời giải thích |
| `Hinh_4.23.png` | Kết quả bài làm và thay đổi điểm Elo | Màn hình kết quả sau khi nộp bài | Học sinh; hiện thay đổi Elo |
| `Hinh_4.24.png` | Phiên ôn tập ngắt quãng | /student/exercises/review | Học sinh |
| `Hinh_4.25.png` | Tiến độ học tập và hồ sơ kỹ năng | /student/progress | Học sinh |
| `Hinh_4.26.png` | Quản lý lớp cần gia sư | /support-staff/class-requests | Lễ tân |
| `Hinh_4.27.png` | Duyệt hồ sơ và quản lý gia sư, học sinh | /support-staff/tutors hoặc /admin/people | Lễ tân/Admin |
| `Hinh_4.28.png` | Quản lý lớp theo giai đoạn (dạy thử, chờ chốt lịch, đang học) | /support-staff/class-management/:tab | Lễ tân |
| `Hinh_4.29.png` | Công việc báo cáo kết quả dạy thử | /support-staff/trial-report-tasks | Lễ tân |
| `Hinh_4.30.png` | Tiếp nhận và xử lý khiếu nại | /support-staff/complaints | Lễ tân |
| `Hinh_4.31.png` | Trang tổng quan của quản trị viên | /admin | Quản trị viên |
| `Hinh_4.32.png` | Quản lý nhân sự | /admin/staff | Quản trị viên |
| `Hinh_4.33.png` | Trang tổng quan của kế toán | /accountant | Kế toán |
| `Hinh_4.34.png` | Danh sách khoản phí nhận lớp | /accountant/payments | Kế toán |
| `Hinh_4.35.png` | Xác minh đơn giao dịch bất thường | /accountant/payment-transactions | Kế toán; đơn giao dịch bất thường |
| `Hinh_4.36.png` | Xử lý hoàn tiền | /accountant/refunds | Kế toán |
| `Hinh_4.37.png` | Danh sách cuộc trò chuyện của phụ huynh | /parent/messages | Phụ huynh |
| `Hinh_4.38.png` | Phòng chat và đề xuất lớp học | /parent/messages/:roomId | Phụ huynh hoặc gia sư; có thẻ đề xuất lớp học |
| `Hinh_4.39.png` | Tin nhắn chứa thông tin liên hệ bị chặn và cảnh báo vi phạm | Phòng chat | Tin bị chặn và biểu ngữ cảnh báo vi phạm |
| `Hinh_4.40.png` | Lễ tân theo dõi và phân công xử lý phòng chat | /support-staff/chat/:roomId | Lễ tân; có phân công và tin riêng |
