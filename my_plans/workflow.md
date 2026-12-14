# Workflow phát triển tính năng

Mỗi tính năng làm theo 3 giai đoạn, đặt trong 1 folder riêng tại `my_plans/`:

```
my_plans/<ten-tinh-nang>/
├── business_description.md   # Giai đoạn 1
├── design_plan.md            # Giai đoạn 2
└── checklist.md              # Giai đoạn 3 (sau khi design_plan được duyệt)
```

> **Quy tắc chung cho cả 3 file**: mỗi file được viết **từng bước**, mỗi lần chỉ ghi một lượng thay đổi vừa phải rồi dừng để người dùng phản hồi, không viết một lần cả file.

## Giai đoạn 1 — `business_description.md`

Mô tả nghiệp vụ thuần: bối cảnh, mục tiêu, khái niệm & trạng thái, quy tắc nghiệp vụ, luồng vận hành, tình huống biên, các quyết định đã chốt (gọi tên, ai chốt, ngày).

- Chưa đụng chạm code: không thiết kế bảng, không đặt tên endpoint, không thiết kế UI.
- Mỗi quy tắc nghiệp vụ chỉ giải thích đầy đủ tại **một** nơi (mục "Quy tắc nghiệp vụ"); các mục khác chỉ dẫn về đó.
- Nội dung chưa thống nhất tách riêng một mục "Chưa thống nhất" để brainstorm tiếp; không gộp lộn với quy tắc đã chốt.
- Dừng sau mỗi bước viết để người dùng phản hồi; **dừng hẳn chờ người dùng duyệt** khi nội dung nghiệp vụ ổn.

## Giai đoạn 2 — `design_plan.md`

Kế hoạch thiết kế + triển khai chi tiết, viết sau khi `business_description.md` đã được duyệt:

- **Thiết kế dữ liệu**: migration, bảng/trường mới, ràng buộc, index.
- **Bản đồ đọc/ghi DB theo thao tác**: bảng đọc, bảng ghi, khóa/nguyên tử (bắt buộc theo RULE.md).
- **Thiết kế backend**: domain/repository, service, endpoint, mã lỗi, response.
- **Thiết kế frontend**: route/menu, màn hình, API lib, component tái sử dụng.
- **Kiểm thử**: unit/service test, frontend test, E2E thủ công.
- **Thứ tự triển khai**: các bước nhỏ, mỗi bước kiểm tra ngay sau khi xong.
- **Đã chốt trước khi code**: liệt kê các quyết định thiết kế đã chốt.
- **DoD**: tiêu chí hoàn thành.
- Cũng viết **từng bước**: thêm từng mục một, người dùng xem và phản hồi ở mỗi bước; **dừng chờ người dùng duyệt** khi design ổn.

## Giai đoạn 3 — `checklist.md` (chỉ tạo sau khi `design_plan.md` được người dùng duyệt)

Checklist triển khai thực tế, bám theo "Thứ tự triển khai" của `design_plan.md`:

- Mỗi bước là một mục, mỗi task là checkbox `- [ ]` / `- [x]`.
- Đánh dấu khi hoàn thành thực sự; ghi luôn file thay đổi, kết quả kiểm tra (test pass, build pass) tại chỗ.
- Lệch so với draft (đổi tên file, đổi endpoint...) phải ghi chú ngay dưới bước.
- Kết thúc bằng mục **Verification tổng**: `mvn test`, `npm run build`, `docker compose up --build`, E2E thủ công.
- **Sau khi hoàn tất toàn bộ plan: dừng để người dùng tự kiểm thử; KHÔNG commit trước khi người dùng xác nhận duyệt** (quy tắc project).
