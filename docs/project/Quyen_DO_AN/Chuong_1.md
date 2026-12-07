# CHƯƠNG 1. GIỚI THIỆU HỆ THỐNG VÀ CƠ SỞ LÝ THUYẾT

Chương này giới thiệu bối cảnh, vấn đề và hệ thống EnglishPath; nêu mục đích, phạm vi của hệ thống; trình bày cơ sở lý thuyết về học tập, đánh giá người học và mô hình ngôn ngữ lớn; cuối cùng nêu các nền tảng, công nghệ sử dụng và lý do lựa chọn.

## 1.1. Giới thiệu hệ thống

### 1.1.1. Bối cảnh: nhu cầu học tiếng Anh và mô hình gia sư 1-1

Tiếng Anh có vai trò quan trọng trong quá trình học tập, thi cử và định hướng nghề nghiệp của học sinh. Đây là môn học xuyên suốt ở bậc phổ thông, đồng thời xuất hiện trong nhiều kỳ thi chuyển cấp, tốt nghiệp và tuyển sinh đại học. Vì vậy, nhu cầu học tiếng Anh của học sinh ngày càng được phụ huynh quan tâm.

Mô hình gia sư 1-1 đáp ứng tốt nhu cầu này nhờ cho phép gia sư điều chỉnh nội dung, phương pháp và tốc độ giảng dạy theo trình độ, mục tiêu của từng học sinh. Hình thức học này tạo điều kiện để học sinh được hướng dẫn sát với năng lực và những khó khăn riêng trong quá trình học tiếng Anh. Tuy nhiên, việc học tiếng Anh không chỉ phụ thuộc vào thời gian trên lớp mà còn cần được luyện tập thường xuyên và ôn lại kiến thức đã học. Trong quá trình tự học, học sinh có thể gặp khó khăn trong việc duy trì hứng thú, đánh giá sự tiến bộ và xác định nội dung cần ôn tập. Nếu không được ôn lại đúng thời điểm, những từ vựng, cấu trúc và kiến thức đã học có thể bị quên dần. Đây là cơ sở để đề tài nghiên cứu việc sử dụng điểm Elo nhằm ghi nhận kết quả và tạo thêm động lực luyện tập, đồng thời áp dụng cơ chế Spaced Repetition để hỗ trợ học sinh ôn lại nội dung theo lịch trình phù hợp.

### 1.1.2. Quy trình vận hành hiện tại của trung tâm gia sư

Nhóm đã tìm hiểu quy trình của trung tâm Gia sư Bảo Châu bằng cách đăng ký làm gia sư cho trung tâm và đóng vai phụ huynh để liên hệ tới trung tâm, kết hợp trao đổi thêm với các bạn đang làm gia sư tại các trung tâm khác như Bảo Bình, GreenGrown,... Mục này chỉ trình bày về Gia sư Bảo Châu. Nhóm nhận thấy trung tâm đã có website riêng để giới thiệu dịch vụ, đăng lớp mới và nhận đăng ký. Tuy vậy, website chủ yếu dùng để đăng tin. Các bước nghiệp vụ còn lại do nhân viên trung tâm (lễ tân) xử lý trực tiếp, qua các kênh hỗ trợ như điện thoại, Zalo, Facebook. Ở hầu hết các bước, nhân viên là người đứng giữa chuyển thông tin qua lại giữa phụ huynh và gia sư (Bảng 1.1).

*Bảng 1.1. Quy trình vận hành hiện tại của trung tâm gia sư được khảo sát*

