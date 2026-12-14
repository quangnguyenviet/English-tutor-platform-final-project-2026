## 2.2. Biểu đồ use case

### 2.2.1. Biểu đồ use case tổng quát

Hình 2.1 thể hiện các tác nhân và nhóm chức năng chính của hệ thống. Tác nhân *thành viên* là tác nhân tổng quát của mọi người dùng có tài khoản; *nhân viên* tổng quát cho nhân viên hỗ trợ và kế toán; quản trị viên kế thừa quyền của cả nhân viên hỗ trợ và kế toán.

![Biểu đồ use case tổng quát](<UC_Diagram/UC tong quan - EnglishPath.png>)

*Hình 2.1. Biểu đồ use case tổng quát*

Bảng 2.6 mô tả chi tiết các chức năng theo từng đối tượng.

*Bảng 2.6. Mô tả các chức năng của hệ thống*

| STT | Đối tượng | Tên chức năng | Mô tả |
| --- | --- | --- | --- |
| 1 | Thành viên | Đăng nhập | Xác thực người dùng và mở cổng theo vai trò |
| 2 | Thành viên | Đổi mật khẩu | Thay mật khẩu của tài khoản đang đăng nhập |
| 3 | Khách | Đăng ký làm gia sư | Tạo tài khoản gia sư để bắt đầu hoàn thiện hồ sơ |
| 4 | Khách, phụ huynh | Tìm kiếm và xem hồ sơ gia sư | Tra cứu gia sư đang hoạt động và xem thông tin chi tiết |
| 5 | Khách, phụ huynh | Gửi yêu cầu tư vấn | Để lại họ tên, số điện thoại để trung tâm liên hệ tư vấn tìm gia sư |
| 6 | Phụ huynh | Đăng tin tìm gia sư | Nhập nhu cầu học của con để trung tâm duyệt và đăng |
| 7 | Phụ huynh | Phản hồi đề xuất lớp học | Đồng ý hoặc từ chối đề xuất do gia sư gửi |
| 8 | Phụ huynh, gia sư | Nhắn tin trao đổi lớp học | Trao đổi trên nền tảng về nhu cầu, học phí, lịch học |
| 9 | Gia sư | Thiết lập hồ sơ gia sư | Khai thông tin, bằng cấp, học phí và gửi duyệt |
| 10 | Gia sư | Ứng tuyển lớp cần gia sư | Xem các lớp đang tuyển, gửi hoặc hủy đơn ứng tuyển |
| 11 | Gia sư | Gửi đề xuất lớp học | Đề xuất học sinh, lịch học, học phí cho phụ huynh |
| 12 | Gia sư | Thanh toán phí nhận lớp | Xem khoản phí và thanh toán bằng mã QR |
| 13 | Gia sư | Quản lý lịch dạy và dạy thử | Thiết lập ca dạy thử, báo cáo kết quả, chốt lịch cố định |
| 14 | Gia sư | Quản lý bài giảng và nhật ký buổi học | Quản lý bài giảng, tài liệu và ghi nội dung đã dạy |
| 15 | Gia sư | Soạn và giao quiz | Soạn quiz thủ công, nhập từ JSON hoặc có trợ lý AI, rồi giao cho học sinh |
| 16 | Học sinh | Xem lịch học và bài giảng | Xem lịch, bài giảng, tài liệu của lớp |
| 17 | Học sinh | Làm quiz | Trả lời câu hỏi, nộp bài và xem kết quả |
| 18 | Học sinh | Ôn tập ngắt quãng câu hỏi đã lưu | Ôn lại các câu hỏi đã lưu|
| 19 | Nhân viên | Theo dõi khoản phí nhận lớp | Tra cứu trạng thái các khoản phí |
| 20 | Nhân viên hỗ trợ | Quản lý lớp cần gia sư | Tạo, duyệt, đăng, hủy lớp và chọn gia sư |
| 21 | Nhân viên hỗ trợ | Duyệt và quản lý hồ sơ gia sư | Duyệt hoặc từ chối hồ sơ, quản lý trạng thái gia sư |
| 22 | Nhân viên hỗ trợ | Xử lý dạy thử thất bại | Thực hiện lựa chọn ghép lại hoặc hủy của phụ huynh |
| 23 | Nhân viên hỗ trợ | Giám sát hội thoại | Xem, nhận phụ trách và nhắn tin trong phòng chat |
| 24 | Kế toán | Xử lý giao dịch PayOS bất thường | Đối chiếu và gắn thủ công giao dịch không khớp |
| 25 | Quản trị viên | Quản lý nhân sự | Thêm nhân sự, thay đổi trạng thái tài khoản |
| 26 | Quản trị viên | Cấu hình tỷ lệ phí nhận lớp | Thiết lập tỷ lệ phí theo loại lớp |
| 27 | Nhân viên hỗ trợ, quản trị viên | Tiếp nhận và giải quyết khiếu nại | Lập đơn hủy lớp hoặc ghép lại gia sư, xác minh tình huống, xử lý đơn |
| 28 | Kế toán, quản trị viên | Chuyển khoản theo khiếu nại | Chuyển các khoản phát sinh, nộp biên lai hoặc trả lại khi sai thông tin |

