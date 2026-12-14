# CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

## 2.1. Yêu cầu chi tiết hệ thống

### 2.1.1. Mô tả hệ thống

EnglishPath là nền tảng Web phục vụ một trung tâm gia sư tiếng Anh 1-1. Hệ thống gồm hai mảng nghiệp vụ dùng chung một nguồn dữ liệu:

- **Vận hành:** quản lý hồ sơ gia sư, tiếp nhận nhu cầu của phụ huynh, ghép lớp qua hợp đồng lớp học, dạy thử, chốt lịch học, thu phí nhận lớp và học phí, theo dõi trạng thái từng lớp, giải quyết khiếu nại và hoàn tiền.
- **Giảng dạy:** quản lý bài giảng, tài liệu và nhật ký buổi học; soạn và giao quiz có trợ lý AI; cập nhật điểm Elo để trò chơi hóa kết quả luyện tập; ôn tập bằng thẻ ôn.

Người dùng truy cập hệ thống bằng trình duyệt. Giao diện Web gọi API của Backend; Backend xử lý nghiệp vụ, phân quyền và lưu dữ liệu. Dịch vụ AI được tách riêng, chỉ sinh nội dung quiz theo yêu cầu của Backend. Dữ liệu nghiệp vụ lưu trong PostgreSQL, tệp lưu trong MinIO, nội dung tin nhắn do Rocket.Chat đảm nhận. Bên ngoài, hệ thống kết nối với Google để đăng nhập, PayOS để thanh toán và dịch vụ mô hình ngôn ngữ lớn để sinh câu hỏi. Kiến trúc và lý do lựa chọn các thành phần này được trình bày ở Chương 3.

### 2.1.2. Xác định tác nhân

Hệ thống có bảy tác nhân (Bảng 2.1). Trừ khách, mỗi tác nhân tương ứng với một vai trò tài khoản dùng để phân quyền. Tác nhân nhân viên hỗ trợ tương ứng với vai trò `SUPPORT_STAFF` trong hệ thống; đây là một vai trò cụ thể, khác với tác nhân khái quát nhân viên trong biểu đồ use case.

*Bảng 2.1. Các tác nhân của hệ thống*

| STT | Tác nhân | Cách truy cập | Trách nhiệm chính trong hệ thống |
| --- | --- | --- | --- |
| 1 | Khách | Không đăng nhập | Xem trang giới thiệu, tìm và xem hồ sơ gia sư, gửi yêu cầu tư vấn, đăng ký làm gia sư |
| 2 | Phụ huynh | Đăng nhập bằng Google, hoặc bằng số điện thoại khi tài khoản do trung tâm tạo | Hoàn thiện hồ sơ, đăng tin tìm gia sư, nhắn tin với gia sư, đồng ý hoặc từ chối hợp đồng lớp học, đóng học phí lớp online, xem tiến độ học của con |
| 3 | Gia sư | Tài khoản gia sư | Thiết lập hồ sơ, ứng tuyển lớp, tạo hợp đồng lớp học hoặc xác nhận hợp đồng do trung tâm tạo, dạy thử và chốt lịch, quản lý bài giảng và nhật ký, soạn quiz, thanh toán phí nhận lớp |
| 4 | Học sinh | Tài khoản được tạo khi có lớp | Xem lịch học, bài giảng và tài liệu, làm quiz, xem điểm Elo, ôn tập |
| 5 | Nhân viên hỗ trợ | Tài khoản nhân sự | Duyệt hồ sơ gia sư, tạo và duyệt đơn lớp cần gia sư, tạo hợp đồng lớp học cho gia sư được chọn, xử lý dạy thử thất bại, giám sát hội thoại, tiếp nhận và giải quyết khiếu nại, lập đơn giao dịch bất thường |
| 6 | Kế toán | Tài khoản nhân sự | Theo dõi khoản phí nhận lớp và học phí, đối chiếu giao dịch thanh toán lệch, xác minh đơn giao dịch bất thường, chuyển khoản các khoản hoàn tiền và tiền công, xuất danh sách khoản thu |
| 7 | Quản trị viên | Tài khoản nhân sự | Thực hiện các nghiệp vụ của nhân viên hỗ trợ và kế toán, quản lý nhân sự, cấu hình tỷ lệ phí, xem thống kê hợp đồng lớp học |

### 2.1.3. Quy trình nghiệp vụ tổng thể

Quy trình tổng thể đi từ lúc gia sư và phụ huynh tham gia hệ thống đến khi lớp học được giảng dạy chính thức, gồm năm giai đoạn (Bảng 2.2).

*Bảng 2.2. Các giai đoạn của quy trình nghiệp vụ tổng thể*

| Giai đoạn | Nội dung | Tác nhân | Kết quả |
| --- | --- | --- | --- |
| 1. Chuẩn bị nguồn gia sư | Gia sư đăng ký, hoàn thiện hồ sơ và gửi duyệt; nhân viên hỗ trợ duyệt hoặc từ chối | Gia sư, nhân viên hỗ trợ | Hồ sơ được duyệt, gia sư được nhận lớp |
| 2. Ghép phụ huynh với gia sư | Theo một trong ba cách trình bày bên dưới; kết thúc bằng hợp đồng lớp học được xác nhận | Phụ huynh, gia sư, nhân viên hỗ trợ | Lớp dạy thử và khoản phí nhận lớp hoặc học phí chưa thanh toán |
| 3. Dạy thử và chốt lớp | Gia sư thiết lập lịch dạy thử, dạy và báo cáo kết quả; lớp online còn chờ phụ huynh đóng học phí tháng đầu | Gia sư, phụ huynh, nhân viên hỗ trợ | Lớp chính thức, hoặc dạy thử thất bại |
| 4. Giảng dạy | Chốt lịch cố định, quản lý bài giảng và nhật ký, giao quiz, ôn tập | Gia sư, học sinh | Dữ liệu học tập và điểm Elo phục vụ trò chơi hóa |
| 5. Thu phí nhận lớp và học phí | Lớp offline: gia sư quét mã QR nộp phí nhận lớp. Lớp online: phụ huynh quét mã QR đóng học phí tháng đầu. Hệ thống ghi nhận theo thông báo của PayOS | Gia sư, phụ huynh, kế toán | Khoản thu đã thanh toán, hoặc giao dịch cần đối chiếu |

