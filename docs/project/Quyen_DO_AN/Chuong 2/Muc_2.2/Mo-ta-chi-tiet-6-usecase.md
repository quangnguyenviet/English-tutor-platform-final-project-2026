# UC-PA01: Đăng tin tìm gia sư

## Use Case:

UC-PA01: Đăng tin tìm gia sư.

## Actor:

Phụ huynh.

## Description:

Phụ huynh đăng tin tìm gia sư tiếng Anh cho con

## Preconditions:

- Phụ huynh đã đăng nhập.
- Phụ huynh đang ở trang **Tin của tôi**.
- Hồ sơ phụ huynh đã có số điện thoại; nếu chưa, xem A1.

## Postconditions:

- Tin mới xuất hiện trong **Tin của tôi** với trạng thái **Chờ duyệt**.
- Tin có nhân viên hỗ trợ phụ trách nếu có người đang trực; nếu không, tin nằm trong danh sách chờ phân công của trung tâm.
- Nhân viên hỗ trợ phụ trách nhận thông báo có tin mới cần duyệt.
- Gia sư chưa thấy tin; tin chỉ hiển thị sau khi trung tâm duyệt.

## Main Flow

1. Phụ huynh chọn **Đăng tin mới**.
2. Hệ thống kiểm tra hồ sơ đã có số điện thoại, mở form đăng tin.
3. Phụ huynh chọn khối lớp, nhập mục tiêu học, số buổi mỗi tuần, thời lượng mỗi buổi, học phí dự kiến và hình thức học, địa điểm học và ấn nút gửi tin
4. Hệ thống kiểm tra các trường thông tin bắt buộc,lưu tin ở trạng thái chờ duyệt, phân công nhân viên hỗ trợ đang trực, gửi thông báo cho phụ huynh.
## Alternative Flow

2a. hệ thống kiểm tra phụ huynh ko có số điện thoại.
	2a1. Hệ thống kiểm tra phụ huynh chưa cập nhật số điện thoại, mở form yêu cầu phụ huynh cập nhật.
	2a2. Phụ huynh nhập số điện thoại vào form và ấn xác nhận
	2a3. Hệ thống kiểm tra số điện thoại hợp lệ và chưa thuộc hồ sơ khác, lưu hồ sơ rồi mở lại form đăng tin.
	2a4. Phụ huynh tiếp tục từ bước 3 của Main Flow.
## Exception

4a. Thiếu thông tin bắt buộc
	4a1. Hệ thống báo thiếu ở các trường bắt buộc hiện thông báo và mở lại form yêu cầu phụ huynh điền đầy đủ
	4a2. Phụ huynh bổ sung và gửi lại.

4b. Mất kết nối khi gửi tin
	4b1. Hệ thống báo chưa gửi được tin và giữ nguyên dữ liệu đã nhập.
	4b2. Phụ huynh thử gửi lại.

---

# UC-T01: Ứng tuyển lớp

## Use Case:

UC-T01: Ứng tuyển lớp.

## Actor:

Gia sư.

## Description:

Gia sư ứng tuyển vào lớp cần gia sư.

## Preconditions:

- Gia sư đã đăng nhập và hồ sơ đang ở trạng thái hoạt động.
- Gia sư đang bật **Đang mở nhận lớp**.
- Lớp đang nhận ứng tuyển và gia sư chưa ứng tuyển lớp đó.

## Postconditions:

- Đơn ứng tuyển **Chờ duyệt** được ghi nhận kèm lớp, gia sư và lời nhắn.
- Gia sư thấy nhãn **Đã ứng tuyển** và đơn trong **Đơn ứng tuyển của tôi**.
- Phụ huynh và nhân viên hỗ trợ phụ trách nhận thông báo có ứng viên mới.
- Trạng thái lớp không thay đổi.

## Main Flow

