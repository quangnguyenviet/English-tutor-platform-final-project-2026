# CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

## 2.1. Yêu cầu chi tiết hệ thống

### 2.1.1. Mô tả hệ thống

EnglishPath là nền tảng Web phục vụ một trung tâm gia sư tiếng Anh 1-1. Hệ thống gồm hai mảng nghiệp vụ dùng chung một nguồn dữ liệu:

- **Vận hành:** quản lý hồ sơ gia sư, tiếp nhận nhu cầu của phụ huynh, ghép lớp, dạy thử, chốt lịch học, thu phí nhận lớp và theo dõi trạng thái từng lớp.
- **Giảng dạy:** quản lý bài giảng, tài liệu và nhật ký buổi học; soạn và giao quiz có trợ lý AI; cập nhật điểm Elo theo kỹ năng; ôn tập bằng thẻ ôn.

Người dùng truy cập hệ thống bằng trình duyệt. Giao diện Web gọi API của Backend; Backend xử lý nghiệp vụ, phân quyền và lưu dữ liệu. Dịch vụ AI được tách riêng, chỉ sinh nội dung quiz theo yêu cầu của Backend. Dữ liệu nghiệp vụ lưu trong PostgreSQL, tệp lưu trong MinIO, nội dung tin nhắn do Rocket.Chat đảm nhận. Bên ngoài, hệ thống kết nối với Google để đăng nhập, PayOS để thanh toán và dịch vụ mô hình ngôn ngữ lớn để sinh câu hỏi. Kiến trúc và lý do lựa chọn các thành phần này được trình bày ở Chương 3.

### 2.1.2. Xác định tác nhân

Hệ thống có bảy tác nhân (Bảng 2.1). Trừ Khách, mỗi tác nhân tương ứng với một vai trò tài khoản dùng để phân quyền.

*Bảng 2.1. Các tác nhân của hệ thống*

| STT | Tác nhân | Cách truy cập | Trách nhiệm chính trong hệ thống |
| --- | --- | --- | --- |
| 1 | Khách | Không đăng nhập | Xem trang giới thiệu, tìm và xem hồ sơ gia sư, gửi yêu cầu tư vấn, đăng ký làm gia sư |
| 2 | Phụ huynh | Đăng nhập bằng Google | Hoàn thiện hồ sơ, đăng tin tìm gia sư, nhắn tin với gia sư, đồng ý hoặc từ chối đề xuất lớp học |
| 3 | Gia sư | Tài khoản gia sư | Thiết lập hồ sơ, ứng tuyển lớp, gửi đề xuất, dạy thử và chốt lịch, quản lý bài giảng và nhật ký, soạn quiz, thanh toán phí nhận lớp |
| 4 | Học sinh | Tài khoản được tạo khi có lớp | Xem lịch học, bài giảng và tài liệu, làm quiz, xem điểm Elo, ôn tập |
| 5 | Lễ tân | Tài khoản nhân sự | Duyệt hồ sơ gia sư, tạo và duyệt đơn lớp cần gia sư, ghép lớp, xử lý dạy thử thất bại, giám sát hội thoại |
| 6 | Kế toán | Tài khoản nhân sự | Theo dõi khoản phí nhận lớp, xử lý giao dịch thanh toán bất thường |
| 7 | Quản trị viên | Tài khoản nhân sự | Thực hiện các nghiệp vụ của Lễ tân và Kế toán, quản lý nhân sự, cấu hình tỷ lệ phí |

### 2.1.3. Quy trình nghiệp vụ tổng thể

Quy trình tổng thể đi từ lúc gia sư và phụ huynh tham gia hệ thống đến khi lớp học được giảng dạy chính thức, gồm năm giai đoạn (Bảng 2.2).

*Bảng 2.2. Các giai đoạn của quy trình nghiệp vụ tổng thể*

| Giai đoạn | Nội dung | Tác nhân | Kết quả |
| --- | --- | --- | --- |
| 1. Chuẩn bị nguồn gia sư | Gia sư đăng ký, hoàn thiện hồ sơ và gửi duyệt; Lễ tân duyệt hoặc từ chối | Gia sư, Lễ tân | Hồ sơ được duyệt, gia sư được nhận lớp |
| 2. Ghép phụ huynh với gia sư | Theo một trong ba cách trình bày bên dưới | Phụ huynh, Gia sư, Lễ tân | Lớp dạy thử và khoản phí nhận lớp chưa thanh toán |
| 3. Dạy thử và chốt lớp | Gia sư thiết lập lịch dạy thử, dạy và báo cáo kết quả | Gia sư, Phụ huynh, Lễ tân | Lớp chính thức, hoặc dạy thử thất bại |
| 4. Giảng dạy | Chốt lịch cố định, quản lý bài giảng và nhật ký, giao quiz, ôn tập | Gia sư, Học sinh | Dữ liệu học tập và điểm Elo theo kỹ năng |
| 5. Thu phí nhận lớp | Gia sư quét mã QR; hệ thống ghi nhận theo thông báo của PayOS | Gia sư, Kế toán | Khoản phí đã thanh toán, hoặc giao dịch cần xử lý |

**Ba cách ghép lớp ở giai đoạn 2:**

- **Phụ huynh đăng tin.** Phụ huynh đăng nhập và điền thông tin lớp cần gia sư. Lễ tân gọi điện xác nhận lại với phụ huynh rồi mới đăng lớp. Gia sư ứng tuyển; phụ huynh chọn ứng viên để nhắn tin. Gia sư gửi đề xuất lớp học, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Phụ huynh nhắn tin trực tiếp.** Phụ huynh chọn một gia sư trong danh sách và nhắn tin. Hai bên trao đổi, gia sư gửi đề xuất, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Qua Lễ tân.** Phụ huynh liên hệ trực tiếp trung tâm, Lễ tân tạo đơn và đăng lớp. Gia sư ứng tuyển, Lễ tân trao đổi với hai bên rồi chọn gia sư.

Trong khi trao đổi trên nền tảng, số điện thoại của phụ huynh chỉ hiển thị cho gia sư sau khi đề xuất được đồng ý; tin nhắn chứa thông tin liên hệ không được chuyển đến bên kia.

### 2.1.4. Yêu cầu phi chức năng

Các yêu cầu phi chức năng và cách thiết kế đáp ứng được tổng hợp ở Bảng 2.3.

*Bảng 2.3. Yêu cầu phi chức năng*

| Mã | Nhóm | Yêu cầu | Cách đáp ứng trong thiết kế |
| --- | --- | --- | --- |
| NFR-01 | Xác thực | Chỉ người dùng hợp lệ truy cập được chức năng riêng; phiên đăng nhập có thời hạn và thu hồi được | Token JWT hạn 1 giờ, làm mới trong 10 giờ; đăng xuất đưa token vào danh sách thu hồi; mật khẩu băm bằng BCrypt; phụ huynh đăng nhập qua Google |
| NFR-02 | Phân quyền | Mỗi vai trò chỉ thực hiện được nghiệp vụ của mình | Phân quyền theo vai trò ở Backend; tài khoản không còn hoạt động bị chặn; nhân sự phải đổi mật khẩu ở lần đăng nhập đầu |
| NFR-03 | Bảo vệ thông tin liên hệ | Không lộ số điện thoại, email qua kênh nhắn tin trước khi hai bên thỏa thuận | Quét nội dung trước khi gửi, ẩn số điện thoại phụ huynh đến khi đề xuất được đồng ý; giới hạn 10 tin mỗi phút, 2000 ký tự mỗi tin |
| NFR-04 | Toàn vẹn thanh toán | Một thông báo giao dịch không được ghi nhận hai lần; giao dịch sai lệch không tự đóng khoản phí | Kiểm tra chữ ký webhook, khóa lũy đẳng, tách giao dịch thiếu tiền hoặc không khớp để Kế toán xử lý |
| NFR-05 | Độ tin cậy | Lỗi của dịch vụ phụ không làm hỏng nghiệp vụ đã ghi nhận | Tin hệ thống gửi qua bảng outbox có thử lại và đối soát định kỳ |
| NFR-06 | Truy vết | Thao tác nghiệp vụ quan trọng phải tra cứu lại được | Ghi bảng `audit_logs`; lịch sử sự kiện giao dịch thanh toán chỉ thêm, không sửa |
| NFR-07 | Dễ sử dụng | Giao diện tiếng Việt, dùng được trên máy tính | Giao diện dễ nhìn, có chế độ sáng và tối |
| NFR-08 | Bảo trì | Thay đổi được từng phần và kiểm soát được phiên bản lược đồ dữ liệu | Backend tổ chức theo module nghiệp vụ; lược đồ quản lý bằng Flyway |
| NFR-09 | Triển khai | Dựng được môi trường chạy lặp lại được | Các dịch vụ hạ tầng và dịch vụ AI khai báo bằng Docker Compose |

## 2.2. Biểu đồ use case

### 2.2.1. Biểu đồ use case tổng quát

Hình 2.1 thể hiện các tác nhân và nhóm chức năng chính của hệ thống. Tác nhân *Thành viên* là tác nhân tổng quát của mọi người dùng có tài khoản; *Nhân viên* tổng quát cho Lễ tân và Kế toán; Quản trị viên kế thừa quyền của cả Lễ tân và Kế toán.

![Biểu đồ use case tổng quát](<Chương 2/Mục_2.2/UC_Diagram/UC tong quan - EnglishPath.png>)

*Hình 2.1. Biểu đồ use case tổng quát*

Bảng 2.4 mô tả chi tiết các chức năng theo từng đối tượng.

*Bảng 2.4. Mô tả các chức năng của hệ thống*

| STT | Đối tượng | Tên chức năng | Mô tả |
| --- | --- | --- | --- |
| 1 | Thành viên | Đăng nhập | Xác thực người dùng và mở cổng theo vai trò |
| 2 | Thành viên | Đổi mật khẩu | Thay mật khẩu của tài khoản đang đăng nhập |
| 3 | Khách | Đăng ký làm gia sư | Tạo tài khoản gia sư để bắt đầu hoàn thiện hồ sơ |
| 4 | Khách, Phụ huynh | Tìm kiếm và xem hồ sơ gia sư | Tra cứu gia sư đang hoạt động và xem thông tin chi tiết |
| 5 | Khách, Phụ huynh | Gửi yêu cầu tư vấn | Để lại họ tên, số điện thoại để trung tâm liên hệ tư vấn tìm gia sư |
| 6 | Phụ huynh | Đăng tin tìm gia sư | Nhập nhu cầu học của con để trung tâm duyệt và đăng |
| 7 | Phụ huynh | Phản hồi đề xuất lớp học | Đồng ý hoặc từ chối đề xuất do gia sư gửi |
| 8 | Phụ huynh, Gia sư | Nhắn tin trao đổi lớp học | Trao đổi trên nền tảng về nhu cầu, học phí, lịch học |
| 9 | Gia sư | Thiết lập hồ sơ gia sư | Khai thông tin, bằng cấp, học phí và gửi duyệt |
| 10 | Gia sư | Ứng tuyển lớp cần gia sư | Xem các lớp đang tuyển, gửi hoặc hủy đơn ứng tuyển |
| 11 | Gia sư | Gửi đề xuất lớp học | Đề xuất học sinh, lịch học, học phí cho phụ huynh |
| 12 | Gia sư | Thanh toán phí nhận lớp | Xem khoản phí và thanh toán bằng mã QR |
| 13 | Gia sư | Quản lý lịch dạy và dạy thử | Thiết lập ca dạy thử, báo cáo kết quả, chốt lịch cố định |
| 14 | Gia sư | Quản lý bài giảng và nhật ký buổi học | Quản lý bài giảng, tài liệu và ghi nội dung đã dạy |
| 15 | Gia sư | Soạn và giao quiz | Soạn quiz thủ công, nhập từ JSON hoặc có trợ lý AI, rồi giao cho học sinh |
| 16 | Học sinh | Xem lịch học và bài giảng | Xem lịch, bài giảng, tài liệu của lớp |
| 17 | Học sinh | Làm quiz | Trả lời câu hỏi, nộp bài và xem kết quả |
| 18 | Học sinh | Ôn tập ngắt quãng câu sai | Ôn lại thẻ tạo từ câu sai hoặc tự thêm |
| 19 | Nhân viên | Theo dõi khoản phí nhận lớp | Tra cứu trạng thái các khoản phí |
| 20 | Lễ tân | Quản lý lớp cần gia sư | Tạo, duyệt, đăng, hủy lớp và chọn gia sư |
| 21 | Lễ tân | Duyệt và quản lý hồ sơ gia sư | Duyệt hoặc từ chối hồ sơ, quản lý trạng thái gia sư |
| 22 | Lễ tân | Xử lý dạy thử thất bại | Thực hiện lựa chọn ghép lại hoặc hủy của phụ huynh |
| 23 | Lễ tân | Giám sát hội thoại | Xem, nhận phụ trách và nhắn tin trong phòng chat |
| 24 | Kế toán | Xử lý giao dịch PayOS bất thường | Đối chiếu và gắn thủ công giao dịch không khớp |
| 25 | Quản trị viên | Quản lý nhân sự | Thêm nhân sự, thay đổi trạng thái tài khoản |
| 26 | Quản trị viên | Cấu hình tỷ lệ phí nhận lớp | Thiết lập tỷ lệ phí theo loại lớp |

Các mục 2.2.2 đến 2.2.9 trình bày tám use case đặc trưng. Mỗi mục gồm biểu đồ use case phân rã, mô tả biểu đồ và kịch bản.

### 2.2.2. UC-01: Đăng tin tìm gia sư và duyệt tin

![UC-01](<Chương 2/Mục_2.2/UC_Diagram/UC01 - Dang tin tim gia su va duyet tin.png>)

*Hình 2.2. Biểu đồ use case UC-01: Đăng tin tìm gia sư và duyệt tin*

Biểu đồ có hai tác nhân là Phụ huynh và Lễ tân. *Đăng tin tìm gia sư* bao gồm (include) đăng nhập và kiểm tra số điện thoại phụ huynh; phụ huynh cũng có thể chỉ để lại yêu cầu tư vấn. Từ *Xem tin của tôi*, phụ huynh có thể mở rộng (extend) sang xem danh sách ứng viên hoặc hủy, đóng tin. Từ *Xem tin đăng chờ duyệt*, Lễ tân có thể sửa thông tin, duyệt tin hoặc hủy tin kèm lý do; hủy tin luôn kèm thông báo kết quả cho phụ huynh.

*Bảng 2.5. Kịch bản UC-01*

| Mã UC | UC-01 |
| --- | --- |
| **Tên UC** | Đăng tin tìm gia sư và duyệt tin |
| **Actor** | Phụ huynh, Lễ tân hoặc Quản trị viên. |
| **Mô tả** | Phụ huynh đăng tin tìm gia sư tiếng Anh cho con. Trung tâm kiểm tra và đăng tin để gia sư xem và ứng tuyển. |
| **Tiền điều kiện** | • Phụ huynh đã đăng nhập bằng Google hoặc số điện thoại.<br>• Phụ huynh đang ở trang **Tin của tôi**.<br>• Lễ tân hoặc Quản trị viên đã đăng nhập để duyệt tin. |
| **Hậu điều kiện** | • Tin xuất hiện trong **Tin của tôi** của phụ huynh.<br>• Tin có một Lễ tân phụ trách; chỉ người này và Quản trị viên được thao tác trên tin.<br>• Tin được duyệt có trạng thái **Đang nhận ứng tuyển** và gia sư xem được.<br>• Phụ huynh nhận thông báo lớp đã được duyệt. |
| **Kịch bản chính** | 1. Phụ huynh chọn **Đăng tin mới**.<br>2. Hệ thống kiểm tra phụ huynh đã có số điện thoại và hiển thị form nhập gồm 4 bước.<br>3. Phụ huynh nhập lần lượt: thông tin con (họ tên, khối lớp, mục đích học), yêu cầu gia sư (số buổi mỗi tuần), lớp học (hình thức, học phí mỗi buổi) và địa điểm (tỉnh/thành, phường/xã, địa chỉ), sau đó chọn **Gửi tin**.<br>4. Hệ thống kiểm tra thông tin, lưu tin ở trạng thái **Chờ duyệt**, phân công một Lễ tân phụ trách và thông báo cho Lễ tân đó.<br>5. Lễ tân phụ trách gọi điện cho phụ huynh để xác nhận thông tin lớp.<br>6. Lễ tân mở tin ở mục **Chờ xử lý** và chọn **Đăng lớp**.<br>7. Hệ thống hiển thị form thông tin của tin để kiểm tra.<br>8. Lễ tân bổ sung hoặc chỉnh sửa thông tin và chọn **Lưu và đăng lớp**.<br>9. Hệ thống kiểm tra thông tin bắt buộc, chuyển tin sang **Đang nhận ứng tuyển** và thông báo cho phụ huynh. |
| **Kịch bản thay thế** | **A1. Phụ huynh chưa có số điện thoại**<br>1. Hệ thống hiển thị yêu cầu cập nhật số điện thoại ngay trong cửa sổ đang mở.<br>2. Phụ huynh nhập và lưu số điện thoại.<br>3. Hệ thống hiển thị form đăng tin để tiếp tục.<br>**A2. Phụ huynh đã có hồ sơ con**<br>1. Phụ huynh chọn con trong danh sách ở bước đầu.<br>2. Hệ thống lấy họ tên và khối lớp theo hồ sơ.<br>**A3. Trung tâm không duyệt tin**<br>1. Lễ tân chọn **Hủy lớp**, nhập lý do và xác nhận.<br>2. Hệ thống chuyển tin sang **Đã hủy**; phụ huynh xem được lý do trong **Tin của tôi**.<br>**A4. Phụ huynh hủy, đóng hoặc xóa tin**<br>1. Phụ huynh chọn **Hủy tin** (đang chờ duyệt), **Đóng tin** (đang nhận ứng tuyển) hoặc **Xóa tin** (chờ duyệt hoặc đã hủy).<br>2. Hệ thống yêu cầu xác nhận.<br>3. Phụ huynh xác nhận.<br>4. Hệ thống đóng hoặc xóa tin khỏi danh sách và thông báo cho gia sư đang chờ kết quả, nếu có.<br>**A5. Lễ tân không phụ trách xem tin**<br>1. Lễ tân không phụ trách mở tin đã đăng.<br>2. Hệ thống chỉ cho xem, không cho thao tác và không hiển thị đoạn chat. Tin chờ duyệt không hiển thị với người này.<br>**A6. Đổi Lễ tân phụ trách tin**<br>1. Quản trị viên chọn **Đổi lễ tân** trên tin và chọn người mới.<br>2. Hệ thống chuyển tin và mọi đoạn chat của tin cho người mới.<br>**A7. Phụ huynh để lại yêu cầu tư vấn**<br>1. Người cần tìm gia sư để lại họ tên và số điện thoại, không điền form đăng tin.<br>2. Hệ thống tạo đơn tư vấn ở trạng thái chờ xử lý.<br>3. Lễ tân gọi điện tư vấn, bổ sung thông tin rồi đăng lớp. |
| **Ngoại lệ** | **E1. Thông tin thiếu hoặc không hợp lệ**<br>1. Hệ thống báo lỗi ngay tại bước đang nhập, ví dụ học phí dưới 10.000₫ hoặc học tại nhà chưa có địa chỉ.<br>2. Phụ huynh sửa và tiếp tục.<br>**E2. Mục đích học hoặc mô tả có thông tin liên hệ**<br>1. Hệ thống không nhận tin nếu có số điện thoại, email hoặc liên kết mạng xã hội.<br>2. Phụ huynh xóa thông tin đó và gửi lại.<br>**E3. Tin chưa đủ thông tin để đăng**<br>1. Hệ thống không đăng tin khi thiếu học sinh, yêu cầu lớp, hình thức học hoặc học phí.<br>2. Lễ tân bổ sung rồi đăng lại. |

