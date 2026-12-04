**ĐẶC TẢ USE CASE  
HỌC SINH VÀ PHỤ HUYNH**

> **Cập nhật v1.4 (02/12/2026, đối chiếu mã nguồn nhánh `feature/project-docs`):** UC-ST-06 bỏ trạng thái "vắng" ở ngoại lệ 2.4 cho khớp UC-ST-05; UC-PA-01 thay tham chiếu UC-PA-04 (đã thay thế) bằng luồng đăng tin MSG. Đã rà lại: UC-PA-03/PA-04 (đã thay thế bằng MSG), UC-ST-09 (chưa triển khai, chuông thông báo dùng dữ liệu mẫu) và UC-PA-06 (dữ liệu mẫu) vẫn đúng hiện trạng.

> **Cập nhật v1.3 (01/12/2026, đối chiếu mã nguồn):** UC-ST-02 đã triển khai (bỏ ghi chú "chưa triển khai", sửa danh sách trường được sửa — không có ảnh đại diện); UC-ST-08 sửa "độ khó" thành cấp độ CEFR; UC-ST-10 sửa cơ chế lịch ôn (khoảng cố định theo mức tự đánh giá, không tăng dần); bổ sung UC-PA-06 (Xem tiến độ học tập của con — giao diện đang chạy dữ liệu mẫu); sửa lỗi bảng markdown bị lặp dòng phân cách.

# **PHẦN I. USE CASE HỌC SINH (STUDENT)**

## **UC-ST-01: Đăng nhập**

| **Mã UC** | UC-ST-01 |
| --- | --- |
| **Tên UC** | Đăng nhập |
| **Mô tả** | Học sinh đăng nhập vào tài khoản học tập riêng do trung tâm cấp. Phụ huynh có tài khoản riêng (vai trò phụ huynh) đăng nhập bằng Google để xem tiến trình học và nhắn tin với gia sư của con; tài khoản phụ huynh này tách khỏi tài khoản học sinh. |
| **Actor** | Học sinh; phụ huynh đăng nhập bằng tài khoản phụ huynh riêng qua Google (không dùng tài khoản học sinh) |
| **Tiền điều kiện** | Học sinh đã được trung tâm cấp tài khoản và tài khoản đang ở trạng thái hoạt động. |
| **Hậu điều kiện** | Học sinh đăng nhập thành công, hệ thống tạo phiên làm việc và chuyển đến khu vực học tập của học sinh. |
| **Kịch bản chính** | 1\. Học sinh truy cập trang đăng nhập.<br><br>2\. Hệ thống hiển thị biểu mẫu gồm tên đăng nhập và mật khẩu.<br><br>3\. Học sinh nhập thông tin đăng nhập và gửi yêu cầu.<br><br>4\. Hệ thống kiểm tra dữ liệu bắt buộc, xác thực thông tin và trạng thái tài khoản.<br><br>5\. Nếu đây là lần đăng nhập đầu tiên bằng mật khẩu mặc định, hệ thống yêu cầu học sinh đặt mật khẩu mới trước khi tiếp tục.<br><br>6\. Hệ thống tạo phiên đăng nhập và điều hướng đến trang tổng quan học tập. |
| **Ngoại lệ** | 3.1. Thiếu tên đăng nhập hoặc mật khẩu: hệ thống yêu cầu nhập đủ thông tin.<br><br>4.1. Thông tin xác thực không chính xác: hệ thống thông báo lỗi và cho phép nhập lại.<br><br>4.2. Tài khoản đã bị khóa hoặc ngừng hoạt động: hệ thống từ chối đăng nhập và hướng dẫn liên hệ trung tâm.<br><br>5.1. Mật khẩu mới không đạt yêu cầu hoặc trùng mật khẩu mặc định: hệ thống nêu rõ lý do và yêu cầu nhập lại.<br><br>6.1. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại. |

## **UC-ST-02: Quản lý hồ sơ cá nhân**

> **Cập nhật v1.3:** đã triển khai — `GET /api/v1/students/me/profile` và `PUT /api/v1/students/me/profile` (trang `/student/profile`); đổi mật khẩu qua `POST /api/v1/auth/change-password`. Chưa có chức năng ảnh đại diện cho học sinh.