1. Gia sư mở **Bảng tin lớp cần gia sư**.
2. Hệ thống hiển thị danh sách lớp đang tuyển, không kèm số điện thoại và địa chỉ chi tiết của phụ huynh.
3. Gia sư lọc hoặc tìm lớp theo từ khóa, hình thức học, khối lớp rồi mở chi tiết một lớp.
4. Hệ thống hiển thị yêu cầu lớp, lịch mong muốn, số buổi, học phí, hình thức học và khu vực chung.
5. Gia sư chọn **Ứng tuyển nhận lớp**, nhập lời nhắn (không bắt buộc) và chọn **Xác nhận gửi đơn**.
6. Hệ thống kiểm tra hồ sơ gia sư, trạng thái nhận lớp, trạng thái lớp và đơn ứng tuyển; ghi nhận đơn **Chờ duyệt**, thông báo cho phụ huynh và nhân viên hỗ trợ, hiển thị xác nhận và cập nhật **Đơn ứng tuyển của tôi**.

## Alternative Flow

## Exception

6a. Hồ sơ gia sư chưa được duyệt hoạt động
	6a1. Hệ thống không cho ứng tuyển và hướng dẫn gia sư hoàn tất hồ sơ.
	6a2. Gia sư quay lại sau khi hồ sơ được duyệt.

6b. Mất kết nối khi gửi đơn
	6b1. Hệ thống báo gửi đơn thất bại và giữ lại lời nhắn đã nhập.
	6b2. Gia sư thử gửi lại.

---

# UC-T02: Soạn hợp đồng lớp học

## Use Case:

UC-T02: Soạn hợp đồng lớp học.

## Actor:

Gia sư.

## Description:

Gia sư soạn hợp đồng lớp học trong cuộc trò chuyện sau khi đã trao đổi với phụ huynh,

## Preconditions:

- Gia sư đã đăng nhập và hồ sơ đang ở trạng thái hoạt động.
- Phòng trò chuyện giữa gia sư và phụ huynh đang mở, còn cho phép gửi tin và hai bên đã trò chuyện hai chiều.
- Học sinh chưa có lớp dạy thử hoặc đang học với chính gia sư này.
- Chưa có hợp đồng đang chờ ký cho cùng học sinh trong phòng.

## Postconditions:

- Hợp đồng **Chờ xác nhận** được tạo với số thứ tự tăng dần, nội dung cố định và hạn xác nhận 7 ngày.
- Thẻ hợp đồng xuất hiện trong cuộc trò chuyện và trang **Hợp đồng của tôi** của phụ huynh.
- Phụ huynh nhận thông báo có hợp đồng mới.

## Main Flow

1. Gia sư chọn **Soạn hợp đồng** trong cuộc trò chuyện.
2. Hệ thống mở form soạn hợp đồng cho gia sư.
3. Gia sư chọn nhập thông tin học sinh, khối lớp, mục tiêu, học phí, lịch học, hình thức học và ấn nút xem trước hợp đồng
4. Hệ thống kiểm tra các trường bắt buộc, hiển thị bản xem trước hợp đồng gồm học sinh, loại lớp, học phí, lịch học, buổi học thử, hình thức và ghi chú.
5. Gia sư chọn **Xác nhận gửi hợp đồng**.
6. Hệ thống lưu hợp đồng **Chờ xác nhận**, gửi hợp đồng và thông báo cho phụ huynh.

## Alternative Flow

5a. Gia sư chỉnh sửa lại hợp đồng trước khi gửi
	5a1. Gia sư chọn **Chỉnh sửa** trên bản xem trước.
	5a2. Hệ thống quay lại form và giữ nguyên dữ liệu đã nhập.
	5a3. Gia sư sửa nội dung rồi xem trước lại.
## Exception

1a. Hai bên chưa trò chuyện đủ hai chiều
	1a1. Hệ thống không cho tạo hợp đồng và hướng dẫn gia sư trao đổi với phụ huynh trước.
	1a2. Gia sư nhắn tin cho phụ huynh rồi soạn lại hợp đồng.

