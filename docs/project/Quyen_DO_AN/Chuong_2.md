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

Các mục 2.2.2 đến 2.2.10 trình bày chín use case đặc trưng. Mỗi mục gồm biểu đồ use case phân rã, mô tả biểu đồ và kịch bản.

## 2.3. Máy trạng thái

### 2.3.1. Hồ sơ gia sư

![Máy trạng thái hồ sơ gia sư](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May_trang_thai_ho_so_gia_su.png>)

*Hình 2.10. Máy trạng thái hồ sơ gia sư*

### 2.3.2. Đơn lớp cần gia sư

![Máy trạng thái đơn lớp cần gia sư](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai Don lop can gia su.png>)

*Hình 2.11. Máy trạng thái đơn lớp cần gia sư*

### 2.3.3. Lớp học

![Máy trạng thái lớp học](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Lop hoc.png>)

*Hình 2.12. Máy trạng thái lớp học*

### 2.3.4. Hợp đồng lớp học

![Máy trạng thái hợp đồng lớp học](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Hop dong lop hoc.png>)

*Hình 2.13. Máy trạng thái hợp đồng lớp học*

### 2.3.5. Đơn khiếu nại

![Máy trạng thái đơn khiếu nại](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Don khieu nai.png>)

*Hình 2.14. Máy trạng thái đơn khiếu nại*

### 2.3.6. Đơn giao dịch bất thường

![Máy trạng thái đơn giao dịch bất thường](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Don giao dich bat thuong.png>)

*Hình 2.15. Máy trạng thái đơn giao dịch bất thường*

## 2.4. Biểu đồ lớp

### 2.4.1. Trích rút lớp thực thể

Các lớp thực thể được trích rút từ mô tả nghiệp vụ ở mục 2.1. Tên lớp và thuộc tính đặt bằng tiếng Anh, khớp tên bảng và cột trong cơ sở dữ liệu (cột dạng `snake_case` đổi sang `camelCase`) để pha thiết kế và cơ sở dữ liệu dùng tiếp mà không phải đổi tên. Lớp "lớp học" đặt tên `TutoringClass` vì `Class` trùng từ khóa của Java. Ở pha phân tích, các lớp chưa có định danh, kiểu dữ liệu và phương thức. Bảng 2.22 liệt kê các lớp thực thể cùng thuộc tính nghiệp vụ tiêu biểu.

