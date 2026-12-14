# CHƯƠNG 1. GIỚI THIỆU HỆ THỐNG VÀ CƠ SỞ LÝ THUYẾT

Chương này giới thiệu bối cảnh, vấn đề và hệ thống EnglishPath; nêu mục đích, phạm vi của hệ thống; trình bày cơ sở lý thuyết về học tập, đánh giá người học và mô hình ngôn ngữ lớn; cuối cùng nêu các nền tảng, công nghệ sử dụng và lý do lựa chọn.

## 1.1. Giới thiệu hệ thống

### 1.1.1. Bối cảnh: nhu cầu học tiếng Anh và mô hình gia sư 1-1

Tiếng Anh có vai trò quan trọng trong quá trình học tập, thi cử và định hướng nghề nghiệp của học sinh. Đây là môn học xuyên suốt ở bậc phổ thông, đồng thời xuất hiện trong nhiều kỳ thi chuyển cấp, tốt nghiệp và tuyển sinh đại học. Vì vậy, nhu cầu học tiếng Anh của học sinh ngày càng được phụ huynh quan tâm.

Mô hình gia sư 1-1 đáp ứng tốt nhu cầu này nhờ cho phép gia sư điều chỉnh nội dung, phương pháp và tốc độ giảng dạy theo trình độ, mục tiêu của từng học sinh. Hình thức học này tạo điều kiện để học sinh được hướng dẫn sát với năng lực và những khó khăn riêng trong quá trình học tiếng Anh. Tuy nhiên, việc học tiếng Anh không chỉ phụ thuộc vào thời gian trên lớp mà còn cần được luyện tập thường xuyên và ôn lại kiến thức đã học. Trong quá trình tự học, học sinh có thể gặp khó khăn trong việc duy trì hứng thú, đánh giá sự tiến bộ và xác định nội dung cần ôn tập. Nếu không được ôn lại đúng thời điểm, những từ vựng, cấu trúc và kiến thức đã học có thể bị quên dần. Đây là cơ sở để đề tài nghiên cứu việc sử dụng điểm Elo nhằm ghi nhận kết quả và tạo thêm động lực luyện tập, đồng thời áp dụng cơ chế Spaced Repetition để hỗ trợ học sinh ôn lại nội dung theo lịch trình phù hợp.

### 1.1.2. Quy trình vận hành hiện tại của trung tâm gia sư

Nhóm đã tìm hiểu quy trình của trung tâm Gia sư Bảo Châu bằng cách đăng ký làm gia sư cho trung tâm và đóng vai phụ huynh để liên hệ tới trung tâm, kết hợp trao đổi thêm với các bạn đang làm gia sư tại các trung tâm khác như Bảo Bình, GreenGrown,... Mục này chỉ trình bày về Gia sư Bảo Châu. Nhóm nhận thấy trung tâm đã có website riêng để giới thiệu dịch vụ, đăng lớp mới và nhận đăng ký. Tuy vậy, website chủ yếu dùng để đăng tin. Các bước nghiệp vụ còn lại do nhân viên trung tâm (nhân viên hỗ trợ) xử lý trực tiếp, qua các kênh hỗ trợ như điện thoại, Zalo, Facebook. Ở hầu hết các bước, nhân viên là người đứng giữa chuyển thông tin qua lại giữa phụ huynh và gia sư (Bảng 1.1).

*Bảng 1.1. Quy trình vận hành hiện tại của trung tâm gia sư được khảo sát*

| Bước | Nội dung | Vai trò của nhân viên trung tâm |
| --- | --- | --- |
| 1. Tiếp nhận hồ sơ gia sư | Gia sư đăng ký trên website, gửi thông tin cá nhân, bằng cấp, kinh nghiệm, học phí | Kiểm tra hồ sơ, liên hệ lại khi thiếu thông tin |
| 2. Phụ huynh tạo yêu cầu | Phụ huynh nêu môn, lớp, hình thức, khu vực, lịch, ngân sách | Gọi lại cho phụ huynh để chốt nhu cầu |
| 3. Ghép lớp | Trung tâm đăng lớp lên website, Facebook để gia sư ứng tuyển | Sàng lọc ứng viên, gửi danh sách cho phụ huynh chọn, báo kết quả cho gia sư, chuyển số điện thoại phụ huynh cho gia sư |
| 4. Dạy thử, chốt lớp | Gia sư dạy thử; thành công thì chốt lớp, không thì đổi gia sư | Hỏi kết quả từ hai bên; nếu không thành công thì tìm gia sư khác và lặp lại bước 3 |
| 5. Thu phí nhận lớp | Phí 25% học phí tháng đầu với lớp 1 tháng, 50% với lớp thông thường (30% đối khu vực TP.HCM, Đà Nẵng, Khánh Hòa) | Liên hệ gia sư nộp phí |
| 6. Theo dõi | Phụ huynh phản hồi chất lượng giảng dạy | Tiếp nhận phản hồi và chuyển cho gia sư |