**Khiếu nại.** Khi lớp đang dạy thử hoặc còn trong một tháng kể từ ngày học chính thức, phụ huynh hoặc gia sư có thể liên hệ trung tâm yêu cầu hủy lớp hoặc ghép lại gia sư. Nhân viên hỗ trợ lập đơn, xác minh với bên còn lại và giải quyết; hệ thống tính tiền theo lý do hủy và số buổi đã dạy, sau đó kế toán chuyển khoản (luồng chi tiết ở Hình AD-01).

**Giao dịch bất thường.** Khi phụ huynh hoặc gia sư của một lớp báo một khoản tiền đã chuyển cho trung tâm là bất thường và cần hoàn lại, nhân viên hỗ trợ lập đơn giao dịch bất thường kèm số tiền, lý do và tài khoản nhận. Kế toán xác minh: từ chối kèm lý do, hoặc xác nhận kèm ảnh minh chứng rồi chuyển khoản hoàn tiền (luồng chi tiết ở Hình AD-02).

![Luồng khiếu nại, hủy lớp và hoàn tiền](<Chuong 2/Muc_2.2/Activity_Diagram/AD-01 Khiếu nại, hủy lớp và hoàn tiền.png>)

*Hình AD-01. Luồng khiếu nại, hủy lớp và hoàn tiền*

![Luồng giao dịch bất thường và hoàn tiền](<Chuong 2/Muc_2.2/Activity_Diagram/AD-02 Giao dịch bất thường và hoàn tiền.png>)

*Hình AD-02. Luồng giao dịch bất thường và hoàn tiền*

**Ba cách ghép lớp ở giai đoạn 2:**

- **Phụ huynh đăng tin.** Phụ huynh đăng nhập và điền thông tin lớp cần gia sư. Nhân viên hỗ trợ gọi điện xác nhận lại với phụ huynh rồi mới đăng lớp. Gia sư ứng tuyển; phụ huynh chọn ứng viên để nhắn tin. Gia sư tạo hợp đồng lớp học trong phòng chat, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Phụ huynh nhắn tin trực tiếp.** Phụ huynh chọn một gia sư trong danh sách và nhắn tin. Sau khi hai bên đã trao đổi, gia sư tạo hợp đồng lớp học, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Qua nhân viên hỗ trợ.** Phụ huynh liên hệ trực tiếp trung tâm hoặc gửi yêu cầu tư vấn; nhân viên hỗ trợ tạo đơn và đăng lớp, hệ thống tạo luôn tài khoản phụ huynh theo số điện thoại nếu chưa có. Gia sư ứng tuyển; nhân viên hỗ trợ trao đổi với hai bên rồi tạo hợp đồng lớp học cho gia sư được chọn. Gia sư và phụ huynh cùng xác nhận thì lớp dạy thử được tạo.

Trong khi trao đổi trên nền tảng, số điện thoại của phụ huynh chỉ hiển thị cho gia sư sau khi hợp đồng được xác nhận; tin nhắn chứa thông tin liên hệ không được chuyển đến bên kia.

**Quy tắc nghiệp vụ.** Các quy tắc mà quy trình trên phải tuân theo được liệt kê ở bảng sau:

*Bảng 2.3. Quy tắc nghiệp vụ*