| **Mã UC** | UC-ST-02 |
| --- | --- |
| **Tên UC** | Quản lý hồ sơ cá nhân |
| **Mô tả** | Học sinh xem hồ sơ cá nhân và cập nhật thông tin cá nhân, thông tin học tập; đổi mật khẩu ở chức năng riêng. Tên đăng nhập và thông tin phụ huynh chỉ được xem. |
| **Actor** | Học sinh |
| **Tiền điều kiện** | Học sinh đã đăng nhập thành công vào hệ thống. |
| **Hậu điều kiện** | Thông tin hợp lệ được lưu (bảng `users` cho thông tin cá nhân, bảng `students` cho trường, khối lớp, mục tiêu học tập); ghi audit log; tên đăng nhập và thông tin phụ huynh không thay đổi. |
| **Kịch bản chính** | 1\. Học sinh truy cập chức năng "Hồ sơ cá nhân".<br><br>2\. Hệ thống hiển thị hồ sơ hiện tại: tên đăng nhập (chỉ xem), họ tên, ngày sinh, giới tính, email, số điện thoại, trường học, khối lớp, mục tiêu học tập, họ tên và SĐT phụ huynh (chỉ xem).<br><br>3\. Học sinh cập nhật một hoặc nhiều trường được phép sửa: họ tên, ngày sinh, giới tính, email, số điện thoại, trường học, khối lớp, mục tiêu học tập.<br><br>4\. Học sinh bấm lưu.<br><br>5\. Hệ thống kiểm tra dữ liệu: họ tên bắt buộc (2–100 ký tự), ngày sinh ở quá khứ, giới tính thuộc Nam/Nữ/Khác, email đúng định dạng (≤ 255 ký tự), SĐT ≤ 15 ký tự, trường ≤ 200 ký tự, khối lớp ≤ 20 ký tự, mục tiêu ≤ 1000 ký tự. Trường không bắt buộc để trống nghĩa là xóa giá trị đang lưu.<br><br>6\. Hệ thống lưu thông tin và hiển thị thông báo thành công.<br><br>7\. Muốn đổi mật khẩu, học sinh mở trang đổi mật khẩu, nhập mật khẩu hiện tại và mật khẩu mới; hệ thống kiểm tra và lưu. |
| **Ngoại lệ** | 5.1. Dữ liệu không hợp lệ: hệ thống đánh dấu trường lỗi và hiển thị thông báo tương ứng (ví dụ "Họ tên từ 2 đến 100 ký tự", "Email không hợp lệ").<br><br>6.1. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập và cho phép thử lại.<br><br>7.1. Mật khẩu hiện tại nhập sai: hệ thống từ chối và cho phép nhập lại. |

## **UC-ST-03: Xem trang tổng quan học tập**

| **Mã UC** | UC-ST-03 |
| --- | --- |
| **Tên UC** | Xem trang tổng quan học tập |
| **Mô tả** | Học sinh xem trang Dashboard sau khi đăng nhập, gồm lịch học sắp tới, buổi học gần nhất, bài tập cần hoàn thành, elo và các thông báo mới. |
| **Actor** | Học sinh |
| **Tiền điều kiện** | Học sinh đã đăng nhập và có liên kết với ít nhất một gia sư. |
| **Hậu điều kiện** | Dashboard hiển thị thông tin tổng quan tương ứng với tài khoản học sinh. |
| **Kịch bản chính** | 1\. Học sinh truy cập hệ thống.<br><br>2\. Hệ thống kiểm tra trạng thái đăng nhập và xác thực tài khoản học sinh.<br><br>3\. Hệ thống truy xuất dữ liệu học tập (lịch học, buổi học, bài tập, thông báo), tổng hợp và hiển thị Dashboard.<br><br>4\. Học sinh xem các khu vực thông tin trên Dashboard:<br><br>◦ Thông tin cơ bản của học sinh và gia sư đang phụ trách.<br><br>◦ Buổi học sắp tới (ngày giờ, gia sư, nội dung chuẩn bị) và buổi học gần nhất cùng trạng thái.<br><br>◦ Danh sách bài tập cần hoàn thành và hạn nộp. |
| **Ngoại lệ** | 3.1. Học sinh chưa có lịch học, bài tập hoặc dữ liệu tiến độ: hệ thống vẫn hiển thị Dashboard và thông báo phù hợp tại từng khu vực chưa có dữ liệu.<br><br>3.2. Không thể truy xuất một phần dữ liệu: hệ thống hiển thị phần truy xuất thành công và thông báo phần dữ liệu chưa khả dụng. |

## **UC-ST-04: Xem thông tin gia sư**

| **Mã UC** | UC-ST-04 |
| --- | --- |
| **Tên UC** | Xem thông tin gia sư |
| **Mô tả** | Học sinh xem thông tin các gia sư đang giảng dạy cho mình và thông tin liên quan đến quá trình học. |
| **Actor** | Học sinh |
| **Tiền điều kiện** | Học sinh đã đăng nhập và đang được ít nhất một gia sư phụ trách (lớp ở trạng thái đang hoạt động). |
| **Hậu điều kiện** | Thông tin gia sư được hiển thị; dữ liệu không thay đổi. |
| **Kịch bản chính** | 1\. Học sinh chọn chức năng "Thông tin gia sư" trong khu vực học tập.<br><br>2\. Hệ thống kiểm tra liên kết giữa tài khoản học sinh và các gia sư đang phụ trách. Sau đó hiển thị danh sách gia sư của học sinh. Với mỗi gia sư, hệ thống hiển thị họ tên, tên lớp, trạng thái lớp, ngày bắt đầu dạy, số buổi đã học và các khung giờ cố định trong tuần (không hiển thị ảnh đại diện, giới tính, kinh nghiệm, thành tích hay phần giới thiệu — các trường này không có trong dữ liệu cung cấp cho học sinh).<br><br>3\. Học sinh chọn một gia sư để xem thông tin quá trình học: tên lớp, ngày bắt đầu dạy, lịch học cố định hiện tại và số buổi đã học thực tế với gia sư đó.<br><br>4\. Hệ thống hiển thị thông tin gia sư. |
| **Ngoại lệ** | 2.1. Học sinh chưa được phân công gia sư: hệ thống hiển thị thông báo chưa có gia sư phụ trách.<br><br>3.1. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại. |

