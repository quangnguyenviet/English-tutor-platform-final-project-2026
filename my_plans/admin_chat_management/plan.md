# Checklist triển khai — Quản lý hội thoại (Quản trị viên)

> Trạng thái: **đã lập checklist, chưa triển khai**.
>
> Phạm vi bám theo [design_plan.md](design_plan.md). Chỉ đánh dấu hoàn thành sau khi đã thay đổi file và kiểm tra kết quả thực tế.

## 1. Chuẩn bị và xác nhận phạm vi

- [ ] Kiểm tra working tree, xác nhận không ghi đè các thay đổi chưa liên quan.
  - File/kết quả: ghi nhận trạng thái Git trước khi bắt đầu.
- [ ] Đọc lại business description và design plan đã duyệt.
  - File/kết quả: xác nhận route `/admin/chat`, quyền chỉ đọc transcript và các nghiệp vụ ghi hiện có.
- [ ] Xác định các API, service, repository và component hiện hữu sẽ được tái sử dụng.
  - File dự kiến: `backend/**`, `frontend/src/pages/**`, `frontend/src/api/**`, `frontend/src/components/**`.

## 2. Chốt hợp đồng dữ liệu và bản đồ DB

- [ ] Chốt DTO danh sách hội thoại: thông tin phụ huynh, gia sư, loại phòng, trạng thái, tin nhắn cuối, thời gian cập nhật, số đề xuất và số sự kiện PII.
- [ ] Chốt DTO chi tiết hội thoại: transcript chỉ đọc và các ngữ cảnh liên quan gồm đề xuất, sự kiện PII, tin đăng, đơn ứng tuyển/lớp học và lớp dạy thử.
- [ ] Chốt bộ lọc, sắp xếp, tìm kiếm và tham số phân trang/cursor.
- [ ] Lập bản đồ đọc/ghi DB theo từng thao tác, bao gồm khóa và nguyên tử:
  - **Danh sách hội thoại:** đọc `chat_rooms`, `parents`, `users`, `class_applications`, `proposal_messages`, `chat_pii_events`; không ghi.
  - **Chi tiết hội thoại/transcript:** đọc `chat_rooms`, dữ liệu thành viên liên quan và nguồn transcript qua backend/Rocket.Chat adapter; không ghi transcript.
  - **Ngữ cảnh đề xuất/tin đăng/lớp:** đọc các bảng nghiệp vụ hiện có tương ứng; không thay đổi dữ liệu khi chỉ xem.
  - **Ghi nhận kiểm duyệt PII:** ghi qua service hiện có vào bảng sự kiện PII và audit log; giữ nguyên kiểm tra quyền, trạng thái và khóa hiện tại.
  - **Xử lý lớp dạy thử:** ghi qua service hiện có vào các bảng lớp dạy thử/trạng thái liên quan và audit log; thao tác phải nguyên tử.
  - **Bảng phí:** ghi qua service hiện có vào bảng fee policy và audit log; giữ nguyên kiểm tra quyền và khóa hiện tại.
- [ ] Xác nhận có cần migration/index mới hay chỉ mở rộng truy vấn hiện hữu.
  - Kết quả kiểm tra: không tạo migration nếu không có thay đổi schema cần thiết; nếu có, bổ sung tên migration, ràng buộc và index trước khi code.

## 3. Mở rộng backend

- [ ] Cập nhật domain model/DTO cho danh sách và chi tiết hội thoại.
  - Kết quả kiểm tra: backend compile và test DTO/validation pass.
- [ ] Mở rộng repository/query để hỗ trợ tìm kiếm, lọc, sắp xếp và phân trang/cursor.
  - Kết quả kiểm tra: test truy vấn cho dữ liệu rỗng, nhiều trang, tên phụ huynh/gia sư và tin nhắn cuối.
- [ ] Bổ sung nội dung tin nhắn cuối vào danh sách theo cơ chế backend hiện có, không để frontend kết nối trực tiếp Rocket.Chat.
  - Kết quả kiểm tra: không lộ dữ liệu ngoài quyền staff/admin; không phụ thuộc giới hạn cố định 200 bản ghi.
- [ ] Bổ sung API chi tiết/ngữ cảnh nếu hợp đồng thiết kế yêu cầu.
  - Kết quả kiểm tra: response thành công, lỗi xác thực/quyền, không tìm thấy và tham số không hợp lệ được kiểm thử.
- [ ] Tái sử dụng `StaffMessagingService` và các action hiện có cho nghiệp vụ ghi.
  - Kết quả kiểm tra: audit log, kiểm tra trạng thái và cơ chế khóa vẫn hoạt động; không tạo đường ghi mới bỏ qua service.
- [ ] Viết/cập nhật unit test và service/integration test cho các API mới và API được mở rộng.
  - Kết quả kiểm tra: `mvn test` pass.

## 4. Cập nhật frontend API và state

- [ ] Mở rộng `messagingApi.js` cho danh sách, tìm kiếm, lọc, sắp xếp, phân trang và chi tiết ngữ cảnh.
  - Kết quả kiểm tra: tham số query được serialize đúng; lỗi API được chuyển tới UI.
- [ ] Cập nhật state trong `StaffChatPage.jsx` hoặc tách hook phù hợp cho danh sách, hội thoại đang chọn, loading, lỗi và trạng thái rỗng.
  - Kết quả kiểm tra: đổi bộ lọc không hiển thị dữ liệu cũ; chọn hội thoại mới hủy/đồng bộ request đúng.