### 1.1.3. Vấn đề cần giải quyết

Từ bối cảnh trên, nhóm xác định các vấn đề chính mà mô hình trung tâm gia sư và người học đang gặp phải (Bảng 1.2).

*Bảng 1.2. Các vấn đề cần giải quyết*

| Nhóm vấn đề | Biểu hiện | Hệ quả |
| --- | --- | --- |
| Phụ thuộc vào nhân viên trung gian | Trung tâm phải tiếp nhận nhu cầu, lựa chọn gia sư, truyền đạt thông tin, điều phối dạy thử và cập nhật kết quả giữa phụ huynh với gia sư | Khi số lượng yêu cầu và lớp học tăng, nhân viên phải xử lý nhiều lượt liên hệ cho từng lớp, làm tăng thời gian phản hồi và nguy cơ sai lệch thông tin |
| Chưa phát huy đầy đủ giá trị dịch vụ sau khi hình thành lớp học | Sau khi kết nối thành công, trung tâm chủ yếu hoàn thành vai trò ghép lớp. Gia sư vẫn phải tự chuẩn bị bài tập, giao bài và ghi nhận nội dung giảng dạy, trong khi học sinh có thể thiếu động lực luyện tập, khó nhận biết sự tiến bộ và khó xác định nội dung cần ôn lại | Trung tâm và gia sư chưa có nhiều cơ sở để thể hiện sự đồng hành, chất lượng dịch vụ và kết quả học tập một cách rõ ràng; khó tạo sự khác biệt, xây dựng niềm tin, thu hút và duy trì khách hàng |

Một nhóm vấn đề liên quan đến hoạt động vận hành, nhóm còn lại liên quan đến giá trị dịch vụ và trải nghiệm học tập. Vì vậy, hệ thống cần giảm sự phụ thuộc vào nhân viên trung gian bằng cách cung cấp không gian để phụ huynh và gia sư trao đổi, thống nhất thông tin và hình thành lớp học. Đồng thời, hệ thống hỗ trợ gia sư chuẩn bị nội dung luyện tập, giúp học sinh duy trì động lực và ôn lại kiến thức theo lịch trình phù hợp, cũng như giúp phụ huynh theo dõi quá trình học tập của con. Qua đó, trung tâm và gia sư có thể cung cấp dịch vụ chuyên nghiệp hơn, thể hiện rõ sự đồng hành và kết quả học tập, góp phần xây dựng uy tín, tăng mức độ tin tưởng của phụ huynh và tạo cơ sở để thu hút, duy trì khách hàng.

### 1.1.4. Giới thiệu hệ thống EnglishPath

Để giải quyết các vấn đề trên, nhóm xây dựng **EnglishPath**, nền tảng Web phục vụ một trung tâm gia sư tiếng Anh 1-1, gồm các cổng ở Bảng 1.3.

*Bảng 1.3. Các cổng của hệ thống EnglishPath*

| Cổng | Người dùng | Chức năng chính |
| --- | --- | --- |
| Công khai | Khách | Xem website, tìm gia sư, gửi yêu cầu tư vấn, đăng ký làm gia sư |
| Phụ huynh | Phụ huynh | Theo dõi các yêu cầu tìm gia sư đã đăng, nhắn tin với gia sư, xác nhận hợp đồng lớp học, đóng học phí lớp online, xem tiến độ và nhật ký buổi học của con |
| Gia sư | Gia sư | Nộp hồ sơ, ứng tuyển lớp, nhắn tin và lập hợp đồng lớp học, lịch dạy, soạn quiz với trợ lý AI, nhật ký dạy học, nộp phí nhận lớp |
| Học sinh | Học sinh | Lịch học, tài liệu, làm quiz, xem tiến độ học tập, ôn tập và nhật ký buổi học |
| Nhân viên hỗ trợ | Nhân viên hỗ trợ | Tiếp nhận yêu cầu, duyệt hồ sơ gia sư, ghép lớp và đăng lớp, theo dõi trao đổi giữa phụ huynh và gia sư, theo dõi khoản phí nhận lớp, lập đơn khiếu nại |
| Kế toán | Kế toán | Xem và xuất danh sách khoản phí, giao dịch thanh toán, xác minh và xử lý giao dịch thanh toán bất thường, trả tiền cho gia sư, hoàn tiền cho phụ huynh |
| Quản trị | Quản trị viên | Quyền của nhân viên hỗ trợ và kế toán, quản lý nhân sự, sửa chính sách hợp đồng, theo dõi thống kê |

