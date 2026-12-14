# Thiết kế lại giao diện Trang chủ + khu vực Phụ huynh (bản đề xuất, chưa code)

## 1. Vì sao hiện tại "phèn"

| Vấn đề | Ở đâu |
|---|---|
| Trang chủ dài 9 khối, khối nào cũng là lưới thẻ viền giống nhau → đơn điệu, rối | `LandingPage.jsx` (Hero, PainPoints, HowItWorks, Features, Trust, Testimonials, TutorCTA, FAQ, FinalCTA) |
| Quá nhiều "pill" nhãn nhỏ viết hoa (`NỀN TẢNG TOÀN DIỆN`, `QUY TRÌNH MINH BẠCH`…), badge nhấp nháy ở hero | hero, features, how-it-works, testimonials |
| Tiêu đề hoa mỹ, số liệu/đánh giá bịa (2.000+ phụ huynh, 4.9/5, 98% gia hạn) → mất uy tín khi demo | hero, trust, testimonials |
| Hero chỉ có chữ, không có hình/giao diện sản phẩm để "thấy" nền tảng | hero |
| Menu phụ huynh là dropdown "Khu vực phụ huynh" gộp 4 mục, phải rê chuột mới thấy | `parent-menu.jsx` |
| 4 trang phụ huynh (hồ sơ, tin của tôi, tiến độ, chat) nằm trong khung khách, mỗi trang `max-w` một kiểu, không có điều hướng chung | `ParentProfile`, `ParentPostings`, `ParentLearningProgress`, `MessagesPage` |

## 2. Hướng thiết kế: "Sáng, thoáng, ít thẻ"

Giữ token hiện có (nền `#F7F9FC`, blue `#3B82F6`, Inter, hỗ trợ dark) — **không đổi bảng màu**, chỉ đổi cách bố cục:

- Bỏ pill nhãn và badge nhấp nháy; mỗi mục chỉ có 1 tiêu đề + 1 dòng mô tả.
- Giảm từ 9 khối còn **6 khối**, xen kẽ nền trắng / nền xám nhạt, ít viền, ít thẻ.
- Chữ to, rõ; khoảng trắng rộng (`py-20`), nội dung `max-w-6xl`.
- Một màu nhấn duy nhất (blue). Không dùng gradient, không emoji.
- Bỏ số liệu bịa; thay bằng điều thật của sản phẩm (xem mục 5).

## 3. Trang chủ — cấu trúc mới

```
[Header]  Logo · Gia sư · Lớp cần gia sư · Hỏi đáp            Đăng nhập | Đăng ký

[1 Hero – 2 cột]
  Trái : H1 "Tìm gia sư tiếng Anh phù hợp cho con"
         mô tả 1 câu · [Tìm gia sư] [Nhận tư vấn]
         3 dòng ✓ nhỏ: Học thử trước · Học phí giữ ký quỹ · Báo cáo mỗi tuần
  Phải : khung "xem trước sản phẩm" (card báo cáo tiến độ của con, dựng bằng JSX, không ảnh)

[2 Cách hoạt động – 4 bước ngang, đường kẻ nối, số lớn]   (gộp PainPoints + HowItWorks)

[3 Vì sao EnglishPath – 2 hàng so le: chữ|hình rồi hình|chữ]  (thay lưới 4 thẻ Features)
     Chọn gia sư minh bạch · Học & báo cáo tiến độ · Thanh toán ký quỹ

[4 Gia sư nổi bật – 3 thẻ hồ sơ thật lấy từ API /tutors]  (thay Testimonials + Trust)

[5 Hỏi đáp – accordion rút gọn 5 câu + link "Xem tất cả"]

[6 CTA cuối – 1 dải xanh nhạt, 1 nút] + mời gia sư nhỏ ở footer (bỏ khối TutorCTA riêng)
[Footer gọn: 3 cột]
```

## 4. Khu vực phụ huynh — cấu trúc mới

**Điều hướng**: thay dropdown bằng **thanh tab ngang cố định** ngay dưới header khi đã đăng nhập phụ huynh
(`Tổng quan · Tin của tôi · Tin nhắn · Tiến độ · Hồ sơ`), badge số chưa đọc giữ nguyên bằng `CountBadge`.
Trên mobile: thanh tab cuộn ngang.

