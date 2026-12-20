# Section 2 — Người 2: Làm cái gì + Làm như thế nào (phần đầu) (slide 7-12)

Xem bố cục tổng thể và phân công đầy đủ tại `bo_cuc_slide.md`.
Nguồn nội dung: `Chuong 2/Muc_2.1/Muc_2.1.md` (yêu cầu), `Chuong 3/Chuong_3.md` (kiến trúc), ảnh ở `Chuong 2/Muc_2.2/UC_Diagram`, `Chuong 2/Muc_2.4/Class_Diagram`, `Chuong 2/Muc_2.6/ERD_Diagram`.

Quy ước thiết kế chung cho cả 6 slide: nền trắng/tối giản, 1 ý chính/slide, chữ đủ lớn để đọc từ xa, không chèn ghi chú kỹ thuật nội bộ (quy tắc nghiệp vụ, mã FR/BR...) lên slide — chỉ giữ trong phần nói hoặc để trả lời khi phản biện hỏi. Dùng 2 màu chủ đạo xuyên suốt để phân biệt hai mảng nghiệp vụ: **xanh dương = Vận hành**, **xanh lá = Giảng dạy** (khớp cách chia ở 2.1.1), lặp lại màu này ở các slide sau cho nhất quán.

---

## Slide 7 — Phạm vi hệ thống

**Nội dung:**
- 1 câu định vị: EnglishPath là nền tảng Web phục vụ **một** trung tâm gia sư tiếng Anh 1-1 (single-tenant)
- 7 cổng truy cập theo tác nhân: Khách, Phụ huynh, Gia sư, Học sinh, Nhân viên hỗ trợ, Kế toán, Quản trị viên
- Quy trình nghiệp vụ tổng thể — 5 giai đoạn: **Chuẩn bị nguồn gia sư → Ghép phụ huynh với gia sư → Dạy thử & chốt lớp → Giảng dạy → Thu phí**

**Cách thiết kế:**
- Trung tâm slide: sơ đồ pipeline ngang 5 bước (icon tròn + nhãn ngắn, mũi tên nối), mỗi bước 2-4 chữ, không mô tả chi tiết
- Dải icon nhỏ phía trên pipeline thể hiện 7 tác nhân/cổng (mỗi icon 1 vai trò, không cần mô tả trách nhiệm)
- Tô màu bước 1-3 (chuẩn bị, ghép lớp, dạy thử) theo xanh dương (vận hành), bước 4 (giảng dạy) theo xanh lá, bước 5 (thu phí) giữ xanh dương
- Không đưa 3 cách ghép lớp hay quy tắc nghiệp vụ lên slide — để lại cho phần nói hoặc Q&A

---

## Slide 8 — Yêu cầu chức năng & phi chức năng

**Nội dung:**
- Nhóm chức năng theo 8 module nghiệp vụ (không liệt kê hết từng FR): Tài khoản & nhân sự · Hồ sơ gia sư · Yêu cầu lớp & lớp học · Nhắn tin & hợp đồng · Học tập & quiz · Thanh toán · Khiếu nại & giao dịch bất thường · Theo dõi & báo cáo
- Nhấn mạnh 2 chức năng đặc trưng của đồ án: **AI hỗ trợ soạn quiz** và **Elo + ôn tập ngắt quãng (SM-2)**
- Phi chức năng chọn lọc 3-4 mục nổi bật: xác thực/phân quyền (JWT, vai trò), bảo vệ thông tin liên hệ trong chat, toàn vẹn thanh toán (không ghi nhận trùng giao dịch), truy vết thao tác (audit log)

**Cách thiết kế:**
- Bố cục 2 cột: cột trái là lưới 8 icon (1 icon/module, nhãn ngắn) cho yêu cầu chức năng; cột phải là 3-4 thẻ (badge) ngắn cho phi chức năng
- 2 chức năng đặc trưng (AI soạn quiz, Elo + SM-2) làm nổi bật bằng khung viền hoặc màu nhấn khác với các module còn lại
- Không đưa mã FR-xx/NFR-xx hay bảng chi tiết lên slide; giữ số liệu đầy đủ (38 FR, 9 NFR) trong phần nói nếu cần

---

## Slide 9 — Kiến trúc tổng thể

**Nội dung:**
- Hình 3.1 — sơ đồ khối hệ thống: 3 khối tự phát triển (Frontend React, Backend Spring Boot theo kiểu **Modular Monolith** gồm 14 module, AI Service FastAPI), 3 khối hạ tầng (PostgreSQL, MinIO, Rocket.Chat), 3 dịch vụ ngoài (LLM, PayOS, Google OAuth)
- 1 ràng buộc đáng nói: mọi lời gọi API từ trình duyệt chỉ tới Backend; PostgreSQL là nguồn sự thật duy nhất của mọi trạng thái nghiệp vụ

