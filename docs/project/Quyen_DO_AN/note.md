# Ghi chú: những chỗ trong quyển còn lệch hoặc còn thiếu

Cập nhật 13/12/2026, đối chiếu mã nguồn `dev` tại commit `82911c8`. Bản ghi chú cũ (ôn tập ngắt quãng, commit `2a69138`) đã xử lý xong: Mở đầu, Chương 1 (1.2.2, 1.3.4), Chương 2 (2.1 FR-24) và Phụ lục CSDL đã viết theo SM-2 hiện tại. Lưu ý: mã đã đổi so với ghi chú cũ (lần đúng thứ hai sau 3 ngày chứ không phải 6 ngày, tối đa 60 ngày chứ không phải 180 ngày, câu sai đến hạn ôn ngay).

## Quyển khác mã nguồn

| Chỗ | Quyển | Mã `82911c8` | Cần làm |
|---|---|---|---|
| Minh chứng khi giải quyết khiếu nại (BR-20, UC-09) | Bắt buộc (sinh viên chốt Q1) | Không bắt buộc, form giải quyết chưa có ô tải tệp | Nhóm sửa mã, hoặc Chương 4 ghi rõ chỗ lệch |
| Tách người lập, người duyệt (BR-22) | Áp dụng cho khoản chi | Chỉ chặn với khoản hoàn tiền và đơn giao dịch bất thường; tiền công gia sư không kiểm tra | Nhóm sửa mã, hoặc thu hẹp BR-22 |
| Tên "Giao dịch bất thường" trên giao diện | Quyển tách "giao dịch thanh toán lệch" (FR-27) và "đơn giao dịch bất thường" (UC-10) | Menu kế toán dùng cùng một tên cho cả hai trang | Đổi tên menu trang PayOS, hoặc giữ cách gọi trong quyển |
| Trạng thái lớp `LOCKED` | Không nhắc | Có trong ràng buộc CHECK nhưng không được gán | Không cần, Phụ lục đã ghi |
| Cột `rating`, `last_rating` | Phụ lục ghi "không ghi" | Còn trong lược đồ, mã không ghi | Không cần |
| Bảng 1.1, phí nhận lớp | 25–50% học phí tháng đầu | `claims.csv` ghi 30–40% (khảo sát Bảo Châu) | Sinh viên kiểm tra lại số khảo sát và sửa một trong hai |

## Hình cần vẽ lại trên Visual Paradigm

Mỗi hình có ghi chú `[MISSING]` ngay dưới hình trong quyển, nêu rõ cần sửa gì.

- Chương 2: máy trạng thái 2.11–2.13, vẽ mới 2.14 (khiếu nại), 2.15 (giao dịch bất thường); CD-PT-3, 4, 6; CD-TK-3, 4, 5, 6; ERD-3, 4, 6.
- Chương 3: Hình 3.2 (phụ thuộc module, nay 14 module và có vòng); vẽ mới Hình 3.3 (tuần tự soạn quiz với AI), Hình 3.4 (tuần tự thanh toán PayOS).

## Còn chờ sinh viên

- Lý do trong `docs/decisions.md` còn `[MISSING]` (SM-2, UC-10, minh chứng bắt buộc, gộp migration ngày 12/12/2026).
- Đánh số lại hình, bảng toàn quyển (giai đoạn 7); hiện số hình 2.16–2.18 ở 2.5 trùng với 2.4.
- Chương 2 mục 2.2, 2.5 chưa sửa theo yêu cầu.
