# UC-01: Đăng tin tìm gia sư và duyệt tin

## Use Case:

UC-01: Đăng tin tìm gia sư và duyệt tin.

## Actor:

Phụ huynh, nhân viên hỗ trợ hoặc quản trị viên.

## Description:

Phụ huynh đăng tin tìm gia sư tiếng Anh cho con. Trung tâm kiểm tra và đăng tin để gia sư xem và ứng tuyển.

## Preconditions:

- Phụ huynh đã đăng nhập bằng Google hoặc số điện thoại.
- Phụ huynh đang ở trang **Tin của tôi**.
- Nhân viên hỗ trợ hoặc quản trị viên đã đăng nhập để duyệt tin.

## Postconditions:

- Tin xuất hiện trong **Tin của tôi** của phụ huynh.
- Tin có một nhân viên hỗ trợ phụ trách; chỉ người này và quản trị viên được thao tác trên tin.
- Tin được duyệt có trạng thái **Đang nhận ứng tuyển** và gia sư xem được.
- Phụ huynh nhận thông báo lớp đã được duyệt.

## Main Flow

1. Phụ huynh chọn **Đăng tin mới**.
2. Hệ thống kiểm tra phụ huynh đã có số điện thoại và hiển thị form nhập gồm 4 bước.
3. Phụ huynh nhập lần lượt: thông tin con (họ tên, khối lớp, mục đích học), yêu cầu gia sư (số buổi mỗi tuần), lớp học (hình thức, học phí mỗi buổi) và địa điểm (tỉnh/thành, phường/xã, địa chỉ), sau đó chọn **Gửi tin**.
4. Hệ thống kiểm tra thông tin, lưu tin ở trạng thái **Chờ duyệt**, phân công một nhân viên hỗ trợ phụ trách và thông báo cho nhân viên hỗ trợ đó.
5. Nhân viên hỗ trợ phụ trách mở tin ở mục **Chờ xử lý** và chọn **Đăng lớp**.
6. Hệ thống hiển thị form thông tin của tin để kiểm tra.
7. Nhân viên hỗ trợ bổ sung hoặc chỉnh sửa thông tin và chọn **Lưu và đăng lớp**.
8. Hệ thống kiểm tra thông tin bắt buộc, chuyển tin sang **Đang nhận ứng tuyển** và thông báo cho phụ huynh.

## Alternative Flow

**A1. Phụ huynh chưa có số điện thoại**

1. Hệ thống hiển thị yêu cầu cập nhật số điện thoại ngay trong cửa sổ đang mở.
2. Phụ huynh nhập và lưu số điện thoại.
3. Hệ thống hiển thị form đăng tin để tiếp tục.

**A2. Phụ huynh đã có hồ sơ con**

1. Phụ huynh chọn con trong danh sách ở bước đầu.
2. Hệ thống lấy họ tên và khối lớp theo hồ sơ.

**A3. Trung tâm không duyệt tin**

1. Nhân viên hỗ trợ chọn **Hủy lớp**, nhập lý do và xác nhận.
2. Hệ thống chuyển tin sang **Đã hủy**; phụ huynh xem được lý do trong **Tin của tôi**.

**A4. Phụ huynh hủy, đóng hoặc xóa tin**

1. Phụ huynh chọn **Hủy tin** (đang chờ duyệt), **Đóng tin** (đang nhận ứng tuyển) hoặc **Xóa tin** (chờ duyệt hoặc đã hủy).
2. Hệ thống yêu cầu xác nhận.
3. Phụ huynh xác nhận.
4. Hệ thống đóng hoặc xóa tin khỏi danh sách và thông báo cho gia sư đang chờ kết quả, nếu có.

**A5. Nhân viên hỗ trợ không phụ trách xem tin**

1. Nhân viên hỗ trợ không phụ trách mở tin đã đăng.
2. Hệ thống chỉ cho xem, không cho thao tác và không hiển thị đoạn chat. Tin chờ duyệt không hiển thị với người này.

**A6. Đổi nhân viên hỗ trợ phụ trách tin**

1. Quản trị viên chọn **Đổi nhân viên hỗ trợ** trên tin và chọn người mới.
2. Hệ thống chuyển tin và mọi đoạn chat của tin cho người mới.

## Exception

**E1. Thông tin thiếu hoặc không hợp lệ**

1. Hệ thống báo lỗi ngay tại bước đang nhập, ví dụ học phí dưới 10.000₫ hoặc học tại nhà chưa có địa chỉ.
2. Phụ huynh sửa và tiếp tục.

**E2. Mục đích học hoặc mô tả có thông tin liên hệ**

1. Hệ thống không nhận tin nếu có số điện thoại, email hoặc liên kết mạng xã hội.
2. Phụ huynh xóa thông tin đó và gửi lại.

**E3. Tin chưa đủ thông tin để đăng**

1. Hệ thống không đăng tin khi thiếu học sinh, yêu cầu lớp, hình thức học hoặc học phí.
2. Nhân viên hỗ trợ bổ sung rồi đăng lại.