Các mục 2.2.2 đến 2.2.10 trình bày chín use case đặc trưng. Mỗi mục gồm biểu đồ use case phân rã, mô tả biểu đồ và kịch bản.

### 2.2.2. UC-01: Đăng tin tìm gia sư và duyệt tin

![UC-01](<UC_Diagram/UC01 - Dang tin tim gia su va duyet tin.png>)

*Hình 2.2. Biểu đồ use case UC-01: Đăng tin tìm gia sư và duyệt tin*

Biểu đồ có hai tác nhân là phụ huynh và nhân viên hỗ trợ. *Đăng tin tìm gia sư* bao gồm (include) đăng nhập và kiểm tra số điện thoại phụ huynh; phụ huynh cũng có thể chỉ để lại yêu cầu tư vấn. Từ *Xem tin của tôi*, phụ huynh có thể mở rộng (extend) sang xem danh sách ứng viên hoặc hủy, đóng tin. Từ *Xem tin đăng chờ duyệt*, nhân viên hỗ trợ có thể sửa thông tin, duyệt tin hoặc hủy tin kèm lý do; hủy tin luôn kèm thông báo kết quả cho phụ huynh.

*Bảng 2.7. Kịch bản UC-01*

| Mã UC | UC-01 |
| --- | --- |
| **Tên UC** | Đăng tin tìm gia sư và duyệt tin |
| **Actor** | Phụ huynh, nhân viên hỗ trợ hoặc quản trị viên. |
| **Mô tả** | Phụ huynh đăng tin tìm gia sư tiếng Anh cho con. Trung tâm kiểm tra và đăng tin để gia sư xem và ứng tuyển. |
| **Tiền điều kiện** | • Phụ huynh đã đăng nhập bằng Google hoặc số điện thoại.<br>• Phụ huynh đang ở trang **Tin của tôi**.<br>• Nhân viên hỗ trợ hoặc quản trị viên đã đăng nhập để duyệt tin. |
| **Hậu điều kiện** | • Tin xuất hiện trong **Tin của tôi** của phụ huynh.<br>• Tin có một nhân viên hỗ trợ phụ trách; chỉ người này và quản trị viên được thao tác trên tin.<br>• Tin được duyệt có trạng thái **Đang nhận ứng tuyển** và gia sư xem được.<br>• Phụ huynh nhận thông báo lớp đã được duyệt. |
| **Kịch bản chính** | 1. Phụ huynh chọn **Đăng tin mới**.<br>2. Hệ thống kiểm tra phụ huynh đã có số điện thoại và hiển thị form nhập gồm 4 bước.<br>3. Phụ huynh nhập lần lượt: thông tin con (họ tên, khối lớp, mục đích học), yêu cầu gia sư (số buổi mỗi tuần), lớp học (hình thức, học phí mỗi buổi) và địa điểm (tỉnh/thành, phường/xã, địa chỉ), sau đó chọn **Gửi tin**.<br>4. Hệ thống kiểm tra thông tin, lưu tin ở trạng thái **Chờ duyệt**, phân công một nhân viên hỗ trợ phụ trách và thông báo cho nhân viên hỗ trợ đó.<br>5. Nhân viên hỗ trợ phụ trách gọi điện cho phụ huynh để xác nhận thông tin lớp.<br>6. Nhân viên hỗ trợ mở tin ở mục **Chờ xử lý** và chọn **Đăng lớp**.<br>7. Hệ thống hiển thị form thông tin của tin để kiểm tra.<br>8. Nhân viên hỗ trợ bổ sung hoặc chỉnh sửa thông tin và chọn **Lưu và đăng lớp**.<br>9. Hệ thống kiểm tra thông tin bắt buộc, chuyển tin sang **Đang nhận ứng tuyển** và thông báo cho phụ huynh. |
| **Kịch bản thay thế** | **A1. Phụ huynh chưa có số điện thoại**<br>1. Hệ thống hiển thị yêu cầu cập nhật số điện thoại ngay trong cửa sổ đang mở.<br>2. Phụ huynh nhập và lưu số điện thoại.<br>3. Hệ thống hiển thị form đăng tin để tiếp tục.<br>**A2. Phụ huynh đã có hồ sơ con**<br>1. Phụ huynh chọn con trong danh sách ở bước đầu.<br>2. Hệ thống lấy họ tên và khối lớp theo hồ sơ.<br>**A3. Trung tâm không duyệt tin**<br>1. Nhân viên hỗ trợ chọn **Hủy lớp**, nhập lý do và xác nhận.<br>2. Hệ thống chuyển tin sang **Đã hủy**; phụ huynh xem được lý do trong **Tin của tôi**.<br>**A4. Phụ huynh hủy, đóng hoặc xóa tin**<br>1. Phụ huynh chọn **Hủy tin** (đang chờ duyệt), **Đóng tin** (đang nhận ứng tuyển) hoặc **Xóa tin** (chờ duyệt hoặc đã hủy).<br>2. Hệ thống yêu cầu xác nhận.<br>3. Phụ huynh xác nhận.<br>4. Hệ thống đóng hoặc xóa tin khỏi danh sách và thông báo cho gia sư đang chờ kết quả, nếu có.<br>**A5. Nhân viên hỗ trợ không phụ trách xem tin**<br>1. Nhân viên hỗ trợ không phụ trách mở tin đã đăng.<br>2. Hệ thống chỉ cho xem, không cho thao tác và không hiển thị đoạn chat. Tin chờ duyệt không hiển thị với người này.<br>**A6. Đổi nhân viên hỗ trợ phụ trách tin**<br>1. Quản trị viên chọn **Đổi nhân viên hỗ trợ** trên tin và chọn người mới.<br>2. Hệ thống chuyển tin và mọi đoạn chat của tin cho người mới.<br>**A7. Phụ huynh để lại yêu cầu tư vấn**<br>1. Người cần tìm gia sư để lại họ tên và số điện thoại, không điền form đăng tin.<br>2. Hệ thống tạo đơn tư vấn ở trạng thái chờ xử lý.<br>3. Nhân viên hỗ trợ gọi điện tư vấn, bổ sung thông tin rồi đăng lớp. |
| **Ngoại lệ** | **E1. Thông tin thiếu hoặc không hợp lệ**<br>1. Hệ thống báo lỗi ngay tại bước đang nhập, ví dụ học phí dưới 10.000₫ hoặc học tại nhà chưa có địa chỉ.<br>2. Phụ huynh sửa và tiếp tục.<br>**E2. Mục đích học hoặc mô tả có thông tin liên hệ**<br>1. Hệ thống không nhận tin nếu có số điện thoại, email hoặc liên kết mạng xã hội.<br>2. Phụ huynh xóa thông tin đó và gửi lại.<br>**E3. Tin chưa đủ thông tin để đăng**<br>1. Hệ thống không đăng tin khi thiếu học sinh, yêu cầu lớp, hình thức học hoặc học phí.<br>2. Nhân viên hỗ trợ bổ sung rồi đăng lại. |