## **UC-ST-05: Xem lịch học**

| **Mã UC** | UC-ST-05 |
| --- | --- |
| **Tên UC** | Xem lịch học |
| **Mô tả** | Học sinh xem lịch các buổi học theo từng ngày trong tuần và danh sách lịch sử các buổi học đã diễn ra. Học sinh có thể lọc theo lớp (buổi học thuộc lớp nào). |
| **Actor** | Học sinh |
| **Tiền điều kiện** | Học sinh đã đăng nhập và đang học với ít nhất một gia sư. |
| **Hậu điều kiện** | Lịch học và lịch sử buổi học được hiển thị theo bộ lọc lớp (class) mà học sinh chọn. |
| **Kịch bản chính** | 1\. Học sinh truy cập Dashboard và chọn chức năng "Lịch học".<br><br>2\. Hệ thống hiển thị lịch tuần gồm các cột từ Thứ Hai đến Chủ nhật; mỗi ngày hiển thị các buổi học đã lên lịch kèm giờ, gia sư và trạng thái buổi (sắp diễn ra, đang diễn ra, đã học, đã đổi lịch, hủy). Trạng thái bắt nguồn từ ca cố định của lớp, nhật ký dạy đã hoàn thành và các ngoại lệ lịch (đổi lịch/hủy) do gia sư ghi; không có trạng thái "vắng". Ngày không có lịch để trống. Bên dưới lịch tuần, hệ thống hiển thị lịch sử các buổi học đánh số giảm dần (buổi N, N-1, …, 1) kèm ngày diễn ra và trạng thái, cùng bộ lọc theo lớp (lọc theo class, không lọc theo gia sư).<br><br>3\. Học sinh chuyển tuần hoặc lọc theo lớp.<br><br>4\. Hệ thống cập nhật lịch và lịch sử theo điều kiện lọc. |
| **Ngoại lệ** | 1.1. Phiên đăng nhập hết hạn: hệ thống thông báo phiên làm việc đã hết hạn và yêu cầu đăng nhập lại.<br><br>2.1. Học sinh chưa có buổi học nào: hệ thống hiển thị lịch trống và thông báo chưa có lịch học.<br><br>2.2. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại.<br><br>4.1. Tuần được chọn không có buổi học: hệ thống hiển thị lịch trống nhưng vẫn giữ nguyên lịch sử buổi học. |

## **UC-ST-06: Xem chi tiết buổi học**

| **Mã UC** | UC-ST-06 |
| --- | --- |
| **Tên UC** | Xem chi tiết buổi học |
| **Mô tả** | Học sinh xem toàn bộ thông tin của một buổi học: thông tin chung, tài liệu, quiz, nhật ký dạy học . |
| **Actor** | Học sinh |
| **Tiền điều kiện** | Học sinh đã đăng nhập và đã chọn một buổi học của chính mình tại trang lịch học. |
| **Hậu điều kiện** | Thông tin buổi học được hiển thị đúng với quyền của học sinh; dữ liệu không thay đổi. |
| **Kịch bản chính** | 1\. Học sinh chọn một buổi học tại trang lịch học.<br><br>2\. Hệ thống kiểm tra buổi học thuộc về học sinh và hiển thị màn hình chi tiết buổi học gồm các khu vực:<br><br>◦ Thông tin chung: tiêu đề buổi học, tên gia sư, ngày,giờ dạy, thời lượng.<br><br>◦ Tài liệu học tập: danh sách tệp kèm tên tệp (tài liệu do gia sư gắn vào bài giảng của buổi học; số tài liệu tính từ bài giảng).<br><br>◦ Quiz trắc nghiệm của buổi học: trạng thái làm bài và kết quả nếu đã hoàn thành.<br><br>◦ Nhật ký dạy học do gia sư công bố: kiến thức đã học và dặn dò.<br><br>3\. Học sinh xem thông tin; có thể mở hoặc tải tài liệu, truy cập quiz được giao. |
| **Ngoại lệ** | 2.1. Buổi học chưa có tài liệu, quiz hoặc nhật ký: hệ thống hiển thị trạng thái "Chưa có" tại từng khu vực tương ứng.<br><br>2.2. Buổi học đã học xong nhưng gia sư chưa công bố báo cáo: hệ thống hiển thị thông báo "Gia sư chưa gửi nhật ký buổi học" và không hiển thị nội dung báo cáo.<br><br>2.3. Buổi học không thuộc học sinh hoặc không còn khả dụng: hệ thống từ chối truy cập và quay lại lịch học.<br><br>2.4. Buổi học ở trạng thái hủy hoặc đã đổi lịch (theo ngoại lệ lịch do gia sư ghi; hệ thống không có trạng thái "vắng"): hệ thống hiển thị lý do và lịch mới (nếu có), ẩn các thao tác không còn phù hợp.<br><br>2.5. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại. |

## **UC-ST-07: Xem và tải tài liệu học tập**