**Số hóa vận hành.**

- **Tập trung dữ liệu:** yêu cầu, hồ sơ gia sư, ứng tuyển, lớp học và khoản phí nằm trong một hệ thống.
- **Nhắn tin trong nền tảng:** phụ huynh và gia sư có thể trao đổi trực tiếp, gia sư lập hợp đồng lớp học ngay trong cuộc trò chuyện để phụ huynh xác nhận, giảm việc nhân viên phải chuyển lời qua lại. Tin nhắn trên nền tảng được kiểm tra thông tin liên hệ như số điện thoại, email hoặc tài khoản mạng xã hội; các trường hợp vi phạm được ghi nhận để nhân viên phụ trách xử lý.
- **Báo cáo kết quả dạy thử trên hệ thống:** gia sư có thể gửi báo cáo kết quả dạy thử trực tiếp trên hệ thống; nhân viên hỗ trợ có thể xem và tiếp tục xử lý dựa trên báo cáo đó, thay cho việc phải gọi điện báo lại.
- **Theo dõi trạng thái lớp:** gia sư, phụ huynh và nhân viên hỗ trợ có thể theo dõi được trạng thái của lớp học, kể từ khi bắt đầu có yêu cầu cho tới khi lớp học kết thúc.
- **Xác nhận thanh toán tự động:** hệ thống tự động ghi nhận và xác nhận khoản phí nhận lớp của gia sư và phụ huynh khi thanh toán hợp lệ.
- **Xử lý khiếu nại và giao dịch bất thường trên hệ thống:** đơn khiếu nại hủy lớp, ghép lại và đơn hoàn tiền do chuyển sai được lập và theo dõi đến khi chuyển tiền xong. Với khiếu nại, nhân viên hỗ trợ giải quyết đơn, hệ thống tính tiền, kế toán chuyển khoản kèm biên lai.

## 1.2. Yêu cầu hệ thống

### 1.2.1. Mục đích hệ thống

- Số hóa quy trình vận hành của trung tâm, từ khi phụ huynh có nhu cầu đến khi lớp học diễn ra: tiếp nhận yêu cầu, duyệt hồ sơ gia sư, ghép lớp, lập hợp đồng lớp học, tổ chức dạy thử, báo cáo kết quả dạy thử, thu phí nhận lớp và học phí; mọi thao tác quan trọng được ghi lịch sử.
- Minh bạch nghiệp vụ tài chính: thu phí nhận lớp và học phí qua mã QR của cổng thanh toán, tự ghi nhận khoản phí khi có thông báo giao dịch hợp lệ, tách riêng giao dịch thanh toán lệch để kế toán xử lý; các khoản hoàn tiền từ khiếu nại và giao dịch bất thường có minh chứng chuyển khoản.
- Hỗ trợ gia sư soạn bài tập bằng AI.
- Hỗ trợ học sinh luyện tập qua quiz và nhận phản hồi sau mỗi câu trả lời; điểm Elo được sử dụng để ghi nhận kết quả luyện tập và tạo động lực, đồng thời hệ thống hỗ trợ ôn tập ngắt quãng các câu học sinh làm sai hoặc chủ động lưu.
- Cho phép gia sư ghi lại nội dung đã học, nhận xét, dặn dò và bài tập sau mỗi buổi học; phụ huynh có thể xem nhật ký để theo dõi quá trình học tập của con.

### 1.2.2. Phạm vi hệ thống

**Trong phạm vi:**