### 2.2.3. UC-02: Ứng tuyển và chọn gia sư

![UC-02](<UC_Diagram/UC02 - Ung tuyen va chon gia su.png>)

*Hình 2.3. Biểu đồ use case UC-02: Ứng tuyển và chọn gia sư*

Gia sư xem các lớp cần gia sư, ứng tuyển và theo dõi các lớp đã ứng tuyển. *Ứng tuyển lớp* bao gồm việc kiểm tra lớp còn nhận ứng tuyển; hủy ứng tuyển là chức năng mở rộng. Phụ huynh xem danh sách ứng tuyển, từ đó xem hồ sơ hoặc nhắn tin với từng gia sư, và có thể hủy lớp cần gia sư.

*Bảng 2.8. Kịch bản UC-02*

| Mã UC | UC-02 |
| --- | --- |
| **Tên UC** | Ứng tuyển và chọn gia sư |
| **Actor** | Gia sư, phụ huynh, nhân viên hỗ trợ hoặc quản trị viên. |
| **Mô tả** | Gia sư ứng tuyển vào tin đang tuyển. Phụ huynh xem ứng viên, chọn gia sư quan tâm và bắt đầu trò chuyện. |
| **Tiền điều kiện** | • Tin đang nhận ứng tuyển và đã có nhân viên hỗ trợ phụ trách.<br>• Gia sư đã đăng nhập, hồ sơ đang hoạt động.<br>• Gia sư đang bật **Đang mở nhận lớp**.<br>• Phụ huynh là chủ của tin. |
| **Hậu điều kiện** | • Đơn ứng tuyển được ghi nhận.<br>• Cuộc trò chuyện giữa phụ huynh và gia sư được chọn đã mở.<br>• Nhân viên hỗ trợ phụ trách tin được gán vào cuộc trò chuyện. |
| **Kịch bản chính** | 1. Gia sư mở danh sách lớp đang tuyển và chọn một lớp.<br>2. Hệ thống hiển thị chi tiết lớp.<br>3. Gia sư chọn **Ứng tuyển nhận lớp**, nhập lời nhắn (không bắt buộc) và chọn **Xác nhận gửi đơn**.<br>4. Hệ thống ghi nhận đơn ở trạng thái **Chờ duyệt** và thông báo cho phụ huynh và nhân viên hỗ trợ phụ trách.<br>5. Phụ huynh mở tin của mình và chọn **Xem ứng viên**.<br>6. Hệ thống hiển thị danh sách ứng viên kèm hồ sơ và lời nhắn.<br>7. Phụ huynh chọn một gia sư và chọn **Nhắn tin**.<br>8. Hệ thống mở cuộc trò chuyện và gán nhân viên hỗ trợ phụ trách tin vào đó. |
| **Kịch bản thay thế** | **A1. Gia sư hủy đơn ứng tuyển**<br>1. Gia sư chọn **Hủy đơn ứng tuyển** khi tin chưa chọn gia sư và xác nhận.<br>2. Hệ thống gỡ gia sư khỏi danh sách ứng viên.<br>**A2. Trung tâm chọn gia sư**<br>1. Nhân viên hỗ trợ phụ trách chọn **Danh sách ứng tuyển** của tin.<br>2. Hệ thống hiển thị các gia sư đã ứng tuyển.<br>3. Nhân viên hỗ trợ chọn **Chọn gia sư** và xác nhận.<br>4. Hệ thống tạo lớp học thử, tạo tài khoản học sinh nếu chưa có và thông báo cho các gia sư. |
| **Ngoại lệ** | **E1. Tin không còn nhận ứng tuyển**<br>1. Hệ thống báo tin không còn mở và không ghi nhận đơn.<br>**E2. Gia sư không đủ điều kiện**<br>1. Hệ thống không cho ứng tuyển và hướng dẫn gia sư hoàn tất hồ sơ hoặc bật nhận lớp.<br>**E3. Gia sư đã ứng tuyển, bị từ chối hoặc đã bị loại**<br>1. Hệ thống không cho ứng tuyển lại và thông báo lý do.<br>**E4. Chưa có ứng viên**<br>1. Hệ thống báo cho phụ huynh chưa có gia sư ứng tuyển và sẽ thông báo khi có. |