| **Mã UC** | UC-ST-07 |
| --- | --- |
| **Tên UC** | Xem và tải tài liệu học tập |
| **Mô tả** | Học sinh xem trực tiếp trên website hoặc tải về các tài liệu (PDF, Word, hình ảnh, âm thanh) mà gia sư đính kèm vào buổi học. |
| **Actor** | Học sinh |
| **Tiền điều kiện** | Học sinh đã đăng nhập, đang ở màn hình chi tiết buổi học và buổi học có tài liệu đính kèm. |
| **Hậu điều kiện** | Tài liệu được hiển thị trực tiếp trên website hoặc được tải về thiết bị của học sinh. |
| **Kịch bản chính** | 1\. Học sinh chọn một tài liệu trong danh sách tài liệu của buổi học.<br><br>2\. Hệ thống kiểm tra quyền truy cập của học sinh đối với buổi học và tài liệu.<br><br>3\. Hệ thống hiển thị tên tài liệu, gia sư đăng tải, thời điểm đăng và hai thao tác "Xem" và "Tải về".<br><br>4\. Học sinh chọn "Xem": hệ thống mở tài liệu trong trình xem tích hợp (PDF, hình ảnh, âm thanh); hoặc chọn "Tải về": hệ thống cung cấp liên kết tải an toàn.<br><br>5\. Học sinh đọc, nghe hoặc lưu tài liệu, sau đó đóng trình xem để quay lại buổi học. |
| **Ngoại lệ** | 2.1. Học sinh không có quyền truy cập hoặc phiên đăng nhập hết hạn: hệ thống từ chối truy cập và yêu cầu đăng nhập lại.<br><br>4.1. Định dạng tệp không hỗ trợ xem trực tiếp: hệ thống chỉ cho phép tải về.<br><br>4.2. Tệp đã bị gia sư gỡ bỏ hoặc không tồn tại: hệ thống thông báo tài liệu không còn khả dụng.<br><br>4.3. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại. |

## **UC-ST-08: Làm bài tập quiz**

| Mã UC | UC-ST-08 |
| --- | --- |
| Tên UC | Làm quiz |
| Mô tả | Học sinh làm quiz trắc nghiệm do gia sư giao theo từng câu: sau khi chọn đáp án, hệ thống hiển thị ngay đáp án đúng cùng lời giải thích và cập nhật điểm Elo của học sinh. Hết quiz, hệ thống tổng kết số câu đúng và mức thay đổi điểm Elo. |
| Actor | Học sinh |
| Tiền điều kiện | 1\. Học sinh đã đăng nhập và có quiz ở trạng thái đã giao, còn trong hạn làm bài.<br><br>2\. Mỗi câu hỏi của quiz đã có đáp án đúng, lời giải thích; cấp độ CEFR (A1–C2, cột `cefr_level`) dùng làm độ khó khi tính Elo — trường này có thể để trống. |
| Hậu điều kiện | Mỗi câu đã trả lời được lưu kèm đáp án đã chọn, kết quả đúng/sai và thời điểm trả lời; điểm Elo; quiz chuyển sang "Đã hoàn thành". |
| Kịch bản chính | 1\. Học sinh mở danh sách bài tập và chọn một quiz.<br><br>2\. Hệ thống hiển thị thông tin quiz (số câu, hạn làm bài), tiến độ hiện tại và nút "Bắt đầu" (hoặc "Làm tiếp" nếu đã làm dở).<br><br>3\. Học sinh bắt đầu; hệ thống hiển thị từng câu một cùng các phương án A/B/C/D và thanh tiến độ.<br><br>4\. Học sinh chọn một đáp án.<br><br>5\. Hệ thống khóa lựa chọn của câu đó (không đổi lại được), đối chiếu với đáp án đúng và hiển thị ngay kết quả đúng hoặc sai, đáp án đúng và lời giải thích. Hệ thống lưu câu trả lời và điểm Elo mới<br><br>6\. Học sinh đọc lời giải thích, câu làm sai tự động thêm vào danh sách ôn tập, rồi chọn "Câu tiếp theo".<br><br>7\. Học sinh lặp lại các bước cho đến hết các câu của quiz.<br><br>8\. Hệ thống đóng quiz, chuyển trạng thái sang "Đã hoàn thành" và hiển thị tổng kết (số câu đúng/sai, điểm, tổng thay đổi điểm Elo). Khi gia sư giao quiz, học sinh nhận thông báo (hệ thống chưa gửi thông báo cho gia sư khi học sinh hoàn thành quiz).<br><br>9\. Học sinh xem lại chi tiết từng câu tại hoặc quay lại danh sách bài tập. |
| Ngoại lệ | 1.1. Quiz hết hạn, đã hoàn thành hoặc không còn khả dụng: hệ thống không mở quiz và hiển thị trạng thái hiện tại.<br><br>2.1. Học sinh đã làm dở: hệ thống mở lại ở câu chưa trả lời đầu tiên, giữ nguyên kết quả và điểm Elo của các câu đã làm.<br><br>5.1. Học sinh thoát giữa chừng sau khi đã chọn đáp án: câu đó vẫn được ghi nhận và chấm; câu chưa chọn đáp án coi như chưa làm và không làm thay đổi điểm Elo. |

##

## **UC-ST-09: Xem thông báo**

> **Chưa triển khai (đúng trạng thái hệ thống hiện tại):** phía backend hiện mới chỉ có đếm số thông báo chưa đọc của học sinh (không có endpoint danh sách hoặc đánh dấu đã đọc dành cho học sinh). Biểu tượng chuông trên giao diện học sinh đang chạy trên dữ liệu mẫu phía máy khách; việc đánh dấu "đã đọc" chỉ là trạng thái cục bộ của trình duyệt, không lưu vào hệ thống.