4a. Hệ thống kiểm tra thấy gia sư nhập thiếu thông tin
	4a1. Hệ thống kiểm tra thấy thiếu các trường bắt buộc và yêu cầu gia sư nhập.
	4a2. Gia sư điền tiếp nội dung còn thiếu và ấn nút xem trước hợp đồng

4b. Thông tin hợp đồng không hợp lệ
	4b1. Hệ thống báo lỗi khi thiếu học sinh, học phí dưới 10.000 đồng, ngày bắt đầu ở quá khứ, thứ bị chọn trùng hoặc giờ kết thúc không sau giờ bắt đầu.
	4b2. Gia sư sửa thông tin và gửi lại.

4c. Khung giờ trùng lịch
	4c1. Hệ thống báo khung giờ học hoặc buổi dạy thử trùng lịch hiện có của gia sư hoặc của học sinh.
	4c2. Gia sư chọn khung giờ khác.

---

# UC-PA02: Phản hồi hợp đồng lớp học

## Use Case:

UC-PA02: Phản hồi hợp đồng lớp học.

## Actor:

Phụ huynh.

## Description:

Phụ huynh xem và phản hồi hợp đồng gia sư gửi.

## Preconditions:

- Phụ huynh đã đăng nhập và là bên nhận hợp đồng.
- Hợp đồng đang ở trạng thái **Chờ ký** và chưa quá hạn 7 ngày.
## Postconditions:

- Nếu xác nhận: hợp đồng chuyển **Đã xác nhận**; lớp dạy thử được tạo kèm lịch học, buổi học thử, học phí và tỷ lệ phí; khoản phí nhận lớp được ghi nhận; học sinh được dùng lại hồ sơ nếu đã có hoặc được tạo tài khoản mới nếu chưa có; số điện thoại phụ huynh được mở cho gia sư.
- Nếu lớp được tạo từ tin đăng: tin chuyển **Đã có lớp**, đơn của gia sư được chọn chuyển **Được chọn**, các đơn còn chờ bị từ chối và các hợp đồng đang chờ khác của tin hết hiệu lực.
- Nếu từ chối: hợp đồng chuyển **Đã từ chối**, không tạo lớp và số điện thoại vẫn ẩn.
## Main Flow

1. Phụ huynh mở **Hợp đồng của tôi** và chọn hợp đồng **Chờ xác nhận**, hoặc mở thẻ hợp đồng trong cuộc trò chuyện.
2. Hệ thống hiển thị nội dung hợp đồng và kiểm tra hợp đồng còn hiệu lực, gia sư còn hoạt động, phụ huynh chưa phản hồi.
3. Phụ huynh chọn xác nhận.
4. Hệ thống xác nhận, lưu và tạo lớp dạy thử kèm lịch học và khoản phí nhận lớp, chuyển hợp đồng sang **Đã xác nhận**, đóng tin đăng, mở số điện thoại phụ huynh và thông báo cho các bên.
## Alternative Flow

3a. Phụ huynh từ chối hợp đồng
	3a1. Phụ huynh chọn **Từ chối**, nhập lý do (không bắt buộc) và xác nhận.
	3a2. Hệ thống chuyển hợp đồng sang **Đã từ chối**, ghi lý do, gửi tin hệ thống vào cuộc trò chuyện và thông báo cho gia sư.
	3a3. Gia sư và phụ huynh tiếp tục trao đổi; số điện thoại vẫn ẩn và phụ huynh có thể nhận hợp đồng mới từ gia sư.

## Exception

4a. Hợp đồng không còn chờ xác nhận
	4a1. Hệ thống báo hợp đồng đã quá hạn.
	4a2. Phụ huynh chỉ xem được nội dung và trạng thái hợp đồng.

