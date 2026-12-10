# Plan: Trang "Quản lý gia sư & học sinh" của lễ tân

Mockup đã duyệt: `docs/mockups/receptionist-people-management.html`. Nhánh: `feature/receptionist-role-revamp`.

## 1. Vấn đề
- Lễ tân đang dùng lại 2 trang Admin (`admin/TutorManagement.jsx` 1015 dòng, `admin/StudentManagement.jsx` 844 dòng): nhiều modal, 4 thẻ thống kê, tiêu đề phụ/mô tả dài.
- Trang học sinh chạy **dữ liệu mock** (`studentList` trong `AuthContext`), có luồng "Chờ duyệt / Tạo account" không còn đúng — tài khoản học sinh do hệ thống tự tạo (`StudentAccountService`, `users.status` chỉ `ACTIVE`/`INACTIVE`).
- Backend **chưa có API** danh sách / chi tiết / đổi trạng thái học sinh cho nhân viên.

## 2. Phạm vi (theo mockup)
- Một trang, 2 tab **Gia sư / Học sinh**, chỉ có tiêu đề chính. Chấm vàng cạnh tab Gia sư khi còn hồ sơ chờ duyệt.
- **Gia sư:** 1 dropdown trạng thái có nhóm, kèm số lượng — Tất cả · *Hồ sơ:* Chờ duyệt / Đã duyệt / Từ chối · *Hoạt động:* Đang hoạt động / Ngưng hoạt động. Ô tìm kiếm bên phải. Chờ duyệt luôn lên đầu.
  - Dòng: Duyệt / Từ chối (chờ duyệt) hoặc Chi tiết. Chọn nhiều: Duyệt, Từ chối, Ngưng hoạt động.
  - Ngăn chi tiết (3 tab Hồ sơ / Lớp đang dạy / Lịch sử), **không có Sửa**. Video giới thiệu là link YouTube ở cuối hồ sơ. Từ chối bắt buộc nhập lý do, có lý do gợi ý.
- **Học sinh:** bộ lọc Cấp học + Gia sư (Tất cả học sinh / Đã có gia sư / Chưa có gia sư), ô tìm kiếm.
  - Trạng thái: Đang hoạt động / Ngưng hoạt động. Ngăn chi tiết 2 tab Thông tin / Lớp học, **không Sửa, không Xóa**, chỉ Ngưng hoạt động / Kích hoạt lại. Chọn nhiều: Ngưng / Kích hoạt lại.
- Nút **Xuất Excel**: xuất danh sách đang lọc ra CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt), làm ở frontend.

## 3. Lệch so với mockup (đề xuất, chờ duyệt)
- **Cột "Đánh giá" của gia sư → đổi thành "Lớp đang dạy"**: DB chưa có bảng đánh giá gia sư; số lớp `TRIAL`/`ACTIVE` thì lấy được từ `classes`.
- **Học sinh bỏ "Lịch mong muốn" và "Ghi chú phụ huynh"**: không có cột trong `students`/`parents`. Thông tin còn lại: mã, lớp, trường, mục tiêu, phụ huynh (tên, SĐT, tỉnh/quận).
- **Gia sư `INCOMPLETE`** (chưa gửi hồ sơ) không hiện trong trang lễ tân, kể cả ở "Tất cả".
- **Admin giữ nguyên 2 trang cũ** (`/admin/tutors`, `/admin/students`); plan này chỉ đổi phía lễ tân. Admin chuyển sang trang mới là việc sau.

## 4. Các bước
Mỗi bước sửa nhỏ, kiểm tra xong mới sang bước sau. Không cần migration.

### Backend
1. **Danh sách gia sư** (`AdminTutorService`, `TutorRepository.findTutorsWithFilter`):
   - `status=APPROVED` → lọc `ACTIVE` + `INACTIVE`; loại `INCOMPLETE` khi `ALL`.
   - `counts` thêm `APPROVED`, `ALL` không tính `INCOMPLETE`.
   - `TutorPendingSummaryResponse` thêm `specialties` (danh sách tên) và `activeClassCount`. Lấy bằng 2 truy vấn gộp theo danh sách id của trang (tránh N+1).