| Mã | Quy tắc |
| --- | --- |
| | **Tài khoản** |
| BR-01 | Gia sư tự đăng ký tài khoản. Tài khoản nhân sự chỉ do quản trị viên tạo. |
| BR-02 | Tài khoản phụ huynh được tạo tự động khi phụ huynh đăng nhập bằng Google lần đầu, hoặc khi nhân viên hỗ trợ tạo đơn lớp cần gia sư hay đăng lớp từ yêu cầu tư vấn cho số điện thoại chưa có tài khoản. Tài khoản do trung tâm tạo dùng số điện thoại làm tên đăng nhập, mật khẩu mặc định, phải đổi ở lần đăng nhập đầu. |
| BR-03 | Học sinh không tự đăng ký. Hệ thống tạo tài khoản khi lớp được tạo, nếu phụ huynh chưa có học sinh trùng họ tên; tên đăng nhập lấy theo số điện thoại phụ huynh, mật khẩu mặc định, phải đổi ở lần đăng nhập đầu. |
| | **Hồ sơ gia sư** |
| BR-04 | Hồ sơ phải được gửi duyệt. Nhân viên hỗ trợ hoặc quản trị viên duyệt hoặc từ chối; từ chối phải ghi lý do. |
| BR-05 | Chỉ gia sư có hồ sơ đang hoạt động mới được ứng tuyển và nhận lớp. |
| | **Ghép lớp và lớp học** |
| BR-06 | Tin do phụ huynh đăng phải được nhân viên hỗ trợ gọi điện xác nhận trước khi đăng lớp. |
| BR-07 | Mỗi tin có một nhân viên hỗ trợ phụ trách, chỉ người này và quản trị viên được thao tác. |
| BR-08 | Hợp đồng lớp học do gia sư tạo chỉ cần phụ huynh đồng ý, hợp đồng do nhân viên hỗ trợ tạo cần cả gia sư và phụ huynh xác nhận. Hợp đồng chưa được xác nhận đủ sau 7 ngày thì hết hạn. |
| BR-09 | Số điện thoại phụ huynh chỉ hiển thị cho gia sư sau khi hợp đồng được xác nhận, tin nhắn chứa thông tin liên hệ bị cấm trong đoạn chat. |
| BR-10 | Lớp chỉ được tạo khi hợp đồng lớp học được xác nhận đủ, và bắt đầu ở trạng thái dạy thử; lớp online chỉ thành chính thức khi phụ huynh đã đóng học phí tháng đầu. |
| BR-11 | Báo cáo dạy thử không đạt phải ghi lý do. |
| BR-12 | Lịch dạy của một gia sư không được trùng ca. |
| | **Thanh toán** |
| BR-13 | Lớp offline: gia sư nộp phí nhận lớp bằng tỷ lệ phí × số buổi mỗi tuần × 4 × học phí mỗi buổi, làm tròn đến nghìn đồng. |
| BR-14 | Lớp online: phụ huynh đóng học phí tháng đầu cho trung tâm; trung tâm trả công gia sư sau khi trừ phí. |
| BR-15 | Phí nhận lớp tính theo loại lớp: lớp dưới 3 tháng là 25%, lớp từ 3 tháng trở lên là 35%. |
| BR-16 | Lớp offline: phí nhận lớp phải nộp trong 37 ngày kể từ ngày lớp thành chính thức. |
| BR-17 | Khoản phí chỉ được ghi nhận đã đóng khi có thông báo giao dịch hợp lệ và đủ tiền. |
| | **Khiếu nại và hoàn tiền** |
| BR-18 | Chỉ nhận khiếu nại khi lớp đang dạy thử hoặc chưa quá một tháng kể từ ngày học chính thức. |
| BR-19 | Mỗi lớp chỉ có tối đa một đơn khiếu nại đang mở. |
| BR-20 | Giải quyết khiếu nại bắt buộc có minh chứng. |
| BR-21 | Chỉ nhân viên hỗ trợ phụ trách lớp hoặc quản trị viên được giải quyết hoặc từ chối đơn, từ chối phải ghi lý do. |
| BR-22 | Người lập khoản hoàn tiền là nhân viên hỗ trợ, còn mọi khoản chuyển (hoàn tiền, tiền công gia sư) sẽ do kế toán đảm nhận, và phải có biên lai. |
| BR-23 | Tiền khi hủy lớp trong tháng đầu (lớp online): phụ huynh yêu cầu, hoặc gia sư nghỉ do lỗi phụ huynh, thì hoàn 70% tiền các buổi chưa học cho phụ huynh. Gia sư nghỉ vì bất khả kháng thì hoàn đủ tiền các buổi chưa học cho phụ huynh. Hai trường hợp này gia sư vẫn được trả công các buổi đã dạy, sau khi trừ phí. Gia sư tự ý bỏ dạy thì hoàn lại toàn bộ học phí đã đóng cho phụ huynh, gia sư không được trả công và bị khóa tài khoản. Lớp offline: phí nhận lớp tính lại theo số buổi đã dạy, riêng gia sư bỏ dạy thì không được hoàn phí đã nộp và bị khóa tài khoản. Lớp đang dạy thử chưa thu học phí thì không phát sinh tiền. |
| BR-24 | Đơn giao dịch bất thường chỉ lập cho phụ huynh hoặc gia sư, kế toán khi xử lý phải đính kèm xác nhận bằng ảnh minh chứng, từ chối phải ghi lý do |
| BR-25 | Chính sách hợp đồng có đánh số phiên bản và do quản trị viên sửa. Mỗi hợp đồng lưu lại điều khoản tại lúc tạo, nên sửa chính sách sau đó không làm đổi hợp đồng cũ. |

### 2.1.4. Yêu cầu chức năng

Bảng 2.4 liệt kê các chức năng hệ thống phải thực hiện, chia theo module, kèm tác nhân, quy tắc nghiệp vụ liên quan và use case đặc tả. Ký hiệu "—" là không có quy tắc riêng, hoặc chức năng chưa được đặc tả thành use case ở mục 2.2.

*Bảng 2.4. Yêu cầu chức năng*

