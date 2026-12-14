# UC-01: Đăng tin tìm gia sư và duyệt tin

## Use Case:

UC-01: Đăng tin tìm gia sư và duyệt tin.

## Actor:

Phụ huynh, Lễ tân hoặc Quản trị viên.

## Description:

Phụ huynh đăng tin tìm gia sư tiếng Anh cho con. Trung tâm kiểm tra và đăng tin để gia sư xem và ứng tuyển.

## Preconditions:

- Phụ huynh đã đăng nhập bằng Google hoặc số điện thoại.
- Phụ huynh đang ở trang **Tin của tôi**.
- Lễ tân hoặc Quản trị viên đã đăng nhập để duyệt tin.

## Postconditions:

- Tin xuất hiện trong **Tin của tôi** của phụ huynh.
- Tin có một Lễ tân phụ trách; chỉ người này và Quản trị viên được thao tác trên tin.
- Tin được duyệt có trạng thái **Đang nhận ứng tuyển** và gia sư xem được.
- Phụ huynh nhận thông báo lớp đã được duyệt.

## Main Flow

1. Phụ huynh chọn **Đăng tin mới**.
2. Hệ thống kiểm tra phụ huynh đã có số điện thoại và hiển thị form nhập gồm 4 bước.
3. Phụ huynh nhập lần lượt: thông tin con (họ tên, khối lớp, mục đích học), yêu cầu gia sư (số buổi mỗi tuần), lớp học (hình thức, học phí mỗi buổi) và địa điểm (tỉnh/thành, phường/xã, địa chỉ), sau đó chọn **Gửi tin**.
4. Hệ thống kiểm tra thông tin, lưu tin ở trạng thái **Chờ duyệt**, phân công một Lễ tân phụ trách và thông báo cho Lễ tân đó.
5. Lễ tân phụ trách mở tin ở mục **Chờ xử lý** và chọn **Đăng lớp**.
6. Hệ thống hiển thị form thông tin của tin để kiểm tra.
7. Lễ tân bổ sung hoặc chỉnh sửa thông tin và chọn **Lưu và đăng lớp**.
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

1. Lễ tân chọn **Hủy lớp**, nhập lý do và xác nhận.
2. Hệ thống chuyển tin sang **Đã hủy**; phụ huynh xem được lý do trong **Tin của tôi**.

**A4. Phụ huynh hủy, đóng hoặc xóa tin**

1. Phụ huynh chọn **Hủy tin** (đang chờ duyệt), **Đóng tin** (đang nhận ứng tuyển) hoặc **Xóa tin** (chờ duyệt hoặc đã hủy).
2. Hệ thống yêu cầu xác nhận.
3. Phụ huynh xác nhận.
4. Hệ thống đóng hoặc xóa tin khỏi danh sách và thông báo cho gia sư đang chờ kết quả, nếu có.

**A5. Lễ tân không phụ trách xem tin**

1. Lễ tân không phụ trách mở tin đã đăng.
2. Hệ thống chỉ cho xem, không cho thao tác và không hiển thị đoạn chat. Tin chờ duyệt không hiển thị với người này.

**A6. Đổi Lễ tân phụ trách tin**

1. Quản trị viên chọn **Đổi lễ tân** trên tin và chọn người mới.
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
2. Lễ tân bổ sung rồi đăng lại.

---

# UC-02: Ứng tuyển và chọn gia sư

## Use Case:

UC-02: Ứng tuyển và chọn gia sư.

## Actor:

Gia sư, Phụ huynh, Lễ tân hoặc Quản trị viên.

## Description:

Gia sư ứng tuyển vào tin đang tuyển. Phụ huynh xem ứng viên, chọn gia sư quan tâm và bắt đầu trò chuyện.

## Preconditions:

- Tin đang nhận ứng tuyển và đã có Lễ tân phụ trách.
- Gia sư đã đăng nhập, hồ sơ đang hoạt động.
- Gia sư đang bật **Đang mở nhận lớp**.
- Phụ huynh là chủ của tin.

