# Mô tả nghiệp vụ — Quản lý hội thoại (Quản trị viên)

> Trạng thái: **đang thảo luận** — chưa duyệt. Ghi chú: file này viết từng bước, dừng chờ phản hồi sau mỗi bước.

## 1. Bối cảnh

- Hệ thống có kênh nhắn tin trực tiếp **phụ huynh ↔ gia sư** để trao đổi trước khi chốt lớp học. Hội thoại chạy trong các **phòng chat**:
  - **Trực tiếp (DIRECT)**: mở khi một bên tự chọn nhắn tin với người còn lại.
  - **Từ tin đăng (APPLICATION)**: mở khi phụ huynh duyệt đơn ứng tuyển (hoặc gia sư ứng tuyển) từ một tin tìm gia sư.
- Nhân sự (Lễ tân, Admin) **không được tham gia hội thoại** — chỉ được **xem chỉ đọc** nội dung phụ huynh – gia sư nói với nhau, nhằm:
  - theo dõi tiến trình (đề xuất lớp học, PII bị chặn, lớp dạy thử),
  - can thiệp khi có vấn đề (kiểm duyệt, xác nhận/hủy lớp dạy thử).
- Hiện tại trang **Quản lý hội thoại của Admin** (route `/admin/chat`, dùng chung trang với Lễ tân) trình bày theo 5 tab phẳng: Tin đăng, Phòng chat, Kiểm duyệt, Lớp dạy thử, Bảng phí.
  - Tab "Phòng chat" chỉ là **danh sách 1 cột**: mỗi phòng là một dòng; muốn xem nội dung hội thoại phải bấm "Xem hội thoại" mở popup.
  - Không có: tìm kiếm, phân trang, xem nhanh nội dung hội thoại, ngữ cảnh bên cạnh hội thoại (tin liên quan, đề xuất, sự kiện kiểm duyệt của chính phòng đó).

## 2. Mục tiêu

Làm lại trang quản lý hội thoại của Admin theo hướng quản trị hội thoại kiểu **Chatwoot** (màn "Conversations"):

1. **Tách rõ hai khu vực trên cùng một màn**: bên trái là **danh sách hội thoại** (lọc, sắp xếp, đếm trạng thái), bên phải là **chi tiết hội thoại đang chọn** (nội dung chỉ đọc + ngữ cảnh của hội thoại đó). Không phải mở popup như hiện tại.
2. **Quản trị được ở tầm danh sách**: lọc theo trạng thái (đề xuất đang chờ / đã có lớp / tin bị chặn), tìm kiếm theo tên phụ huynh / gia sư, xem trước được tin nhắn cuối cùng.
3. **Ngữ cảnh hội thoại tập trung tại 1 nơi**: khi chọn 1 hội thoại, thấy đủ nội dung hội thoại, đề xuất lớp học, sự kiện kiểm duyệt, tin đăng/lớp liên quan mà không phải chuyển tab.
4. **Giữ nguyên tính năng hiện có**: duyệt tin đăng, ghi nhận kiểm duyệt PII, xác nhận/hủy lớp dạy thử, xem lịch sử bảng phí (các nghiệp vụ này có thể được tổ chức lại trong bố cục mới).