| Mã | Yêu cầu: hệ thống cho phép | Tác nhân | Quy tắc | Use case |
| --- | --- | --- | --- | --- |
| | **Tài khoản và nhân sự** | | | |
| FR-01 | Đăng nhập và mở cổng theo vai trò | Thành viên | BR-02, BR-03 | — |
| FR-02 | Đổi mật khẩu | Thành viên | — | — |
| FR-03 | Đăng ký tài khoản gia sư | Khách | BR-01 | — |
| FR-04 | Thêm nhân sự và thay đổi trạng thái tài khoản nhân sự | Quản trị viên | BR-01 | — |
| | **Hồ sơ gia sư** | | | |
| FR-05 | Tìm kiếm và xem hồ sơ gia sư đang hoạt động | Khách, phụ huynh | BR-05 | — |
| FR-06 | Khai hồ sơ, bằng cấp, học phí và gửi duyệt | Gia sư | BR-04 | — |
| FR-07 | Duyệt, từ chối và quản lý trạng thái hồ sơ gia sư | Nhân viên hỗ trợ | BR-04 | — |
| | **Yêu cầu lớp và lớp học** | | | |
| FR-08 | Gửi yêu cầu tư vấn | Khách, phụ huynh | — | — |
| FR-09 | Đăng tin tìm gia sư | Phụ huynh | BR-06 | UC-01 |
| FR-10 | Tạo, duyệt, đăng và hủy lớp cần gia sư | Nhân viên hỗ trợ | BR-06, BR-07, BR-15 | UC-01 |
| FR-11 | Ứng tuyển và hủy đơn ứng tuyển | Gia sư | BR-05 | UC-02 |
| FR-12 | Chọn ứng viên để nhắn tin, hoặc tạo hợp đồng lớp học cho ứng viên được chọn | Phụ huynh, nhân viên hỗ trợ | BR-07, BR-08 | UC-02 |
| FR-13 | Thiết lập ca dạy thử, báo cáo kết quả, chốt lịch cố định | Gia sư | BR-10, BR-11, BR-12 | — |
| FR-14 | Xử lý dạy thử thất bại: ghép lại hoặc hủy | Nhân viên hỗ trợ | BR-11 | — |
| | **Nhắn tin và hợp đồng lớp học** | | | |
| FR-15 | Nhắn tin trao đổi về lớp học | Phụ huynh, gia sư | BR-09 | UC-03 |
| FR-16 | Tạo hợp đồng lớp học trong phòng chat, rút hợp đồng chưa được xác nhận | Gia sư | BR-08 | UC-03 |
| FR-17 | Xác nhận hoặc từ chối hợp đồng lớp học; khi đủ xác nhận, hệ thống tạo lớp dạy thử | Phụ huynh, gia sư | BR-03, BR-08, BR-09, BR-10 | UC-03 |
| FR-18 | Xem, nhận phụ trách và nhắn tin trong phòng chat | Nhân viên hỗ trợ | BR-07 | — |
| | **Học tập và quiz** | | | |
| FR-19 | Quản lý bài giảng và tài liệu | Gia sư | — | UC-04 |
| FR-20 | Ghi nhật ký buổi học | Gia sư | — | UC-05 |
| FR-21 | Soạn quiz thủ công, từ JSON hoặc có trợ lý AI, rồi giao cho học sinh | Gia sư | — | UC-06 |
| FR-22 | Xem lịch học, bài giảng và tài liệu của lớp | Học sinh | — | — |
| FR-23 | Làm quiz, xem kết quả và điểm Elo | Học sinh | — | UC-07 |
| FR-24 | Ôn tập ngắt quãng: câu làm sai được đưa vào ôn tập, học sinh thêm hoặc bỏ câu khi làm quiz | Học sinh | — | — |
| | **Thanh toán** | | | |
| FR-25 | Xem khoản phí và thanh toán bằng mã QR | Gia sư | BR-13, BR-16, BR-17 | UC-08 |
| FR-37 | Đóng học phí tháng đầu của lớp online bằng mã QR; nhân viên hỗ trợ có thể tạo mã giúp | Phụ huynh, nhân viên hỗ trợ | BR-14, BR-17 | — |
| FR-26 | Theo dõi trạng thái các khoản phí | Nhân viên hỗ trợ, kế toán | — | — |
| FR-27 | Đối chiếu và gắn thủ công giao dịch thanh toán lệch với khoản thu | Kế toán | BR-17 | — |
| FR-28 | Cấu hình tỷ lệ phí nhận lớp | Quản trị viên | BR-15 | — |
| FR-38 | Sửa chính sách hợp đồng và xem các phiên bản cũ | Quản trị viên | BR-25 | — |
| | **Khiếu nại và giao dịch bất thường** | | | |
| FR-29 | Lập, sửa và rút đơn khiếu nại hủy lớp hoặc ghép lại gia sư | Nhân viên hỗ trợ | BR-18, BR-19 | UC-09 |
| FR-30 | Xác minh, giải quyết hoặc từ chối đơn, tính các khoản phát sinh | Nhân viên hỗ trợ | BR-20, BR-21, BR-23 | UC-09 |
| FR-31 | Chuyển khoản theo khiếu nại, nộp biên lai hoặc trả lại khi sai thông tin | Kế toán | BR-22 | UC-09 |
| FR-32 | Lập đơn giao dịch bất thường, sửa tài khoản nhận khi bị trả lại | Nhân viên hỗ trợ | BR-24 | UC-10 |
| FR-33 | Xác minh đơn giao dịch bất thường và chuyển khoản hoàn tiền | Kế toán | BR-22, BR-24 | UC-10 |
| | **Theo dõi và báo cáo** | | | |
| FR-34 | Xem tiến độ học của con: buổi học đã ghi nhật ký, quiz và kết quả | Phụ huynh | — | — |
| FR-35 | Xuất danh sách khoản thu, gia sư, học sinh ra tệp Excel | Kế toán, nhân viên hỗ trợ | — | — |
| FR-36 | Thống kê hợp đồng lớp học theo khoảng thời gian | Quản trị viên | — | — |

### 2.1.5. Yêu cầu phi chức năng

Các yêu cầu phi chức năng và cách thiết kế đáp ứng được tổng hợp ở Bảng 2.5.

*Bảng 2.5. Yêu cầu phi chức năng*

| Mã | Nhóm | Yêu cầu | Cách đáp ứng trong thiết kế |
| --- | --- | --- | --- |
| NFR-01 | Xác thực | Chỉ người dùng hợp lệ truy cập được chức năng riêng; phiên đăng nhập có thời hạn và thu hồi được | Token JWT hạn 1 giờ, làm mới trong 10 giờ; đăng xuất đưa token vào danh sách thu hồi; mật khẩu băm bằng BCrypt; phụ huynh đăng nhập qua Google |
| NFR-02 | Phân quyền | Mỗi vai trò chỉ thực hiện được nghiệp vụ của mình | Phân quyền theo vai trò ở Backend; tài khoản không còn hoạt động bị chặn; nhân sự phải đổi mật khẩu ở lần đăng nhập đầu |
| NFR-03 | Bảo vệ thông tin liên hệ | Không lộ số điện thoại, email qua kênh nhắn tin trước khi hai bên thỏa thuận | Quét nội dung trước khi gửi, ẩn số điện thoại phụ huynh đến khi hợp đồng lớp học được xác nhận; giới hạn 10 tin mỗi phút, 2000 ký tự mỗi tin |
| NFR-04 | Toàn vẹn thanh toán | Một thông báo giao dịch không được ghi nhận hai lần; giao dịch sai lệch không tự đóng khoản phí | Kiểm tra chữ ký webhook, khóa lũy đẳng, tách giao dịch thiếu tiền hoặc không khớp để kế toán xử lý |
| NFR-05 | Độ tin cậy | Lỗi của dịch vụ phụ không làm hỏng nghiệp vụ đã ghi nhận | Tin hệ thống gửi qua bảng outbox có thử lại và đối soát định kỳ |
| NFR-06 | Truy vết | Thao tác nghiệp vụ quan trọng phải tra cứu lại được | Ghi bảng `audit_logs`; lịch sử sự kiện giao dịch thanh toán chỉ thêm, không sửa |
| NFR-07 | Dễ sử dụng | Giao diện tiếng Việt, dùng được trên máy tính | Giao diện dễ nhìn, có chế độ sáng và tối |
| NFR-08 | Bảo trì | Thay đổi được từng phần và kiểm soát được phiên bản lược đồ dữ liệu | Backend tổ chức theo module nghiệp vụ; lược đồ quản lý bằng Flyway |
| NFR-09 | Triển khai | Dựng được môi trường chạy lặp lại được | Các dịch vụ hạ tầng và dịch vụ AI khai báo bằng Docker Compose |

