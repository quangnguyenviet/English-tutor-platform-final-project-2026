# Mô tả nghiệp vụ — Tích hợp thanh toán tự động

## 1. Bối cảnh

Hiện tại quy trình thanh toán cho gia sư còn phụ thuộc vào việc gia sư nộp minh chứng thanh toán và trung tâm kiểm tra, duyệt minh chứng. Quy trình này tạo thêm thao tác thủ công, làm chậm thời điểm xác nhận thanh toán và có thể phát sinh sai lệch khi đối chiếu.

## 2. Mục tiêu

- Tự động ghi nhận kết quả thanh toán dựa trên trạng thái do hệ thống thanh toán cung cấp.
- Loại bỏ yêu cầu gia sư phải nộp minh chứng thanh toán thủ công.
- Loại bỏ bước trung tâm phải duyệt minh chứng thanh toán.
- Chỉ xác nhận thanh toán khi hệ thống nhận được kết quả thành công hợp lệ từ kênh thanh toán đã tích hợp.
- Bảo đảm người dùng vẫn nhìn thấy trạng thái thanh toán rõ ràng và có thể xử lý các trường hợp thất bại, đang chờ hoặc cần hỗ trợ.

## 3. Phạm vi nghiệp vụ ban đầu

### Trong phạm vi

- Luồng gia sư thực hiện thanh toán trực tuyến.
- Hệ thống tiếp nhận và đối chiếu kết quả thanh toán tự động.
- Cập nhật trạng thái khoản thanh toán và các nghiệp vụ phụ thuộc vào trạng thái đó.
- Xử lý thanh toán thành công, thất bại, đang chờ và giao dịch bị huỷ.
- Lưu lại lịch sử trạng thái để tra cứu và đối soát.

### Ngoài phạm vi ở bước này

- Chưa chốt phương thức hoàn tiền, phí giao dịch và quy trình xử lý tranh chấp với PayOS.
- Chưa thiết kế cơ sở dữ liệu, API, giao diện hoặc cấu trúc mã nguồn.

## 4. Khái niệm chính

- **Khoản thanh toán:** nghĩa vụ thanh toán cụ thể của gia sư đối với trung tâm/hệ thống.
- **Giao dịch thanh toán:** lần gia sư thực hiện thanh toán qua cổng thanh toán.
- **Kết quả thanh toán:** thông tin do cổng thanh toán trả về, dùng để xác định giao dịch thành công hay không.
- **Đối soát:** quá trình admin kiểm tra một giao dịch PayOS đã thanh toán nhưng hệ thống chưa tự liên kết được với yêu cầu thanh toán nào, sau đó liên kết giao dịch đó với đúng yêu cầu thanh toán nếu đủ căn cứ (đặc biệt là số tiền và thông tin người thanh toán). Không dùng đối soát cho giao dịch đã xác định rõ là thất bại hoặc chưa thanh toán.
- **Minh chứng thanh toán:** ảnh, tệp hoặc thông tin do gia sư tự nộp để chứng minh đã chuyển tiền; trong quy trình mới không còn là điều kiện để xác nhận thanh toán.

## 5. Trạng thái dự kiến

- **Chưa thanh toán:** chưa có giao dịch thành công được ghi nhận.
- **Đang xử lý:** giao dịch đã được khởi tạo hoặc đang chờ kết quả cuối cùng.
- **Đã thanh toán:** hệ thống đã xác minh kết quả thành công hợp lệ.
- **Thanh toán thất bại:** giao dịch kết thúc không thành công.
- **Đã huỷ/hết hạn:** giao dịch không còn hiệu lực trước khi thanh toán thành công.
- **Cần đối soát:** PayOS xác nhận giao dịch đã thanh toán, nhưng hệ thống chưa xác định được giao dịch đó thuộc về yêu cầu thanh toán nào (ví dụ gia sư ghi sai nội dung chuyển khoản). Đây là trạng thái của giao dịch PayOS chưa được liên kết, không phải trạng thái thay thế cho yêu cầu thanh toán.

Các trạng thái trên là dự kiến để tiếp tục thảo luận; chưa được xem là quyết định nghiệp vụ cuối cùng.

## 6. Quyết định đã chốt

- **Cổng thanh toán: PayOS** (chốt: người dùng, 14/06/2026). Kết quả thanh toán được ghi nhận từ thông báo của PayOS, không cần minh chứng thủ công.
- **Phương thức thanh toán: mã QR qua PayOS** (chốt: người dùng, 14/06/2026). Gia sư quét mã QR để thực hiện thanh toán; không hỗ trợ các phương thức khác trong phạm vi ban đầu.
- **Giao dịch mồ côi chỉ được xử lý khi gia sư liên hệ:** admin không có thời hạn tự động xử lý hoặc tự động tìm kiếm/gắn giao dịch. Nếu người chuyển tiền không liên hệ, giao dịch vẫn được giữ trong danh sách giao dịch mồ côi (chốt: người dùng, 14/06/2026).
- **Căn cứ để admin gắn giao dịch mồ côi:** admin có thể đối chiếu thủ công số tài khoản người gửi, số tiền và thời gian giao dịch với yêu cầu thanh toán do gia sư cung cấp (chốt: người dùng, 14/06/2026).
- **Tái sử dụng mã QR đang chờ:** khi gia sư bấm thanh toán, hệ thống tìm giao dịch `PENDING` mới nhất của cùng khoản phí. Nếu mã còn hạn, hệ thống trả lại đúng mã QR đó và không tạo giao dịch mới. Nếu mã đã hết hạn, hệ thống chuyển giao dịch sang `EXPIRED`, ghi lịch sử rồi tạo mã mới. Không tạo song song nhiều giao dịch `PENDING` còn hiệu lực cho cùng khoản phí; không cho tạo hoặc mở QR mới khi khoản phí đã thanh toán.
- **Khi thanh toán thành công, chỉ đánh dấu khoản phí đã đóng:** khi giao dịch thanh toán thành công, hệ thống đánh dấu khoản phí (nghĩa vụ thanh toán) tương ứng đã đóng; không tự động mở khoá hay cập nhật thêm nghiệp vụ nào khác (chốt: người dùng, 14/06/2026).
- **Nguyên tắc xử lý giao dịch bất thường:** hệ thống chỉ tự động xác nhận và đóng một khoản phí khi giao dịch PayOS thành công, liên kết đúng khoản phí và số tiền đáp ứng điều kiện thanh toán. Mọi trường hợp giao dịch trùng, sai số tiền, hoàn tiền hoặc không xác định được khoản phí đều phải giữ nguyên lịch sử và do admin xử lý. Giao dịch trùng không được cấn trừ vào khoản phí khác; khoản tiền trùng phải được hoàn lại cho gia sư theo quy trình hoàn tiền của trung tâm (chốt: người dùng, 14/06/2026).

## 7. Chưa thống nhất

Không còn nội dung chưa thống nhất trong phạm vi nghiệp vụ đã thảo luận.