| **Mã UC** | UC-ST-09 |
| --- | --- |
| **Tên UC** | Xem thông báo |
| **Mô tả** | Học sinh xem các thông báo về buổi học, lịch học, bài tập và hoạt động trên hệ thống thông qua biểu tượng chuông trên Dashboard. |
| **Actor** | Học sinh |
| **Tiền điều kiện** | Học sinh đã đăng nhập và đang ở trang Dashboard. |
| **Hậu điều kiện** | Danh sách thông báo được hiển thị; trạng thái đã đọc được cập nhật khi học sinh mở thông báo. |
| **Kịch bản chính** | 1\. Học sinh chọn biểu tượng chuông thông báo trên Dashboard.<br><br>2\. Hệ thống truy xuất và hiển thị danh sách thông báo gồm tiêu đề, nội dung tóm tắt, thời gian gửi; thông báo chưa đọc được làm nổi bật.<br><br>3\. Học sinh chọn một thông báo để xem chi tiết.<br><br>4\. Hệ thống hiển thị nội dung chi tiết và cập nhật thông báo thành đã đọc.<br><br>5\. Nếu thông báo có liên kết (buổi học, bài tập, câu trả lời của gia sư), học sinh có thể chọn để điều hướng.<br><br>6\. Hệ thống điều hướng đến chức năng liên quan hoặc giữ học sinh ở danh sách.<br><br>7\. Học sinh đóng danh sách để quay lại Dashboard. |
| **Ngoại lệ** | 2.1. Học sinh chưa có thông báo: hệ thống hiển thị "Hiện chưa có thông báo nào".<br><br>2.2. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại.<br><br>5.1. Nội dung liên kết không còn tồn tại: hệ thống thông báo nội dung đã bị xóa hoặc thay đổi. |

## **UC-ST-10: Ôn tập ngắt quãng các câu trả lời sai**

| **Mã UC** | UC-ST-10 |
| --- | --- |
| **Tên UC** | Ôn tập ngắt quãng các câu trả lời sai |
| **Mô tả** | Học sinh ôn lại các câu quiz đã trả lời sai theo lịch ôn ngắt quãng: các câu sai (tự động hoặc do học sinh thêm thủ công) được lên lịch ôn lại; mỗi lần ôn, học sinh làm lại câu hỏi và tự đánh giá mức độ ghi nhớ, hệ thống đặt lần ôn kế tiếp theo một khoảng cố định ứng với mức đánh giá (không dùng thuật toán SM-2). Học sinh có thể chia các câu cần ôn thành từng bộ (deck) và theo dõi thống kê ôn tập. |
| **Actor** | Học sinh |
| **Tiền điều kiện** | Học sinh đã đăng nhập và đã trả lời sai ít nhất một câu quiz (hoặc đã thêm thủ công một câu vào danh sách ôn). Nếu trong cài đặt "Ôn tập" có bật tùy chọn tự động (mặc định bật), câu sai được thêm vào danh sách ôn ngay khi làm quiz; nếu tắt, học sinh phải thêm thủ công. |
| **Hậu điều kiện** | Câu trả lời lại và mức tự đánh giá được lưu; lịch lần ôn kế tiếp của câu được cập nhật; tùy chọn tự động và các bộ ôn (deck) được lưu theo học sinh. |
| **Kịch bản chính** | 1\. Học sinh mở chức năng ôn tập (trang ôn tập ngắt quãng).<br><br>2\. Hệ thống hiển thị các câu sai đã đến hạn ôn (theo lịch ngắt quãng) cùng thống kê phiên ôn hiện tại.<br><br>3\. Học sinh làm lại một câu đến hạn: chọn lại đáp án, hệ thống đối chiếu và hiển thị ngay kết quả đúng/sai cùng đáp án đúng và lời giải thích.<br><br>4\. Học sinh tự đánh giá mức độ ghi nhớ (lại / khó / tốt / dễ).<br><br>5\. Hệ thống tính và lưu thời điểm ôn lần kế tiếp theo mức đánh giá, với khoảng cố định do máy chủ quyết định: **Lại** — 1 phút, **Khó** — 6 phút, **Tốt** — 10 phút, **Dễ** — 5 ngày (`SpacedRepetitionScheduler`). Khoảng này không tăng dần qua các lần ôn. Hệ thống chuyển sang câu kế tiếp.<br><br>6\. Học sinh có thể tạo, đổi tên hoặc xóa các bộ ôn (deck) để gom các câu cần ôn theo chủ đề; khi lọc theo một deck, danh sách ôn và thống kê chỉ tính các câu trong deck đó.<br><br>7\. Trong tab "Cài đặt Ôn tập" trên trang cài đặt, học sinh bật/tắt tùy chọn tự động thêm câu sai vào danh sách ôn và xem quản lý các deck. |
| **Ngoại lệ** | 2.1. Chưa có câu nào đến hạn ôn: hệ thống hiển thị thông báo chưa có câu cần ôn hiện tại.<br><br>3.1. Học sinh chọn đáp án không hợp lệ: hệ thống yêu cầu chọn lại trong các phương án.<br><br>4.1. Học sinh chưa làm lại câu đã đánh giá (lặp lại): hệ thống sử dụng lịch đã lưu từ lần đánh giá trước, không tính lại.<br><br>6.1. Xóa deck: các câu ôn thuộc deck đó bị xóa theo (deck mặc định do hệ thống tạo thì không thể xóa).<br><br>7.1. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác và cho phép thử lại. |