- Nền tảng Web cho một trung tâm gia sư (single-tenant) với các cổng ở Bảng 1.3.
- Luồng ghép lớp, dạy thử, chốt lịch, thu phí nhận lớp và học phí lớp online bằng mã QR qua cổng thanh toán PayOS, kèm xử lý giao dịch thanh toán lệch.
- Nhắn tin phụ huynh – gia sư; hợp đồng lớp học do gia sư hoặc nhân viên hỗ trợ lập.
- Khiếu nại hủy lớp hoặc ghép lại gia sư trong thời gian học thử và tháng đầu, tính và chuyển các khoản tiền phát sinh.
- Đơn giao dịch bất thường: nhân viên hỗ trợ lập, kế toán xác minh và hoàn tiền.
- Xuất danh sách thanh toán, gia sư, học sinh ra Excel; thống kê hợp đồng lớp học.
- Quiz trắc nghiệm A/B/C/D, hồ sơ kỹ năng, điểm Elo phục vụ trò chơi hóa, nhật ký buổi học.
- Ôn tập ngắt quãng theo SM-2: câu sai tự vào bộ thẻ, lịch ôn do hệ thống tính từ kết quả và thời gian trả lời.

**Ngoài phạm vi:**

- Kế toán tổng hợp (sổ sách, thuế, lương gia sư, hóa đơn); riêng các khoản chuyển phát sinh từ khiếu nại và đơn giao dịch bất thường thuộc phạm vi.
- Dạy học trực tuyến tích hợp (buổi học online dùng Zoom, Google Meet bên ngoài).
- Các dạng bài tập ngoài trắc nghiệm; ứng dụng di động riêng.

## 1.3. Cơ sở lý thuyết về học tập và đánh giá người học

### 1.3.1. Học tập thích ứng và phản hồi tức thì

**Học tập thích ứng** (adaptive learning) là cách tổ chức việc học trong đó nội dung, mức độ hoặc hoạt động tiếp theo được lựa chọn dựa trên trạng thái và nhu cầu của từng người học. Một hệ thống học tập thích ứng thường sử dụng hồ sơ người học, mô hình nội dung và cơ chế lựa chọn hoạt động phù hợp [2]. Trong phạm vi đề tài, hệ thống chưa tự động điều chỉnh toàn bộ lộ trình, độ khó và nhịp độ học. Thay vào đó, hệ thống triển khai một phần tư tưởng này thông qua việc lưu kết quả quiz, tổng hợp hồ sơ kỹ năng và CEFR, xác định các kỹ năng cần củng cố, sau đó hỗ trợ gia sư lựa chọn hoặc tạo quiz phù hợp. Gia sư vẫn là người kiểm tra, chỉnh sửa và quyết định nội dung giao cho học sinh.

**Phản hồi tức thì.** Theo Hattie và Timperley (2007), phản hồi có vai trò quan trọng trong học tập, đặc biệt khi giúp người học biết mình làm đúng hay sai, hiểu nguyên nhân và biết hướng cải thiện [3]. Vì vậy, trong hệ thống, học sinh nhận kết quả đúng/sai, đáp án và giải thích (nếu có) ngay sau khi trả lời từng câu hỏi; kết quả này được dùng cho hồ sơ kỹ năng, và ở lần làm đầu tiên của quiz còn dùng để cập nhật điểm Elo. Bên cạnh đó, **hiệu ứng kiểm tra** (testing effect) cho thấy việc chủ động truy hồi kiến thức thông qua các bài kiểm tra có thể hỗ trợ ghi nhớ lâu dài hơn so với chỉ đọc lại tài liệu trong cùng khoảng thời gian [4]. Đây là cơ sở lý luận cho việc sử dụng quiz như một hình thức luyện tập và củng cố kiến thức trong hệ thống.

### 1.3.2. Khung tham chiếu trình độ CEFR

**CEFR** (Common European Framework of Reference for Languages) là khung tham chiếu năng lực ngôn ngữ do Hội đồng châu Âu công bố năm 2001, cập nhật bằng bản Companion Volume năm 2020 [5]. CEFR gồm sáu bậc, tương ứng với Khung 6 bậc của Việt Nam (Bảng 1.4).

*Bảng 1.4. Các bậc trình độ theo CEFR*

| Nhóm | Bậc | Mô tả ngắn | Khung 6 bậc VN |
| --- | --- | --- | --- |
| Cơ bản | A1 | Hiểu và dùng cụm từ quen thuộc hằng ngày | Bậc 1 |
| | A2 | Giao tiếp trong tình huống đơn giản, quen thuộc | Bậc 2 |
| Độc lập | B1 | Xử lý phần lớn tình huống học tập, đi lại; viết đoạn đơn giản | Bậc 3 |
| | B2 | Hiểu ý chính văn bản phức tạp; giao tiếp trôi chảy | Bậc 4 |
| Thành thạo | C1 | Dùng ngôn ngữ linh hoạt cho học thuật, công việc | Bậc 5 |
| | C2 | Hiểu gần như mọi thứ; diễn đạt chính xác, tinh tế | Bậc 6 |