### 2.2.3. UC-02: Ứng tuyển và chọn gia sư

![UC-02](<Chương 2/Mục_2.2/UC_Diagram/UC02 - Ung tuyen va chon gia su.png>)

*Hình 2.3. Biểu đồ use case UC-02: Ứng tuyển và chọn gia sư*

Gia sư xem các lớp cần gia sư, ứng tuyển và theo dõi các lớp đã ứng tuyển. *Ứng tuyển lớp* bao gồm việc kiểm tra lớp còn nhận ứng tuyển; hủy ứng tuyển là chức năng mở rộng. Phụ huynh xem danh sách ứng tuyển, từ đó xem hồ sơ hoặc nhắn tin với từng gia sư, và có thể hủy lớp cần gia sư.

*Bảng 2.6. Kịch bản UC-02*

| Mã UC | UC-02 |
| --- | --- |
| **Tên UC** | Ứng tuyển và chọn gia sư |
| **Actor** | Gia sư, Phụ huynh, Lễ tân hoặc Quản trị viên. |
| **Mô tả** | Gia sư ứng tuyển vào tin đang tuyển. Phụ huynh xem ứng viên, chọn gia sư quan tâm và bắt đầu trò chuyện. |
| **Tiền điều kiện** | • Tin đang nhận ứng tuyển và đã có Lễ tân phụ trách.<br>• Gia sư đã đăng nhập, hồ sơ đang hoạt động.<br>• Gia sư đang bật **Đang mở nhận lớp**.<br>• Phụ huynh là chủ của tin. |
| **Hậu điều kiện** | • Đơn ứng tuyển được ghi nhận.<br>• Cuộc trò chuyện giữa Phụ huynh và Gia sư được chọn đã mở.<br>• Lễ tân phụ trách tin được gán vào cuộc trò chuyện. |
| **Kịch bản chính** | 1. Gia sư mở danh sách lớp đang tuyển và chọn một lớp.<br>2. Hệ thống hiển thị chi tiết lớp.<br>3. Gia sư chọn **Ứng tuyển nhận lớp**, nhập lời nhắn (không bắt buộc) và chọn **Xác nhận gửi đơn**.<br>4. Hệ thống ghi nhận đơn ở trạng thái **Chờ duyệt** và thông báo cho Phụ huynh và Lễ tân phụ trách.<br>5. Phụ huynh mở tin của mình và chọn **Xem ứng viên**.<br>6. Hệ thống hiển thị danh sách ứng viên kèm hồ sơ và lời nhắn.<br>7. Phụ huynh chọn một gia sư và chọn **Nhắn tin**.<br>8. Hệ thống mở cuộc trò chuyện và gán Lễ tân phụ trách tin vào đó. |
| **Kịch bản thay thế** | **A1. Gia sư hủy đơn ứng tuyển**<br>1. Gia sư chọn **Hủy đơn ứng tuyển** khi tin chưa chọn gia sư và xác nhận.<br>2. Hệ thống gỡ gia sư khỏi danh sách ứng viên.<br>**A2. Trung tâm chọn gia sư**<br>1. Lễ tân phụ trách chọn **Danh sách ứng tuyển** của tin.<br>2. Hệ thống hiển thị các gia sư đã ứng tuyển.<br>3. Lễ tân chọn **Chọn gia sư** và xác nhận.<br>4. Hệ thống tạo lớp học thử, tạo tài khoản học sinh nếu chưa có và thông báo cho các gia sư. |
| **Ngoại lệ** | **E1. Tin không còn nhận ứng tuyển**<br>1. Hệ thống báo tin không còn mở và không ghi nhận đơn.<br>**E2. Gia sư không đủ điều kiện**<br>1. Hệ thống không cho ứng tuyển và hướng dẫn gia sư hoàn tất hồ sơ hoặc bật nhận lớp.<br>**E3. Gia sư đã ứng tuyển, bị từ chối hoặc đã bị loại**<br>1. Hệ thống không cho ứng tuyển lại và thông báo lý do.<br>**E4. Chưa có ứng viên**<br>1. Hệ thống báo cho Phụ huynh chưa có gia sư ứng tuyển và sẽ thông báo khi có. |

### 2.2.4. UC-03: Nhắn tin và đề xuất lớp học

![UC-03](<Chương 2/Mục_2.2/UC_Diagram/UC03 - Nhan tin va de xuat lop hoc.png>)

*Hình 2.4. Biểu đồ use case UC-03: Nhắn tin và đề xuất lớp học*

Phụ huynh mở phòng chat trực tiếp với gia sư (có kiểm tra số điện thoại) hoặc với ứng viên của tin. Hai bên gửi và xem tin nhắn. Gia sư tạo đề xuất, trong đó hệ thống kiểm tra trùng lịch của gia sư và học sinh, và có thể rút đề xuất. Phụ huynh đồng ý hoặc từ chối; khi đồng ý, hệ thống kiểm tra tài khoản học sinh, tạo lớp dạy thử và mở khóa số điện thoại phụ huynh.

*Bảng 2.7. Kịch bản UC-03*

| Mã UC | UC-03 |
| --- | --- |
| **Tên UC** | Nhắn tin và đề xuất lớp học |
| **Actor** | Phụ huynh, Gia sư, Lễ tân hoặc Quản trị viên. |
| **Mô tả** | Phụ huynh trò chuyện với gia sư đã ứng tuyển vào tin của mình, có Lễ tân phụ trách tin theo dõi. Gia sư gửi đề xuất lớp học. Khi Phụ huynh đồng ý, lớp học thử được tạo. |
| **Tiền điều kiện** | • Phụ huynh đã đăng nhập và là chủ của tin.<br>• Gia sư đã ứng tuyển vào tin, hồ sơ đang hoạt động.<br>• Tin đang nhận ứng tuyển và đã có Lễ tân phụ trách. |
| **Hậu điều kiện** | • Nội dung trao đổi được lưu trong cuộc trò chuyện.<br>• Lớp học thử được tạo kèm lịch học theo đề xuất.<br>• Gia sư xem được số điện thoại của Phụ huynh.<br>• Khoản phí nhận lớp của Gia sư được ghi nhận.<br>• Tin chuyển sang **Đã có lớp**. |
| **Kịch bản chính** | 1. Phụ huynh chọn **Nhắn tin** với một ứng viên của tin.<br>2. Hệ thống kiểm tra số điện thoại, mở cuộc trò chuyện, gán Lễ tân phụ trách tin vào đó và hiển thị **Lưu ý trước khi trò chuyện**.<br>3. Phụ huynh chọn **Tôi đã hiểu và đồng ý**.<br>4. Hệ thống hiển thị khung trò chuyện.<br>5. Phụ huynh và Gia sư nhắn tin trao đổi về nhu cầu, học phí và lịch học.<br>6. Hệ thống kiểm tra nội dung và chuyển tin nhắn cho bên còn lại.<br>7. Gia sư chọn **Tạo đề xuất**, nhập học sinh, loại lớp, học phí, lịch học, ngày bắt đầu, hình thức dạy và chọn **Gửi đề xuất**.<br>8. Hệ thống kiểm tra lịch, tính buổi học thử, hiển thị đề xuất trong cuộc trò chuyện và thông báo cho Phụ huynh.<br>9. Phụ huynh xem đề xuất và chọn **Đồng ý**.<br>10. Hệ thống tạo lớp học thử và tạo tài khoản học sinh nếu là học sinh mới.<br>11. Hệ thống mở số điện thoại của Phụ huynh cho Gia sư và thông báo cho hai bên. |
| **Kịch bản thay thế** | **A1. Phụ huynh từ chối đề xuất**<br>1. Phụ huynh chọn **Từ chối**, nhập lý do (không bắt buộc) và xác nhận.<br>2. Hệ thống báo cho Gia sư; hai bên tiếp tục trao đổi và có thể có đề xuất mới.<br>**A2. Gia sư rút đề xuất**<br>1. Gia sư chọn **Rút đề xuất**, nhập lý do từ 5 ký tự và xác nhận.<br>2. Hệ thống hủy đề xuất và ghi lý do vào cuộc trò chuyện.<br>**A3. Đề xuất hết hiệu lực**<br>1. Đề xuất quá 7 ngày chưa được phản hồi, cuộc trò chuyện bị khóa hoặc tin đã chọn gia sư khác.<br>2. Hệ thống đánh dấu đề xuất hết hiệu lực.<br>**A4. Trung tâm hỗ trợ và kiểm soát cuộc trò chuyện**<br>1. Lễ tân phụ trách tin hoặc Quản trị viên mở cuộc trò chuyện và nhắn cho cả hai hoặc riêng một bên.<br>2. Hệ thống hiển thị tin cho đúng người nhận; Phụ huynh hoặc Gia sư có thể **Trả lời riêng lễ tân**.<br>3. Khi cần, người phụ trách chọn **Vô hiệu đoạn chat** và nhập lý do.<br>4. Hệ thống không cho hai bên mở đoạn chat cho đến khi được mở lại.<br>**A5. Đổi Lễ tân của một đoạn chat**<br>1. Quản trị viên chọn **Đổi lễ tân** trong đoạn chat.<br>2. Hệ thống chỉ đổi người phụ trách đoạn chat đó; người phụ trách tin giữ nguyên.<br>**A6. Chat trực tiếp từ hồ sơ gia sư**<br>1. Phụ huynh chọn **Nhắn tin** trên hồ sơ một gia sư.<br>2. Hệ thống mở đoạn chat không gắn với tin và phân công một Lễ tân; các bước trao đổi và đề xuất như Main Flow. |
| **Ngoại lệ** | **E1. Tin nhắn có thông tin liên hệ**<br>1. Hệ thống đánh dấu tin bị chặn, không cho bên còn lại xem và cảnh báo người gửi.<br>2. Người phụ trách của trung tâm vẫn xem được để kiểm duyệt.<br>**E2. Chưa thể tạo đề xuất**<br>1. Hệ thống không nhận đề xuất khi hai bên chưa trò chuyện, học sinh đã có đề xuất đang chờ hoặc đang học với gia sư này, hoặc lịch bị trùng.<br>2. Gia sư điều chỉnh rồi gửi lại.<br>**E3. Lịch gia sư bị trùng khi Phụ huynh đồng ý**<br>1. Hệ thống không tạo lớp, đánh dấu đề xuất hết hiệu lực và báo cho Gia sư gửi đề xuất mới.<br>**E4. Không thể đồng ý đề xuất**<br>1. Hệ thống không cho đồng ý khi Phụ huynh thiếu số điện thoại, gia sư ngừng hoạt động hoặc tin đã đóng.<br>2. Hệ thống thông báo lý do cho Phụ huynh. |

### 2.2.5. UC-04: Gia sư quản lý bài giảng

![UC-04](<Chương 2/Mục_2.2/UC_Diagram/UC04 - Gia su Quan ly bai giang.png>)

*Hình 2.5. Biểu đồ use case UC-04: Gia sư quản lý bài giảng*

Gia sư kế thừa tác nhân người dùng chung và phải đăng nhập (include) trước khi quản lý bài giảng. Từ *Quản lý bài giảng* có thể mở rộng sang tạo, sửa, xóa, ẩn hoặc công khai bài giảng, quản lý tài liệu và quản lý quiz.

*Bảng 2.8. Kịch bản UC-04*

| Mã UC | UC-04 |
| --- | --- |
| **Tên UC** | Gia sư quản lý bài giảng |
| **Actor** | Gia sư (tác nhân chính). Học sinh xem nội dung được hiển thị. |
| **Mô tả** | Gia sư tạo và quản lý các bài giảng của lớp học. Mỗi bài giảng có tiêu đề, tài liệu học tập và quiz ôn tập. Bài giảng không gắn với một ngày hay khung giờ cụ thể; nội dung dạy theo từng buổi được ghi ở nhật ký buổi học. |
| **Tiền điều kiện** | • Gia sư đã đăng nhập và tài khoản đang hoạt động.<br>• Gia sư phụ trách lớp học đang dạy thử hoặc đang học. |
| **Hậu điều kiện** | • Bài giảng được tạo hoặc cập nhật và gắn với đúng lớp học.<br>• Tài liệu tải lên thành công hiển thị trong bài giảng.<br>• Học sinh chỉ thấy bài giảng đang được hiển thị. |
| **Kịch bản chính** | 1. Gia sư mở lớp học và vào phần **Bài giảng**.<br>2. Hệ thống hiển thị danh sách bài giảng của lớp.<br>3. Gia sư chọn **Tạo bài giảng**, nhập tiêu đề và xác nhận.<br>4. Hệ thống tạo bài giảng ở trạng thái hiển thị với học sinh và mở trang chi tiết.<br>5. Gia sư tải tệp tài liệu lên bài giảng.<br>6. Hệ thống kiểm tra tệp, lưu tài liệu và cập nhật danh sách. |
| **Kịch bản thay thế** | **A1. Sửa tiêu đề bài giảng**<br>1. Gia sư sửa tiêu đề và chọn **Lưu**.<br>2. Hệ thống cập nhật tiêu đề.<br>**A2. Ẩn hoặc hiển thị lại bài giảng**<br>1. Gia sư chọn **Ẩn bài giảng** hoặc **Hiển thị bài giảng**.<br>2. Hệ thống đổi trạng thái; bài giảng ẩn không còn hiển thị với học sinh.<br>**A3. Xóa tài liệu**<br>1. Gia sư chọn xóa một tài liệu và xác nhận.<br>2. Hệ thống gỡ tài liệu khỏi bài giảng.<br>**A4. Soạn quiz cho bài giảng**<br>1. Gia sư chọn soạn quiz tại bài giảng.<br>2. Hệ thống chuyển sang chức năng quản lý quiz (UC-06).<br>**A5. Xóa bài giảng**<br>1. Gia sư chọn **Xóa** và xác nhận.<br>2. Hệ thống xóa bài giảng cùng tài liệu và quiz của bài giảng. |
| **Ngoại lệ** | **E1. Tiêu đề bỏ trống**<br>1. Hệ thống báo lỗi và không tạo hoặc cập nhật bài giảng.<br>**E2. Tệp không hợp lệ hoặc vượt dung lượng**<br>1. Hệ thống không lưu tệp và thông báo lý do.<br>**E3. Gia sư không còn quyền với lớp**<br>1. Hệ thống từ chối thao tác và thông báo lỗi. |

### 2.2.6. UC-05: Gia sư quản lý nhật ký buổi học

![UC-05](<Chương 2/Mục_2.2/UC_Diagram/UC05 - Gia sư quan ly nhat ky buoi hoc.png>)

*Hình 2.6. Biểu đồ use case UC-05: Gia sư quản lý nhật ký buổi học*

Gia sư đăng nhập rồi quản lý nhật ký buổi học, với các chức năng mở rộng: xem danh sách, tạo (kể cả tạo từ lịch học), xem chi tiết, sửa và xóa nhật ký. Nhật ký được cung cấp cho người có quyền xem.

*Bảng 2.9. Kịch bản UC-05*