## 2.2. Biểu đồ use case

### 2.2.1. Biểu đồ use case tổng quát

Hình 2.1 thể hiện các tác nhân và nhóm chức năng chính của hệ thống. Tác nhân *thành viên* là tác nhân tổng quát của mọi người dùng có tài khoản; *nhân viên* tổng quát cho nhân viên hỗ trợ và kế toán; quản trị viên kế thừa quyền của cả nhân viên hỗ trợ và kế toán.

![Biểu đồ use case tổng quát](<Chuong 2/Muc_2.2/UC_Diagram/UC tong quan - EnglishPath.png>)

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
| 18 | Học sinh | Ôn tập ngắt quãng câu hỏi đã lưu | Ôn lại các câu hỏi học sinh đã lưu|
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

![UC-01](<Chuong 2/Muc_2.2/UC_Diagram/UC01 - Dang tin tim gia su va duyet tin.png>)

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

![UC-02](<Chuong 2/Muc_2.2/UC_Diagram/UC02 - Ung tuyen va chon gia su.png>)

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

![UC-03](<Chuong 2/Muc_2.2/UC_Diagram/UC03 - Nhan tin va de xuat lop hoc.png>)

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

![UC-04](<Chuong 2/Muc_2.2/UC_Diagram/UC04 - Gia su Quan ly bai giang.png>)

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

![UC-05](<Chuong 2/Muc_2.2/UC_Diagram/UC05 - Gia su quan ly nhat ky buoi hoc.png>)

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

![UC-06](<Chuong 2/Muc_2.2/UC_Diagram/UC06 - Gia su quan ly Quiz cua lop hoc.png>)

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

![UC-07](<Chuong 2/Muc_2.2/UC_Diagram/UC07 - Hoc sinh lam Quiz.png>)

*Hình 2.8. Biểu đồ use case UC-07: Học sinh làm quiz*

Học sinh xem bài tập theo lớp và xem lịch sử làm bài. *Làm quiz* bao gồm xem câu hỏi, trả lời và chuyển câu; lưu câu hỏi và nộp bài là chức năng mở rộng, trong đó nộp bài yêu cầu xác nhận. Sau đó học sinh xem điểm số, đáp án và giải thích.

*Bảng 2.13. Kịch bản UC-07*

| Mã UC | UC-07 |
| --- | --- |
| **Tên UC** | Học sinh làm quiz |
| **Actor** | Học sinh. |
| **Mô tả** | Học sinh làm quiz được giao, nhận kết quả đúng sai ngay sau mỗi câu, nộp bài để xem tổng kết và có thể làm lại. |
| **Tiền điều kiện** | • Học sinh đã đăng nhập và tài khoản đang hoạt động.<br>• Quiz đã được giao cho học sinh và chưa bị thu hồi. |
| **Hậu điều kiện** | • Câu trả lời và lượt làm bài được lưu.<br>• Điểm Elo được cập nhật để ghi nhận kết quả luyện tập và tạo động lực.<br>• Câu hỏi được học sinh chọn lưu sẽ được thêm vào danh sách để ôn tập ngắt quãng. |
| **Kịch bản chính** | 1. Học sinh chọn lớp học và mở danh sách bài tập.<br>2. Hệ thống hiển thị các quiz được giao và thông tin từng bài.<br>3. Học sinh chọn một quiz và bắt đầu làm.<br>4. Hệ thống hiển thị câu hỏi và bốn phương án.<br>5. Học sinh chọn một phương án.<br>6. Hệ thống chấm, hiển thị đáp án đúng, lời giải thích và thay đổi điểm Elo.<br>7. Học sinh chuyển sang câu khác và lặp lại bước 5, 6.<br>8. Học sinh chọn **Nộp bài** và xác nhận.<br>9. Hệ thống chốt lượt làm và hiển thị kết quả tổng hợp. |
| **Kịch bản thay thế** | **A1. Làm tiếp bài đang dở**<br>1. Học sinh rời quiz trước khi nộp rồi mở lại.<br>2. Hệ thống tiếp tục lượt đang làm, giữ các câu đã trả lời.<br>**A2. Nộp bài khi còn câu bỏ trống**<br>1. Hệ thống cảnh báo số câu chưa trả lời, các câu này được tính là chưa đúng.<br>2. Học sinh xác nhận nộp.<br>**A3. Lưu câu hỏi để ôn**<br>1. Học sinh chọn lưu một câu hỏi vào danh sách đã lưu để ôn tập ngắt quãng.<br>**A4. Làm lại quiz**<br>1. Sau khi hoàn thành, học sinh chọn **Làm lại**.<br>2. Hệ thống tạo lượt làm mới; các lượt trước vẫn được lưu.<br>**A5. Xem lịch sử làm bài**<br>1. Học sinh chọn một lượt trong lịch sử để xem chi tiết. |
| **Ngoại lệ** | **E1. Quiz không còn khả dụng**<br>1. Hệ thống báo quiz chưa được giao hoặc không thuộc về học sinh.<br>**E2. Không lưu được câu trả lời hoặc không nộp được bài**<br>1. Hệ thống thông báo lỗi và cho thử lại; câu trả lời đã lưu không bị mất. |

### 2.2.9. UC-08: Gia sư thanh toán phí nhận lớp

![UC-08](<Chuong 2/Muc_2.2/UC_Diagram/UC08 - Gia su thanh toan phi nhan lop.png>)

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

## 2.3. Máy trạng thái

Mục này mô tả vòng đời của sáu đối tượng có nhiều trạng thái nghiệp vụ: hồ sơ gia sư, đơn lớp cần gia sư, lớp học, hợp đồng lớp học, đơn khiếu nại và đơn giao dịch bất thường. Hệ thống chỉ cho chuyển trạng thái theo các đường được định nghĩa; thao tác không hợp với trạng thái hiện tại bị từ chối.

