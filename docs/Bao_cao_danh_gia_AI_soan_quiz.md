# Đánh giá trợ lý AI soạn quiz dùng mô hình `deepseek-flash`

Ngày đo: 25/12/2026. Mã nguồn: `origin/main` tại commit `2002f1d`.

## 0. Tóm tắt và trạng thái

| Chỉ số (100 câu, 20 lượt × 5 câu) | Kết quả |
|---|---|
| Lượt gọi thành công, đủ số câu | 20/20 |
| Đáp án được đánh dấu là đúng | 100/100 |
| Câu có **thêm** một đáp án khác cũng chấp nhận được | 5 câu phải sửa, 3 câu nên sửa |
| Câu dùng được ngay | 92/100 |
| Câu bị loại | 0/100 |
| Câu dễ hơn cấp CEFR yêu cầu | 13/100 |
| Thời gian phản hồi một lượt 5 câu | trung bình 7,7 s; chậm nhất 13,6 s |
| Chi phí một lượt 5 câu | khoảng 35–104 đồng |

> **Quan trọng:** các cột đúng/sai, sửa/loại và lệch cấp là **rà soát sơ bộ bằng một trợ lý AI khác (Claude)**, chưa phải gia sư chấm. Không được đưa vào đồ án dưới tên "gia sư đánh giá". Số liệu gia sư (mục 4) và thời gian soạn thủ công (mục 5) **chưa có**.

## 1. Mô hình và lý do chọn

| Mục | Giá trị |
|---|---|
| Nhà cung cấp | DeepSeek (API tương thích OpenAI) |
| Tên mô hình khi gọi | `deepseek-flash` (tại ngày đo trỏ tới DeepSeek-V4.1-Flash-1214) |
| Tham số | `temperature = 0.4`; chế độ suy luận (thinking) để mặc định là bật; không đặt `max_tokens` |
| Cách thay mô hình | Đổi `LLM_PROVIDER`, `LLM_MODEL`, `LLM_BASE_URL`, `LLM_API_KEY` trong `.env`, không sửa mã |

Lý do chọn (nhóm cần xác nhận đúng với lý do thực tế của mình):

- Giá thấp, hợp với đồ án sinh viên (mục 3).
- Tương thích SDK OpenAI và hỗ trợ gọi công cụ (tool calling), nên dùng được ngay với AI Service.
- Độ trễ đo được nằm xa giới hạn 60 giây của Backend.

Nhóm **chưa so sánh** với mô hình khác trên cùng bộ câu, nên không kết luận đây là mô hình tốt nhất.

Lưu ý: giá trị mặc định trong `.env.example` và `ai/README.md` vẫn là `gpt-4o-mini`; cấu hình đang chạy là `deepseek-flash`.

## 2. Cấu trúc prompt

Dựng tại `ai/app/prompt.py`, dựng lại ở mỗi lượt:

| Phần | Vai trò | Nội dung |
|---|---|---|
| 1. Chỉ dẫn hệ thống | system | Vai trò trợ lý soạn quiz; câu hỏi và phương án bằng tiếng Anh, giải thích bằng tiếng Việt; bám cấp CEFR; ưu tiên kỹ năng hay sai và lâu chưa ôn; quy tắc sửa, chèn, xóa câu; mẫu JSON bắt buộc |
| 2. Danh sách kỹ năng của lớp | system | `class_skill_id`, tên, mô tả |
| 3. Ngữ cảnh học sinh | system | Mã ẩn danh, khối lớp, mục tiêu học, cấp CEFR, tỉ lệ sai từng kỹ năng, bản nháp hiện tại |
| 4. Lịch sử hội thoại | user / assistant | Tối đa 10 tin gần nhất |
| 5. Yêu cầu mới | user | Lời gia sư, tối đa 1000 ký tự |