---

# UC-02: Ứng tuyển và chọn gia sư

## Use Case:

UC-02: Ứng tuyển và chọn gia sư.

## Actor:

Gia sư, phụ huynh, nhân viên hỗ trợ hoặc quản trị viên.

## Description:

Gia sư ứng tuyển vào tin đang tuyển. Phụ huynh xem ứng viên, chọn gia sư quan tâm và bắt đầu trò chuyện.

## Preconditions:

- Tin đang nhận ứng tuyển và đã có nhân viên hỗ trợ phụ trách.
- Gia sư đã đăng nhập, hồ sơ đang hoạt động.
- Gia sư đang bật **Đang mở nhận lớp**.
- Phụ huynh là chủ của tin.

## Postconditions:

- Đơn ứng tuyển được ghi nhận.
- Cuộc trò chuyện giữa phụ huynh và gia sư được chọn đã mở.
- Nhân viên hỗ trợ phụ trách tin được gán vào cuộc trò chuyện.

## Main Flow

1. Gia sư mở danh sách lớp đang tuyển và chọn một lớp.
2. Hệ thống hiển thị chi tiết lớp.
3. Gia sư chọn **Ứng tuyển nhận lớp**, nhập lời nhắn (không bắt buộc) và chọn **Xác nhận gửi đơn**.
4. Hệ thống ghi nhận đơn ở trạng thái **Chờ duyệt** và thông báo cho phụ huynh và nhân viên hỗ trợ phụ trách.
5. Phụ huynh mở tin của mình và chọn **Xem ứng viên**.
6. Hệ thống hiển thị danh sách ứng viên kèm hồ sơ và lời nhắn.
7. Phụ huynh chọn một gia sư và chọn **Nhắn tin**.
8. Hệ thống mở cuộc trò chuyện và gán nhân viên hỗ trợ phụ trách tin vào đó.

## Alternative Flow

**A1. Gia sư hủy đơn ứng tuyển**

1. Gia sư chọn **Hủy đơn ứng tuyển** khi tin chưa chọn gia sư và xác nhận.
2. Hệ thống gỡ gia sư khỏi danh sách ứng viên.

**A2. Trung tâm chọn gia sư**

1. Nhân viên hỗ trợ phụ trách chọn **Danh sách ứng tuyển** của tin.
2. Hệ thống hiển thị các gia sư đã ứng tuyển.
3. Nhân viên hỗ trợ chọn **Chọn gia sư** và xác nhận.
4. Hệ thống tạo lớp học thử, tạo tài khoản học sinh nếu chưa có và thông báo cho các gia sư.

## Exception

**E1. Tin không còn nhận ứng tuyển**

1. Hệ thống báo tin không còn mở và không ghi nhận đơn.

**E2. Gia sư không đủ điều kiện**

1. Hệ thống không cho ứng tuyển và hướng dẫn gia sư hoàn tất hồ sơ hoặc bật nhận lớp.

**E3. Gia sư đã ứng tuyển, bị từ chối hoặc đã bị loại**

1. Hệ thống không cho ứng tuyển lại và thông báo lý do.

**E4. Chưa có ứng viên**

1. Hệ thống báo cho phụ huynh chưa có gia sư ứng tuyển và sẽ thông báo khi có.

---

# UC-03: Nhắn tin và đề xuất lớp học

## Use Case:

UC-03: Nhắn tin và đề xuất lớp học.

## Actor:

Phụ huynh, gia sư, nhân viên hỗ trợ hoặc quản trị viên.

## Description:

Phụ huynh trò chuyện với gia sư đã ứng tuyển vào tin của mình, có nhân viên hỗ trợ phụ trách tin theo dõi. Gia sư gửi đề xuất lớp học. Khi phụ huynh đồng ý, lớp học thử được tạo.

## Preconditions:

- Phụ huynh đã đăng nhập và là chủ của tin.
- Gia sư đã ứng tuyển vào tin, hồ sơ đang hoạt động.
- Tin đang nhận ứng tuyển và đã có nhân viên hỗ trợ phụ trách.

## Postconditions:

- Nội dung trao đổi được lưu trong cuộc trò chuyện.
- Lớp học thử được tạo kèm lịch học theo đề xuất.
- Gia sư xem được số điện thoại của phụ huynh.
- Khoản phí nhận lớp của gia sư được ghi nhận.
- Tin chuyển sang **Đã có lớp**.

## Main Flow