| Mã UC | UC-05 |
| --- | --- |
| **Tên UC** | Gia sư quản lý nhật ký buổi học |
| **Actor** | Gia sư (tác nhân chính). Học sinh xem nhật ký. |
| **Mô tả** | Gia sư ghi, sửa và xóa nhật ký cho từng buổi học ngay trên lịch dạy của lớp. Mỗi nhật ký gồm nội dung kiến thức đã dạy và phần dặn dò, gắn với ngày và giờ bắt đầu của buổi học. |
| **Tiền điều kiện** | • Gia sư đã đăng nhập và tài khoản đang hoạt động.<br>• Gia sư phụ trách lớp học và lớp có lịch học. |
| **Hậu điều kiện** | • Nhật ký được lưu gắn với đúng lớp và buổi học; mỗi buổi có tối đa một nhật ký.<br>• Học sinh xem được nhật ký và nhận thông báo khi nhật ký được ghi lần đầu.<br>• Thao tác tạo hoặc sửa được ghi vào lịch sử hệ thống. |
| **Kịch bản chính** | 1. Gia sư mở lịch dạy của lớp.<br>2. Hệ thống hiển thị các buổi học trên lịch, buổi đã có nhật ký được đánh dấu.<br>3. Gia sư chọn một buổi học chưa có nhật ký.<br>4. Hệ thống mở cửa sổ ghi nhật ký với ngày và khung giờ của buổi đã chọn.<br>5. Gia sư nhập nội dung kiến thức đã dạy, phần dặn dò và lưu.<br>6. Hệ thống kiểm tra dữ liệu, lưu nhật ký, đánh dấu buổi học và thông báo cho học sinh. |
| **Kịch bản thay thế** | **A1. Xem hoặc sửa nhật ký**<br>1. Gia sư chọn buổi học đã có nhật ký.<br>2. Hệ thống hiển thị nội dung đã ghi.<br>3. Gia sư sửa và lưu; hệ thống cập nhật nhật ký của buổi đó.<br>**A2. Xóa nhật ký**<br>1. Gia sư chọn xóa nhật ký và xác nhận.<br>2. Hệ thống xóa nhật ký và bỏ đánh dấu trên lịch. |
| **Ngoại lệ** | **E1. Cả hai phần nội dung đều trống**<br>1. Hệ thống báo nhật ký không được để trống cả hai phần.<br>**E2. Buổi học đã hủy hoặc đã dời**<br>1. Hệ thống không cho ghi nhật ký tại ca học gốc.<br>**E3. Gia sư không phụ trách lớp**<br>1. Hệ thống từ chối thao tác. |

### 2.2.7. UC-06: Gia sư quản lý quiz của lớp học

![UC-06](<Chương 2/Mục_2.2/UC_Diagram/UC06 - Gia su quan ly Quiz cua lop hoc.png>)

*Hình 2.7. Biểu đồ use case UC-06: Gia sư quản lý quiz của lớp học*

Gia sư xem danh sách quiz sau khi chọn lớp, có thể lọc theo bài giảng. Khi tạo quiz mới, việc soạn câu hỏi là bắt buộc (include), có thể mở rộng bằng nhập JSON hoặc trợ lý AI; quiz được lưu nháp hoặc giao cho học sinh. Gia sư còn thu hồi quiz đã giao và xem lịch sử làm bài.

*Bảng 2.10. Kịch bản UC-06*

| Mã UC | UC-06 |
| --- | --- |
| **Tên UC** | Gia sư quản lý quiz của lớp học |
| **Actor** | Gia sư. |
| **Mô tả** | Gia sư soạn quiz trắc nghiệm gắn với bài giảng, tự nhập câu hỏi, nhập từ JSON hoặc nhờ trợ lý AI đề xuất; kiểm tra, lưu nháp, giao cho học sinh và theo dõi bài làm. |
| **Tiền điều kiện** | • Gia sư đã đăng nhập và tài khoản đang hoạt động.<br>• Gia sư phụ trách lớp học có bài giảng để gắn quiz. |
| **Hậu điều kiện** | • Quiz được gắn với bài giảng, ở trạng thái **Bản nháp** hoặc **Đã giao**.<br>• Khi giao bài, học sinh nhận được thông báo. |
| **Kịch bản chính** | 1. Gia sư chọn lớp học, mở một bài giảng và chọn soạn quiz.<br>2. Hệ thống hiển thị màn hình soạn quiz.<br>3. Gia sư nhập tiêu đề và các câu hỏi, mỗi câu có bốn phương án A, B, C, D và một đáp án đúng; có thể thêm lời giải thích, bậc CEFR và kỹ năng.<br>4. Gia sư kiểm tra, chỉnh sửa nội dung và lưu quiz.<br>5. Hệ thống kiểm tra danh sách câu hỏi và lưu quiz ở trạng thái **Bản nháp**.<br>6. Gia sư chọn giao bài và xác nhận.<br>7. Hệ thống chuyển quiz sang **Đã giao** và thông báo cho học sinh. |
| **Kịch bản thay thế** | **A1. Nhờ trợ lý AI**<br>1. Gia sư nhập yêu cầu tạo hoặc sửa câu hỏi.<br>2. Hệ thống hiển thị câu hỏi AI đề xuất; gia sư quyết định giữ, sửa hoặc bỏ trước khi lưu.<br>**A2. Nhập câu hỏi từ JSON**<br>1. Gia sư dán nội dung hoặc chọn tệp JSON.<br>2. Hệ thống kiểm tra cấu trúc và đưa câu hợp lệ vào màn hình soạn để gia sư kiểm tra.<br>**A3. Sửa quiz đã giao**<br>1. Gia sư sửa nội dung các câu hiện có; số lượng và thứ tự câu giữ nguyên.<br>2. Hệ thống lưu thay đổi và chấm lại các câu học sinh đã trả lời.<br>**A4. Thu hồi quiz đã giao**<br>1. Gia sư chọn thu hồi và xác nhận.<br>2. Hệ thống xóa các lượt làm, câu trả lời và thẻ ôn tạo từ quiz, rồi đưa quiz về **Bản nháp**.<br>**A5. Xem bài làm của học sinh**<br>1. Gia sư mở lịch sử làm bài của quiz.<br>2. Hệ thống hiển thị các lượt làm; gia sư chọn một lượt để xem chi tiết. |
| **Ngoại lệ** | **E1. Câu hỏi không hợp lệ**<br>1. Hệ thống báo thiếu nội dung, phương án hoặc đáp án đúng và không lưu.<br>**E2. Trợ lý AI không phản hồi**<br>1. Hệ thống thông báo lỗi và cho phép thử lại; nội dung đang soạn được giữ nguyên.<br>**E3. Thao tác không hợp với trạng thái quiz**<br>1. Hệ thống từ chối, ví dụ khi thêm hoặc bớt câu của quiz đã giao. |

### 2.2.8. UC-07: Học sinh làm quiz

![UC-07](<Chương 2/Mục_2.2/UC_Diagram/UC07 - Hoc sinh lam Quiz.png>)

*Hình 2.8. Biểu đồ use case UC-07: Học sinh làm quiz*

Học sinh xem bài tập theo lớp và xem lịch sử làm bài. *Làm quiz* bao gồm xem câu hỏi, trả lời và chuyển câu; lưu câu hỏi và nộp bài là chức năng mở rộng, trong đó nộp bài yêu cầu xác nhận. Sau đó học sinh xem điểm số, đáp án và giải thích.

*Bảng 2.11. Kịch bản UC-07*

| Mã UC | UC-07 |
| --- | --- |
| **Tên UC** | Học sinh làm quiz |
| **Actor** | Học sinh. |
| **Mô tả** | Học sinh làm quiz được giao, nhận kết quả đúng sai ngay sau mỗi câu, nộp bài để xem tổng kết và có thể làm lại. |
| **Tiền điều kiện** | • Học sinh đã đăng nhập và tài khoản đang hoạt động.<br>• Quiz đã được giao cho học sinh và chưa bị thu hồi. |
| **Hậu điều kiện** | • Câu trả lời và lượt làm bài được lưu.<br>• Điểm Elo được cập nhật theo các câu trả lời.<br>• Câu trả lời sai được tạo thành thẻ ôn nếu học sinh không tắt tùy chọn này. |
| **Kịch bản chính** | 1. Học sinh chọn lớp học và mở danh sách bài tập.<br>2. Hệ thống hiển thị các quiz được giao và thông tin từng bài.<br>3. Học sinh chọn một quiz và bắt đầu làm.<br>4. Hệ thống hiển thị câu hỏi và bốn phương án.<br>5. Học sinh chọn một phương án.<br>6. Hệ thống chấm, hiển thị đáp án đúng, lời giải thích và thay đổi điểm Elo.<br>7. Học sinh chuyển sang câu khác và lặp lại bước 5, 6.<br>8. Học sinh chọn **Nộp bài** và xác nhận.<br>9. Hệ thống chốt lượt làm và hiển thị kết quả tổng hợp. |
| **Kịch bản thay thế** | **A1. Làm tiếp bài đang dở**<br>1. Học sinh rời quiz trước khi nộp rồi mở lại.<br>2. Hệ thống tiếp tục lượt đang làm, giữ các câu đã trả lời.<br>**A2. Nộp bài khi còn câu bỏ trống**<br>1. Hệ thống cảnh báo số câu chưa trả lời, các câu này được tính là chưa đúng.<br>2. Học sinh xác nhận nộp.<br>**A3. Lưu câu hỏi để ôn**<br>1. Học sinh chọn lưu một câu hỏi vào bộ thẻ ôn.<br>**A4. Làm lại quiz**<br>1. Sau khi hoàn thành, học sinh chọn **Làm lại**.<br>2. Hệ thống tạo lượt làm mới; các lượt trước vẫn được lưu.<br>**A5. Xem lịch sử làm bài**<br>1. Học sinh chọn một lượt trong lịch sử để xem chi tiết. |
| **Ngoại lệ** | **E1. Quiz không còn khả dụng**<br>1. Hệ thống báo quiz chưa được giao hoặc không thuộc về học sinh.<br>**E2. Không lưu được câu trả lời hoặc không nộp được bài**<br>1. Hệ thống thông báo lỗi và cho thử lại; câu trả lời đã lưu không bị mất. |

### 2.2.9. UC-08: Gia sư thanh toán phí nhận lớp

![UC-08](<Chương 2/Mục_2.2/UC_Diagram/UC08 - Gia su thanh toan phi nhan lop.png>)

*Hình 2.9. Biểu đồ use case UC-08: Gia sư thanh toán phí nhận lớp*

Gia sư xem các khoản phí nhận lớp, mở rộng sang xem chi tiết một khoản phí rồi thanh toán; gia sư cũng xem được lịch sử giao dịch.

*Bảng 2.12. Kịch bản UC-08*

| Mã UC | UC-08 |
| --- | --- |
| **Tên UC** | Gia sư thanh toán phí nhận lớp |
| **Actor** | Gia sư. |
| **Mô tả** | Gia sư xem khoản phí nhận lớp và thanh toán bằng mã QR PayOS. Khi nhận thông báo giao dịch thành công và đủ tiền, hệ thống tự ghi nhận khoản phí đã đóng. |
| **Tiền điều kiện** | • Gia sư đã đăng nhập.<br>• Gia sư có khoản phí nhận lớp chưa đóng.<br>• Hệ thống đã được cấu hình kết nối cổng thanh toán. |
| **Hậu điều kiện** | • Khi thanh toán thành công và đủ tiền, khoản phí chuyển sang **Đã đóng**.<br>• Giao dịch và lịch sử trạng thái giao dịch được lưu lại. |
| **Kịch bản chính** | 1. Gia sư mở mục **Phí nhận lớp**.<br>2. Hệ thống hiển thị các khoản phí và trạng thái.<br>3. Gia sư mở chi tiết một khoản phí chưa đóng.<br>4. Gia sư chọn **Thanh toán bằng QR**.<br>5. Hệ thống tạo giao dịch chờ thanh toán và hiển thị mã QR, số tiền, thời hạn.<br>6. Gia sư quét mã bằng ứng dụng ngân hàng và chuyển đúng số tiền.<br>7. Cổng thanh toán gửi thông báo kết quả đến hệ thống.<br>8. Hệ thống kiểm tra chữ ký và số tiền, cập nhật giao dịch và khoản phí sang đã đóng. |
| **Kịch bản thay thế** | **A1. Dùng lại mã QR còn hiệu lực**<br>1. Gia sư mở lại khoản phí đang có mã chưa hết hạn.<br>2. Hệ thống hiển thị lại mã đó, không tạo giao dịch mới.<br>**A2. Mã QR đã hết hạn**<br>1. Gia sư yêu cầu thanh toán lại.<br>2. Hệ thống đánh dấu giao dịch cũ hết hạn và tạo mã mới.<br>**A3. Xem lịch sử giao dịch**<br>1. Gia sư xem danh sách giao dịch của khoản phí. |
| **Ngoại lệ** | **E1. Khoản phí đã được thanh toán**<br>1. Hệ thống không tạo mã mới và báo khoản phí đã được thanh toán.<br>**E2. Không tạo được mã QR**<br>1. Hệ thống báo không thể tạo mã QR và đề nghị thử lại.<br>**E3. Giao dịch bị hủy hoặc thất bại**<br>1. Hệ thống ghi nhận trạng thái giao dịch, khoản phí không chuyển sang đã đóng.<br>2. Hạn chế hiện tại: khoản phí vẫn ở trạng thái đang chờ nên chưa tạo được mã QR mới.<br>**E4. Thiếu tiền hoặc không xác định được khoản phí**<br>1. Hệ thống đánh dấu giao dịch bất thường, không ghi nhận khoản phí đã đóng.<br>2. Kế toán hoặc Quản trị viên đối chiếu và xử lý thủ công. |

## 2.3. Máy trạng thái

Mục này mô tả vòng đời của bốn đối tượng có nhiều trạng thái nghiệp vụ: hồ sơ gia sư, đơn lớp cần gia sư, lớp học và đề xuất lớp học. Hệ thống chỉ cho chuyển trạng thái theo các đường được định nghĩa; thao tác không hợp với trạng thái hiện tại bị từ chối.

### 2.3.1. Hồ sơ gia sư

![Máy trạng thái hồ sơ gia sư](<Chương 2/Mục_2.3/May_trang_thai_diagram/Máy_trạng_thái_hồ_sơ_gia_sư.png>)

*Hình 2.10. Máy trạng thái hồ sơ gia sư*

Hồ sơ được tạo ở trạng thái `INCOMPLETE` khi gia sư đăng ký tài khoản. Chỉ gia sư có hồ sơ `ACTIVE` mới được ứng tuyển lớp và nhắn tin nhận lớp. Bảng 2.13 mô tả các chuyển trạng thái.

*Bảng 2.13. Chuyển trạng thái của hồ sơ gia sư*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Đăng ký tài khoản gia sư | `INCOMPLETE` | Gia sư |
| `INCOMPLETE` | Lưu nháp, cập nhật hồ sơ | `INCOMPLETE` | Gia sư |
| `INCOMPLETE` | Gửi duyệt | `PENDING` | Gia sư |
| `PENDING` | Rút hồ sơ | `INCOMPLETE` | Gia sư |
| `PENDING` | Duyệt | `ACTIVE` | Lễ tân, Quản trị viên |
| `PENDING` | Từ chối, bắt buộc kèm lý do | `REJECTED` | Lễ tân, Quản trị viên |
| `REJECTED` | Sửa hồ sơ và gửi duyệt lại | `PENDING` | Gia sư |
| `ACTIVE` | Tạm ngưng | `INACTIVE` | Lễ tân, Quản trị viên |
| `INACTIVE` | Kích hoạt lại | `ACTIVE` | Lễ tân, Quản trị viên |

Khi gửi duyệt lại, lý do từ chối và thông tin người duyệt của lần trước được xóa. Hồ sơ `ACTIVE` vẫn sửa được một số trường cho phép mà không phải duyệt lại.

### 2.3.2. Đơn lớp cần gia sư

![Máy trạng thái đơn lớp cần gia sư](<Chương 2/Mục_2.3/May_trang_thai_diagram/Máy trạng thái Đơn lớp cần gia sư.png>)

*Hình 2.11. Máy trạng thái đơn lớp cần gia sư*

Đơn lớp cần gia sư là bản ghi nhu cầu học, được tạo khi phụ huynh đăng tin, khi Lễ tân tạo đơn hoặc khi có yêu cầu tư vấn (Bảng 2.14).

*Bảng 2.14. Chuyển trạng thái của đơn lớp cần gia sư*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Đăng tin, tạo đơn hoặc gửi yêu cầu tư vấn | `NEW` | Phụ huynh, Lễ tân, Khách |
| `NEW` | Duyệt và đăng lớp | `OPEN` | Lễ tân, Quản trị viên |
| `NEW`, `OPEN` | Phụ huynh đóng tin hoặc trung tâm hủy | `CANCELLED` | Phụ huynh, Lễ tân, Quản trị viên |
| `OPEN`, `REMATCH` | Trung tâm chọn gia sư hoặc phụ huynh đồng ý đề xuất | `MATCHED` | Lễ tân, Phụ huynh |
| `MATCHED` | Dạy thử thất bại và ghép lại | `REMATCH` | Lễ tân, Quản trị viên |
| `MATCHED`, `REMATCH` | Hủy đơn | `CANCELLED` | Lễ tân, Quản trị viên |

Khi ghép lại, gia sư cũ bị loại khỏi đơn, các ứng viên trước đó bị từ chối được đưa trở lại danh sách. Đơn đã có lớp học chính thức chỉ hủy được trong 7 ngày kể từ ngày bắt đầu chính thức. `CANCELLED` là trạng thái kết thúc.

### 2.3.3. Lớp học

![Máy trạng thái lớp học](<Chương 2/Mục_2.3/May_trang_thai_diagram/Máy trạng thái - Lớp học.png>)

*Hình 2.12. Máy trạng thái lớp học*

Lớp học được tạo ở trạng thái dạy thử `TRIAL` ngay khi ghép được gia sư (Bảng 2.15).