4b. Mất kết nối khi phản hồi
	4b1. Hệ thống không ghi nhận phản hồi và giữ nguyên trạng thái hợp đồng.
	4b2. Phụ huynh thử lại.

# UC-T03: Thanh toán phí nhận lớp

## Use Case:

Gia sư xem và thanh toán khoản phí nhận lớp qua mã QR do PayOS sinh ra.

## Actor:

Gia sư (tác nhân chính)

## Description:

Mỗi lớp gia sư nhận dạy phát sinh một khoản phí nhận lớp cho trung tâm. Gia sư xem danh sách khoản phí của mình, mở mã QR PayOS và chuyển khoản. Khi PayOS báo giao dịch thành công và đủ số tiền, hệ thống tự động đóng khoản phí

Số tiền phí = Tỷ lệ phí (%) × Số buổi/tuần × 4 tuần × Học phí/buổi, làm tròn đến nghìn đồng. Khoản phí **chỉ được hệ thống tạo khi gia sư báo dạy thử thành công và lớp chuyển từ `TRIAL` sang `ACTIVE`** (tính theo số buổi/tuần thực tế đã chốt) — trong lúc lớp còn `TRIAL`, gia sư chưa có khoản phí nào để thanh toán, tránh thu tiền cho một lớp chưa chắc giữ được.

## Preconditions:

- Gia sư đã đăng nhập và tài khoản đang hoạt động.
- Gia sư có ít nhất một khoản phí nhận lớp ở trạng thái **Chưa thanh toán** (`UNPAID`).
- Khoản phí đã có số tiền cụ thể (lớp đã đủ thông tin học phí/buổi và số buổi/tuần).

## Postconditions:

- Thanh toán đủ số tiền: giao dịch PayOS chuyển `PAID`, khoản phí chuyển **Đã đóng** (`PAID`), lưu thời điểm thanh toán và giao dịch đã thanh toán.
- Chưa thanh toán xong: khoản phí vẫn ở **Chưa thanh toán** (`UNPAID`); mã QR còn hạn được dùng lại cho lần thử tiếp theo.
- Lịch sử sự kiện của từng giao dịch (tạo QR, nhận webhook, đổi trạng thái) được ghi lại đầy đủ, không xóa.

## Main Flow

1. Gia sư mở Cổng Gia sư và chọn mục **Phí nhận lớp**.
2. Hệ thống hiển thị thẻ thống kê và 2 tab **Chưa thanh toán** và **Đã đóng**, mỗi khoản phí gồm lớp, số tiền phải nộp và trạng thái.
3. Gia sư chọn một khoản phí để xem **Chi tiết khoản phí**: số tiền phải nộp, tỷ lệ phí, học phí mỗi buổi, trạng thái, ngày tạo, thông tin lớp (học viên, phụ huynh, hình thức dạy, lịch học) và bảng **Lịch sử giao dịch**.
4. Gia sư chọn **Mở mã QR thanh toán**; hệ thống mở hộp thoại **Thanh toán bằng QR PayOS** và tự gọi PayOS ngay khi mở.
5. Hệ thống tạo giao dịch mới với PayOS và hiển thị mã QR, mã giao dịch, số tiền, thời điểm hết hạn, số tài khoản/nội dung chuyển khoản (để chuyển tay khi không quét được) và nút mở trang thanh toán PayOS. Giao dịch này ở trạng thái `PENDING`; khoản phí vẫn giữ nguyên **Chưa thanh toán**.
6. Gia sư mở ứng dụng ngân hàng, quét mã QR và chuyển khoản đúng số tiền, đúng nội dung chuyển khoản.
7. PayOS gửi webhook báo kết quả giao dịch tới hệ thống. Hệ thống kiểm tra chữ ký, chống xử lý trùng (idempotency key) và đối chiếu số tiền nhận được với số tiền khoản phí.
8. Số tiền nhận đủ: hệ thống chuyển giao dịch sang `PAID`, chuyển khoản phí sang **Đã đóng** (`PAID`), lưu thời điểm và giao dịch đã thanh toán. Hộp thoại đang mở tự làm mới trạng thái mỗi 15 giây (hoặc Gia sư bấm **Làm mới**) nên thấy kết quả mà không cần tải lại trang.

