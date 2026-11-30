# CHƯƠNG 1. GIỚI THIỆU HỆ THỐNG VÀ CƠ SỞ LÝ THUYẾT

Chương này giới thiệu bối cảnh, vấn đề và hệ thống EnglishPath; nêu mục đích, phạm vi của hệ thống; khảo sát các hệ thống tương tự trong thực tế; trình bày cơ sở lý thuyết về học tập, đánh giá người học và mô hình ngôn ngữ lớn; cuối cùng là giải pháp xây dựng hệ thống về kiến trúc, mẫu thiết kế và công nghệ.

## 1.1. Giới thiệu hệ thống

### 1.1.1. Bối cảnh: nhu cầu học tiếng Anh và mô hình gia sư 1-1

Tiếng Anh được Nhà nước xác định là ngoại ngữ ưu tiên qua Đề án "Dạy và học ngoại ngữ trong hệ thống giáo dục quốc dân" (Quyết định 1400/QĐ-TTg năm 2008, điều chỉnh bởi Quyết định 2080/QĐ-TTg năm 2017). Năng lực ngoại ngữ được đánh giá theo Khung năng lực ngoại ngữ 6 bậc dùng cho Việt Nam (Thông tư 01/2014/TT-BGDĐT), tương thích với khung CEFR. Tiếng Anh cũng là môn thi hoặc môn xét tuyển ở nhiều kỳ thi chuyển cấp, tốt nghiệp và tuyển sinh đại học, nên nhu cầu học thêm luôn cao.

Tuy vậy, trình độ chung vẫn còn khoảng cách so với nhu cầu. Theo chỉ số EF EPI 2025, Việt Nam đạt 500/800 điểm, xếp thứ 64/123 quốc gia và vùng lãnh thổ, thuộc nhóm "trung bình"; năm 2024 Việt Nam xếp 63/116 với 498 điểm, thuộc nhóm "thấp" [1][2]. Điểm thành phần năm 2025 cho thấy kỹ năng nói (461) và nghe (470) thấp hơn rõ so với đọc (522) và viết (508) [3]. Sự chênh lệch này là lý do cần theo dõi người học theo từng kỹ năng thay vì chỉ một điểm tổng.

Học kèm 1-1 được phụ huynh lựa chọn vì gia sư điều chỉnh được nội dung và tốc độ theo từng học sinh. Nghiên cứu "2 Sigma Problem" của Bloom (1984) cho thấy học sinh được kèm 1-1 đạt kết quả cao hơn khoảng hai độ lệch chuẩn so với học lớp đông truyền thống, đồng thời chỉ ra chi phí của hình thức này là rào cản lớn [4]. Đề tài đi theo hướng đó: dùng công nghệ giảm tải cho gia sư, để một gia sư theo dõi sát nhiều học sinh mà không tốn quá nhiều thời gian soạn bài.

Về pháp lý, Thông tư 29/2024/TT-BGDĐT về dạy thêm, học thêm có hiệu lực từ 14/02/2025 (đã được sửa đổi bởi Thông tư 19/2026/TT-BGDĐT) yêu cầu người dạy thêm ngoài nhà trường có năng lực chuyên môn phù hợp và yêu cầu công khai thông tin về môn học, thời gian, địa điểm, mức thu [5]. Các yêu cầu này khó đáp ứng nếu dữ liệu của trung tâm chỉ nằm trong tin nhắn và bài đăng mạng xã hội.

### 1.1.2. Quy trình vận hành hiện tại của trung tâm gia sư

Nhóm khảo sát quy trình của trung tâm Gia sư Bảo Châu (tháng 9/2026). Đối tượng khảo sát gồm ban quản lý, lễ tân, gia sư và phụ huynh.

Trung tâm đã có website riêng để giới thiệu dịch vụ, đăng lớp mới và nhận đăng ký. Tuy vậy, website chủ yếu dùng để đăng tin. Các bước nghiệp vụ còn lại do nhân viên trung tâm (lễ tân) xử lý trực tiếp, qua các kênh hỗ trợ như điện thoại, Zalo, Facebook. Ở hầu hết các bước, nhân viên là người đứng giữa chuyển thông tin qua lại giữa phụ huynh và gia sư (Bảng 1.1).

*Bảng 1.1. Quy trình vận hành hiện tại của trung tâm gia sư được khảo sát*

| Bước | Nội dung | Vai trò của nhân viên trung tâm |
| --- | --- | --- |
| 1. Tiếp nhận hồ sơ gia sư | Gia sư đăng ký trên website, gửi thông tin cá nhân, bằng cấp, kinh nghiệm, học phí | Kiểm tra hồ sơ, liên hệ lại khi thiếu thông tin |
| 2. Phụ huynh tạo yêu cầu | Phụ huynh nêu môn, lớp, hình thức, khu vực, lịch, ngân sách | Gọi lại cho phụ huynh để chốt nhu cầu |
| 3. Ghép lớp | Trung tâm đăng lớp lên website; gia sư ứng tuyển | Sàng lọc ứng viên, gửi danh sách cho phụ huynh chọn, báo kết quả cho gia sư, chuyển số điện thoại phụ huynh cho gia sư |
| 4. Dạy thử, chốt lớp | Gia sư dạy thử 1–2 buổi; thành công thì chốt lớp, không thì đổi gia sư | Hỏi kết quả từ hai bên; nếu không thành công thì tìm gia sư khác và lặp lại bước 3 |
| 5. Thu phí nhận lớp | Phí 30–40% học phí tháng đầu, thu sau tháng đầu (tại nhà) hoặc trừ từ học phí đóng trước (online) | Nhắc gia sư nộp phí, đối chiếu ảnh chuyển khoản |
| 6. Theo dõi | Phụ huynh phản hồi chất lượng giảng dạy | Tiếp nhận phản hồi và chuyển cho gia sư |