## Postconditions:

- Đơn ứng tuyển được ghi nhận.
- Cuộc trò chuyện giữa Phụ huynh và Gia sư được chọn đã mở.
- Lễ tân phụ trách tin được gán vào cuộc trò chuyện.

## Main Flow

1. Gia sư mở danh sách lớp đang tuyển và chọn một lớp.
2. Hệ thống hiển thị chi tiết lớp.
3. Gia sư chọn **Ứng tuyển nhận lớp**, nhập lời nhắn (không bắt buộc) và chọn **Xác nhận gửi đơn**.
4. Hệ thống ghi nhận đơn ở trạng thái **Chờ duyệt** và thông báo cho Phụ huynh và Lễ tân phụ trách.
5. Phụ huynh mở tin của mình và chọn **Xem ứng viên**.
6. Hệ thống hiển thị danh sách ứng viên kèm hồ sơ và lời nhắn.
7. Phụ huynh chọn một gia sư và chọn **Nhắn tin**.
8. Hệ thống mở cuộc trò chuyện và gán Lễ tân phụ trách tin vào đó.

## Alternative Flow

**A1. Gia sư hủy đơn ứng tuyển**

1. Gia sư chọn **Hủy đơn ứng tuyển** khi tin chưa chọn gia sư và xác nhận.
2. Hệ thống gỡ gia sư khỏi danh sách ứng viên.

**A2. Trung tâm chọn gia sư**

1. Lễ tân phụ trách chọn **Danh sách ứng tuyển** của tin.
2. Hệ thống hiển thị các gia sư đã ứng tuyển.
3. Lễ tân chọn **Chọn gia sư** và xác nhận.
4. Hệ thống tạo lớp học thử, tạo tài khoản học sinh nếu chưa có và thông báo cho các gia sư.

## Exception

**E1. Tin không còn nhận ứng tuyển**

1. Hệ thống báo tin không còn mở và không ghi nhận đơn.

**E2. Gia sư không đủ điều kiện**

1. Hệ thống không cho ứng tuyển và hướng dẫn gia sư hoàn tất hồ sơ hoặc bật nhận lớp.

**E3. Gia sư đã ứng tuyển, bị từ chối hoặc đã bị loại**

1. Hệ thống không cho ứng tuyển lại và thông báo lý do.

**E4. Chưa có ứng viên**

1. Hệ thống báo cho Phụ huynh chưa có gia sư ứng tuyển và sẽ thông báo khi có.

---

# UC-03: Nhắn tin và đề xuất lớp học

## Use Case:

UC-03: Nhắn tin và đề xuất lớp học.

## Actor:

Phụ huynh, Gia sư, Lễ tân hoặc Quản trị viên.

## Description:

Phụ huynh trò chuyện với gia sư đã ứng tuyển vào tin của mình, có Lễ tân phụ trách tin theo dõi. Gia sư gửi đề xuất lớp học. Khi Phụ huynh đồng ý, lớp học thử được tạo.

## Preconditions:

- Phụ huynh đã đăng nhập và là chủ của tin.
- Gia sư đã ứng tuyển vào tin, hồ sơ đang hoạt động.
- Tin đang nhận ứng tuyển và đã có Lễ tân phụ trách.

## Postconditions:

- Nội dung trao đổi được lưu trong cuộc trò chuyện.
- Lớp học thử được tạo kèm lịch học theo đề xuất.
- Gia sư xem được số điện thoại của Phụ huynh.
- Khoản phí nhận lớp của Gia sư được ghi nhận.
- Tin chuyển sang **Đã có lớp**.

## Main Flow