*Bảng 2.15. Chuyển trạng thái của lớp học*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Ghép lớp | `TRIAL` | Lễ tân, Phụ huynh (đồng ý đề xuất) |
| `TRIAL` | Báo cáo dạy thử thành công hoặc xác nhận ghép thành công | `ACTIVE` | Gia sư, Lễ tân, Quản trị viên |
| `TRIAL` | Báo cáo dạy thử thất bại, bắt buộc kèm lý do | `TRIAL_FAIL` | Gia sư |
| `TRIAL` | Hủy đơn, ghép lại hoặc hủy lớp trực tiếp | `CANCELLED` | Lễ tân, Quản trị viên |
| `ACTIVE` | Hủy đơn hoặc ghép lại trong thời hạn cho phép | `CANCELLED` | Lễ tân, Quản trị viên |
| `ACTIVE` | Lớp ngắn hạn quá ngày kết thúc (tác vụ chạy hằng ngày) | `COMPLETED` | Hệ thống |

Mỗi lớp có tối đa một báo cáo dạy thử, và chỉ báo cáo được khi ca dạy thử đã được thiết lập. Báo cáo thành công chuyển lớp sang `ACTIVE` ngay và khoản phí được tính lại. Báo cáo thất bại đưa lớp vào hàng đợi để Lễ tân xử lý; đơn được ghép lại hoặc hủy, còn lớp giữ trạng thái `TRIAL_FAIL`. Khi lớp dạy thử bị hủy, khoản phí chưa thanh toán bị hủy theo và bài giảng của lớp được ẩn.

### 2.3.4. Đề xuất lớp học

![Máy trạng thái đề xuất lớp học](<Chương 2/Mục_2.3/May_trang_thai_diagram/Máy trạng thái - Đề xuất lớp học.png>)

*Hình 2.13. Máy trạng thái đề xuất lớp học*

Đề xuất do gia sư gửi trong phòng chat, có hạn phản hồi 7 ngày. Mọi trạng thái khác `PENDING` là trạng thái kết thúc; muốn thay đổi nội dung, gia sư gửi đề xuất mới (Bảng 2.16).

*Bảng 2.16. Chuyển trạng thái của đề xuất lớp học*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Gửi đề xuất | `PENDING` | Gia sư |
| `PENDING` | Đồng ý, khi đủ điều kiện | `ACCEPTED` | Phụ huynh |
| `PENDING` | Từ chối | `REJECTED` | Phụ huynh |
| `PENDING` | Thu hồi, kèm lý do | `CANCELLED` | Gia sư |
| `PENDING` | Quá hạn, gia sư không còn hoạt động, đơn không còn nhận ghép, đề xuất khác của cùng đơn được đồng ý, lịch gia sư bị trùng khi đồng ý, hoặc phòng chat bị vô hiệu | `EXPIRED` | Hệ thống |

Khi đề xuất được đồng ý, hệ thống tạo lớp `TRIAL` và khoản phí nhận lớp, đồng thời mở số điện thoại phụ huynh cho gia sư. Một tác vụ định kỳ đánh dấu hết hiệu lực các đề xuất quá hạn, đề xuất của gia sư không còn hoạt động và của đơn không còn nhận ghép; các trường hợp còn lại được xử lý ngay trong thao tác gây ra chúng.

## 2.4. Biểu đồ lớp

### 2.4.1. Trích rút lớp thực thể

Các lớp thực thể được trích rút theo năm bước. Tên lớp và thuộc tính đặt bằng tiếng Anh, khớp tên bảng và cột trong cơ sở dữ liệu (cột dạng `snake_case` đổi sang `camelCase`) để pha thiết kế và cơ sở dữ liệu dùng tiếp mà không phải đổi tên. Lớp "lớp học" đặt tên `TutoringClass` vì `Class` trùng từ khóa của Java. Ở pha phân tích, các lớp chưa có định danh, kiểu dữ liệu và phương thức.

#### Bước 1: Mô tả hệ thống

Trung tâm gia sư dùng hệ thống để quản lý **người dùng** gồm **nhân viên** (lễ tân, kế toán, quản trị viên), **gia sư** và **học sinh**; **phụ huynh** có thể có tài khoản hoặc chỉ là thông tin liên hệ. Gia sư lập **hồ sơ** gồm **chứng chỉ**, **chuyên môn**, **bảng giá**, **khu vực dạy**, **lịch rảnh** và dùng một **gói lưu trữ** theo các **thuê bao**. Phụ huynh có nhu cầu thì trung tâm tạo, hoặc phụ huynh tự đăng, một **lớp cần gia sư**; gia sư gửi **ứng tuyển**. Phụ huynh và gia sư trao đổi trong **phòng chat**, gia sư gửi **đề xuất lớp học** kèm các **khung lịch**. Khi được đồng ý, hệ thống tạo **lớp học** giữa gia sư và học sinh, có **lịch học cố định** và các **ngoại lệ lịch**, **báo cáo dạy thử**, **việc xử lý dạy thử thất bại**, **bài giảng** với **tài liệu**, **nhật ký buổi học**. Mỗi bài giảng có **quiz** gồm **câu hỏi** gắn **kỹ năng**; học sinh tạo **lượt làm quiz** và **câu trả lời**; câu sai thành **thẻ ôn tập** trong **bộ thẻ**, mỗi lần ôn là một **lượt ôn tập**. Lớp học sinh ra **khoản phí nhận lớp** được trả qua **giao dịch thanh toán** PayOS, mỗi giao dịch có các **sự kiện**; tỷ lệ phí theo **cấu hình phí**. Lễ tân lập **khiếu nại** kèm **tệp minh chứng**, có thể dẫn tới **hoàn tiền**. Trang web còn có **thông báo**, **nhật ký hoạt động** và tích hợp **PayOS**, **Rocket.Chat**, **dịch vụ AI**.

#### Bước 2: Trích các danh từ

Các danh từ xuất hiện trong đoạn mô tả được chia nhóm ở Bảng 2.17.

*Bảng 2.17. Danh từ trích từ đoạn mô tả hệ thống*

| Nhóm | Danh từ |
|---|---|
| Người | người dùng, nhân viên, lễ tân, kế toán, quản trị viên, gia sư, học sinh, phụ huynh, khách |
| Vật | tài liệu, tệp minh chứng, mã QR, phòng chat, gói lưu trữ |
| Thông tin | hồ sơ, chứng chỉ, chuyên môn, bảng giá, khu vực dạy, lịch rảnh, thuê bao, lớp cần gia sư, tin đăng, ứng tuyển, tin nhắn, đề xuất lớp học, khung lịch, lớp học, lịch học cố định, ngoại lệ lịch, báo cáo dạy thử, việc xử lý dạy thử thất bại, bài giảng, nhật ký buổi học, quiz, câu hỏi, kỹ năng, điểm Elo, lượt làm quiz, câu trả lời, bộ thẻ, thẻ ôn tập, lượt ôn tập, khoản phí nhận lớp, tỷ lệ phí, giao dịch thanh toán, sự kiện giao dịch, cấu hình phí, khiếu nại, hoàn tiền, thông báo, nhật ký hoạt động, hệ thống, trang web, PayOS, Rocket.Chat, dịch vụ AI |

#### Bước 3: Đánh giá và lựa chọn lớp thực thể, thuộc tính

Mỗi danh từ được đánh giá để giữ làm lớp thực thể, chuyển thành thuộc tính hoặc loại bỏ.

**Thành lớp**
- Người dùng → lớp `User`: thông tin đăng nhập và thông tin chung của mọi tài khoản.
- Nhân viên → lớp `Employee`: kế thừa `User`, có thêm mã nhân viên, ngày vào làm.
- Lễ tân, kế toán, quản trị viên → không thành lớp riêng: không có thuộc tính riêng, phân biệt bằng thuộc tính `role` của `User`.
- Gia sư → lớp `Tutor`: kế thừa `User`, có thêm thông tin hồ sơ (trường, kinh nghiệm, trạng thái hồ sơ...).
- Học sinh → lớp `Student`: kế thừa `User`, có thêm trường, lớp, mục tiêu học tập, điểm Elo.
- Phụ huynh → lớp `Parent`: **không** kế thừa `User` vì phụ huynh có thể chưa có tài khoản (Lễ tân tạo hồ sơ khi phụ huynh liên hệ trực tiếp); thay vào đó `Parent` kết hợp với tối đa một `User`.
- Chứng chỉ → `TutorCredential`; chuyên môn → `TutorSpecialty`; bảng giá → `TutorPrice`; khu vực dạy → `TutorServiceArea`; lịch rảnh → `TutorAvailability`: mỗi gia sư có nhiều giá trị nên tách lớp riêng thay vì làm thuộc tính.
- Gói lưu trữ → `StorageTier`; thuê bao → `TutorStorageSubscription`.
- Lớp cần gia sư, tin đăng → một lớp `ClassRequest`: tin đăng của phụ huynh và yêu cầu tư vấn đều là lớp cần gia sư, phân biệt bằng thuộc tính `source`.
- Ứng tuyển → `ClassApplication`; phòng chat → `ChatRoom`; đề xuất lớp học → `ProposalMessage`; khung lịch → `ProposalScheduleSlot`.
- Lớp học → `TutoringClass`; lịch học cố định → `ClassSchedule`; ngoại lệ lịch → `ScheduleException`; báo cáo dạy thử → `TrialReport`; việc xử lý dạy thử thất bại → `TrialReportTask`.
- Bài giảng → `Lesson`; tài liệu → `LessonMaterial`; nhật ký buổi học → `TeachingLog`.
- Quiz → `Quiz`; câu hỏi → `QuizQuestion`; kỹ năng → `Skill`; lượt làm quiz → `QuizAttempt`; câu trả lời → `QuizAnswer`.
- Bộ thẻ → `ReviewDeck`; thẻ ôn tập → `ReviewCard`; lượt ôn tập → `SpacedRepetitionReview`.
- Khoản phí nhận lớp → `Payment`; giao dịch thanh toán → `PaymentTransaction`; sự kiện giao dịch → `PaymentTransactionEvent`; cấu hình phí → `PlatformFeePolicy`.
- Khiếu nại → `Complaint`; tệp minh chứng → `ComplaintAttachment`; hoàn tiền → `Refund`.

**Thành thuộc tính**
- Hồ sơ → các thuộc tính của `Tutor` và các lớp hồ sơ con.
- Điểm Elo → `Student.elo`. Tỷ lệ phí → `ClassRequest.feePercentage`, `TutoringClass.feePercentage`, `Payment.feePercentage`, `PlatformFeePolicy.feePercentage`.
- Mã QR → `PaymentTransaction.qrCode`, `checkoutUrl`.
- Cài đặt ôn tập (tự thêm câu sai) → `Student.autoReviewWrong` (quan hệ 1-1 với học sinh nên gộp vào `Student`).

**Loại**
- Khách → loại: không lưu thông tin, chỉ là actor.
- Hệ thống, trang web → loại vì quá chung.
- PayOS, Rocket.Chat, dịch vụ AI → loại: hệ thống ngoài. Mã phía ngoài được giữ làm thuộc tính (`ChatRoom.rocketRoomId`, `PaymentTransaction.providerOrderCode`).
- Tin nhắn → loại: nội dung chat lưu ở Rocket.Chat, hệ thống chỉ lưu phòng và đề xuất.
- Thông báo, nhật ký hoạt động → loại khỏi biểu đồ lớp thực thể: là dữ liệu kỹ thuật ghi kèm mọi nghiệp vụ, không có chức năng quản lý riêng. Chúng vẫn có bảng trong CSDL.

Kết quả thu được **40 lớp thực thể**. Thuộc tính tiêu biểu của các lớp được liệt kê ở Bảng 2.18.

*Bảng 2.18. Thuộc tính các lớp thực thể pha phân tích*

| Lớp | Thuộc tính |
|---|---|
| User | username, password, fullName, email, phone, dateOfBirth, gender, avatarUrl, role, status, mustChangePassword |
| Employee (kế thừa User) | employeeCode, hiredDate |
| Tutor (kế thừa User) | address, hometown, university, educationStatus, experienceYears, bio, videoUrl, profileStatus, rejectionReason, submittedAt, reviewedAt, openToTeaching, storageTierExpiresAt |
| Student (kế thừa User) | school, grade, learningGoal, elo, autoReviewWrong |
| Parent | fullName, phone, email, purpose, province, district, ward, address |
| TutorCredential | credentialType, title, score, description, issuedAt, fileUrl, verified, verifiedAt |
| TutorSpecialty | specialty, gradeLevel, verified, verifiedAt |
| TutorPrice | teachingMode, pricePerSession, program |
| TutorServiceArea | province, district |
| TutorAvailability | dayOfWeek, timeSlot |
| StorageTier | code, name, quotaBytes, isDefault, isPaid |
| TutorStorageSubscription | durationMonths, grantedAt, expiresAt |
| ClassRequest | source, purpose, classRequirement, teachingMode, pricePerSession, sessionsPerWeek, durationType, preferredSchedule, tutorRequirement, genderRequirement, feePercentage, studentName, studentGrade, contactName, contactPhone, province, district, address, status, cancelReason |
| ClassApplication | message, status, appliedAt |
| ChatRoom | roomType, rocketRoomId, status, lastMessageAt, assignedAt, disabledAt, disabledReason |
| ProposalMessage | version, studentName, studentGrade, classType, feePercentage, pricePerSession, startDate, trialDate, trialTimeFrom, trialTimeTo, classMode, learningAddress, status, rejectionReason, expiresAt |
| ProposalScheduleSlot | dayOfWeek, startTime, endTime |
| TutoringClass | className, classType, status, teachingMode, pricePerSession, sessionsPerWeek, feePercentage, activeFrom, endDate, trialDate, trialStartTime, trialEndTime, trialMeetingUrl, trialLocation |
| ClassSchedule | dayOfWeek, startTime, endTime, validFrom, validTo |
| ScheduleException | exceptionDate, exceptionType, newDate, newStartTime, newEndTime, reason |
| TrialReport | outcome, note, createdAt |
| TrialReportTask | status, resolution, resolvedAt |
| Lesson | title, status |
| TeachingLog | logDate, startTime, endTime, knowledge, homework |
| LessonMaterial | fileName, fileUrl, fileType, fileSize |
| Quiz | title, status, source, totalQuestions |
| QuizQuestion | questionNumber, questionText, optionA, optionB, optionC, optionD, correctAnswer, explanation, cefrLevel |
| Skill | skillCode, skillName, category, description |
| QuizAttempt | startedAt, completedAt, status, correctCount, totalQuestions, eloChange |
| QuizAnswer | selectedAnswer, isCorrect, eloBefore, eloAfter, answeredAt |
| ReviewDeck | name, isDefault |
| ReviewCard | questionText, correctAnswer, explanation, cefrLevel, nextReview, reviewCount, lastRating, reviewIntervalSeconds |
| SpacedRepetitionReview | selectedAnswer, isCorrect, rating, answeredAt, nextReview, intervalSeconds |
| Payment | payerType, feePercentage, amount, paymentMethod, status, paidAt |
| PaymentTransaction | provider, providerOrderCode, requestedAmount, receivedAmount, payerAccount, status, checkoutUrl, qrCode, anomalyNote, paidAt, expiresAt |
| PaymentTransactionEvent | previousStatus, newStatus, eventType, providerEventId, idempotencyKey, createdAt |
| PlatformFeePolicy | classType, feePercentage, effectiveFrom, active |
| Complaint | complainantName, complainantPhone, complainantRole, complaintType, complaintContent, status, requestOutcome, resolution, resolvedAt |
| ComplaintAttachment | fileUrl, fileName |
| Refund | requestedAmount, approvedAmount, recipientName, bankName, bankAccountNumber, status, rejectReason, proofUrl, processedAt |

Bảng 2.18 chỉ giữ thuộc tính nghiệp vụ tiêu biểu. Một số cột trong CSDL không đưa vào lớp: cột phụ của bản chụp thông tin (`class_requests.student_school`, `ward`...), cột phục vụ tính năng nhỏ (`class_requests.parent_hidden_at`, `quiz_answers.easiness_factor`...), dữ liệu kỹ thuật (`createdAt`, `updatedAt` ở hầu hết bảng, `rawPayload` của giao dịch) hoặc trùng với quan hệ (`quiz_answers.student_id`, `review_cards.student_id`, `schedule_exceptions.class_id` suy ra được qua lớp chứa).

#### Bước 4: Xác định quan hệ số lượng giữa các thực thể