### 1.1.3. Vấn đề cần giải quyết

Từ quy trình trên, nhóm xác định bốn nhóm vấn đề (Bảng 1.2).

*Bảng 1.2. Các vấn đề trong quy trình vận hành thủ công*

| Nhóm vấn đề | Biểu hiện | Hệ quả |
| --- | --- | --- |
| Phụ thuộc vào nhân viên trung gian | Mọi trao đổi giữa phụ huynh và gia sư đều phải qua nhân viên; một lớp cần nhiều lượt gọi điện, nhắn tin mới chốt được; việc chọn gia sư dựa vào trí nhớ, kinh nghiệm của nhân viên | Khối lượng công việc tăng theo số lớp; chậm chốt lớp, dễ truyền đạt sai, dễ trùng lịch gia sư |
| Dữ liệu phân tán | Thông tin của một lớp nằm rải rác giữa website, cuộc gọi và tin nhắn của từng nhân viên | Khó đối chiếu, dễ sót, không tra cứu được lịch sử |
| Khó kiểm soát chất lượng và tài chính | Năng lực chỉ kiểm tra qua giấy tờ; phí thu qua ảnh chuyển khoản, đối chiếu thủ công | Rủi ro bằng cấp giả; không có quy trình duyệt tiền và không lưu dấu vết để kiểm tra lại |
| Mất kết nối sau khi chốt lớp | Trung tâm không biết tiến độ; gia sư không có công cụ soạn bài; phụ huynh chỉ nghe kể lại | Không đo được hiệu quả học tập |

Ba nhóm đầu thuộc mảng **vận hành**, nhóm cuối thuộc mảng **giảng dạy**. Trong đó, việc phụ thuộc vào nhân viên trung gian là nguyên nhân chính của các vấn đề còn lại. Vì vậy hệ thống cần cho phụ huynh và gia sư trao đổi trực tiếp trên nền tảng, trung tâm vẫn kiểm soát được, và giải quyết cả hai mảng trên cùng một nền tảng.

### 1.1.4. Giới thiệu hệ thống EnglishPath

Để giải quyết các vấn đề trên, nhóm xây dựng **EnglishPath**, nền tảng Web phục vụ một trung tâm gia sư tiếng Anh 1-1, gồm các cổng ở Bảng 1.3.

*Bảng 1.3. Các cổng của hệ thống EnglishPath*

| Cổng | Người dùng | Chức năng chính |
| --- | --- | --- |
| Công khai | Khách, phụ huynh | Tìm gia sư, xem hồ sơ đã duyệt, gửi yêu cầu tìm gia sư |
| Gia sư | Gia sư | Hồ sơ, ứng tuyển lớp, lịch dạy, soạn quiz với trợ lý AI, nhật ký dạy học, nộp phí, nhắn tin |
| Học sinh | Học sinh (phụ huynh dùng chung) | Lịch học, tài liệu, làm quiz, xem Elo và danh sách ôn tập, nhật ký buổi học, nhắn tin |
| Lễ tân | Lễ tân | Tiếp nhận yêu cầu, duyệt hồ sơ gia sư, ghép lớp, thu hộ phí |
| Kế toán | Kế toán | Xác nhận phí nhận lớp, thống kê, xuất báo cáo Excel |
| Quản trị | Quản trị viên | Quyền của lễ tân và kế toán, quản lý nhân sự |

**Số hóa vận hành.**

- **Tập trung dữ liệu:** yêu cầu, hồ sơ gia sư, ứng tuyển, lớp học và khoản phí nằm trong một hệ thống.
- **Theo dõi trạng thái lớp:** lớp cần gia sư đi qua *Chờ xử lý → Đã đăng → Đang dạy thử → Ghép thành công* (hoặc *Đang ghép lại*, *Đã hủy*); mỗi lần chuyển trạng thái được kiểm tra và ghi lịch sử thao tác.
- **Ghép lớp trên hệ thống:** gia sư ứng tuyển trực tiếp, lễ tân chọn gia sư, hệ thống tự kiểm tra trùng ca khi đặt lịch.
- **Tách bạch tài chính:** kế toán đối chiếu số tiền thực nhận rồi mới xác nhận phí; người tải minh chứng không được tự xác nhận khoản phí đó.
- **Nhắn tin trong nền tảng:** phụ huynh và gia sư trao đổi trực tiếp và gửi đề xuất lớp học ngay trong chat, nên nhân viên không phải chuyển lời qua lại. Hệ thống chặn việc trao đổi số điện thoại trước khi lớp được ghép chính thức, để trung tâm vẫn kiểm soát được quá trình ghép lớp.

**Hỗ trợ giảng dạy.** Hệ thống vận hành theo vòng lặp ở Hình 1.1. Gia sư soạn quiz cùng trợ lý AI. Prompt được dựng từ hồ sơ kỹ năng đã ẩn danh của học sinh. Gia sư cũng có thể dùng công cụ AI bên ngoài rồi dán kết quả JSON về. Quiz chỉ là bản nháp cho đến khi gia sư duyệt và giao. Học sinh thấy đúng sai kèm lời giải sau mỗi câu, điểm Elo được cập nhật, câu sai vào danh sách ôn tập. Phụ huynh xem nhật ký buổi học và tiến trình điểm của con.

*Hình 1.1. Vòng lặp hỗ trợ giảng dạy*

```mermaid
flowchart LR
    A["Hồ sơ kỹ năng học sinh<br/>(Elo, đúng/sai, lần luyện gần nhất)"] --> B["Gia sư soạn quiz<br/>với trợ lý AI"]
    B --> C["Gia sư duyệt<br/>và giao quiz"]
    C --> D["Học sinh làm quiz,<br/>nhận phản hồi ngay"]
    D --> E["Cập nhật Elo, hồ sơ kỹ năng,<br/>danh sách ôn tập"]
    E --> A
```