### 2.2.4. UC-03: Nhắn tin và đề xuất lớp học

![UC-03](<UC_Diagram/UC03 - Nhan tin va de xuat lop hoc.png>)

*Hình 2.4. Biểu đồ use case UC-03: Nhắn tin và đề xuất lớp học*

Phụ huynh mở phòng chat trực tiếp với gia sư (có kiểm tra số điện thoại) hoặc với ứng viên của tin. Hai bên gửi và xem tin nhắn. Gia sư tạo đề xuất, trong đó hệ thống kiểm tra trùng lịch của gia sư và học sinh, và có thể rút đề xuất. Phụ huynh đồng ý hoặc từ chối; khi đồng ý, hệ thống kiểm tra tài khoản học sinh, tạo lớp dạy thử và mở khóa số điện thoại phụ huynh.

*Bảng 2.9. Kịch bản UC-03*

| Mã UC | UC-03 |
| --- | --- |
| **Tên UC** | Nhắn tin và đề xuất lớp học |
| **Actor** | Phụ huynh, gia sư, nhân viên hỗ trợ hoặc quản trị viên. |
| **Mô tả** | Phụ huynh trò chuyện với gia sư đã ứng tuyển vào tin của mình, có nhân viên hỗ trợ phụ trách tin theo dõi. Gia sư gửi đề xuất lớp học. Khi phụ huynh đồng ý, lớp học thử được tạo. |
| **Tiền điều kiện** | • Phụ huynh đã đăng nhập và là chủ của tin.<br>• Gia sư đã ứng tuyển vào tin, hồ sơ đang hoạt động.<br>• Tin đang nhận ứng tuyển và đã có nhân viên hỗ trợ phụ trách. |
| **Hậu điều kiện** | • Nội dung trao đổi được lưu trong cuộc trò chuyện.<br>• Lớp học thử được tạo kèm lịch học theo đề xuất.<br>• Gia sư xem được số điện thoại của phụ huynh.<br>• Khoản phí nhận lớp của gia sư được ghi nhận.<br>• Tin chuyển sang **Đã có lớp**. |
| **Kịch bản chính** | 1. Phụ huynh chọn **Nhắn tin** với một ứng viên của tin.<br>2. Hệ thống kiểm tra số điện thoại, mở cuộc trò chuyện, gán nhân viên hỗ trợ phụ trách tin vào đó và hiển thị **Lưu ý trước khi trò chuyện**.<br>3. Phụ huynh chọn **Tôi đã hiểu và đồng ý**.<br>4. Hệ thống hiển thị khung trò chuyện.<br>5. Phụ huynh và gia sư nhắn tin trao đổi về nhu cầu, học phí và lịch học.<br>6. Hệ thống kiểm tra nội dung và chuyển tin nhắn cho bên còn lại.<br>7. Gia sư chọn **Tạo đề xuất**, nhập học sinh, loại lớp, học phí, lịch học, ngày bắt đầu, hình thức dạy và chọn **Gửi đề xuất**.<br>8. Hệ thống kiểm tra lịch, tính buổi học thử, hiển thị đề xuất trong cuộc trò chuyện và thông báo cho phụ huynh.<br>9. Phụ huynh xem đề xuất và chọn **Đồng ý**.<br>10. Hệ thống tạo lớp học thử và tạo tài khoản học sinh nếu là học sinh mới.<br>11. Hệ thống mở số điện thoại của phụ huynh cho gia sư và thông báo cho hai bên. |
| **Kịch bản thay thế** | **A1. Phụ huynh từ chối đề xuất**<br>1. Phụ huynh chọn **Từ chối**, nhập lý do (không bắt buộc) và xác nhận.<br>2. Hệ thống báo cho gia sư; hai bên tiếp tục trao đổi và có thể có đề xuất mới.<br>**A2. Gia sư rút đề xuất**<br>1. Gia sư chọn **Rút đề xuất**, nhập lý do từ 5 ký tự và xác nhận.<br>2. Hệ thống hủy đề xuất và ghi lý do vào cuộc trò chuyện.<br>**A3. Đề xuất hết hiệu lực**<br>1. Đề xuất quá 7 ngày chưa được phản hồi, cuộc trò chuyện bị khóa hoặc tin đã chọn gia sư khác.<br>2. Hệ thống đánh dấu đề xuất hết hiệu lực.<br>**A4. Trung tâm hỗ trợ và kiểm soát cuộc trò chuyện**<br>1. Nhân viên hỗ trợ phụ trách tin hoặc quản trị viên mở cuộc trò chuyện và nhắn cho cả hai hoặc riêng một bên.<br>2. Hệ thống hiển thị tin cho đúng người nhận; phụ huynh hoặc gia sư có thể **Trả lời riêng nhân viên hỗ trợ**.<br>3. Khi cần, người phụ trách chọn **Vô hiệu đoạn chat** và nhập lý do.<br>4. Hệ thống không cho hai bên mở đoạn chat cho đến khi được mở lại.<br>**A5. Đổi nhân viên hỗ trợ của một đoạn chat**<br>1. Quản trị viên chọn **Đổi nhân viên hỗ trợ** trong đoạn chat.<br>2. Hệ thống chỉ đổi người phụ trách đoạn chat đó; người phụ trách tin giữ nguyên.<br>**A6. Chat trực tiếp từ hồ sơ gia sư**<br>1. Phụ huynh chọn **Nhắn tin** trên hồ sơ một gia sư.<br>2. Hệ thống mở đoạn chat không gắn với tin và phân công một nhân viên hỗ trợ; các bước trao đổi và đề xuất như Main Flow. |
| **Ngoại lệ** | **E1. Tin nhắn có thông tin liên hệ**<br>1. Hệ thống đánh dấu tin bị chặn, không cho bên còn lại xem và cảnh báo người gửi.<br>2. Người phụ trách của trung tâm vẫn xem được để kiểm duyệt.<br>**E2. Chưa thể tạo đề xuất**<br>1. Hệ thống không nhận đề xuất khi hai bên chưa trò chuyện, học sinh đã có đề xuất đang chờ hoặc đang học với gia sư này, hoặc lịch bị trùng.<br>2. Gia sư điều chỉnh rồi gửi lại.<br>**E3. Lịch gia sư bị trùng khi phụ huynh đồng ý**<br>1. Hệ thống không tạo lớp, đánh dấu đề xuất hết hiệu lực và báo cho gia sư gửi đề xuất mới.<br>**E4. Không thể đồng ý đề xuất**<br>1. Hệ thống không cho đồng ý khi phụ huynh thiếu số điện thoại, gia sư ngừng hoạt động hoặc tin đã đóng.<br>2. Hệ thống thông báo lý do cho phụ huynh. |

