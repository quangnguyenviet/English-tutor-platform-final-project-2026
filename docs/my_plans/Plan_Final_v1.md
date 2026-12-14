# KẾ HOẠCH HOÀN THIỆN QUYỂN ĐỒ ÁN — Plan_Final_v1

- **Đề tài:** Nền tảng hỗ trợ vận hành và giảng dạy cá nhân hóa cho mô hình gia sư tiếng Anh 1-1 ứng dụng LLM và Spaced Repetition (EnglishPath)
- **Ngày lập:** 14/12/2026 (cập nhật 14/12: bỏ phần use case và biểu đồ tuần tự, theo mục lục mới; đưa các quyết định Phase 0 vào plan)
- **Căn cứ:** biên bản rà [`docs/gate-record.md`](../gate-record.md) (cảnh báo #1–#40 ngày 13/12, #41–#51 ngày 14/12); mã nguồn tại commit `12afab4`; [`docs/plan.md`](../plan.md) (11 ý nhận xét của giảng viên); mục lục `docs/project/Quyen_DO_AN/Muc_Luc_PHD.md` (đã cập nhật theo tiêu đề thật của Chương 1–3).
- **Trạng thái:** Chờ sinh viên duyệt.
- **Ngoài phạm vi plan này:** use case (mục 2.2) và biểu đồ tuần tự (mục 2.5), nhóm xử lý sau. Xem mục 0.3.

> Ký hiệu `#n` là số cảnh báo trong `docs/gate-record.md`. Mỗi phase có bảng **Vấn đề → Nguy cơ nếu không sửa → Giải pháp**, sau đó là **Các bước thực hiện** và **Điểm dừng**.

---

## 0. Hiện trạng và nguyên tắc làm việc

### 0.1. Hiện trạng quyển

| Phần | Tệp | Tình trạng (14/12) |
|---|---|---|
| Bìa | `Bia Do an/` | Xong |
| Mở đầu (mục 1–5) | `Mo_Dau.md` | Có nháp, còn hứa đánh giá Elo/AI ở Chương 4 chưa có bằng chứng |
| Chương 1 (1.1–1.5) | `Chuong_1.md` | Đủ mục theo mục lục; lệch nhỏ với mã (SM-2), bảng phí 25–50% chưa có nguồn |
| Chương 2 (2.1, 2.3, 2.4, 2.6, 2.7) | `Chuong_2.md` + `Chuong 2/Muc_2.x/` | Có nháp; 2.1 còn dùng "đề xuất"; còn hình `[MISSING]`; số hình trùng |
| Mục 2.2 Use case, 2.5 Tuần tự | như trên | **Ngoài plan**, nhóm xử lý sau |
| Chương 3 | `Chuong 3/Chuong_3.md` | Có nháp; số liệu cũ (controller, endpoint, mã lỗi, migration); 3 hình chưa vẽ |
| Chương 4 (4.1–4.6) | `Chuong_4.md` | **Chưa viết** (mới có 1 câu ở 4.1) |
| Kết luận, Phần đầu, Bảng phân chia công việc | — | **Chưa có** |
| Phụ lục CSDL | `Phu_Luc_CSDL.md` | Khớp 54/55 bảng; thiếu bảng và cột của V5, V6 |
| Bản Word/PDF | `Full_Quyen/` v2 (08/12) | Cũ hơn các tệp `.md` |

Cảnh báo #3, #4 (UC-08 mã QR, UC-02 nhân viên chọn gia sư) đã thấy sửa trong quyển ngày 14/12; #17 (chưa ký `docs/sign-off.md`) xử lý ở Phase 8.

Các cảnh báo thuộc mục 2.2 đã chuyển sang mục 0.3. Cảnh báo trình bày chưa rà vì chưa có bản Word/PDF mới.

### 0.2. Nguyên tắc

1. **Một commit mốc cho toàn quyển.** Mọi số liệu, tên lớp, hình vẽ đối chiếu với đúng một commit của `dev` (Phase 0 chốt). Mã đổi sau mốc thì ghi vào danh sách "thay đổi sau mốc", chỉ cập nhật quyển khi nhóm đồng ý dời mốc.
2. **Quyển mô tả đúng cái hệ thống đang làm.** Chỗ nào quyển và mã khác nhau thì phải chọn: sửa mã (nhóm làm) hoặc sửa chữ. Không để quyển mô tả tính năng không có.
3. **AI chỉ đề xuất và soạn nháp.** Sinh viên duyệt từng phase; AI không tự commit, không ghi vào `docs/sign-off.md`, mỗi lần AI góp chữ ghi vào `docs/ai-log.md`.
4. **Vẽ sơ đồ trên Visual Paradigm CE 17.3** (tệp gốc `EnglishPath_SoDo_DoAn.vpp`), không xuất PlantUML.
5. **Sửa từng bước nhỏ**, kiểm sau mỗi bước; tệp tách `Chuong 2/Muc_2.x/Muc_2.x.md` sửa đồng thời với `Chuong_2.md`. Không sửa phần 2.2 và 2.5 trong hai tệp này.
6. **Rà ở phiên mới** sau mỗi phase lớn (skill `bachelor-thesis-review`); phiên viết nháp chỉ được tính là tự kiểm.

### 0.3. Phần bàn giao cho nhóm: use case và biểu đồ tuần tự (không làm trong plan này)

Nhóm tự làm khi hoàn thiện mục 2.2 và 2.5; liệt kê ở đây để không bị sót.

| Việc | Cảnh báo |
|---|---|
| UC-09: bảng quy tắc tính tiền đang đúng theo hợp đồng (70%), giữ nguyên; chỉ sửa "làm tròn đến nghìn đồng" cho khớp mã sau khi sửa; bước nộp minh chứng giữ là bắt buộc (QĐ-02) | #1, #2 |
| UC-03 và Bảng 2.6: đổi "đề xuất" thành "hợp đồng lớp học"; dùng thuật ngữ đã chốt ở P3.10 | #35, #36, #37 |
| UC-06, UC-07: CEFR bắt buộc, Elo chỉ cập nhật lượt đầu, câu sai tự vào bộ thẻ ôn | #8, #9, #21 |
| UC-10 (FR-32, FR-33 đang dẫn tới nhưng chưa có) | #26 |
| Use case cho phụ huynh xem tiến độ (FR-34) | #24 |
| Chức năng admin chỉnh chính sách hợp đồng trong Bảng 2.6 và biểu đồ tổng quát | #45, #46 |
| 2.5.2: thêm bước `WORKING` trước khi đăng tin (kể cả hình SD2) | #10 |
| 2.5.3: thay `ProposalService`, `ProposalAcceptService` bằng `ContractService`, `ContractAcceptService` (kể cả hình SD3) | #35, #43 |
| Hình: use case tổng quát, UC-03, UC-09, UC-10; dẫn số hình, bảng trong lời văn | #6, #28 |

**Phụ thuộc cần lưu ý:** cột "Use case" của Bảng 2.4 (2.1.4) và câu "chín use case" ở 2.7 phải sửa theo mã use case nhóm chốt; việc đánh số lại hình, bảng (Phase 7) và dựng quyển (Phase 8) phải chờ mục 2.2, 2.5 xong. Nếu 2.2 chưa xong khi nộp, tham chiếu UC-10 thành tham chiếu chết.

---

## 1. Tổng hợp vấn đề theo phase

| Phase | Nội dung | Cảnh báo xử lý | Ai làm |
|---|---|---|---|
| 0 | Quyết định đã chốt (14/12) | #2, #5, #7, #18, #19, #29, #45 | Đã xong |
| 1 | Sửa mã: hoàn tiền, minh chứng (coi như đã xong) | #1, #2 | Nhóm |
| 2 | Cập nhật số liệu, sổ `claims.csv`, cấu hình rà | #12, #14, #15, #41, #42, #48, #51 | AI soạn, sinh viên kiểm |
| 3 | Sửa chữ Chương 2 (2.1, 2.3, 2.4, 2.6, 2.7) | #2, #7, #20, #25, #30, #35–#37, #42, #45, #47 | AI soạn, sinh viên duyệt |
| 4 | Sửa chữ Mở đầu, Chương 1, Chương 3, Phụ lục | #5, #8, #9, #11, #13, #16, #18, #19, #22, #23, #29, #34, #38, #44, #49 | AI soạn, sinh viên duyệt |
| 5 | Vẽ lại và vẽ mới sơ đồ (trừ use case, tuần tự của Chương 2) | #6, #33, #46, #50 | Sinh viên vẽ (AI hỗ trợ trên VP) |
| 6 | Viết Chương 4 và thu bằng chứng đánh giá | Ý 11 của giảng viên; lời hứa ở Mở đầu | Nhóm chạy thử, AI soạn |
| 7 | Kết luận, phần đầu, tài liệu tham khảo, đánh số, văn phong | #27, #28, #31, #32, #39, #40 | AI soạn, sinh viên duyệt |
| 8 | Dựng bản Word/PDF, rà toàn văn, ký, commit | Gate trình bày, `docs/sign-off.md` | Sinh viên |

---

## PHASE 0. Quyết định đã chốt (sinh viên trả lời ngày 14/12)

**Commit mốc:** `12afab4`. Theo yêu cầu ngày 14/12, quyển viết như thể hai lỗi ở Phase 1 đã sửa xong; không can thiệp mã. Trước khi nộp phải kiểm lại (Phase 8).

| Mã | Nội dung | Quyết định | Việc phải làm | Ở phase |
|---|---|---|---|---|
| QĐ-01 | Mốc mã | Đã dừng sửa mã, trừ lỗi ở QĐ-02 và QĐ-04 | Dời mốc sang commit sau Phase 1 | 1, 2 |
| QĐ-02 | Minh chứng khiếu nại (#2): backend không đòi tệp, form không có ô tải (`ResolveComplaintModal.jsx:83`) | Nhóm sửa mã sau; quyển giữ "bắt buộc" | Không sửa chữ. Trước khi nộp phải kiểm mã đã bắt buộc | 1, 8 |
| QĐ-03 | Hai người khi chi tiền (#7) | BR-22 đã đúng với mã; diễn đạt lại Chương 1 | `Chuong_1.md:64`: "nhân viên hỗ trợ giải quyết đơn, hệ thống tính tiền, kế toán chuyển khoản kèm biên lai" | 4 |
| QĐ-04 | Mức hoàn khi hủy lớp | **Hợp đồng đúng (70%), mã sai** | Nhóm sửa `SettlementCalculator` và form giải quyết đơn | 1 |
| QĐ-05 | Chính sách hợp đồng do admin sửa (#45) | Đưa vào tài liệu | BR, FR, lớp, ADR | 3, 4, 5 |
| QĐ-07 | Elo (#18) | Trò chơi hóa giúp người học tăng năng suất; hạ lời hứa; bỏ câu mô phỏng ở Mở đầu; giữ mục 4.5.3 | Sửa Mở đầu, Chương 1; bổ sung Chương 4 | 4, 6 |
| QĐ-08 | Mục tiêu giảm phụ thuộc nhân viên (#19) | Đã trình bày ở quy trình hiện tại của trung tâm | Không sửa | — |
| QĐ-09 | Phí nhận lớp (#5) | Trung tâm Bảo Châu và EnglishPath: 25% với lớp dưới 3 tháng, 35% từ 3 tháng trở lên | Sửa Bảng 1.1, BR-15, `claims.csv` | 2, 3, 4 |
| QĐ-10 | Khảo sát giải pháp hiện có (#29) | Mục 1.1.2 đã đủ | Không thêm mục | — |
| QĐ-11 | Hạn nộp, số trang, Tóm tắt | Không xét trong plan | — | — |

**Còn lại:** sinh viên ghi các quyết định này vào `docs/decisions.md` và cột "Quyết định của sinh viên" trong `docs/gate-record.md`.

---

## PHASE 1. Sửa mã (coi như đã xong, ngoài phạm vi làm quyển)

| # | Vấn đề | Nguy cơ nếu không sửa | Giải pháp |
|---|---|---|---|
| P1.1 | Giải quyết khiếu nại không đòi minh chứng, form không có ô tải tệp (#2) | Quyển ghi bắt buộc mà demo không có ô đính kèm | Bắt buộc ít nhất 1 tệp ở `ComplaintService.resolve()`, thêm ô tải tối đa 5 tệp ở `ResolveComplaintModal.jsx` |
| P1.2 | Mã hoàn 100% số buổi chưa học cho mọi trường hợp; hợp đồng quy định khác nhau theo tình huống | Hệ thống trả sai tiền so với hợp đồng phụ huynh đã xác nhận | Khôi phục tính tiền theo tình huống đúng bảng dưới |

**Quy tắc đúng (theo hợp đồng) và chỗ mã sai**

| Tình huống | Quy tắc đúng | Mã hiện làm |
|---|---|---|
| Online, phụ huynh yêu cầu hoặc có lỗi | Hoàn 70% học phí buổi chưa học, trung tâm giữ 30%; gia sư nhận công buổi đã dạy sau phí | Hoàn 100% buổi chưa học |
| Online, gia sư bất khả kháng | Hoàn 100% buổi chưa học; gia sư nhận công buổi đã dạy sau phí | Đúng số tiền nhưng không ghi nhận được tình huống |
| Online, gia sư tự ý bỏ dạy | Hoàn 100% học phí **đã nộp**, gia sư không nhận công, khóa tài khoản | Chỉ hoàn buổi chưa học, vẫn trả công gia sư |
| Tại nhà, hủy hoặc bất khả kháng | Tính lại phí theo buổi đã dạy, hoàn phần nộp thừa | Đúng |
| Tại nhà, gia sư tự ý bỏ dạy | Phí đã nộp không hoàn, khóa tài khoản | Vẫn hoàn phần nộp thừa |

**Plan sửa chi tiết:** `docs/my_docs/Plan_Fix_Complaint_Settlement.md` (chờ duyệt).

**Gợi ý cho nhóm:** `SettlementCalculator` được đổi sang tính chung một kiểu ở commit `4446f1a` (11/12); bản ở `2779bde` (09/12) còn phân biệt tình huống. Enum `ComplaintCaseType` vẫn giữ các giá trị cũ. Cần thêm lại lựa chọn tình huống ở backend và form giải quyết đơn, kèm unit test cho từng dòng của bảng.

**Các bước thực hiện**

1. Nhóm lập Plan theo `docs/my_rules/RULE.md`, sửa trên nhánh `fix/...`, thêm test, PR vào `dev`.
2. Sinh viên thử từng tình huống trên giao diện.
3. Ghi commit mốc mới, rồi mới làm Phase 2.

**Điểm dừng:** số tiền hệ thống tính khớp cả 5 dòng; form giải quyết đơn bắt buộc minh chứng.

---

## PHASE 2. Cập nhật số liệu, sổ `claims.csv` và cấu hình rà

**Mục tiêu:** mọi con số trong quyển có một dòng nguồn trỏ đúng commit mốc; công cụ rà đọc đúng tệp.

| # | Vấn đề | Nguy cơ nếu không sửa | Giải pháp |
|---|---|---|---|
| P2.1 | Số liệu cũ: 36 controller, 262 endpoint, 239 mã lỗi (`Chuong 3/Chuong_3.md:85`, `:94`); mã hiện 37, 265, 240 (#41) | Hội đồng đếm lại thấy sai → nghi ngờ các số khác | Đếm lại ở commit mốc bằng lệnh cố định (ghi trong `claims.csv`), sửa chữ |
| P2.2 | "Bốn phiên bản migration", "54 bảng", "V1, V3 và V4" (`Chuong_3.md:215`, `Chuong_2.md:898`, `Phu_Luc_CSDL.md:3`); hiện 6 migration, 55 bảng (#42) | Như trên | Sửa theo commit mốc; bỏ "tại commit ..." khỏi lời văn (xem #34) |
| P2.3 | `claims.csv`: 40 dòng chưa có ngày kiểm chứng; 6 dòng giá trị cũ; khóa `proposal-expire-days` đã đổi thành `contract-expire-days`; vài dòng thừa cột (#12, #14, #48) | Script rà báo lỗi giả, che lỗi thật; không chứng minh được nguồn khi bị hỏi | Viết lại toàn bộ cột `source` theo commit mốc, điền cột `verified` (ngày), tách nguồn nhiều tệp thành nhiều dòng |
| P2.4 | Ngưỡng 3 giây, 8 giây (SM-2) chưa có dòng trong sổ (#15) | Số đo không có nguồn | Thêm dòng trỏ `SpacedRepetitionScheduler.FAST_MS`, `SLOW_MS` |
| P2.5 | `.thesis/config.json` trỏ tên tệp có dấu không còn tồn tại, thiếu `Chuong_2.md`, `Phu_Luc_CSDL.md`; `docs/decisions.md` cột "Mục" theo số mục cũ (#51, tự kiểm #15) | Script rà mặc định không đọc được quyển → tưởng không có lỗi | Sửa `sources` thành 7 tệp hiện tại (thêm Kết luận khi có), `scope` = `full`; cập nhật cột "Mục" |

**Các bước thực hiện**

1. Chạy các lệnh đếm ở commit mốc (module, controller, endpoint, ErrorCode, migration, bảng, CHECK, chỉ mục một phần); lưu lệnh và kết quả vào `evidence/counts_<commit>.txt`.
2. Cập nhật `evidence/claims.csv` (giá trị, nguồn, ngày).
3. Thay số trong `Chuong_3.md`, `Chuong_2.md` (mục 2.6, 2.7), `Phu_Luc_CSDL.md`.
4. Sửa `.thesis/config.json`, `docs/decisions.md`.
5. Chạy `check_thesis.py`: không còn ứng viên "không tìm thấy tệp nguồn" và "chưa ghi ngày kiểm chứng".

**Điểm dừng:** script chạy bằng cấu hình mặc định, mục Trung thực không còn lỗi do sổ số liệu.

---

## PHASE 3. Sửa chữ Chương 2 (mục 2.1, 2.3, 2.4, 2.6, 2.7)

**Mục tiêu:** phần Chương 2 ngoài use case và biểu đồ tuần tự mô tả đúng hợp đồng lớp học, khiếu nại, thanh toán tại commit mốc.

| # | Vấn đề | Nguy cơ nếu không sửa | Giải pháp |
|---|---|---|---|
| P3.1 | 2.1, 2.3 lẫn "đề xuất lớp học" và "hợp đồng lớp học" (#35) | Người đọc tưởng hai đối tượng khác nhau; trái giao diện ("Tạo hợp đồng") | Đổi thành "hợp đồng lớp học"; mô tả cả hai nguồn tạo (gia sư trong phòng chat, nhân viên hỗ trợ cho lượt ứng tuyển) và việc xác nhận hai bên |
| P3.3 | BR-15 ghi "tỷ lệ phí mặc định là 35%"; mã lấy theo loại lớp từ bảng phí (25% ngắn hạn, 35% thông thường) | Trái quy định của trung tâm và trái Bảng 1.1 sau khi sửa | BR-15: 25% lớp dưới 3 tháng, 35% lớp từ 3 tháng trở lên; quản trị viên cấu hình tỷ lệ (QĐ-09) |
| P3.4 | Không có FR cho phụ huynh đóng học phí lớp online (#20) | Mở đầu, Chương 1, Bảng 3.15 nói có, Bảng 2.4 không có → chuỗi yêu cầu đứt | Thêm FR học phí phụ huynh (liên kết công khai, nhân viên tạo mã thay) |
| P3.12 | BR-23 (2.1) ghi "hai tình huống"; hợp đồng phân biệt thêm người có lỗi, bất khả kháng, bỏ dạy | Quy tắc nghiệp vụ thiếu trường hợp tính tiền | Viết lại BR-23 theo bảng ở P1.2, sau khi nhóm sửa mã xong |
| P3.5 | Chính sách hợp đồng chưa có trong Chương 2 (#45) | Thiếu chức năng đã có trong mã | Theo QĐ-05: thêm BR, FR, lớp `ContractPolicyVersion` vào Bảng 2.22, thêm `policyVersion`, `policySnapshot` vào lớp `Contract` |
| P3.6 | Bảng 2.22 dùng `Disbursement`; mã là entity `Refund` ánh xạ bảng `disbursements` (#47) | Biểu đồ pha thiết kế không khớp tên lớp thật | Pha phân tích giữ `Disbursement`; pha thiết kế ghi `Refund`, chú thích "ánh xạ bảng `disbursements`" |
| P3.8 | AD-01, AD-02 được dẫn ở 2.1.3 nhưng chưa chèn (#25) | Tham chiếu chết | Chèn hai hình, đặt số "Hình 2.x" (đánh số ở Phase 7) |
| P3.9 | 2.4.2, 2.6 không trình bày module Hồ sơ gia sư (#30) | — | Giữ nguyên: không chèn hình, không ghi thêm lý do (sinh viên chốt 14/12) |
| P3.10 | "Giao dịch bất thường" chỉ hai khái niệm (#36); "lớp học thử"/"lớp dạy thử", "tin"/"tin đăng"/"đơn lớp cần gia sư" lẫn nhau (#37) | Khái niệm mơ hồ | Chốt thuật ngữ trong `docs/terms.md` (bỏ `RECEPTIONIST`), gửi nhóm dùng chung cho 2.2 |
| P3.11 | 2.7 ghi 54 bảng; nay 55 (#42) | Số liệu sai ở phần kết luận | Sửa theo commit mốc; rà lại số "42 lớp thực thể" sau P3.5 |

**Các bước thực hiện** (mỗi bước một lượt sửa nhỏ, sửa đồng thời `Chuong_2.md` và `Chuong 2/Muc_2.x/`)

1. 2.1: P3.3, P3.4, P3.5, P3.8, P3.12. BR-20, BR-22 giữ nguyên (QĐ-02, QĐ-03).
2. 2.3: đổi thuật ngữ (P3.1); rà 6 bảng chuyển trạng thái với commit mốc.
3. 2.4: P3.5, P3.6, P3.9.
4. 2.6, 2.7: số bảng, số lớp, câu tóm tắt (P3.11).
5. Thuật ngữ (P3.10); ghi `docs/ai-log.md`; sinh viên đọc và duyệt.

**Điểm dừng:** ngoài mục 2.2, 2.5, tìm `đề xuất`, `Proposal` không còn chỗ lệch; sinh viên duyệt Chương 2.

---

## PHASE 4. Sửa chữ Mở đầu, Chương 1, Chương 3 và Phụ lục CSDL

| # | Vấn đề | Nguy cơ nếu không sửa | Giải pháp |
|---|---|---|---|
| P4.1 | Phụ lục thiếu bảng `contract_policy_versions` (V6) và cột `contracts.policy_version`, `policy_snapshot` (V5) (#44) | Phụ lục không còn "mô tả đủ 55 bảng" | Thêm Bảng PL mới ở PL.4 và hai dòng cột; sửa câu mở đầu phụ lục (55 bảng, migration V1–V6) |
| P4.2 | Mở đầu, Chương 1 nêu "kết hợp LLM và Elo" là ý nghĩa khoa học, Mở đầu hứa mô phỏng hội tụ (#18) | Phản biện mạnh nhất khi bảo vệ | Theo QĐ-07: viết Elo là trò chơi hóa giúp người học tăng năng suất (`Mo_Dau.md:61`, `Chuong_1.md:130`); bỏ cụm mô phỏng hội tụ ở `Mo_Dau.md:78` |
| P4.3 | BR-22 ở Chương 1 diễn đạt "người lập và người duyệt khác nhau" (#7) | Không khớp luồng thật | Theo QĐ-03, sửa `Chuong_1.md:64` |
| P4.4 | Bảng 1.1 ghi phí 25–50% (`Chuong_1.md:25`) (#5) | Lỗi trung thực mức cao | Theo QĐ-09: 25% lớp dưới 3 tháng, 35% lớp từ 3 tháng trở lên; lưu ghi chép xác nhận của trung tâm vào `evidence/` |
| P4.5 | Công thức EF của SM-2 thiếu điều kiện "chỉ đổi khi khoảng cách cũ ≥ 1 ngày" (#23). #49 sai: mã cho thẻ sai đến hạn ngay, quyển viết đúng | Mô tả thuật toán thiếu điều kiện | Đã bổ sung điều kiện ở mục 1.3.4 |
| P4.6 | Mục đích, phạm vi Chương 1 lặp lại Mở đầu (#38) | Văn bản thừa | Rút gọn phần lặp ở Chương 1 thành 2–3 câu dẫn về Mở đầu |
| P4.7 | ADR-01 thừa nhận vòng phụ thuộc giữa service nhưng không nêu hướng xử lý (#22) | Bị hỏi "vậy modular ở đâu" | Thêm dòng "Hệ quả/hướng xử lý": sự kiện nội bộ (`ApplicationEventPublisher`) hoặc service điều phối; đưa vào Bảng 3.20 hạn chế |
| P4.8 | Dấu vết làm việc trong thân bài: "(C4 Pending)" `Chuong_3.md:36`, "(commit `d35c2a3`)", "Lược đồ tại commit 82911c8" `:215` (#34) | Văn bản trông như nháp | Xóa; thông tin commit chuyển sang `claims.csv` |
| P4.9 | Lý do gộp migration 12/12 còn `[MISSING]` (`Chuong_3.md:215`) (#11) | Lỗ hổng trong ADR-05; hội đồng hỏi vì sao vi phạm chính quy tắc của mình | Sinh viên/nhóm ghi lý do thật (ví dụ: chưa có dữ liệu thật trên môi trường chung); nếu không có lý do, ghi đó là hạn chế quy trình |
| P4.10 | Chương 3 thiếu chức năng chính sách hợp đồng (Bảng 3.2 module `messaging`) và quyết định chụp điều khoản (#45) | Bỏ sót một quyết định thiết kế có giá trị | Thêm vào Bảng 3.2; viết ADR-07 "Chụp điều khoản chính sách bất biến theo từng hợp đồng" (bối cảnh: admin sửa chính sách; lựa chọn: tham chiếu phiên bản / chụp JSON; hệ quả) |
| P4.12 | CEFR bị viết là tùy chọn (mã bắt buộc, `Chuong_1.md:118`); "Elo cập nhật theo từng câu" (chỉ lượt làm đầu); "giải thích sau mỗi câu" (cho phép rỗng) (#8, #9, #13) | Mô tả rộng hơn hệ thống | Sửa `Chuong_1.md:101`, `:118`, `:130`, `Mo_Dau.md:27` theo đúng điều kiện của mã |
| P4.11 | Trích dẫn chưa kiểm; câu "InstructGPT [14] tạo nền cho ChatGPT, Claude, Gemini" rộng hơn nguồn (#16) | Trích dẫn sai là lỗi trung thực | Sinh viên mở từng nguồn [1]–[15] (Chương 1), [1]–[2] (Chương 3), sửa câu `Chuong_1.md:158` |

**Các bước thực hiện**

1. Phụ lục CSDL (P4.1) — làm trước vì độc lập.
2. Chương 3: số liệu đã xong ở Phase 2; sửa P4.7–P4.10.
3. Chương 1: P4.3–P4.6, P4.11, P4.12.
4. Mở đầu: P4.2.
5. Ghi `docs/ai-log.md`; sinh viên duyệt.

**Điểm dừng:** không còn `[MISSING]` dạng chữ trong Mở đầu, Chương 1, Chương 3, Phụ lục.

---

## PHASE 5. Vẽ lại và vẽ mới sơ đồ trên Visual Paradigm

**Vấn đề chung:** 18 chỗ `[MISSING]` về hình trong phạm vi plan (#6; biểu đồ use case UC-09 do nhóm vẽ; hình tuần tự ở 2.5 cũng do nhóm vẽ lại), 3 hình nữa bị ảnh hưởng bởi V5, V6 (#46). Hình đang chèn vẫn hiển thị `proposal_messages`, `ProposalMessage`, `refunds`, 12 module.
**Nguy cơ:** hình là thứ hội đồng nhìn đầu tiên; hình trái lời văn hoặc trái mã là lỗi dễ bắt nhất, và `[MISSING]` còn trong bản nộp là không chấp nhận được.
**Giải pháp:** vẽ theo commit mốc, theo thứ tự ưu tiên dưới đây; mỗi hình xong thì xóa dòng `[MISSING]` tương ứng và đổi tên tệp PNG cho khớp nội dung (bỏ chữ `De_xuat`).

| Ưu tiên | Hình | Vị trí trong quyển | Cần sửa / vẽ |
|---|---|---|---|
| 1 | Hình 2.13 — Máy trạng thái hợp đồng | 2.3.4 | Vẽ lại theo Bảng 2.19 (hai nguồn tạo, `PENDING`/`ACCEPTED`/`REJECTED`/`CANCELLED`/`EXPIRED`) |
| 1 | CD-PT-4, CD-TK-4 — Nhắn tin và hợp đồng | 2.4.2, 2.4.3 | `ProposalMessage` → `Contract`, `ContractScheduleSlot`; thêm `ContractPolicyVersion`, `ContractPolicyService`, `AdminContractPolicyController` |
| 1 | ERD-4 — Nhắn tin và hợp đồng | 2.6 | `proposal_messages` → `contracts`, `contract_schedule_slots`; thêm `contract_policy_versions`, cột `policy_version`, `policy_snapshot` |
| 2 | Hình 2.14, 2.15 — Máy trạng thái khiếu nại, giao dịch bất thường | 2.3.5, 2.3.6 | Vẽ mới theo Bảng 2.20, 2.21 |
| 2 | Hình 2.11, 2.12 — Đơn lớp cần gia sư, Lớp học | 2.3.2, 2.3.3 | Thêm `WORKING`, gỡ đăng tuyển, ghép lại; lớp tạo từ hợp đồng |
| 3 | CD-PT-3, CD-TK-3, ERD-3 — Yêu cầu lớp và lớp học | 2.4, 2.6 | `sessionDurationMinutes`, `assignedAt`; `classes.proposal_id` → `contract_id`; `student_grade varchar(50)` |
| 3 | CD-PT-6, CD-TK-6, ERD-6 — Thanh toán và khiếu nại | 2.4, 2.6 | `refunds`, `tutor_payouts` → `disbursements` (lớp `Refund` ở pha thiết kế); thêm `AbnormalTransaction` |
| 3 | CD-TK-5 — Học tập, quiz, ôn tập | 2.4.3 | Đối chiếu `SpacedRepetitionScheduler`, `ReviewDeck`, các phương thức hiện tại |
| 3 | Hình 3.2 — Phụ thuộc module | 3.1.2 | 14 module, thể hiện các vòng phụ thuộc |
| 3 | Hình 3.3, 3.4 — Tuần tự soạn quiz với AI, thanh toán PayOS | 3.3.1, 3.3.2 | Vẽ mới; đổi tên tệp `Diagram/Hinh_3.3.png` hiện là Hình 3.5 (outbox) để tránh nhầm (#33) |
| 4 | AD-01 | 2.1.3 | Nút kết thúc nhánh từ chối: "Đơn bị hủy" → "Đơn bị từ chối" (#50); bước minh chứng giữ là bắt buộc (QĐ-02) |
| — | CD-PT-2, CD-TK-2, ERD-2 — Hồ sơ gia sư | — | Không đưa vào quyển (sinh viên chốt 14/12) |

**Các bước thực hiện**

1. Mở `EnglishPath_SoDo_DoAn.vpp`, sao lưu bản trước khi sửa.
2. Vẽ nhóm ưu tiên 1 → xuất PNG → chèn vào quyển → sinh viên kiểm từng hình với mã.
3. Lần lượt ưu tiên 2, 3, 4.
4. Đối chiếu tên lớp, bảng, cột trong hình với commit mốc (AI có thể liệt kê tên từ mã để sinh viên so).

**Điểm dừng:** tìm `[MISSING` trong quyển chỉ còn các chỗ thuộc mục 2.2, 2.5 và Chương 4.

---

## PHASE 6. Viết Chương 4 và thu bằng chứng đánh giá

**Vấn đề:** Chương 4 mới có 1 câu. Mở đầu và mục lục hứa: kiểm thử đơn vị, tích hợp, API, chức năng; đánh giá chất lượng câu hỏi AI, thời gian và chi phí; mô phỏng Elo (mục 4.5). Hiện **chưa có bằng chứng nào** trong `evidence/`.
**Nguy cơ:** đồ án xây dựng hệ thống mà không có chương cài đặt, kiểm thử là thiếu phần bắt buộc (ý 11 của giảng viên); các mục tiêu ở Mở đầu không được chứng minh; con số tự nghĩ ra sẽ là lỗi trung thực nặng nhất.
**Giải pháp:** thu số liệu thật trước, viết sau. Mục nào không thu được số liệu thì bỏ khỏi mục lục và hạ lời hứa ở Mở đầu (P4.2), không viết suông.

| Mục (theo mục lục) | Bằng chứng cần thu | Cách thu | Lưu tại |
|---|---|---|---|
| 4.1.1 Môi trường phát triển | Phiên bản công cụ | Ghi lệnh và kết quả | `evidence/env/` |
| 4.1.2 Docker Compose | `docker compose up --build` chạy được | Chạy trên máy sạch | `evidence/env/` |
| 4.1.3 GitHub Actions | Workflow và ảnh lần chạy | Hiện CI chỉ chạy Frontend, bước Backend và AI đang tắt (mục 1.4): bật lại hoặc ghi đúng hiện trạng | `evidence/env/` |
| 4.2 Cấu trúc mã nguồn | Cây thư mục, số module, số tệp | Lệnh đếm ở Phase 2 | `evidence/counts_<commit>.txt` |
| 4.3.1–4.3.5 Các cổng (công khai và phụ huynh; gia sư; học sinh; nhân viên hỗ trợ và quản trị; kế toán) | Ảnh màn hình từng cổng | Seed dữ liệu theo luồng thật (DB local mới) | `evidence/screens/` |
| 4.3.6 Nhắn tin phụ huynh – gia sư | Ảnh chat, chặn thông tin liên hệ, hợp đồng trong phòng chat | Chạy profile `messaging` | `evidence/screens/` |
| 4.4.1 Kiểm thử đơn vị, tích hợp | Số test, số pass, độ phủ nếu có | `mvnw test` ở commit mốc | `evidence/tests/` |
| 4.4.2 Kiểm thử API | Ca 401/403/400/409/200 cho luồng chính | Postman/Newman hoặc file `.http` | `evidence/api/` |
| 4.4.3 Kiểm thử chức năng | Bảng ca kiểm thử theo nhóm yêu cầu chức năng (FR, Bảng 2.4); gắn mã UC sau khi nhóm chốt | Chạy tay trên giao diện | `evidence/functional.csv` |
| 4.5.1 Chất lượng câu hỏi sinh ra | Đề xuất ≥ 50 câu: đúng đáp án, đúng định dạng, đúng bậc CEFR, số câu phải sửa | Bộ yêu cầu cố định, tiêu chí chấm ghi trước | `evidence/ai_eval/` |
| 4.5.2 Thời gian phản hồi và chi phí | p50/p95, số token, chi phí ước tính | Log trong lần chạy 4.5.1 | `evidence/ai_eval/` |
| 4.5.3 Mô phỏng hội tụ Elo | Đường điểm Elo của học sinh giả lập | Script theo công thức trong mã (giữ mục theo QĐ-07; Mở đầu không còn hứa) | `evidence/elo_sim/` |

**Các bước thực hiện**

1. Chốt danh sách mục 4.x theo khả năng thu số liệu (giữ 4.5.3); bỏ mục nào thì sửa `Muc_Luc_PHD.md`. Sửa câu ở 4.1: bảng công nghệ là **Bảng 1.6**, `Chuong_4.md` đang ghi Bảng 1.5 (Bảng 1.5 là bảng quy đổi điểm SM-2).
2. Thu bằng chứng theo bảng; mỗi số liệu thêm một dòng `claims.csv`.
3. AI soạn nháp từng mục từ bằng chứng; sinh viên đối chiếu số.
4. Mục 4.6 "Kết luận chương 4": đối chiếu từng mục tiêu ở Mở đầu với kết quả (đạt/chưa đạt/hạn chế).
5. Ghi các chỗ lệch còn lại (nếu Phase 1 chưa sửa hết) vào phần hạn chế.

**Điểm dừng:** Chương 4 không còn `[MISSING]`; mọi số trong chương có dòng `claims.csv`.

---

## PHASE 7. Kết luận, Tóm tắt, tài liệu tham khảo, đánh số, văn phong

| # | Vấn đề | Nguy cơ nếu không sửa | Giải pháp |
|---|---|---|---|
| P7.1 | Chưa có Kết luận và hướng phát triển (Kết quả, Hạn chế, Hướng phát triển), Bảng phân chia công việc, Lời cảm ơn, Mục lục, danh mục hình, bảng, từ viết tắt | Thiếu phần bắt buộc của quyển | Viết sau cùng từ nội dung đã chốt; bảng phân chia công việc do nhóm xác nhận |
| P7.2 | Số hình 2.16–2.18 dùng hai lần (2.4 và 2.5), không có 2.26–2.28 (#27); nhiều hình, bảng không được nhắc trong lời văn (#28) | Tham chiếu sai, lỗi trình bày dễ thấy | Đánh số lại toàn quyển một lượt (sau Phase 5); mỗi hình/bảng có ít nhất một câu "Hình 2.x thể hiện..." |
| P7.3 | Tài liệu tham khảo theo từng chương, số [1] trùng giữa Chương 1 và 3; [1] (Bloom) không được trích; [9] thiếu ngày truy cập; [10] thiếu nơi xuất bản (#31) | Sai chuẩn trích dẫn | Gộp thành một danh mục cuối quyển, một kiểu trích (IEEE), đánh số theo lần trích đầu |
| P7.4 | Công thức chưa đánh số (#32) | Lỗi trình bày nhỏ | Đánh số (1.1), (1.2)... |
| P7.5 | Khoảng 120 đoạn có câu rất dài; "ta có bài toán" (#39) | Khó đọc, văn nói | Tách câu khi sửa từng chương; không sửa hàng loạt |

**Các bước thực hiện:** viết Kết luận → Bảng phân chia công việc → Lời cảm ơn và danh mục; (chờ mục 2.2, 2.5 xong) đánh số lại hình, bảng, công thức; gộp tài liệu tham khảo; đọc lại văn phong từng chương.

**Điểm dừng:** script rà mục Bố cục không còn cảnh báo "hình/bảng không được nhắc", "số trùng".

---

## PHASE 8. Dựng bản Word/PDF, rà toàn văn, ký và lưu

**Vấn đề:** bản Word mới nhất (`Full_Quyen/Quyen_Do_An_v2`, 08/12) cũ hơn các tệp `.md`; gate trình bày chưa chạy được; `docs/sign-off.md` chưa có dòng ký; đợt sửa tài liệu từ 11/12 chưa commit.
**Nguy cơ:** nộp nhầm bản cũ; lỗi định dạng theo mẫu của Học viện; mất thay đổi chưa commit.
**Giải pháp và các bước:**

0. Chờ nhóm ghép mục 2.2, 2.5 hoàn chỉnh vào quyển; kiểm mã đã hoàn tiền theo hợp đồng và đã bắt buộc minh chứng (Phase 1). Nếu chưa, sinh viên quyết định sửa chữ hoặc ghi hạn chế.
1. Dựng `Quyen_Do_An_v3.docx` theo mẫu PTIT (bìa, lề, cỡ chữ, đánh số trang, mục lục tự động), xuất PDF.
2. Cập nhật `.thesis/config.json` (`pdf`, `pages`) và chạy rà **toàn văn ở phiên mới**: 5 gate, kể cả trình bày.
3. Sinh viên điền cột "Quyết định của sinh viên" trong `docs/gate-record.md` cho mọi cảnh báo còn lại.
4. Sinh viên tự đọc và tự ghi một dòng ký vào `docs/sign-off.md` (ngày thật, commit đã đọc, phạm vi theo số mục).
5. Commit theo `GIT_CONVENTION.md` (`docs: ...`) trên nhánh `docs/project-docs`, PR vào `dev`. Lưu ý `docs/my_docs/`, `docs/my_rules/` bị `.gitignore`, cần sao lưu riêng.
6. Gửi giảng viên bản PDF.

**Điểm dừng:** có bản PDF v3, biên bản rà toàn văn, dòng ký của sinh viên.

---

## 9. Thứ tự, phụ thuộc và lịch đề xuất

```mermaid
flowchart LR
    P0["Phase 0<br/>Đã chốt"] --> P1["Phase 1<br/>Nhóm sửa mã"]
    P0 --> P2["Phase 2<br/>Số liệu, claims"]
    P2 --> P3["Phase 3<br/>Chương 2"]
    P2 --> P4["Phase 4<br/>MĐ, C1, C3, PL"]
    P3 --> P5["Phase 5<br/>Sơ đồ"]
    P0 --> P6["Phase 6<br/>Chương 4, bằng chứng"]
    P1 --> P2
    P1 --> P6
    P5 --> P7["Phase 7<br/>Kết luận, đánh số"]
    P6 --> P7
    P4 --> P7
    P7 --> P8["Phase 8<br/>Dựng quyển, rà, ký"]
```

- Phase 6 (thu bằng chứng) chạy **song song** với Phase 3–5 ngay từ bây giờ, vì tốn thời gian nhất.
- Phase 3 và 4 làm song song được (khác tệp).
- Ước lượng công: P1 1–2 ngày (nhóm); P2 0,5 ngày; P3 1,5 ngày; P4 1 ngày; P5 3 ngày; P6 4–5 ngày; P7 1,5 ngày; P8 1 ngày.

## 10. Rủi ro chung

| Rủi ro | Dấu hiệu | Cách xử lý |
|---|---|---|
| Nhóm tiếp tục đổi luồng nghiệp vụ sau mốc | Commit mới trên `dev` đụng `messaging`, `complaint`, `payment` | Ghi vào danh sách "sau mốc"; chỉ dời mốc một lần, trước Phase 5 |
| Không thu được số liệu đánh giá AI/Elo | Đến giữa Phase 6 chưa có dữ liệu | Hạ mục tiêu ở Mở đầu, ghi là hạn chế; không viết số không có thật |
| Vẽ sơ đồ chậm | Phase 5 quá 4 ngày | Ưu tiên nhóm 1–2; hình ưu tiên 3–4 có thể giữ hình cũ kèm ghi chú phạm vi |
| Mất thay đổi chưa commit | Nhiều tệp `M` trong `git status` lâu ngày | Commit theo từng phase sau khi sinh viên duyệt |

## 11. Tiêu chí hoàn thành (checklist)

- [ ] `docs/decisions.md` ghi đủ các quyết định QĐ-01 đến QĐ-10.
- [ ] Cách tính tiền trong mã khớp hợp đồng; giải quyết khiếu nại bắt buộc minh chứng (Phase 1).
- [ ] Ngoài mục 2.2, 2.5, không còn `[MISSING]`, `Proposal`, "đề xuất lớp học"; hai mục đó đã được nhóm ghép vào (mục 0.3).
- [ ] Mọi số liệu có dòng `evidence/claims.csv` trỏ commit mốc, có ngày kiểm chứng.
- [ ] Mọi hình vẽ theo commit mốc; số hình, bảng liên tục, không trùng; mỗi hình/bảng được nhắc trong lời văn.
- [ ] Chương 4, Kết luận, Bảng phân chia công việc, phần đầu, danh mục, tài liệu tham khảo đầy đủ, khớp `Muc_Luc_PHD.md`.
- [ ] Rà toàn văn ở phiên mới với 5 gate; các cảnh báo còn lại có quyết định của sinh viên.
- [ ] Sinh viên tự ký `docs/sign-off.md`; bản PDF v3 đã gửi giảng viên.