1. Phụ huynh chọn **Nhắn tin** với một ứng viên của tin.
2. Hệ thống kiểm tra số điện thoại, mở cuộc trò chuyện, gán nhân viên hỗ trợ phụ trách tin vào đó và hiển thị **Lưu ý trước khi trò chuyện**.
3. Phụ huynh chọn **Tôi đã hiểu và đồng ý**.
4. Hệ thống hiển thị khung trò chuyện.
5. Phụ huynh và gia sư nhắn tin trao đổi về nhu cầu, học phí và lịch học.
6. Hệ thống kiểm tra nội dung và chuyển tin nhắn cho bên còn lại.
7. Gia sư chọn **Tạo đề xuất**, nhập học sinh, loại lớp, học phí, lịch học, ngày bắt đầu, hình thức dạy và chọn **Gửi đề xuất**.
8. Hệ thống kiểm tra lịch, tính buổi học thử, hiển thị đề xuất trong cuộc trò chuyện và thông báo cho phụ huynh.
9. Phụ huynh xem đề xuất và chọn **Đồng ý**.
10. Hệ thống tạo lớp học thử và tạo tài khoản học sinh nếu là học sinh mới.
11. Hệ thống mở số điện thoại của phụ huynh cho gia sư và thông báo cho hai bên.

## Alternative Flow

**A1. Phụ huynh từ chối đề xuất**

1. Phụ huynh chọn **Từ chối**, nhập lý do (không bắt buộc) và xác nhận.
2. Hệ thống báo cho gia sư; hai bên tiếp tục trao đổi và có thể có đề xuất mới.

**A2. Gia sư rút đề xuất**

1. Gia sư chọn **Rút đề xuất**, nhập lý do từ 5 ký tự và xác nhận.
2. Hệ thống hủy đề xuất và ghi lý do vào cuộc trò chuyện.

**A3. Đề xuất hết hiệu lực**

1. Đề xuất quá 7 ngày chưa được phản hồi, cuộc trò chuyện bị khóa hoặc tin đã chọn gia sư khác.
2. Hệ thống đánh dấu đề xuất hết hiệu lực.

**A4. Trung tâm hỗ trợ và kiểm soát cuộc trò chuyện**

1. Nhân viên hỗ trợ phụ trách tin hoặc quản trị viên mở cuộc trò chuyện và nhắn cho cả hai hoặc riêng một bên.
2. Hệ thống hiển thị tin cho đúng người nhận; phụ huynh hoặc gia sư có thể **Trả lời riêng nhân viên hỗ trợ**.
3. Khi cần, người phụ trách chọn **Vô hiệu đoạn chat** và nhập lý do.
4. Hệ thống không cho hai bên mở đoạn chat cho đến khi được mở lại.

**A5. Đổi nhân viên hỗ trợ của một đoạn chat**

1. Quản trị viên chọn **Đổi nhân viên hỗ trợ** trong đoạn chat.
2. Hệ thống chỉ đổi người phụ trách đoạn chat đó; người phụ trách tin giữ nguyên.

**A6. Chat trực tiếp từ hồ sơ gia sư**

1. Phụ huynh chọn **Nhắn tin** trên hồ sơ một gia sư.
2. Hệ thống mở đoạn chat không gắn với tin và phân công một nhân viên hỗ trợ; các bước trao đổi và đề xuất như Main Flow.

## Exception

**E1. Tin nhắn có thông tin liên hệ**

1. Hệ thống đánh dấu tin bị chặn, không cho bên còn lại xem và cảnh báo người gửi.
2. Người phụ trách của trung tâm vẫn xem được để kiểm duyệt.

**E2. Chưa thể tạo đề xuất**

1. Hệ thống không nhận đề xuất khi hai bên chưa trò chuyện, học sinh đã có đề xuất đang chờ hoặc đang học với gia sư này, hoặc lịch bị trùng.
2. Gia sư điều chỉnh rồi gửi lại.

**E3. Lịch gia sư bị trùng khi phụ huynh đồng ý**

1. Hệ thống không tạo lớp, đánh dấu đề xuất hết hiệu lực và báo cho gia sư gửi đề xuất mới.

**E4. Không thể đồng ý đề xuất**

1. Hệ thống không cho đồng ý khi phụ huynh thiếu số điện thoại, gia sư ngừng hoạt động hoặc tin đã đóng.
2. Hệ thống thông báo lý do cho phụ huynh.


# UC-04: Gia sư Quản lý bài giảng

## Use Case:
Gia sư Quản lý bài giảng của lớp học.

## Actor:
Gia sư (tác nhân chính), học sinh và phụ huynh (tác nhân phụ xem nội dung được công khai).

## Description:
Cho phép gia sư tạo và quản lý các bài giảng gắn với lớp học. Mỗi bài giảng có tiêu đề, tài liệu học tập và có thể liên kết với quiz ôn tập; gia sư có thể công khai, ẩn, chỉnh sửa hoặc xóa bài giảng theo nhu cầu giảng dạy.

Bài giảng là nội dung học tập của lớp, không gắn cố định với một ngày hoặc khung giờ cụ thể. Việc ghi nhận nội dung đã dạy theo từng buổi được thực hiện trong nhật ký buổi học.

## Preconditions:

- Gia sư đã đăng nhập và tài khoản đang hoạt động.
- Gia sư đang phụ trách lớp học có học sinh.
- Lớp học đang ở trạng thái cho phép giảng dạy.
- Gia sư có quyền quản lý nội dung của lớp học.
- Nếu đính kèm tài liệu, tệp thuộc định dạng được hệ thống hỗ trợ.

