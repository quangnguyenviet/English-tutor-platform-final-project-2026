## 2.3. Máy trạng thái

Mục này mô tả vòng đời của sáu đối tượng có nhiều trạng thái nghiệp vụ: hồ sơ gia sư, đơn lớp cần gia sư, lớp học, hợp đồng lớp học, đơn khiếu nại và đơn giao dịch bất thường. Hệ thống chỉ cho chuyển trạng thái theo các đường được định nghĩa; thao tác không hợp với trạng thái hiện tại bị từ chối.

### 2.3.1. Hồ sơ gia sư

![Máy trạng thái hồ sơ gia sư](<May_trang_thai_diagram/May_trang_thai_ho_so_gia_su.png>)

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

![Máy trạng thái đơn lớp cần gia sư](<May_trang_thai_diagram/May trang thai Don lop can gia su.png>)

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

![Máy trạng thái lớp học](<May_trang_thai_diagram/May trang thai - Lop hoc.png>)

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

![Máy trạng thái hợp đồng lớp học](<May_trang_thai_diagram/May trang thai - Hop dong lop hoc.png>)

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

![Máy trạng thái đơn khiếu nại](<May_trang_thai_diagram/May trang thai - Don khieu nai.png>)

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

![Máy trạng thái đơn giao dịch bất thường](<May_trang_thai_diagram/May trang thai - Don giao dich bat thuong.png>)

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
