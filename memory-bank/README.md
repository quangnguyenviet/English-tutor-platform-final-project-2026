# EnglishPath Memory Bank

Bộ tài liệu này giúp khôi phục ngữ cảnh project giữa các phiên làm việc. Nội dung là bản tóm tắt có cấu trúc, không thay thế source code, test, migration hay tài liệu nghiệp vụ gốc.

## Thứ tự đọc
1. `projectbrief.md` — mục tiêu và phạm vi.
2. `productContext.md` — vấn đề, giá trị và luồng người dùng.
3. `systemPatterns.md` — kiến trúc và quy ước kỹ thuật.
4. `techContext.md` — công nghệ, môi trường và lệnh chạy.
5. `progress.md` — trạng thái, việc còn lại và điểm cần xác minh.
6. `activeContext.md` — phiên làm việc gần nhất.

## Nguyên tắc cập nhật
- Chỉ ghi thông tin có thể truy nguồn hoặc đánh dấu rõ là cần xác minh.
- Sau task lớn, cập nhật `activeContext.md` và `progress.md`.
- Nếu code và Memory Bank mâu thuẫn, code/tài liệu quy định hiện hành là nguồn đúng; sau đó cập nhật Memory Bank.
- Không ghi secret, token, mật khẩu thật hoặc dữ liệu cá nhân vào đây.