| Lớp | Thuộc tính | Mô tả |
|---|---|---|
| User | username, password, fullName, email, phone, dateOfBirth, gender, avatarUrl, role, status, mustChangePassword | Tài khoản đăng nhập và thông tin chung của mọi người dùng, `role` phân biệt vai trò |
| Employee (kế thừa User) | employeeCode, hiredDate | Nhân sự của trung tâm: nhân viên hỗ trợ, kế toán, quản trị viên |
| Tutor (kế thừa User) | address, hometown, university, major, educationStatus, bio, videoUrl, profileStatus, rejectionReason, submittedAt, reviewedAt, openToTeaching, bankAccountName, bankName, bankAccountNumber, storageTierExpiresAt | Hồ sơ gia sư và trạng thái duyệt. Tài khoản ngân hàng dùng khi trung tâm chuyển tiền công hoặc hoàn phí |
| Student (kế thừa User) | school, grade, learningGoal, elo | Học sinh, `elo` là điểm trình độ dùng để trò chơi hóa kết quả luyện tập |
| Parent | fullName, phone, email, purpose, province, district, ward, address | Phụ huynh, có thể chưa có tài khoản đăng nhập |
| TutorCredential | credentialType, title, score, description, issuedAt, fileUrl, verified, verifiedAt | Bằng cấp, chứng chỉ, thành tích gia sư khai, kèm tệp minh chứng |
| TutorSpecialty | specialty, gradeLevel, verified, verifiedAt | Chuyên môn giảng dạy theo cấp học |
| TutorExperience | role, organization, period | Kinh nghiệm giảng dạy trước đây của gia sư |
| TutorPrice | teachingMode, pricePerSession, program | Học phí mỗi buổi gia sư đề nghị theo hình thức và chương trình |
| TutorServiceArea | province, district | Khu vực gia sư nhận dạy offline |
| TutorAvailability | dayOfWeek, timeSlot | Khung giờ rảnh trong tuần của gia sư |
| StorageTier | code, name, quotaBytes, isDefault, isPaid | Gói dung lượng lưu trữ tài liệu |
| TutorStorageSubscription | durationMonths, grantedAt, expiresAt | Một lần cấp gói lưu trữ cho gia sư, có thời hạn |
| ClassRequest | source, purpose, classRequirement, teachingMode, pricePerSession, sessionsPerWeek, sessionDurationMinutes, durationType, preferredSchedule, tutorRequirement, genderRequirement, feePercentage, studentName, studentGrade, contactName, contactPhone, province, district, address, status, cancelReason, assignedAt | Đơn lớp cần gia sư, `source` phân biệt tin phụ huynh đăng, đơn nhân viên hỗ trợ tạo và yêu cầu tư vấn |
| ClassApplication | message, status, appliedAt | Lượt ứng tuyển của gia sư vào một đơn lớp cần gia sư |
| ChatRoom | roomType, rocketRoomId, status, lastMessageAt, assignedAt, disabledAt, disabledReason | Phòng trao đổi giữa phụ huynh và gia sư. Nội dung tin nhắn lưu ở Rocket.Chat |
| Contract | version, createdBy, studentName, studentGrade, studentLearningGoal, classType, feePercentage, pricePerSession, startDate, trialDate, trialTimeFrom, trialTimeTo, classMode, learningAddress, note, status, rejectionReason, tutorConfirmedAt, parentConfirmedAt, expiresAt, decidedAt, policyVersion, policySnapshot | Hợp đồng lớp học, `createdBy` cho biết gia sư hay nhân viên hỗ trợ lập, hai mốc xác nhận ghi việc xác nhận của từng bên |
| ContractScheduleSlot | dayOfWeek, startTime, endTime | Một buổi học hằng tuần trong hợp đồng |
| ContractPolicyVersion | version, content, note | Một phiên bản chính sách hợp đồng do quản trị viên tạo. Hợp đồng lưu lại số phiên bản và nội dung tại lúc lập |
| TutoringClass | className, classType, status, teachingMode, pricePerSession, activeFrom, endDate, trialDate, trialStartTime, trialEndTime | Lớp học giữa một gia sư và một học sinh, từ dạy thử đến khi kết thúc |
| ClassSchedule | dayOfWeek, startTime, endTime, validFrom, validTo | Lịch học cố định hằng tuần, có thời gian hiệu lực |
| ScheduleException | exceptionDate, exceptionType, newDate, newStartTime, newEndTime, reason | Buổi nghỉ hoặc dời lịch so với lịch cố định |
| TrialReport | outcome, note, createdAt | Kết quả dạy thử gia sư báo cáo |
| TrialReportTask | status, resolution, resolvedAt | Việc nhân viên hỗ trợ xử lý lớp dạy thử thất bại |
| Lesson | title, status | Bài giảng của lớp |
| LessonMaterial | fileName, fileUrl, fileType, fileSize | Tệp tài liệu đính kèm bài giảng |
| TeachingLog | logDate, startTime, endTime, knowledge, homework | Nhật ký một buổi dạy |
| ClassSkill | name, description, status | Kỹ năng gia sư đặt cho lớp, dùng để phân loại câu hỏi |
| Quiz | title, status, source, totalQuestions, deadline | Bài quiz của bài giảng, `source` là nguồn câu hỏi |
| QuizQuestion | questionNumber, questionText, optionA, optionB, optionC, optionD, correctAnswer, explanation, cefrLevel | Câu hỏi trắc nghiệm bốn lựa chọn, có cấp CEFR |
| QuizAttempt | startedAt, completedAt, status, correctCount, totalQuestions, eloChange | Một lượt làm quiz của học sinh |
| QuizAnswer | selectedAnswer, isCorrect, eloBefore, eloAfter, answeredAt | Câu trả lời trong một lượt làm, ghi điểm Elo trước và sau |
| ReviewDeck | name, isDefault | Bộ thẻ ôn tập của học sinh |
| ReviewCard | questionText, correctAnswer, explanation, cefrLevel, nextReview, reviewCount, lastRating, reviewIntervalSeconds, easinessFactor, repetitions, lapses | Thẻ ôn chép nội dung câu hỏi. Các thuộc tính cuối là tham số lịch ôn SM-2 |
| SpacedRepetitionReview | selectedAnswer, isCorrect, rating, answeredAt, nextReview, intervalSeconds | Một lượt ôn thẻ |
| Payment | payerType, feePercentage, amount, paymentMethod, status, dueDate, paidAt | Khoản thu của lớp: phí nhận lớp gia sư nộp, hoặc học phí 4 tuần đầu phụ huynh đóng |
| PaymentTransaction | provider, providerOrderCode, requestedAmount, receivedAmount, payerAccount, status, qrCode, anomalyNote, paidAt, expiresAt | Một lần thanh toán qua PayOS |
| PaymentTransactionEvent | previousStatus, newStatus, eventType, providerEventId, idempotencyKey, createdAt | Sự kiện đổi trạng thái của giao dịch, chỉ thêm không sửa |
| PlatformFeePolicy | classType, feePercentage, effectiveFrom, active | Tỷ lệ phí nhận lớp theo loại lớp, có ngày hiệu lực |
| Complaint | complainantName, complainantPhone, complainantRole, desiredOutcome, complaintContent, caseType, sessionsTaught, requestOutcome, status, resolution, rejectReason, resolvedAt | Đơn khiếu nại hủy lớp hoặc ghép lại gia sư |
| ComplaintAttachment | fileUrl, fileName | Tệp minh chứng của đơn khiếu nại |
| Disbursement | type, amount, paidAmount, dueDate, recipientName, bankName, bankAccountNumber, status, rejectReason, proofUrl, processedAt | Khoản tiền trung tâm phải chuyển: hoàn phụ huynh, hoàn phí gia sư, tiền công gia sư, hoàn giao dịch bất thường |
| AbnormalTransaction | requesterRole, requesterName, requesterPhone, amount, reason, recipientName, bankName, bankAccountNumber, status, verifyProofUrl, rejectReason, verifiedAt | Đơn giao dịch bất thường cần trung tâm hoàn tiền |

