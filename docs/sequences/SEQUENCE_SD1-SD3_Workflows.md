# Kịch bản biểu đồ tuần tự — EnglishPath

Số thứ tự trong mỗi kịch bản khớp với số message trên sơ đồ tương ứng trong Visual Paradigm (`EnglishPath.vpp`). Chỉ mô tả luồng chính.

**Quy ước:**

- `REST API` là tầng endpoint của backend (không phải một class riêng trong mã nguồn).
- Bước tra cứu người dùng khi xác thực JWT chỉ mô tả đầy đủ ở lần đầu của mỗi kịch bản.

## 1. Đăng ký gia sư (SD1)

### Tạo tài khoản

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

### Hoàn thiện và gửi hồ sơ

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

### Duyệt hồ sơ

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
53. Frontend thông báo cho Quản trị viên đã duyệt hồ sơ.

## 2. Đăng lớp (SD2)

Điều kiện trước: phụ huynh và nhân viên hỗ trợ đã đăng nhập, phụ huynh đã hoàn thiện hồ sơ.

### Phụ huynh đăng tin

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

### Nhân viên hỗ trợ duyệt và đăng lớp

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

## 3. Phụ huynh chọn gia sư (SD3)

Điều kiện trước: tin đăng đang ở trạng thái `OPEN` và gia sư đã ứng tuyển.

### Mở đoạn chat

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

### Nhắn tin hai chiều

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

### Gia sư gửi đề xuất lớp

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

### Phụ huynh đồng ý và tạo lớp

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