1. Phụ huynh chọn **Nhắn tin** với một ứng viên của tin.
2. Hệ thống kiểm tra số điện thoại, mở cuộc trò chuyện, gán Lễ tân phụ trách tin vào đó và hiển thị **Lưu ý trước khi trò chuyện**.
3. Phụ huynh chọn **Tôi đã hiểu và đồng ý**.
4. Hệ thống hiển thị khung trò chuyện.
5. Phụ huynh và Gia sư nhắn tin trao đổi về nhu cầu, học phí và lịch học.
6. Hệ thống kiểm tra nội dung và chuyển tin nhắn cho bên còn lại.
7. Gia sư chọn **Tạo đề xuất**, nhập học sinh, loại lớp, học phí, lịch học, ngày bắt đầu, hình thức dạy và chọn **Gửi đề xuất**.
8. Hệ thống kiểm tra lịch, tính buổi học thử, hiển thị đề xuất trong cuộc trò chuyện và thông báo cho Phụ huynh.
9. Phụ huynh xem đề xuất và chọn **Đồng ý**.
10. Hệ thống tạo lớp học thử và tạo tài khoản học sinh nếu là học sinh mới.
11. Hệ thống mở số điện thoại của Phụ huynh cho Gia sư và thông báo cho hai bên.

## Alternative Flow

**A1. Phụ huynh từ chối đề xuất**

1. Phụ huynh chọn **Từ chối**, nhập lý do (không bắt buộc) và xác nhận.
2. Hệ thống báo cho Gia sư; hai bên tiếp tục trao đổi và có thể có đề xuất mới.

**A2. Gia sư rút đề xuất**

1. Gia sư chọn **Rút đề xuất**, nhập lý do từ 5 ký tự và xác nhận.
2. Hệ thống hủy đề xuất và ghi lý do vào cuộc trò chuyện.

**A3. Đề xuất hết hiệu lực**

1. Đề xuất quá 7 ngày chưa được phản hồi, cuộc trò chuyện bị khóa hoặc tin đã chọn gia sư khác.
2. Hệ thống đánh dấu đề xuất hết hiệu lực.

**A4. Trung tâm hỗ trợ và kiểm soát cuộc trò chuyện**

1. Lễ tân phụ trách tin hoặc Quản trị viên mở cuộc trò chuyện và nhắn cho cả hai hoặc riêng một bên.
2. Hệ thống hiển thị tin cho đúng người nhận; Phụ huynh hoặc Gia sư có thể **Trả lời riêng lễ tân**.
3. Khi cần, người phụ trách chọn **Vô hiệu đoạn chat** và nhập lý do.
4. Hệ thống không cho hai bên mở đoạn chat cho đến khi được mở lại.

**A5. Đổi Lễ tân của một đoạn chat**

1. Quản trị viên chọn **Đổi lễ tân** trong đoạn chat.
2. Hệ thống chỉ đổi người phụ trách đoạn chat đó; người phụ trách tin giữ nguyên.

**A6. Chat trực tiếp từ hồ sơ gia sư**

1. Phụ huynh chọn **Nhắn tin** trên hồ sơ một gia sư.
2. Hệ thống mở đoạn chat không gắn với tin và phân công một Lễ tân; các bước trao đổi và đề xuất như Main Flow.

## Exception

**E1. Tin nhắn có thông tin liên hệ**

1. Hệ thống đánh dấu tin bị chặn, không cho bên còn lại xem và cảnh báo người gửi.
2. Người phụ trách của trung tâm vẫn xem được để kiểm duyệt.

**E2. Chưa thể tạo đề xuất**

1. Hệ thống không nhận đề xuất khi hai bên chưa trò chuyện, học sinh đã có đề xuất đang chờ hoặc đang học với gia sư này, hoặc lịch bị trùng.
2. Gia sư điều chỉnh rồi gửi lại.

**E3. Lịch gia sư bị trùng khi Phụ huynh đồng ý**

1. Hệ thống không tạo lớp, đánh dấu đề xuất hết hiệu lực và báo cho Gia sư gửi đề xuất mới.

**E4. Không thể đồng ý đề xuất**

1. Hệ thống không cho đồng ý khi Phụ huynh thiếu số điện thoại, gia sư ngừng hoạt động hoặc tin đã đóng.
2. Hệ thống thông báo lý do cho Phụ huynh.
