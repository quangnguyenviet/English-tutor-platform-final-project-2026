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

![Luồng khiếu nại, hủy lớp và hoàn tiền](<../Muc_2.2/Activity_Diagram/AD-01 Khiếu nại, hủy lớp và hoàn tiền.png>)

*Hình AD-01. Luồng khiếu nại, hủy lớp và hoàn tiền*

![Luồng giao dịch bất thường và hoàn tiền](<../Muc_2.2/Activity_Diagram/AD-02 Giao dịch bất thường và hoàn tiền.png>)

*Hình AD-02. Luồng giao dịch bất thường và hoàn tiền*

**Ba cách ghép lớp ở giai đoạn 2:**

- **Phụ huynh đăng tin.** Phụ huynh đăng nhập và điền thông tin lớp cần gia sư. Nhân viên hỗ trợ gọi điện xác nhận lại với phụ huynh rồi mới đăng lớp. Gia sư ứng tuyển; phụ huynh chọn ứng viên để nhắn tin. Gia sư tạo hợp đồng lớp học trong phòng chat, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Phụ huynh nhắn tin trực tiếp.** Phụ huynh chọn một gia sư trong danh sách và nhắn tin. Sau khi hai bên đã trao đổi, gia sư tạo hợp đồng lớp học, phụ huynh đồng ý thì lớp dạy thử được tạo.
- **Qua nhân viên hỗ trợ.** Phụ huynh liên hệ trực tiếp trung tâm hoặc gửi yêu cầu tư vấn; nhân viên hỗ trợ tạo đơn và đăng lớp, hệ thống tạo luôn tài khoản phụ huynh theo số điện thoại nếu chưa có. Gia sư ứng tuyển; nhân viên hỗ trợ trao đổi với hai bên rồi tạo hợp đồng lớp học cho gia sư được chọn. Gia sư và phụ huynh cùng xác nhận thì lớp dạy thử được tạo.

Trong khi trao đổi trên nền tảng, số điện thoại của phụ huynh chỉ hiển thị cho gia sư sau khi hợp đồng được xác nhận; tin nhắn chứa thông tin liên hệ không được chuyển đến bên kia.

**Quy tắc nghiệp vụ.** Các quy tắc mà quy trình trên phải tuân theo được liệt kê ở Bảng 2.3. Mỗi quy tắc có mã để yêu cầu chức năng, use case và kịch bản kiểm thử trích dẫn lại. Quản trị viên thực hiện được các thao tác của nhân viên hỗ trợ và kế toán.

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
| BR-07 | Mỗi tin có một nhân viên hỗ trợ phụ trách; chỉ người này và quản trị viên được thao tác. |
| BR-08 | Hợp đồng lớp học do gia sư tạo chỉ cần phụ huynh đồng ý; hợp đồng do nhân viên hỗ trợ tạo cần cả gia sư và phụ huynh xác nhận. Hợp đồng chưa được xác nhận đủ sau 7 ngày thì hết hạn. |
| BR-09 | Số điện thoại phụ huynh chỉ hiển thị cho gia sư sau khi hợp đồng được xác nhận; tin nhắn chứa thông tin liên hệ không được chuyển đến bên kia. |
| BR-10 | Lớp chỉ được tạo khi hợp đồng lớp học được xác nhận đủ, và bắt đầu ở trạng thái dạy thử; lớp online chỉ thành chính thức khi phụ huynh đã đóng học phí tháng đầu. |
| BR-11 | Báo cáo dạy thử không đạt phải ghi lý do. |
| BR-12 | Lịch dạy của một gia sư không được trùng ca. |
| | **Thanh toán** |
| BR-13 | Lớp offline: gia sư nộp phí nhận lớp bằng tỷ lệ phí × số buổi mỗi tuần × 4 × học phí mỗi buổi, làm tròn đến nghìn đồng. |
| BR-14 | Lớp online: phụ huynh đóng học phí tháng đầu cho trung tâm; trung tâm trả công gia sư sau khi trừ phí, gia sư không nộp phí riêng. |
| BR-15 | Phí nhận lớp tính theo loại lớp: lớp dưới 3 tháng là 25%, lớp từ 3 tháng trở lên là 35%. Nhân viên hỗ trợ hoặc quản trị viên được chỉnh trong khoảng 0–50%. |
| BR-16 | Lớp offline: phí nhận lớp phải nộp trong 37 ngày kể từ ngày lớp thành chính thức. |
| BR-17 | Khoản phí chỉ được ghi nhận đã đóng khi có thông báo giao dịch hợp lệ và đủ tiền, hoặc khi kế toán gắn giao dịch thủ công. |
| | **Khiếu nại và hoàn tiền** |
| BR-18 | Chỉ nhận khiếu nại khi lớp đang dạy thử hoặc chưa quá một tháng kể từ ngày học chính thức. |
| BR-19 | Mỗi lớp chỉ có tối đa một đơn khiếu nại đang mở. |
| BR-20 | Giải quyết khiếu nại bắt buộc có minh chứng, tối đa 5 tệp; mỗi tệp được kiểm dung lượng và định dạng. |
| BR-21 | Chỉ nhân viên hỗ trợ phụ trách lớp hoặc quản trị viên được giải quyết hoặc từ chối đơn; từ chối phải ghi lý do. |
| BR-22 | Người lập khoản hoàn tiền không được là người chuyển khoản; mọi khoản chuyển (hoàn tiền, tiền công gia sư) phải có biên lai. |
| BR-23 | Tiền khi hủy lớp trong tháng đầu (lớp online): phụ huynh yêu cầu, hoặc gia sư nghỉ do lỗi phụ huynh, thì hoàn 70% tiền các buổi chưa học. Gia sư nghỉ vì bất khả kháng thì hoàn đủ tiền các buổi chưa học. Hai trường hợp này gia sư vẫn được trả công các buổi đã dạy, sau khi trừ phí. Gia sư tự ý bỏ dạy thì hoàn lại toàn bộ học phí đã đóng, gia sư không được trả công. Lớp offline: phí nhận lớp tính lại theo số buổi đã dạy, riêng gia sư bỏ dạy thì không được hoàn phí đã nộp. Lớp đang dạy thử chưa thu học phí thì không phát sinh tiền. |
| BR-24 | Đơn giao dịch bất thường chỉ lập cho phụ huynh hoặc gia sư của lớp. Kế toán xác nhận phải kèm ảnh minh chứng, từ chối phải ghi lý do; người xác minh không được là người lập đơn. |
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