| Bước | Nội dung | Vai trò của nhân viên trung tâm |
| --- | --- | --- |
| 1. Tiếp nhận hồ sơ gia sư | Gia sư đăng ký trên website, gửi thông tin cá nhân, bằng cấp, kinh nghiệm, học phí | Kiểm tra hồ sơ, liên hệ lại khi thiếu thông tin |
| 2. Phụ huynh tạo yêu cầu | Phụ huynh nêu môn, lớp, hình thức, khu vực, lịch, ngân sách | Gọi lại cho phụ huynh để chốt nhu cầu |
| 3. Ghép lớp | Trung tâm đăng lớp lên website, Facebook để gia sư ứng tuyển | Sàng lọc ứng viên, gửi danh sách cho phụ huynh chọn, báo kết quả cho gia sư, chuyển số điện thoại phụ huynh cho gia sư |
| 4. Dạy thử, chốt lớp | Gia sư dạy thử; thành công thì chốt lớp, không thì đổi gia sư | Hỏi kết quả từ hai bên; nếu không thành công thì tìm gia sư khác và lặp lại bước 3 |
| 5. Thu phí nhận lớp | Phí 25 - 50% học phí tháng đầu (tùy lớp) | Liên hệ gia sư nộp phí |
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
| Phụ huynh | Phụ huynh | Hồ sơ, theo dõi các yêu cầu tìm gia sư đã đăng, nhắn tin với gia sư, xem nhật ký buổi học của con |
| Gia sư | Gia sư | Hồ sơ, ứng tuyển lớp, lịch dạy, soạn quiz với trợ lý AI, nhật ký dạy học, nộp phí, nhắn tin |
| Học sinh | Học sinh | Lịch học, tài liệu, làm quiz, xem tiến độ học tập, ôn tập và nhật ký buổi học |
| Lễ tân | Lễ tân | Tiếp nhận yêu cầu, duyệt hồ sơ gia sư, ghép lớp, theo dõi trao đổi giữa phụ huynh và gia sư, theo dõi khoản phí nhận lớp, quản lý học sinh và gia sư |
| Kế toán | Kế toán | Xem khoản phí và giao dịch thanh toán, theo dõi, xử lý những giao dịch bất thường |
| Quản trị | Quản trị viên | Quyền của lễ tân và kế toán, quản lý nhân sự |

**Số hóa vận hành.**

- **Tập trung dữ liệu:** yêu cầu, hồ sơ gia sư, ứng tuyển, lớp học và khoản phí nằm trong một hệ thống.
- **Nhắn tin trong nền tảng:** phụ huynh và gia sư có thể trao đổi trực tiếp và gửi đề xuất lớp học trong cuộc trò chuyện, giảm việc nhân viên phải chuyển lời qua lại. Tin nhắn trên nền tảng được kiểm tra thông tin liên hệ như số điện thoại, email hoặc tài khoản mạng xã hội; các trường hợp vi phạm được ghi nhận để nhân viên phụ trách xử lý.
- **Báo cáo kết quả dạy thử trên hệ thống:** gia sư có thể gửi báo cáo kết quả dạy thử trực tiếp trên hệ thống; lễ tân có thể xem và tiếp tục xử lý dựa trên báo cáo đó, thay cho việc phải gọi điện báo lại.
- **Theo dõi trạng thái lớp:** gia sư, phụ huynh và lễ tân có thể theo dõi được trạng thái của lớp học, kể từ khi bắt đầu có yêu cầu cho tới khi lớp học kết thúc.
- **Xác nhận thanh toán phí nhận lớp tự động:** hệ thống tự động ghi nhận và xác nhận khoản phí nhận lớp khi thanh toán hợp lệ.

## 1.2. Yêu cầu hệ thống

### 1.2.1. Mục đích hệ thống

- Số hóa quy trình vận hành của trung tâm, từ khi phụ huynh có nhu cầu đến khi lớp học diễn ra: tiếp nhận yêu cầu, duyệt hồ sơ gia sư, ghép lớp, tổ chức dạy thử, báo cáo kết quả dạy thử, chốt lịch và thu phí nhận lớp; mọi thao tác quan trọng được ghi lịch sử.
- Minh bạch nghiệp vụ tài chính: thu phí nhận lớp qua mã QR của cổng thanh toán, tự ghi nhận khoản phí khi có thông báo giao dịch hợp lệ, tách riêng giao dịch bất thường để kế toán xử lý.
- Hỗ trợ gia sư soạn bài tập bằng AI.
- Hỗ trợ học sinh luyện tập qua quiz và nhận phản hồi sau mỗi câu trả lời; điểm Elo được sử dụng để ghi nhận kết quả luyện tập và tạo động lực, đồng thời hệ thống hỗ trợ ôn tập ngắt quãng bằng các thẻ ôn tập do học sinh lưu hoặc tự thêm.
- Cho phép gia sư ghi lại nội dung đã học, nhận xét, dặn dò và bài tập sau mỗi buổi học; phụ huynh có thể xem nhật ký để theo dõi quá trình học tập của con.

### 1.2.2. Phạm vi hệ thống

**Trong phạm vi:**

- Nền tảng Web cho một trung tâm gia sư (single-tenant) với các cổng ở Bảng 1.3.
- Luồng ghép lớp, dạy thử, chốt lịch, thu phí nhận lớp bằng mã QR qua cổng thanh toán PayOS, kèm xử lý giao dịch bất thường.
- Nhắn tin phụ huynh – gia sư, có đề xuất lớp học trong cuộc trò chuyện.
- Quiz trắc nghiệm A/B/C/D, hồ sơ kỹ năng, điểm Elo phục vụ trò chơi hóa, nhật ký buổi học và ôn tập ngắt quãng.
- Ôn tập ngắt quãng theo bộ thẻ, lịch ôn tiếp theo dựa trên mức tự đánh giá của học sinh.