Trong đề tài, câu hỏi được gắn bậc CEFR để gia sư và LLM có chung cách nói về độ khó ("10 câu ngữ pháp mức B1" rõ hơn "10 câu trung bình"), và bậc CEFR được quy đổi thành độ khó dạng số làm đầu vào cho công thức Elo. Câu hỏi nào cũng phải gắn bậc CEFR thì mới lưu được.

### 1.3.3. Hệ thống xếp hạng Elo trong giáo dục

Hệ thống Elo do Arpad Elo đề xuất để xếp hạng kỳ thủ cờ vua, được FIDE áp dụng từ năm 1970 [6]. Với người chơi A có điểm $R_A$ gặp đối thủ có điểm $R_B$, xác suất kỳ vọng A thắng và điểm mới của A là:

$$E_A = \frac{1}{1 + 10^{(R_B - R_A)/400}}, \qquad R'_A = R_A + K \cdot (S_A - E_A)$$

trong đó $S_A$ là kết quả thực tế (1 thắng, 0 thua) và $K$ là hệ số điều chỉnh. Chênh lệch 400 điểm tương ứng tỉ lệ thắng kỳ vọng khoảng 10:1.

Khi áp dụng vào học tập, mỗi lần trả lời được xem là một "ván đấu" giữa học sinh (điểm năng lực) và câu hỏi (điểm độ khó): đúng câu khó thì tăng nhiều, sai câu dễ thì giảm nhiều. Pelánek (2016) tổng hợp nhiều hệ thống học tập thích ứng dùng Elo và kết luận Elo cho độ chính xác dự đoán gần với các mô hình phức tạp hơn như IRT, trong khi đơn giản hơn và cập nhật được ngay sau mỗi câu trả lời [7]. Ví dụ thực tế là Math Garden (Hà Lan) [8] và Birdbrain của Duolingo [9].

Trong EnglishPath, Elo được sử dụng như một cơ chế trò chơi hóa nhằm ghi nhận kết quả luyện tập và tạo động lực cho học sinh. Mỗi học sinh được gán một mức điểm Elo, còn mỗi câu hỏi có một mức độ khó được quy đổi từ cấp độ CEFR. Sau mỗi câu trả lời ở lần làm đầu tiên của quiz, hệ thống đối chiếu kết quả thực tế với kết quả kỳ vọng dựa trên hai mức điểm này, sau đó cập nhật điểm Elo của học sinh. Điểm số mới được hiển thị trong kết quả quiz để học sinh theo dõi sự thay đổi sau mỗi lần luyện tập.

### 1.3.4. Ôn tập ngắt quãng và ôn tập dựa trên câu sai

Ebbinghaus (1885) là người đầu tiên đo **đường cong quên**: lượng kiến thức nhớ được giảm nhanh trong vài ngày đầu rồi chậm dần, và mỗi lần ôn đúng lúc làm tốc độ quên giảm xuống [10]. **Ôn tập ngắt quãng** (spaced repetition) ôn lại kiến thức theo khoảng cách thời gian tăng dần; phân tích tổng hợp của Cepeda và cộng sự (2006) xác nhận cách này cho kết quả ghi nhớ tốt hơn học dồn [11]. Hai cách cài đặt phổ biến là hộp Leitner (thẻ đúng lên hộp có chu kỳ dài hơn, sai về hộp đầu) và thuật toán SM-2 của SuperMemo (tính lại khoảng cách ôn cho từng thẻ sau mỗi lần ôn), được Anki dùng.

Các thuật toán này phù hợp với đơn vị kiến thức nhỏ, lặp lại được như thẻ từ vựng. Đề tài áp dụng ôn tập ngắt quãng ở mức thẻ ôn. Câu hỏi học sinh làm sai trong quiz được tự động đưa vào bộ thẻ ôn mặc định; câu làm đúng (có thể do đoán) chỉ thành thẻ khi học sinh chủ động lưu, và học sinh có thể bỏ thẻ khỏi danh sách ôn.

Khi ôn, học sinh chỉ chọn đáp án A/B/C/D, không tự đánh giá mức nhớ. SM-2 cần một điểm chất lượng $q$ từ 0 đến 5 cho mỗi lần ôn, nên hệ thống tự suy ra $q$ từ kết quả và thời gian trả lời (Bảng 1.5). Cách làm này tránh việc học sinh đánh giá chủ quan hoặc bỏ qua bước tự đánh giá.