### 2.3.1. Hồ sơ gia sư

![Máy trạng thái hồ sơ gia sư](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May_trang_thai_ho_so_gia_su.png>)

*Hình 2.10. Máy trạng thái hồ sơ gia sư*

Hồ sơ được tạo ở trạng thái `INCOMPLETE` khi gia sư đăng ký tài khoản. Chỉ gia sư có hồ sơ `ACTIVE` mới được ứng tuyển lớp và nhắn tin nhận lớp. Bảng 2.16 mô tả các chuyển trạng thái.

*Bảng 2.16. Chuyển trạng thái của hồ sơ gia sư*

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

Khi gửi duyệt lại, lý do từ chối và thông tin người duyệt của lần trước được xóa. Hồ sơ `ACTIVE` vẫn sửa được một số trường cho phép mà không phải duyệt lại.

### 2.3.2. Đơn lớp cần gia sư

![Máy trạng thái đơn lớp cần gia sư](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai Don lop can gia su.png>)

*Hình 2.11. Máy trạng thái đơn lớp cần gia sư*

Đơn lớp cần gia sư là bản ghi nhu cầu học, được tạo khi phụ huynh đăng tin, khi nhân viên hỗ trợ tạo đơn hoặc khi có yêu cầu tư vấn. Mỗi đơn có một nhân viên hỗ trợ phụ trách; đơn chưa có người phụ trách nằm ở hàng chưa gán (Bảng 2.17).

*Bảng 2.17. Chuyển trạng thái của đơn lớp cần gia sư*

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

Khi ghép lại, gia sư cũ bị loại khỏi đơn và không ứng tuyển lại được; các ứng viên trước đó bị từ chối được đưa trở lại danh sách. Khi gỡ đăng tuyển, các lượt ứng tuyển chưa xử lý bị xóa và gia sư được thông báo. Đơn đã có lớp học chính thức không hủy được ở màn hình đơn lớp; muốn hủy lớp hoặc ghép lại phải qua đơn khiếu nại, trong một tháng kể từ ngày học chính thức (BR-18). `CANCELLED` là trạng thái kết thúc.

### 2.3.3. Lớp học

![Máy trạng thái lớp học](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Lop hoc.png>)

*Hình 2.12. Máy trạng thái lớp học*

Lớp học được tạo ở trạng thái dạy thử `TRIAL` khi hợp đồng lớp học được xác nhận đủ (Bảng 2.18).

*Bảng 2.18. Chuyển trạng thái của lớp học*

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

Mỗi lớp có tối đa một báo cáo dạy thử, và chỉ báo cáo được khi ca dạy thử đã được thiết lập. Với lớp offline, báo cáo thành công chuyển lớp sang `ACTIVE` ngay và khoản phí nhận lớp được kích hoạt. Với lớp online, báo cáo thành công chỉ gửi yêu cầu đóng học phí; lớp sang `ACTIVE` khi phụ huynh đóng đủ học phí tháng đầu (BR-10). Báo cáo thất bại đưa lớp vào hàng đợi để nhân viên hỗ trợ xử lý: cho dạy thử tiếp, hủy lớp, hoặc ghép lại đơn; khi ghép lại, lớp cũ giữ `TRIAL_FAIL` để lưu kết quả dạy thử. Khi lớp dạy thử bị hủy, khoản phí chưa thanh toán bị hủy theo và bài giảng của lớp được ẩn.

### 2.3.4. Hợp đồng lớp học

![Máy trạng thái hợp đồng lớp học](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Hop dong lop hoc.png>)

*Hình 2.13. Máy trạng thái hợp đồng lớp học*

Hợp đồng lớp học ghi học sinh, hình thức học, học phí và lịch học hằng tuần mà hai bên thống nhất. Hợp đồng có hai nguồn: gia sư tạo trong phòng chat sau khi đã trao đổi với phụ huynh, hoặc nhân viên hỗ trợ tạo cho một lượt ứng tuyển của đơn lớp cần gia sư. Hạn xác nhận là 7 ngày (BR-08). Mọi trạng thái khác `PENDING` là trạng thái kết thúc; muốn thay đổi nội dung, người tạo lập hợp đồng mới (Bảng 2.19).

*Bảng 2.19. Chuyển trạng thái của hợp đồng lớp học*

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

Khi hợp đồng chuyển sang `ACCEPTED`, trong cùng một giao dịch hệ thống tạo tài khoản học sinh nếu chưa có, tạo lớp `TRIAL` cùng lịch học cố định và khoản thu nháp, chuyển đơn lớp liên quan sang `MATCHED`, đồng thời mở số điện thoại phụ huynh cho gia sư. Một tác vụ định kỳ đánh dấu hết hiệu lực các hợp đồng quá hạn, hợp đồng của gia sư không còn hoạt động và của đơn không còn nhận ghép; các trường hợp còn lại được xử lý ngay trong thao tác gây ra chúng.

### 2.3.5. Đơn khiếu nại

![Máy trạng thái đơn khiếu nại](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Don khieu nai.png>)

*Hình 2.14. Máy trạng thái đơn khiếu nại*

Đơn khiếu nại do nhân viên hỗ trợ lập khi phụ huynh hoặc gia sư yêu cầu hủy lớp hoặc ghép lại gia sư (BR-18, BR-19). Tên trạng thái trong ngoặc là tên hiển thị trên giao diện (Bảng 2.20).

*Bảng 2.20. Chuyển trạng thái của đơn khiếu nại*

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

Lớp chỉ đổi trạng thái khi đơn được giải quyết: hệ thống hủy lớp hoặc ghép lại đơn lớp cần gia sư và tạo các khoản chuyển trong cùng một giao dịch. Rút đơn hoặc từ chối đơn thì lớp giữ nguyên. Khoản tiền công gia sư chỉ được chuyển khi đến hạn và không còn khoản hoàn tiền nào đang chờ; trong thời gian đó đơn vẫn ở `PROCESSING`. `RESOLVED`, `REJECTED`, `CANCELLED` là trạng thái kết thúc.

