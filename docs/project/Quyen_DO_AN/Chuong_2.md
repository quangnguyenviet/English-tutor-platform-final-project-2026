<style>table, th, td { border: 2px solid #000 !important; border-collapse: collapse; }</style>

# CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

## 2.1. Yêu cầu chi tiết hệ thống

### 2.1.1. Mô tả hệ thống

EnglishPath là nền tảng Web phục vụ một trung tâm gia sư tiếng Anh 1-1. Hệ thống gồm hai mảng nghiệp vụ dùng chung một nguồn dữ liệu:

- **Vận hành:** quản lý hồ sơ gia sư, tiếp nhận nhu cầu của phụ huynh, ghép lớp qua hợp đồng lớp học, dạy thử, chốt lịch học, thu phí nhận lớp và học phí, theo dõi trạng thái từng lớp, giải quyết khiếu nại và hoàn tiền.
- **Giảng dạy:** quản lý bài giảng, tài liệu và nhật ký buổi học, soạn và giao quiz có trợ lý AI, cập nhật điểm Elo để trò chơi hóa kết quả luyện tập và ôn tập bằng thẻ ôn.

Người dùng truy cập hệ thống bằng trình duyệt. Giao diện Web gọi API của Backend. Backend xử lý nghiệp vụ, phân quyền và lưu dữ liệu. Dịch vụ AI được tách riêng, chỉ sinh nội dung quiz theo yêu cầu của Backend. Dữ liệu nghiệp vụ lưu trong PostgreSQL, tệp lưu trong MinIO, nội dung tin nhắn do Rocket.Chat đảm nhận. Bên ngoài, hệ thống kết nối với Google để đăng nhập, PayOS để thanh toán và dịch vụ mô hình ngôn ngữ lớn để sinh câu hỏi. Kiến trúc và lý do lựa chọn các thành phần này được trình bày ở Chương 3.

### 2.1.2. Xác định tác nhân

Hệ thống có bảy tác nhân (Bảng 2.1). Trừ khách, mỗi tác nhân tương ứng với một vai trò tài khoản dùng để phân quyền. Tác nhân nhân viên hỗ trợ tương ứng với vai trò `SUPPORT_STAFF` trong hệ thống. Đây là một vai trò cụ thể, khác với tác nhân khái quát nhân viên trong biểu đồ use case.

| STT | Tác nhân | Cách truy cập | Trách nhiệm chính trong hệ thống |
| --- | --- | --- | --- |
| 1 | Khách | Không đăng nhập | Xem trang giới thiệu, tìm và xem hồ sơ gia sư, gửi yêu cầu tư vấn, đăng ký làm gia sư |
| 2 | Phụ huynh | Đăng nhập bằng Google, hoặc bằng số điện thoại khi tài khoản do trung tâm tạo | Hoàn thiện hồ sơ, đăng tin tìm gia sư, nhắn tin với gia sư, đồng ý hoặc từ chối hợp đồng lớp học, đóng học phí lớp online, xem tiến độ học của con |
| 3 | Gia sư | Tài khoản gia sư | Thiết lập hồ sơ, ứng tuyển lớp, tạo hợp đồng lớp học hoặc xác nhận hợp đồng do trung tâm tạo, dạy thử và chốt lịch, quản lý bài giảng và nhật ký, soạn quiz, thanh toán phí nhận lớp |
| 4 | Học sinh | Tài khoản được tạo khi có lớp | Xem lịch học, bài giảng và tài liệu, làm quiz, xem điểm Elo, ôn tập |
| 5 | Nhân viên hỗ trợ | Tài khoản nhân sự | Duyệt hồ sơ gia sư, tạo và duyệt đơn lớp cần gia sư, tạo hợp đồng lớp học cho gia sư được chọn, xử lý dạy thử thất bại, giám sát hội thoại, tiếp nhận và giải quyết khiếu nại, lập đơn giao dịch bất thường |
| 6 | Kế toán | Tài khoản nhân sự | Theo dõi khoản phí nhận lớp và học phí, đối chiếu giao dịch thanh toán lệch, xác minh đơn giao dịch bất thường, chuyển khoản các khoản hoàn tiền và tiền công, xuất danh sách khoản thu |
| 7 | Quản trị viên | Tài khoản nhân sự | Thực hiện các nghiệp vụ của nhân viên hỗ trợ và kế toán, quản lý nhân sự, cấu hình tỷ lệ phí, xem thống kê hợp đồng lớp học |

*Bảng 2.1. Các tác nhân của hệ thống*

### 2.1.3. Quy trình nghiệp vụ tổng thể

Quy trình tổng thể đi từ lúc gia sư và phụ huynh tham gia hệ thống đến khi lớp học được giảng dạy chính thức, gồm năm giai đoạn (Bảng 2.2).

| Giai đoạn | Nội dung | Tác nhân | Kết quả |
| --- | --- | --- | --- |
| 1. Chuẩn bị nguồn gia sư | Gia sư đăng ký, hoàn thiện hồ sơ và gửi duyệt. Nhân viên hỗ trợ duyệt hoặc từ chối | Gia sư, nhân viên hỗ trợ | Hồ sơ được duyệt, gia sư được nhận lớp |
| 2. Ghép phụ huynh với gia sư | Theo một trong ba cách trình bày bên dưới, kết thúc bằng hợp đồng lớp học được xác nhận | Phụ huynh, gia sư, nhân viên hỗ trợ | Lớp dạy thử |
| 3. Dạy thử và chốt lớp | Gia sư thiết lập lịch dạy thử, dạy và báo cáo kết quả. Lớp online còn chờ phụ huynh đóng học phí 4 tuần đầu | Gia sư, phụ huynh, nhân viên hỗ trợ | Lớp chính thức, hoặc dạy thử thất bại |
| 4. Giảng dạy | Chốt lịch cố định, quản lý bài giảng và nhật ký, giao quiz, ôn tập | Gia sư, học sinh | Dữ liệu học tập và điểm Elo phục vụ trò chơi hóa |
| 5. Thu phí nhận lớp và học phí | Lớp offline: gia sư quét mã QR nộp phí nhận lớp. Lớp online: phụ huynh quét mã QR đóng học phí 4 tuần đầu. Hệ thống ghi nhận theo thông báo của PayOS | Gia sư, phụ huynh, kế toán | Khoản thu đã thanh toán, hoặc giao dịch cần đối chiếu |

*Bảng 2.2. Các giai đoạn của quy trình nghiệp vụ tổng thể*

**Khiếu nại.** Khi lớp đang dạy thử hoặc còn trong 4 tuần đầu kể từ ngày học chính thức, phụ huynh hoặc gia sư có thể liên hệ trung tâm yêu cầu hủy lớp hoặc ghép lại gia sư. Nhân viên hỗ trợ lập đơn, xác minh với bên còn lại và giải quyết. Hệ thống tính tiền theo số buổi đã dạy, sau đó kế toán chuyển khoản (luồng chi tiết ở Hình AD-01).

**Giao dịch bất thường.** Khi phụ huynh hoặc gia sư của một lớp báo một khoản tiền đã chuyển cho trung tâm là bất thường và cần hoàn lại, nhân viên hỗ trợ lập đơn giao dịch bất thường kèm số tiền, lý do và tài khoản nhận. Kế toán xác minh: từ chối kèm lý do, hoặc xác nhận kèm ảnh minh chứng rồi chuyển khoản hoàn tiền (luồng chi tiết ở Hình AD-02).

![Luồng khiếu nại, hủy lớp và hoàn tiền](<Chuong 2/Muc_2.2/Activity_Diagram/AD-01 Khiếu nại, hủy lớp và hoàn tiền.png>)

*Hình AD-01. Luồng khiếu nại, hủy lớp và hoàn tiền*

![Luồng giao dịch bất thường và hoàn tiền](<Chuong 2/Muc_2.2/Activity_Diagram/AD-02 Giao dịch bất thường và hoàn tiền.png>)

*Hình AD-02. Luồng giao dịch bất thường và hoàn tiền*

**Ba cách ghép lớp ở giai đoạn 2:**

- **Phụ huynh đăng tin.** Phụ huynh đăng nhập và điền thông tin lớp cần gia sư. Nhân viên hỗ trợ gọi điện xác nhận lại với phụ huynh rồi mới đăng lớp. Gia sư ứng tuyển. Phụ huynh chọn ứng viên để nhắn tin. Gia sư tạo hợp đồng lớp học trong phòng chat, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Phụ huynh nhắn tin trực tiếp.** Phụ huynh chọn một gia sư trong danh sách và nhắn tin. Sau khi hai bên đã trao đổi, gia sư tạo hợp đồng lớp học, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Qua nhân viên hỗ trợ.** Phụ huynh liên hệ trực tiếp trung tâm hoặc gửi yêu cầu tư vấn. Nhân viên hỗ trợ tạo đơn và đăng lớp, hệ thống tạo luôn tài khoản phụ huynh theo số điện thoại nếu chưa có. Gia sư ứng tuyển. Nhân viên hỗ trợ trao đổi với hai bên rồi tạo hợp đồng lớp học cho gia sư được chọn. Gia sư và phụ huynh cùng xác nhận thì lớp dạy thử được tạo.

Trong khi trao đổi trên nền tảng, số điện thoại của phụ huynh chỉ hiển thị cho gia sư sau khi hợp đồng được xác nhận. Tin nhắn chứa thông tin liên hệ không được chuyển đến bên kia.

**Quy tắc nghiệp vụ.** Các quy tắc mà quy trình trên phải tuân theo được liệt kê ở Bảng 2.3.

| Mã | Quy tắc |
| --- | --- |
| | **Tài khoản** |
| BR-01 | Gia sư tự đăng ký tài khoản. Tài khoản nhân sự chỉ do quản trị viên tạo. |
| BR-02 | Tài khoản phụ huynh được tạo tự động khi phụ huynh đăng nhập bằng Google lần đầu, hoặc khi nhân viên hỗ trợ tạo đơn lớp cần gia sư hay đăng lớp từ yêu cầu tư vấn cho số điện thoại chưa có tài khoản. Tài khoản do trung tâm tạo dùng số điện thoại làm tên đăng nhập, mật khẩu mặc định, phải đổi ở lần đăng nhập đầu. |
| BR-03 | Học sinh không tự đăng ký. Hệ thống tạo tài khoản khi lớp được tạo, nếu phụ huynh chưa có học sinh trùng họ tên. Tên đăng nhập lấy theo số điện thoại phụ huynh, mật khẩu mặc định, phải đổi ở lần đăng nhập đầu. |
| | **Hồ sơ gia sư** |
| BR-04 | Hồ sơ phải được gửi duyệt. Nhân viên hỗ trợ hoặc quản trị viên duyệt hoặc từ chối. Từ chối phải ghi lý do. |
| BR-05 | Chỉ gia sư có hồ sơ đang hoạt động mới được ứng tuyển và nhận lớp. |
| | **Ghép lớp và lớp học** |
| BR-06 | Tin do phụ huynh đăng phải được nhân viên hỗ trợ gọi điện xác nhận trước khi đăng lớp. |
| BR-07 | Mỗi tin có một nhân viên hỗ trợ phụ trách, chỉ người này và quản trị viên được thao tác. |
| BR-08 | Hợp đồng lớp học do gia sư tạo chỉ cần phụ huynh đồng ý, hợp đồng do nhân viên hỗ trợ tạo cần cả gia sư và phụ huynh xác nhận. Hợp đồng chưa được xác nhận đủ sau 7 ngày thì hết hạn. |
| BR-09 | Số điện thoại phụ huynh chỉ hiển thị cho gia sư sau khi hợp đồng được xác nhận, tin nhắn chứa thông tin liên hệ bị cấm trong đoạn chat. |
| BR-10 | Lớp chỉ được tạo khi hợp đồng lớp học được xác nhận đủ, và bắt đầu ở trạng thái dạy thử. Lớp online chỉ thành chính thức khi phụ huynh đã đóng học phí 4 tuần đầu. |
| BR-11 | Báo cáo dạy thử không đạt phải ghi lý do. |
| BR-12 | Lịch dạy của một gia sư không được trùng ca. |
| | **Thanh toán** |
| BR-13 | Lớp offline: gia sư nộp phí nhận lớp bằng tỷ lệ phí × số buổi mỗi tuần × 4 × học phí mỗi buổi. |
| BR-14 | Lớp online: phụ huynh đóng học phí 4 tuần đầu cho trung tâm. Trung tâm trả công gia sư sau khi trừ phí. |
| BR-15 | Phí nhận lớp tính theo loại lớp: lớp dưới 3 tháng là 25%, lớp từ 3 tháng trở lên là 35%. |
| BR-16 | Lớp offline: phí nhận lớp phải nộp trong 37 ngày kể từ ngày lớp thành chính thức. |
| BR-17 | Khoản phí chỉ được ghi nhận đã đóng khi có thông báo giao dịch hợp lệ và đủ tiền. |
| | **Khiếu nại và hoàn tiền** |
| BR-18 | Chỉ nhận khiếu nại khi lớp đang dạy thử hoặc chưa quá 4 tuần kể từ ngày học chính thức. |
| BR-19 | Mỗi lớp chỉ có tối đa một đơn khiếu nại đang mở. |
| BR-20 | Giải quyết khiếu nại bắt buộc có minh chứng. |
| BR-21 | Chỉ nhân viên hỗ trợ phụ trách lớp hoặc quản trị viên được giải quyết hoặc từ chối đơn, từ chối phải ghi lý do. |
| BR-22 | Người lập khoản hoàn tiền là nhân viên hỗ trợ, còn mọi khoản chuyển (hoàn tiền, tiền công gia sư) sẽ do kế toán đảm nhận, và phải có biên lai. |
| BR-23 | Tiền khi hủy lớp hoặc ghép lại gia sư trong 4 tuần đầu: phụ huynh hay gia sư yêu cầu đều tính như nhau, chỉ tính tiền các buổi đã dạy. Lớp online: phụ huynh đã đóng học phí thì được hoàn 100% tiền các buổi chưa học, gia sư được trả công các buổi đã dạy sau khi trừ phí. Phụ huynh chưa đóng thì học phí được tính lại theo số buổi đã dạy. Lớp offline: phí nhận lớp được tính lại theo số buổi đã dạy, phần gia sư đã nộp dư được hoàn lại. Lớp đang dạy thử chưa thu học phí thì không phát sinh tiền. |
| BR-24 | Đơn giao dịch bất thường chỉ lập cho phụ huynh hoặc gia sư, kế toán khi xử lý phải đính kèm xác nhận bằng ảnh minh chứng, từ chối phải ghi lý do |
| BR-25 | Chính sách hợp đồng có đánh số phiên bản và do quản trị viên sửa. Mỗi hợp đồng lưu lại điều khoản tại lúc tạo, nên sửa chính sách sau đó không làm đổi hợp đồng cũ. |

*Bảng 2.3. Quy tắc nghiệp vụ*

### 2.1.4. Yêu cầu chức năng

Bảng 2.4 liệt kê các chức năng hệ thống phải thực hiện, chia theo module, kèm tác nhân.

| Mã | Yêu cầu: hệ thống cho phép | Tác nhân |
| --- | --- | --- |
| | **Tài khoản và nhân sự** | |
| FR-01 | Đăng nhập và mở cổng theo vai trò | Thành viên |
| FR-02 | Đổi mật khẩu | Thành viên |
| FR-03 | Đăng ký tài khoản gia sư | Khách |
| FR-04 | Thêm nhân sự và thay đổi trạng thái tài khoản nhân sự | Quản trị viên |
| | **Hồ sơ gia sư** | |
| FR-05 | Tìm kiếm và xem hồ sơ gia sư đang hoạt động | Khách, phụ huynh |
| FR-06 | Khai hồ sơ, bằng cấp, học phí và gửi duyệt | Gia sư |
| FR-07 | Duyệt, từ chối và quản lý trạng thái hồ sơ gia sư | Nhân viên hỗ trợ |
| | **Yêu cầu lớp và lớp học** | |
| FR-08 | Gửi yêu cầu tư vấn | Khách, phụ huynh |
| FR-09 | Đăng tin tìm gia sư | Phụ huynh |
| FR-10 | Tạo, duyệt, đăng và hủy lớp cần gia sư | Nhân viên hỗ trợ |
| FR-11 | Ứng tuyển và hủy đơn ứng tuyển | Gia sư |
| FR-12 | Chọn ứng viên để nhắn tin, hoặc tạo hợp đồng lớp học cho ứng viên được chọn | Phụ huynh, nhân viên hỗ trợ |
| FR-13 | Thiết lập ca dạy thử, báo cáo kết quả, chốt lịch cố định | Gia sư |
| FR-14 | Xử lý dạy thử thất bại: ghép lại hoặc hủy | Nhân viên hỗ trợ |
| | **Nhắn tin và hợp đồng lớp học** | |
| FR-15 | Nhắn tin trao đổi về lớp học | Phụ huynh, gia sư |
| FR-16 | Tạo hợp đồng lớp học trong phòng chat, rút hợp đồng chưa được xác nhận | Gia sư |
| FR-17 | Xác nhận hoặc từ chối hợp đồng lớp học. Khi đủ xác nhận, hệ thống tạo lớp dạy thử | Phụ huynh, gia sư |
| FR-18 | Xem, nhận phụ trách và nhắn tin trong phòng chat | Nhân viên hỗ trợ |
| | **Học tập và quiz** | |
| FR-19 | Quản lý bài giảng và tài liệu | Gia sư |
| FR-20 | Ghi nhật ký buổi học | Gia sư |
| FR-21 | Soạn quiz thủ công, từ JSON hoặc có trợ lý AI, rồi giao cho học sinh | Gia sư |
| FR-22 | Xem lịch học, bài giảng và tài liệu của lớp | Học sinh |
| FR-23 | Làm quiz, xem kết quả và điểm Elo | Học sinh |
| FR-24 | Ôn tập ngắt quãng: câu làm sai được đưa vào ôn tập, học sinh thêm hoặc bỏ câu khi làm quiz | Học sinh |
| | **Thanh toán** | |
| FR-25 | Xem khoản phí và thanh toán bằng mã QR | Gia sư |
| FR-37 | Đóng học phí 4 tuần đầu của lớp online bằng mã QR. Nhân viên hỗ trợ có thể tạo mã giúp | Phụ huynh, nhân viên hỗ trợ |
| FR-26 | Theo dõi trạng thái các khoản phí | Nhân viên hỗ trợ, kế toán |
| FR-28 | Cấu hình tỷ lệ phí nhận lớp | Quản trị viên |
| FR-38 | Sửa chính sách hợp đồng và xem các phiên bản cũ | Quản trị viên |
| | **Khiếu nại và giao dịch bất thường** | |
| FR-29 | Lập, sửa và rút đơn khiếu nại hủy lớp hoặc ghép lại gia sư | Nhân viên hỗ trợ |
| FR-30 | Xác minh, giải quyết hoặc từ chối đơn, tính các khoản phát sinh | Nhân viên hỗ trợ |
| FR-31 | Chuyển khoản theo khiếu nại, nộp biên lai hoặc trả lại khi sai thông tin | Kế toán |
| FR-32 | Lập đơn giao dịch bất thường, sửa tài khoản nhận khi bị trả lại | Nhân viên hỗ trợ |
| FR-33 | Xác minh đơn giao dịch bất thường và chuyển khoản hoàn tiền | Kế toán |
| | **Theo dõi và báo cáo** | |
| FR-34 | Xem tiến độ học của con: buổi học đã ghi nhật ký, quiz và kết quả | Phụ huynh |
| FR-35 | Xuất danh sách khoản thu, gia sư, học sinh ra tệp Excel | Kế toán, nhân viên hỗ trợ |
| FR-36 | Thống kê hợp đồng lớp học theo khoảng thời gian | Quản trị viên |

*Bảng 2.4. Yêu cầu chức năng*

### 2.1.5. Yêu cầu phi chức năng

Các yêu cầu phi chức năng và cách thiết kế đáp ứng được tổng hợp ở Bảng 2.5.

| Mã | Nhóm | Yêu cầu | Cách đáp ứng trong thiết kế |
| --- | --- | --- | --- |
| NFR-01 | Xác thực | Chỉ người dùng hợp lệ truy cập được chức năng riêng, phiên đăng nhập có thời hạn và thu hồi được | Token JWT hạn 1 giờ, làm mới trong 10 giờ. Đăng xuất đưa token vào danh sách thu hồi. Mật khẩu băm bằng BCrypt. Phụ huynh đăng nhập qua Google |
| NFR-02 | Phân quyền | Mỗi vai trò chỉ thực hiện được nghiệp vụ của mình | Phân quyền theo vai trò ở Backend. Tài khoản không còn hoạt động bị chặn. Nhân sự phải đổi mật khẩu ở lần đăng nhập đầu |
| NFR-03 | Bảo vệ thông tin liên hệ | Không lộ số điện thoại, email qua kênh nhắn tin trước khi hai bên thỏa thuận | Quét nội dung trước khi gửi, ẩn số điện thoại phụ huynh đến khi hợp đồng lớp học được xác nhận. Giới hạn 10 tin mỗi phút, 2000 ký tự mỗi tin |
| NFR-04 | Toàn vẹn thanh toán | Một thông báo giao dịch không được ghi nhận hai lần, giao dịch sai lệch không tự đóng khoản phí | Kiểm tra chữ ký webhook, khóa lũy đẳng, tách giao dịch thiếu tiền hoặc không khớp để kế toán xử lý |
| NFR-05 | Độ tin cậy | Lỗi của dịch vụ phụ không làm hỏng nghiệp vụ đã ghi nhận | Tin hệ thống gửi qua bảng outbox có thử lại và đối soát định kỳ |
| NFR-06 | Truy vết | Thao tác nghiệp vụ quan trọng phải tra cứu lại được | Ghi bảng `audit_logs`. Lịch sử sự kiện giao dịch thanh toán chỉ thêm, không sửa |
| NFR-07 | Dễ sử dụng | Giao diện tiếng Việt, dùng được trên máy tính | Giao diện dễ nhìn, có chế độ sáng và tối |
| NFR-08 | Bảo trì | Thay đổi được từng phần và kiểm soát được phiên bản lược đồ dữ liệu | Backend tổ chức theo module nghiệp vụ. Lược đồ quản lý bằng Flyway |
| NFR-09 | Triển khai | Dựng được môi trường chạy lặp lại được | Các dịch vụ hạ tầng và dịch vụ AI khai báo bằng Docker Compose |

*Bảng 2.5. Yêu cầu phi chức năng*

## 2.2. Biểu đồ use case

### 2.2.1. Biểu đồ use case tổng quát

Hình 2.1 thể hiện các tác nhân và nhóm chức năng chính của hệ thống. Tác nhân *thành viên* là tác nhân tổng quát của mọi người dùng có tài khoản. *nhân viên* tổng quát cho nhân viên hỗ trợ và kế toán. Tác nhân quản trị viên kế thừa quyền của cả nhân viên hỗ trợ và kế toán.

![Biểu đồ use case tổng quát](<Chuong 2/Muc_2.2/UC_Diagram/UC tong quan - EnglishPath.png>)

*Hình 2.1. Biểu đồ use case tổng quát*

Bảng 2.6 mô tả chi tiết các chức năng theo từng đối tượng.

| STT | Đối tượng | Tên chức năng | Mô tả |
| --- | --- | --- | --- |
| 1 | Thành viên | Đăng nhập | Xác thực người dùng và mở cổng theo vai trò |
| 2 | Thành viên | Đổi mật khẩu | Thay mật khẩu của tài khoản đang đăng nhập |
| 3 | Khách | Đăng ký làm gia sư | Tạo tài khoản gia sư để bắt đầu hoàn thiện hồ sơ |
| 4 | Khách, phụ huynh | Tìm kiếm và xem hồ sơ gia sư | Tra cứu gia sư đang hoạt động và xem thông tin chi tiết |
| 5 | Khách, phụ huynh | Gửi yêu cầu tư vấn | Để lại họ tên, số điện thoại để trung tâm liên hệ tư vấn tìm gia sư |
| 6 | Phụ huynh | Đăng tin tìm gia sư | Nhập nhu cầu học của con để trung tâm duyệt và đăng |
| 7 | Phụ huynh | Phản hồi hợp đồng lớp học | Đồng ý hoặc từ chối hợp đồng do gia sư hoặc nhân viên hỗ trợ tạo |
| 8 | Phụ huynh | Xem tiến độ học tập của con | Theo dõi nội dung buổi học, bài tập về nhà và điểm kiểm tra của con |
| 9 | Phụ huynh, gia sư | Nhắn tin trao đổi lớp học | Trao đổi trên nền tảng về nhu cầu, học phí, lịch học |
| 10 | Gia sư | Thiết lập hồ sơ gia sư | Khai thông tin, bằng cấp, học phí và gửi duyệt |
| 11 | Gia sư | Ứng tuyển lớp cần gia sư | Xem các lớp đang tuyển, gửi hoặc hủy đơn ứng tuyển |
| 12 | Gia sư | Tạo hợp đồng lớp học | Lập hợp đồng gồm học sinh, lịch học, học phí để phụ huynh xác nhận |
| 13 | Gia sư | Thanh toán phí nhận lớp | Xem khoản phí và thanh toán bằng mã QR |
| 14 | Gia sư | Quản lý lịch dạy và dạy thử | Thiết lập ca dạy thử, báo cáo kết quả, chốt lịch cố định |
| 15 | Gia sư | Quản lý bài giảng và nhật ký buổi học | Quản lý bài giảng, tài liệu và ghi nội dung đã dạy |
| 16 | Gia sư | Soạn và giao quiz | Soạn quiz thủ công, nhập từ JSON hoặc có trợ lý AI, rồi giao cho học sinh |
| 17 | Học sinh | Xem lịch học và bài giảng | Xem lịch, bài giảng, tài liệu của lớp |
| 18 | Học sinh | Làm quiz | Trả lời câu hỏi, nộp bài và xem kết quả |
| 19 | Học sinh | Ôn tập ngắt quãng câu hỏi đã lưu | Ôn lại các câu hỏi học sinh đã lưu|
| 20 | Nhân viên | Theo dõi khoản phí nhận lớp | Tra cứu trạng thái các khoản phí |
| 21 | Nhân viên hỗ trợ | Quản lý lớp cần gia sư | Tạo, duyệt, đăng, hủy lớp và chọn gia sư |
| 22 | Nhân viên hỗ trợ | Duyệt và quản lý hồ sơ gia sư | Duyệt hoặc từ chối hồ sơ, quản lý trạng thái gia sư |
| 23 | Nhân viên hỗ trợ | Xử lý dạy thử thất bại | Thực hiện lựa chọn ghép lại hoặc hủy của phụ huynh |
| 24 | Nhân viên hỗ trợ | Giám sát hội thoại | Xem, nhận phụ trách và nhắn tin trong phòng chat |
| 25 | Kế toán | Xử lý giao dịch PayOS bất thường | Đối chiếu và gắn thủ công giao dịch không khớp |
| 26 | Quản trị viên | Quản lý nhân sự | Thêm nhân sự, thay đổi trạng thái tài khoản |
| 27 | Quản trị viên | Cấu hình tỷ lệ phí nhận lớp | Thiết lập tỷ lệ phí theo loại lớp |
| 28 | Nhân viên hỗ trợ, quản trị viên | Tiếp nhận và giải quyết khiếu nại | Lập đơn hủy lớp hoặc ghép lại gia sư, xác minh tình huống, xử lý đơn |
| 29 | Kế toán, quản trị viên | Chuyển khoản theo khiếu nại | Chuyển các khoản phát sinh, nộp biên lai hoặc trả lại khi sai thông tin |

*Bảng 2.6. Mô tả các chức năng của hệ thống*

Các mục 2.2.2 đến 2.2.7 trình bày sáu use case đặc trưng. Mỗi mục gồm biểu đồ use case phân rã, mô tả biểu đồ và bảng kịch bản gồm tiền điều kiện, hậu điều kiện, kịch bản chính, kịch bản thay thế và ngoại lệ.

### 2.2.2. Use case Đăng tin tìm gia sư

![Biểu đồ use case phân rã Đăng tin tìm gia sư](<Chuong 2/Muc_2.2/UC_Diagram/Đăng tin tìm gia sư.png>)

*Hình 2.2. Biểu đồ use case phân rã Đăng tin tìm gia sư*

| Mã UC | UC-PA01 |
| --- | --- |
| Tên UC | Đăng tin tìm gia sư |
| Actor | Phụ huynh |
| Mô tả | Phụ huynh nhập nhu cầu học tiếng Anh của con để trung tâm duyệt và đăng lớp cần gia sư |
| Tiền điều kiện | • Phụ huynh đã đăng nhập và đang ở trang **Tin của tôi**.<br>• Hồ sơ phụ huynh đã có số điện thoại, nếu chưa thì xem 2a. |
| Hậu điều kiện | • Tin mới xuất hiện trong **Tin của tôi** với trạng thái **Chờ duyệt**.<br>• Tin có nhân viên hỗ trợ phụ trách nếu có người đang trực, nếu không thì nằm trong danh sách chờ phân công.<br>• Nhân viên hỗ trợ phụ trách nhận thông báo có tin mới cần duyệt.<br>• Gia sư chưa thấy tin, tin chỉ hiển thị sau khi trung tâm duyệt (BR-06). |
| Kịch bản chính | 1. Phụ huynh chọn **Đăng tin mới**.<br>2. Hệ thống kiểm tra hồ sơ đã có số điện thoại và mở form đăng tin.<br>3. Phụ huynh chọn khối lớp, nhập mục tiêu học, số buổi mỗi tuần, thời lượng mỗi buổi, học phí dự kiến, hình thức học, địa điểm học rồi chọn gửi tin.<br>4. Hệ thống kiểm tra các trường bắt buộc, lưu tin ở trạng thái chờ duyệt, phân công nhân viên hỗ trợ đang trực và thông báo cho phụ huynh. |
| Kịch bản thay thế | **2a. Hồ sơ chưa có số điện thoại**<br>2a1. Hệ thống kiểm tra phụ huynh chưa cập nhật số điện thoại, mở form yêu cầu phụ huynh cập nhật.<br>2a2. Phụ huynh nhập số điện thoại vào form và xác nhận.<br>2a3. Hệ thống kiểm tra số điện thoại hợp lệ và chưa thuộc hồ sơ khác, lưu hồ sơ rồi mở lại form đăng tin.<br>2a4. Phụ huynh tiếp tục từ bước 3 của kịch bản chính. |
| Ngoại lệ | **4a. Thiếu thông tin bắt buộc**<br>4a1. Hệ thống báo thiếu ở các trường bắt buộc và mở lại form yêu cầu phụ huynh điền đầy đủ.<br>4a2. Phụ huynh bổ sung và gửi lại.<br><br>**4b. Mất kết nối khi gửi tin**<br>4b1. Hệ thống báo chưa gửi được tin và giữ nguyên dữ liệu đã nhập.<br>4b2. Phụ huynh thử gửi lại. |

*Bảng 2.7. Kịch bản UC-PA01*

### 2.2.3. Use case Ứng tuyển lớp

![Biểu đồ use case phân rã Ứng tuyển lớp](<Chuong 2/Muc_2.2/UC_Diagram/Ứng tuyển lớp.png>)

*Hình 2.3. Biểu đồ use case phân rã Ứng tuyển lớp*

| Mã UC | UC-T01 |
| --- | --- |
| Tên UC | Ứng tuyển lớp |
| Actor | Gia sư |
| Mô tả | Gia sư ứng tuyển vào lớp cần gia sư đang nhận ứng tuyển. Phụ huynh và nhân viên hỗ trợ phụ trách xem ứng viên để chọn người nhắn tin |
| Tiền điều kiện | • Gia sư đã đăng nhập, hồ sơ đang hoạt động (BR-05).<br>• Gia sư đang bật **Đang mở nhận lớp**.<br>• Lớp đang nhận ứng tuyển và gia sư chưa ứng tuyển lớp đó. |
| Hậu điều kiện | • Đơn ứng tuyển ở trạng thái **Chờ duyệt** được ghi nhận kèm lớp, gia sư và lời nhắn.<br>• Gia sư thấy nhãn **Đã ứng tuyển** và đơn trong **Đơn ứng tuyển của tôi**.<br>• Phụ huynh và nhân viên hỗ trợ phụ trách nhận thông báo có ứng viên mới.<br>• Trạng thái lớp không thay đổi. |
| Kịch bản chính | 1. Gia sư mở **Bảng tin lớp cần gia sư**.<br>2. Hệ thống hiển thị danh sách lớp đang tuyển, không kèm số điện thoại và địa chỉ chi tiết của phụ huynh.<br>3. Gia sư lọc hoặc tìm lớp theo từ khóa, hình thức học, khối lớp rồi mở chi tiết một lớp.<br>4. Hệ thống hiển thị yêu cầu lớp, lịch mong muốn, số buổi, học phí, hình thức học và khu vực chung.<br>5. Gia sư chọn **Ứng tuyển nhận lớp**, nhập lời nhắn (không bắt buộc) và chọn **Xác nhận gửi đơn**.<br>6. Hệ thống kiểm tra hồ sơ gia sư, trạng thái nhận lớp, trạng thái lớp và đơn ứng tuyển. Hệ thống ghi nhận đơn **Chờ duyệt**, thông báo cho phụ huynh và nhân viên hỗ trợ, hiển thị xác nhận và cập nhật **Đơn ứng tuyển của tôi**. |
| Kịch bản thay thế | Không có |
| Ngoại lệ | **6a. Hồ sơ gia sư chưa được duyệt hoạt động**<br>6a1. Hệ thống không cho ứng tuyển và hướng dẫn gia sư hoàn tất hồ sơ.<br>6a2. Gia sư quay lại sau khi hồ sơ được duyệt.<br><br>**6b. Mất kết nối khi gửi đơn**<br>6b1. Hệ thống báo gửi đơn thất bại và giữ lại lời nhắn đã nhập.<br>6b2. Gia sư thử gửi lại. |

*Bảng 2.8. Kịch bản UC-T01*

### 2.2.4. Use case Soạn hợp đồng lớp học

![Biểu đồ use case phân rã Soạn hợp đồng lớp học](<Chuong 2/Muc_2.2/UC_Diagram/Soạn hợp đồng lớp học.png>)

*Hình 2.4. Biểu đồ use case phân rã Soạn hợp đồng lớp học*

| Mã UC | UC-T02 |
| --- | --- |
| Tên UC | Soạn hợp đồng lớp học |
| Actor | Gia sư |
| Mô tả | Gia sư soạn hợp đồng lớp học trong phòng chat sau khi đã trao đổi với phụ huynh, xem trước rồi gửi để phụ huynh xác nhận |
| Tiền điều kiện | • Gia sư đã đăng nhập, hồ sơ đang hoạt động.<br>• Phòng chat giữa gia sư và phụ huynh đang mở, còn cho phép gửi tin và hai bên đã trao đổi hai chiều.<br>• Học sinh chưa có lớp dạy thử, hoặc đang học với chính gia sư này.<br>• Chưa có hợp đồng đang chờ xác nhận cho cùng học sinh trong phòng. |
| Hậu điều kiện | • Hợp đồng **Chờ xác nhận** được tạo với số thứ tự tăng dần, điều khoản lưu theo phiên bản chính sách hiện hành (BR-25) và hạn xác nhận 7 ngày (BR-08).<br>• Thẻ hợp đồng xuất hiện trong cuộc trò chuyện và trang **Hợp đồng của tôi** của phụ huynh.<br>• Phụ huynh nhận thông báo có hợp đồng mới. |
| Kịch bản chính | 1. Gia sư chọn **Soạn hợp đồng** trong cuộc trò chuyện.<br>2. Hệ thống mở form soạn hợp đồng.<br>3. Gia sư nhập thông tin học sinh, khối lớp, mục tiêu, học phí, lịch học, hình thức học và chọn **Xem trước hợp đồng**.<br>4. Hệ thống kiểm tra các trường bắt buộc và hiển thị bản xem trước gồm học sinh, loại lớp, học phí, lịch học, buổi học thử, hình thức học và ghi chú.<br>5. Gia sư chọn **Xác nhận gửi hợp đồng**.<br>6. Hệ thống lưu hợp đồng ở trạng thái **Chờ xác nhận**, gửi thẻ hợp đồng vào cuộc trò chuyện và thông báo cho phụ huynh. |
| Kịch bản thay thế | **5a. Gia sư chỉnh sửa lại hợp đồng trước khi gửi**<br>5a1. Gia sư chọn **Chỉnh sửa** trên bản xem trước.<br>5a2. Hệ thống quay lại form và giữ nguyên dữ liệu đã nhập.<br>5a3. Gia sư sửa nội dung rồi xem trước lại, tiếp tục từ bước 4 của kịch bản chính. |
| Ngoại lệ | **1a. Hai bên chưa trò chuyện đủ hai chiều**<br>1a1. Hệ thống không cho tạo hợp đồng và hướng dẫn gia sư trao đổi với phụ huynh trước.<br>1a2. Gia sư nhắn tin cho phụ huynh rồi soạn lại hợp đồng.<br><br>**4a. Gia sư nhập thiếu thông tin**<br>4a1. Hệ thống kiểm tra thấy thiếu các trường bắt buộc và yêu cầu gia sư nhập.<br>4a2. Gia sư điền tiếp nội dung còn thiếu và chọn lại **Xem trước hợp đồng**.<br><br>**4b. Thông tin hợp đồng không hợp lệ**<br>4b1. Hệ thống báo lỗi khi thiếu học sinh, học phí dưới 10.000 đồng, ngày bắt đầu ở quá khứ, thứ bị chọn trùng hoặc giờ kết thúc không sau giờ bắt đầu.<br>4b2. Gia sư sửa thông tin và gửi lại.<br><br>**4c. Khung giờ trùng lịch**<br>4c1. Hệ thống báo khung giờ học hoặc buổi dạy thử trùng lịch hiện có của gia sư hoặc của học sinh.<br>4c2. Gia sư chọn khung giờ khác. |

*Bảng 2.9. Kịch bản UC-T02*

### 2.2.5. Use case Phản hồi hợp đồng lớp học

![Biểu đồ use case phân rã Phản hồi hợp đồng lớp học](<Chuong 2/Muc_2.2/UC_Diagram/Phản hồi hợp đồng lớp học.png>)

*Hình 2.5. Biểu đồ use case phân rã Phản hồi hợp đồng lớp học*

| Mã UC | UC-PA02 |
| --- | --- |
| Tên UC | Phản hồi hợp đồng lớp học |
| Actor | Phụ huynh |
| Mô tả | Phụ huynh xem và đồng ý hoặc từ chối hợp đồng lớp học do gia sư gửi. Khi đồng ý, hệ thống tạo lớp dạy thử |
| Tiền điều kiện | • Phụ huynh đã đăng nhập và là bên nhận hợp đồng.<br>• Hợp đồng đang ở trạng thái **Chờ xác nhận** và chưa quá hạn 7 ngày. |
| Hậu điều kiện | • Nếu đồng ý: hợp đồng chuyển **Đã xác nhận**. Lớp dạy thử được tạo kèm lịch học, buổi học thử, học phí và tỷ lệ phí. Học sinh được dùng lại hồ sơ nếu đã có, hoặc được tạo tài khoản mới nếu chưa có. Số điện thoại phụ huynh được mở cho gia sư (BR-09).<br>• Nếu lớp được tạo từ tin đăng: tin chuyển **Đã có lớp**, đơn của gia sư được chọn chuyển **Được chọn**, các đơn còn chờ bị từ chối và các hợp đồng đang chờ khác của tin hết hiệu lực.<br>• Nếu từ chối: hợp đồng chuyển **Đã từ chối**, không tạo lớp và số điện thoại vẫn được ẩn. |
| Kịch bản chính | 1. Phụ huynh mở **Hợp đồng của tôi** và chọn hợp đồng **Chờ xác nhận**, hoặc mở thẻ hợp đồng trong cuộc trò chuyện.<br>2. Hệ thống hiển thị nội dung hợp đồng và kiểm tra hợp đồng còn hiệu lực, gia sư còn hoạt động, phụ huynh chưa phản hồi.<br>3. Phụ huynh chọn **Xác nhận đồng ý**.<br>4. Hệ thống lưu xác nhận, tạo lớp dạy thử kèm lịch học, chuyển hợp đồng sang **Đã xác nhận**, đóng tin đăng, mở số điện thoại phụ huynh cho gia sư và thông báo cho các bên. |
| Kịch bản thay thế | **3a. Phụ huynh từ chối hợp đồng**<br>3a1. Phụ huynh chọn **Từ chối**, nhập lý do (không bắt buộc) và xác nhận.<br>3a2. Hệ thống chuyển hợp đồng sang **Đã từ chối**, ghi lý do, gửi tin hệ thống vào cuộc trò chuyện và thông báo cho gia sư.<br>3a3. Gia sư và phụ huynh tiếp tục trao đổi, số điện thoại vẫn ẩn và phụ huynh có thể nhận hợp đồng mới từ gia sư. |
| Ngoại lệ | **4a. Hợp đồng không còn chờ xác nhận**<br>4a1. Hệ thống báo hợp đồng đã quá hạn hoặc không còn hiệu lực.<br>4a2. Phụ huynh chỉ xem được nội dung và trạng thái hợp đồng.<br><br>**4b. Mất kết nối khi phản hồi**<br>4b1. Hệ thống không ghi nhận phản hồi và giữ nguyên trạng thái hợp đồng.<br>4b2. Phụ huynh thử lại. |

*Bảng 2.10. Kịch bản UC-PA02*

### 2.2.6. Use case Thanh toán phí nhận lớp

![Biểu đồ use case phân rã Thanh toán phí nhận lớp](<Chuong 2/Muc_2.2/UC_Diagram/Thanh toán phí nhận lớp.png>)

*Hình 2.6. Biểu đồ use case phân rã Thanh toán phí nhận lớp*

| Mã UC | UC-T03 |
| --- | --- |
| Tên UC | Thanh toán phí nhận lớp |
| Actor | Gia sư |
| Mô tả | Gia sư xem khoản phí nhận lớp của lớp offline và thanh toán bằng mã QR do PayOS sinh ra. Khi PayOS báo giao dịch thành công và đủ tiền, hệ thống tự đóng khoản phí |
| Tiền điều kiện | • Gia sư đã đăng nhập và tài khoản đang hoạt động.<br>• Gia sư có ít nhất một khoản phí nhận lớp ở trạng thái **Chưa thanh toán**.<br>• Khoản phí đã có số tiền cụ thể. |
| Hậu điều kiện | • Thanh toán đủ tiền: giao dịch PayOS chuyển `PAID`, khoản phí chuyển **Đã đóng**, hệ thống lưu thời điểm thanh toán và giao dịch tương ứng.<br>• Chưa thanh toán xong: khoản phí vẫn **Chưa thanh toán**, mã QR còn hạn được dùng lại cho lần thử sau.<br>• Lịch sử sự kiện của từng giao dịch (tạo QR, nhận thông báo, đổi trạng thái) được ghi đầy đủ, không xóa (NFR-06). |
| Kịch bản chính | 1. Gia sư mở Cổng Gia sư và chọn mục **Phí nhận lớp**.<br>2. Hệ thống hiển thị thẻ thống kê và hai tab **Chưa thanh toán**, **Đã đóng**, mỗi khoản gồm lớp, số tiền phải nộp và trạng thái.<br>3. Gia sư chọn một khoản phí để xem **Chi tiết khoản phí** gồm số tiền, tỷ lệ phí, học phí mỗi buổi, trạng thái, thông tin lớp và bảng **Lịch sử giao dịch**.<br>4. Gia sư chọn **Mở mã QR thanh toán**. Hệ thống mở hộp thoại **Thanh toán bằng QR PayOS** và gọi PayOS ngay.<br>5. Hệ thống tạo giao dịch mới ở trạng thái `PENDING` và hiển thị mã QR, mã giao dịch, số tiền, thời điểm hết hạn, thông tin chuyển khoản tay và nút mở trang thanh toán PayOS. Khoản phí vẫn **Chưa thanh toán**.<br>6. Gia sư mở ứng dụng ngân hàng, quét mã QR và chuyển khoản đúng số tiền, đúng nội dung.<br>7. PayOS gửi thông báo giao dịch tới hệ thống. Hệ thống kiểm tra chữ ký, chống xử lý trùng bằng khóa lũy đẳng và đối chiếu số tiền nhận với số tiền khoản phí.<br>8. Nếu nhận đủ tiền, hệ thống chuyển giao dịch sang `PAID` và khoản phí sang **Đã đóng**. Hộp thoại tự làm mới mỗi 15 giây (hoặc khi gia sư chọn **Làm mới**) nên hiển thị kết quả mà không cần tải lại trang. |
| Kịch bản thay thế | **4a. Đang có mã QR còn hạn và đúng số tiền**<br>4a1. Gia sư chọn **Mở mã QR thanh toán** khi đã có một giao dịch `PENDING` chưa hết hạn với đúng số tiền hiện tại của khoản phí.<br>4a2. Hệ thống trả lại đúng mã QR của giao dịch đang chờ, không tạo giao dịch PayOS mới (mỗi khoản phí chỉ có một giao dịch `PENDING` hiệu lực).<br>Quay về bước 6 của kịch bản chính (gia sư quét mã QR đã có để chuyển khoản).<br><br>**4b. Mã QR cũ đã hết hạn hoặc số tiền khoản phí đã thay đổi**<br>4b1. Giao dịch `PENDING` cũ đã hết hạn, hoặc số tiền của giao dịch đang chờ không còn khớp số tiền hiện tại của khoản phí.<br>4b2. Hệ thống chuyển giao dịch cũ sang `EXPIRED`, ghi lại sự kiện lịch sử.<br>4b3. Hệ thống tạo giao dịch PayOS mới với số tiền hiện tại.<br>Quay về bước 5 của kịch bản chính (hiển thị mã QR mới). |
| Ngoại lệ | **5a. Cổng PayOS chưa được cấu hình hoặc lỗi kết nối**<br>5a1. Hệ thống không thể tạo mã QR, thông báo "Thanh toán PayOS hiện chưa được cấu hình" hoặc "Không thể tạo mã QR PayOS, vui lòng thử lại".<br>5a2. Gia sư chọn **Thử lại** trong hộp thoại sau ít phút.<br>Quay về bước 4 của kịch bản chính.<br><br>**8a. Thanh toán thiếu tiền hoặc giao dịch không khớp**<br>8a1. Số tiền nhận không đủ, khoản phí đã hủy hoặc giao dịch không gắn với khoản phí nào.<br>8a2. Hệ thống chuyển giao dịch sang `ANOMALY` kèm ghi chú nguyên nhân, khoản phí vẫn **Chưa thanh toán** và chờ kế toán đối chiếu. |

*Bảng 2.11. Kịch bản UC-T03*

### 2.2.7. Use case Quản lý quiz

![Biểu đồ use case phân rã Quản lý quiz](<Chuong 2/Muc_2.2/UC_Diagram/Quản lý quizz.png>)

*Hình 2.7. Biểu đồ use case phân rã Quản lý quiz*

| Mã UC | UC-T04 |
| --- | --- |
| Tên UC | Quản lý quiz |
| Actor | Gia sư |
| Mô tả | Gia sư soạn quiz trắc nghiệm gắn với bài giảng của lớp, nhập câu hỏi thủ công, từ tệp JSON hoặc nhờ Trợ lý AI đề xuất, kiểm tra và chỉnh sửa rồi lưu nháp hoặc giao cho học sinh |
| Tiền điều kiện | • Gia sư đã đăng nhập và tài khoản đang hoạt động.<br>• Gia sư đang phụ trách lớp học có học sinh và lớp có bài giảng để gắn quiz.<br>• Nếu dùng Trợ lý AI, hệ thống truy cập được dịch vụ AI. |
| Hậu điều kiện | • Quiz được gắn với bài giảng của lớp và có ít nhất một câu hỏi hợp lệ.<br>• Quiz ở trạng thái **Bản nháp** nếu gia sư chưa giao.<br>• Quiz chuyển sang **Đã giao** khi gia sư xác nhận giao bài, học sinh nhận thông báo có quiz mới. |
| Kịch bản chính | 1. Gia sư mở một bài giảng thuộc lớp đang phụ trách và chọn **Soạn Quiz**.<br>2. Hệ thống hiển thị màn hình soạn quiz gồm tiêu đề, danh sách câu hỏi và khu vực xem trước nội dung.<br>3. Gia sư nhập tiêu đề quiz và tạo câu hỏi trắc nghiệm với bốn phương án A, B, C, D.<br>4. Gia sư chọn đáp án đúng, có thể bổ sung lời giải thích, trình độ CEFR và kỹ năng liên quan cho từng câu.<br>5. Gia sư kiểm tra, sắp xếp và chỉnh sửa các câu hỏi trên màn hình soạn quiz.<br>6. Gia sư có thể sử dụng Trợ lý AI để yêu cầu tạo câu hỏi mới hoặc chỉnh sửa câu hỏi theo chủ đề, trình độ và kỹ năng của học sinh.<br>7. Hệ thống hiển thị nội dung AI đề xuất để gia sư xem xét, gia sư tự quyết định giữ, sửa hoặc loại bỏ nội dung trước khi lưu.<br>8. Gia sư chọn **Lưu nháp** nếu muốn hoàn thiện quiz sau. Hệ thống lưu quiz ở trạng thái **Bản nháp**.<br>9. Khi quiz đã đủ nội dung, gia sư chọn **Giao bài**.<br>10. Hệ thống kiểm tra tiêu đề, số lượng câu hỏi, nội dung câu hỏi, bốn phương án và đáp án đúng.<br>11. Hệ thống hiển thị thông tin xác nhận để gia sư kiểm tra lại quiz và học sinh nhận bài.<br>12. Gia sư xác nhận giao bài. Hệ thống chuyển quiz sang trạng thái **Đã giao**, gửi thông báo cho học sinh và hiển thị kết quả giao bài thành công. |
| Kịch bản thay thế | **3a. Nhập câu hỏi từ JSON**<br>3a1. Gia sư chọn **Nhập từ JSON** trên màn hình soạn quiz.<br>3a2. Gia sư dán nội dung JSON hoặc chọn tệp JSON/TXT từ máy tính.<br>3a3. Hệ thống kiểm tra cấu trúc, các trường bắt buộc và các câu hỏi hợp lệ.<br>3a4. Gia sư chọn thêm câu hỏi vào cuối hoặc thay thế các câu hiện có, sau đó kiểm tra lại trước khi lưu hoặc giao.<br>Quay về bước 5 của kịch bản chính (gia sư kiểm tra, sắp xếp và chỉnh sửa các câu hỏi vừa nhập).<br><br>**5a. Lưu quiz để hoàn thiện sau**<br>5a1. Gia sư chọn **Lưu nháp** thay vì **Giao bài**.<br>5a2. Hệ thống lưu nội dung hiện tại ở trạng thái **Bản nháp**.<br>5a3. Gia sư có thể mở lại quiz, bổ sung hoặc chỉnh sửa câu hỏi rồi giao bài sau.<br>Quay về bước 5 của kịch bản chính khi mở lại quiz, từ đó có thể tiếp tục đến bước 9–12. |
| Ngoại lệ | **6a. Trợ lý AI không phản hồi hoặc mất kết nối**<br>6a1. Gia sư gửi yêu cầu tạo hoặc chỉnh sửa câu hỏi cho Trợ lý AI.<br>6a2. Nếu AI không phản hồi, hệ thống thông báo lỗi và cho phép gia sư chọn **Thử lại**.<br>6a3. Các câu hỏi đã có trên màn hình soạn quiz không bị mất, gia sư có thể tiếp tục soạn thủ công.<br>Quay về bước 5 của kịch bản chính hoặc thử lại bước 6.<br><br>**3b. Dữ liệu nhập từ JSON không hợp lệ**<br>3b1. Hệ thống phát hiện tệp không đúng định dạng, JSON không hợp lệ hoặc câu hỏi thiếu trường bắt buộc.<br>3b2. Hệ thống thông báo phần dữ liệu lỗi và chỉ cho phép nhập các câu hợp lệ, nếu có.<br>3b3. Gia sư chọn tệp khác hoặc sửa nội dung rồi nhập lại.<br>Quay về bước 3a2 (gia sư chọn lại tệp hoặc nội dung JSON). |

*Bảng 2.12. Kịch bản UC-T04*

## 2.3. Máy trạng thái

Mục này mô tả vòng đời của sáu đối tượng có nhiều trạng thái nghiệp vụ: hồ sơ gia sư, đơn lớp cần gia sư, lớp học, hợp đồng lớp học, đơn khiếu nại và đơn giao dịch bất thường. Hệ thống chỉ cho chuyển trạng thái theo các đường được định nghĩa; thao tác không hợp với trạng thái hiện tại bị từ chối.

### 2.3.1. Hồ sơ gia sư

![Máy trạng thái hồ sơ gia sư](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May_trang_thai_ho_so_gia_su.png>)

*Hình 2.8. Máy trạng thái hồ sơ gia sư*

Hồ sơ được tạo ở trạng thái `INCOMPLETE` khi gia sư đăng ký tài khoản. Chỉ gia sư có hồ sơ `ACTIVE` mới được ứng tuyển lớp và nhắn tin nhận lớp. Bảng 2.13 mô tả các chuyển trạng thái.

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Đăng ký tài khoản gia sư | `INCOMPLETE` | Gia sư |
| `INCOMPLETE` | Lưu nháp, cập nhật hồ sơ | `INCOMPLETE` | Gia sư |
| `INCOMPLETE` | Gửi duyệt | `PENDING` | Gia sư |
| `PENDING` | Rút hồ sơ | `INCOMPLETE` | Gia sư |
| `PENDING` | Duyệt | `ACTIVE` | Nhân viên hỗ trợ, quản trị viên |
| `PENDING` | Từ chối, bắt buộc kèm lý do | `REJECTED` | Nhân viên hỗ trợ, quản trị viên |
| `REJECTED` | Sửa hồ sơ và gửi duyệt lại | `PENDING` | Gia sư |
| `ACTIVE` | Tạm ngưng | `INACTIVE` | Nhân viên hỗ trợ, quản trị viên |
| `INACTIVE` | Kích hoạt lại | `ACTIVE` | Nhân viên hỗ trợ, quản trị viên |

*Bảng 2.13. Chuyển trạng thái của hồ sơ gia sư*

Khi gửi duyệt lại, lý do từ chối và thông tin người duyệt của lần trước được xóa. Hồ sơ `ACTIVE` vẫn sửa được một số trường cho phép mà không phải duyệt lại.

### 2.3.2. Đơn lớp cần gia sư

![Máy trạng thái đơn lớp cần gia sư](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai Don lop can gia su.png>)

*Hình 2.9. Máy trạng thái đơn lớp cần gia sư*

Đơn lớp cần gia sư là bản ghi nhu cầu học, được tạo khi phụ huynh đăng tin, khi nhân viên hỗ trợ tạo đơn hoặc khi có yêu cầu tư vấn. Mỗi đơn có một nhân viên hỗ trợ phụ trách; đơn chưa có người phụ trách nằm ở hàng chưa gán (Bảng 2.14).

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Phụ huynh đăng tin hoặc khách gửi yêu cầu tư vấn | `NEW` | Phụ huynh, khách |
| (bắt đầu) | Nhân viên hỗ trợ tạo đơn hộ phụ huynh | `WORKING` | Nhân viên hỗ trợ, quản trị viên |
| `NEW` | Nhân viên hỗ trợ phụ trách đơn bắt đầu xử lý | `WORKING` | Nhân viên hỗ trợ |
| `WORKING` | Trả đơn về hàng chưa gán | `NEW` | Nhân viên hỗ trợ phụ trách |
| `WORKING` | Gọi điện xác nhận, duyệt và đăng lớp | `OPEN` | Nhân viên hỗ trợ, quản trị viên |
| `OPEN` | Gỡ đăng tuyển để sửa thông tin | `WORKING` hoặc `NEW` | Nhân viên hỗ trợ phụ trách |
| `NEW`, `WORKING`, `OPEN` | Phụ huynh đóng tin hoặc trung tâm hủy | `CANCELLED` | Phụ huynh, nhân viên hỗ trợ, quản trị viên |
| `OPEN`, `REMATCH` | Hợp đồng lớp học được xác nhận đủ | `MATCHED` | Phụ huynh, gia sư |
| `MATCHED` | Ghép lại sau dạy thử thất bại, hoặc theo đơn khiếu nại | `REMATCH` | Nhân viên hỗ trợ, quản trị viên |
| `MATCHED`, `REMATCH` | Hủy đơn | `CANCELLED` | Nhân viên hỗ trợ, quản trị viên |

*Bảng 2.14. Chuyển trạng thái của đơn lớp cần gia sư*

Khi ghép lại, gia sư cũ bị loại khỏi đơn và không ứng tuyển lại được; các ứng viên trước đó bị từ chối được đưa trở lại danh sách. Khi gỡ đăng tuyển, các lượt ứng tuyển chưa xử lý bị xóa và gia sư được thông báo. Đơn đã có lớp học chính thức không hủy được ở màn hình đơn lớp; muốn hủy lớp hoặc ghép lại phải qua đơn khiếu nại, trong một tháng kể từ ngày học chính thức (BR-18). `CANCELLED` là trạng thái kết thúc.

### 2.3.3. Lớp học

![Máy trạng thái lớp học](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Lop hoc.png>)

*Hình 2.10. Máy trạng thái lớp học*

Lớp học được tạo ở trạng thái dạy thử `TRIAL` khi hợp đồng lớp học được xác nhận đủ (Bảng 2.15).

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Hợp đồng lớp học được xác nhận đủ | `TRIAL` | Phụ huynh, gia sư |
| `TRIAL` | Báo cáo dạy thử thành công, hoặc nhân viên hỗ trợ xác nhận ghép thành công; lớp online phải chờ phụ huynh đóng đủ học phí tháng đầu | `ACTIVE` | Gia sư, nhân viên hỗ trợ, phụ huynh |
| `TRIAL` | Báo cáo dạy thử thất bại, bắt buộc kèm lý do | `TRIAL_FAIL` | Gia sư |
| `TRIAL_FAIL` | Không chấp nhận báo cáo, cho dạy thử tiếp | `TRIAL` | Nhân viên hỗ trợ |
| `TRIAL_FAIL` | Xác nhận hủy lớp | `CANCELLED` | Nhân viên hỗ trợ |
| `TRIAL` | Hủy đơn, ghép lại, hủy lớp trực tiếp hoặc theo đơn khiếu nại | `CANCELLED` | Nhân viên hỗ trợ, quản trị viên |
| `ACTIVE` | Hủy lớp hoặc ghép lại theo đơn khiếu nại đã giải quyết | `CANCELLED` | Nhân viên hỗ trợ, quản trị viên |
| `ACTIVE` | Lớp ngắn hạn quá ngày kết thúc (tác vụ chạy hằng ngày) | `COMPLETED` | Hệ thống |

*Bảng 2.15. Chuyển trạng thái của lớp học*

Mỗi lớp có tối đa một báo cáo dạy thử, và chỉ báo cáo được khi ca dạy thử đã được thiết lập. Với lớp offline, báo cáo thành công chuyển lớp sang `ACTIVE` ngay và khoản phí nhận lớp được kích hoạt. Với lớp online, báo cáo thành công chỉ gửi yêu cầu đóng học phí; lớp sang `ACTIVE` khi phụ huynh đóng đủ học phí tháng đầu (BR-10). Báo cáo thất bại đưa lớp vào hàng đợi để nhân viên hỗ trợ xử lý: cho dạy thử tiếp, hủy lớp, hoặc ghép lại đơn; khi ghép lại, lớp cũ giữ `TRIAL_FAIL` để lưu kết quả dạy thử. Khi lớp dạy thử bị hủy, khoản phí chưa thanh toán bị hủy theo và bài giảng của lớp được ẩn.

### 2.3.4. Hợp đồng lớp học

![Máy trạng thái hợp đồng lớp học](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Hop dong lop hoc.png>)

*Hình 2.11. Máy trạng thái hợp đồng lớp học*

Hợp đồng lớp học ghi học sinh, hình thức học, học phí và lịch học hằng tuần mà hai bên thống nhất. Hợp đồng có hai nguồn: gia sư tạo trong phòng chat sau khi đã trao đổi với phụ huynh, hoặc nhân viên hỗ trợ tạo cho một lượt ứng tuyển của đơn lớp cần gia sư. Hạn xác nhận là 7 ngày (BR-08). Mọi trạng thái khác `PENDING` là trạng thái kết thúc; muốn thay đổi nội dung, người tạo lập hợp đồng mới (Bảng 2.16).

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Gia sư tạo hợp đồng trong phòng chat; gia sư được coi là đã xác nhận | `PENDING` | Gia sư |
| (bắt đầu) | Nhân viên hỗ trợ tạo hợp đồng cho một lượt ứng tuyển | `PENDING` | Nhân viên hỗ trợ |
| `PENDING` | Một bên xác nhận, bên kia chưa xác nhận (chỉ với hợp đồng do nhân viên hỗ trợ tạo) | `PENDING` | Gia sư hoặc phụ huynh |
| `PENDING` | Bên cuối cùng xác nhận, khi đủ điều kiện | `ACCEPTED` | Phụ huynh hoặc gia sư |
| `PENDING` | Phụ huynh từ chối | `REJECTED` | Phụ huynh |
| `PENDING` | Gia sư từ chối hợp đồng do nhân viên hỗ trợ tạo | `REJECTED` | Gia sư |
| `PENDING` | Gia sư rút hợp đồng do mình tạo, kèm lý do | `CANCELLED` | Gia sư |
| `PENDING` | Quá hạn, gia sư không còn hoạt động, đơn không còn nhận ghép, hợp đồng khác của cùng đơn được xác nhận, lịch gia sư bị trùng khi xác nhận, hoặc phòng chat bị vô hiệu | `EXPIRED` | Hệ thống |

*Bảng 2.16. Chuyển trạng thái của hợp đồng lớp học*

Khi hợp đồng chuyển sang `ACCEPTED`, trong cùng một giao dịch hệ thống tạo tài khoản học sinh nếu chưa có, tạo lớp `TRIAL` cùng lịch học cố định và khoản thu nháp, chuyển đơn lớp liên quan sang `MATCHED`, đồng thời mở số điện thoại phụ huynh cho gia sư. Một tác vụ định kỳ đánh dấu hết hiệu lực các hợp đồng quá hạn, hợp đồng của gia sư không còn hoạt động và của đơn không còn nhận ghép; các trường hợp còn lại được xử lý ngay trong thao tác gây ra chúng.

### 2.3.5. Đơn khiếu nại

![Máy trạng thái đơn khiếu nại](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Don khieu nai.png>)

*Hình 2.12. Máy trạng thái đơn khiếu nại*

Đơn khiếu nại do nhân viên hỗ trợ lập khi phụ huynh hoặc gia sư yêu cầu hủy lớp hoặc ghép lại gia sư (BR-18, BR-19). Tên trạng thái trong ngoặc là tên hiển thị trên giao diện (Bảng 2.17).

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Lập đơn cho lớp còn trong hạn khiếu nại | `PENDING` (Chờ xử lý) | Nhân viên hỗ trợ |
| `PENDING` | Sửa thông tin người yêu cầu, mong muốn, nội dung | `PENDING` | Nhân viên hỗ trợ |
| `PENDING` | Người yêu cầu rút đơn | `CANCELLED` (Đã rút) | Nhân viên hỗ trợ |
| `PENDING` | Từ chối, bắt buộc kèm lý do | `REJECTED` (Đã từ chối) | Nhân viên hỗ trợ phụ trách lớp, quản trị viên |
| `PENDING` | Giải quyết, không phát sinh khoản phải chuyển | `RESOLVED` (Đã xử lý) | Nhân viên hỗ trợ phụ trách lớp, quản trị viên |
| `PENDING` | Giải quyết, phát sinh khoản hoàn tiền hoặc tiền công | `PROCESSING` (Chờ kế toán) | Nhân viên hỗ trợ phụ trách lớp, quản trị viên |
| `PROCESSING` | Kế toán trả lại khoản hoàn tiền, kèm lý do | `NEEDS_INFO` (Cần bổ sung) | Kế toán |
| `NEEDS_INFO` | Sửa tài khoản nhận, tạo lại khoản hoàn tiền | `PROCESSING` | Nhân viên hỗ trợ |
| `PROCESSING` | Đã chuyển hết các khoản (hoàn tiền, tiền công) | `RESOLVED` | Kế toán |

*Bảng 2.17. Chuyển trạng thái của đơn khiếu nại*

Lớp chỉ đổi trạng thái khi đơn được giải quyết: hệ thống hủy lớp hoặc ghép lại đơn lớp cần gia sư và tạo các khoản chuyển trong cùng một giao dịch. Rút đơn hoặc từ chối đơn thì lớp giữ nguyên. Khoản tiền công gia sư chỉ được chuyển khi đến hạn và không còn khoản hoàn tiền nào đang chờ; trong thời gian đó đơn vẫn ở `PROCESSING`. `RESOLVED`, `REJECTED`, `CANCELLED` là trạng thái kết thúc.

### 2.3.6. Đơn giao dịch bất thường

![Máy trạng thái đơn giao dịch bất thường](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Don giao dich bat thuong.png>)

*Hình 2.13. Máy trạng thái đơn giao dịch bất thường*

Đơn giao dịch bất thường do nhân viên hỗ trợ lập và kế toán xác minh (BR-24). Mỗi lần xác nhận hoặc gửi lại sinh một khoản hoàn tiền mới chờ kế toán chuyển (Bảng 2.18).

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Lập đơn kèm số tiền, lý do và tài khoản nhận | `PENDING` (Chờ xác minh) | Nhân viên hỗ trợ |
| `PENDING` | Xác nhận, kèm ảnh minh chứng | `AWAITING_REFUND` (Chờ hoàn tiền) | Kế toán |
| `PENDING` | Từ chối, kèm lý do | `REJECTED` (Đã từ chối) | Kế toán |
| `AWAITING_REFUND` | Chuyển khoản, kèm biên lai | `REFUNDED` (Đã hoàn tiền) | Kế toán |
| `AWAITING_REFUND` | Trả lại khoản hoàn tiền, kèm lý do | `NEEDS_INFO` (Cần bổ sung) | Kế toán |
| `NEEDS_INFO` | Sửa tài khoản nhận và gửi lại | `AWAITING_REFUND` | Nhân viên hỗ trợ |

*Bảng 2.18. Chuyển trạng thái của đơn giao dịch bất thường*

Người xác minh và người chuyển khoản phải khác người lập đơn (BR-22, BR-24). `REFUNDED` và `REJECTED` là trạng thái kết thúc.

## 2.4. Biểu đồ lớp

### 2.4.1. Trích rút lớp thực thể

Các lớp thực thể được trích rút từ mô tả nghiệp vụ ở mục 2.1. Tên lớp và thuộc tính đặt bằng tiếng Anh, khớp tên bảng và cột trong cơ sở dữ liệu (cột dạng `snake_case` đổi sang `camelCase`) để pha thiết kế và cơ sở dữ liệu dùng tiếp mà không phải đổi tên. Lớp "lớp học" đặt tên `TutoringClass` vì `Class` trùng từ khóa của Java. Ở pha phân tích, các lớp chưa có định danh, kiểu dữ liệu và phương thức. Bảng 2.19 liệt kê các lớp thực thể cùng thuộc tính nghiệp vụ tiêu biểu.

| Lớp | Thuộc tính | Mô tả |
|---|---|---|
| User | username, password, fullName, email, phone, dateOfBirth, gender, avatarUrl, role, status, mustChangePassword | Tài khoản đăng nhập và thông tin chung của mọi người dùng; `role` phân biệt vai trò |
| Employee (kế thừa User) | employeeCode, hiredDate | Nhân sự của trung tâm: nhân viên hỗ trợ, kế toán, quản trị viên |
| Tutor (kế thừa User) | address, hometown, university, major, educationStatus, bio, videoUrl, profileStatus, rejectionReason, submittedAt, reviewedAt, openToTeaching, bankAccountName, bankName, bankAccountNumber, storageTierExpiresAt | Hồ sơ gia sư và trạng thái duyệt; tài khoản ngân hàng dùng khi trung tâm chuyển tiền công hoặc hoàn phí |
| Student (kế thừa User) | school, grade, learningGoal, elo | Học sinh; `elo` là điểm trình độ dùng để trò chơi hóa kết quả luyện tập |
| Parent | fullName, phone, email, purpose, province, district, ward, address | Phụ huynh; có thể chưa có tài khoản đăng nhập |
| TutorCredential | credentialType, title, score, description, issuedAt, fileUrl, verified, verifiedAt | Bằng cấp, chứng chỉ, thành tích gia sư khai, kèm tệp minh chứng |
| TutorSpecialty | specialty, gradeLevel, verified, verifiedAt | Chuyên môn giảng dạy theo cấp học |
| TutorExperience | role, organization, period | Kinh nghiệm giảng dạy trước đây của gia sư |
| TutorPrice | teachingMode, pricePerSession, program | Học phí mỗi buổi gia sư đề nghị theo hình thức và chương trình |
| TutorServiceArea | province, district | Khu vực gia sư nhận dạy offline |
| TutorAvailability | dayOfWeek, timeSlot | Khung giờ rảnh trong tuần của gia sư |
| StorageTier | code, name, quotaBytes, isDefault, isPaid | Gói dung lượng lưu trữ tài liệu |
| TutorStorageSubscription | durationMonths, grantedAt, expiresAt | Một lần cấp gói lưu trữ cho gia sư, có thời hạn |
| ClassRequest | source, purpose, classRequirement, teachingMode, pricePerSession, sessionsPerWeek, sessionDurationMinutes, durationType, preferredSchedule, tutorRequirement, genderRequirement, feePercentage, studentName, studentGrade, contactName, contactPhone, province, district, address, status, cancelReason, assignedAt | Đơn lớp cần gia sư; `source` phân biệt tin phụ huynh đăng, đơn nhân viên hỗ trợ tạo và yêu cầu tư vấn |
| ClassApplication | message, status, appliedAt | Lượt ứng tuyển của gia sư vào một đơn lớp cần gia sư |
| ChatRoom | roomType, rocketRoomId, status, lastMessageAt, assignedAt, disabledAt, disabledReason | Phòng trao đổi giữa phụ huynh và gia sư; nội dung tin nhắn lưu ở Rocket.Chat |
| Contract | version, createdBy, studentName, studentGrade, studentLearningGoal, classType, feePercentage, pricePerSession, startDate, trialDate, trialTimeFrom, trialTimeTo, classMode, learningAddress, note, status, rejectionReason, tutorConfirmedAt, parentConfirmedAt, expiresAt, decidedAt, policyVersion, policySnapshot | Hợp đồng lớp học; `createdBy` cho biết gia sư hay nhân viên hỗ trợ lập, hai mốc xác nhận ghi việc xác nhận của từng bên |
| ContractScheduleSlot | dayOfWeek, startTime, endTime | Một buổi học hằng tuần trong hợp đồng |
| ContractPolicyVersion | version, content, note | Một phiên bản chính sách hợp đồng do quản trị viên tạo; hợp đồng lưu lại số phiên bản và nội dung tại lúc lập |
| TutoringClass | className, classType, status, teachingMode, pricePerSession, sessionsPerWeek, feePercentage, activeFrom, endDate, trialDate, trialStartTime, trialEndTime, trialMeetingUrl, trialLocation | Lớp học giữa một gia sư và một học sinh, từ dạy thử đến khi kết thúc |
| ClassSchedule | dayOfWeek, startTime, endTime, validFrom, validTo | Lịch học cố định hằng tuần, có thời gian hiệu lực |
| ScheduleException | exceptionDate, exceptionType, newDate, newStartTime, newEndTime, reason | Buổi nghỉ hoặc dời lịch so với lịch cố định |
| TrialReport | outcome, note, createdAt | Kết quả dạy thử gia sư báo cáo |
| TrialReportTask | status, resolution, resolvedAt | Việc nhân viên hỗ trợ xử lý lớp dạy thử thất bại |
| Lesson | title, status | Bài giảng của lớp |
| LessonMaterial | fileName, fileUrl, fileType, fileSize | Tệp tài liệu đính kèm bài giảng |
| TeachingLog | logDate, startTime, endTime, knowledge, homework | Nhật ký một buổi dạy |
| ClassSkill | name, description, status | Kỹ năng gia sư đặt cho lớp, dùng để phân loại câu hỏi |
| Quiz | title, status, source, totalQuestions, deadline | Bài quiz của bài giảng; `source` là nguồn câu hỏi |
| QuizQuestion | questionNumber, questionText, optionA, optionB, optionC, optionD, correctAnswer, explanation, cefrLevel | Câu hỏi trắc nghiệm bốn lựa chọn, có cấp CEFR |
| QuizAttempt | startedAt, completedAt, status, correctCount, totalQuestions, eloChange | Một lượt làm quiz của học sinh |
| QuizAnswer | selectedAnswer, isCorrect, eloBefore, eloAfter, answeredAt | Câu trả lời trong một lượt làm, ghi điểm Elo trước và sau |
| ReviewDeck | name, isDefault | Bộ thẻ ôn tập của học sinh |
| ReviewCard | questionText, correctAnswer, explanation, cefrLevel, nextReview, reviewCount, lastRating, reviewIntervalSeconds, easinessFactor, repetitions, lapses | Thẻ ôn chép nội dung câu hỏi; các thuộc tính cuối là tham số lịch ôn SM-2 |
| SpacedRepetitionReview | selectedAnswer, isCorrect, rating, answeredAt, nextReview, intervalSeconds | Một lượt ôn thẻ |
| Payment | payerType, feePercentage, amount, paymentMethod, status, dueDate, paidAt | Khoản thu của lớp: phí nhận lớp gia sư nộp, hoặc học phí tháng đầu phụ huynh đóng |
| PaymentTransaction | provider, providerOrderCode, requestedAmount, receivedAmount, payerAccount, status, qrCode, anomalyNote, paidAt, expiresAt | Một lần thanh toán qua PayOS |
| PaymentTransactionEvent | previousStatus, newStatus, eventType, providerEventId, idempotencyKey, createdAt | Sự kiện đổi trạng thái của giao dịch, chỉ thêm không sửa |
| PlatformFeePolicy | classType, feePercentage, effectiveFrom, active | Tỷ lệ phí nhận lớp theo loại lớp, có ngày hiệu lực |
| Complaint | complainantName, complainantPhone, complainantRole, desiredOutcome, complaintContent, caseType, sessionsTaught, requestOutcome, status, resolution, rejectReason, resolvedAt | Đơn khiếu nại hủy lớp hoặc ghép lại gia sư |
| ComplaintAttachment | fileUrl, fileName | Tệp minh chứng của đơn khiếu nại |
| Disbursement | type, amount, paidAmount, dueDate, recipientName, bankName, bankAccountNumber, status, rejectReason, proofUrl, processedAt | Khoản tiền trung tâm phải chuyển: hoàn phụ huynh, hoàn phí gia sư, tiền công gia sư, hoàn giao dịch bất thường |
| AbnormalTransaction | requesterRole, requesterName, requesterPhone, amount, reason, recipientName, bankName, bankAccountNumber, status, verifyProofUrl, rejectReason, verifiedAt | Đơn giao dịch bất thường cần trung tâm hoàn tiền |

*Bảng 2.19. Các lớp thực thể pha phân tích*

### 2.4.2. Biểu đồ lớp pha phân tích

Biểu đồ lớp pha phân tích được vẽ theo từng module nghiệp vụ (Hình 2.14 đến Hình 2.19). Mỗi hình gồm các lớp thực thể của module, cùng lớp của module khác mà nó tham chiếu.

![Biểu đồ lớp pha phân tích module Tài khoản](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-1_Tai_khoan.png>)

*Hình 2.14. Biểu đồ lớp pha phân tích module Tài khoản*

![Biểu đồ lớp pha phân tích module Hồ sơ gia sư](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-2_Ho_so_gia_su.png>)

*Hình 2.15. Biểu đồ lớp pha phân tích module Hồ sơ gia sư*

![Biểu đồ lớp pha phân tích module Yêu cầu lớp và lớp học](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.16. Biểu đồ lớp pha phân tích module Yêu cầu lớp và lớp học*

![Biểu đồ lớp pha phân tích module Nhắn tin và hợp đồng lớp học](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.17. Biểu đồ lớp pha phân tích module Nhắn tin và hợp đồng lớp học*

![Biểu đồ lớp pha phân tích module Học tập, quiz và ôn tập](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.18. Biểu đồ lớp pha phân tích module Học tập, quiz và ôn tập*

![Biểu đồ lớp pha phân tích module Thanh toán và khiếu nại](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.19. Biểu đồ lớp pha phân tích module Thanh toán và khiếu nại*

### 2.4.3. Biểu đồ lớp pha thiết kế


![Biểu đồ lớp pha thiết kế module Tài khoản](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-1_Tai_khoan.png>)

*Hình 2.20. Biểu đồ lớp pha thiết kế module Tài khoản*

![Biểu đồ lớp pha thiết kế module Hồ sơ gia sư](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-2_Ho_so_gia_su.png>)

*Hình 2.21. Biểu đồ lớp pha thiết kế module Hồ sơ gia sư*

![Biểu đồ lớp pha thiết kế module Yêu cầu lớp và lớp học](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.22. Biểu đồ lớp pha thiết kế module Yêu cầu lớp và lớp học*

![Biểu đồ lớp pha thiết kế module Nhắn tin và hợp đồng lớp học](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.23. Biểu đồ lớp pha thiết kế module Nhắn tin và hợp đồng lớp học*

![Biểu đồ lớp pha thiết kế module Học tập, quiz và ôn tập](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.24. Biểu đồ lớp pha thiết kế module Học tập, quiz và ôn tập*

![Biểu đồ lớp pha thiết kế module Thanh toán và khiếu nại](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.25. Biểu đồ lớp pha thiết kế module Thanh toán và khiếu nại*

## 2.5. Biểu đồ tuần tự

Mục này trình bày biểu đồ tuần tự cho luồng chính của năm nghiệp vụ: đăng ký gia sư, đăng lớp tìm gia sư, trao đổi và chốt lớp dạy thử, thanh toán phí nhận lớp qua mã QR PayOS và soạn quiz với trợ lý AI. Số thứ tự trong mỗi kịch bản trùng với số thông điệp trên biểu đồ tương ứng. Các nhánh rẽ được nêu bằng lời ở cuối kịch bản. 
### 2.5.1. Biểu đồ tuần tự Đăng ký gia sư

![Biểu đồ tuần tự Đăng ký gia sư và duyệt hồ sơ](<Chuong 2/Muc_2.5/Sequence 1,2,3,4,5/SD1 - Đăng ký gia sư.png>)

*Hình 2.26. Biểu đồ tuần tự Đăng ký gia sư và duyệt hồ sơ*

1. Gia sư gọi `AuthenticationController.registerTutor(request)`.
2. `AuthenticationController` gọi `AuthenticationService.registerTutor(request)`.
3. `AuthenticationService` gọi `UserRepository.existsByEmail(email)`.
4. `UserRepository` trả `false` — email chưa tồn tại.
5. `AuthenticationService` gọi `UserRepository.save(user)` — tạo user role `TUTOR`, trạng thái `ACTIVE`, `mustChangePassword = true`.
6. `UserRepository` trả `user` đã lưu.
7. `AuthenticationService` gọi `TutorRepository.save(tutor)` — tạo hồ sơ gia sư với `profileStatus = INCOMPLETE`.
8. `TutorRepository` trả `tutor`.
9. `AuthenticationService` trả `response` (chứa token và thông tin user) cho `AuthenticationController`.
10. `AuthenticationController` trả `token` cho Gia sư.
11. Gia sư gọi `TutorProfileController.uploadCredentialFiles(files)`.
12. `TutorProfileController` gọi `TutorProfileService.uploadCredentialFiles(files)`.
13. `TutorProfileService` gọi `StorageService.uploadFile("credentials", file)`.
14. `StorageService` trả `url` của file đã lưu.
15. `TutorProfileService` trả `urls` cho `TutorProfileController`.
16. `TutorProfileController` trả `urls` cho Gia sư.
17. Gia sư gọi `TutorProfileController.upsertProfile(request)`.
18. `TutorProfileController` gọi `TutorProfileService.upsertProfile(request)`.
19. `TutorProfileService` gọi `TutorRepository.save(tutor)` — lưu hồ sơ; service cũng cập nhật user và 6 nhóm dữ liệu con (khu vực dạy, chuyên môn, học phí, lịch rảnh, chứng chỉ, kinh nghiệm).
20. `TutorRepository` trả `tutor`.
21. `TutorProfileService` trả `profile` cho `TutorProfileController`.
22. `TutorProfileController` trả `profile` cho Gia sư.
23. Gia sư gọi `TutorProfileController.submitForReview()`.
24. `TutorProfileController` gọi `TutorProfileService.submitForReview()`.
25. `TutorProfileService` gọi `TutorRepository.save(tutor)` — chuyển `INCOMPLETE → PENDING`.
26. `TutorRepository` trả `tutor`.
27. `TutorProfileService` trả `profile (PENDING)` cho `TutorProfileController`.
28. `TutorProfileController` trả `profile (PENDING)` cho Gia sư.
29. Quản trị viên gọi `AdminTutorController.approve(tutorId)`.
30. `AdminTutorController` gọi `AdminTutorService.approve(tutorId)`.
31. `AdminTutorService` gọi `TutorRepository.save(tutor)` — chuyển `PENDING → ACTIVE`; service ghi audit log (không vẽ).
32. `TutorRepository` trả `tutor`.
33. `AdminTutorService` trả `profile (ACTIVE)` cho `AdminTutorController`.
34. `AdminTutorController` trả `profile (ACTIVE)` cho Quản trị viên.

### 2.5.2. Biểu đồ tuần tự Đăng lớp tìm gia sư

![Biểu đồ tuần tự Đăng lớp tìm gia sư](<Chuong 2/Muc_2.5/Sequence 1,2,3,4,5/SD2 - Đăng lớp.png>)

*Hình 2.27. Biểu đồ tuần tự Đăng lớp tìm gia sư*

1. Phụ huynh gọi `ParentController.createPosting(request)`.
2. `ParentController` gọi `ParentPostingService.create(request)`.
3. `ParentPostingService` gọi `JdbcTemplate.queryForObject(insertSql, Long.class, args)` — `INSERT class_requests` trạng thái `NEW`, `RETURNING id`.
4. `JdbcTemplate` trả `classRequestId`.
5. `ParentPostingService` gọi `ClassRequestAssignmentService.autoAssign(classRequestId)` — chọn nhân viên hỗ trợ đang trực.
6. `ClassRequestAssignmentService` trả `ownerId` (có thể rỗng nếu chưa có nhân viên).
7. `ParentPostingService` gọi `JdbcTemplate.update(notificationSql, args)` — tạo thông báo cho nhân viên hỗ trợ.
8. `JdbcTemplate` trả `rowsAffected`.
9. `ParentPostingService` trả `posting` (trạng thái `NEW`) cho `ParentController`.
10. `ParentController` trả `posting` cho Phụ huynh.
11. Nhân viên hỗ trợ gọi `StaffClassRequestController.update(id, request)`.
12. `StaffClassRequestController` gọi `StaffClassRequestService.update(id, request)`.
13. `StaffClassRequestService` gọi `PostingOwnerService.requireOwnsRequest(id)` — kiểm tra đúng người phụ trách.
14. `PostingOwnerService` trả `ok`.
15. `StaffClassRequestService` gọi `JdbcTemplate.update(requestSql, args)` — cập nhật thông tin lớp (chỉ khi tin ở `WORKING`/`REMATCH`).
16. `JdbcTemplate` trả `rowsAffected`.
17. `StaffClassRequestService` trả `detail` cho `StaffClassRequestController`.
18. `StaffClassRequestController` trả `detail` cho Nhân viên hỗ trợ.
19. Nhân viên hỗ trợ gọi `StaffClassRequestController.publish(id)`.
20. `StaffClassRequestController` gọi `StaffClassRequestService.publish(id)`.
21. `StaffClassRequestService` gọi `PostingOwnerService.requireOwnsRequest(id)`.
22. `PostingOwnerService` trả `ok`.
23. `StaffClassRequestService` gọi `JdbcTemplate.update(statusSql, args)` — chuyển `WORKING → OPEN`, gán `parent_id` và `handled_by`.
24. `JdbcTemplate` trả `rowsAffected`.
25. `StaffClassRequestService` gọi `JdbcTemplate.update(notificationSql, args)` — thông báo phụ huynh tin đã được đăng.
26. `JdbcTemplate` trả `rowsAffected`.
27. `StaffClassRequestService` trả `detail` cho `StaffClassRequestController`.
28. `StaffClassRequestController` trả `detail` cho Nhân viên hỗ trợ.

### 2.5.3. Biểu đồ tuần tự Trao đổi và chốt lớp dạy thử

![Biểu đồ tuần tự Trao đổi và chốt lớp dạy thử](<Chuong 2/Muc_2.5/Sequence 1,2,3,4,5/SD3 - Trao đổi và chốt lớp dạy thử.png>)

*Hình 2.28. Biểu đồ tuần tự Trao đổi và chốt lớp dạy thử*

1. Phụ huynh gọi `ChatController.openApplication(request)`.
2. `ChatController` gọi `ChatRoomService.openApplicationRoom(applicationId)`.
3. `ChatRoomService` gọi `RocketChatClient.createPrivateRoom(namePrefix, usernames)` — tạo phòng chat riêng trên Rocket.Chat.
4. `RocketChatClient` trả `rocketRoomId`.
5. `ChatRoomService` gọi `JdbcTemplate.queryForObject(insertRoomSql, Long.class, args)` — lưu `chat_rooms`, `RETURNING id`.
6. `JdbcTemplate` trả `roomId`.
7. `ChatRoomService` trả `roomId` cho `ChatController`.
8. `ChatController` trả `roomId` cho Phụ huynh.
9. Phụ huynh gọi `ChatController.send(roomId, request)`.
10. `ChatController` gọi `ChatMessageService.send(roomId, text, audience)`.
11. `ChatMessageService` gọi `RocketChatClient.sendMessage(roomId, text)`.
12. `RocketChatClient` trả `messageId`.
13. `ChatMessageService` trả `message` cho `ChatController`.
14. `ChatController` trả `message` cho Phụ huynh.
15. Gia sư gọi `ChatController.send(roomId, request)`.
16. `ChatController` gọi `ChatMessageService.send(roomId, text, audience)`.
17. `ChatMessageService` gọi `RocketChatClient.sendMessage(roomId, text)`.
18. `RocketChatClient` trả `messageId`.
19. `ChatMessageService` trả `message` cho `ChatController`.
20. `ChatController` trả `message` cho Gia sư.
21. Gia sư gọi `ChatController.createContract(roomId, request)`.
22. `ChatController` gọi `ContractService.create(roomId, request)`.
23. `ContractService` gọi `JdbcTemplate.queryForObject(insertContractSql, Long.class, args)` — `INSERT contracts`, `RETURNING id`.
24. `JdbcTemplate` trả `contractId`.
25. `ContractService` gọi `RocketChatClient.sendMessage(roomId, contractCardText)` — gửi thẻ hợp đồng vào phòng chat.
26. `RocketChatClient` trả `messageId`.
27. `ContractService` trả `contract` cho `ChatController`.
28. `ChatController` trả `contract` cho Gia sư.
29. Phụ huynh gọi `ChatController.accept(contractId)`.
30. `ChatController` gọi `ContractAcceptService.accept(contractId)`.
31. `ContractAcceptService` gọi `StudentAccountService.ensureStudent(parentId, studentName, phone, grade)` — tạo hoặc lấy tài khoản học sinh.
32. `StudentAccountService` trả `studentId`.
33. `ContractAcceptService` gọi `JdbcTemplate.queryForObject(insertClassSql, Long.class, args)` — tạo lớp `TRIAL`, `RETURNING id`.
34. `JdbcTemplate` trả `classId`.
35. `ContractAcceptService` gọi `JdbcTemplate.update(acceptContractSql, args)` — chuyển hợp đồng sang `ACCEPTED`.
36. `JdbcTemplate` trả `rowsAffected`.
37. `ContractAcceptService` trả `classInfo` cho `ChatController`.
38. `ChatController` trả `classInfo` cho Phụ huynh.

### 2.5.4. Biểu đồ tuần tự Thanh toán phí nhận lớp qua mã QR PayOS

![Biểu đồ tuần tự Thanh toán phí nhận lớp qua mã QR PayOS](<Chuong 2/Muc_2.5/Sequence 1,2,3,4,5/SD4 - Thanh toan phi nhan lop qua QR PayOS.png>)

*Hình 2.29. Biểu đồ tuần tự Thanh toán phí nhận lớp qua mã QR PayOS*

1. Gia sư mở màn hình **Phí nhận lớp**, chọn một khoản phí **Chưa thanh toán** rồi bấm **Mở mã QR thanh toán**.
2. Frontend mở hộp thoại **Thanh toán bằng QR PayOS** và ngay lập tức gửi yêu cầu tới phương thức `createPayosQr()` của `PaymentController`.
3. `PaymentController` gọi phương thức `createQr()` của `PaymentTransactionService`.
4. `PaymentTransactionService` gọi phương thức `findByIdForUpdate()` của `PaymentRepository` để khóa dòng khoản phí, sau đó kiểm tra khoản phí thuộc đúng lớp của gia sư đang đăng nhập.
5. Database trả thông tin khoản phí và gia sư phụ trách lớp.
6. `PaymentTransactionService` kiểm tra trạng thái khoản phí (từ chối nếu đã `PAID` hoặc `CANCELLED`/chưa có số tiền), sau đó gọi phương thức `findPendingByPaymentIdForUpdate()` của `PaymentTransactionRepository` để tìm giao dịch `PENDING` gần nhất của khoản phí này.
7. Database trả giao dịch `PENDING` đang có (nếu có).
8. **Nếu** giao dịch `PENDING` đó còn hạn và đúng số tiền hiện tại của khoản phí: `PaymentTransactionService` trả lại luôn thông tin mã QR đã lưu của giao dịch này, **bỏ qua bước 9–15** (luồng thay thế 4a của UC-T03).
9. **Ngược lại**, nếu có giao dịch `PENDING` cũ nhưng đã hết hạn hoặc sai số tiền: `PaymentTransactionService` chuyển giao dịch đó sang `EXPIRED` bằng phương thức `saveAndFlush()` của `PaymentTransactionRepository`, rồi ghi sự kiện lịch sử `STATUS_CHANGED` bằng phương thức `save()` của `PaymentTransactionEventRepository` (luồng thay thế 4b của UC-T03).
10. `PaymentTransactionService` sinh mã đơn hàng (`orderCode`) mới và gọi `PayosGateway.createPayment()`.
11. `PayosGateway` ký chữ ký HMAC-SHA256 cho yêu cầu rồi gọi API `POST /v2/payment-requests` của PayOS.
12. PayOS trả về mã QR, đường dẫn thanh toán (`checkoutUrl`), thời điểm hết hạn và thông tin tài khoản ngân hàng nhận tiền.
13. `PayosGateway` trả kết quả cho `PaymentTransactionService`.
14. `PaymentTransactionService` gọi phương thức `saveAndFlush()` của `PaymentTransactionRepository` để lưu giao dịch mới với trạng thái `PENDING`.
15. Database xác nhận đã lưu giao dịch; `PaymentTransactionService` ghi tiếp sự kiện lịch sử `QR_CREATED` bằng phương thức `save()` của `PaymentTransactionEventRepository`.
16. `PaymentTransactionService` trả thông tin mã QR (mã giao dịch, mã QR, số tiền, hạn, thông tin chuyển khoản tay) cho `PaymentController`.
17. `PaymentController` trả kết quả về Frontend.
18. Frontend hiển thị mã QR, nút mở trang thanh toán PayOS và khối chuyển khoản tay; bắt đầu vòng lặp làm mới trạng thái mỗi 15 giây.
19. Gia sư quét mã QR và chuyển khoản bằng ứng dụng ngân hàng (ngoài hệ thống).
20. PayOS gửi webhook kèm payload JSON báo trạng thái giao dịch tới phương thức `receive()` của `PayosWebhookController`.
21. `PayosWebhookController` gọi `PayosGateway.verifyAndParseWebhook()` để kiểm tra chữ ký của payload và tách lấy mã đơn hàng, trạng thái, số tiền nhận được.
22. `PayosGateway` trả về đối tượng thông báo đã xác thực; nếu chữ ký sai hoặc payload thiếu trường bắt buộc thì báo lỗi ngay, không gọi bước 23.
23. `PayosWebhookController` gọi phương thức `handleWebhook()` của `PaymentTransactionService`.
24. `PaymentTransactionService` gọi phương thức `findByProviderAndProviderOrderCode()` của `PaymentTransactionRepository` để tìm giao dịch theo `providerOrderCode` trong webhook.
25. Database trả giao dịch tương ứng (trường hợp ngoại lệ: nếu không tìm thấy, `PaymentTransactionService` lưu luôn một giao dịch `ORPHAN` không gắn khoản phí và dừng xử lý).
26. `PaymentTransactionService` gọi phương thức `findByIdForUpdate()` của `PaymentTransactionRepository` để khóa dòng giao dịch, sau đó gọi phương thức `existsByIdempotencyKey()` của `PaymentTransactionEventRepository` để kiểm tra khóa chống xử lý trùng (idempotency key ghép từ mã đơn hàng + trạng thái webhook).
27. Database trả kết quả khóa đã tồn tại hay chưa; nếu đã tồn tại (webhook gửi lặp) hoặc giao dịch không còn `PENDING`, `PaymentTransactionService` chỉ ghi lại sự kiện `WEBHOOK_RECEIVED` rồi dừng, không xử lý lại.
28. `PaymentTransactionService` cập nhật số tiền nhận được vào giao dịch, đối chiếu với số tiền khoản phí đang cần thu.
29. **Nếu** số tiền nhận đủ và khoản phí còn hợp lệ: `PaymentTransactionService` gọi `markPaid()` của `PaymentService`.
30. `PaymentService` gọi phương thức `findByIdForUpdate()` của `PaymentRepository` để khóa dòng khoản phí, chuyển trạng thái sang `PAID`, lưu thời điểm thanh toán và mã giao dịch đã thanh toán, rồi gọi phương thức `saveAndFlush()` của `PaymentRepository` để lưu lại.
31. Database lưu khoản phí đã cập nhật.
32. `PaymentTransactionService` chuyển trạng thái giao dịch sang `PAID` bằng phương thức `saveAndFlush()` của `PaymentTransactionRepository`, rồi ghi sự kiện lịch sử `STATUS_CHANGED` bằng phương thức `save()` của `PaymentTransactionEventRepository` (ngoại lệ 8a của UC-T03: nếu số tiền không đủ, khoản phí đã hủy, hoặc giao dịch không còn gắn khoản phí nào, giao dịch chuyển `ANOMALY` thay vì `PAID`, kèm ghi chú nguyên nhân, và khoản phí vẫn giữ **Chưa thanh toán**).
33. `PayosWebhookController` trả `200 OK` cho PayOS để xác nhận đã xử lý, PayOS ngừng gửi lại webhook này.
34. Trong lúc hộp thoại QR đang mở, cứ mỗi 15 giây (hoặc khi Gia sư bấm **Làm mới**), Frontend gọi phương thức `getTransactions()` của `PaymentController`.
35. `PaymentController` gọi phương thức `findForPayment()` của `PaymentTransactionService`.
36. `PaymentTransactionService` kiểm tra khoản phí thuộc đúng gia sư rồi gọi phương thức `findByPaymentId()` của `PaymentTransactionRepository` để truy vấn danh sách giao dịch của khoản phí.
37. Database trả danh sách giao dịch, kèm trạng thái mới nhất của giao dịch đang theo dõi.
38. `PaymentTransactionService` trả kết quả cho `PaymentController`; `PaymentController` trả về Frontend.
39. Frontend đối chiếu trạng thái giao dịch đang theo dõi: nếu vẫn `PENDING` thì tiếp tục vòng lặp; nếu đã chuyển sang trạng thái khác (`PAID`, `CANCELLED`, `FAILED`, `EXPIRED`, `ANOMALY`...) thì dừng vòng lặp, hiển thị kết quả tương ứng và tải lại chi tiết khoản phí.

### 2.5.5. Biểu đồ tuần tự Soạn quiz với Trợ lý AI

![Biểu đồ tuần tự Soạn quiz với Trợ lý AI](<Chuong 2/Muc_2.5/Sequence 1,2,3,4,5/SD5 - Soan quiz voi Tro ly AI.png>)

*Hình 2.30. Biểu đồ tuần tự Soạn quiz với Trợ lý AI*

1. Gia sư mở màn hình soạn quiz, nhập yêu cầu cho Trợ lý AI (chủ đề, trình độ, kỹ năng cần ôn tập cho học sinh).
2. Frontend gửi yêu cầu trò chuyện AI tới phương thức `aiChatQuiz()` của `QuizController`, kèm các câu hỏi đang có trên màn hình soạn quiz (nếu có) và lịch sử hội thoại của các lượt trước đó trong cùng phiên soạn quiz (tối đa 10 tin gần nhất; lượt đầu tiên thì lịch sử rỗng).
3. `QuizController` gọi phương thức `aiChatQuiz()` của `AiQuizService`.
4. `AiQuizService` kiểm tra bài giảng có thuộc lớp của gia sư.
5. Database trả kết quả bài giảng thuộc gia sư.
6. `AiQuizService` lấy hồ sơ và thống kê kỹ năng của học sinh trong lớp (ẩn danh: chỉ dùng mã số học sinh, không kèm tên hay số điện thoại).
7. Database trả dữ liệu hồ sơ kỹ năng.
8. `AiQuizService` lấy danh mục kỹ năng đang dùng của lớp.
9. Database trả danh mục kỹ năng.
10. `AiQuizService` gọi `AiClient.quizChat()` gửi ngữ cảnh và yêu cầu sang AI Service.
11. AI Service gọi mô hình ngôn ngữ (LLM) để sinh nội dung câu hỏi.
12. LLM trả về nội dung đề xuất.
13. AI Service trả kết quả cho `AiClient`.
14. `AiClient` trả kết quả cho `AiQuizService`.
15. `AiQuizService` chuyển đổi kết quả thành danh sách câu hỏi đề xuất kèm vị trí chèn.
16. `AiQuizService` trả nội dung đề xuất cho `QuizController`.
17. `QuizController` trả kết quả đề xuất về Frontend.
18. Frontend hiển thị nội dung AI đề xuất và lưu tin nhắn của hai bên vào lịch sử hội thoại trên màn hình; gia sư xem xét, giữ nguyên, chỉnh sửa hoặc loại bỏ từng câu trước khi lưu vào quiz.

Nhánh khi Trợ lý AI đề xuất kỹ năng mới cho lớp:

19. Ở bước 16 của luồng trên, `AiQuizService` nhận từ AI Service kết quả có `skillAction = PROPOSE_NEW` kèm `proposedSkill` (tên, mô tả); theo đúng hợp đồng prompt, AI **không soạn câu hỏi** ở lượt này (`draftQuestions` rỗng) — kỹ năng chưa tồn tại nên chưa có gì để gắn câu hỏi vào.
20. `QuizController` trả về Frontend nội dung đề xuất kỹ năng cùng `skillAction = PROPOSE_NEW`.
21. Frontend hiển thị thẻ đề xuất kỹ năng mới trong khung chat (tên, mô tả) kèm hai lựa chọn **Thêm kỹ năng** và **Bỏ qua**.
22. Gia sư bấm **Thêm kỹ năng**.
23. Frontend gửi yêu cầu tạo kỹ năng riêng của lớp tới phương thức `createClassSkill()` của `QuizController`.
24. `QuizController` gọi phương thức `createClassSkill()` của `QuizService`.
25. `QuizService` kiểm tra lớp có thuộc gia sư.
26. Database trả kết quả lớp thuộc gia sư.
27. `QuizService` lưu kỹ năng mới vào danh mục kỹ năng của lớp.
28. Database trả về mã kỹ năng vừa tạo.
29. `QuizService` trả thông tin kỹ năng vừa tạo cho `QuizController`.
30. `QuizController` trả kết quả tạo kỹ năng thành công về Frontend.
31. Frontend thêm kỹ năng mới vào danh sách kỹ năng của lớp.
32. Frontend tự động gửi tiếp một yêu cầu ngầm (không hiện thành tin nhắn của gia sư) nhắc Trợ lý AI soạn câu hỏi theo đúng yêu cầu ban đầu — yêu cầu này lặp lại luồng "Soạn quiz với Trợ lý AI" ở trên (bước 2–18), lần này danh mục kỹ năng của lớp đã có kỹ năng mới nên AI gắn đúng mã kỹ năng thật cho từng câu thay vì bỏ trống hoặc đoán; gia sư vẫn kiểm tra lại các câu được soạn trước khi lưu vào quiz.
33. Gia sư bấm **Bỏ qua**.
34. Frontend đánh dấu đề xuất là đã bỏ qua trên giao diện, **không** gọi API tạo kỹ năng và **không** gửi ngay một yêu cầu tới Trợ lý AI. Frontend chỉ thêm vào lịch sử hội thoại (phía client) một tin nhắn ẩn (không hiển thị bong bóng chat) ghi nhận rằng gia sư đã từ chối tạo kỹ năng này.
35. Ở lượt chat kế tiếp mà gia sư chủ động gửi, Frontend gửi kèm tin nhắn ẩn đó trong lịch sử hội thoại (bước 2) để Trợ lý AI biết đề xuất kỹ năng trước đó đã bị từ chối, tránh đề xuất lại đúng kỹ năng này.

## 2.6. Thiết kế cơ sở dữ liệu

Dữ liệu nghiệp vụ của hệ thống được lưu trong cơ sở dữ liệu quan hệ PostgreSQL, lược đồ quản lý bằng Flyway. Mục này trình bày sơ đồ cơ sở dữ liệu theo từng module nghiệp vụ (Hình 2.31 đến Hình 2.36). Mỗi sơ đồ gồm các bảng của module và các bảng của module khác được tham chiếu qua khóa ngoại. Mô tả chi tiết từng cột và ràng buộc của cả 55 bảng được trình bày ở Phụ lục. Sau mỗi sơ đồ là phần mô tả các cột chính của những bảng quan trọng nhất trong module.

![Sơ đồ cơ sở dữ liệu module Tài khoản](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-1_Tai_khoan.png>)

*Hình 2.31. Sơ đồ cơ sở dữ liệu module Tài khoản*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| username | varchar(50) | UNIQUE | Tên đăng nhập |
| full_name | varchar(100) | – | Họ và tên |
| email | varchar(255) | UNIQUE | Địa chỉ email |
| phone | varchar(15) | UNIQUE | Số điện thoại |
| role | varchar(20) | CHECK ∈ {ADMIN, SUPPORT_STAFF, ACCOUNTANT, TUTOR, STUDENT, PARENT} | Vai trò trong hệ thống |
| status | varchar(20) | CHECK ∈ {ACTIVE, INACTIVE} | Trạng thái tài khoản |
| must_change_password | boolean | – | Bắt buộc đổi mật khẩu ở lần đăng nhập tới |

*Bảng 2.20. Các cột chính của bảng `users` – người dùng*

![Sơ đồ cơ sở dữ liệu module Hồ sơ gia sư](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-2_Ho_so_gia_su.png>)

*Hình 2.32. Sơ đồ cơ sở dữ liệu module Hồ sơ gia sư*

![Sơ đồ cơ sở dữ liệu module Yêu cầu lớp và lớp học](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.33. Sơ đồ cơ sở dữ liệu module Yêu cầu lớp và lớp học*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| parent_id | bigint | FK → parents.id | Phụ huynh yêu cầu; trống với đơn tư vấn của khách |
| student_id | bigint | FK → students.id | Học sinh sẽ học |
| source | varchar(20) | CHECK ∈ {STAFF, POSTING, CONSULT} | Nguồn tạo tin |
| teaching_mode | varchar(20) | CHECK ∈ {ONLINE, AT_HOME} | Hình thức học |
| price_per_session | numeric(12,0) | CHECK > 0 | Học phí mỗi buổi (VND) |
| sessions_per_week | smallint | CHECK > 0 | Số buổi mỗi tuần |
| fee_percentage | numeric(5,2) | CHECK từ 0 đến 50 | Tỷ lệ phí nhận lớp (%) |
| status | varchar(20) | CHECK ∈ {NEW, WORKING, OPEN, MATCHED, REMATCH, CANCELLED} | Trạng thái tin |
| assigned_staff_id | bigint | FK → users.id | Nhân viên hỗ trợ đang phụ trách đơn |

*Bảng 2.21. Các cột chính của bảng `class_requests` – đơn lớp cần gia sư*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| class_request_id | bigint | FK → class_requests.id | Lớp cần gia sư sinh ra lớp này |
| contract_id | bigint | FK → contracts.id; UNIQUE | Hợp đồng lớp học tạo ra lớp |
| tutor_id | bigint | FK → tutors.id | Gia sư dạy |
| student_id | bigint | FK → students.id | Học sinh học |
| status | varchar(20) | CHECK ∈ {TRIAL, ACTIVE, LOCKED, COMPLETED, CANCELLED, TRIAL_FAIL} | Trạng thái lớp; giá trị `LOCKED` có trong ràng buộc nhưng mã hiện tại không dùng |
| class_type | varchar(20) | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp: ngắn hạn hoặc thường xuyên |
| teaching_mode | varchar(20) | CHECK ∈ {ONLINE, AT_HOME} | Hình thức học |
| price_per_session | numeric(12,0) | CHECK > 0 | Học phí mỗi buổi (VND) |
| fee_percentage | numeric(5,2) | – | Tỷ lệ phí nhận lớp đã chốt (%) |
| active_from | date | – | Ngày lớp bắt đầu hoạt động |

*Bảng 2.22. Các cột chính của bảng `classes` – lớp học*

![Sơ đồ cơ sở dữ liệu module Nhắn tin và hợp đồng lớp học](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.34. Sơ đồ cơ sở dữ liệu module Nhắn tin và hợp đồng lớp học*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| room_id | bigint | FK → chat_rooms.id | Phòng chat nơi lập hợp đồng |
| tutor_id | bigint | FK → tutors.id | Gia sư nhận dạy |
| student_id | bigint | FK → students.id | Học sinh (nếu đã có tài khoản) |
| class_type | varchar(20) | CHECK ∈ {SHORT_TERM, REGULAR} | Loại lớp |
| price_per_session | numeric(12,0) | CHECK > 0 | Học phí mỗi buổi (VND) |
| fee_percentage | numeric(5,2) | – | Tỷ lệ phí nhận lớp (%) |
| status | varchar(20) | CHECK ∈ {PENDING, ACCEPTED, REJECTED, CANCELLED, EXPIRED} | Trạng thái hợp đồng |
| created_by | varchar(10) | CHECK ∈ {TUTOR, STAFF} | Người lập: gia sư hoặc nhân viên hỗ trợ |
| expires_at | timestamptz | – | Thời điểm hợp đồng hết hạn xác nhận |
| tutor_confirmed_at | timestamptz | – | Thời điểm gia sư xác nhận |
| parent_confirmed_at | timestamptz | – | Thời điểm phụ huynh xác nhận |
| policy_version | smallint | – | Phiên bản chính sách tại lúc lập hợp đồng |
| policy_snapshot | jsonb | – | Nội dung điều khoản đã hiển thị cho hai bên |

*Bảng 2.23. Các cột chính của bảng `contracts` – hợp đồng lớp học*

![Sơ đồ cơ sở dữ liệu module Học tập, quiz và ôn tập](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.35. Sơ đồ cơ sở dữ liệu module Học tập, quiz và ôn tập*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| lesson_id | bigint | FK → lessons.id, xóa theo | Bài giảng chứa quiz |
| title | varchar(200) | – | Tiêu đề quiz |
| status | varchar(20) | CHECK ∈ {DRAFT, ASSIGNED} | Trạng thái: nháp hoặc đã giao |
| source | varchar(20) | CHECK ∈ {AI_DIRECT, IMPORTED} | Nguồn tạo quiz |
| total_questions | smallint | CHECK ≥ 0 | Tổng số câu hỏi |
| deadline | timestamptz | – | Hạn làm bài khi giao cho học sinh |

*Bảng 2.24. Các cột chính của bảng `quizzes` – bài quiz*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| quiz_id | bigint | FK → quizzes.id, xóa theo | Quiz chứa câu hỏi |
| question_number | smallint | CHECK > 0 | Số thứ tự câu |
| question_text | text | – | Nội dung câu hỏi |
| correct_answer | char(1) | CHECK ∈ {A, B, C, D} | Đáp án đúng |
| explanation | text | – | Giải thích đáp án |
| cefr_level | varchar(5) | CHECK ∈ {A1, A2, B1, B2, C1, C2} | Trình độ CEFR |
| class_skill_id | bigint | FK → class_skills.id | Kỹ năng của lớp mà câu hỏi thuộc về |

*Bảng 2.25. Các cột chính của bảng `quiz_questions` – câu hỏi quiz*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| quiz_id | bigint | FK → quizzes.id, xóa theo | Quiz được làm |
| student_id | bigint | FK → students.id, xóa theo | Học sinh làm bài |
| status | varchar(20) | CHECK ∈ {ACTIVE, COMPLETED} | Trạng thái lượt làm |
| correct_count | integer | – | Số câu đúng |
| total_questions | integer | – | Tổng số câu |
| elo_change | integer | – | Tổng thay đổi Elo |

*Bảng 2.26. Các cột chính của bảng `quiz_attempts` – lượt làm quiz*

![Sơ đồ cơ sở dữ liệu module Thanh toán và khiếu nại](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.36. Sơ đồ cơ sở dữ liệu module Thanh toán và khiếu nại*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| class_id | bigint | FK → classes.id | Lớp phát sinh khoản phí |
| payer_type | varchar(20) | CHECK ∈ {TUTOR, PARENT} | Bên trả phí |
| fee_percentage | numeric(5,2) | CHECK từ 0 đến 50 | Tỷ lệ phí đã chốt (%) |
| amount | numeric(12,0) | CHECK ≥ 0 | Số tiền phải trả (VND) |
| status | varchar(20) | CHECK ∈ {UNPAID, PAID, FAILED, CANCELLED, EXPIRED} | Trạng thái khoản phí |
| due_date | date | – | Hạn đóng |
| paid_at | timestamptz | – | Thời điểm thanh toán |

*Bảng 2.27. Các cột chính của bảng `payments` – khoản phí của lớp*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| class_id | bigint | FK → classes.id | Lớp bị khiếu nại |
| complainant_role | varchar(20) | CHECK ∈ {PARENT, TUTOR, STUDENT} | Vai trò người khiếu nại |
| desired_outcome | varchar(20) | CHECK ∈ {REMATCH, CANCELLED} | Mong muốn của người yêu cầu: hủy lớp hoặc ghép lại |
| case_type | varchar(30) | CHECK ∈ {TRIAL, FIRST_MONTH_CANCEL, PARENT_REQUEST, TUTOR_PARENT_FAULT, TUTOR_FORCE_MAJEURE, TUTOR_ABANDONED} | Tình huống đã xác minh |
| sessions_taught | integer | CHECK ≥ 0 | Số buổi đã dạy dùng để tính tiền |
| request_outcome | varchar(20) | CHECK ∈ {REMATCH, CANCELLED} | Hướng xử lý tin: tìm lại gia sư hoặc hủy |
| status | varchar(20) | CHECK ∈ {PENDING, PROCESSING, NEEDS_INFO, RESOLVED, REJECTED, CANCELLED} | Trạng thái xử lý |
| received_by | bigint | FK → users.id | Nhân viên tiếp nhận |
| resolved_by | bigint | FK → users.id | Nhân viên giải quyết |

*Bảng 2.28. Các cột chính của bảng `complaints` – đơn khiếu nại*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| payment_id | bigint | FK → payments.id | Khoản phí gốc |
| complaint_id | bigint | FK → complaints.id | Đơn khiếu nại phát sinh khoản chi |
| abnormal_transaction_id | bigint | FK → abnormal_transactions.id | Đơn giao dịch bất thường sinh ra khoản này |
| type | varchar(30) | CHECK ∈ {PARENT_REFUND, TUTOR_FEE_REFUND, TUTOR_PAYOUT, ABNORMAL_REFUND} | Loại khoản: hoàn phụ huynh, hoàn phí gia sư, tiền công gia sư, hoàn giao dịch bất thường |
| amount | numeric(12,0) | – | Số tiền phải chuyển |
| status | varchar(20) | CHECK ∈ {PENDING, PAID, REJECTED} | Trạng thái khoản chi |
| requested_by | bigint | FK → users.id | Người lập khoản chi |
| processed_by | bigint | FK → users.id | Người xử lý |
| proof_url | varchar(500) | – | Đường dẫn minh chứng chuyển tiền |

*Bảng 2.29. Các cột chính của bảng `disbursements` – khoản tiền trung tâm phải chuyển*

## 2.7. Kết luận chương 2

Chương 2 đã phân tích và thiết kế hệ thống EnglishPath, đi từ yêu cầu nghiệp vụ đến cấu trúc dữ liệu.

Về phân tích yêu cầu, chương đã mô tả hệ thống với hai mảng vận hành và giảng dạy, xác định bảy tác nhân, quy trình nghiệp vụ tổng thể gồm năm giai đoạn, các quy tắc nghiệp vụ, yêu cầu chức năng và yêu cầu phi chức năng. Các chức năng được thể hiện qua biểu đồ use case tổng quát và sáu use case đặc trưng kèm bảng kịch bản.

Về hành vi của hệ thống, sáu máy trạng thái của hồ sơ gia sư, đơn lớp cần gia sư, lớp học, hợp đồng lớp học, đơn khiếu nại và đơn giao dịch bất thường quy định các đường chuyển trạng thái hợp lệ. Năm biểu đồ tuần tự làm rõ sự phối hợp giữa các thành phần trong các luồng đăng ký gia sư, đăng lớp tìm gia sư, trao đổi và chốt lớp dạy thử, thanh toán phí nhận lớp qua PayOS và soạn quiz với trợ lý AI.

Về cấu trúc, 43 lớp thực thể được trích rút từ mô tả nghiệp vụ, sau đó được biểu diễn bằng biểu đồ lớp ở pha phân tích và pha thiết kế theo từng module. Cơ sở dữ liệu gồm 55 bảng, được trình bày bằng sơ đồ theo từng module nghiệp vụ.

Các kết quả này là cơ sở để Chương 3 trình bày kiến trúc và giải pháp kỹ thuật của hệ thống.
