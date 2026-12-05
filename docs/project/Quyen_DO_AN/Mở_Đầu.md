# MỞ ĐẦU

## 1. Lý do chọn đề tài

Tiếng Anh là môn thi hoặc môn xét tuyển ở nhiều kỳ thi chuyển cấp, tốt nghiệp và tuyển sinh đại học, nên nhu cầu học kèm theo hình thức một thầy một trò ngày càng phổ biến. Phụ huynh tìm đến gia sư 1-1 vì muốn con được kèm sát theo đúng trình độ và điểm yếu của mình, điều mà các lớp học đông người khó đáp ứng. Để kết nối phụ huynh với gia sư phù hợp, nhiều trung tâm gia sư quy mô nhỏ và vừa đã ra đời, đóng vai trò trung gian tư vấn, ghép lớp và đảm bảo quyền lợi cho cả hai bên.

Qua quá trình tự tìm tòi về quy trình, cách vận hành của một số trung tâm gia sư đang hoạt động như Gia sư Bảo Châu, cũng như kết hợp tìm hiểu qua những người bạn đang làm gia sư tại các trung tâm khác như Bảo Bình, GreenGrown,..., nhóm nhận thấy các trung tâm hiện nay phần lớn trung tâm chỉ đóng vai trò trung gian giữa phụ huynh và gia sư, nhận tiền từ việc kết nối đó, ngoài ra website của các trung tâm chỉ để giới thiệu dịch vụ, đăng lớp mới và nhận đăng ký, thậm chí việc này còn bị phân tán lên các hội nhóm trên Facebook. Các nghiệp vụ còn lại vẫn do nhân viên trung tâm xử lý trực tiếp, qua các kênh hỗ trợ như điện thoại, Zalo, Facebook, một lớp có thể cần nhiều lượt liên hệ qua lại mới chốt được. Cách làm này dẫn đến các vấn đề sau:

- **Phụ thuộc vào nhân viên trung gian:** mọi thông tin giữa phụ huynh và gia sư đều phải qua nhân viên. Số lớp càng nhiều thì việc gọi điện, nhắn tin càng tăng, dễ chậm trễ hoặc truyền đạt sai. Việc chọn gia sư phù hợp cũng phụ thuộc vào trí nhớ và kinh nghiệm của từng nhân viên.
- **Dữ liệu phân tán:** thông tin của một lớp nằm rải rác giữa website, cuộc gọi và tin nhắn của từng nhân viên, nên khó đối chiếu, dễ bị sót và không tra cứu lại được.
- **Mất kết nối sau khi chốt lớp:** trung tâm không nắm được tiến độ học tập thực tế. Gia sư không có công cụ tập trung để soạn bài tập và theo dõi từng học sinh; phụ huynh chỉ biết con học thế nào qua lời kể của gia sư.

Xuất phát từ những lý do đó, nhóm lựa chọn đề tài "Nền tảng hỗ trợ vận hành và giảng dạy cá nhân hóa cho mô hình gia sư tiếng Anh 1-1 ứng dụng LLM và Spaced Repetition". Đề tài hướng tới một nền tảng Web thống nhất vừa số hóa quy trình vận hành của trung tâm, vừa hỗ trợ gia sư chuẩn bị bài tập và hỗ trợ học sinh ôn luyện sau khi lớp học bắt đầu. Cụ thể nhóm sẽ sử dụng mô hình ngôn ngữ lớn (LLM) để hỗ trợ gia sư xây dựng các câu hỏi luyện tập phù hợp với kỹ năng và cấp độ tham chiếu CEFR của học sinh. Ngoài ra, nhóm còn dùng điểm Elo để ước lượng năng lực của học sinh theo từng kỹ năng sau mỗi câu trả lời, nhằm giúp học sinh thấy được sự tiến bộ qua từng lần luyện tập. Đồng thời, nhóm còn sử dụng cơ chế ôn tập ngắt quãng để giúp các bạn học sinh học, ôn lại các nội dung bài giảng một cách kịp thời. 