### 2.2.5. UC-04: Gia sư quản lý bài giảng

![UC-04](<UC_Diagram/UC04 - Gia su Quan ly bai giang.png>)

*Hình 2.5. Biểu đồ use case UC-04: Gia sư quản lý bài giảng*

Gia sư kế thừa tác nhân người dùng chung và phải đăng nhập (include) trước khi quản lý bài giảng. Từ *Quản lý bài giảng* có thể mở rộng sang tạo, sửa, xóa, ẩn hoặc công khai bài giảng, quản lý tài liệu và quản lý quiz.

*Bảng 2.10. Kịch bản UC-04*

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

![UC-05](<UC_Diagram/UC05 - Gia su quan ly nhat ky buoi hoc.png>)

*Hình 2.6. Biểu đồ use case UC-05: Gia sư quản lý nhật ký buổi học*

Gia sư đăng nhập rồi quản lý nhật ký buổi học, với các chức năng mở rộng: xem danh sách, tạo (kể cả tạo từ lịch học), xem chi tiết, sửa và xóa nhật ký. Nhật ký được cung cấp cho người có quyền xem.

*Bảng 2.11. Kịch bản UC-05*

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

![UC-06](<UC_Diagram/UC06 - Gia su quan ly Quiz cua lop hoc.png>)