## Postconditions:

- Bài giảng được tạo hoặc cập nhật và gắn với đúng lớp học.
- Tài liệu học tập được lưu và hiển thị trong bài giảng nếu tải lên thành công.
- Bài giảng có trạng thái **Đang công khai** hoặc **Đang ẩn** theo lựa chọn của gia sư.
- Học sinh và phụ huynh chỉ nhìn thấy bài giảng đang công khai.
- Quiz được tạo từ bài giảng nếu gia sư chọn chức năng soạn quiz.

## Main Flow

1. Gia sư mở workspace của lớp học và chọn menu **Bài giảng**.
2. Hệ thống hiển thị danh sách bài giảng của lớp theo thứ tự bài giảng mới nhất hoặc thứ tự đã được thiết lập.
3. Gia sư chọn **Tạo bài giảng**.
4. Hệ thống hiển thị biểu mẫu gồm tiêu đề bài giảng và khu vực quản lý tài liệu học tập.
5. Gia sư nhập tiêu đề bài giảng.
6. Gia sư chọn **Lưu bài giảng**.
7. Hệ thống tạo bài giảng và hiển thị trang chi tiết bài giảng.
8. Gia sư chọn **Đính kèm tài liệu**, chọn một hoặc nhiều tệp phù hợp và xác nhận tải lên.
9. Hệ thống kiểm tra tệp, lưu tài liệu và hiển thị danh sách tài liệu trong bài giảng.
10. Gia sư kiểm tra nội dung, sau đó chọn **Công khai bài giảng**.
11. Hệ thống chuyển bài giảng sang trạng thái **Đang công khai** và cho phép học sinh, phụ huynh xem bài giảng.

## Alternative Flow

### A1. Tạo bài giảng chưa công khai

1. Gia sư tạo bài giảng nhưng chưa muốn học sinh hoặc phụ huynh xem.
2. Gia sư chọn **Lưu bản nháp** hoặc giữ bài giảng ở trạng thái **Đang ẩn**.
3. Hệ thống lưu bài giảng và chỉ hiển thị bài giảng cho gia sư.
4. Khi nội dung hoàn tất, gia sư chọn **Công khai bài giảng** để chuyển sang trạng thái có thể xem.

### A2. Chỉnh sửa bài giảng

1. Gia sư chọn một bài giảng trong danh sách và nhấp **Chỉnh sửa**.
2. Gia sư thay đổi tiêu đề, thêm hoặc gỡ tài liệu học tập.
3. Gia sư chọn **Lưu thay đổi**.
4. Hệ thống cập nhật bài giảng và giữ nguyên trạng thái công khai hoặc ẩn hiện tại.

### A3. Ẩn hoặc công khai lại bài giảng

1. Gia sư mở một bài giảng đang công khai và chọn **Ẩn bài giảng**.
2. Hệ thống yêu cầu xác nhận việc ẩn nội dung.
3. Gia sư xác nhận; hệ thống không còn hiển thị bài giảng cho học sinh và phụ huynh nhưng vẫn giữ dữ liệu cho gia sư.
4. Gia sư có thể chọn **Công khai lại** để cho phép xem lại bài giảng.

### A4. Soạn quiz từ bài giảng

1. Gia sư mở chi tiết bài giảng và chọn **Soạn quiz**.
2. Hệ thống chuyển gia sư đến chức năng soạn và giao quiz.
3. Sau khi quiz được lưu, quiz hiển thị trong danh sách nội dung liên quan của bài giảng.

### A5. Xóa bài giảng

1. Gia sư chọn **Xóa bài giảng** đối với bài giảng không còn sử dụng.
2. Hệ thống hiển thị cảnh báo rằng tài liệu và nội dung quiz gắn với bài giảng cũng có thể không còn truy cập từ bài giảng.
3. Gia sư xác nhận xóa.
4. Hệ thống xóa bài giảng khỏi danh sách và không cho học sinh, phụ huynh tiếp tục truy cập bài giảng đó.

## Exception

### E1. Tiêu đề bài giảng không hợp lệ

1. Gia sư bỏ trống tiêu đề hoặc nhập nội dung không đáp ứng yêu cầu.
2. Hệ thống đánh dấu trường lỗi và thông báo **"Vui lòng nhập tiêu đề bài giảng hợp lệ."**
3. Gia sư bổ sung hoặc chỉnh sửa tiêu đề rồi thực hiện lại thao tác lưu.

### E2. Tài liệu không hợp lệ hoặc vượt giới hạn lưu trữ

1. Hệ thống phát hiện tệp không được hỗ trợ, vượt dung lượng cho phép hoặc vượt dung lượng lưu trữ của gia sư.
2. Hệ thống không lưu tệp lỗi và thông báo lý do.
3. Gia sư chọn tệp khác, giảm dung lượng hoặc giải phóng dung lượng trước khi thử lại.

### E3. Bài giảng không còn khả dụng khi thao tác