# **PHẦN II. USE CASE PHỤ HUYNH (PARENT)**

## **UC-PA-01: Tìm kiếm gia sư**

| **Mã UC** | UC-PA-01 |
| --- | --- |
| **Tên UC** | Tìm kiếm gia sư |
| **Mô tả** | Phụ huynh (chưa cần đăng nhập) tìm gia sư theo chuyên môn, hình thức học, khu vực, trình độ và lọc kết quả để tìm gia sư phù hợp. |
| **Actor** | Phụ huynh (khách) |
| **Tiền điều kiện** | Phụ huynh đang ở trang công khai của hệ thống. |
| **Hậu điều kiện** | Danh sách gia sư đang hoạt động phù hợp tiêu chí được hiển thị; phụ huynh có thể mở hồ sơ hoặc gửi yêu cầu tìm gia sư. |
| **Kịch bản chính** | 1\. Phụ huynh mở chức năng "Tìm gia sư".<br><br>2\. Hệ thống hiển thị danh sách gia sư đang hoạt động cùng bộ lọc: từ khóa, tỉnh/thành và quận/huyện, chuyên môn tiếng Anh, cấp lớp, hình thức học (online/tại nhà), giới tính. Không có bộ lọc theo học phí hay theo thành tích (học phí không được công khai cho khách/phụ huynh).<br><br>3\. Phụ huynh chọn tiêu chí cần lọc.<br><br>4\. Hệ thống kiểm tra tiêu chí và truy vấn các gia sư đang hiển thị công khai.Hệ thống hiển thị danh sách kết quả với thông tin tóm tắt: ảnh, họ tên, trường và chuyên ngành, khu vực, chuyên môn và hình thức dạy (không hiển thị học phí).<br><br>5\. Phụ huynh điều chỉnh bộ lọc, chuyển trang hoặc mở hồ sơ một gia sư (UC-PA-02). |
| **Ngoại lệ** | 3.1. Tiêu chí không hợp lệ (ví dụ chọn đồng thời cấp lớp và hình thức học không còn gia sư nào khớp): hệ thống hiển thị không có kết quả và hướng dẫn nới rộng bộ lọc.<br><br>5.1. Không tìm thấy gia sư phù hợp: hệ thống thông báo không có kết quả và gợi ý điều chỉnh bộ lọc hoặc đăng nhập Google để đăng tin "Lớp cần gia sư" (luồng B của tính năng MSG — `Usecase_Messaging_Parent_Tutor.md`; UC-PA-04 dạng form khách đã bị thay thế).<br><br>5.2. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại. |

## **UC-PA-02: Xem hồ sơ gia sư**

| **Mã UC** | UC-PA-02 |
| --- | --- |
| **Tên UC** | Xem hồ sơ gia sư |
| **Mô tả** | Phụ huynh xem hồ sơ công khai của gia sư gồm thông tin, kinh nghiệm, chuyên môn, bằng cấp và chứng chỉ, hình thức giảng dạy và lịch rảnh tham khảo. |
| **Actor** | Phụ huynh (khách) |
| **Tiền điều kiện** | Gia sư đang ở trạng thái hoạt động và được hiển thị công khai. |
| **Hậu điều kiện** | Hồ sơ gia sư được hiển thị; dữ liệu không thay đổi. |
| **Kịch bản chính** | 1\. Phụ huynh chọn một gia sư từ danh sách kết quả tìm kiếm.<br><br>2\. Hệ thống truy xuất hồ sơ công khai của gia sư.Hệ thống hiển thị ảnh đại diện, họ tên, trường và chuyên ngành, giới thiệu, bằng cấp và chứng chỉ đã xác thực, kinh nghiệm, khu vực dạy, hình thức dạy, video giới thiệu và lịch rảnh tham khảo.<br><br>3\. Phụ huynh xem hồ sơ. |
| **Ngoại lệ** | 2.1. Gia sư đã ngừng hoạt động hoặc hồ sơ không còn công khai: hệ thống thông báo hồ sơ không khả dụng và quay lại danh sách.<br><br>2.2. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại.<br><br>2.3. Gia sư chưa cập nhật một số mục (video, chứng chỉ): hệ thống ẩn các mục đó, không hiển thị trường rỗng. |

## **UC-PA-03: Gửi yêu cầu học với gia sư chỉ định**

> **Đã thay thế (18/11/2026):** use case này được thay bằng tính năng MSG — xem `docs/Usecase/Usecase_Messaging_Parent_Tutor.md` (đăng nhập Google, nhắn tin, đề xuất lớp học). Nội dung bên dưới giữ để tham chiếu lịch sử. Lưu ý: trường hợp 4.3 (số điện thoại trùng với họ tên khác, thông báo kèm Hotline) hiện là luồng nghiệp vụ nội bộ của trung tâm (giao diện dành cho nhân viên), không phải thông báo trực tiếp cho khách bên ngoài.