*Hình 2.7. Biểu đồ use case UC-06: Gia sư quản lý quiz của lớp học*

Gia sư xem danh sách quiz sau khi chọn lớp, có thể lọc theo bài giảng. Khi tạo quiz mới, việc soạn câu hỏi là bắt buộc (include), có thể mở rộng bằng nhập JSON hoặc trợ lý AI; quiz được lưu nháp hoặc giao cho học sinh. Gia sư còn thu hồi quiz đã giao và xem lịch sử làm bài.

*Bảng 2.12. Kịch bản UC-06*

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

![UC-07](<UC_Diagram/UC07 - Hoc sinh lam Quiz.png>)

*Hình 2.8. Biểu đồ use case UC-07: Học sinh làm quiz*

Học sinh xem bài tập theo lớp và xem lịch sử làm bài. *Làm quiz* bao gồm xem câu hỏi, trả lời và chuyển câu; lưu câu hỏi và nộp bài là chức năng mở rộng, trong đó nộp bài yêu cầu xác nhận. Sau đó học sinh xem điểm số, đáp án và giải thích.

*Bảng 2.13. Kịch bản UC-07*

| Mã UC | UC-07 |
| --- | --- |
| **Tên UC** | Học sinh làm quiz |
| **Actor** | Học sinh. |
| **Mô tả** | Học sinh làm quiz được giao, nhận kết quả đúng sai ngay sau mỗi câu, nộp bài để xem tổng kết và có thể làm lại. |
| **Tiền điều kiện** | • Học sinh đã đăng nhập và tài khoản đang hoạt động.<br>• Quiz đã được giao cho học sinh và chưa bị thu hồi. |
| **Hậu điều kiện** | • Câu trả lời và lượt làm bài được lưu.<br>• Điểm Elo được cập nhật để ghi nhận kết quả luyện tập và tạo động lực.<br>• Câu hỏi được học sinh chọn lưu sẽ được thêm vào danh sách đã lưu để ôn tập ngắt quãng. |
| **Kịch bản chính** | 1. Học sinh chọn lớp học và mở danh sách bài tập.<br>2. Hệ thống hiển thị các quiz được giao và thông tin từng bài.<br>3. Học sinh chọn một quiz và bắt đầu làm.<br>4. Hệ thống hiển thị câu hỏi và bốn phương án.<br>5. Học sinh chọn một phương án.<br>6. Hệ thống chấm, hiển thị đáp án đúng, lời giải thích và thay đổi điểm Elo.<br>7. Học sinh chuyển sang câu khác và lặp lại bước 5, 6.<br>8. Học sinh chọn **Nộp bài** và xác nhận.<br>9. Hệ thống chốt lượt làm và hiển thị kết quả tổng hợp. |
| **Kịch bản thay thế** | **A1. Làm tiếp bài đang dở**<br>1. Học sinh rời quiz trước khi nộp rồi mở lại.<br>2. Hệ thống tiếp tục lượt đang làm, giữ các câu đã trả lời.<br>**A2. Nộp bài khi còn câu bỏ trống**<br>1. Hệ thống cảnh báo số câu chưa trả lời, các câu này được tính là chưa đúng.<br>2. Học sinh xác nhận nộp.<br>**A3. Lưu câu hỏi để ôn**<br>1. Học sinh chọn lưu một câu hỏi vào danh sách đã lưu để ôn tập ngắt quãng.<br>**A4. Làm lại quiz**<br>1. Sau khi hoàn thành, học sinh chọn **Làm lại**.<br>2. Hệ thống tạo lượt làm mới; các lượt trước vẫn được lưu.<br>**A5. Xem lịch sử làm bài**<br>1. Học sinh chọn một lượt trong lịch sử để xem chi tiết. |
| **Ngoại lệ** | **E1. Quiz không còn khả dụng**<br>1. Hệ thống báo quiz chưa được giao hoặc không thuộc về học sinh.<br>**E2. Không lưu được câu trả lời hoặc không nộp được bài**<br>1. Hệ thống thông báo lỗi và cho thử lại; câu trả lời đã lưu không bị mất. |

### 2.2.9. UC-08: Gia sư thanh toán phí nhận lớp

![UC-08](<UC_Diagram/UC08 - Gia su thanh toan phi nhan lop.png>)

*Hình 2.9. Biểu đồ use case UC-08: Gia sư thanh toán phí nhận lớp*

Gia sư xem các khoản phí nhận lớp, mở rộng sang xem chi tiết một khoản phí rồi thanh toán; gia sư cũng xem được lịch sử giao dịch.

*Bảng 2.14. Kịch bản UC-08*