- `User` – `Parent` là 1-1 (cả hai phía tùy chọn) → giữ hai lớp vì phụ huynh có thể chưa có tài khoản.
- `Parent` – `Student` là 1-n.
- `Tutor` – `TutorCredential`, `TutorSpecialty`, `TutorPrice`, `TutorServiceArea`, `TutorAvailability` đều là 1-n.
- `TutorCredential` – `TutorSpecialty` là 1-n (một chuyên môn được chứng minh bởi tối đa một chứng chỉ).
- `StorageTier` – `Tutor` là 1-n (gói hiện hành).
- `Tutor` – `StorageTier` theo lịch sử là **n-n** → đề xuất lớp `TutorStorageSubscription`, mỗi đối tượng là một lần cấp gói cho một gia sư, có thời hạn. Quan hệ trở thành `Tutor` – `TutorStorageSubscription` 1-n và `StorageTier` – `TutorStorageSubscription` 1-n.
- `Employee` – `Tutor` là 1-n (người duyệt hồ sơ).
- `Parent` – `ClassRequest` là 1-n, phía phụ huynh tùy chọn (yêu cầu tư vấn chưa gắn phụ huynh). `Student` – `ClassRequest` là 1-n tùy chọn. `Employee` – `ClassRequest` là 1-n (người phụ trách).
- `ClassRequest` – `Tutor` là **n-n** (một lớp nhiều gia sư ứng tuyển, một gia sư ứng tuyển nhiều lớp) → đề xuất lớp `ClassApplication`.
- `Parent` – `ChatRoom`, `Tutor` – `ChatRoom` là 1-n. `ClassApplication` – `ChatRoom` là 1-1 tùy chọn (phòng chat trực tiếp không gắn ứng tuyển). `Employee` – `ChatRoom` là 1-n (nhân viên phụ trách).
- `ChatRoom` – `ProposalMessage` là 1-n; `ProposalMessage` – `ProposalScheduleSlot` là 1-n.
- `Tutor` – `Student` là **n-n** (gia sư dạy nhiều học sinh, học sinh học nhiều gia sư) → lớp `TutoringClass` nối một gia sư với một học sinh. Quan hệ trở thành `Tutor` – `TutoringClass` 1-n và `Student` – `TutoringClass` 1-n.
- `ClassRequest` – `TutoringClass` là 1-n (sau mỗi lần ghép lại sinh lớp học mới); `ProposalMessage` – `TutoringClass` là 1-1 tùy chọn.
- `TutoringClass` – `ClassSchedule`, `Lesson`, `TeachingLog`, `Payment`, `Complaint` là 1-n. `ClassSchedule` – `ScheduleException` là 1-n.
- `TutoringClass` – `TrialReport` là 1-1 tùy chọn; `TrialReport` – `TrialReportTask` là 1-1 tùy chọn; `Employee` – `TrialReportTask` là 1-n.
- `Lesson` – `LessonMaterial`, `Lesson` – `Quiz`, `Quiz` – `QuizQuestion`, `Skill` – `QuizQuestion` là 1-n.
- `Quiz` – `Student` là **n-n** (học sinh làm nhiều quiz, mỗi quiz làm nhiều lượt) → lớp `QuizAttempt`, mỗi đối tượng là một lượt làm.
- `QuizAttempt` – `QuizQuestion` là **n-n** → lớp `QuizAnswer` nối một lượt làm với một câu hỏi.
- `Student` – `ReviewDeck`, `ReviewDeck` – `ReviewCard`, `ReviewCard` – `SpacedRepetitionReview` là 1-n.
- `Payment` – `PaymentTransaction` là 1-n, phía khoản phí tùy chọn (giao dịch mồ côi); `PaymentTransaction` – `PaymentTransactionEvent` là 1-n.
- `Employee` – `PlatformFeePolicy` là 1-n (người tạo cấu hình).
- `ClassRequest` – `Complaint`, `Employee` – `Complaint` (người tiếp nhận), `Complaint` – `ComplaintAttachment`, `Payment` – `Refund`, `Complaint` – `Refund` là 1-n (một khiếu nại có thể có yêu cầu hoàn tiền bị từ chối rồi lập yêu cầu mới; quy tắc "tối đa một yêu cầu còn hiệu lực" là ràng buộc của CSDL, không phải bản số).

Không còn quan hệ n-n nào chưa tách.

#### Bước 5: Xác định quan hệ đối tượng giữa các thực thể

- **Kế thừa**: `Employee`, `Tutor`, `Student` là người dùng chuyên biệt hóa → kế thừa `User`.
- **Hợp thành** (bộ phận không tồn tại khi mất toàn thể):
  - Chứng chỉ, chuyên môn, bảng giá, khu vực dạy, lịch rảnh là thành phần hồ sơ của `Tutor`.
  - Đề xuất lớp học là thành phần của `ChatRoom`; khung lịch là thành phần của `ProposalMessage`.
  - Lịch học cố định, bài giảng, nhật ký buổi học là thành phần của `TutoringClass`; ngoại lệ lịch là thành phần của `ClassSchedule`.
  - Tài liệu và quiz là thành phần của `Lesson`; câu hỏi là thành phần của `Quiz`.
  - Thẻ ôn tập là thành phần của `ReviewDeck`.
  - Sự kiện giao dịch là thành phần của `PaymentTransaction`; tệp minh chứng là thành phần của `Complaint`.
- **Lớp liên kết**:
  - Lớp cần gia sư và gia sư liên kết tạo ra một ứng tuyển duy nhất (mỗi cặp chỉ ứng tuyển một lần) → `ClassApplication` là lớp liên kết của `ClassRequest` – `Tutor`.
  - Lượt làm và câu hỏi liên kết tạo ra một câu trả lời duy nhất (mỗi câu chỉ trả lời một lần trong một lượt) → `QuizAnswer` là lớp liên kết của `QuizAttempt` – `QuizQuestion`.
  - `QuizAttempt`, `TutoringClass`, `TutorStorageSubscription` **không** vẽ là lớp liên kết vì một cặp đối tượng có thể sinh nhiều đối tượng (nhiều lượt làm cùng quiz, nhiều lớp giữa cùng gia sư – học sinh, nhiều lần cấp cùng gói); chúng là lớp trung gian nối hai quan hệ 1-n.
- **Kết hợp**: các quan hệ còn lại (người phụ trách, người duyệt, phụ huynh của lớp cần gia sư, lớp học của khoản phí...) là kết hợp; sang pha thiết kế sẽ chuyển thành kết tập.

Lược bớt có chủ đích: đề xuất lớp học có tham chiếu tùy chọn tới học sinh đã có tài khoản và tới gia sư, nhưng gia sư suy ra được qua phòng chat và học sinh được ghi lại bằng thông tin học sinh trong đề xuất, nên biểu đồ không vẽ hai đường này. CSDL vẫn giữ hai khóa ngoại (`proposal_messages.tutor_id`, `student_id`).

Kết quả của năm bước là biểu đồ lớp thực thể pha phân tích ở mục 2.4.2.

### 2.4.2. Biểu đồ lớp pha phân tích

![Biểu đồ lớp pha phân tích](<Chương 2/Mục_2.4/Class_Diagram/Bieu_do_lop_phan_tich.png>)

*Hình 2.14. Biểu đồ lớp thực thể pha phân tích*

### 2.4.3. Biểu đồ lớp pha thiết kế

![Biểu đồ lớp pha thiết kế](<Chương 2/Mục_2.4/Class_Diagram/Bieu_do_lop_pha_thiet_ke.png>)

*Hình 2.15. Biểu đồ lớp pha thiết kế*

## 2.5. Biểu đồ tuần tự

Mục này trình bày biểu đồ tuần tự cho luồng chính của ba nghiệp vụ: đăng ký gia sư, đăng lớp tìm gia sư và phụ huynh chọn gia sư. Số thứ tự trong mỗi kịch bản trùng với số thông điệp trên biểu đồ tương ứng. Trên biểu đồ, `REST API` biểu diễn tầng tiếp nhận yêu cầu của Backend, không phải một lớp riêng. Bước tra cứu người dùng khi xác thực JWT chỉ được mô tả đầy đủ ở lần đầu của mỗi kịch bản.

### 2.5.1. Đăng ký gia sư

![Đăng ký gia sư](<Chương 2/Mục_2.5/Sequence 1,2,3/SD1-dang-ky-gia-su.png>)

*Hình 2.16. Biểu đồ tuần tự đăng ký gia sư*

Biểu đồ ở Hình 2.16 mô tả quá trình từ khi gia sư tạo tài khoản đến khi hồ sơ được duyệt, gồm ba phần: tạo tài khoản, hoàn thiện và gửi hồ sơ, duyệt hồ sơ. Tệp chứng chỉ được lưu ở MinIO, thông tin hồ sơ được lưu trong cơ sở dữ liệu. Hồ sơ chuyển từ `INCOMPLETE` sang `PENDING` khi gửi duyệt và sang `ACTIVE` khi được duyệt. Biểu đồ thể hiện Quản trị viên là người duyệt; Lễ tân cũng thực hiện được thao tác này.

**Kịch bản đăng ký gia sư**

**Tạo tài khoản**

1. Gia sư nhập thông tin đăng ký trên Frontend.
2. Frontend gửi yêu cầu `register-tutor` tới REST API.
3. REST API điều hướng yêu cầu đến lớp `AuthenticationController`.
4. `AuthenticationController` gọi phương thức `registerTutor()` của `AuthenticationService`.
5. `AuthenticationService` yêu cầu Database kiểm tra email và username.
6. Database trả kết quả email và username chưa tồn tại.
7. `AuthenticationService` lưu người dùng và hồ sơ gia sư trạng thái `INCOMPLETE`.
8. Database trả kết quả lưu thành công.
9. `AuthenticationService` tạo JWT token.
10. `AuthenticationService` trả token cho `AuthenticationController`.
11. `AuthenticationController` trả kết quả đăng ký thành công về Frontend.
12. Frontend chuyển gia sư đến trang hồ sơ.

**Hoàn thiện và gửi hồ sơ**

13. Gia sư nhập thông tin hồ sơ và chọn file chứng chỉ.
14. Frontend gửi yêu cầu tải file tới REST API.
15. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
16. SecurityFilter giải mã token và yêu cầu Database tìm người dùng.
17. Database thực hiện truy vấn.
18. Database trả dữ liệu người dùng cho SecurityFilter.
19. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `TutorProfileController`.
20. `TutorProfileController` gọi phương thức `uploadCredentialFiles()` của `TutorProfileService`.
21. `TutorProfileService` tải file lên MinIO.
22. MinIO trả về URL của file.
23. `TutorProfileService` trả danh sách URL cho `TutorProfileController`.
24. `TutorProfileController` trả URL các file về Frontend.
25. Frontend gửi yêu cầu lưu hồ sơ tới REST API.
26. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
27. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `TutorProfileController`.
28. `TutorProfileController` gọi phương thức `upsertProfile()` của `TutorProfileService`.
29. `TutorProfileService` lưu thông tin hồ sơ.
30. Database trả kết quả lưu thành công.
31. `TutorProfileService` trả hồ sơ cho `TutorProfileController`.
32. `TutorProfileController` trả kết quả lưu thành công về Frontend.
33. Frontend gửi yêu cầu gửi duyệt tới REST API.
34. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
35. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `TutorProfileController`.
36. `TutorProfileController` gọi phương thức `submitForReview()` của `TutorProfileService`.
37. `TutorProfileService` cập nhật trạng thái hồ sơ thành `PENDING`.
38. Database trả kết quả cập nhật thành công.
39. `TutorProfileService` trả hồ sơ cho `TutorProfileController`.
40. `TutorProfileController` trả kết quả gửi duyệt thành công về Frontend.
41. Frontend thông báo cho gia sư hồ sơ đang chờ duyệt.

**Duyệt hồ sơ**

42. Quản trị viên chọn duyệt hồ sơ gia sư trên Frontend.
43. Frontend gửi yêu cầu `approve` tới REST API.
44. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
45. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `AdminTutorController`.
46. `AdminTutorController` gọi phương thức `approve()` của `AdminTutorService`.
47. `AdminTutorService` cập nhật trạng thái `ACTIVE` và xác minh chứng chỉ.
48. Database trả kết quả cập nhật thành công.
49. `AdminTutorService` ghi nhật ký thao tác (audit log).
50. Database trả kết quả ghi thành công.
51. `AdminTutorService` trả hồ sơ đã duyệt cho `AdminTutorController`.
52. `AdminTutorController` trả kết quả duyệt thành công về Frontend.
53. Frontend thông báo cho Quản trị viên đã duyệt hồ sơ.

### 2.5.2. Đăng lớp tìm gia sư

![Đăng lớp tìm gia sư](<Chương 2/Mục_2.5/Sequence 1,2,3/SD2-dang-lop.png>)

*Hình 2.17. Biểu đồ tuần tự đăng lớp tìm gia sư*

Biểu đồ ở Hình 2.17 mô tả quá trình phụ huynh đăng tin và Lễ tân duyệt, đăng lớp. Tin mới có trạng thái `NEW`, chỉ khi được đăng (`OPEN`) gia sư mới ứng tuyển được. Sau khi phụ huynh gửi tin, Lễ tân gọi điện xác nhận thông tin với phụ huynh rồi mới đăng lớp. Cuộc gọi diễn ra ngoài hệ thống, nằm giữa bước 18 và bước 19 nên không xuất hiện trên biểu đồ.

**Kịch bản đăng lớp tìm gia sư**

**Điều kiện trước:** phụ huynh và lễ tân đã đăng nhập, phụ huynh đã hoàn thiện hồ sơ.

**Phụ huynh đăng tin**

1. Phụ huynh nhập thông tin tin đăng tìm gia sư trên Frontend.
2. Frontend gửi yêu cầu tạo tin đăng tới REST API.
3. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
4. SecurityFilter giải mã token và yêu cầu Database tìm người dùng.
5. Database thực hiện truy vấn.
6. Database trả dữ liệu người dùng cho SecurityFilter.
7. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `ParentController`.
8. `ParentController` gọi phương thức `create()` của `ParentPostingService`.
9. `ParentPostingService` kiểm tra hồ sơ phụ huynh và nội dung tin.
10. `ParentPostingService` chọn lễ tân phụ trách.
11. Database trả về lễ tân được chọn.
12. `ParentPostingService` lưu tin đăng với trạng thái `NEW`.
13. Database trả kết quả lưu thành công.
14. `ParentPostingService` tạo thông báo cho lễ tân và ghi nhật ký thao tác.
15. Database trả kết quả lưu thành công.
16. `ParentPostingService` trả tin đăng cho `ParentController`.
17. `ParentController` trả kết quả tạo tin thành công về Frontend.
18. Frontend thông báo cho phụ huynh tin đang chờ duyệt.

**Lễ tân duyệt và đăng lớp**

19. Lễ tân mở tin đăng, bổ sung thông tin và bấm "Đăng lớp".
20. Frontend gửi yêu cầu cập nhật tin tới REST API.
21. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
22. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `StaffClassRequestController`.
23. `StaffClassRequestController` gọi phương thức `update()` của `StaffClassRequestService`.
24. `StaffClassRequestService` cập nhật thông tin lớp.
25. Database trả kết quả cập nhật thành công.
26. `StaffClassRequestService` trả tin đăng cho `StaffClassRequestController`.
27. `StaffClassRequestController` trả kết quả lưu thành công về Frontend.
28. Frontend gửi tiếp yêu cầu `publish` tới REST API.
29. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
30. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `StaffClassRequestController`.
31. `StaffClassRequestController` gọi phương thức `publish()` của `StaffClassRequestService`.
32. `StaffClassRequestService` tìm tin đăng và người phụ trách.
33. Database trả về tin đăng.
34. `StaffClassRequestService` kiểm tra quyền và độ đầy đủ thông tin.
35. `StaffClassRequestService` cập nhật trạng thái tin thành `OPEN`.
36. Database trả kết quả cập nhật thành công.
37. `StaffClassRequestService` tạo thông báo cho phụ huynh và ghi nhật ký thao tác.
38. Database trả kết quả lưu thành công.
39. `StaffClassRequestService` trả tin đã đăng cho `StaffClassRequestController`.
40. `StaffClassRequestController` trả kết quả đăng lớp thành công về Frontend.
41. Frontend thông báo cho lễ tân đã đăng lớp.

### 2.5.3. Phụ huynh chọn gia sư

![Phụ huynh chọn gia sư](<Chương 2/Mục_2.5/Sequence 1,2,3/SD3-phu-huynh-chon-gia-su.png>)

*Hình 2.18. Biểu đồ tuần tự phụ huynh chọn gia sư*

Biểu đồ ở Hình 2.18 mô tả quá trình phụ huynh chọn một ứng viên, trao đổi qua tin nhắn và đồng ý đề xuất để tạo lớp dạy thử. Nội dung tin nhắn do Rocket.Chat lưu giữ, còn đoạn chat, đề xuất và lớp học được lưu trong cơ sở dữ liệu. Mọi tin nhắn của phụ huynh và gia sư đều được kiểm tra thông tin liên hệ như ở bước 22. Tài khoản học sinh ở bước 61 chỉ được tạo mới khi đề xuất dành cho học sinh chưa có tài khoản.

**Kịch bản phụ huynh chọn gia sư**

**Điều kiện trước:** tin đăng đang ở trạng thái `OPEN` và gia sư đã ứng tuyển.

**Mở đoạn chat**

1. Phụ huynh chọn một ứng viên và bấm "Nhắn tin".
2. Frontend gửi yêu cầu mở đoạn chat tới REST API.
3. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
4. SecurityFilter giải mã token và yêu cầu Database tìm người dùng.
5. Database thực hiện truy vấn.
6. Database trả dữ liệu người dùng cho SecurityFilter.
7. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `ChatController`.
8. `ChatController` gọi phương thức `openApplicationRoom()` của `ChatRoomService`.
9. `ChatRoomService` yêu cầu Database kiểm tra lượt ứng tuyển.
10. Database trả kết quả lượt ứng tuyển hợp lệ.
11. `ChatRoomService` yêu cầu Rocket.Chat tạo phòng chat riêng.
12. Rocket.Chat trả về mã phòng.
13. `ChatRoomService` lưu đoạn chat.
14. Database trả kết quả lưu thành công.
15. `ChatRoomService` trả `roomId` cho `ChatController`.
16. `ChatController` trả kết quả mở đoạn chat thành công về Frontend.

**Nhắn tin hai chiều**

