# Kế hoạch: Học sinh làm lại quiz nhiều lần (có/không tính Elo)

Nhánh: `feature/quiz-retake` (rẽ từ `dev`). **Trạng thái: CHỜ DUYỆT PLAN — chưa code.**

## 1. Hiện trạng (đã đọc code)

- `quiz_answers` có `UNIQUE (student_id, question_id)` → mỗi học sinh chỉ trả lời **một lần** mỗi câu. Đây là chốt chặn chính.
- `StudentPortalService.answer()` idempotent theo (học sinh, câu): gọi lại trả kết quả cũ. `startAttempt()` với quiz `COMPLETED` chỉ trả `completed=true`.
- Elo cập nhật **từng câu** (`EloCalculator.apply`, K=32, độ khó theo CEFR), ghi `elo_before/after/change` vào `quiz_answers` và `students.elo`.
- Những chỗ khác đọc `quiz_answers` và sẽ bị ảnh hưởng nếu có nhiều lượt: `countAnswers`, `findNextQuestion`, `summarize`/`getResult`, truy vấn danh sách quiz (tiến độ), `lastEloChange` (dashboard), view `v_student_skill_stats`, `SkillProfileRepository`, sinh thẻ ôn `review_cards`.

## 2. Làm lại có tính Elo không? — Phương án

| PA | Mô tả | Ưu | Nhược |
|---|---|---|---|
| A | **Lần đầu tính Elo; các lần làm lại KHÔNG tính** (chế độ luyện tập) | Elo phản ánh năng lực thật; không "cày" Elo bằng cách nhớ đáp án; đơn giản, dễ giải thích | Làm lại không có "thưởng" Elo |
| B | Mọi lần đều tính Elo đầy đủ | Đơn giản | Làm lại cùng đề → nhớ đáp án → Elo phồng giả. **Loại** |
| C | Làm lại tính Elo với K giảm dần (×0.5, ×0.25…) | Có động lực | Vẫn bị cày; phức tạp, khó giải thích với phụ huynh/gia sư |

**Đề xuất: PA A.** Lý do: Elo dùng để đánh giá trình độ và chọn độ khó; cùng một đề lặp lại không còn đo năng lực. Làm lại phục vụ **ôn luyện**, đo bằng điểm số/tiến bộ giữa các lượt (lượt 1 → lượt n), không bằng Elo.

## 3. Quyết định thiết kế (theo PA A)

| Điểm | Quyết định |
|---|---|
| Khi nào được làm lại | Quiz `COMPLETED` của chính học sinh. `EXPIRED`/`DRAFT` không. Quiz giữ nguyên `COMPLETED`, làm lại không mở lại trạng thái |
| Giới hạn số lần | Không giới hạn (cấu hình sau nếu cần: `app.quiz.max-attempts`) |
| Lượt làm | Bảng mới `quiz_attempts` (`quiz_id, student_id, attempt_no, status IN_PROGRESS/COMPLETED, started_at, completed_at, correct_count, total_questions, counts_for_elo`). Lượt 1 `counts_for_elo = true`, từ lượt 2 `false` |
| `quiz_answers` | Thêm `attempt_id`; đổi UNIQUE thành `(attempt_id, question_id)`. Dữ liệu cũ backfill vào lượt 1 (mỗi cặp quiz+học sinh có answer). Lượt làm lại ghi `elo_*` = NULL (cột đã nullable, CHECK cho phép) |
| Elo | `answer()` chỉ gọi `EloCalculator` và `updateElo` khi lượt đó `counts_for_elo`. Không khóa dòng `students` ở lượt làm lại |
| Thẻ ôn (SRS) | Làm lại **không** sinh thẻ ôn mới và không đổi lịch thẻ cũ (tránh trùng thẻ, giữ SRS độc lập) |
| Thống kê kỹ năng | `v_student_skill_stats` và `SkillProfileRepository` chỉ đếm lượt `counts_for_elo` (lượt đầu) để không bị lệch do nhớ đáp án |
| Kết quả | `getResult` trả thêm: lượt hiện tại, số lượt, điểm lượt đầu, điểm tốt nhất, điểm lượt gần nhất. Elo thay đổi chỉ của lượt 1 |
| Gia sư | Xem được số lượt và điểm từng lượt trong kết quả quiz (chỉ đọc) |

## 4. API (giữ tương thích)

- `POST /quizzes/{id}/attempts/start`: nếu có lượt `IN_PROGRESS` thì làm tiếp; nếu không có và quiz chưa từng làm thì tạo lượt 1. Quiz đã `COMPLETED` giữ hành vi cũ (`completed=true`).
- **Mới** `POST /quizzes/{id}/attempts/retake`: chỉ khi quiz `COMPLETED` và không có lượt đang dở → tạo lượt mới (`attempt_no + 1`, `counts_for_elo=false`), trả `AttemptStateResponse` với câu đầu tiên.
- `POST .../questions/{qid}/answer`: ghi vào lượt `IN_PROGRESS`; idempotent theo `(attempt, câu)`. Response thêm `countsForElo` (`eloChange` = null ở lượt làm lại).
- `GET /quizzes/{id}/result?attempt=` (tùy chọn): mặc định lượt gần nhất; thêm danh sách `attempts[]`.
- `GET /students/me/quizzes`: thêm `attemptCount`, `bestScore`.

## 5. Các bước thực hiện (mỗi bước nhỏ, kiểm tra sau từng bước)

1. **Migration** (số kế tiếp sau V3): tạo `quiz_attempts`, thêm `attempt_id` vào `quiz_answers`, backfill, đổi UNIQUE, cập nhật view `v_student_skill_stats`.
2. **Repository**: `insertAttempt`, `findActiveAttempt`, `completeAttempt`; sửa `findStoredAnswer`/`insertAnswer`/`countAnswers`/`findNextQuestion`/`summarize` theo `attempt_id`; sửa các truy vấn tiến độ ở danh sách quiz.
3. **Service**: sửa `startAttempt`, `answer` (bỏ Elo + SRS khi `!counts_for_elo`), `getResult`; thêm `retakeAttempt`; thêm `ErrorCode` (quiz chưa hoàn thành / đang có lượt dở).
4. **Controller + response records**: endpoint `retake`, trường mới; cập nhật `API_DESIGN.md` §3.7.
5. **Test backend**: lượt 1 tính Elo, lượt 2 không đổi `students.elo`, không sinh thẻ ôn, idempotent theo lượt, không retake khi quiz chưa xong/đang dở, backfill dữ liệu cũ.
6. **Frontend** (tiếng Việt, theo `frontend/AGENTS.md`): nút "Làm lại" ở trang kết quả và danh sách quiz; nhãn "Luyện tập — không tính Elo" khi đang làm lại; kết quả hiển thị so sánh các lượt (Badge, lucide-react, hỗ trợ dark mode).
7. Chạy test, **dừng để người dùng tự kiểm thử**, chỉ commit khi được duyệt.

## 6. Câu hỏi cần chốt trước khi code

1. Đồng ý PA A (chỉ lượt đầu tính Elo)?
2. Có cần giới hạn số lần làm lại không (đề xuất: không giới hạn)?
3. Làm lại có cần xáo thứ tự câu/đáp án để giảm nhớ vị trí không (đề xuất: để sau, ngoài phạm vi)?