## 1.2. Yêu cầu hệ thống

### 1.2.1. Mục đích hệ thống

- Số hóa quy trình vận hành của trung tâm, từ khi phụ huynh có nhu cầu đến khi lớp học diễn ra: tiếp nhận yêu cầu, duyệt hồ sơ gia sư, ghép lớp, dạy thử, chốt lịch, thu phí nhận lớp; mọi thao tác quan trọng được ghi lịch sử.
- Tách bạch nghiệp vụ tài chính: đối chiếu trước khi xác nhận phí, thống kê và xuất báo cáo; người thu tiền và người xác nhận tiền là hai người khác nhau.
- Hỗ trợ gia sư soạn bài tập bằng AI dựa trên hồ sơ kỹ năng của học sinh, có gắn bậc CEFR.
- Theo dõi năng lực học sinh bằng điểm Elo cập nhật theo từng câu trả lời và danh sách ôn tập từ câu sai.
- Kết nối phụ huynh với quá trình học của con qua kênh nhắn tin và nhật ký dạy học.

### 1.2.2. Phạm vi hệ thống

**Trong phạm vi:**

- Nền tảng Web cho một trung tâm gia sư (single-tenant) với các cổng ở Bảng 1.3.
- Luồng ghép lớp, dạy thử, chốt lịch, thu phí nhận lớp bằng ảnh chuyển khoản hoặc tiền mặt tại quầy.
- Nhắn tin phụ huynh – gia sư, có đề xuất lớp học trong cuộc trò chuyện.
- Quiz trắc nghiệm A/B/C/D, điểm Elo, danh sách ôn tập, nhật ký dạy học.
- Thống kê tài chính và xuất báo cáo Excel.

**Ngoài phạm vi:**

- Thanh toán trực tuyến và đối soát tự động với ngân hàng.
- Kế toán tổng hợp (sổ sách, thuế, lương gia sư, hóa đơn).
- Lập lịch ôn tập tự động theo thuật toán SM-2.
- Dạy học trực tuyến tích hợp (buổi học online dùng Zoom, Google Meet bên ngoài).
- Các dạng bài tập ngoài trắc nghiệm; ứng dụng di động riêng.

## 1.3. Khảo sát các hệ thống tương tự trong thực tế

Phần này khảo sát một số hệ thống tiêu biểu cho ba hướng hiện có: website trung tâm gia sư, sàn gia sư trực tuyến và ứng dụng tự học. Việc nêu hạn chế nhằm xác định khoảng trống của đề tài, không nhằm đánh giá chất lượng dịch vụ của các đơn vị.

### 1.3.1. Website các trung tâm gia sư trong nước

Ví dụ: Gia sư Bảo Châu, Gia sư Thăng Long, Hội Gia sư Đà Nẵng (hoigiasudanang.com), Dạy kèm tại nhà (daykemtainha.vn). Các trung tâm này đều có website riêng, dùng để giới thiệu, đăng lớp mới và nhận đăng ký qua biểu mẫu hoặc hotline. Website chưa có kênh để phụ huynh và gia sư trao đổi trực tiếp, nên nhân viên vẫn phải làm trung gian cho các bước tư vấn, sàng lọc, thu phí và đổi gia sư. Các bước này diễn ra ngoài website, nên website không lưu trạng thái của lớp từ đầu đến cuối. Việc đối soát phí dựa vào thỏa thuận riêng; một số tài liệu còn ghi nhận rủi ro gia sư bị lừa đóng phí cho "lớp ảo" [6]. Sau khi giao lớp, trung tâm không có công cụ hỗ trợ giảng dạy hay kênh cho phụ huynh theo dõi.

### 1.3.2. Hệ thống Preply

Preply là sàn kết nối người học với gia sư trên toàn thế giới, học qua lớp video trực tuyến. Ưu điểm: nguồn gia sư lớn, có đánh giá công khai và thanh toán tích hợp. Hạn chế: chỉ phục vụ học online; chất lượng phụ thuộc từng gia sư tự do; Preply thu hoa hồng 18–33% mỗi buổi và thu 100% phí buổi học thử đầu tiên với mỗi học viên mới [7][8]. Phản ánh của người học thường về gói đăng ký, khoản trừ tiền ngoài dự kiến và mất giờ học chưa dùng [7]. Bài tập và theo dõi tiến độ tùy vào từng gia sư [9].

Các sàn cùng loại có đặc điểm tương tự: italki được báo cáo đã tăng hoa hồng từ 15% lên khoảng 21% [8]; Cambly tập trung luyện hội thoại tự do, chưa có công cụ giao bài tập và theo dõi tiến độ có cấu trúc [9].

### 1.3.3. Hệ thống Antoree

Antoree là nền tảng học tiếng Anh 1 kèm 1 trực tuyến của Việt Nam, kết nối người học với giáo viên phù hợp [10]. Giống các sàn quốc tế, Antoree chỉ phục vụ học online, không giải quyết nghiệp vụ dạy tại nhà như ghép lớp theo khu vực, dạy thử và thu phí nhận lớp.

Gần đây có dự án BeeWise của một nhóm sinh viên, giới thiệu tại Tuổi Trẻ Startup Award (10/2026), dùng AI hỗ trợ tìm, phỏng vấn gia sư và tạo bài tập từ nội dung buổi học [11]. Hướng đi này gần với đề tài, cho thấy nhu cầu ứng dụng AI vào gia sư là có thật, nhưng thông tin công khai chưa cho thấy phần tài chính và đo năng lực theo kỹ năng.

### 1.3.4. Ứng dụng Duolingo