| Mã UC | UC-08 |
| --- | --- |
| **Tên UC** | Gia sư thanh toán phí nhận lớp |
| **Actor** | Gia sư. |
| **Mô tả** | Gia sư xem khoản phí nhận lớp và thanh toán bằng mã QR PayOS. Khi nhận thông báo giao dịch thành công và đủ tiền, hệ thống tự ghi nhận khoản phí đã đóng. |
| **Tiền điều kiện** | • Gia sư đã đăng nhập.<br>• Gia sư có khoản phí nhận lớp chưa đóng.<br>• Hệ thống đã được cấu hình kết nối cổng thanh toán. |
| **Hậu điều kiện** | • Khi thanh toán thành công và đủ tiền, khoản phí chuyển sang **Đã đóng**.<br>• Giao dịch và lịch sử trạng thái giao dịch được lưu lại. |
| **Kịch bản chính** | 1. Gia sư mở mục **Phí nhận lớp**.<br>2. Hệ thống hiển thị các khoản phí và trạng thái.<br>3. Gia sư mở chi tiết một khoản phí chưa đóng.<br>4. Gia sư chọn **Thanh toán bằng QR**.<br>5. Hệ thống tạo giao dịch chờ thanh toán và hiển thị mã QR, số tiền, thời hạn.<br>6. Gia sư quét mã bằng ứng dụng ngân hàng và chuyển đúng số tiền.<br>7. Cổng thanh toán gửi thông báo kết quả đến hệ thống.<br>8. Hệ thống kiểm tra chữ ký và số tiền, cập nhật giao dịch và khoản phí sang đã đóng. |
| **Kịch bản thay thế** | **A1. Dùng lại mã QR còn hiệu lực**<br>1. Gia sư mở lại khoản phí đang có mã chưa hết hạn.<br>2. Hệ thống hiển thị lại mã đó, không tạo giao dịch mới.<br>**A2. Mã QR đã hết hạn**<br>1. Gia sư yêu cầu thanh toán lại.<br>2. Hệ thống đánh dấu giao dịch cũ hết hạn và tạo mã mới.<br>**A3. Xem lịch sử giao dịch**<br>1. Gia sư xem danh sách giao dịch của khoản phí. |
| **Ngoại lệ** | **E1. Khoản phí đã được thanh toán**<br>1. Hệ thống không tạo mã mới và báo khoản phí đã được thanh toán.<br>**E2. Không tạo được mã QR**<br>1. Hệ thống báo không thể tạo mã QR và đề nghị thử lại.<br>**E3. Giao dịch bị hủy hoặc thất bại**<br>1. Hệ thống ghi nhận trạng thái giao dịch, khoản phí không chuyển sang đã đóng.<br>2. Hạn chế hiện tại: khoản phí vẫn ở trạng thái đang chờ nên chưa tạo được mã QR mới.<br>**E4. Thiếu tiền hoặc không xác định được khoản phí**<br>1. Hệ thống đánh dấu giao dịch bất thường, không ghi nhận khoản phí đã đóng.<br>2. Kế toán hoặc quản trị viên đối chiếu và xử lý thủ công. |

### 2.2.10. UC-09: Giải quyết khiếu nại hủy lớp hoặc ghép lại gia sư

[MISSING: biểu đồ use case UC-09, vẽ trên Visual Paradigm]

Phụ huynh hoặc gia sư liên hệ trung tâm khi muốn dừng lớp hoặc đổi gia sư trong thời gian được khiếu nại. Nhân viên hỗ trợ lập đơn và giải quyết, kế toán chuyển các khoản tiền phát sinh.

*Bảng 2.15. Kịch bản UC-09*