**Ngoài phạm vi:**

- Thống kê doanh thu và xuất báo cáo Excel cho kế toán.
- Kế toán tổng hợp (sổ sách, thuế, lương gia sư, hóa đơn).
- Dạy học trực tuyến tích hợp (buổi học online dùng Zoom, Google Meet bên ngoài).
- Các dạng bài tập ngoài trắc nghiệm; ứng dụng di động riêng.

## 1.3. Cơ sở lý thuyết về học tập và đánh giá người học

### 1.3.1. Học tập thích ứng và phản hồi tức thì

**Học tập thích ứng** (adaptive learning) là cách tổ chức việc học trong đó nội dung, mức độ hoặc hoạt động tiếp theo được lựa chọn dựa trên trạng thái và nhu cầu của từng người học. Một hệ thống học tập thích ứng thường sử dụng hồ sơ người học, mô hình nội dung và cơ chế lựa chọn hoạt động phù hợp [2]. Trong phạm vi đề tài, hệ thống chưa tự động điều chỉnh toàn bộ lộ trình, độ khó và nhịp độ học. Thay vào đó, hệ thống triển khai một phần tư tưởng này thông qua việc lưu kết quả quiz, tổng hợp hồ sơ kỹ năng và CEFR, xác định các kỹ năng cần củng cố, sau đó hỗ trợ gia sư lựa chọn hoặc tạo quiz phù hợp. Gia sư vẫn là người kiểm tra, chỉnh sửa và quyết định nội dung giao cho học sinh.

**Phản hồi tức thì.** Theo Hattie và Timperley (2007), phản hồi có vai trò quan trọng trong học tập, đặc biệt khi giúp người học biết mình làm đúng hay sai, hiểu nguyên nhân và biết hướng cải thiện [3]. Vì vậy, trong hệ thống, học sinh nhận kết quả đúng/sai, đáp án và giải thích ngay sau khi trả lời từng câu hỏi; kết quả này đồng thời được dùng để cập nhật điểm Elo và hồ sơ kỹ năng. Bên cạnh đó, **hiệu ứng kiểm tra** (testing effect) cho thấy việc chủ động truy hồi kiến thức thông qua các bài kiểm tra có thể hỗ trợ ghi nhớ lâu dài hơn so với chỉ đọc lại tài liệu trong cùng khoảng thời gian [4]. Đây là cơ sở lý luận cho việc sử dụng quiz như một hình thức luyện tập và củng cố kiến thức trong hệ thống.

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

Trong đề tài, câu hỏi được gắn bậc CEFR để gia sư và LLM có chung cách nói về độ khó ("10 câu ngữ pháp mức B1" rõ hơn "10 câu trung bình"), và bậc CEFR được quy đổi thành độ khó dạng số làm đầu vào cho công thức Elo; câu không gắn bậc (ví dụ câu nhập từ nguồn ngoài thiếu thông tin này) nhận một độ khó mặc định trong cấu hình.

### 1.3.3. Hệ thống xếp hạng Elo trong giáo dục

Hệ thống Elo do Arpad Elo đề xuất để xếp hạng kỳ thủ cờ vua, được FIDE áp dụng từ năm 1970 [6]. Với người chơi A có điểm $R_A$ gặp đối thủ có điểm $R_B$, xác suất kỳ vọng A thắng và điểm mới của A là:

$$E_A = \frac{1}{1 + 10^{(R_B - R_A)/400}}, \qquad R'_A = R_A + K \cdot (S_A - E_A)$$

trong đó $S_A$ là kết quả thực tế (1 thắng, 0 thua) và $K$ là hệ số điều chỉnh. Chênh lệch 400 điểm tương ứng tỉ lệ thắng kỳ vọng khoảng 10:1.

Khi áp dụng vào học tập, mỗi lần trả lời được xem là một "ván đấu" giữa học sinh (điểm năng lực) và câu hỏi (điểm độ khó): đúng câu khó thì tăng nhiều, sai câu dễ thì giảm nhiều. Pelánek (2016) tổng hợp nhiều hệ thống học tập thích ứng dùng Elo và kết luận Elo cho độ chính xác dự đoán gần với các mô hình phức tạp hơn như IRT, trong khi đơn giản hơn và cập nhật được ngay sau mỗi câu trả lời [7]. Ví dụ thực tế là Math Garden (Hà Lan) [8] và Birdbrain của Duolingo [9].