Duolingo là ứng dụng tự học ngoại ngữ phổ biến, dùng trò chơi hóa (chuỗi ngày học, điểm kinh nghiệm, bảng xếp hạng). Duolingo dùng mô hình Birdbrain, một dạng tổng quát của Elo, để ước lượng đồng thời năng lực người học và độ khó bài tập, từ đó chọn bài vừa sức [12][13]. Hạn chế: không có người thầy, nội dung là giáo trình chung, không bám chương trình học của học sinh Việt Nam.

Các ứng dụng tự học khác có hạn chế tương tự: ELSA Speak (Việt Nam) dùng AI chấm phát âm, mạnh ở kỹ năng nói nhưng phạm vi hẹp; Anki, Quizlet áp dụng ôn tập ngắt quãng bằng thẻ nhưng người dùng phải tự tạo thẻ và ứng dụng không biết học sinh yếu kỹ năng nào.

### 1.3.5. So sánh và nhận xét

*Bảng 1.4. So sánh các hệ thống tương tự*

| Tiêu chí | Website trung tâm | Preply / italki / Cambly | Antoree | Duolingo / ELSA | EnglishPath |
| --- | --- | --- | --- | --- | --- |
| Hỗ trợ dạy tại nhà | Có | Không | Không | Không | Có |
| Ghép lớp, dạy thử trên hệ thống | Thủ công | Một phần | Một phần | — | Có |
| Duyệt hồ sơ gia sư có lưu vết | Thủ công | Có | Có | — | Có |
| Thu phí có quy trình duyệt | Không | Thanh toán tự động | Thanh toán tự động | — | Có |
| Công cụ soạn bài cho gia sư | Không | Hạn chế | Hạn chế | — | Có, trợ lý AI |
| Đo năng lực theo kỹ năng | Không | Không | Không rõ | Có (tự học) | Có, Elo theo CEFR |
| Ôn tập câu sai | Không | Không | Không rõ | Có | Có |
| Phụ huynh theo dõi việc học | Không | Không | Hạn chế | Không | Có |

*Ghi chú: "—" là không áp dụng; "Không rõ" là chưa đủ thông tin công khai để kết luận.*

Website trung tâm trong nước đúng với mô hình dạy tại nhà nhưng chưa số hóa nghiệp vụ; sàn gia sư trực tuyến số hóa tốt hơn nhưng chỉ dạy online, còn bài tập và việc theo dõi tiến độ phụ thuộc từng gia sư; ứng dụng tự học điều chỉnh bài tập theo người học tốt nhưng không có người thầy. Như vậy **chưa có nền tảng nào vừa số hóa nghiệp vụ của trung tâm gia sư dạy tại nhà, vừa cho gia sư công cụ soạn bài và theo dõi năng lực học sinh**. EnglishPath hướng tới khoảng trống này.

## 1.4. Cơ sở lý thuyết về học tập và đánh giá người học

### 1.4.1. Học tập thích ứng và phản hồi tức thì

**Học tập thích ứng** (adaptive learning) điều chỉnh nội dung, độ khó và nhịp độ theo trạng thái của từng người học. Một hệ thống học tập thích ứng thường gồm: mô hình người học (người học biết gì, yếu ở đâu), mô hình nội dung (mỗi bài tập kiểm tra kỹ năng nào, khó bao nhiêu) và cơ chế điều chỉnh dựa trên hai mô hình đó [14]. Trong dạy 1-1, gia sư vốn làm việc này bằng kinh nghiệm, nhưng khó nhớ chính xác điểm yếu của nhiều học sinh qua nhiều tuần. Hệ thống đảm nhận phần lưu và tính toán mô hình người học, còn gia sư vẫn quyết định nội dung.

**Phản hồi tức thì.** Theo tổng hợp của Hattie và Timperley (2007), phản hồi là một trong những yếu tố ảnh hưởng lớn nhất tới kết quả học tập, nhất là khi cho người học biết đúng sai, vì sao và cần làm gì tiếp theo [15]. Vì vậy mỗi câu hỏi trong hệ thống đều có lời giải thích, hiện ngay sau khi học sinh chọn đáp án. Ngoài ra, **hiệu ứng kiểm tra** (testing effect) cho thấy việc tự kiểm tra giúp ghi nhớ lâu hơn so với đọc lại tài liệu cùng thời lượng (Roediger và Karpicke, 2006) [16]; đây là cơ sở để dùng quiz ngắn sau buổi học làm hình thức luyện tập chính.

### 1.4.2. Khung tham chiếu trình độ CEFR

**CEFR** (Common European Framework of Reference for Languages) là khung tham chiếu năng lực ngôn ngữ do Hội đồng châu Âu công bố năm 2001, cập nhật bằng bản Companion Volume năm 2020 [17]. CEFR gồm sáu bậc, tương ứng với Khung 6 bậc của Việt Nam (Bảng 1.5).

*Bảng 1.5. Các bậc trình độ theo CEFR*

| Nhóm | Bậc | Mô tả ngắn | Khung 6 bậc VN |
| --- | --- | --- | --- |
| Cơ bản | A1 | Hiểu và dùng cụm từ quen thuộc hằng ngày | Bậc 1 |
| | A2 | Giao tiếp trong tình huống đơn giản, quen thuộc | Bậc 2 |
| Độc lập | B1 | Xử lý phần lớn tình huống học tập, đi lại; viết đoạn đơn giản | Bậc 3 |
| | B2 | Hiểu ý chính văn bản phức tạp; giao tiếp trôi chảy | Bậc 4 |
| Thành thạo | C1 | Dùng ngôn ngữ linh hoạt cho học thuật, công việc | Bậc 5 |
| | C2 | Hiểu gần như mọi thứ; diễn đạt chính xác, tinh tế | Bậc 6 |