Kèm theo một công cụ `propose_class_skill` để đề xuất kỹ năng mới khi lớp chưa có. Đầu ra được kiểm bằng Pydantic (đủ trường, đáp án thuộc A–D, cấp thuộc A1–C2). Bước này **chỉ kiểm định dạng**, không kiểm được nội dung đúng hay sai. Gia sư xem lại rồi mới lưu.

Thông tin gửi ra nhà cung cấp không gồm tên hay số điện thoại của học sinh.

## 3. Token, chi phí, thời gian và giới hạn sử dụng

### 3.1. Số đo trung bình một lượt

| | 5 câu (20 lượt) | 10 câu (4 lượt) |
|---|---|---|
| Token đầu vào | 5.026 (trong đó 4.275 trúng cache) | 3.931 (3.712 trúng cache) |
| Token đầu ra | 2.006 (trong đó 736 token suy luận) | 4.046 (1.715) |
| Số lần gọi API | 1,25 | 1,00 |
| Thời gian (trung bình / chậm nhất) | 7,7 s / 13,6 s | 15,3 s / 22,9 s |

Lượt 5 câu có đầu vào lớn hơn vì 5/20 lượt model gọi `propose_class_skill` dù lớp **đã có** kỹ năng, nên phải gọi API lần hai. Mẫu 10 câu chỉ có 4 lượt, nên con số chỉ để tham khảo.

### 3.2. Chi phí