| Mã UC | UC-09 |
| --- | --- |
| **Tên UC** | Giải quyết khiếu nại hủy lớp hoặc ghép lại gia sư |
| **Actor** | Nhân viên hỗ trợ (chính), kế toán. Quản trị viên thực hiện được các thao tác của cả hai. |
| **Mô tả** | Tiếp nhận yêu cầu hủy lớp hoặc ghép lại gia sư, xác minh tình huống, xử lý lớp và thanh toán các khoản phát sinh. |
| **Tiền điều kiện** | • Nhân viên hỗ trợ đã đăng nhập.<br>• Lớp đang dạy thử hoặc chưa quá một tháng kể từ ngày học chính thức.<br>• Lớp chưa có đơn khiếu nại đang mở. |
| **Hậu điều kiện** | • Lớp được hủy hoặc chuyển sang ghép lại gia sư.<br>• Các khoản phải chuyển đã có biên lai; đơn ở trạng thái **Đã xử lý**.<br>• Thao tác được ghi vào lịch sử hệ thống. |
| **Kịch bản chính** | 1. Phụ huynh hoặc gia sư liên hệ trung tâm, nêu yêu cầu.<br>2. Nhân viên hỗ trợ chọn tạo đơn, chọn lớp và nhập người yêu cầu, mong muốn (hủy lớp hoặc ghép lại), nội dung.<br>3. Hệ thống kiểm tra điều kiện và lưu đơn ở trạng thái **Chờ xử lý**; lớp chưa thay đổi.<br>4. Nhân viên hỗ trợ phụ trách lớp liên hệ bên còn lại để xác minh, rồi mở đơn để giải quyết.<br>5. Nhân viên hỗ trợ chọn tình huống, số buổi đã dạy, kết quả với lớp, nhập kết quả xử lý và đính kèm minh chứng (bắt buộc).<br>6. Hệ thống tính và hiển thị các khoản hoàn cho phụ huynh, công hoặc hoàn phí cho gia sư.<br>7. Nhân viên hỗ trợ nhập tài khoản nhận của từng người được chuyển tiền và xác nhận.<br>8. Hệ thống hủy hoặc ghép lại lớp, tạo các khoản chờ chuyển, đổi đơn sang **Chờ kế toán** và thông báo cho kế toán.<br>9. Kế toán chuyển khoản, tải lên biên lai và xác nhận từng khoản.<br>10. Khi không còn khoản nào chờ chuyển, hệ thống đổi đơn sang **Đã xử lý** và thông báo cho các bên liên quan. |
| **Kịch bản thay thế** | **3a. Lớp không đủ điều kiện hoặc đã có đơn đang mở**<br>3a.1. Hệ thống báo lỗi, không lưu đơn.<br>3a.2. Use case dừng.<br>**4a. Sửa đơn**<br>4a.1. Nhân viên hỗ trợ sửa thông tin đơn đang chờ xử lý và lưu.<br>4a.2. Quay lại bước 4.<br>**4b. Người yêu cầu rút đơn**<br>4b.1. Nhân viên hỗ trợ chọn rút đơn; đơn chuyển **Đã rút**, lớp giữ nguyên.<br>4b.2. Use case dừng.<br>**4c. Đơn không hợp lệ**<br>4c.1. Nhân viên hỗ trợ phụ trách chọn từ chối và nhập lý do.<br>4c.2. Đơn chuyển **Đã từ chối**, lớp giữ nguyên. Use case dừng.<br>**8a. Không có khoản nào phải chuyển**<br>8a.1. Hệ thống hủy hoặc ghép lại lớp và đổi đơn sang **Đã xử lý**.<br>8a.2. Use case dừng.<br>**9a. Thông tin nhận tiền sai**<br>9a.1. Kế toán trả lại khoản chuyển kèm lý do; đơn chuyển **Cần bổ sung**.<br>9a.2. Nhân viên hỗ trợ nhập lại thông tin tài khoản.<br>9a.3. Hệ thống tạo lại khoản chờ chuyển, đơn về **Chờ kế toán**. Quay lại bước 9.<br>**10a. Gia sư bỏ lớp**<br>10a.1. Nhân viên hỗ trợ chọn khóa gia sư, xem các lớp khác của gia sư và xác nhận.<br>10a.2. Tài khoản gia sư chuyển sang ngừng hoạt động. |
| **Ngoại lệ** | **4e. Nhân viên hỗ trợ không phụ trách lớp**<br>4e.1. Hệ thống không cho giải quyết hoặc từ chối đơn. Use case dừng.<br>**5e. Thiếu hoặc sai thông tin xử lý** (chưa nhập kết quả, chưa đính kèm minh chứng, số buổi ngoài giới hạn, tình huống không đúng vai trò người yêu cầu, quá 5 tệp)<br>5e.1. Hệ thống báo lỗi. Quay lại bước 5.<br>**7e. Thiếu tài khoản nhận**<br>7e.1. Hệ thống yêu cầu nhập đủ. Quay lại bước 7.<br>**9e. Số hoàn vượt quá số trung tâm còn giữ, thiếu biên lai, hoặc người chuyển trùng người lập khoản**<br>9e.1. Hệ thống không ghi nhận. Quay lại bước 9. |

Các quy tắc áp dụng khi tính tiền (số buổi tháng đầu = số buổi mỗi tuần × 4; làm tròn đến nghìn đồng):

- **Lớp còn dạy thử, chưa thu học phí:** không phát sinh khoản chuyển.
- **Lớp online, phụ huynh yêu cầu hoặc có lỗi:** phụ huynh được hoàn 70% giá trị số buổi chưa học; gia sư được trả công số buổi đã dạy sau khi trừ phí nhận lớp.
- **Lớp online, gia sư gặp bất khả kháng:** phụ huynh được hoàn toàn bộ giá trị số buổi chưa học; gia sư được trả công số buổi đã dạy sau khi trừ phí.
- **Lớp online, gia sư bỏ lớp:** phụ huynh được hoàn học phí cả tháng đầu; gia sư không được trả công.
- **Lớp offline:** phí nhận lớp của gia sư được tính lại theo số buổi đã dạy, phần nộp thừa được hoàn; gia sư bỏ lớp thì không được hoàn phí đã nộp.