## Alternative Flow

 4a. Đang có mã QR còn hạn và đúng số tiền
	4a1. Gia sư chọn **Mở mã QR thanh toán** khi đã có một giao dịch `PENDING` chưa hết hạn với đúng số tiền hiện tại của khoản phí.
	4a2.. Hệ thống trả lại đúng mã QR của giao dịch đang chờ, không tạo giao dịch PayOS mới (mỗi khoản phí chỉ có một giao dịch `PENDING` hiệu lực).
	Quay về bước 6 của luồng chính (Gia sư quét mã QR đã có để chuyển khoản).

4b. Mã QR cũ đã hết hạn hoặc số tiền khoản phí đã thay đổi
	4b1. Giao dịch `PENDING` cũ đã hết hạn, hoặc số tiền của giao dịch đang chờ không còn khớp số tiền hiện tại của khoản phí.
	4b2. Hệ thống chuyển giao dịch cũ sang `EXPIRED`, ghi lại sự kiện lịch sử.
	4.b3 Hệ thống tạo giao dịch PayOS mới với số tiền hiện tại.
	Quay về bước 5 của luồng chính (hiển thị mã QR mới).
## Exception

5a. Cổng PayOS chưa được cấu hình hoặc lỗi kết nối
	5a1. Hệ thống không thể tạo mã QR, thông báo **"Thanh toán PayOS hiện chưa được cấu hình"** (chưa cấu hình) hoặc **"Không thể tạo mã QR PayOS, vui lòng thử lại"** (lỗi kết nối tới PayOS).
	5a2. Gia sư chọn **Thử lại** trong hộp thoại sau ít phút.
	Quay về bước 4 của luồng chính.

# UC-T04: Quản lý quizz

## Use Case:

Gia sư soạn và giao quiz cho học sinh.

## Actor:

Gia sư (tác nhân chính).

## Description:

Gia sư tạo một bài quiz trắc nghiệm gắn với bài giảng của lớp, có thể tự nhập câu hỏi, nhập bộ câu hỏi từ tệp JSON hoặc nhờ Trợ lý AI đề xuất nội dung. Gia sư kiểm tra, chỉnh sửa và lưu quiz; khi hoàn tất, gia sư giao quiz cho học sinh để học sinh nhận và làm bài.

## Preconditions:

- Gia sư đã đăng nhập và tài khoản đang hoạt động.
- Gia sư đang phụ trách lớp học có học sinh.
- Lớp học có bài giảng để gắn quiz.
- Gia sư có quyền quản lý bài giảng và quiz của lớp.
- Nếu sử dụng Trợ lý AI, hệ thống có thể truy cập dịch vụ AI.

## Postconditions:

- Quiz được gắn với bài giảng của lớp và có ít nhất một câu hỏi hợp lệ.
- Quiz được lưu ở trạng thái **Bản nháp** nếu gia sư chưa giao.
- Quiz chuyển sang trạng thái **Đã giao** khi gia sư xác nhận giao bài.
- Học sinh nhận được thông báo có bài quiz mới.

## Main Flow

