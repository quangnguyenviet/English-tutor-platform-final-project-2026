# Kế hoạch: Ôn tập ngắt quãng theo SM-2 (bỏ bộ thẻ, bỏ tab riêng)

Nhánh: `feature/student-role-completion`. **Trạng thái: CHỜ DUYỆT PLAN — chưa code.**

## 1. Hiện trạng (đã đọc code)

- `SpacedRepetitionScheduler`: lịch cố định Again 1 phút / Hard 6 phút / Good 10 phút / Easy 5 ngày; không có hệ số dễ, không giãn dần.
- Luồng 2 bước: `POST /students/me/reviews/{cardId}/answer` (chọn đáp án) rồi `POST .../rate` (tự chọn Again/Hard/Good/Easy).
- `review_cards` copy nội dung câu hỏi (snapshot), thuộc `review_decks`; thẻ chưa có khoá chống trùng theo câu gốc (`existsReviewCardForQuestion` chỉ kiểm tra khi trả lời quiz).
- Câu sai trong quiz tự thêm thẻ khi bật `autoReviewWrong` (`StudentPortalService` ~dòng 447).
- Giao diện: tab "Ôn tập ngắt quãng" (`/student/spaced-repetition`, `SpacedRepetitionSession.jsx`) + modal cài đặt (đã gọn lại, còn công tắc và quản lý bộ thẻ).

## 2. Thuật toán SM-2 (đã chốt)

Mỗi thẻ: `EF` (bắt đầu 2.5, tối thiểu 1.3), `repetitions` n, `interval` I (ngày).

| Kết quả | q |
|---|---|
| Đúng, trả lời < 3 giây | 5 |
| Đúng, 3–8 giây | 4 |
| Đúng, > 8 giây | 3 |
| Sai, trả lời < 3 giây (đoán bừa) | 1 |
| Sai, từ 3 giây trở lên | 2 |

- q ≥ 3: n=0 → I=1; n=1 → I=6; còn lại I = round(I × EF); sau đó n += 1.
- q < 3: n = 0, I = 1, `lapses` += 1, EF không đổi.
- EF' = max(1.3, EF + 0.1 − (5−q)(0.08 + (5−q)×0.02)).
- I tối đa 180 ngày.
- Hạn ôn `next_review` = 00:00 (giờ Việt Nam) của ngày đến hạn, để mọi thẻ đến hạn hiện từ sáng.
- Không có trạng thái "đã thuộc"; chỉ hiện nhãn khi I ≥ 30 ngày.
- Sai trong phiên: thẻ xếp lại cuối phiên một lần (chỉ để xem đáp án), không tính thêm lần sai.

## 3. Thay đổi dữ liệu (migration V-mới)

- `review_cards` thêm: `easiness_factor numeric(3,2) default 2.50`, `repetitions smallint default 0`, `lapses smallint default 0`, `source_question_id bigint` (+ UNIQUE `(student_id, source_question_id)` khi không null).
- Dùng lại `review_interval_seconds` làm I (lưu theo giây, quy đổi từ ngày). `last_rating` giữ nguyên cột nhưng không còn dùng (hoặc lưu q dạng chuỗi — chốt khi code).
- Dữ liệu cũ: EF=2.5, n=0, `next_review = now()`; thẻ trùng `question_text` của cùng học viên được gộp hoặc để `source_question_id` NULL.
- Bộ thẻ: giữ bảng `review_decks` và bộ mặc định ẩn (thẻ vẫn cần `deck_id` NOT NULL); gỡ hẳn ở đợt sau.
- `spaced_repetition_reviews`: thêm `quality smallint`, `response_ms int`, `ef_before/after` (hoặc chỉ `quality` + `response_ms`) để có lịch sử.

## 4. Backend

- `SpacedRepetitionScheduler` viết lại theo SM-2: `schedule(state, q, now)` trả EF, n, I, next_review. Test mới thay `SpacedRepetitionSchedulerTest` (bảng q 1–5, giới hạn EF 1.3, trần 180 ngày, mốc 00:00 giờ VN).
- Hàm map `q` từ (đúng/sai, response_ms) đặt cùng chỗ để test.
- API:
  - `POST /students/me/reviews/{cardId}/answer` nhận `{selectedAnswer, responseMs}` (server kẹp responseMs trong 0–120000), chấm đúng/sai, tính q, cập nhật lịch ngay, trả `{correct, correctAnswer, explanation, nextReview, intervalDays}`. Gộp bước `rate` (bỏ endpoint `/rate`).
  - `GET /students/me/reviews/due?limit=20`: thẻ `next_review <= now`, quá hạn lâu nhất lên trước; bỏ tham số `deckId`.
  - `GET /students/me/reviews/stats`: số thẻ đến hạn hôm nay, tổng số thẻ, số thẻ thưa (I ≥ 30 ngày). Dùng cho nút hiển thị "N thẻ đến hạn".
  - Bỏ `deckId` khỏi các endpoint review; endpoint quản lý bộ thẻ để nguyên (không dùng nữa) rồi gỡ sau.
- Câu sai trong quiz: nếu đã có thẻ cùng `source_question_id` thì tính như quên (n=0, I=1, lapses+1), không tạo thẻ mới. Làm lại quiz (kế hoạch `quiz_retake`) vẫn không sinh/đổi thẻ.
- Xáo thứ tự đáp án A–D thực hiện ở frontend (backend vẫn trả đáp án gốc, chấm theo nội dung đáp án đã chọn).

## 5. Frontend

- `StudentExercises.jsx`: nút "Ôn tập ngắt quãng" kèm số thẻ đến hạn (gọi `reviews/stats`), mở phiên ôn.
- Phiên ôn (viết lại từ `SpacedRepetitionSession.jsx`, giữ route `/student/exercises/review`): một thẻ mỗi màn hình, chọn đáp án → hiện đúng/sai + giải thích + "Ngày ôn lại" → "Tiếp tục". Không còn nút Again/Hard/Good/Easy. Tối đa 20 thẻ mỗi phiên; hết thẻ thì hiện "Hôm nay đã xong" kèm ngày có thẻ kế tiếp.
- Đo thời gian từ lúc thẻ hiển thị đến lúc chọn đáp án (`performance.now()`), gửi `responseMs`.
- Bỏ mục menu "Ôn tập ngắt quãng" (`studentMenu.js`); route cũ `/student/spaced-repetition` redirect về `/student/exercises`.
- Modal cài đặt chỉ còn công tắc "Tự thêm câu sai" (bỏ phần bộ thẻ); `ReviewSettingsPanel.jsx` rút gọn.
- Giao diện theo golden reference, tiếng Việt, hỗ trợ dark mode, lucide-react.

## 6. Thứ tự thực hiện

1. Migration + cập nhật seed/dev data.
2. `SpacedRepetitionScheduler` SM-2 + unit test.
3. Repository/Service/Controller: answer gộp, due, stats, chống trùng thẻ.
4. Frontend: API client, trang phiên ôn mới, nút trong Bài tập, bỏ menu + redirect, rút gọn cài đặt.
5. Chạy test backend, build frontend, kiểm tra tay các tình huống: thẻ mới, đúng nhanh/chậm, sai, sai lại câu đã có thẻ, hết thẻ.

## 7. Cần xác nhận khi duyệt

- ~~Sai < 3 giây → q=1, còn lại q=2~~ — **đã chốt**: sai nhanh q=1, sai sau khi suy nghĩ q=2.
- Giữ lại bộ mặc định ẩn cho đến khi gỡ hẳn `review_decks`.