*Bảng 1.5. Quy đổi kết quả trả lời thành điểm chất lượng trong SM-2*

| Kết quả | Thời gian trả lời | Điểm $q$ |
| --- | --- | --- |
| Đúng | dưới 3 giây | 5 |
| Đúng | từ 3 đến 8 giây, hoặc không đo được | 4 |
| Đúng | trên 8 giây | 3 |
| Sai | dưới 3 giây (đoán nhanh) | 1 |
| Sai | từ 3 giây trở lên | 2 |

Với $q \geq 3$, hai lần đúng đầu tiên hẹn ôn lại sau 1 ngày và 3 ngày; từ lần thứ ba, khoảng cách mới bằng khoảng cách cũ nhân với hệ số dễ $EF$, tối đa 60 ngày. Hệ số dễ khởi đầu bằng 2,5 và được cập nhật theo công thức của SM-2:

$$EF' = EF + 0{,}1 - (5 - q)\,(0{,}08 + (5 - q) \cdot 0{,}02), \qquad EF' \geq 1{,}3$$

Hệ số dễ chỉ được cập nhật khi khoảng cách ôn trước đó từ 1 ngày trở lên, để việc trả lời lại ngay sau khi sai không làm thẻ bị coi là dễ hơn.

Với $q < 3$, thẻ được coi là đã quên: hệ thống đưa thẻ về bước đầu, giữ nguyên hệ số dễ và cho đến hạn ôn ngay. Câu đã có thẻ mà học sinh làm sai lại trong một quiz mới cũng được xử lý như vậy. Hạn ôn được tính tròn đến 00:00 theo giờ Việt Nam của ngày đến hạn.

### 1.3.5. Mô hình ngôn ngữ lớn 

**Tổng quan.** Mô hình ngôn ngữ lớn (LLM) là mô hình học sâu huấn luyện trên lượng văn bản rất lớn để dự đoán token tiếp theo, hầu hết dựa trên kiến trúc Transformer với cơ chế tự chú ý (Vaswani và cộng sự, 2017) [12]. GPT-3 (Brown và cộng sự, 2020) cho thấy mô hình đủ lớn có thể làm tác vụ mới chỉ từ vài ví dụ trong câu lệnh [13]; InstructGPT cho thấy việc tinh chỉnh theo chỉ dẫn và phản hồi của con người (RLHF) giúp mô hình làm theo yêu cầu của người dùng tốt hơn [14]. Các mô hình này được dùng qua API và tính phí theo số token.

**Hạn chế khi sinh nội dung giáo dục.** LLM có thể **ảo giác** (hallucination), tức sinh nội dung sai nhưng trình bày tự tin [15]; với quiz là đánh sai đáp án, có hai đáp án cùng đúng hoặc lời giải mâu thuẫn. Ngoài ra còn các hạn chế: gán độ khó CEFR có thể thiếu chính xác, kết quả không tất định, định dạng không ổn định. Vì vậy đề tài đặt ra nguyên tắc: gia sư luôn duyệt và kiểm tra chất lượng câu hỏi, đáp án do LLM sinh ra trước khi giao bài tập cho học sinh; LLM là công cụ hỗ trợ gia sư, không thay thế gia sư.

## 1.4. Nền tảng và công nghệ sử dụng

Hệ thống EnglishPath gồm nhiều khối cùng làm việc: giao diện Web, máy chủ nghiệp vụ, dịch vụ AI, cơ sở dữ liệu, kho lưu tệp và hạ tầng nhắn tin. Các công nghệ nhóm sử dụng cho từng khối được tổng hợp ở Bảng 1.6, sau đó là lý do lựa chọn.

*Bảng 1.6. Công nghệ sử dụng trong hệ thống và lý do lựa chọn*