17. Phụ huynh nhập và gửi tin nhắn.
18. Frontend gửi yêu cầu gửi tin tới REST API.
19. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
20. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `ChatController`.
21. `ChatController` gọi phương thức `send()` của `ChatMessageService`.
22. `ChatMessageService` kiểm tra thông tin liên hệ trong tin nhắn.
23. `ChatMessageService` gửi tin nhắn sang Rocket.Chat.
24. Rocket.Chat trả về mã tin nhắn.
25. `ChatMessageService` cập nhật thời điểm tin nhắn cuối của đoạn chat.
26. Database trả kết quả cập nhật thành công.
27. `ChatMessageService` đẩy tin nhắn thời gian thực (SSE) tới Frontend.
28. Frontend hiển thị tin nhắn cho gia sư.
29. Gia sư nhập và gửi tin trả lời.
30. Frontend gửi yêu cầu gửi tin tới REST API.
31. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
32. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `ChatController`.
33. `ChatController` gọi phương thức `send()` của `ChatMessageService`.
34. `ChatMessageService` gửi tin nhắn sang Rocket.Chat.
35. Rocket.Chat trả về mã tin nhắn.
36. `ChatMessageService` đẩy tin nhắn thời gian thực (SSE) tới Frontend.
37. Frontend hiển thị tin trả lời cho phụ huynh.

**Gia sư gửi đề xuất lớp**

38. Gia sư lập đề xuất lớp học trong đoạn chat.
39. Frontend gửi yêu cầu tạo đề xuất tới REST API.
40. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
41. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `ChatController`.
42. `ChatController` gọi phương thức `create()` của `ProposalService`.
43. `ProposalService` kiểm tra trùng lịch và lấy tỷ lệ phí.
44. Database trả kết quả hợp lệ.
45. `ProposalService` lưu đề xuất và lịch học.
46. Database trả kết quả lưu thành công.
47. `ProposalService` gửi thẻ đề xuất vào đoạn chat trên Rocket.Chat.
48. Rocket.Chat trả về mã tin nhắn.
49. `ProposalService` tạo thông báo cho phụ huynh.
50. Database trả kết quả lưu thành công.
51. `ProposalService` trả đề xuất cho `ChatController`.
52. `ChatController` trả kết quả gửi đề xuất thành công về Frontend.
53. Frontend hiển thị đề xuất cho phụ huynh.

**Phụ huynh đồng ý và tạo lớp**

54. Phụ huynh bấm đồng ý đề xuất.
55. Frontend gửi yêu cầu `accept` tới REST API.
56. REST API chuyển yêu cầu cho SecurityFilter để xác thực JWT token.
57. Token hợp lệ, SecurityFilter chuyển yêu cầu đến `ChatController`.
58. `ChatController` gọi phương thức `accept()` của `ProposalAcceptService`.
59. `ProposalAcceptService` khóa đề xuất, kiểm tra lịch.
60. Database trả kết quả hợp lệ.
61. `ProposalAcceptService` tạo tài khoản học sinh.
62. Database trả về mã học sinh.
63. `ProposalAcceptService` tạo lớp trạng thái `TRIAL`, lịch học và phí nháp.
64. Database trả về mã lớp.
65. `ProposalAcceptService` chuyển đề xuất sang `ACCEPTED` và tin đăng sang `MATCHED`.
66. Database trả kết quả cập nhật thành công.
67. `ProposalAcceptService` mở khóa số điện thoại phụ huynh và tạo thông báo cho hai bên.
68. Database trả kết quả lưu thành công.
69. `ProposalAcceptService` trả thông tin lớp cho `ChatController`.
70. `ChatController` trả kết quả tạo lớp thành công về Frontend.
71. Frontend thông báo cho phụ huynh đã tạo lớp dạy thử.

## 2.6. Thiết kế cơ sở dữ liệu

Dữ liệu nghiệp vụ của hệ thống được lưu trong cơ sở dữ liệu quan hệ PostgreSQL. Mục này trình bày sơ đồ cơ sở dữ liệu và mô tả chi tiết từng bảng.

### 2.6.1. Sơ đồ cơ sở dữ liệu

![Sơ đồ cơ sở dữ liệu](<Chương 2/Mục_2.6/ERD_Diagram/ERD_Diagram.png>)

*Hình 2.19. Sơ đồ cơ sở dữ liệu của hệ thống*

Sơ đồ ở Hình 2.19 gồm 50 bảng, chia thành sáu nhóm nghiệp vụ (Bảng 2.19). Trên sơ đồ, các cột kiểu `jsonb` được ghi là `text`; kiểu đúng được nêu trong phần mô tả bảng.

*Bảng 2.19. Các nhóm bảng trong cơ sở dữ liệu*

| Nhóm | Số bảng | Các bảng |
| --- | --- | --- |
| Tài khoản và xác thực | 10 | `users`, `employees`, `parents`, `students`, `student_settings`, `oauth_accounts`, `rocket_chat_accounts`, `invalidated_token`, `notifications`, `audit_logs` |
| Hồ sơ gia sư | 8 | `tutors`, `tutor_credentials`, `tutor_specialties`, `tutor_prices`, `tutor_service_areas`, `tutor_availabilities`, `storage_tiers`, `tutor_storage_subscriptions` |
| Yêu cầu lớp và lớp học | 8 | `class_requests`, `class_applications`, `classes`, `class_schedules`, `schedule_exceptions`, `trial_reports`, `trial_report_tasks`, `trial_report_task_histories` |
| Nhắn tin và đề xuất lớp học | 6 | `chat_rooms`, `chat_room_assignments`, `proposal_messages`, `proposal_schedule_slots`, `chat_pii_events`, `chat_outbox` |
| Học tập, quiz và ôn tập | 11 | `lessons`, `lesson_materials`, `teaching_logs`, `quizzes`, `quiz_questions`, `quiz_attempts`, `quiz_answers`, `skills`, `review_decks`, `review_cards`, `spaced_repetition_reviews` |
| Thanh toán và khiếu nại | 7 | `payments`, `payment_transactions`, `payment_transaction_events`, `platform_fee_policies`, `complaints`, `complaint_attachments`, `refunds` |

### 2.6.2. Mô tả chi tiết các bảng

Mỗi bảng được mô tả theo tên cột, kiểu dữ liệu, khả năng để trống (Null), giá trị mặc định, ràng buộc và ý nghĩa. Dấu `–` là không có. Kiểu dữ liệu được viết gọn: `timestamptz` là `timestamp with time zone`, `varchar` là `character varying`. `PK` là khóa chính, `FK` là khóa ngoại.

#### Nhóm 1. Tài khoản và xác thực

*Bảng 2.20. Bảng `users` – Người dùng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| username | varchar(50) | Không | – | UNIQUE | Tên đăng nhập |
| password_hash | varchar(255) | Có | – | – | Mật khẩu đã băm; trống với tài khoản không đặt mật khẩu |
| full_name | varchar(100) | Không | – | – | Họ và tên |
| email | varchar(255) | Có | – | UNIQUE | Địa chỉ email |
| phone | varchar(15) | Có | – | UNIQUE | Số điện thoại |
| date_of_birth | date | Có | – | – | Ngày sinh |
| gender | varchar(10) | Có | – | CHECK ∈ {MALE, FEMALE, OTHER} | Giới tính |
| avatar_url | varchar(500) | Có | – | – | Đường dẫn ảnh đại diện |
| role | varchar(20) | Không | – | CHECK ∈ {ADMIN, RECEPTIONIST, ACCOUNTANT, TUTOR, STUDENT, PARENT} | Vai trò trong hệ thống |
| status | varchar(20) | Không | – | CHECK ∈ {ACTIVE, INACTIVE} | Trạng thái tài khoản |
| must_change_password | boolean | Không | TRUE | – | Bắt buộc đổi mật khẩu ở lần đăng nhập tới |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng 2.21. Bảng `employees` – Nhân viên*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã nhân viên trong hệ thống, trùng mã người dùng |
| employee_code | varchar(20) | Không | – | UNIQUE | Mã số nhân viên |
| hired_date | date | Có | – | – | Ngày vào làm |

*Bảng 2.22. Bảng `parents` – Phụ huynh*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| full_name | varchar(100) | Không | – | – | Họ và tên phụ huynh |
| phone | varchar(15) | Có | – | UNIQUE | Số điện thoại |
| email | varchar(100) | Có | – | – | Địa chỉ email |
| address | varchar(500) | Có | – | – | Địa chỉ |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| user_id | bigint | Có | – | FK → users.id, xóa thì đặt null; UNIQUE | Tài khoản đăng nhập của phụ huynh (nếu có) |
| purpose | varchar(255) | Có | – | – | Mục đích học do phụ huynh nhập |
| province | varchar(100) | Có | – | – | Tỉnh/thành phố |
| district | varchar(100) | Có | – | – | Quận/huyện |
| ward | varchar(100) | Có | – | – | Phường/xã |

*Bảng 2.23. Bảng `students` – Học sinh*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã học sinh, trùng mã người dùng |
| parent_id | bigint | Không | – | FK → parents.id | Phụ huynh của học sinh |
| school | varchar(200) | Có | – | – | Trường đang học |
| grade | varchar(20) | Có | – | – | Khối lớp |
| learning_goal | text | Có | – | – | Mục tiêu học tập |
| elo | integer | Không | 1000 | CHECK ≥ 0 | Điểm Elo đánh giá năng lực |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng 2.24. Bảng `student_settings` – Cài đặt của học sinh*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| student_id | bigint | Không | – | PK; FK → students.id, xóa theo | Học sinh sở hữu cài đặt |
| auto_review_wrong | boolean | Không | TRUE | – | Tự đưa câu trả lời sai vào bộ thẻ ôn tập |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng 2.25. Bảng `oauth_accounts` – Tài khoản liên kết Google*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| user_id | bigint | Không | – | FK → users.id, xóa theo; UNIQUE | Người dùng được liên kết |
| provider | varchar(20) | Không | – | UNIQUE (provider, provider_user_id); CHECK = GOOGLE | Nhà cung cấp đăng nhập |
| provider_user_id | varchar(255) | Không | – | UNIQUE (provider, provider_user_id) | Mã người dùng phía nhà cung cấp |
| email | varchar(255) | Có | – | – | Email trả về từ nhà cung cấp |
| avatar_url | varchar(500) | Có | – | – | Ảnh đại diện từ nhà cung cấp |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.26. Bảng `rocket_chat_accounts` – Tài khoản Rocket.Chat*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| user_id | bigint | Không | – | PK; FK → users.id, xóa theo | Người dùng sở hữu tài khoản chat |
| rocket_user_id | varchar(64) | Không | – | UNIQUE | Mã người dùng bên Rocket.Chat |
| rocket_username | varchar(100) | Không | – | UNIQUE | Tên đăng nhập bên Rocket.Chat |
| provisioned_at | timestamptz | Không | now() | – | Thời điểm cấp tài khoản |

*Bảng 2.27. Bảng `invalidated_token` – JWT đã vô hiệu*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | varchar(255) | Không | – | PK | Mã JWT (jti) |
| expiry_time | timestamp(6) | Có | – | – | Thời điểm token hết hạn |

*Bảng 2.28. Bảng `notifications` – Thông báo*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| user_id | bigint | Không | – | FK → users.id, xóa theo | Người nhận thông báo |
| title | varchar(200) | Không | – | – | Tiêu đề |
| content | text | Có | – | – | Nội dung |
| link_url | varchar(500) | Có | – | – | Đường dẫn mở khi bấm thông báo |
| link_entity_type | varchar(30) | Có | – | – | Loại đối tượng liên quan |
| link_entity_id | bigint | Có | – | – | Mã đối tượng liên quan |
| is_read | boolean | Không | FALSE | – | Đã đọc hay chưa |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.29. Bảng `audit_logs` – Nhật ký thao tác*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| user_id | bigint | Không | – | FK → users.id | Người thực hiện thao tác |
| action | varchar(50) | Không | – | – | Tên thao tác |
| entity_type | varchar(30) | Không | – | – | Loại đối tượng bị tác động |
| entity_id | bigint | Không | – | – | Mã đối tượng bị tác động |
| details | jsonb | Có | – | – | Dữ liệu chi tiết của thao tác |
| ip_address | varchar(45) | Có | – | – | Địa chỉ IP |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### Nhóm 2. Hồ sơ gia sư

*Bảng 2.30. Bảng `tutors` – Gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | – | PK; FK → users.id, xóa theo | Mã gia sư, trùng mã người dùng |
| address | varchar(500) | Có | – | – | Địa chỉ hiện tại |
| university | varchar(200) | Có | – | – | Trường đại học |
| education_status | varchar(30) | Có | – | CHECK ∈ {STUDENT, GRADUATED, LECTURER} | Tình trạng học vấn |
| experience_years | smallint | Có | – | CHECK ≥ 0 | Số năm kinh nghiệm |
| bio | text | Có | – | – | Giới thiệu bản thân |
| video_url | varchar(500) | Có | – | – | Đường dẫn video giới thiệu |
| profile_status | varchar(20) | Không | – | CHECK ∈ {INCOMPLETE, PENDING, ACTIVE, INACTIVE, REJECTED} | Trạng thái hồ sơ |
| rejection_reason | text | Có | – | – | Lý do từ chối hồ sơ |
| reviewed_by | bigint | Có | – | FK → users.id | Nhân viên duyệt hồ sơ |
| reviewed_at | timestamptz | Có | – | – | Thời điểm duyệt |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| hometown | varchar(100) | Có | – | – | Quê quán |
| submitted_at | timestamptz | Có | – | – | Thời điểm gửi hồ sơ chờ duyệt |
| is_open_to_teaching | boolean | Không | TRUE | – | Đang sẵn sàng nhận lớp |
| storage_tier_id | bigint | Không | 1 | FK → storage_tiers.id | Gói lưu trữ đang dùng |
| storage_tier_expires_at | timestamptz | Có | – | – | Thời điểm gói lưu trữ hết hạn |

*Bảng 2.31. Bảng `tutor_credentials` – Chứng chỉ, thành tích của gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| credential_type | varchar(20) | Không | – | CHECK ∈ {CERTIFICATE, ACHIEVEMENT} | Loại: chứng chỉ hoặc thành tích |
| title | varchar(200) | Không | – | – | Tên chứng chỉ/thành tích |
| score | varchar(20) | Có | – | – | Điểm số đạt được |
| description | text | Có | – | – | Mô tả |
| issued_at | date | Có | – | – | Ngày cấp |
| file_url | varchar(500) | Không | – | – | Đường dẫn tệp minh chứng |
| is_verified | boolean | Không | FALSE | – | Đã được xác minh |
| verified_by | bigint | Có | – | FK → users.id | Nhân viên xác minh |
| verified_at | timestamptz | Có | – | – | Thời điểm xác minh |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.32. Bảng `tutor_specialties` – Chuyên môn giảng dạy*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| specialty | varchar(100) | Không | – | – | Chuyên môn |
| grade_level | varchar(50) | Có | – | – | Cấp lớp giảng dạy |
| credential_id | bigint | Có | – | FK → tutor_credentials.id, xóa thì đặt null | Chứng chỉ làm minh chứng |
| is_verified | boolean | Không | FALSE | – | Đã được xác minh |
| verified_by | bigint | Có | – | FK → users.id | Nhân viên xác minh |
| verified_at | timestamptz | Có | – | – | Thời điểm xác minh |

*Bảng 2.33. Bảng `tutor_prices` – Học phí của gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| teaching_mode | varchar(20) | Không | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức dạy |
| price_per_session | numeric(12,0) | Không | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| program | varchar(100) | Có | – | – | Chương trình dạy áp dụng mức phí |

*Bảng 2.34. Bảng `tutor_service_areas` – Khu vực dạy*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư sở hữu |
| province | varchar(100) | Không | – | – | Tỉnh/thành phố |
| district | varchar(100) | Có | – | – | Quận/huyện |

*Bảng 2.35. Bảng `tutor_availabilities` – Lịch rảnh của gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo; UNIQUE (tutor_id, day_of_week, time_slot) | Gia sư sở hữu |
| day_of_week | smallint | Không | – | UNIQUE (tutor_id, day_of_week, time_slot); CHECK 1–7 | Thứ trong tuần (1–7) |
| time_slot | varchar(20) | Không | – | UNIQUE (tutor_id, day_of_week, time_slot); CHECK ∈ {MORNING, AFTERNOON, EVENING} | Buổi: sáng, chiều, tối |

*Bảng 2.36. Bảng `storage_tiers` – Gói lưu trữ*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| code | varchar(10) | Không | – | UNIQUE | Mã gói |
| name | varchar(50) | Không | – | – | Tên gói |
| quota_bytes | bigint | Không | – | CHECK ≥ 0 | Dung lượng cho phép (byte) |
| is_default | boolean | Không | FALSE | – | Là gói mặc định |
| is_paid | boolean | Không | FALSE | – | Là gói trả phí |

*Bảng 2.37. Bảng `tutor_storage_subscriptions` – Lượt cấp gói lưu trữ cho gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| tutor_id | bigint | Không | – | FK → tutors.id, xóa theo | Gia sư được cấp |
| tier_id | bigint | Không | – | FK → storage_tiers.id | Gói được cấp |
| duration_months | smallint | Có | – | CHECK ∈ {1, 3, 12} | Thời hạn (tháng) |
| granted_at | timestamptz | Không | now() | – | Thời điểm cấp |
| expires_at | timestamptz | Có | – | – | Thời điểm hết hạn |
| granted_by | bigint | Có | – | FK → users.id | Người cấp gói |

#### Nhóm 3. Yêu cầu lớp và lớp học