## 2. Mục tiêu và đối tượng của đề tài

### 2.1. Mục tiêu

Đề tài đặt ra các mục tiêu sau:

- **Số hóa quy trình vận hành** từ khi phụ huynh có nhu cầu đến khi lớp học diễn ra: tiếp nhận yêu cầu, duyệt hồ sơ gia sư, ghép lớp, dạy thử, chốt lịch học và thu phí nhận lớp, có ghi nhận lịch sử thao tác.
- **Minh bạch nghiệp vụ tài chính:** gia sư nộp phí nhận lớp bằng mã QR thanh toán trực tuyến; hệ thống tự ghi nhận khoản phí khi nhận được thông báo giao dịch hợp lệ từ cổng thanh toán. Giao dịch thiếu tiền hoặc không khớp với khoản phí nào được tách riêng để kế toán đối chiếu và xử lý. Mỗi giao dịch và các lần xử lý giao dịch đều được ghi lại để tra cứu; kế toán xem danh sách khoản phí và gắn thủ công các giao dịch bất thường vào khoản phí tương ứng.
- **Hỗ trợ gia sư soạn bài tập bằng AI:** gia sư trao đổi với trợ lý AI ngay trong hệ thống, hoặc dùng công cụ AI bên ngoài rồi nhập kết quả về. Câu hỏi được sinh dựa trên hồ sơ kỹ năng của học sinh và gắn cấp độ CEFR.
- **Theo dõi năng lực học sinh:** học sinh nhận phản hồi đúng sai và lời giải thích ngay sau mỗi câu; điểm Elo được cập nhật theo từng câu trả lời; câu làm sai được tự động đưa vào bộ thẻ ôn tập (tùy chọn mặc định bật, học sinh có thể tắt). Học sinh ôn lại theo lịch ngắt quãng: sau mỗi lần ôn, học sinh tự đánh giá mức độ nhớ, hệ thống dựa vào đó hẹn thời điểm ôn tiếp theo.
- **Kết nối phụ huynh với quá trình học của con:** phụ huynh trao đổi với gia sư qua kênh nhắn tin của nền tảng và xem nhật ký dạy học sau mỗi buổi.

### 2.2. Đối tượng

- **Đối tượng sử dụng:** phụ huynh, học sinh, gia sư, lễ tân, kế toán và quản trị viên của trung tâm.
- **Đối tượng nghiên cứu:** quy trình nghiệp vụ của trung tâm gia sư; phương pháp đo lường năng lực người học bằng Elo theo thang CEFR; kỹ thuật sử dụng LLM để sinh câu hỏi trắc nghiệm có cấu trúc; phương pháp ôn tập ngắt quãng; kiến trúc Modular Monolith và phương án đảm bảo nhất quán dữ liệu giữa các kho lưu trữ. 

## 3. Phạm vi

**Trong phạm vi đề tài:**

- Nền tảng Web phục vụ một trung tâm gia sư (single-tenant), gồm các cổng: công khai, phụ huynh, gia sư, học sinh, lễ tân, kế toán và quản trị viên.
- Toàn bộ luồng ghép lớp, dạy thử, chốt lịch và thu phí nhận lớp qua thanh toán trực tuyến bằng mã QR (tích hợp cổng thanh toán PayOS), kèm xử lý các giao dịch bất thường.
- Nhắn tin giữa phụ huynh và gia sư, đề xuất lớp học ngay trong cuộc trò chuyện.
- Bài tập dạng trắc nghiệm A/B/C/D, điểm Elo, nhật ký dạy học.
- Ôn tập ngắt quãng: thẻ ôn được tạo từ câu làm sai hoặc do học sinh tự thêm, sắp theo bộ thẻ; lịch ôn tiếp theo được xác định theo mức tự đánh giá của học sinh sau mỗi lần ôn.

**Ngoài phạm vi đề tài:**

