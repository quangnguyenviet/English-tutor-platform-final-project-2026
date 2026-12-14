# Quy ước viết tài liệu Use Case

## 1. Mục đích

Tài liệu Use Case của EnglishPath mô tả nghiệp vụ ở mức người dùng và hệ thống. Nội dung phải ngắn gọn, dễ đọc và tập trung vào cách chức năng được sử dụng.

## 2. Cấu trúc bắt buộc

Mỗi Use Case chỉ sử dụng các phần sau, theo đúng thứ tự:

```text
Use Case:
Actor:
Description:
Preconditions:
Postconditions:
Main Flow
Alternative Flow
Exception
```

Có thể trình bày bằng tiêu đề Markdown tương ứng:

```markdown
# UC-XX: Tên use case

## Use Case:
## Actor:
## Description:
## Preconditions:
## Postconditions:
## Main Flow
## Alternative Flow
```

## 3. Nguyên tắc nội dung

- Viết bằng tiếng Việt.
- Mô tả ở mức nghiệp vụ, theo góc nhìn người dùng và kết quả mong muốn.
- Chỉ mô tả actor, hành động, phản hồi của hệ thống, điều kiện và kết quả.
- Main Flow viết theo các bước tuần tự, đánh số rõ ràng.
- Alternative Flow chỉ ghi các trường hợp thay thế hoặc ngoại lệ thực tế cần xử lý.
- Nội dung ngắn gọn, không giải thích dài dòng ngoài luồng nghiệp vụ.
- Dùng tên nút hoặc hành động quen thuộc với người dùng, ví dụ: **Bắt đầu**, **Làm tiếp**, **Nộp bài**, **Thử lại**.

## 4. Nội dung không được đưa vào

Không đưa các thông tin sau vào tài liệu Use Case nghiệp vụ:

- Endpoint hoặc URL API.
- Request, response hoặc mã HTTP.
- Tên bảng database, migration, khóa ngoại hoặc câu lệnh SQL.
- Tên class, service, repository, component hoặc file mã nguồn.
- Chi tiết frontend/backend.
- Cấu trúc JSON hoặc kiểu dữ liệu kỹ thuật.
- Chi tiết triển khai, thuật toán hoặc cơ chế nội bộ không cần thiết cho nghiệp vụ.
- Tiêu chí nghiệm thu riêng nếu không được yêu cầu.
- Các mục mở rộng như phân quyền kỹ thuật, trạng thái giao diện chi tiết hoặc lịch sử phiên bản nếu không được yêu cầu.

## 5. Quy tắc viết từng phần

### Use Case

Ghi mã và tên chức năng ngắn gọn.

Ví dụ:

```text
UC-ST-08: Học sinh làm quiz
```

### Actor

Chỉ ghi người hoặc hệ thống trực tiếp tham gia nghiệp vụ.

Ví dụ:

```text
Học sinh.
```

### Description

Tóm tắt mục đích và kết quả chính của chức năng trong một đoạn ngắn.

### Preconditions

Ghi các điều kiện phải có trước khi bắt đầu, thường từ 3 đến 5 ý. Không ghi chi tiết kỹ thuật xác thực hoặc dữ liệu nội bộ.

### Postconditions

Ghi những kết quả đạt được sau khi luồng chính hoàn tất. Tập trung vào kết quả nghiệp vụ và thay đổi mà người dùng có thể nhận biết.

### Main Flow

- Bắt đầu từ hành động của actor.
- Mô tả phản hồi tương ứng của hệ thống.
- Kết thúc bằng kết quả nghiệp vụ.
- Đánh số theo trình tự 1, 2, 3...
- Không chèn mã nguồn hoặc API vào các bước.

### Alternative Flow

- Mỗi trường hợp bắt đầu bằng mã như `A1`, `A2`, `A3`.
- Dùng cho trường hợp người dùng chọn hướng xử lý khác với luồng chính, ví dụ làm tiếp, làm lại hoặc nộp thiếu.
- Nêu điều kiện xảy ra, cách hệ thống xử lý và kết quả cuối cùng.
- Không biến Alternative Flow thành danh sách mọi lỗi kỹ thuật có thể xảy ra.

### Exception

- Dùng cho trường hợp bất thường hoặc lỗi khiến luồng chính không thể tiếp tục bình thường.
- Mỗi trường hợp bắt đầu bằng mã như `E1`, `E2`, `E3`.
- Chỉ ghi các ngoại lệ nghiệp vụ quan trọng, ví dụ quiz không còn khả dụng, dữ liệu không hợp lệ, lỗi kết nối hoặc phiên đăng nhập hết hạn.
- Nêu rõ thông báo hoặc hướng xử lý dành cho người dùng.

## 6. Độ dài khuyến nghị

- Use Case, Actor: 1 dòng.
- Description: 1–3 câu.
- Preconditions: khoảng 3–6 ý.
- Postconditions: khoảng 3–6 ý.
- Main Flow: khoảng 6–12 bước.
- Alternative Flow: khoảng 1–4 trường hợp, mỗi trường hợp 2–4 bước.
- Exception: khoảng 1–4 trường hợp, mỗi trường hợp 1–3 bước.

Nếu nghiệp vụ đơn giản hơn, ưu tiên viết ngắn hơn; không cố kéo dài tài liệu.

## 7. Checklist trước khi hoàn tất

- [ ] Có đủ 8 phần bắt buộc.
- [ ] Viết hoàn toàn bằng tiếng Việt.
- [ ] Nội dung tập trung vào nghiệp vụ.
- [ ] Không có API, database hoặc chi tiết code.
- [ ] Main Flow được đánh số tuần tự.
- [ ] Alternative Flow có mã A1, A2...
- [ ] Exception có mã E1, E2...
- [ ] Actor và hệ thống được phân biệt rõ.
- [ ] Nội dung đủ ngắn để người đọc nghiệp vụ dễ sử dụng.