*Bảng 2.38. Bảng `class_requests` – Lớp cần gia sư*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| parent_id | bigint | Có | – | FK → parents.id | Phụ huynh yêu cầu; trống với đơn tư vấn của khách |
| student_id | bigint | Có | – | FK → students.id | Học sinh sẽ học |
| class_requirement | text | Có | – | – | Yêu cầu về lớp học |
| teaching_mode | varchar(20) | Có | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức học |
| price_per_session | numeric(12,0) | Có | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| preferred_schedule | text | Có | – | – | Lịch học mong muốn |
| tutor_requirement | text | Có | – | – | Yêu cầu về gia sư |
| status | varchar(20) | Không | – | CHECK ∈ {NEW, OPEN, MATCHED, REMATCH, CANCELLED} | Trạng thái tin |
| cancel_reason | text | Có | – | – | Lý do hủy |
| created_by | bigint | Có | – | FK → users.id | Người tạo tin |
| handled_by | bigint | Có | – | FK → users.id | Nhân viên phụ trách |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| sessions_per_week | smallint | Có | – | CHECK > 0 | Số buổi mỗi tuần |
| fee_percentage | numeric(5,2) | Không | 40 | CHECK 0–50 | Tỷ lệ phí nhận lớp (%) |
| student_name | varchar(100) | Có | – | – | Tên học sinh (bản chụp) |
| student_grade | varchar(20) | Có | – | – | Khối lớp (bản chụp) |
| student_school | varchar(200) | Có | – | – | Trường học (bản chụp) |
| student_learning_goal | text | Có | – | – | Mục tiêu học (bản chụp) |
| source | varchar(20) | Không | 'STAFF' | CHECK ∈ {STAFF, POSTING, CONSULT} | Nguồn tạo tin |
| purpose | varchar(255) | Có | – | – | Mục đích học |
| province | varchar(100) | Có | – | – | Tỉnh/thành phố |
| district | varchar(100) | Có | – | – | Quận/huyện |
| no_applicant_reminded_at | timestamptz | Có | – | – | Thời điểm đã nhắc vì chưa có ứng viên |
| address | varchar(255) | Có | – | – | Địa chỉ học |
| gender_requirement | varchar(10) | Có | – | CHECK ∈ {MALE, FEMALE, ANY} | Yêu cầu giới tính gia sư |
| duration_type | varchar(20) | Có | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp: ngắn hạn hoặc thường xuyên |
| ward | varchar(100) | Có | – | – | Phường/xã |
| contact_name | varchar(100) | Có | – | – | Tên người liên hệ tư vấn |
| contact_phone | varchar(15) | Có | – | – | Số điện thoại liên hệ tư vấn |
| parent_hidden_at | timestamptz | Có | – | – | Thời điểm phụ huynh xóa tin khỏi danh sách của mình |
| applicant_notified_at | timestamptz | Có | – | – | Mốc thông báo ứng tuyển đã gửi gần nhất |

Ràng buộc mức bảng:

- Tin khác `NEW`, `CANCELLED` phải có `class_requirement`; tin khác `NEW`, `OPEN`, `CANCELLED` phải có `student_id`.
- Phải có `parent_id`, trừ đơn `CONSULT` ở trạng thái `NEW`/`CANCELLED` có `contact_phone`.

*Bảng 2.39. Bảng `class_applications` – Đơn ứng tuyển*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_request_id | bigint | Không | – | FK → class_requests.id, xóa theo; UNIQUE (class_request_id, tutor_id) | Lớp được ứng tuyển |
| tutor_id | bigint | Không | – | FK → tutors.id; UNIQUE (class_request_id, tutor_id) | Gia sư ứng tuyển |
| message | text | Có | – | – | Lời nhắn khi ứng tuyển |
| status | varchar(20) | Không | 'APPLIED' | CHECK ∈ {APPLIED, SELECTED, REJECTED, TERMINATED} | Trạng thái ứng tuyển |
| applied_at | timestamptz | Không | now() | – | Thời điểm ứng tuyển |

*Bảng 2.40. Bảng `classes` – Lớp học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_request_id | bigint | Có | – | FK → class_requests.id; UNIQUE khi status ∈ {TRIAL, ACTIVE} | Lớp cần gia sư sinh ra lớp này |
| tutor_id | bigint | Không | – | FK → tutors.id | Gia sư dạy |
| student_id | bigint | Không | – | FK → students.id | Học sinh học |
| class_name | varchar(200) | Có | – | – | Tên lớp |
| status | varchar(20) | Không | – | CHECK ∈ {TRIAL, ACTIVE, COMPLETED, CANCELLED, TRIAL_FAIL} | Trạng thái lớp |
| teaching_mode | varchar(20) | Không | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức học |
| active_from | date | Có | – | – | Ngày lớp bắt đầu hoạt động |
| price_per_session | numeric(12,0) | Có | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| tutor_note | text | Có | – | – | Ghi chú của gia sư |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| sessions_per_week | smallint | Có | – | CHECK > 0 | Số buổi mỗi tuần |
| trial_date | date | Có | – | – | Ngày dạy thử |
| trial_start_time | time | Có | – | – | Giờ bắt đầu dạy thử |
| trial_end_time | time | Có | – | – | Giờ kết thúc dạy thử |
| trial_teaching_mode | varchar(20) | Có | – | CHECK ∈ {ONLINE, AT_HOME} | Hình thức dạy thử |
| trial_meeting_url | varchar(500) | Có | – | – | Đường dẫn phòng học trực tuyến buổi thử |
| trial_location | varchar(500) | Có | – | – | Địa điểm dạy thử |
| proposal_id | bigint | Có | – | FK → proposal_messages.id; UNIQUE | Đề xuất lớp học sinh ra lớp này |
| class_type | varchar(20) | Có | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp: ngắn hạn hoặc thường xuyên |
| fee_percentage | numeric(5,2) | Có | – | – | Tỷ lệ phí nhận lớp đã chốt (%) |
| end_date | date | Có | – | – | Ngày kết thúc lớp |

Ràng buộc mức bảng:

- Phải có `class_request_id` hoặc `proposal_id`.
- Có giờ dạy thử thì phải có `trial_date`, `trial_end_time`; thử `ONLINE` phải có `trial_meeting_url`.
- `trial_start_time` < `trial_end_time`.

*Bảng 2.41. Bảng `class_schedules` – Lịch học cố định*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo; UNIQUE (class_id, day_of_week, start_time) | Lớp áp dụng lịch |
| day_of_week | smallint | Không | – | UNIQUE (class_id, day_of_week, start_time); CHECK 1–7 | Thứ trong tuần (1–7) |
| start_time | time | Không | – | UNIQUE (class_id, day_of_week, start_time) | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |
| valid_from | date | Không | – | – | Ngày lịch bắt đầu hiệu lực |
| valid_to | date | Có | – | – | Ngày lịch hết hiệu lực |

Ràng buộc mức bảng:

- `start_time` < `end_time`.
- `valid_to` trống hoặc ≥ `valid_from`.

*Bảng 2.42. Bảng `schedule_exceptions` – Ngoại lệ lịch học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp liên quan |
| schedule_id | bigint | Không | – | FK → class_schedules.id, xóa theo; UNIQUE (schedule_id, exception_date) | Khung lịch bị thay đổi |
| exception_date | date | Không | – | UNIQUE (schedule_id, exception_date) | Ngày của buổi bị thay đổi |
| exception_type | varchar(20) | Không | – | CHECK ∈ {CANCELLED, RESCHEDULED} | Loại: nghỉ hoặc dời lịch |
| new_date | date | Có | – | – | Ngày học mới |
| new_start_time | time | Có | – | – | Giờ bắt đầu mới |
| new_end_time | time | Có | – | – | Giờ kết thúc mới |
| reason | text | Có | – | – | Lý do |
| created_by | bigint | Có | – | FK → users.id | Người tạo ngoại lệ |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.43. Bảng `trial_reports` – Báo cáo dạy thử*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo; UNIQUE | Lớp dạy thử |
| reported_by | bigint | Không | – | FK → users.id | Người gửi báo cáo |
| outcome | varchar(10) | Không | – | CHECK ∈ {SUCCESS, FAILED} | Kết quả dạy thử |
| note | text | Có | – | – | Ghi chú |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

Ràng buộc mức bảng:

- Kết quả `FAILED` phải có `note`.

*Bảng 2.44. Bảng `trial_report_tasks` – Việc xử lý dạy thử thất bại*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| trial_report_id | bigint | Không | – | FK → trial_reports.id, xóa theo; UNIQUE | Báo cáo cần xử lý |
| status | varchar(20) | Không | 'PENDING' | CHECK ∈ {PENDING, IN_PROGRESS, RESOLVED} | Trạng thái xử lý |
| assigned_to | bigint | Có | – | FK → users.id | Nhân viên được giao |
| resolved_by | bigint | Có | – | FK → users.id | Nhân viên hoàn tất xử lý |
| resolved_at | timestamptz | Có | – | – | Thời điểm hoàn tất |
| resolution | text | Có | – | – | Kết quả xử lý |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng 2.45. Bảng `trial_report_task_histories` – Lịch sử xử lý dạy thử*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| task_id | bigint | Không | – | FK → trial_report_tasks.id, xóa theo | Việc xử lý liên quan |
| actor_id | bigint | Không | – | FK → users.id | Người thao tác |
| action | varchar(40) | Không | – | – | Thao tác đã thực hiện |
| details | jsonb | Có | – | – | Chi tiết thao tác |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

#### Nhóm 4. Nhắn tin và đề xuất lớp học

*Bảng 2.46. Bảng `chat_rooms` – Phòng chat*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_type | varchar(20) | Không | – | CHECK ∈ {DIRECT, APPLICATION} | Loại phòng: trực tiếp hoặc theo ứng tuyển |
| parent_id | bigint | Không | – | FK → parents.id; UNIQUE (parent_id, tutor_id) khi room_type = DIRECT | Phụ huynh trong phòng |
| tutor_id | bigint | Không | – | FK → tutors.id; UNIQUE (parent_id, tutor_id) khi room_type = DIRECT | Gia sư trong phòng |
| class_application_id | bigint | Có | – | FK → class_applications.id, xóa thì đặt null; UNIQUE | Đơn ứng tuyển gắn với phòng |
| rocket_room_id | varchar(64) | Không | – | UNIQUE | Mã phòng bên Rocket.Chat |
| status | varchar(20) | Không | 'ACTIVE' | CHECK ∈ {ACTIVE, CLOSED} | Trạng thái phòng |
| last_message_at | timestamptz | Có | – | – | Thời điểm tin nhắn cuối |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| assigned_staff_id | bigint | Có | – | FK → users.id | Nhân viên đang phụ trách |
| assigned_at | timestamptz | Có | – | – | Thời điểm nhận phụ trách |
| assigned_by | bigint | Có | – | FK → users.id | Người giao phụ trách |
| disabled_at | timestamptz | Có | – | – | Thời điểm vô hiệu; trống là đang mở |
| disabled_by | bigint | Có | – | FK → users.id | Người vô hiệu phòng |
| disabled_reason | varchar(500) | Có | – | – | Lý do vô hiệu |

*Bảng 2.47. Bảng `chat_room_assignments` – Lịch sử phụ trách phòng chat*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat |
| staff_id | bigint | Không | – | FK → users.id | Nhân viên phụ trách |
| assigned_by | bigint | Không | – | FK → users.id | Người thực hiện giao/gỡ |
| action | varchar(20) | Không | – | CHECK ∈ {ASSIGNED, REASSIGNED, RELEASED} | Hành động: giao, giao lại, trả lại |
| reason | varchar(500) | Có | – | – | Lý do |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.48. Bảng `proposal_messages` – Đề xuất lớp học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_id | bigint | Không | – | FK → chat_rooms.id; UNIQUE (room_id, version); UNIQUE (room_id, student_id) khi status = PENDING và có student_id; UNIQUE (room_id, lower(student_name)) khi status = PENDING và không có student_id | Phòng chat chứa đề xuất |
| tutor_id | bigint | Không | – | FK → tutors.id | Gia sư gửi đề xuất |
| version | smallint | Không | – | UNIQUE (room_id, version) | Số phiên bản đề xuất trong phòng |
| student_id | bigint | Có | – | FK → students.id; UNIQUE (room_id, student_id) khi status = PENDING và có student_id | Học sinh được đề xuất (nếu đã có tài khoản) |
| student_name | varchar(50) | Có | – | – | Tên học sinh (bản chụp) |
| student_grade | varchar(20) | Có | – | – | Khối lớp (bản chụp) |
| student_school | varchar(200) | Có | – | – | Trường học (bản chụp) |
| student_learning_goal | text | Có | – | – | Mục tiêu học (bản chụp) |
| class_type | varchar(20) | Không | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp |
| fee_percentage | numeric(5,2) | Không | – | – | Tỷ lệ phí nhận lớp (%) |
| price_per_session | numeric(12,0) | Không | – | CHECK > 0 | Học phí mỗi buổi (VND) |
| trial_date | date | Không | – | – | Ngày dạy thử |
| trial_time_from | time | Không | – | – | Giờ bắt đầu dạy thử |
| trial_time_to | time | Không | – | – | Giờ kết thúc dạy thử |
| class_mode | varchar(20) | Không | – | CHECK ∈ {AT_HOME, ONLINE} | Hình thức học |
| note | text | Có | – | – | Ghi chú |
| status | varchar(20) | Không | 'PENDING' | CHECK ∈ {PENDING, ACCEPTED, REJECTED, CANCELLED, EXPIRED} | Trạng thái đề xuất |
| rejection_reason | text | Có | – | – | Lý do từ chối |
| decided_at | timestamptz | Có | – | – | Thời điểm phụ huynh quyết định |
| rocket_message_id | varchar(64) | Có | – | UNIQUE khi có giá trị | Mã tin nhắn Rocket.Chat tương ứng |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| expires_at | timestamptz | Không | – | – | Thời điểm đề xuất hết hạn |
| learning_address | varchar(500) | Có | – | – | Địa chỉ học |
| start_date | date | Không | – | – | Ngày bắt đầu học |

Ràng buộc mức bảng:

- Phải có `student_id` hoặc `student_name`.
- `trial_time_from` < `trial_time_to`.

*Bảng 2.49. Bảng `proposal_schedule_slots` – Khung lịch của đề xuất*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| proposal_id | bigint | Không | – | PK (proposal_id, day_of_week); FK → proposal_messages.id, xóa theo | Đề xuất sở hữu khung lịch |
| day_of_week | smallint | Không | – | PK (proposal_id, day_of_week); CHECK 1–7 | Thứ trong tuần (1–7) |
| start_time | time | Không | – | – | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |

Ràng buộc mức bảng:

- `start_time` < `end_time`.

*Bảng 2.50. Bảng `chat_pii_events` – Sự kiện chặn thông tin liên hệ*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat xảy ra sự kiện |
| user_id | bigint | Có | – | FK → users.id | Người dùng liên quan |
| type | varchar(20) | Không | – | CHECK ∈ {PII_BLOCKED, PHONE_UNLOCKED, REVIEW_REINSTATED} | Loại sự kiện |
| detail | jsonb | Có | – | – | Chi tiết phát hiện |
| blocked_text | text | Có | – | – | Nội dung bị chặn |
| reviewed_by | bigint | Có | – | FK → users.id | Nhân viên xem xét |
| reviewed_at | timestamptz | Có | – | – | Thời điểm xem xét |
| review_note | text | Có | – | – | Ghi chú xem xét |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| rc_message_id | varchar(64) | Có | – | – | Mã tin nhắn Rocket.Chat bị chặn |

*Bảng 2.51. Bảng `chat_outbox` – Hàng đợi tin hệ thống gửi sang Rocket.Chat*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| event_type | varchar(40) | Không | – | – | Loại sự kiện cần gửi |
| room_id | bigint | Không | – | FK → chat_rooms.id | Phòng chat đích |
| payload | jsonb | Không | – | – | Nội dung cần gửi |
| status | varchar(20) | Không | 'PENDING' | CHECK ∈ {PENDING, SENT, FAILED} | Trạng thái gửi |
| attempts | integer | Không | 0 | – | Số lần đã thử gửi |
| next_attempt_at | timestamptz | Không | now() | – | Thời điểm thử lại tiếp theo |
| last_error | text | Có | – | – | Lỗi của lần thử gần nhất |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| sent_at | timestamptz | Có | – | – | Thời điểm gửi thành công |

#### Nhóm 5. Học tập, quiz và ôn tập

*Bảng 2.52. Bảng `lessons` – Bài giảng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo | Lớp của bài giảng |
| title | varchar(200) | Có | – | – | Tiêu đề bài giảng |
| status | varchar(20) | Không | 'SCHEDULED' | CHECK ∈ {PUBLISHED, HIDDEN} | Trạng thái hiển thị |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng 2.53. Bảng `lesson_materials` – Tài liệu bài giảng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| lesson_id | bigint | Không | – | FK → lessons.id, xóa theo | Bài giảng chứa tài liệu |
| uploaded_by | bigint | Không | – | FK → users.id | Người tải lên |
| file_name | varchar(255) | Không | – | – | Tên tệp |
| file_url | varchar(500) | Không | – | – | Đường dẫn tệp |
| file_type | varchar(20) | Có | – | CHECK ∈ {PDF, DOCX, IMAGE, AUDIO} | Loại tệp |
| file_size | bigint | Có | – | CHECK ≥ 0 | Kích thước (byte) |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.54. Bảng `teaching_logs` – Nhật ký buổi học*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id, xóa theo; UNIQUE (class_id, log_date, start_time) | Lớp được ghi nhật ký |
| log_date | date | Không | – | UNIQUE (class_id, log_date, start_time) | Ngày học |
| start_time | time | Không | – | UNIQUE (class_id, log_date, start_time) | Giờ bắt đầu |
| end_time | time | Không | – | – | Giờ kết thúc |
| knowledge | text | Có | – | – | Kiến thức đã dạy |
| homework | text | Có | – | – | Bài tập về nhà |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

Ràng buộc mức bảng:

- `start_time` < `end_time`.