Trong đề tài, mỗi câu hỏi được gắn một bậc CEFR để gia sư và LLM có chung cách nói về độ khó ("10 câu ngữ pháp mức B1" rõ hơn "10 câu trung bình"), và bậc CEFR được quy đổi thành độ khó dạng số làm đầu vào cho công thức Elo.

### 1.4.3. Hệ thống xếp hạng Elo trong giáo dục

Hệ thống Elo do Arpad Elo đề xuất để xếp hạng kỳ thủ cờ vua, được FIDE áp dụng từ năm 1970 [18]. Với người chơi A có điểm $R_A$ gặp đối thủ có điểm $R_B$, xác suất kỳ vọng A thắng và điểm mới của A là:

$$E_A = \frac{1}{1 + 10^{(R_B - R_A)/400}}, \qquad R'_A = R_A + K \cdot (S_A - E_A)$$

trong đó $S_A$ là kết quả thực tế (1 thắng, 0 thua) và $K$ là hệ số điều chỉnh. Chênh lệch 400 điểm tương ứng tỉ lệ thắng kỳ vọng khoảng 10:1.

Khi áp dụng vào học tập, mỗi lần trả lời được xem là một "ván đấu" giữa học sinh (điểm năng lực) và câu hỏi (điểm độ khó): đúng câu khó thì tăng nhiều, sai câu dễ thì giảm nhiều. Pelánek (2016) tổng hợp nhiều hệ thống học tập thích ứng dùng Elo và kết luận Elo cho độ chính xác dự đoán gần với các mô hình phức tạp hơn như IRT, trong khi đơn giản hơn và cập nhật được ngay sau mỗi câu trả lời [19]. Ví dụ thực tế là Math Garden (Hà Lan) [20] và Birdbrain của Duolingo [12].

Elo phù hợp với đề tài vì công thức đơn giản, giải thích được cho gia sư và phụ huynh, cập nhật theo từng câu và không cần dữ liệu lớn để huấn luyện trước. Hạn chế là cần đủ số câu trả lời mới ổn định, hệ số $K$ cố định làm điểm dao động lúc đầu hoặc hội tụ chậm về sau, và độ khó câu hỏi được gán từ bậc CEFR thay vì hiệu chỉnh từ dữ liệu. Các hạn chế này được đánh giá bằng mô phỏng ở Chương 4.

### 1.4.4. Ôn tập ngắt quãng và ôn tập dựa trên câu sai

Ebbinghaus (1885) là người đầu tiên đo **đường cong quên**: lượng kiến thức nhớ được giảm nhanh trong vài ngày đầu rồi chậm dần, và mỗi lần ôn đúng lúc làm tốc độ quên giảm xuống [21]. **Ôn tập ngắt quãng** (spaced repetition) ôn lại kiến thức theo khoảng cách thời gian tăng dần; phân tích tổng hợp của Cepeda và cộng sự (2006) xác nhận cách này cho kết quả ghi nhớ tốt hơn học dồn [22]. Hai cách cài đặt phổ biến là hộp Leitner (thẻ đúng lên hộp có chu kỳ dài hơn, sai về hộp đầu) và thuật toán SM-2 của SuperMemo (tính lại khoảng cách ôn cho từng thẻ sau mỗi lần ôn), được Anki dùng.

Các thuật toán này phù hợp với đơn vị kiến thức nhỏ, lặp lại được như thẻ từ vựng. Với quiz do gia sư giao, mỗi câu thường chỉ xuất hiện một lần và gia sư cần biết học sinh yếu ở *kỹ năng* nào hơn là ở *câu* nào. Vì vậy đề tài **không cài đặt SM-2** mà áp dụng tinh thần ôn tập ngắt quãng theo cách đơn giản hơn: câu làm sai được đưa vào **danh sách ôn tập**; hồ sơ kỹ năng ghi số câu đúng, sai và **thời điểm luyện gần nhất** của từng kỹ năng để gia sư và trợ lý AI ưu tiên kỹ năng yếu hoặc lâu chưa ôn khi soạn quiz mới. Lập lịch ôn tự động theo thuật toán được đưa vào hướng phát triển.

### 1.4.5. Mô hình ngôn ngữ lớn và kỹ thuật prompt

**Tổng quan.** Mô hình ngôn ngữ lớn (LLM) là mô hình học sâu huấn luyện trên lượng văn bản rất lớn để dự đoán token tiếp theo, hầu hết dựa trên kiến trúc Transformer với cơ chế tự chú ý (Vaswani và cộng sự, 2017) [23]. GPT-3 (Brown và cộng sự, 2020) cho thấy mô hình đủ lớn có thể làm tác vụ mới chỉ từ vài ví dụ trong câu lệnh [24]; tinh chỉnh theo chỉ dẫn và phản hồi của con người (RLHF) như InstructGPT [25] tạo nền cho các trợ lý ChatGPT, Claude, Gemini. Các mô hình này được dùng qua API và tính phí theo số token. Do được huấn luyện chủ yếu trên văn bản tiếng Anh, LLM tạo khá tốt câu hỏi ngữ pháp, từ vựng, đọc hiểu kèm lời giải bằng tiếng Việt.

**Kỹ thuật prompt và đầu ra có cấu trúc.** Đề tài dùng các kỹ thuật: **lời nhắc hệ thống** quy định vai trò và quy tắc (mỗi câu đúng bốn phương án, một đáp án đúng); **cung cấp ngữ cảnh** về khối lớp, mục tiêu, kỹ năng yếu và nội dung buổi học; **ví dụ mẫu** đúng định dạng; và **hội thoại nhiều lượt** để gia sư yêu cầu sửa từng phần ("đổi câu 3 khó hơn"). Đầu ra phải là JSON theo một lược đồ định trước, được ràng buộc ở ba mức: yêu cầu định dạng trong prompt; dùng chế độ JSON/structured output của nhà cung cấp; và **kiểm định lại ở ứng dụng** từng trường (đủ bốn phương án, đáp án thuộc A–D, bậc CEFR hợp lệ), báo lỗi theo từng câu.