Đơn giá theo [trang giá của DeepSeek](https://api-docs.deepseek.com/quick_start/pricing), xem ngày 25/12/2026, tính cho 1 triệu token:

| | Giờ thấp điểm | Giờ cao điểm |
|---|---|---|
| Đầu vào, trúng cache | 0,003 USD | 0,006 USD |
| Đầu vào, không trúng cache | 0,15 USD | 0,30 USD |
| Đầu ra | 0,60 USD | 1,20 USD |

Giờ cao điểm là 08:00–11:00 và 13:00–17:00 giờ Việt Nam, từ thứ Hai đến thứ Sáu (trừ ngày lễ Trung Quốc).

Chi phí một lượt, quy đổi theo tỉ giá giả định 26.500 đồng/USD:

| | Có cache, thấp điểm | Có cache, cao điểm | Không cache, thấp điểm | Không cache, cao điểm |
|---|---|---|---|---|
| 5 câu | 35 đ | 70 đ | 52 đ | 104 đ |
| 10 câu | 66 đ | 131 đ | 80 đ | 160 đ |

Tỉ lệ trúng cache khi đo cao vì các lượt chạy liên tiếp. Khi dùng thật, nên lấy cột "không cache, cao điểm" làm trần: một gia sư soạn 100 lượt 5 câu mỗi tháng tốn khoảng 10.000 đồng. Lượt có bản nháp và lịch sử hội thoại dài sẽ tốn hơn số đo ở đây.

### 3.3. Giới hạn sử dụng

| Giới hạn đang có trong mã | Giá trị |
|---|---|
| Độ dài một yêu cầu | 1.000 ký tự |
| Lịch sử gửi kèm | 10 tin, mỗi tin tối đa 2.000 ký tự |
| Số vòng gọi công cụ | 4 |
| Thời gian chờ của Backend | 60 giây |
| Quyền gọi | Gia sư sở hữu buổi học |

**Chưa có** hạn mức theo gia sư hay theo tháng. Biến `LLM_MONTHLY_BUDGET_USD` đã khai báo nhưng chưa được dùng. Hướng đề xuất (chưa cài đặt, chi tiết ở `my_plans/ai_usage_quota.md`): ghi số token mỗi lượt và đặt hạn mức token theo tháng cho từng gói gia sư.

### 3.4. Thống nhất cách tính phí

Nhà cung cấp tính phí **theo số token**, không theo lượt gọi. Trong quyển đồ án, mục 1.3.5 đã viết đúng; cần sửa câu ở mục 1.4 (`Chuong_1.md`, dòng 191):

- Cũ: "Nhà cung cấp LLM là dịch vụ trả phí theo lượt gọi, ..."
- Mới: "Nhà cung cấp LLM là dịch vụ trả phí theo số token, ..."

## 4. Chất lượng câu hỏi

### 4.1. Cách đo

- 100 câu: 5 cấp (A1, A2, B1, B2, C1) × 4 nhóm (Ngữ pháp, Từ vựng, Đọc hiểu, Giao tiếp) × 5 câu.
- Gọi đúng hàm `generate()` của AI Service, với lớp giả lập có sẵn kỹ năng, **không** có hồ sơ kỹ năng, lịch sử hay bản nháp. Chưa đo cấp C2, chức năng sửa câu và đường truyền dạng stream mà giao diện đang dùng.
- Mỗi chủ điểm chỉ chạy một lượt, mỗi cấp 20 câu, nên tỉ lệ theo cấp chỉ để tham khảo.

### 4.2. Kết quả rà soát sơ bộ (AI rà, chưa phải gia sư)

| Cấp | Số câu | Đạt | Nên sửa | Phải sửa | Loại | Dễ hơn cấp |
|---|---|---|---|---|---|---|
| A1 | 20 | 20 | 0 | 0 | 0 | 0 |
| A2 | 20 | 20 | 0 | 0 | 0 | 0 |
| B1 | 20 | 15 | 3 | 2 | 0 | 2 |
| B2 | 20 | 19 | 0 | 1 | 0 | 5 |
| C1 | 20 | 18 | 0 | 2 | 0 | 6 |
| **Tổng** | **100** | **92** | **3** | **5** | **0** | **13** |

Quy ước: **Đạt** là dùng được ngay; **Nên sửa** là còn phương án gây tranh cãi nhỏ (khác biệt Anh–Mỹ hoặc ngữ cảnh); **Phải sửa** là rõ ràng có hai đáp án đúng; **Loại** là hỏng, phải soạn lại. Danh sách từng câu có vấn đề ở `docs/evaluation/ai-quiz/preliminary_review.csv`.

### 4.3. Lỗi tiêu biểu

1. **B2, câu điều kiện:** "______ you need any further information…", đáp án "Should". Phương án "If" cũng đúng ngữ pháp, nhưng lời giải thích lại khẳng định "If" không dùng được. Đây là lỗi nặng nhất vì học sinh sẽ học sai.
2. **C1, đảo ngữ:** "Seldom ______ such a convincing argument…", đáp án "have I heard". "did I hear" cũng đúng.
3. **C1, collocation:** "cast doubt" và "threw doubt" đều dùng được.
4. **Độ khó:** ở B2–C1, nhiều câu giao tiếp có phương án nhiễu thô lỗ quá lộ, học sinh trình độ thấp hơn vẫn chọn đúng.
5. **Vị trí đáp án lệch:** A 31, B 44, C 20, D chỉ 5. Màn làm quiz chưa xáo trộn phương án, nên học sinh có thể đoán theo vị trí.

Cả 100 câu đều được mô hình tự gắn đúng nhãn CEFR đã yêu cầu. Vì vậy **nhãn CEFR của mô hình không dùng làm bằng chứng về độ khó được**. Không có câu trùng nhau.

### 4.4. Đánh giá của gia sư (chưa thực hiện)

Phiếu chấm trống: `docs/evaluation/ai-quiz/tutor_sheet.csv` (100 câu, không kèm nhận xét của AI để tránh ảnh hưởng người chấm). Gia sư điền:

- `verdict`: Đạt / Nên sửa / Phải sửa / Loại
- `level_fit`: Đúng cấp / Thấp hơn / Cao hơn
- `fix_seconds`: số giây đọc và sửa câu đó
- `note`: lý do

Sau đó chạy `python docs/evaluation/ai-quiz/summarize.py --tutor` để ra bảng.

## 5. So sánh thời gian soạn với cách thủ công (chưa đo)

Cách đo đề xuất: một gia sư soạn 2 bộ 10 câu tự tay và 2 bộ 10 câu bằng trợ lý, cùng cấp và kỹ năng tương đương, đổi thứ tự giữa hai cách. Bấm giờ từ lúc bắt đầu đến khi bộ câu đủ để giao.

| Bộ | Cấp / kỹ năng | Thủ công (phút) | Với AI: chờ sinh (phút) | Với AI: rà và sửa (phút) | Với AI: tổng |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |

Hiện chỉ có số đo thời gian máy: khoảng 0,26 phút cho 10 câu. Con số này **chưa gồm** thời gian gia sư rà soát, nên chưa thể kết luận tiết kiệm bao nhiêu.

## 6. Kết luận và đề xuất

Mô hình đủ nhanh, rẻ và cho đầu ra đúng định dạng. Chất lượng đủ làm **bản nháp**, chưa đủ để giao thẳng cho học sinh, nhất là từ B1 trở lên. Bước gia sư duyệt vẫn cần giữ.

Đề xuất theo thứ tự ưu tiên:

1. Bổ sung vào prompt: tự kiểm tra rằng chỉ có đúng một phương án chấp nhận được, và phân bố đều vị trí đáp án (hoặc xáo trộn phương án ở mã).
2. Bổ sung mô tả yêu cầu cho từng cấp B2–C1, đặc biệt về độ hợp lý của phương án nhiễu.
3. Sửa việc gọi `propose_class_skill` khi lớp đã có kỹ năng để bớt một lần gọi API.
4. Ghi số token mỗi lượt và đặt hạn mức theo tháng.
5. Cho gia sư chấm `tutor_sheet.csv` và đo thời gian ở mục 5.

Các đề xuất 1–3 chưa được cài đặt và chưa được đo lại.

## 7. Đoạn đề xuất chèn vào quyển đồ án

**Chương 1 hoặc Chương 3 (mục ngắn về mô hình):**

> Trợ lý soạn quiz dùng mô hình `deepseek-flash` của DeepSeek qua API tương thích OpenAI, chọn vì chi phí thấp, hỗ trợ gọi công cụ và thời gian phản hồi ngắn; nhóm chưa so sánh có hệ thống với mô hình khác. Prompt gồm chỉ dẫn hệ thống, danh sách kỹ năng của lớp, ngữ cảnh ẩn danh của học sinh, tối đa 10 tin hội thoại gần nhất và yêu cầu của gia sư. Nhà cung cấp tính phí theo số token. Đo ngày 25/12/2026, một lượt soạn 5 câu dùng trung bình khoảng 5.000 token đầu vào và 2.000 token đầu ra, chi phí khoảng 35–104 đồng. Hệ thống giới hạn độ dài yêu cầu, lịch sử hội thoại và thời gian chờ; hạn mức theo gia sư chưa được cài đặt.

**Chương 4 (sau TC-12, chỉ dùng sau khi gia sư đã chấm; điền số của gia sư):**

> Nhóm sinh 100 câu thuộc bốn nhóm kỹ năng, cấp A1 đến C1, và nhờ gia sư chấm. Tỉ lệ dùng được ngay là [..]%, phải sửa [..]%, bị loại [..]%, lệch cấp [..]%. Thời gian phản hồi trung bình cho 5 câu là 7,7 giây. Soạn 10 câu thủ công mất [..] phút, soạn với trợ lý gồm cả rà soát mất [..] phút.

## Phụ lục: chạy lại phép đo

```bash
# cần các gói trong ai/requirements.txt và LLM_* trong .env; mỗi lần chạy có tốn phí API
python docs/evaluation/ai-quiz/run_eval.py     # ghi đè results.json
python docs/evaluation/ai-quiz/summarize.py
```

Kết quả sinh không tất định: chạy lại sẽ ra câu khác, và `preliminary_review.csv` chỉ khớp với `results.json` hiện tại.