**Cách thiết kế:**
- Hình `Chuong 3/Diagram/Hinh_3.1.png` chiếm phần lớn slide (dùng ảnh gốc, không chụp màn hình mờ), vì sơ đồ đã tự giải thích được các khối và hướng gọi
- 1-2 dòng chú thích ngắn đặt bên dưới hoặc cạnh hình, không diễn giải lại từng mũi tên
- Giữ chi tiết 14 module Backend, các ADR kiến trúc để trả lời khi phản biện hỏi sâu, không liệt kê trên slide

---

## Slide 10 — Use case tổng quát

**Lưu ý:** ảnh gốc `Chuong 2/Muc_2.2/UC_Diagram/UC tong quan - EnglishPath.png` là sơ đồ dọc với 7 tác nhân và ~28 use case — chiếu nguyên bản lên 1 slide sẽ quá dài, chữ nhỏ không đọc được. Không dùng trực tiếp ảnh này cho slide.

**Nội dung:**
- Vẽ lại (PowerPoint/Figma) một bản **rút gọn, bố cục ngang (landscape)** riêng cho slide: 7 tác nhân xếp quanh viền, mỗi tác nhân chỉ nối tới **2-3 use case tiêu biểu nhất** thay vì tất cả, ví dụ:
  - Phụ huynh → Đăng tin tìm gia sư, Nhắn tin trao đổi lớp học
  - Gia sư → Soạn và giao quiz, Thanh toán phí nhận lớp
  - Học sinh → Làm quiz, Ôn tập ngắt quãng câu hỏi đã lưu
  - Nhân viên hỗ trợ → Duyệt hồ sơ gia sư, Tiếp nhận và giải quyết khiếu nại
  - Kế toán → Xử lý giao dịch bất thường
  - Quản trị viên → Xem thống kê hợp đồng
- Giữ khung hệ thống "EnglishPath" ở giữa như ảnh gốc để vẫn đúng tinh thần sơ đồ use case

**Cách thiết kế:**
- Bố cục ngang 16:9, actor 2 bên trái/phải, use case ở giữa, đủ to để đọc từ xa — ưu tiên dễ nhìn hơn là đầy đủ
- Không liệt kê lại use case bằng text riêng (đã nói miệng ở slide 7-8); chỉ nói lướt khi trình bày
- Không cần chuẩn bị phụ lục ảnh gốc — ai cần xem chi tiết đầy đủ thì tra trong quyển đồ án

---

## Slide 11 — Class diagram cốt lõi

**Nội dung:**
- Chọn 1 trong 6 nhóm lớp phân tích làm đại diện: **Học tập – Quiz – Ôn tập** (`CD-PT-5_Hoc_tap_quiz_va_on_tap.png`), vì đây là mảng thể hiện rõ nhất điểm đặc trưng của đồ án (AI soạn câu hỏi, Elo, SM-2)
- 1 câu dẫn: "đây là 1 trong 6 nhóm lớp phân tích của hệ thống, nhóm chọn trình bày mảng trọng tâm nhất"

**Cách thiết kế:**
- Hình chiếm phần lớn slide, căn giữa
- Không giải thích từng thuộc tính/quan hệ nếu không được hỏi; chỉ nêu tên các lớp chính (Quiz, Câu hỏi, Elo, Thẻ ôn tập…) khi trình bày miệng
- Không cần chuẩn bị phụ lục 5 ảnh còn lại — nếu phản biện hỏi về mảng khác thì mở quyển đồ án tra trực tiếp

---

## Slide 12 — ERD cốt lõi

**Nội dung:**
- ERD tương ứng cùng mảng với slide 11: **Học tập – Quiz – Ôn tập** (`ERD-5_Hoc_tap_quiz_va_on_tap.png`), giữ mạch nội dung nhất quán (lớp phân tích → bảng dữ liệu)

**Cách thiết kế:**
- Bố cục giống slide 11 để tạo cảm giác liền mạch (cùng vị trí hình, cùng cỡ chữ chú thích)
- Chỉ nêu tên các bảng cốt lõi khi trình bày (quiz, questions, elo/rating, review_cards…), không đọc hết cột
- Không cần chuẩn bị 5 ERD còn lại — nếu phản biện hỏi về mảng khác thì mở quyển đồ án tra trực tiếp