| Mã     | Nhóm                     | Yêu cầu                                                                                          | Cách đáp ứng trong thiết kế                                                                                                                    |
| ------ | ------------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-01 | Xác thực                 | Chỉ người dùng hợp lệ truy cập được chức năng riêng; phiên đăng nhập có thời hạn và thu hồi được | Token JWT hạn 1 giờ, làm mới trong 10 giờ; đăng xuất đưa token vào danh sách thu hồi; mật khẩu băm bằng BCrypt; phụ huynh đăng nhập qua Google |
| NFR-02 | Phân quyền               | Mỗi vai trò chỉ thực hiện được nghiệp vụ của mình                                                | Phân quyền theo vai trò ở Backend; tài khoản không còn hoạt động bị chặn; nhân sự phải đổi mật khẩu ở lần đăng nhập đầu                        |
| NFR-03 | Bảo vệ thông tin liên hệ | Không lộ số điện thoại, email qua kênh nhắn tin trước khi hai bên thỏa thuận                     | Quét nội dung trước khi gửi, ẩn số điện thoại phụ huynh đến khi hợp đồng lớp học được xác nhận; giới hạn 10 tin mỗi phút, 2000 ký tự mỗi tin   |
| NFR-04 | Toàn vẹn thanh toán      | Một thông báo giao dịch không được ghi nhận hai lần; giao dịch sai lệch không tự đóng khoản phí  | Kiểm tra chữ ký webhook, khóa lũy đẳng, tách giao dịch thiếu tiền hoặc không khớp để kế toán xử lý                                             |
| NFR-05 | Độ tin cậy               | Lỗi của dịch vụ phụ không làm hỏng nghiệp vụ đã ghi nhận                                         | Tin hệ thống gửi qua bảng outbox có thử lại và đối soát định kỳ                                                                                |
| NFR-06 | Truy vết                 | Thao tác nghiệp vụ quan trọng phải tra cứu lại được                                              | Ghi bảng `audit_logs`; lịch sử sự kiện giao dịch thanh toán chỉ thêm, không sửa                                                                |
| NFR-07 | Dễ sử dụng               | Giao diện tiếng Việt, dùng được trên máy tính                                                    | Giao diện dễ nhìn, có chế độ sáng và tối                                                                                                       |
| NFR-08 | Bảo trì                  | Thay đổi được từng phần và kiểm soát được phiên bản lược đồ dữ liệu                              | Backend tổ chức theo module nghiệp vụ; lược đồ quản lý bằng Flyway                                                                             |
| NFR-09 | Triển khai               | Dựng được môi trường chạy lặp lại được                                                           | Các dịch vụ hạ tầng và dịch vụ AI khai báo bằng Docker Compose                                                                                 |