1. Hệ thống phát hiện lớp học đã kết thúc, bài giảng đã bị xóa hoặc gia sư không còn quyền quản lý lớp.
2. Hệ thống từ chối thao tác và thông báo **"Bài giảng không còn khả dụng hoặc bạn không có quyền thực hiện thao tác này."**
3. Gia sư quay lại danh sách lớp hoặc tải lại dữ liệu.

### E4. Lỗi kết nối hoặc phiên đăng nhập hết hạn

1. Hệ thống không thể tải, lưu bài giảng hoặc tải tài liệu.
2. Hệ thống thông báo thao tác chưa hoàn tất, giữ lại dữ liệu đã nhập nếu có và cho phép **Thử lại**.
3. Nếu phiên đăng nhập hết hạn, gia sư đăng nhập lại trước khi tiếp tục.


# UC-05: Gia sư Quản lý nhật ký buổi học

## Use Case:
Gia sư Quản lý nhật ký buổi học.

## Actor:
Gia sư (tác nhân chính), học sinh và phụ huynh (tác nhân phụ nhận kết quả nhật ký).

## Description:
Cho phép gia sư tạo, xem, cập nhật và xóa nhật ký cho từng buổi học của học sinh. Gia sư có thể bắt đầu từ menu **Nhật ký buổi học** trong workspace của học sinh hoặc chọn trực tiếp một chip buổi học trên lịch; khi đi từ lịch, hệ thống tự điền ngày và khung giờ để gia sư chỉ cần bổ sung nội dung giảng dạy và dặn dò.

Sau khi lưu, nhật ký được gắn với đúng lớp, học sinh và buổi học, đồng thời được cung cấp cho học sinh và phụ huynh theo quyền truy cập.

## Preconditions:

- Gia sư đã đăng nhập và tài khoản đang hoạt động.
- Gia sư đang phụ trách học sinh và lớp học tương ứng.
- Lớp học có workspace của học sinh để gia sư truy cập.
- Nếu tạo từ lịch, buổi học được chọn thuộc lịch của lớp và có ngày, giờ hợp lệ.
- Gia sư có quyền quản lý nhật ký của lớp học.

## Postconditions:

- Nhật ký được lưu gắn với đúng học sinh, lớp học và buổi học.
- Nhật ký hiển thị trong menu **Nhật ký buổi học** của workspace học sinh.
- Học sinh và phụ huynh có thể xem nội dung nhật ký theo quyền được cấp.
- Nếu là cập nhật hoặc xóa, nội dung hiển thị được đồng bộ theo kết quả thao tác.

## Main Flow

1. Gia sư mở workspace của học sinh và chọn menu **Nhật ký buổi học**.
2. Hệ thống hiển thị danh sách nhật ký của học sinh theo thứ tự buổi học gần nhất, cùng nút **Tạo nhật ký**.
3. Gia sư chọn **Tạo nhật ký**.
4. Hệ thống hiển thị biểu mẫu gồm thông tin buổi học và nội dung nhật ký:
   - Ngày học.
   - Thời gian bắt đầu và kết thúc.
   - Nội dung đã học.
   - Dặn dò / bài tập sau buổi học.
5. Gia sư chọn đúng lớp và nhập ngày, thời gian của buổi học; hệ thống kiểm tra thông tin thuộc workspace của học sinh.
6. Gia sư nhập nội dung đã học và dặn dò.
7. Gia sư chọn **Lưu nhật ký**.
8. Hệ thống kiểm tra dữ liệu bắt buộc và xác nhận buổi học hợp lệ.
9. Hệ thống lưu nhật ký, hiển thị nhật ký trong danh sách và thông báo **"Đã lưu nhật ký buổi học."**
10. Hệ thống cung cấp nhật ký cho học sinh và phụ huynh có quyền xem.

## Alternative Flow

### A1. Tạo nhật ký từ chip buổi học trên lịch

1. Gia sư mở lịch học của lớp hoặc workspace học sinh.
2. Gia sư chọn chip của buổi học cần ghi nhật ký.
3. Hệ thống mở biểu mẫu **Nhật ký buổi học** và tự điền lớp, học sinh, ngày, thời gian bắt đầu và thời gian kết thúc từ chip đã chọn.
4. Gia sư kiểm tra thông tin được điền sẵn, bổ sung **Nội dung đã học** và **Dặn dò / bài tập sau buổi học**.
5. Gia sư chọn **Lưu nhật ký**; hệ thống tiếp tục từ bước 8 của luồng chính.

### A2. Xem chi tiết nhật ký

1. Gia sư chọn một nhật ký trong danh sách.
2. Hệ thống hiển thị đầy đủ thông tin buổi học, nội dung đã học và dặn dò.
3. Gia sư đóng màn hình chi tiết hoặc chọn **Chỉnh sửa**.

### A3. Cập nhật nhật ký

1. Gia sư mở một nhật ký đã có và chọn **Chỉnh sửa**.
2. Gia sư thay đổi nội dung đã học hoặc dặn dò; thông tin lớp, học sinh và thời gian của buổi học được giữ nguyên, trừ khi hệ thống cho phép điều chỉnh theo nghiệp vụ lịch học.
3. Gia sư chọn **Lưu thay đổi**.
4. Hệ thống cập nhật nhật ký và hiển thị thông báo **"Đã cập nhật nhật ký buổi học."**