**Hạn chế khi sinh nội dung giáo dục.** LLM có thể **ảo giác** (hallucination), tức sinh nội dung sai nhưng trình bày tự tin [26]; với quiz là đánh sai đáp án, có hai đáp án cùng đúng hoặc lời giải mâu thuẫn. Ngoài ra còn các hạn chế: gán độ khó CEFR thiếu chính xác, kết quả không tất định, định dạng không ổn định, rủi ro quyền riêng tư khi gửi dữ liệu ra ngoài, độ trễ và chi phí theo token. Vì vậy đề tài đặt bốn nguyên tắc: gia sư luôn duyệt trước khi giao; kiểm định đầu ra theo schema; ẩn danh dữ liệu gửi tới LLM; và đặt giới hạn thời gian chờ cho mỗi lần gọi. LLM là công cụ hỗ trợ gia sư, không thay thế gia sư.

## 1.5. Giải pháp xây dựng hệ thống

### 1.5.1. Kiến trúc monolithic, modular monolith và microservices

**Monolith** đóng gói toàn bộ ứng dụng thành một khối triển khai và một CSDL: đơn giản, các nghiệp vụ liên quan dễ nằm chung giao dịch, nhưng mã dễ phụ thuộc chéo khi lớn dần. **Microservices** chia ứng dụng thành nhiều dịch vụ nhỏ, mỗi dịch vụ có CSDL riêng và triển khai độc lập [27]; đổi lại phải giải quyết giao tiếp qua mạng, giao dịch phân tán và vận hành nhiều dịch vụ. Fowler khuyến nghị bắt đầu bằng monolith và chỉ tách khi ranh giới nghiệp vụ đã rõ ("Monolith First") [28]. **Modular Monolith** là phương án trung gian: một khối triển khai, một CSDL, nhưng mã chia thành mô-đun theo nghiệp vụ, mô-đun chỉ gọi nhau qua giao diện dịch vụ công khai, để ngỏ khả năng tách dịch vụ về sau.

*Bảng 1.6. So sánh ba kiểu kiến trúc*

| Tiêu chí | Monolith | Modular Monolith | Microservices |
| --- | --- | --- | --- |
| Đơn vị triển khai | Một | Một | Nhiều |
| Cơ sở dữ liệu | Một, dùng chung | Một, chia theo mô-đun | Mỗi dịch vụ một CSDL |
| Giao dịch nhiều nghiệp vụ | Cục bộ, đơn giản | Cục bộ, đơn giản | Phân tán, phức tạp |
| Ranh giới mã nguồn | Dễ bị phá vỡ | Rõ, có quy tắc | Rõ (tách tiến trình) |
| Chi phí vận hành | Thấp | Thấp | Cao |
| Phù hợp | Ứng dụng nhỏ | Ứng dụng vừa, nhóm nhỏ | Hệ thống lớn, nhiều nhóm |

Hệ thống chọn **Modular Monolith** cho Backend vì nhóm có ba người, quy mô là một trung tâm, và nhiều nghiệp vụ cần chung một giao dịch (ví dụ chọn gia sư đồng thời tạo lớp, tạo khoản phí, gửi thông báo). Riêng phần sinh quiz bằng LLM được tách thành một AI Service không lưu trạng thái. Lý do chọn và các phương án đã cân nhắc được trình bày dưới dạng bảng quyết định kiến trúc (ADR) ở Chương 3.

### 1.5.2. Các mẫu thiết kế được áp dụng

**Nhất quán dữ liệu giữa nhiều kho lưu trữ.** Dù chỉ có một CSDL nghiệp vụ, hệ thống vẫn ghi dữ liệu vào nhiều nơi: PostgreSQL, hệ thống nhắn tin Rocket.Chat và kho tệp MinIO. Trong một CSDL quan hệ, giao dịch ACID đảm bảo các thao tác hoặc cùng thành công, hoặc cùng bị hủy. Khó khăn xuất hiện khi một nghiệp vụ phải ghi vào hai hệ thống không chung giao dịch, gọi là **ghi kép** (dual write): ghi CSDL thành công nhưng gửi tin lỗi thì người dùng không được báo; gửi tin xong mà giao dịch bị rollback thì người dùng nhận thông báo về việc không xảy ra.

Có ba cách tiếp cận phổ biến:

- **Giao dịch hai pha (2PC):** đảm bảo nhất quán mạnh, nhưng yêu cầu mọi bên hỗ trợ giao thức; dịch vụ bên ngoài gọi qua REST thường không hỗ trợ.
- **Saga** (Garcia-Molina và Salem, 1987): chia giao dịch dài thành chuỗi giao dịch cục bộ, kèm thao tác bù trừ khi có lỗi [29]. Phù hợp khi nhiều dịch vụ cùng sở hữu dữ liệu nghiệp vụ.
- **Nhất quán sau cùng** (eventual consistency): chấp nhận các kho lệch nhau trong thời gian ngắn, có cơ chế đảm bảo khớp lại sau.

Kết hợp với nguyên tắc **nguồn sự thật duy nhất**, bài toán trở nên đơn giản hơn nhiều: chỉ một kho giữ dữ liệu nghiệp vụ, các kho khác giữ dữ liệu phụ và có thể đối soát lại.