1. Gia sư mở một bài giảng thuộc lớp đang phụ trách và chọn **Soạn Quiz**.
2. Hệ thống hiển thị màn hình soạn quiz gồm tiêu đề, danh sách câu hỏi và khu vực xem trước nội dung.
3. Gia sư nhập tiêu đề quiz và tạo câu hỏi trắc nghiệm với bốn phương án A, B, C, D.
4. Gia sư chọn đáp án đúng; có thể bổ sung lời giải thích, trình độ CEFR và kỹ năng liên quan cho từng câu.
5. Gia sư kiểm tra, sắp xếp và chỉnh sửa các câu hỏi trên màn hình soạn quiz.
6. Gia sư có thể sử dụng Trợ lý AI để yêu cầu tạo câu hỏi mới hoặc chỉnh sửa câu hỏi theo chủ đề, trình độ và kỹ năng của học sinh.
7. Hệ thống hiển thị nội dung AI đề xuất để gia sư xem xét; gia sư tự quyết định giữ, sửa hoặc loại bỏ nội dung trước khi lưu.
8. Gia sư chọn **Lưu nháp** nếu muốn hoàn thiện quiz sau. Hệ thống lưu quiz ở trạng thái **Bản nháp**.
9. Khi quiz đã đủ nội dung, gia sư chọn **Giao bài**.
10. Hệ thống kiểm tra tiêu đề, số lượng câu hỏi, nội dung câu hỏi, bốn phương án và đáp án đúng.
11. Hệ thống hiển thị thông tin xác nhận để gia sư kiểm tra lại quiz và học sinh nhận bài.
12. Gia sư xác nhận giao bài. Hệ thống chuyển quiz sang trạng thái **Đã giao**, gửi thông báo cho học sinh và hiển thị kết quả giao bài thành công.

## Alternative Flow

5a. Lưu quiz để hoàn thiện sau
	5a1. Gia sư chọn **Lưu nháp** thay vì **Giao bài**.
	5a2. Hệ thống lưu nội dung hiện tại ở trạng thái **Bản nháp**.
	5a3. Gia sư có thể mở lại quiz, bổ sung hoặc chỉnh sửa câu hỏi rồi giao bài sau.
	Quay về bước 5 của luồng chính (Gia sư tiếp tục kiểm tra, chỉnh sửa câu hỏi) khi mở lại quiz; từ đó có thể tiếp tục đến bước 9–12.

3a. Nhập câu hỏi từ JSON
	3a1. Gia sư chọn **Nhập từ JSON** trên màn hình soạn quiz.
	3a2. Gia sư dán nội dung JSON hoặc chọn tệp JSON/TXT từ máy tính.
	3a3. Hệ thống kiểm tra cấu trúc, các trường bắt buộc và các câu hỏi hợp lệ.
	3a4. Gia sư chọn thêm câu hỏi vào cuối hoặc thay thế các câu hiện có, sau đó kiểm tra lại trước khi lưu hoặc giao.
	Quay về: bước 5 của luồng chính (Gia sư kiểm tra, sắp xếp và chỉnh sửa các câu hỏi vừa nhập), tiếp tục đến bước 8 hoặc 9.
## Exception

6a. Trợ lý AI không phản hồi hoặc mất kết nối
	6a1. Gia sư gửi yêu cầu tạo hoặc chỉnh sửa câu hỏi cho Trợ lý AI.
	6a2. Nếu AI không phản hồi, hệ thống thông báo lỗi và cho phép gia sư chọn **Thử lại**.
	6a3. Các câu hỏi đã có trên màn hình soạn quiz không bị mất; gia sư có thể tiếp tục soạn thủ công.
	Quay về bước 5 của luồng chính (Gia sư tiếp tục soạn thủ công) hoặc thử lại bước 6.

3b. Dữ liệu nhập từ JSON không hợp lệ
	3b1. Hệ thống phát hiện tệp không đúng định dạng, JSON không hợp lệ hoặc câu hỏi thiếu trường bắt buộc.
	3b2. Hệ thống thông báo phần dữ liệu lỗi và chỉ cho phép nhập các câu hợp lệ, nếu có.
	3b3. Gia sư chọn tệp khác hoặc sửa nội dung rồi thực hiện lại thao tác nhập.
	Quay về bước 2 của luồng A2 (Gia sư chọn lại tệp hoặc nội dung JSON), sau đó tiếp tục bước 3 của A2.