### A4. Xóa nhật ký

1. Gia sư mở nhật ký và chọn **Xóa**.
2. Hệ thống yêu cầu xác nhận vì thao tác sẽ làm nhật ký không còn hiển thị cho học sinh và phụ huynh.
3. Gia sư xác nhận xóa.
4. Hệ thống xóa nhật ký, cập nhật danh sách và hiển thị thông báo **"Đã xóa nhật ký buổi học."**

## Exception

### E1. Thiếu hoặc sai dữ liệu bắt buộc

1. Gia sư chưa nhập nội dung đã học, dặn dò hoặc thông tin ngày giờ không hợp lệ.
2. Hệ thống đánh dấu trường cần bổ sung và thông báo **"Vui lòng kiểm tra và bổ sung thông tin nhật ký buổi học."**
3. Gia sư chỉnh sửa dữ liệu và thực hiện lại thao tác lưu.

### E2. Buổi học không thuộc workspace hoặc không còn khả dụng

1. Hệ thống phát hiện lớp, học sinh hoặc buổi học được chọn không thuộc quyền quản lý của gia sư, hoặc buổi học đã bị hủy/đổi lịch.
2. Hệ thống không cho lưu nhật ký và thông báo **"Buổi học không còn khả dụng để ghi nhật ký."**
3. Gia sư quay lại lịch hoặc chọn buổi học khác.

### E3. Nhật ký đã tồn tại cho cùng buổi học

1. Hệ thống phát hiện buổi học đã có nhật ký.
2. Hệ thống không tạo bản ghi trùng và hiển thị lựa chọn **Xem nhật ký** hoặc **Chỉnh sửa nhật ký**.
3. Gia sư chọn hướng xử lý phù hợp.

### E4. Lỗi kết nối hoặc phiên đăng nhập hết hạn

1. Hệ thống không thể tải hoặc lưu nhật ký.
2. Hệ thống thông báo thao tác chưa hoàn tất, giữ lại nội dung gia sư đã nhập nếu có và cho phép **Thử lại** hoặc đăng nhập lại.
3. Nhật ký chỉ được xem là đã lưu sau khi hệ thống hiển thị thông báo thành công.


# UC-06: Gia sư quản lý quiz của lớp học

## Use Case:
Gia sư quản lý quiz của lớp học

## Actor:
Gia sư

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
- Gia sư có thể xem lại, chỉnh sửa nội dung câu hỏi hiện có hoặc thu hồi quiz theo quyền nghiệp vụ.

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

### A1. Lưu quiz để hoàn thiện sau

1. Gia sư chọn **Lưu nháp** thay vì **Giao bài**.
2. Hệ thống lưu nội dung hiện tại ở trạng thái **Bản nháp**.
3. Gia sư có thể mở lại quiz, bổ sung hoặc chỉnh sửa câu hỏi rồi giao bài sau.

### A2. Nhập câu hỏi từ JSON

1. Gia sư chọn **Nhập từ JSON** trên màn hình soạn quiz.
2. Gia sư dán nội dung JSON hoặc chọn tệp JSON/TXT từ máy tính.
3. Hệ thống kiểm tra cấu trúc, các trường bắt buộc và các câu hỏi hợp lệ.
4. Gia sư chọn thêm câu hỏi vào cuối hoặc thay thế các câu hiện có, sau đó kiểm tra lại trước khi lưu hoặc giao.

### A3. Chỉnh sửa quiz đã giao

1. Gia sư mở một quiz đã giao và chọn **Sửa**.
2. Gia sư chỉ được chỉnh sửa nội dung các câu hỏi hiện có; không được thêm, xóa, đổi thứ tự hoặc thay đổi tổng số câu hỏi.
3. Hệ thống lưu thay đổi và cập nhật việc chấm các câu trả lời đã được học sinh lưu trước đó.

### A4. Thu hồi quiz đã giao

1. Gia sư chọn **Thu hồi** đối với quiz đã giao và xác nhận thao tác.
2. Hệ thống ngừng cho học sinh tiếp tục làm quiz, xóa tiến độ làm bài của quiz và đưa quiz về trạng thái **Bản nháp**.
3. Gia sư có thể chỉnh sửa quiz và giao lại khi đã hoàn thiện.

### A5. Gia sư hủy thao tác

1. Gia sư đóng màn hình xác nhận hoặc chọn **Hủy** trước khi lưu/giao.
2. Hệ thống không thay đổi trạng thái quiz.
3. Gia sư tiếp tục chỉnh sửa hoặc rời màn hình theo nhu cầu.

## Exception

### E1. Quiz chưa đủ điều kiện giao