| Khối | Công nghệ | Vai trò và lý do lựa chọn |
| --- | --- | --- |
| Frontend | React 19, React Router 7, Vite, Tailwind CSS v4 | SPA phục vụ mọi cổng; tuyến bảo vệ theo vai trò; Vite khởi động và cập nhật nóng nhanh; Tailwind giúp giao diện đồng nhất, hỗ trợ sáng/tối |
| Backend | Java 21, Spring Boot 3.2, Spring Security, Spring Data JPA, Flyway | Hỗ trợ sẵn giao dịch khai báo (`@Transactional`) và tác vụ định kỳ (`@Scheduled`); JWT, đăng nhập Google, phân quyền `@PreAuthorize`; khóa bi quan `SELECT ... FOR UPDATE`; Flyway quản lý phiên bản lược đồ, Hibernate chạy chế độ `validate` |
| AI Service | Python 3.11, FastAPI, Pydantic | Tận dụng hệ sinh thái AI; Pydantic kiểm định đầu ra LLM theo schema; hỗ trợ API tương thích OpenAI và Anthropic, đổi nhà cung cấp bằng biến môi trường |
| CSDL | PostgreSQL 16 | Giao dịch ACID, khóa mức hàng, chỉ mục một phần, khóa tư vấn; nguồn sự thật duy nhất |
| Lưu tệp | MinIO | Kho đối tượng tương thích S3; tệp riêng tư truy cập qua liên kết ký có hạn; dễ chuyển sang dịch vụ đám mây |
| Nhắn tin | Rocket.Chat 8.9 (MongoDB nội bộ), ứng dụng `pii-guard` | Chat mã nguồn mở tự triển khai, có REST API; MongoDB chỉ là CSDL nội bộ của Rocket.Chat, hệ thống không truy cập trực tiếp; `pii-guard` phát hiện số điện thoại, email trong tin nhắn và báo về Backend |
| Triển khai | Docker Compose, GitHub Actions | Docker Compose khởi chạy các dịch vụ hạ tầng (PostgreSQL, MinIO, Rocket.Chat cùng MongoDB, NATS) và AI Service, giúp môi trường ba thành viên giống nhau; Backend và Frontend hiện chạy trực tiếp trên máy phát triển. GitHub Actions hiện chỉ chạy kiểm tra cho Frontend; các bước kiểm tra Backend và AI Service đã viết nhưng đang tắt |

Nhóm là sinh viên, chỉ có ba thành viên và thời gian làm đồ án có hạn, nên việc chọn công nghệ không dựa trên một cuộc so sánh kỹ lưỡng nhiều phương án. Nhóm ưu tiên những công nghệ phổ biến, miễn phí, có nhiều tài liệu và ví dụ để tự học khi gặp lỗi, và chạy được trên máy cá nhân. Lý do cụ thể cho từng khối như sau:

- **Backend dùng Java và Spring Boot.** Đây là framework phổ biến, tài liệu nhiều và đã có sẵn các phần nhóm cần như đăng nhập, phân quyền theo vai trò, giao dịch với cơ sở dữ liệu và tác vụ chạy định kỳ, nên nhóm không phải tự viết lại. Backend được chia thành các module trong cùng một ứng dụng (modular monolith) thay vì nhiều dịch vụ riêng (microservices), vì với ba người thì một ứng dụng duy nhất dễ viết, dễ chạy và dễ sửa lỗi hơn.
- **AI Service viết riêng bằng Python và FastAPI.** Các thư viện làm việc với LLM chủ yếu có sẵn và được hướng dẫn nhiều bằng Python. Tách riêng khỏi Backend giúp nhóm đổi nhà cung cấp LLM hoặc sửa prompt mà không phải sửa Backend. Pydantic giúp kiểm tra đầu ra của LLM có đúng định dạng hay không, vì LLM đôi khi trả về nội dung sai cấu trúc.
- **PostgreSQL làm cơ sở dữ liệu.** Đây là cơ sở dữ liệu quan hệ miễn phí, phổ biến. Hệ thống có dữ liệu tiền và lớp học nên cần giao dịch đảm bảo hoặc lưu đủ hoặc không lưu gì, và PostgreSQL đáp ứng được điều này. Phiên bản cấu trúc bảng được quản lý bằng Flyway để các thành viên luôn dùng cùng một cấu trúc dữ liệu.
- **Frontend dùng React, Vite và Tailwind.** Hệ thống có nhiều cổng nhưng nhiều thành phần giao diện dùng chung, và React cho phép viết một lần dùng lại nhiều nơi. Vite chạy và tải lại trang nhanh khi sửa code. Tailwind giúp nhóm làm giao diện nhanh, đồng nhất giữa các trang và có chế độ sáng, tối.
- **Nhắn tin dùng Rocket.Chat.** Tự viết một hệ thống chat gồm kết nối thời gian thực, lưu lịch sử, thông báo tin mới sẽ tốn nhiều thời gian hơn khả năng của nhóm. Rocket.Chat là mã nguồn mở, tự cài được và có API, nên nhóm chỉ cần tích hợp và viết thêm phần kiểm tra số điện thoại, email trong tin nhắn.
- **MinIO để lưu tệp.** Tài liệu và ảnh không nên lưu thẳng trong cơ sở dữ liệu. MinIO chạy được trên máy cá nhân và dùng giao thức giống dịch vụ lưu trữ S3 của đám mây, nên sau này muốn chuyển sang đám mây thì ít phải sửa code.
- **Docker Compose và GitHub Actions.** Hệ thống cần chạy cùng lúc nhiều dịch vụ (cơ sở dữ liệu, kho tệp, chat...). Docker Compose giúp ba thành viên khởi động đúng cùng một môi trường chỉ bằng một lệnh, đỡ mất thời gian cài từng thứ. GitHub Actions dùng để chạy kiểm tra tự động khi đẩy code lên GitHub, vì nhóm vốn đã quản lý code trên GitHub.
- **Dịch vụ bên ngoài.** Nhóm dùng PayOS vì cần thu phí nhận lớp bằng mã QR và hệ thống nhận được thông báo giao dịch, thay cho việc kiểm tra thủ công; tự xây cổng thanh toán là không khả thi với một đồ án. Nhà cung cấp LLM là dịch vụ trả phí theo lượt gọi, vì chạy mô hình lớn trên máy của nhóm không đủ cấu hình.