**Transactional Outbox.** Mẫu này giải quyết ghi kép mà không cần giao dịch phân tán [30]. Trong cùng giao dịch cập nhật nghiệp vụ, ứng dụng ghi thêm một bản ghi "thông điệp cần gửi" vào bảng outbox của chính CSDL đó. Một tiến trình riêng đọc các bản ghi chưa gửi và gửi sang hệ thống đích: thành công thì đánh dấu đã gửi, lỗi thì hẹn thử lại (Hình 1.2). Tiến trình gửi có hai cách cài đặt:

- **Thăm dò định kỳ:** đơn giản, nhưng có độ trễ bằng chu kỳ thăm dò.
- **Đọc nhật ký giao dịch** bằng công cụ như Debezium: độ trễ thấp, nhưng phải thêm hạ tầng.

*Hình 1.2. Mẫu Transactional Outbox*

```mermaid
sequenceDiagram
    participant App as Ứng dụng
    participant DB as CSDL (nghiệp vụ + outbox)
    participant Relay as Tiến trình gửi
    participant Ext as Hệ thống đích
    App->>DB: BEGIN; cập nhật nghiệp vụ; INSERT outbox; COMMIT
    loop Theo chu kỳ
        Relay->>DB: Lấy bản ghi PENDING đến hạn
        Relay->>Ext: Gửi thông điệp
        alt Thành công
            Relay->>DB: Đánh dấu SENT
        else Lỗi
            Relay->>DB: Tăng số lần thử, hẹn lần sau
        end
    end
```

Outbox đảm bảo gửi **ít nhất một lần** (at-least-once): không mất thông điệp khi giao dịch đã commit. Tuy nhiên có thể gửi trùng nếu tiến trình lỗi sau khi gửi nhưng trước khi kịp đánh dấu. Vì vậy phía nhận nên xử lý lũy đẳng, hoặc hệ thống chấp nhận trùng lặp hiếm gặp như một hạn chế đã biết. Mẫu này thường đi kèm thử lại có giãn cách tăng dần (exponential backoff) và đối soát định kỳ. Cách áp dụng để đồng bộ PostgreSQL với Rocket.Chat được trình bày ở mục 3.3.

**Máy trạng thái và kiểm soát chéo.** Mỗi đối tượng có trạng thái (hồ sơ gia sư, lớp cần gia sư, lớp học, khoản phí, quiz) chỉ được đổi trạng thái qua một phương thức duy nhất. Phương thức này kiểm tra bước chuyển có hợp lệ không và ghi lịch sử thao tác, nhờ đó tránh việc trạng thái bị đổi rải rác ở nhiều nơi. Với nghiệp vụ tài chính, hệ thống áp dụng nguyên tắc kiểm soát nội bộ: người thu tiền và người xác nhận tiền phải là hai người khác nhau.

### 1.5.3. Nền tảng và công nghệ sử dụng

*Bảng 1.7. Công nghệ sử dụng trong hệ thống*

| Khối | Công nghệ | Vai trò và lý do lựa chọn |
| --- | --- | --- |
| Frontend | React 19, React Router 7, Vite, Tailwind CSS v4, Recharts | SPA phục vụ mọi cổng; tuyến bảo vệ theo vai trò; Vite khởi động và cập nhật nóng nhanh; Tailwind giúp giao diện đồng nhất, hỗ trợ sáng/tối; Recharts vẽ biểu đồ Elo và tài chính |
| Backend | Java 21, Spring Boot 3.2, Spring Security, Spring Data JPA, Flyway | Hỗ trợ sẵn giao dịch khai báo (`@Transactional`) và tác vụ định kỳ (`@Scheduled`); JWT, đăng nhập Google, phân quyền `@PreAuthorize`; khóa bi quan `SELECT ... FOR UPDATE`; Flyway quản lý phiên bản lược đồ, Hibernate chạy chế độ `validate` |
| AI Service | Python 3.11, FastAPI, Pydantic | Tận dụng hệ sinh thái AI; Pydantic kiểm định đầu ra LLM theo schema; hỗ trợ API tương thích OpenAI và Anthropic, đổi nhà cung cấp bằng biến môi trường |
| CSDL | PostgreSQL 16 | Giao dịch ACID, khóa mức hàng, chỉ mục một phần, khóa tư vấn; nguồn sự thật duy nhất |
| Lưu tệp | MinIO | Kho đối tượng tương thích S3; truy cập qua liên kết ký có hạn; dễ chuyển sang dịch vụ đám mây |
| Nhắn tin | Rocket.Chat 8.9 (MongoDB nội bộ), ứng dụng `pii-guard` | Chat mã nguồn mở tự triển khai, có REST API; MongoDB chỉ là CSDL nội bộ của Rocket.Chat, hệ thống không truy cập trực tiếp; `pii-guard` chặn số điện thoại, email trong tin nhắn |
| Triển khai | Docker Compose, GitHub Actions | Chạy toàn bộ hệ thống bằng một lệnh, môi trường ba thành viên giống nhau; CI biên dịch và chạy kiểm thử cho mỗi Pull Request |

## 1.6. Kết luận chương 1

Chương 1 đã giới thiệu bối cảnh nhu cầu học tiếng Anh và quy trình của một trung tâm gia sư, xác định bốn nhóm vấn đề: phụ thuộc vào nhân viên trung gian, dữ liệu phân tán, khó kiểm soát chất lượng và tài chính, mất kết nối sau khi chốt lớp. Từ đó, chương giới thiệu hệ thống EnglishPath cùng mục đích và phạm vi của hệ thống. Khảo sát các hệ thống tương tự cho thấy website trung tâm trong nước chưa số hóa nghiệp vụ, sàn gia sư trực tuyến chỉ phục vụ học online, còn ứng dụng tự học thiếu người thầy; chưa có nền tảng kết hợp cả vận hành và giảng dạy cho mô hình dạy tại nhà.