| **Mã UC** | UC-PA-03 |
| --- | --- |
| **Tên UC** | Gửi yêu cầu học với gia sư chỉ định |
| **Mô tả** | Phụ huynh gửi yêu cầu học thử trực tiếp tới một gia sư cụ thể mà mình quan tâm (luồng "chỉ đích danh gia sư"). |
| **Actor** | Phụ huynh (khách) |
| **Tiền điều kiện** | Phụ huynh đang xem hồ sơ của gia sư mong muốn. |
| **Hậu điều kiện** | Yêu cầu được lưu là lớp cần gia sư trạng thái "Chờ xử lý", có gia sư chỉ định, kèm mã yêu cầu; trung tâm nhận thông báo để liên hệ phụ huynh. |
| **Kịch bản chính** | 1\. Phụ huynh chọn "Đăng ký" tại hồ sơ gia sư.<br><br>2\. Hệ thống hiển thị biểu mẫu gồm hai phần số điện thoại và họ tên phụ huynh.<br><br>3\. Phụ huynh nhập thông tin và ấn nút Đăng ký.<br><br>4\. Hệ thống kiểm tra định dạng số điện thoại, thông báo thành công, gửi thông báo tới trung tâm. |
| **Ngoại lệ** | 4.1. Thiếu trường bắt buộc: hệ thống đánh dấu và yêu cầu bổ sung.<br><br>4.2. Số điện thoại sai định dạng (đúng là 10 chữ số, đầu 03/05/07/08/09 hoặc +84/84): hệ thống hiển thị viền đỏ, thông báo "Vui lòng nhập đúng số điện thoại." và không cho gửi. <br><br>4.3. Số điện thoại đã được đăng ký với họ tên khác: hệ thống không cho gửi, thông báo "Số điện thoại này đã được đăng ký với họ tên khác. Vui lòng kiểm tra lại hoặc gọi Hotline 1900 6868." và không hiển thị tên phụ huynh đang giữ số này. Đúng họ tên đã đăng ký (không phân biệt hoa thường, dấu) thì gửi bình thường, không cảnh báo. |

## **UC-PA-04: Gửi yêu cầu tìm gia sư**

> **Đã thay thế (18/11/2026):** use case này được thay bằng tính năng MSG — xem `docs/Usecase/Usecase_Messaging_Parent_Tutor.md` (đăng nhập Google, nhắn tin, đề xuất lớp học). Nội dung bên dưới giữ để tham chiếu lịch sử. Lưu ý đối chiếu luồng hiện hành: tin đăng hiện lưu ở trạng thái "Mới (NEW)" nguồn gốc "POSTING", hệ thống thông báo trung tâm sẽ duyệt trong 24 giờ (thay vì cam kết "liên hệ trong 12 giờ" như mô tả bên dưới), và mỗi phụ huynh chỉ giữ tối đa một tin đăng đang sống (nếu còn tin chưa kết thúc, từ chối tin mới — POSTING_LIMIT_REACHED).

| **Mã UC** | UC-PA-04 |
| --- | --- |
| **Tên UC** | Gửi yêu cầu tìm gia sư |
| **Mô tả** | Phụ huynh để lại nhu cầu học tập qua form "Tìm gia sư" (4 bước) để trung tâm tư vấn, giới thiệu gia sư phù hợp. |
| **Actor** | Phụ huynh (khách) |
| **Tiền điều kiện** | Phụ huynh truy cập được chức năng gửi yêu cầu tìm gia sư trên trang chủ. |
| **Hậu điều kiện** | Yêu cầu được lưu là lớp cần gia sư trạng thái "Mới (NEW)", nguồn gốc "Tin đăng (POSTING)", không có gia sư chỉ định, kèm mã yêu cầu để trung tâm duyệt (thay vì "Chờ xử lý" như mô tả lịch sử bên dưới; mỗi phụ huynh tối đa một tin đăng đang sống). |
| **Kịch bản chính** | 1\. Phụ huynh mở form tìm gia sư trên trang chủ.<br><br>2\. Hệ thống hiển thị form "Tìm gia sư"<br><br>2.Phụ huynh nhập tên, sdt, tên con (tùy chọn), khối lớp hoặc độ tuổi và ấn nút gửi.<br><br>3\. Hệ thống lưu yêu cầu, hiển thị thông báo "Tiếp nhận yêu cầu thành công", lưu yêu cầu thành "Lớp cần gia sư" ở trạng thái "Mới (NEW)" (nguồn gốc "Tin đăng (POSTING)") cho biết trung tâm sẽ duyệt trong 24 giờ (mô tả lịch sử ban đầu ghi "Chờ xử lý" với cam kết liên hệ trong vòng 12 giờ — hiện hành đã thay bằng trạng thái NEW và thời hạn 24 giờ). Hệ thống thông báo cho lễ tân. Nếu phụ huynh đã có một tin đăng chưa kết thúc, hệ thống từ chối và yêu cầu đóng tin cũ trước (giới hạn một tin đăng đang sống). |
| **Ngoại lệ** | 3.1. Thiếu trường bắt buộc hoặc số điện thoại sai định dạng: hệ thống yêu cầu phụ huynh nhập lại.<br><br>3.2. Lỗi mạng hoặc máy chủ: hệ thống thông báo chưa thể hoàn tất thao tác, giữ lại dữ liệu đã nhập (nếu có) và cho phép thử lại. <br><br>4.3. Số điện thoại đã được đăng ký với họ tên khác: hệ thống không cho gửi, thông báo "Số điện thoại này đã được đăng ký với họ tên khác. Vui lòng kiểm tra lại hoặc gọi Hotline 1900 6868." và không hiển thị tên phụ huynh đang giữ số này. Đúng họ tên đã đăng ký (không phân biệt hoa thường, dấu) thì gửi bình thường, không cảnh báo. |
 