### 2.3.6. Đơn giao dịch bất thường

![Máy trạng thái đơn giao dịch bất thường](<Chuong 2/Muc_2.3/May_trang_thai_diagram/May trang thai - Don giao dich bat thuong.png>)

*Hình 2.15. Máy trạng thái đơn giao dịch bất thường*

Đơn giao dịch bất thường do nhân viên hỗ trợ lập và kế toán xác minh (BR-24). Mỗi lần xác nhận hoặc gửi lại sinh một khoản hoàn tiền mới chờ kế toán chuyển (Bảng 2.21).

*Bảng 2.21. Chuyển trạng thái của đơn giao dịch bất thường*

| Trạng thái nguồn | Sự kiện | Trạng thái đích | Người thực hiện |
| --- | --- | --- | --- |
| (bắt đầu) | Lập đơn kèm số tiền, lý do và tài khoản nhận | `PENDING` (Chờ xác minh) | Nhân viên hỗ trợ |
| `PENDING` | Xác nhận, kèm ảnh minh chứng | `AWAITING_REFUND` (Chờ hoàn tiền) | Kế toán |
| `PENDING` | Từ chối, kèm lý do | `REJECTED` (Đã từ chối) | Kế toán |
| `AWAITING_REFUND` | Chuyển khoản, kèm biên lai | `REFUNDED` (Đã hoàn tiền) | Kế toán |
| `AWAITING_REFUND` | Trả lại khoản hoàn tiền, kèm lý do | `NEEDS_INFO` (Cần bổ sung) | Kế toán |
| `NEEDS_INFO` | Sửa tài khoản nhận và gửi lại | `AWAITING_REFUND` | Nhân viên hỗ trợ |

Người xác minh và người chuyển khoản phải khác người lập đơn (BR-22, BR-24). `REFUNDED` và `REJECTED` là trạng thái kết thúc.

## 2.4. Biểu đồ lớp

### 2.4.1. Trích rút lớp thực thể

Các lớp thực thể được trích rút từ mô tả nghiệp vụ ở mục 2.1. Tên lớp và thuộc tính đặt bằng tiếng Anh, khớp tên bảng và cột trong cơ sở dữ liệu (cột dạng `snake_case` đổi sang `camelCase`) để pha thiết kế và cơ sở dữ liệu dùng tiếp mà không phải đổi tên. Lớp "lớp học" đặt tên `TutoringClass` vì `Class` trùng từ khóa của Java. Ở pha phân tích, các lớp chưa có định danh, kiểu dữ liệu và phương thức. Bảng 2.22 liệt kê các lớp thực thể cùng thuộc tính nghiệp vụ tiêu biểu.

*Bảng 2.22. Các lớp thực thể pha phân tích*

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

Ở pha thiết kế, mỗi module được bổ sung định danh, kiểu dữ liệu, phương thức và các lớp giao diện, điều khiển (Hình 2.21 đến Hình 2.25). Riêng lớp `Disbursement` của pha phân tích có tên trong mã là `Refund`, ánh xạ tới bảng `disbursements`.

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

### 2.5.1. Đăng ký gia sư

![Đăng ký gia sư](<Chuong 2/Muc_2.5/Sequence 1,2,3/SD1-dang-ky-gia-su.png>)

*Hình 2.16. Biểu đồ tuần tự đăng ký gia sư*

Biểu đồ ở Hình 2.16 mô tả quá trình từ khi gia sư tạo tài khoản đến khi hồ sơ được duyệt, gồm ba phần: tạo tài khoản, hoàn thiện và gửi hồ sơ, duyệt hồ sơ. Tệp chứng chỉ được lưu ở MinIO, thông tin hồ sơ được lưu trong cơ sở dữ liệu. Hồ sơ chuyển từ `INCOMPLETE` sang `PENDING` khi gửi duyệt và sang `ACTIVE` khi được duyệt. Biểu đồ thể hiện quản trị viên là người duyệt; nhân viên hỗ trợ cũng thực hiện được thao tác này.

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
53. Frontend thông báo cho quản trị viên đã duyệt hồ sơ.

### 2.5.2. Đăng lớp tìm gia sư

![Đăng lớp tìm gia sư](<Chuong 2/Muc_2.5/Sequence 1,2,3/SD2-dang-lop.png>)

*Hình 2.17. Biểu đồ tuần tự đăng lớp tìm gia sư*

Biểu đồ ở Hình 2.17 mô tả quá trình phụ huynh đăng tin và nhân viên hỗ trợ duyệt, đăng lớp. Tin mới có trạng thái `NEW`, chỉ khi được đăng (`OPEN`) gia sư mới ứng tuyển được. Sau khi phụ huynh gửi tin, nhân viên hỗ trợ gọi điện xác nhận thông tin với phụ huynh rồi mới đăng lớp. Cuộc gọi diễn ra ngoài hệ thống, nằm giữa bước 18 và bước 19 nên không xuất hiện trên biểu đồ.

**Kịch bản đăng lớp tìm gia sư**

**Điều kiện trước:** phụ huynh và nhân viên hỗ trợ đã đăng nhập, phụ huynh đã hoàn thiện hồ sơ.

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
10. `ParentPostingService` chọn nhân viên hỗ trợ phụ trách.
11. Database trả về nhân viên hỗ trợ được chọn.
12. `ParentPostingService` lưu tin đăng với trạng thái `NEW`.
13. Database trả kết quả lưu thành công.
14. `ParentPostingService` tạo thông báo cho nhân viên hỗ trợ và ghi nhật ký thao tác.
15. Database trả kết quả lưu thành công.
16. `ParentPostingService` trả tin đăng cho `ParentController`.
17. `ParentController` trả kết quả tạo tin thành công về Frontend.
18. Frontend thông báo cho phụ huynh tin đang chờ duyệt.

**Nhân viên hỗ trợ duyệt và đăng lớp**