## 1.5. Kết luận chương 1

Chương 1 đã giới thiệu bối cảnh nhu cầu học tiếng Anh và quy trình của một trung tâm gia sư, xác định hai nhóm vấn đề: phụ thuộc vào nhân viên trung gian, và chưa phát huy đầy đủ giá trị dịch vụ sau khi hình thành lớp học. Từ đó, chương giới thiệu hệ thống EnglishPath cùng mục đích và phạm vi của hệ thống.

Chương cũng trình bày cơ sở lý thuyết của giải pháp: học tập thích ứng, phản hồi tức thì, CEFR, Elo, ôn tập ngắt quãng và LLM. Tiếp đó, chương nêu các nền tảng, công nghệ được sử dụng và lý do lựa chọn. Chương 2 sẽ phân tích và thiết kế chi tiết hệ thống.

---

## Tài liệu tham khảo của chương

[1] B. S. Bloom, "The 2 Sigma Problem: The Search for Methods of Group Instruction as Effective as One-to-One Tutoring", *Educational Researcher*, vol. 13, no. 6, pp. 4–16, 1984.

[2] V. J. Shute, D. Zapata-Rivera, "Adaptive educational systems", in *Adaptive Technologies for Training and Education*, Cambridge University Press, 2012.

[3] J. Hattie, H. Timperley, "The Power of Feedback", *Review of Educational Research*, vol. 77, no. 1, pp. 81–112, 2007.

[4] H. L. Roediger, J. D. Karpicke, "Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention", *Psychological Science*, vol. 17, no. 3, pp. 249–255, 2006.

[5] Council of Europe, *Common European Framework of Reference for Languages: Learning, Teaching, Assessment – Companion Volume*, 2020.

[6] A. E. Elo, *The Rating of Chessplayers, Past and Present*, Arco Publishing, 1978.

[7] R. Pelánek, "Applications of the Elo rating system in adaptive educational systems", *Computers & Education*, vol. 98, pp. 169–179, 2016.

[8] S. Klinkenberg, M. Straatemeier, H. L. J. van der Maas, "Computer adaptive practice of Maths ability using a new item response model for on the fly ability and difficulty estimation", *Computers & Education*, vol. 57, no. 2, pp. 1813–1824, 2011.

[9] IEEE Spectrum, "How Duolingo's AI Learns What You Need to Learn". https://spectrum.ieee.org/duolingo

[10] H. Ebbinghaus, *Über das Gedächtnis* (Memory: A Contribution to Experimental Psychology), 1885.

[11] N. J. Cepeda, H. Pashler, E. Vul, J. T. Wixted, D. Rohrer, "Distributed practice in verbal recall tasks: A review and quantitative synthesis", *Psychological Bulletin*, vol. 132, no. 3, pp. 354–380, 2006.

[12] A. Vaswani et al., "Attention Is All You Need", *Advances in Neural Information Processing Systems (NeurIPS)*, 2017.

[13] T. Brown et al., "Language Models are Few-Shot Learners", *NeurIPS*, 2020.

[14] L. Ouyang et al., "Training language models to follow instructions with human feedback", *NeurIPS*, 2022.

[15] Z. Ji et al., "Survey of Hallucination in Natural Language Generation", *ACM Computing Surveys*, vol. 55, no. 12, 2023.