- Thu phí bằng tiền mặt hoặc bằng ảnh chụp minh chứng chuyển khoản.
- Đối soát trực tiếp với sao kê ngân hàng, hệ thống chỉ dựa trên thông báo giao dịch do cổng thanh toán gửi về.
- Thống kê doanh thu và xuất báo cáo Excel cho kế toán.
- Kế toán tổng hợp (sổ sách, thuế, lương gia sư, hóa đơn).
- Dạy học trực tuyến tích hợp (các buổi học online dùng công cụ bên ngoài như Zoom, Google Meet).
- Các dạng bài tập ngoài trắc nghiệm, ứng dụng di động riêng.

## 4. Ý nghĩa khoa học và thực tiễn

**Ý nghĩa khoa học:**

- Đề xuất cách kết hợp LLM với hệ thống Elo theo thang CEFR trong mô hình dạy kèm có người thầy. Trong cách kết hợp này, LLM hỗ trợ soạn câu hỏi, Elo đo năng lực theo từng kỹ năng, còn gia sư là người duyệt nội dung cuối cùng.
- Minh họa việc áp dụng kiến trúc Modular Monolith và mẫu Transactional Outbox để giữ nhất quán dữ liệu khi hệ thống ghi vào nhiều kho lưu trữ, mà không cần đến giao dịch phân tán.

**Ý nghĩa thực tiễn:**

- **Với trung tâm gia sư:** quy trình được số hóa, dữ liệu tập trung, tài chính minh bạch và có lịch sử thao tác để đối chiếu khi cần kiểm tra lại.
- **Với gia sư:** có trợ lý AI hỗ trợ soạn bài tập, có công cụ theo dõi điểm mạnh, điểm yếu của từng học sinh.
- **Với phụ huynh và học sinh:** theo dõi được việc học qua dữ liệu thực tế. Học sinh nhận phản hồi ngay sau mỗi câu trả lời và được nhắc ôn lại các câu đã làm sai theo lịch ngắt quãng.
- **Khả năng triển khai thực tế:** hệ thống hướng tới các trung tâm gia sư quy mô nhỏ và vừa; mỗi trung tâm cần một bản triển khai riêng (single-tenant).

## 5. Bố cục đồ án

Ngoài phần Mở đầu, Kết luận, Tài liệu tham khảo và Phụ lục, đồ án gồm 4 chương:

- **Chương 1. Giới thiệu hệ thống và cơ sở lý thuyết:** giới thiệu bối cảnh, quy trình hiện tại của trung tâm gia sư, các vấn đề cần giải quyết và hệ thống EnglishPath; nêu mục đích, phạm vi của hệ thống; cuối cùng trình bày cơ sở lý thuyết về học tập, đánh giá người học và mô hình ngôn ngữ lớn.
- **Chương 2. Phân tích và thiết kế hệ thống:** xác định yêu cầu và tác nhân; xây dựng biểu đồ use case, đặc tả các use case tiêu biểu, biểu đồ hoạt động, máy trạng thái, biểu đồ lớp, biểu đồ tuần tự và thiết kế cơ sở dữ liệu.
- **Chương 3. Kiến trúc và giải pháp kỹ thuật:** trình bày các kiểu kiến trúc phần mềm, kiến trúc tổng thể, các quyết định kiến trúc (ADR), phương án đồng bộ dữ liệu, kiểm soát đồng thời, mô-đun sinh quiz bằng AI, cơ chế Elo và các giải pháp bảo mật. (Lưu ý: Chương 3 có thể chỉ giữ lại 3.1, 3.2 thôi - nhắc tôi về việc chỉnh sửa này mỗi khi rà lại file này)
- **Chương 4. Cài đặt, kiểm thử và đánh giá:** trình bày nền tảng và công nghệ sử dụng; mô tả môi trường triển khai và kết quả cài đặt; trình bày kết quả kiểm thử, đánh giá chất lượng câu hỏi do AI sinh ra, thời gian phản hồi, chi phí và mô phỏng sự hội tụ của điểm Elo.