- [ ] Thêm deep-link bằng query string nếu không làm thay đổi route `/admin/chat`.
  - Kết quả kiểm tra: tải lại URL vẫn chọn đúng hội thoại; URL không hợp lệ quay về trạng thái an toàn.
- [ ] Bảo đảm các action nghiệp vụ hiện có tiếp tục gọi đúng API/service hiện tại.
  - Kết quả kiểm tra: không mất thao tác duyệt tin đăng, kiểm duyệt PII, xử lý lớp dạy thử và bảng phí.

## 5. Xây dựng giao diện quản trị hai-pane

- [x] Đổi nhãn menu `/admin/chat` và `/receptionist/chat` từ “Tin nhắn & tin đăng” thành “Hội thoại”.
  - File: `frontend/src/components/layout/AppShell.jsx`.
  - Kết quả kiểm tra: menu dùng cùng route cũ, không ảnh hưởng phân quyền.
- [x] Loại bỏ các tab “Tin đăng”, “Kiểm duyệt”, “Lớp dạy thử”, “Bảng phí” khỏi `StaffChatPage`; giữ các API backend hiện hữu để tái sử dụng ở màn chuyên trách.
  - File: `frontend/src/pages/messaging/StaffChatPage.jsx`.
  - Kết quả kiểm tra: không còn `TABS`, `PostingsTab`, `PiiTab`, `TrialsTab`, `FeesTab` trong màn Hội thoại.
- [x] Chuyển tab/phòng chat hiện tại sang bố cục quản trị hội thoại:
  - pane danh sách: tìm kiếm, bộ lọc, sắp xếp, đếm trạng thái, preview tin nhắn cuối;
  - pane chi tiết: transcript chỉ đọc;
  - vùng ngữ cảnh: đề xuất, sự kiện PII, tin đăng/lớp liên quan.
- [x] Thay modal transcript bằng chi tiết hội thoại trên cùng màn hình.
  - File: `frontend/src/pages/messaging/StaffChatPage.jsx`.
  - Kết quả kiểm tra: transcript hiển thị trực tiếp ở pane phải, không còn modal.
- [x] Tái sử dụng component UI hiện có: `Button`, `Badge`, `Card`, icon `lucide-react`.
  - File: `frontend/src/pages/messaging/StaffChatPage.jsx`.
- [x] Bảo đảm toàn bộ nhãn và thông báo giao diện bằng tiếng Việt.
- [x] Bổ sung trạng thái loading, lỗi, rỗng và retry.
  - File: `frontend/src/pages/messaging/StaffChatPage.jsx`.
- [x] Hỗ trợ Light/Dark mode theo design system và responsive:
  - desktop: danh sách và chi tiết hiển thị đồng thời;
  - màn hình hẹp: danh sách → chi tiết, không tràn ngang.
- [ ] Cập nhật frontend test cho bộ lọc, chọn hội thoại, phân trang, lỗi, rỗng và các action nghiệp vụ.
  - Kết quả kiểm tra hiện tại: chưa có test frontend riêng cho màn này; `npm run build` pass.

## 6. Kiểm tra tích hợp và hồi quy

- [ ] Kiểm tra quyền Staff/Admin chỉ đọc transcript và không có nút gửi tin/tham gia phòng chat.
- [ ] Kiểm tra tìm kiếm theo tên phụ huynh, tên gia sư và nội dung tin nhắn cuối.
- [ ] Kiểm tra lọc theo đề xuất đang chờ, đã có lớp và tin bị chặn.
- [ ] Kiểm tra phân trang/cursor với dữ liệu lớn hơn giới hạn trang.
- [ ] Kiểm tra deep-link và refresh trình duyệt nếu đã triển khai.
- [ ] Kiểm tra các nghiệp vụ ghi: kiểm duyệt PII, xác nhận/hủy lớp dạy thử, cập nhật bảng phí và audit log.
- [ ] Kiểm tra responsive ở desktop, tablet và mobile; kiểm tra Light/Dark mode.
- [ ] Cập nhật tài liệu kỹ thuật hoặc diagram nếu hợp đồng API/luồng dữ liệu thay đổi.

## 7. Verification tổng

- [ ] `mvn test` — backend pass.
- [ ] `npm run build` — frontend pass.
- [ ] `docker compose up --build` — các service khởi động ổn định, không crash.
- [ ] E2E thủ công trên `/admin/chat`:
  - [ ] danh sách hội thoại tải được;
  - [ ] tìm kiếm/lọc/sắp xếp hoạt động;
  - [ ] chọn hội thoại hiển thị transcript và ngữ cảnh;
  - [ ] transcript chỉ đọc;
  - [ ] các action nghiệp vụ hiện có hoạt động và ghi audit;
  - [ ] loading/lỗi/rỗng/responsive/theme hoạt động.
- [ ] Ghi file đã thay đổi và kết quả kiểm tra ngay dưới từng bước đã hoàn thành.
- [ ] Nếu lệch design draft (đổi tên file, endpoint, DTO hoặc bảng), ghi chú ngay dưới bước tương ứng.
- [ ] Sau khi toàn bộ checklist hoàn tất: **dừng để người dùng tự kiểm thử và chờ người dùng duyệt; không commit trước khi người dùng xác nhận.**