2. **Lớp của gia sư**: `GET /api/v1/tutors/{id}/classes` (RECEPTIONIST, ADMIN) — lớp `TRIAL`/`ACTIVE`: tên lớp, học sinh, trạng thái, ngày bắt đầu.
3. **Module học sinh cho nhân viên** — `StaffStudentController` tại `/api/v1/staff/students` (RECEPTIONIST, ADMIN):
   - `GET` phân trang: `keyword` (tên HS, tên/SĐT phụ huynh, mã), `level` (TIEU_HOC / THCS / THPT / KHAC — suy từ số trong `students.grade`), `hasTutor` (có lớp `TRIAL`/`ACTIVE`), `page`, `size`. Mỗi dòng: id, tên, lớp, trường, mục tiêu, phụ huynh, tỉnh/quận, gia sư hiện tại, trạng thái.
   - `GET /{id}`: thông tin trên + danh sách lớp (gia sư, trạng thái, ngày bắt đầu).
   - `PATCH /{id}/status` `{status: ACTIVE|INACTIVE}`: đổi `users.status`, ghi audit log. Đăng nhập đã chặn `ACCOUNT_INACTIVE` sẵn.

### Frontend
4. `lib/staffStudentApi.js` cho 3 API học sinh; `lib/tutorApi.js` thêm `apiGetTutorClasses`.
5. `components/ui/Drawer.jsx`: ngăn trượt phải dùng chung (overlay, Esc để đóng, khóa cuộn nền, header/tabs/body/footer).
6. Thư mục `pages/receptionist/people/`:
   - `ReceptionistPeople.jsx`: tiêu đề, tab (giữ tab trên URL `?tab=tutor|student`), nút Xuất Excel.
   - `TutorPanel.jsx` (dropdown trạng thái + tìm kiếm debounce + bảng/thẻ mobile + phân trang + chọn nhiều), `TutorDrawer.jsx`, `RejectTutorModal.jsx`.
   - `StudentPanel.jsx`, `StudentDrawer.jsx`.
   - `exportCsv.js`: tải hết các trang theo bộ lọc hiện tại (size 100) rồi tạo file.
   - Tận dụng `Badge`, `Button`, `Avatar`, `Pagination`, `ConfirmModal`, `Toast`, `CredentialImagePreview`.
7. Route & menu: `/receptionist/people`; `/receptionist/tutors` và `/receptionist/students` chuyển hướng sang đúng tab. Menu lễ tân gộp 2 mục thành "Gia sư & học sinh". Xóa 2 file re-export `ReceptionistTutorList.jsx`, `ReceptionistStudentList.jsx`.
8. Chọn nhiều: gọi API từng mục (`Promise.allSettled`), toast báo số thành công / thất bại.

## 5. Kiểm thử
- Lọc từng trạng thái gia sư, số lượng trên dropdown khớp `counts`; "Đã duyệt" = Đang + Ngưng hoạt động.
- Duyệt, từ chối (thiếu lý do bị chặn), ngưng / kích hoạt lại — đơn lẻ và chọn nhiều.
- Học sinh: lọc cấp học, có/chưa có gia sư, tìm theo tên phụ huynh/SĐT; ngưng hoạt động xong học sinh đó không đăng nhập được, kích hoạt lại thì được.
- Ngăn chi tiết: gia sư không có video, gia sư không có lớp, học sinh chưa có lớp.
- Xuất CSV mở đúng tiếng Việt trong Excel.
- Sáng/tối, mobile 375px không tràn ngang; tài khoản Admin vẫn dùng trang cũ bình thường.
- `mvn test` và `npm run build` / lint pass.

## 6. Ngoài phạm vi
- Sửa hồ sơ gia sư/học sinh, chỉnh gói lưu trữ (vẫn ở trang Admin).
- Đánh giá gia sư (chưa có dữ liệu).
- Đổi trang Admin sang giao diện mới.