Trong EnglishPath, Elo được sử dụng như một cơ chế trò chơi hóa nhằm ghi nhận kết quả luyện tập và tạo động lực cho học sinh. Mỗi học sinh được gán một mức điểm Elo, còn mỗi câu hỏi có một mức độ khó được quy đổi từ cấp độ CEFR. Sau mỗi câu trả lời, hệ thống đối chiếu kết quả thực tế với kết quả kỳ vọng dựa trên hai mức điểm này, sau đó cập nhật điểm Elo của học sinh. Điểm số mới được hiển thị trong kết quả quiz để học sinh theo dõi sự thay đổi sau mỗi lần luyện tập.

### 1.3.4. Ôn tập ngắt quãng với câu hỏi được lưu

Ebbinghaus (1885) là người đầu tiên đo **đường cong quên**: lượng kiến thức nhớ được giảm nhanh trong vài ngày đầu rồi chậm dần, và mỗi lần ôn đúng lúc làm tốc độ quên giảm xuống [10]. **Ôn tập ngắt quãng** (spaced repetition) ôn lại kiến thức theo khoảng cách thời gian tăng dần; phân tích tổng hợp của Cepeda và cộng sự (2006) xác nhận cách này cho kết quả ghi nhớ tốt hơn học dồn [11]. Hai cách cài đặt phổ biến là hộp Leitner (thẻ đúng lên hộp có chu kỳ dài hơn, sai về hộp đầu) và thuật toán SM-2 của SuperMemo (tính lại khoảng cách ôn cho từng thẻ sau mỗi lần ôn), được Anki dùng.

Các thuật toán này phù hợp với đơn vị kiến thức nhỏ, lặp lại được như thẻ từ vựng. Đề tài áp dụng ôn tập ngắt quãng ở mức thẻ ôn: trong quá trình làm quiz hoặc xem lại kết quả, học sinh chủ động nhấn nút lưu những câu hỏi muốn ôn tập để tạo thành thẻ ôn. Sau mỗi lần ôn, học sinh tự đánh giá mức độ nhớ theo bốn mức *Lại*, *Khó*, *Tốt*, *Dễ*. Hệ thống sử dụng thuật toán SM-2 để tính toán khoảng thời gian đến lần ôn tiếp theo dựa trên lịch sử ôn tập và mức độ ghi nhớ của từng thẻ, nhờ đó khoảng cách ôn có thể tăng dần khi học sinh ghi nhớ tốt.

### 1.3.5. Mô hình ngôn ngữ lớn 

**Tổng quan.** Mô hình ngôn ngữ lớn (LLM) là mô hình học sâu huấn luyện trên lượng văn bản rất lớn để dự đoán token tiếp theo, hầu hết dựa trên kiến trúc Transformer với cơ chế tự chú ý (Vaswani và cộng sự, 2017) [12]. GPT-3 (Brown và cộng sự, 2020) cho thấy mô hình đủ lớn có thể làm tác vụ mới chỉ từ vài ví dụ trong câu lệnh [13]; tinh chỉnh theo chỉ dẫn và phản hồi của con người (RLHF) như InstructGPT [14] tạo nền cho các trợ lý ChatGPT, Claude, Gemini. Các mô hình này được dùng qua API và tính phí theo số token.

**Hạn chế khi sinh nội dung giáo dục.** LLM có thể **ảo giác** (hallucination), tức sinh nội dung sai nhưng trình bày tự tin [15]; với quiz là đánh sai đáp án, có hai đáp án cùng đúng hoặc lời giải mâu thuẫn. Ngoài ra còn các hạn chế: gán độ khó CEFR có thể thiếu chính xác, kết quả không tất định, định dạng không ổn định. Vì vậy đề tài đặt ra nguyên tắc: gia sư luôn duyệt và kiểm tra chất lượng câu hỏi, đáp án do LLM sinh ra trước khi giao bài tập cho học sinh; LLM là công cụ hỗ trợ gia sư, không thay thế gia sư.

## 1.4. Nền tảng và công nghệ sử dụng

Hệ thống EnglishPath gồm nhiều khối cùng làm việc: giao diện Web, máy chủ nghiệp vụ, dịch vụ AI, cơ sở dữ liệu, kho lưu tệp và hạ tầng nhắn tin. Các công nghệ nhóm sử dụng cho từng khối được tổng hợp ở Bảng 1.5, sau đó là lý do lựa chọn.

*Bảng 1.5. Công nghệ sử dụng trong hệ thống và lý do lựa chọn*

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