1. Hệ thống phát hiện tiêu đề bị bỏ trống, chưa có câu hỏi hoặc câu hỏi còn thiếu nội dung, phương án hay đáp án đúng.
2. Hệ thống đánh dấu phần chưa hợp lệ và hướng dẫn gia sư bổ sung.
3. Gia sư chỉnh sửa quiz và thực hiện lại thao tác **Giao bài**.

### E2. Trợ lý AI không phản hồi hoặc mất kết nối

1. Gia sư gửi yêu cầu tạo hoặc chỉnh sửa câu hỏi cho Trợ lý AI.
2. Nếu AI không phản hồi, hệ thống thông báo lỗi và cho phép gia sư chọn **Thử lại**.
3. Các câu hỏi đã có trên màn hình soạn quiz không bị mất; gia sư có thể tiếp tục soạn thủ công.

### E3. Dữ liệu nhập từ JSON không hợp lệ

1. Hệ thống phát hiện tệp không đúng định dạng, JSON không hợp lệ hoặc câu hỏi thiếu trường bắt buộc.
2. Hệ thống thông báo phần dữ liệu lỗi và chỉ cho phép nhập các câu hợp lệ, nếu có.
3. Gia sư chọn tệp khác hoặc sửa nội dung rồi thực hiện lại thao tác nhập.

### E4. Quiz không còn khả dụng khi gia sư thao tác

1. Hệ thống phát hiện quiz đã bị thu hồi, đã được thay đổi bởi thao tác khác hoặc gia sư không còn quyền quản lý.
2. Hệ thống từ chối thao tác, giữ nguyên dữ liệu hiện tại và hiển thị thông báo phù hợp.
3. Gia sư quay lại danh sách quiz hoặc tải lại thông tin trước khi tiếp tục.

# UC-07: Học sinh làm quiz

## Use Case:
Học sinh làm quiz được gia sư giao.

## Actor:
Học sinh.

## Description:
Học sinh mở quiz, trả lời từng câu hỏi trắc nghiệm và nhận kết quả ngay sau mỗi câu. Sau khi hoàn thành, học sinh nộp bài để xem tổng kết, có thể xem lại câu trả lời hoặc làm lại quiz.

## Preconditions:

- Học sinh đã đăng nhập và tài khoản đang hoạt động.
- Học sinh thuộc lớp có quiz được giao.
- Quiz đã được gia sư hoàn tất và có câu hỏi.
- Quiz chưa bị thu hồi.

## Postconditions:

- Các câu trả lời của học sinh được lưu lại.
- Mỗi câu được chấm đúng hoặc sai và có phản hồi.
- Bài làm được chốt sau khi học sinh nộp bài.
- Học sinh xem được kết quả tổng hợp.
- Lịch sử các lần làm trước được giữ lại nếu học sinh làm lại.

## Main Flow

1. Học sinh mở danh sách bài tập và chọn một quiz.
2. Hệ thống hiển thị tên quiz, số lượng câu hỏi và tiến độ hiện tại.
3. Học sinh chọn **Bắt đầu** hoặc **Làm tiếp**.
4. Hệ thống hiển thị từng câu hỏi cùng các phương án trả lời.
5. Học sinh chọn một phương án.
6. Hệ thống chấm câu trả lời và hiển thị đáp án đúng, kết quả đúng/sai và lời giải thích.
7. Học sinh chuyển sang câu tiếp theo và tiếp tục làm bài.
8. Học sinh chọn **Nộp bài**.
9. Hệ thống hiển thị kết quả tổng hợp gồm số câu đúng, số câu sai và điểm Elo thay đổi.
10. Học sinh có thể xem lại từng câu, quay về danh sách bài hoặc chọn **Làm lại**.

## Alternative Flow

### A1. Học sinh làm bài dở

1. Học sinh rời khỏi quiz trước khi nộp bài.
2. Hệ thống giữ lại các câu đã trả lời.
3. Khi quay lại, học sinh chọn **Làm tiếp** và tiếp tục từ câu chưa trả lời.

### A2. Học sinh nộp bài khi còn câu bỏ trống

1. Hệ thống cảnh báo số câu chưa trả lời.
2. Học sinh xác nhận nộp bài.
3. Các câu bỏ trống được tính là chưa đúng.
4. Hệ thống hiển thị kết quả tổng hợp.

### A3. Học sinh làm lại quiz

1. Học sinh chọn **Làm lại** sau khi đã hoàn thành.
2. Hệ thống mở một lần làm mới từ đầu.
3. Kết quả lần làm trước vẫn được lưu trong lịch sử.

### A4. Quiz không còn khả dụng

1. Hệ thống thông báo quiz đã bị thu hồi hoặc không còn khả dụng.
2. Học sinh không thể bắt đầu hoặc làm lại quiz.
3. Học sinh quay lại danh sách bài tập.

### A5. Lỗi khi làm bài

1. Hệ thống thông báo không thể lưu câu trả lời hoặc nộp bài.
2. Học sinh chọn **Thử lại**.
3. Các câu trả lời đã lưu trước đó không bị mất.


# **UC-08: Gia sư thanh toán phí nhận lớp**

## **Use Case:**