19. Nhân viên hỗ trợ mở tin đăng, bổ sung thông tin và bấm "Đăng lớp".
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
41. Frontend thông báo cho nhân viên hỗ trợ đã đăng lớp.

### 2.5.3. Phụ huynh chọn gia sư

![Phụ huynh chọn gia sư](<Chuong 2/Muc_2.5/Sequence 1,2,3/SD3-phu-huynh-chon-gia-su.png>)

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

Dữ liệu nghiệp vụ của hệ thống được lưu trong cơ sở dữ liệu quan hệ PostgreSQL, lược đồ quản lý bằng Flyway. Mục này trình bày sơ đồ cơ sở dữ liệu theo từng module nghiệp vụ (Hình 2.29 đến Hình 2.33). Mỗi sơ đồ gồm các bảng của module và các bảng của module khác được tham chiếu qua khóa ngoại. Mô tả chi tiết từng cột và ràng buộc của cả 55 bảng được trình bày ở Phụ lục. Sau mỗi sơ đồ là phần mô tả các cột chính của những bảng quan trọng nhất trong module.

![Sơ đồ cơ sở dữ liệu module Tài khoản](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-1_Tai_khoan.png>)

*Hình 2.29. Sơ đồ cơ sở dữ liệu module Tài khoản*

*Bảng 2.23. Các cột chính của bảng `users` – người dùng*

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

![Sơ đồ cơ sở dữ liệu module Yêu cầu lớp và lớp học](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-3_Yeu_cau_lop_va_lop_hoc.png>)

*Hình 2.30. Sơ đồ cơ sở dữ liệu module Yêu cầu lớp và lớp học*

*Bảng 2.24. Các cột chính của bảng `class_requests` – đơn lớp cần gia sư*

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

*Bảng 2.25. Các cột chính của bảng `classes` – lớp học*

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

![Sơ đồ cơ sở dữ liệu module Nhắn tin và hợp đồng lớp học](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-4_Nhan_tin_va_hop_dong.png>)

*Hình 2.31. Sơ đồ cơ sở dữ liệu module Nhắn tin và hợp đồng lớp học*

*Bảng 2.26. Các cột chính của bảng `contracts` – hợp đồng lớp học*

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

![Sơ đồ cơ sở dữ liệu module Học tập, quiz và ôn tập](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-5_Hoc_tap_quiz_va_on_tap.png>)

*Hình 2.32. Sơ đồ cơ sở dữ liệu module Học tập, quiz và ôn tập*

*Bảng 2.27. Các cột chính của bảng `quizzes` – bài quiz*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| lesson_id | bigint | FK → lessons.id, xóa theo | Bài giảng chứa quiz |
| title | varchar(200) | – | Tiêu đề quiz |
| status | varchar(20) | CHECK ∈ {DRAFT, ASSIGNED} | Trạng thái: nháp hoặc đã giao |
| source | varchar(20) | CHECK ∈ {AI_DIRECT, IMPORTED} | Nguồn tạo quiz |
| total_questions | smallint | CHECK ≥ 0 | Tổng số câu hỏi |
| deadline | timestamptz | – | Hạn làm bài khi giao cho học sinh |

*Bảng 2.28. Các cột chính của bảng `quiz_questions` – câu hỏi quiz*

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

*Bảng 2.29. Các cột chính của bảng `quiz_attempts` – lượt làm quiz*

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| id | bigint | PK | Mã định danh |
| quiz_id | bigint | FK → quizzes.id, xóa theo | Quiz được làm |
| student_id | bigint | FK → students.id, xóa theo | Học sinh làm bài |
| status | varchar(20) | CHECK ∈ {ACTIVE, COMPLETED} | Trạng thái lượt làm |
| correct_count | integer | – | Số câu đúng |
| total_questions | integer | – | Tổng số câu |
| elo_change | integer | – | Tổng thay đổi Elo |

![Sơ đồ cơ sở dữ liệu module Thanh toán và khiếu nại](<Chuong 2/Muc_2.6/ERD_Diagram/ERD-6_Thanh_toan_va_khieu_nai.png>)

*Hình 2.33. Sơ đồ cơ sở dữ liệu module Thanh toán và khiếu nại*

*Bảng 2.30. Các cột chính của bảng `payments` – khoản phí của lớp*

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

*Bảng 2.31. Các cột chính của bảng `complaints` – đơn khiếu nại*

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

*Bảng 2.32. Các cột chính của bảng `disbursements` – khoản tiền trung tâm phải chuyển*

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

## 2.7. Kết luận chương 2

Chương 2 đã phân tích và thiết kế hệ thống EnglishPath, đi từ yêu cầu nghiệp vụ đến cấu trúc dữ liệu.

Về phân tích yêu cầu, chương đã mô tả hệ thống với hai mảng vận hành và giảng dạy, xác định bảy tác nhân, quy trình nghiệp vụ tổng thể gồm năm giai đoạn, các quy tắc nghiệp vụ, yêu cầu chức năng và yêu cầu phi chức năng. Các chức năng được thể hiện qua biểu đồ use case tổng quát và chín use case đặc trưng kèm kịch bản.

Về hành vi của hệ thống, sáu máy trạng thái của hồ sơ gia sư, đơn lớp cần gia sư, lớp học, hợp đồng lớp học, đơn khiếu nại và đơn giao dịch bất thường quy định các đường chuyển trạng thái hợp lệ. Ba biểu đồ tuần tự làm rõ sự phối hợp giữa các thành phần trong các luồng đăng ký gia sư, đăng lớp tìm gia sư và phụ huynh chọn gia sư.

Về cấu trúc, 43 lớp thực thể được trích rút từ mô tả nghiệp vụ, sau đó được biểu diễn bằng biểu đồ lớp ở pha phân tích và pha thiết kế theo từng module. Cơ sở dữ liệu gồm 55 bảng, được trình bày bằng sơ đồ theo từng module nghiệp vụ.

Các kết quả này là cơ sở để Chương 3 trình bày kiến trúc và giải pháp kỹ thuật của hệ thống.