**Trang mới "Tổng quan" (`/parent`)** — thay redirect hiện tại sang chat:
```
Chào chị Lan Anh,
[Tin đang mở 2] [Tin nhắn mới 3] [Buổi học tuần này 4]      ← 3 ô số, không viền nặng
Cần làm            | Lịch học sắp tới
- 2 gia sư ứng tuyển| T3 19:00 Minh Anh – Cô Thu Hà
- Duyệt báo cáo     | T5 19:00 ...
```
(Dùng dữ liệu đã có từ API tin đăng / thông báo / tiến độ; nếu thiếu endpoint lịch sẽ ẩn ô đó.)

**Các trang con** dùng chung 1 khung: `max-w-5xl`, `PageHeader` (tiêu đề + mô tả + nút chính bên phải), không lồng thẻ trong thẻ.
- *Tin của tôi*: bảng/list gọn mỗi hàng 1 tin (trạng thái badge, số ứng viên, nút "Xem ứng viên") thay thẻ lớn.
- *Tiến độ của con*: chọn con bằng tab pill ở đầu trang; biểu đồ 1 cột lớn + 4 chỉ số kỹ năng.
- *Hồ sơ*: tách 2 cột — thông tin cá nhân | danh sách con.
- *Tin nhắn*: giữ nguyên logic, chỉ đồng bộ khung/viền.

## 5. Nội dung

- Bỏ: "2.000+ phụ huynh", "4.9/5", "98% gia gia hạn", 3 lời chứng thực mẫu → hoặc ẩn, hoặc ghi rõ là dữ liệu minh họa. **Cần bạn chọn.**
- Giữ cam kết đã có trong hệ thống: học thử, ký quỹ, đổi gia sư, báo cáo tuần (đúng với các luồng đã code).
- Toàn bộ tiếng Việt, tên mẫu là tên Việt.

## 6. Phạm vi file (khi được duyệt code)

Sửa: `LandingPage.jsx`, `hero.jsx`, `how-it-works.jsx`, `features.jsx`, `faq.jsx` (bản rút gọn), `final-cta.jsx`, `site-header.jsx`, `site-footer.jsx`, `parent-menu.jsx` (→ `ParentTabs.jsx`), `ParentProfile`, `ParentPostings`, `ParentLearningProgress`, `App.jsx` (route `/parent`).
Xóa: `pain-points.jsx`, `trust.jsx`, `testimonials.jsx`, `tutor-cta.jsx` (nếu không dùng lại ở `GuestHomePage`).
Mới: `ParentOverview.jsx`, `ParentTabs.jsx`.
Không đụng backend, không đổi API.

## 7. Thứ tự làm (mỗi bước nhỏ, kiểm tra từng bước)

1. Header + footer + thanh tab phụ huynh.
2. Hero + Cách hoạt động + Vì sao + CTA (trang chủ).
3. Gia sư nổi bật + FAQ rút gọn; dọn file thừa.
4. Trang Tổng quan phụ huynh.
5. Chỉnh khung 3 trang con (Tin / Tiến độ / Hồ sơ).
6. Rà light/dark, mobile; dừng cho bạn kiểm thử trước khi commit.

## 8. Câu hỏi cần bạn chốt

1. Số liệu & lời chứng thực: **bỏ hẳn** hay giữ dạng minh họa?
2. Có làm trang **Tổng quan** phụ huynh mới không, hay chỉ cần thanh tab + chỉnh khung?
3. Khối "Gia sư nổi bật" lấy dữ liệu thật từ API hay để tĩnh?
4. Khối hero bên phải: card xem trước sản phẩm (dựng JSX) hay để hero một cột chỉ chữ cho đơn giản?

## 9. Kết quả triển khai (frontend, chưa commit)

Đã làm: header + thanh tab phụ huynh (`ParentTabs.jsx`), footer gọn, trang chủ mới (hero, nỗi lo, 5 bước, 3 tính năng, gia sư nổi bật lấy từ API, lời chứng thực, FAQ rút gọn, CTA, dải số liệu), `/parent` Tổng quan, `/parent/progress/log` Nhật ký buổi học, tin nhắn gộp theo tin đăng (phụ huynh), chat trực tiếp hiện riêng lẻ.

Chưa làm (cần backend): xóa/ẩn đoạn chat bằng dấu 3 chấm. Cần API ẩn phòng chat theo người dùng; lễ tân/gia sư vẫn giữ lịch sử.
Còn dùng dữ liệu mẫu: Tiến độ và Nhật ký buổi học (mock theo `studentId`), số liệu/lời chứng thực ở trang chủ.