Gia sư thanh toán phí nhận lớp.

## **Actor:**

Gia sư (tác nhân chính)

## **Description:**

Cho phép gia sư xem khoản phí phải nộp sau khi được ghép lớp và thanh toán bằng cách quét mã QR PayOS. Khi giao dịch thành công và đúng số tiền, hệ thống tự động ghi nhận thanh toán và cập nhật khoản phí là đã đóng.

## **Preconditions:**

* Gia sư đã đăng nhập vào hệ thống.  
* Hồ sơ gia sư đã được phê duyệt và gia sư đã được ghép vào ít nhất một lớp học.  
* Hệ thống đã tạo khoản phí nhận lớp với số tiền phải nộp.  
* Cổng thanh toán PayOS đang hoạt động.

## **Postconditions:**

* Khoản phí được cập nhật thành **Đã đóng** khi thanh toán thành công và đủ số tiền.  
* Giao dịch thanh toán được lưu lại cùng thời điểm và số tiền đã thanh toán.  
* Gia sư xem được trạng thái thanh toán mới trong danh sách và chi tiết khoản phí.  
* Nếu chưa thanh toán thành công, khoản phí vẫn ở trạng thái **Chưa thanh toán** hoặc **Đang chờ** để gia sư tiếp tục xử lý.

## **Main Flow**

1. Gia sư chọn mục **Phí nhận lớp**.  
2. Hệ thống hiển thị danh sách các khoản phí, gồm lớp học, số tiền phải nộp và trạng thái thanh toán.  
3. Gia sư chọn một khoản phí chưa thanh toán để xem chi tiết.  
4. Hệ thống hiển thị thông tin khoản phí và nút **Thanh toán**.  
5. Gia sư chọn **Thanh toán**.  
6. Hệ thống tạo và hiển thị mã QR PayOS, số tiền cần thanh toán, mã giao dịch và thời hạn thanh toán.  
7. Gia sư mở ứng dụng ngân hàng, quét mã QR và xác nhận chuyển khoản đúng số tiền.  
8. PayOS gửi kết quả giao dịch đến hệ thống.  
9. Hệ thống kiểm tra tính hợp lệ của giao dịch và đối chiếu số tiền nhận được với khoản phí.  
10. Nếu giao dịch hợp lệ và đủ tiền, hệ thống cập nhật giao dịch và khoản phí thành **Đã đóng**.  
11. Hệ thống hiển thị thông báo **Thanh toán phí nhận lớp thành công**. Use Case kết thúc.

## **Alternative Flow**

### **A1. Sử dụng lại mã QR còn hiệu lực**

1. Gia sư mở lại khoản phí đã có mã QR đang chờ và chưa hết hạn.  
2. Hệ thống hiển thị lại mã QR hiện có thay vì tạo giao dịch mới.  
3. Gia sư tiếp tục thanh toán theo bước 7 của luồng chính.

### **A2. Mã QR đã hết hạn**

1. Gia sư chọn mở mã QR khi mã cũ đã hết hạn.  
2. Hệ thống thông báo mã QR cũ không còn hiệu lực và tạo mã QR mới.  
3. Gia sư thực hiện thanh toán theo bước 7 của luồng chính.

### **A3. Gia sư hủy thao tác thanh toán**

1. Gia sư đóng cửa sổ mã QR hoặc chọn **Hủy** trước khi chuyển khoản.  
2. Hệ thống giữ nguyên khoản phí và không ghi nhận thanh toán.  
3. Gia sư có thể mở lại mã QR để thanh toán sau.

## **Exception**

### **E1. Khoản phí đã được thanh toán**

1. Hệ thống phát hiện khoản phí đã ở trạng thái **Đã đóng**.  
2. Hệ thống không cho tạo mã QR mới và hiển thị thông báo: **Khoản phí này đã được thanh toán.**

### **E2. Không thể tạo mã QR**

1. Hệ thống không thể kết nối với PayOS hoặc PayOS tạm thời không hoạt động.  
2. Hệ thống thông báo: **Không thể tạo mã QR thanh toán. Vui lòng thử lại sau.**  
3. Gia sư chọn **Thử lại** hoặc quay lại danh sách khoản phí.

### **E3. Giao dịch thất bại hoặc bị hủy**

1. PayOS thông báo giao dịch thất bại, bị hủy hoặc đã hết hạn.  
2. Hệ thống không cập nhật khoản phí thành **Đã đóng** và thông báo kết quả cho gia sư.  
3. Gia sư có thể mở mã QR mới để thực hiện lại thanh toán.

### **E4. Số tiền thanh toán không đủ hoặc không xác định được khoản phí**

1. Hệ thống phát hiện số tiền nhận được nhỏ hơn số tiền phải nộp hoặc không xác định được khoản phí tương ứng.  
2. Hệ thống không ghi nhận thanh toán thành công và thông báo gia sư liên hệ trung tâm để được hỗ trợ đối soát.  
3. Kế toán hoặc Admin xử lý giao dịch bất thường theo quy trình nghiệp vụ riêng.