## **UC-PA-05: Xử lý kết quả dạy thử không thành công**

| **Mã UC** | UC-PA-05 |
| --- | --- |
| **Tên UC** | Xử lý kết quả dạy thử không thành công |
| **Mô tả** | Khi buổi dạy thử không thành công, gia sư gửi báo cáo `FAILED`; hệ thống giữ lớp ở trạng thái chờ xử lý `TRIAL_FAIL` và tạo task cho Lễ tân/Admin. Trung tâm liên hệ phụ huynh để quyết định tìm gia sư khác hoặc dừng yêu cầu. |
| **Actor** | Phụ huynh (người đưa ra lựa chọn), Lễ tân / Admin (tác nhân thực hiện trên hệ thống), Gia sư (tác nhân khởi tạo báo cáo) |
| **Tiền điều kiện** | Lớp của phụ huynh đang `TRIAL`; ca thử đã diễn ra và gia sư đã gửi báo cáo kết quả `FAILED`. |
| **Hậu điều kiện** | Sau khi báo cáo được gửi, lớp ở `TRIAL_FAIL` và chờ task vận hành. Nếu phụ huynh chọn tìm gia sư khác, Lễ tân/Admin bấm Ghép lại để đơn có `class_request_id` chuyển `REMATCH`; nếu không tìm nữa, staff hủy đơn/lớp theo luồng hủy và chuyển `CANCELLED`. |
| **Kịch bản chính** | 1\. Gia sư gửi báo cáo `FAILED` kèm lý do; hệ thống lưu báo cáo, chuyển lớp sang `TRIAL_FAIL`, tạo task `PENDING` và thông báo Lễ tân/Admin. 2\. Lễ tân/Admin nhận task, xem lý do và liên hệ phụ huynh ngoài hệ thống. 3\. Phụ huynh chọn "Tìm gia sư khác" hoặc "Không tìm nữa". 4\. Nếu tìm gia sư khác, Lễ tân/Admin bấm "Ghép lại" trên task; hệ thống mở lại `class_request` về `REMATCH`, loại gia sư cũ theo lifecycle và giữ lớp cũ `TRIAL_FAIL`; khi ghép được gia sư mới, lớp mới chuyển `TRIAL`. 5\. Nếu không tìm nữa, Lễ tân/Admin hủy theo luồng hủy lớp, không tạo task ghép lại. |
| **Ngoại lệ** | 1.1. Chưa có báo cáo `FAILED`: hệ thống chưa tạo task để xử lý. 2.1. Phụ huynh chưa quyết định: lớp giữ `TRIAL_FAIL`, task tiếp tục ở trạng thái hiện tại. 3.1. Lớp không có `class_request_id` (tạo từ đề xuất trực tiếp): không thể Ghép lại qua task; phụ huynh liên hệ gia sư khác qua kênh phù hợp. 4.1. Lỗi mạng hoặc máy chủ: hệ thống không hoàn tất thao tác, giữ nguyên báo cáo/task và cho phép thử lại. |

## **UC-PA-06: Xem tiến độ học tập của con**

> **Chưa triển khai đầy đủ:** trang `/parent/progress` (và trang xem tiến độ công khai `/parent-view`) đã có giao diện nhưng đang đọc dữ liệu mẫu (`data/mockData`); backend chưa có API cho phụ huynh đọc lịch học, nhật ký buổi học, kết quả quiz hay điểm Elo của con. Nội dung dưới đây là thiết kế mục tiêu.

| **Mã UC** | UC-PA-06 |
| --- | --- |
| **Tên UC** | Xem tiến độ học tập của con |
| **Mô tả** | Phụ huynh (tài khoản phụ huynh đăng nhập Google) xem tiến độ học của con: lịch học, nhật ký buổi học do gia sư ghi, kết quả quiz và biến động điểm Elo. |
| **Actor** | Phụ huynh |
| **Tiền điều kiện** | Phụ huynh đã đăng nhập Google; con có ít nhất một lớp `TRIAL` hoặc `ACTIVE`. |
| **Hậu điều kiện** | Thông tin tiến độ được hiển thị; dữ liệu không thay đổi. |
| **Kịch bản chính** | 1\. Phụ huynh chọn mục "Tiến độ học tập".<br><br>2\. Hệ thống hiển thị danh sách con và lớp đang học.<br><br>3\. Phụ huynh chọn một con/lớp.<br><br>4\. Hệ thống hiển thị lịch học tuần, nhật ký các buổi đã học (kiến thức đã học, dặn dò), các quiz đã giao và kết quả, điểm Elo hiện tại. |
| **Ngoại lệ** | 2.1. Phụ huynh chưa có con nào có lớp: hệ thống thông báo chưa có dữ liệu học tập.<br><br>4.1. Lỗi mạng hoặc máy chủ: hệ thống thông báo và cho phép thử lại. |