Chương cũng trình bày cơ sở lý thuyết của giải pháp: học tập thích ứng, phản hồi tức thì, CEFR, Elo, ôn tập ngắt quãng và LLM. Phần giải pháp xây dựng hệ thống gồm lựa chọn kiến trúc, các mẫu thiết kế như Transactional Outbox, và công nghệ sử dụng. Chương 2 sẽ phân tích và thiết kế chi tiết hệ thống.

---

## Tài liệu tham khảo của chương

*(Đánh số tạm theo chương; khi ghép quyển sẽ gộp vào danh mục Tài liệu tham khảo chung.)*

[1] EF Education First, *EF English Proficiency Index 2025*. https://www.ef.edu/about-us/press/articles/2025/ef-english-proficiency-index-2025-launched/

[2] VnExpress International, "Vietnam rises to 'moderate' level in English proficiency ranking", 11/2025. https://e.vnexpress.net/news/news/education/vietnam-rises-to-moderate-level-in-english-proficiency-ranking-4966751.html

[3] EF Education First, *EF EPI 2025 Fact Sheet: Vietnam*. https://www.ef.com/assetscdn/WIBIwq6RdJvcD9bc8RMd/cefcom-epi-site/fact-sheets/2025/ef-epi-fact-sheet-vietnam-english.pdf

[4] B. S. Bloom, "The 2 Sigma Problem: The Search for Methods of Group Instruction as Effective as One-to-One Tutoring", *Educational Researcher*, vol. 13, no. 6, pp. 4–16, 1984.

[5] Bộ Giáo dục và Đào tạo, *Thông tư 29/2024/TT-BGDĐT quy định về dạy thêm, học thêm*, 30/12/2024. https://luatvietnam.vn/tin-van-ban-moi/da-co-thong-tu-29-2024-tt-bgddt-quy-dinh-ve-day-them-hoc-them-tu-14-02-2025-186-100582-article.html

[6] Tài liệu đề xuất hệ thống quản lý trung tâm gia sư (Google Docs, công khai). https://docs.google.com/document/d/1PlKEFdisBIMk9r6LF-GVfQLBDc7tkTCRt7ku7JG-75U/export?format=pdf

[7] "Online language tutoring: our guide to the best (and worst) platforms in 2025". https://andromedajones.substack.com/p/online-language-tutoring-a-viable

[8] Pensight, "How much does Preply actually cost tutors"; "italki commission for teachers". https://pensight.com/post/how-much-does-preply-actually-cost-tutors-2026-commission-breakdown ; https://pensight.com/post/italki-commission-teachers

[9] TalkDrill, "Cambly vs Preply: Tutor Comparison (2026)". https://www.talkdrill.com/blog/compare/cambly-vs-preply/

[10] ITviec, "Antoree – Company profile". https://itviec.com/companies/antoree

[11] Báo Tuổi Trẻ, "Tuổi Trẻ Startup Award: Nhóm sinh viên đưa AI tìm gia sư, tạo bài tập và cá nhân hóa việc học", 10/2026. https://tuoitre.vn/gia-su.html

[12] IEEE Spectrum, "How Duolingo's AI Learns What You Need to Learn". https://spectrum.ieee.org/duolingo

[13] Duolingo Blog, "Learning how to help you learn: Introducing Birdbrain!". https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain

[14] V. J. Shute, D. Zapata-Rivera, "Adaptive educational systems", in *Adaptive Technologies for Training and Education*, Cambridge University Press, 2012.

[15] J. Hattie, H. Timperley, "The Power of Feedback", *Review of Educational Research*, vol. 77, no. 1, pp. 81–112, 2007.

[16] H. L. Roediger, J. D. Karpicke, "Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention", *Psychological Science*, vol. 17, no. 3, pp. 249–255, 2006.

[17] Council of Europe, *Common European Framework of Reference for Languages: Learning, Teaching, Assessment – Companion Volume*, 2020.

[18] A. E. Elo, *The Rating of Chessplayers, Past and Present*, Arco Publishing, 1978.

[19] R. Pelánek, "Applications of the Elo rating system in adaptive educational systems", *Computers & Education*, vol. 98, pp. 169–179, 2016.

[20] S. Klinkenberg, M. Straatemeier, H. L. J. van der Maas, "Computer adaptive practice of Maths ability using a new item response model for on the fly ability and difficulty estimation", *Computers & Education*, vol. 57, no. 2, pp. 1813–1824, 2011.

[21] H. Ebbinghaus, *Über das Gedächtnis* (Memory: A Contribution to Experimental Psychology), 1885.

[22] N. J. Cepeda, H. Pashler, E. Vul, J. T. Wixted, D. Rohrer, "Distributed practice in verbal recall tasks: A review and quantitative synthesis", *Psychological Bulletin*, vol. 132, no. 3, pp. 354–380, 2006.

[23] A. Vaswani et al., "Attention Is All You Need", *Advances in Neural Information Processing Systems (NeurIPS)*, 2017.

[24] T. Brown et al., "Language Models are Few-Shot Learners", *NeurIPS*, 2020.

[25] L. Ouyang et al., "Training language models to follow instructions with human feedback", *NeurIPS*, 2022.

[26] Z. Ji et al., "Survey of Hallucination in Natural Language Generation", *ACM Computing Surveys*, vol. 55, no. 12, 2023.

[27] J. Lewis, M. Fowler, "Microservices", 2014. https://martinfowler.com/articles/microservices.html

[28] M. Fowler, "MonolithFirst", 2015. https://martinfowler.com/bliki/MonolithFirst.html

[29] H. Garcia-Molina, K. Salem, "Sagas", *Proceedings of ACM SIGMOD*, pp. 249–259, 1987.

[30] C. Richardson, *Microservices Patterns*, Manning, 2018; "Pattern: Transactional outbox". https://microservices.io/patterns/data/transactional-outbox.html