*Bảng 2.55. Bảng `quizzes` – Bài quiz*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| lesson_id | bigint | Không | – | FK → lessons.id, xóa theo | Bài giảng chứa quiz |
| title | varchar(200) | Có | – | – | Tiêu đề quiz |
| status | varchar(20) | Không | – | CHECK ∈ {DRAFT, ASSIGNED} | Trạng thái: nháp hoặc đã giao |
| source | varchar(20) | Không | – | CHECK ∈ {AI_DIRECT, IMPORTED} | Nguồn tạo quiz |
| total_questions | smallint | Có | – | CHECK ≥ 0 | Tổng số câu hỏi |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

*Bảng 2.56. Bảng `quiz_questions` – Câu hỏi quiz*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| quiz_id | bigint | Không | – | FK → quizzes.id, xóa theo; UNIQUE (quiz_id, question_number) | Quiz chứa câu hỏi |
| question_number | smallint | Không | – | UNIQUE (quiz_id, question_number); CHECK > 0 | Số thứ tự câu |
| question_text | text | Không | – | – | Nội dung câu hỏi |
| option_a | varchar(500) | Không | – | – | Phương án A |
| option_b | varchar(500) | Không | – | – | Phương án B |
| option_c | varchar(500) | Không | – | – | Phương án C |
| option_d | varchar(500) | Không | – | – | Phương án D |
| correct_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Đáp án đúng |
| explanation | text | Có | – | – | Giải thích đáp án |
| cefr_level | varchar(5) | Có | – | CHECK ∈ {A1, A2, B1, B2, C1, C2} | Trình độ CEFR |
| skill_id | bigint | Có | – | FK → skills.id, xóa thì đặt null | Kỹ năng được kiểm tra |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.57. Bảng `quiz_attempts` – Lượt làm quiz*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| quiz_id | bigint | Không | – | FK → quizzes.id, xóa theo; UNIQUE (quiz_id, student_id) khi status = ACTIVE | Quiz được làm |
| student_id | bigint | Không | – | FK → students.id, xóa theo; UNIQUE (quiz_id, student_id) khi status = ACTIVE | Học sinh làm bài |
| started_at | timestamptz | Không | now() | – | Thời điểm bắt đầu |
| completed_at | timestamptz | Có | – | – | Thời điểm hoàn thành |
| status | varchar(20) | Không | – | CHECK ∈ {ACTIVE, COMPLETED} | Trạng thái lượt làm |
| correct_count | integer | Không | 0 | – | Số câu đúng |
| total_questions | integer | Không | – | – | Tổng số câu |
| elo_change | integer | Không | 0 | – | Tổng thay đổi Elo |

Ràng buộc mức bảng:

- `correct_count` ≥ 0 và `total_questions` ≥ 0.

*Bảng 2.58. Bảng `quiz_answers` – Câu trả lời trong lượt làm*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| question_id | bigint | Không | – | FK → quiz_questions.id, xóa theo; UNIQUE (attempt_id, question_id) | Câu hỏi được trả lời |
| student_id | bigint | Không | – | FK → students.id | Học sinh trả lời |
| selected_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Phương án đã chọn |
| is_correct | boolean | Không | – | – | Trả lời đúng hay sai |
| elo_before | integer | Có | – | – | Elo trước khi trả lời |
| elo_after | integer | Có | – | – | Elo sau khi trả lời |
| elo_change | integer | Có | – | – | Chênh lệch Elo |
| next_review | timestamptz | Có | – | – | Thời điểm ôn lại tiếp theo |
| review_count | smallint | Có | 0 | CHECK ≥ 0 | Số lần đã ôn |
| easiness_factor | numeric(3,2) | Có | 2.50 | CHECK 1.30–2.50 | Hệ số độ dễ |
| answered_at | timestamptz | Không | now() | – | Thời điểm trả lời |
| last_reviewed_at | timestamptz | Có | – | – | Thời điểm ôn gần nhất |
| last_rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá gần nhất |
| review_interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| attempt_id | bigint | Không | – | FK → quiz_attempts.id, xóa theo; UNIQUE (attempt_id, question_id) | Lượt làm chứa câu trả lời |

Ràng buộc mức bảng:

- Khi có `elo_before`, `elo_after`: `elo_change` = `elo_after` − `elo_before`.

*Bảng 2.59. Bảng `skills` – Kỹ năng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| skill_code | varchar(50) | Không | – | UNIQUE | Mã kỹ năng |
| skill_name | varchar(100) | Không | – | – | Tên kỹ năng |
| category | varchar(50) | Có | – | CHECK ∈ {GRAMMAR, VOCABULARY, PRONUNCIATION, READING, WRITING, LISTENING, SPEAKING} | Nhóm kỹ năng |
| description | text | Có | – | – | Mô tả |

*Bảng 2.60. Bảng `review_decks` – Bộ thẻ ôn tập*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo; UNIQUE (student_id, name) | Học sinh sở hữu |
| name | varchar(60) | Không | – | UNIQUE (student_id, name) | Tên bộ thẻ |
| is_default | boolean | Không | FALSE | – | Là bộ thẻ mặc định |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.61. Bảng `review_cards` – Thẻ ôn tập*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo; UNIQUE (student_id, deck_id, question_text, cefr_level) | Học sinh sở hữu |
| question_text | text | Không | – | UNIQUE (student_id, deck_id, question_text, cefr_level) | Nội dung câu hỏi |
| option_a | varchar(500) | Không | – | – | Phương án A |
| option_b | varchar(500) | Không | – | – | Phương án B |
| option_c | varchar(500) | Không | – | – | Phương án C |
| option_d | varchar(500) | Không | – | – | Phương án D |
| correct_answer | char(1) | Không | – | – | Đáp án đúng |
| explanation | text | Có | – | – | Giải thích đáp án |
| skill_name | varchar(100) | Có | – | – | Tên kỹ năng |
| cefr_level | varchar(10) | Có | – | UNIQUE (student_id, deck_id, question_text, cefr_level) | Trình độ CEFR |
| next_review | timestamptz | Có | – | – | Thời điểm ôn tiếp theo |
| review_count | smallint | Không | 0 | CHECK ≥ 0 | Số lần đã ôn |
| last_reviewed_at | timestamptz | Có | – | – | Thời điểm ôn gần nhất |
| last_rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá gần nhất |
| review_interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| deck_id | bigint | Không | – | FK → review_decks.id, xóa theo; UNIQUE (student_id, deck_id, question_text, cefr_level) | Bộ thẻ chứa thẻ |

*Bảng 2.62. Bảng `spaced_repetition_reviews` – Lượt ôn tập ngắt quãng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| student_id | bigint | Không | – | FK → students.id, xóa theo; UNIQUE (student_id, card_id) khi rating trống | Học sinh ôn tập |
| selected_answer | char(1) | Không | – | CHECK ∈ {A, B, C, D} | Phương án đã chọn |
| is_correct | boolean | Không | – | – | Trả lời đúng hay sai |
| rating | varchar(10) | Có | – | CHECK ∈ {AGAIN, HARD, GOOD, EASY} | Mức tự đánh giá |
| answered_at | timestamptz | Không | now() | – | Thời điểm trả lời |
| rated_at | timestamptz | Có | – | – | Thời điểm tự đánh giá |
| next_review | timestamptz | Có | – | – | Thời điểm ôn tiếp theo |
| interval_seconds | integer | Có | – | CHECK > 0 | Khoảng cách ôn lại (giây) |
| card_id | bigint | Không | – | FK → review_cards.id, xóa theo; UNIQUE (student_id, card_id) khi rating trống | Thẻ được ôn |

Ràng buộc mức bảng:

- `rating`, `rated_at`, `next_review`, `interval_seconds` cùng trống hoặc cùng có giá trị.

#### Nhóm 6. Thanh toán và khiếu nại

*Bảng 2.63. Bảng `payments` – Khoản phí nhận lớp*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Không | – | FK → classes.id | Lớp phát sinh khoản phí |
| payer_type | varchar(20) | Không | – | CHECK ∈ {TUTOR, PARENT} | Bên trả phí |
| fee_percentage | numeric(5,2) | Có | – | CHECK 0–50 | Tỷ lệ phí đã chốt (%) |
| amount | numeric(12,0) | Có | – | CHECK ≥ 0 | Số tiền phải trả (VND) |
| payment_method | varchar(20) | Có | – | CHECK = PAYOS_QR | Phương thức thanh toán |
| status | varchar(20) | Không | – | CHECK ∈ {UNPAID, PENDING, PAID, FAILED, CANCELLED, EXPIRED} | Trạng thái khoản phí |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| paid_at | timestamptz | Có | – | – | Thời điểm thanh toán |
| paid_transaction_id | bigint | Có | – | UNIQUE khi có giá trị | Giao dịch đã đóng khoản phí (không có khóa ngoại) |

Ràng buộc mức bảng:

- `PAID` phải có `paid_at`, `paid_transaction_id`; chưa `PAID` thì `paid_transaction_id` trống.

*Bảng 2.64. Bảng `payment_transactions` – Giao dịch thanh toán*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| payment_id | bigint | Có | – | FK → payments.id | Khoản phí liên kết |
| provider | varchar(20) | Không | – | UNIQUE (provider, provider_order_code); CHECK = PAYOS | Cổng thanh toán |
| provider_order_code | varchar(100) | Không | – | UNIQUE (provider, provider_order_code) | Mã đơn phía cổng thanh toán |
| requested_amount | numeric(12,0) | Không | – | – | Số tiền yêu cầu (VND) |
| received_amount | numeric(12,0) | Có | – | – | Số tiền thực nhận (VND) |
| payer_account | varchar(200) | Có | – | – | Tài khoản người chuyển |
| transfer_description | text | Có | – | – | Nội dung chuyển khoản |
| status | varchar(20) | Không | – | CHECK ∈ {PENDING, PAID, FAILED, CANCELLED, EXPIRED, ORPHAN, ANOMALY, REFUNDED} | Trạng thái giao dịch |
| raw_payload | jsonb | Có | – | – | Dữ liệu gốc từ cổng thanh toán |
| anomaly_note | text | Có | – | – | Ghi chú bất thường |
| linked_by | bigint | Có | – | FK → users.id | Nhân viên liên kết thủ công |
| linked_at | timestamptz | Có | – | – | Thời điểm liên kết |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| notified_at | timestamptz | Có | – | – | Thời điểm nhận thông báo từ cổng thanh toán |
| paid_at | timestamptz | Có | – | – | Thời điểm thanh toán thành công |
| cancelled_at | timestamptz | Có | – | – | Thời điểm hủy |
| expired_at | timestamptz | Có | – | – | Thời điểm ghi nhận hết hạn |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| expires_at | timestamptz | Có | – | – | Hạn thanh toán |
| checkout_url | text | Có | – | – | Đường dẫn trang thanh toán |
| qr_code | text | Có | – | – | Dữ liệu mã QR |

Ràng buộc mức bảng:

- `requested_amount` ≥ 0; `received_amount` trống hoặc ≥ 0.

*Bảng 2.65. Bảng `payment_transaction_events` – Sự kiện của giao dịch*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| transaction_id | bigint | Không | – | FK → payment_transactions.id, xóa theo; UNIQUE (transaction_id, provider_event_id) khi provider_event_id có giá trị | Giao dịch liên quan |
| previous_status | varchar(20) | Có | – | – | Trạng thái trước |
| new_status | varchar(20) | Không | – | – | Trạng thái sau |
| event_type | varchar(40) | Không | – | – | Loại sự kiện |
| provider_event_id | varchar(150) | Có | – | UNIQUE (transaction_id, provider_event_id) khi provider_event_id có giá trị | Mã sự kiện phía cổng thanh toán |
| idempotency_key | varchar(200) | Không | – | UNIQUE | Khóa chống xử lý trùng |
| normalized_payload | jsonb | Có | – | – | Dữ liệu sự kiện đã chuẩn hóa |
| actor_id | bigint | Có | – | FK → users.id | Người thao tác (trống nếu do hệ thống) |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.66. Bảng `platform_fee_policies` – Chính sách phí nền tảng*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_type | varchar(20) | Không | – | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp áp dụng |
| fee_percentage | numeric(5,2) | Không | – | CHECK 0–50 | Tỷ lệ phí (%) |
| effective_from | timestamptz | Không | now() | – | Thời điểm bắt đầu hiệu lực |
| active | boolean | Không | TRUE | – | Đang áp dụng |
| created_by | bigint | Có | – | FK → users.id | Người tạo chính sách |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.67. Bảng `complaints` – Khiếu nại*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| class_id | bigint | Có | – | FK → classes.id | Lớp bị khiếu nại |
| complainant_name | varchar(100) | Không | – | – | Tên người khiếu nại |
| complainant_phone | varchar(15) | Không | – | – | Số điện thoại người khiếu nại |
| complainant_role | varchar(20) | Không | – | CHECK ∈ {PARENT, TUTOR, STUDENT} | Vai trò người khiếu nại |
| complaint_type | varchar(30) | Không | – | CHECK ∈ {REFUND, NON_REFUND} | Loại: hoàn tiền hoặc không hoàn tiền |
| complaint_content | text | Không | – | – | Nội dung khiếu nại |
| status | varchar(20) | Không | – | CHECK ∈ {PENDING, PROCESSING, RESOLVED, CANCELLED} | Trạng thái xử lý |
| resolution | text | Có | – | – | Kết quả giải quyết |
| received_by | bigint | Không | – | FK → users.id | Nhân viên tiếp nhận |
| resolved_by | bigint | Có | – | FK → users.id | Nhân viên giải quyết |
| resolved_at | timestamptz | Có | – | – | Thời điểm giải quyết |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |
| class_request_id | bigint | Không | – | FK → class_requests.id | Lớp cần gia sư liên quan |
| request_outcome | varchar(20) | Có | – | – | Hướng xử lý tin: tìm lại gia sư hoặc hủy |

Ràng buộc mức bảng:

- `request_outcome` ∈ {REMATCH, CANCELLED}, chỉ có khi khiếu nại `NON_REFUND` đã `RESOLVED`.
- Khiếu nại `REFUND` phải có `class_id`.
- Trạng thái `RESOLVED` phải có `resolved_by`, `resolved_at`.

*Bảng 2.68. Bảng `complaint_attachments` – Tệp đính kèm khiếu nại*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| complaint_id | bigint | Không | – | FK → complaints.id, xóa theo | Khiếu nại chứa tệp |
| file_url | varchar(500) | Không | – | – | Đường dẫn tệp |
| file_name | varchar(255) | Có | – | – | Tên tệp |
| uploaded_by | bigint | Không | – | FK → users.id | Người tải lên |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |

*Bảng 2.69. Bảng `refunds` – Hoàn tiền*

| Cột | Kiểu | Null | Mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|
| id | bigint | Không | Tự tăng | PK | Mã định danh |
| complaint_id | bigint | Không | – | FK → complaints.id; UNIQUE khi status ∈ {PENDING, PAID} | Khiếu nại phát sinh hoàn tiền |
| payment_id | bigint | Không | – | FK → payments.id | Khoản phí được hoàn |
| requested_amount | numeric(12,0) | Không | – | CHECK > 0 | Số tiền đề xuất hoàn (VND) |
| approved_amount | numeric(12,0) | Có | – | – | Số tiền được duyệt (VND) |
| recipient_name | varchar(100) | Không | – | – | Tên người nhận |
| bank_name | varchar(100) | Không | – | – | Ngân hàng nhận |
| bank_account_number | varchar(30) | Không | – | – | Số tài khoản nhận |
| status | varchar(20) | Không | 'PENDING' | CHECK ∈ {PENDING, PAID, REJECTED} | Trạng thái hoàn tiền |
| reject_reason | text | Có | – | – | Lý do từ chối |
| proof_url | varchar(500) | Có | – | – | Đường dẫn minh chứng chuyển tiền |
| requested_by | bigint | Không | – | FK → users.id | Người lập đề xuất |
| processed_by | bigint | Có | – | FK → users.id | Người xử lý |
| processed_at | timestamptz | Có | – | – | Thời điểm xử lý |
| created_at | timestamptz | Không | now() | – | Thời điểm tạo bản ghi |
| updated_at | timestamptz | Không | now() | – | Thời điểm cập nhật gần nhất |

Ràng buộc mức bảng:

- `approved_amount` trống hoặc > 0 và ≤ `requested_amount`.
- `PAID` phải có `approved_amount`, `proof_url`, `processed_by`, `processed_at`.
- `REJECTED` phải có `reject_reason`.
- `processed_by` khác `requested_by`.

## 2.7. Kết luận chương 2

Chương 2 đã phân tích và thiết kế hệ thống EnglishPath, đi từ yêu cầu nghiệp vụ đến cấu trúc dữ liệu.

Về phân tích yêu cầu, chương đã mô tả hệ thống với hai mảng vận hành và giảng dạy, xác định bảy tác nhân, quy trình nghiệp vụ tổng thể gồm năm giai đoạn và các yêu cầu phi chức năng. Các chức năng được thể hiện qua biểu đồ use case tổng quát và tám use case đặc trưng kèm kịch bản.

Về hành vi của hệ thống, bốn máy trạng thái của hồ sơ gia sư, đơn lớp cần gia sư, lớp học và đề xuất lớp học quy định các đường chuyển trạng thái hợp lệ. Ba biểu đồ tuần tự làm rõ sự phối hợp giữa các thành phần trong các luồng đăng ký gia sư, đăng lớp tìm gia sư và phụ huynh chọn gia sư.

Về cấu trúc, 40 lớp thực thể được trích rút từ mô tả hệ thống, sau đó được biểu diễn bằng biểu đồ lớp ở pha phân tích và pha thiết kế. Cơ sở dữ liệu gồm 50 bảng, chia thành sáu nhóm nghiệp vụ, với các khóa và ràng buộc được mô tả cho từng bảng.

Các kết quả này là cơ sở để Chương 3 trình bày kiến trúc và giải pháp kỹ thuật của hệ thống.