*Bảng 2.22. Các lớp thực thể pha phân tích*

### 2.4.2. Biểu đồ lớp pha phân tích

Biểu đồ lớp pha phân tích được vẽ theo từng module nghiệp vụ (Hình 2.16 đến Hình 2.20). Mỗi hình gồm các lớp thực thể của module, cùng lớp của module khác mà nó tham chiếu.

![Biểu đồ lớp pha phân tích module Tài khoản](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-1_Tai_khoan.png>)

*Hình 2.16. Biểu đồ lớp pha phân tích module Tài khoản*

![Biểu đồ lớp pha phân tích module Yêu cầu lớp và lớp học](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.17. Biểu đồ lớp pha phân tích module Yêu cầu lớp và lớp học*

![Biểu đồ lớp pha phân tích module Nhắn tin và hợp đồng lớp học](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.18. Biểu đồ lớp pha phân tích module Nhắn tin và hợp đồng lớp học*

![Biểu đồ lớp pha phân tích module Học tập, quiz và ôn tập](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.19. Biểu đồ lớp pha phân tích module Học tập, quiz và ôn tập*

![Biểu đồ lớp pha phân tích module Thanh toán và khiếu nại](<Chuong 2/Muc_2.4/Class_Diagram/CD-PT-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.20. Biểu đồ lớp pha phân tích module Thanh toán và khiếu nại*

### 2.4.3. Biểu đồ lớp pha thiết kế

Ở pha thiết kế, mỗi module được bổ sung định danh, kiểu dữ liệu và phương thức (Hình 2.21 đến Hình 2.25). Riêng lớp `Disbursement` của pha phân tích có tên trong mã là `Refund`, ánh xạ tới bảng `disbursements`.

![Biểu đồ lớp pha thiết kế module Tài khoản](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-1_Tai_khoan.png>)

*Hình 2.21. Biểu đồ lớp pha thiết kế module Tài khoản*

![Biểu đồ lớp pha thiết kế module Yêu cầu lớp và lớp học](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.22. Biểu đồ lớp pha thiết kế module Yêu cầu lớp và lớp học*

![Biểu đồ lớp pha thiết kế module Nhắn tin và hợp đồng lớp học](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.23. Biểu đồ lớp pha thiết kế module Nhắn tin và hợp đồng lớp học*

![Biểu đồ lớp pha thiết kế module Học tập, quiz và ôn tập](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.24. Biểu đồ lớp pha thiết kế module Học tập, quiz và ôn tập*

![Biểu đồ lớp pha thiết kế module Thanh toán và khiếu nại](<Chuong 2/Muc_2.4/Class_Diagram/CD-TK-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.25. Biểu đồ lớp pha thiết kế module Thanh toán và khiếu nại*


## 2.5. Biểu đồ tuần tự

Mục này trình bày biểu đồ tuần tự cho luồng chính của ba nghiệp vụ: đăng ký gia sư, đăng lớp tìm gia sư và phụ huynh chọn gia sư. Số thứ tự trong mỗi kịch bản trùng với số thông điệp trên biểu đồ tương ứng. Trên biểu đồ, `REST API` biểu diễn tầng tiếp nhận yêu cầu của Backend, không phải một lớp riêng. Bước tra cứu người dùng khi xác thực JWT chỉ được mô tả đầy đủ ở lần đầu của mỗi kịch bản.

## 2.6. Thiết kế cơ sở dữ liệu

![Sơ đồ cơ sở dữ liệu module Tài khoản](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-1_Tai_khoan.png>)

*Hình 2.29. Sơ đồ cơ sở dữ liệu module Tài khoản*

![Sơ đồ cơ sở dữ liệu module Yêu cầu lớp và lớp học](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.30. Sơ đồ cơ sở dữ liệu module Yêu cầu lớp và lớp học*

![Sơ đồ cơ sở dữ liệu module Nhắn tin và hợp đồng lớp học](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.31. Sơ đồ cơ sở dữ liệu module Nhắn tin và hợp đồng lớp học*

![Sơ đồ cơ sở dữ liệu module Học tập, quiz và ôn tập](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.32. Sơ đồ cơ sở dữ liệu module Học tập, quiz và ôn tập*

![Sơ đồ cơ sở dữ liệu module Thanh toán và khiếu nại](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.33. Sơ đồ cơ sở dữ liệu module Thanh toán và khiếu nại*

## 2.7. Kết luận chương 2

Chương 2 đã phân tích và thiết kế hệ thống EnglishPath, đi từ yêu cầu nghiệp vụ đến cấu trúc dữ liệu.

Về phân tích yêu cầu, chương đã mô tả hệ thống với hai mảng vận hành và giảng dạy, xác định bảy tác nhân, quy trình nghiệp vụ tổng thể gồm năm giai đoạn, các quy tắc nghiệp vụ, yêu cầu chức năng và yêu cầu phi chức năng. Các chức năng được thể hiện qua biểu đồ use case tổng quát và chín use case đặc trưng kèm kịch bản.

Về hành vi của hệ thống, sáu máy trạng thái của hồ sơ gia sư, đơn lớp cần gia sư, lớp học, hợp đồng lớp học, đơn khiếu nại và đơn giao dịch bất thường quy định các đường chuyển trạng thái hợp lệ. Ba biểu đồ tuần tự làm rõ sự phối hợp giữa các thành phần trong các luồng đăng ký gia sư, đăng lớp tìm gia sư và phụ huynh chọn gia sư.

Về cấu trúc, 43 lớp thực thể được trích rút từ mô tả nghiệp vụ, sau đó được biểu diễn bằng biểu đồ lớp ở pha phân tích và pha thiết kế theo từng module. Cơ sở dữ liệu gồm 55 bảng, được trình bày bằng sơ đồ theo từng module nghiệp vụ.

Các kết quả này là cơ sở để Chương 3 trình bày kiến trúc và giải pháp kỹ thuật của hệ thống.
