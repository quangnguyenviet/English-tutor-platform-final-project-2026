# Kế hoạch: RAG cho tài liệu bài giảng (PDF, DOCX → Docling → Markdown → chunk → pgvector)

> **TẠM HOÃN (01/12/2026).** Chưa làm RAG. Tài liệu bài giảng tiếp tục nhận PDF, DOCX, ảnh, âm thanh như hiện tại — **bỏ bước 1 “chỉ nhận PDF/DOCX”** (mục 2). Khi làm lại: ưu tiên phương án rút gọn (phase 1 không dùng vector, mục 0.5); chỉ PDF/DOCX được xử lý cho AI, ảnh/âm thanh đánh dấu `SKIPPED`.

> Trạng thái: **bản nháp để đọc trước khi code**. Chưa sửa code nào. Các mục có dấu **[Cần chốt]** là quyết định của bạn.

## 0. Bối cảnh hiện tại (đã kiểm tra trong repo)

| Hạng mục | Hiện trạng |
|---|---|
| Upload tài liệu | `POST /api/v1/lessons/{id}/materials` → `ClassOccurrenceService.uploadMaterial` → MinIO `lesson-materials/{lessonId}/uuid.ext`, ≤ 20 MB, quota theo gói |
| Định dạng nhận | PDF, DOCX (+ `.doc` bị gán nhầm `DOCX`), ảnh, âm thanh. FE cho chọn `.m4a` nhưng BE từ chối |
| Bảng `lesson_materials` | `id, lesson_id, uploaded_by, file_name, file_url, file_type (PDF/DOCX/IMAGE/AUDIO), file_size, created_at` |
| Quan hệ | `lesson_materials → lessons → classes (tutor_id, student_id)` |
| DB | image `postgres:16-alpine` — **không có `pgvector`**; có sẵn `unaccent`, `pg_trgm`. Migration hiện tại V1–V3 → bản mới là **V4** |
| AI service | FastAPI stateless (AD-2: không có bảng riêng, không gọi ngược backend), chỉ có `/api/v1/ai/quiz/chat` |
| Backend gọi AI | `module/quiz/ai/AiClient.java` (RestClient, timeout 60 s, retry 1 lần) |
| Máy dev | Ryzen 5 5500U (6 nhân/12 luồng, AVX2), RAM 14 GB (lúc kiểm tra chỉ còn ~3.3 GB trống), **không có GPU NVIDIA** → mọi thứ chạy CPU |

### Tài liệu mẫu `docs/Giao an Chuyen de Cac thi trong Tieng Anh Lop 9.pdf` (4 trang, PDF có lớp chữ, xuất từ Chromium)

Cấu trúc thực tế, dùng để thiết kế chunking:

```
[Tiêu đề] Giáo án Chuyên đề: Hệ thống các thì trong Tiếng Anh       (+ dòng phụ: Đối tượng, Thời lượng…)
I. Mục tiêu bài học                                                  → đoạn Kiến thức / Kỹ năng / Thái độ
II. Tiến trình bài giảng (90 phút)
  1. Hoạt động 1: Khởi động & Tư duy trục thời gian
  2. Hoạt động 2: Hệ thống hóa kiến thức trọng tâm
     Nhóm 1: Các thì Hiện tại        → BẢNG 4 cột × 3 dòng (Tên thì | Công thức | Cách dùng | Dấu hiệu)
     [Hộp] Lưu ý quan trọng cho học sinh
     Nhóm 2: Các thì Quá khứ         → BẢNG 4 cột × 3 dòng, ô nhiều dòng
     Nhóm 3: Các thì Tương lai       → BẢNG 4 cột × 2 dòng
  3. Hoạt động 3: Các "bẫy" thường gặp → danh sách 4 quy tắc, mỗi quy tắc có ví dụ (vắt sang trang 3)
  4. Hoạt động 4: Phiếu bài tập
     Bài 1: Chia động từ (8 câu)
     Bài 2: Trắc nghiệm (5 câu, mỗi câu 4 phương án)
     [Hộp] Đáp án nhanh dành cho giáo viên
III. Dặn dò & Bài tập về nhà
[Chân trang mỗi trang] "Chuyên đề Ngữ pháp Tiếng Anh Lớp 9 • Hệ thống các thì   Page x of 4"
```

Điểm rút ra cho chunking:
1. Đề mục có 3 kiểu đánh số: số La Mã (`I.`), số (`1. Hoạt động`), nhãn (`Nhóm 1:`, `Bài 1:`). Docling cho PDF mặc định **không suy ra cấp đề mục** (mọi heading cùng một cấp), nên phải bật suy luận cấp (theo cỡ chữ, họ đánh số) và dùng LLM dựng mục lục làm bước bổ sung — xem 4.2. Không viết luật theo từ khóa “Hoạt động/Nhóm/Bài” vì giáo án khác sẽ đặt tên khác.
2. Bảng là phần giá trị nhất (mỗi dòng = một thì). Ô nhiều dòng, dấu `•`, ký hiệu `(+)/(-)/(?)`.
3. Nội dung trộn Việt–Anh trong cùng câu (“Quá khứ đơn: … (I lived in Hanoi for 5 years.)”).
4. Có **đáp án dành cho giáo viên** → không được trả cho học sinh nếu sau này có trợ lý cho học sinh.
5. Chân trang lặp lại → phải bỏ, không đưa vào chunk.
6. Một mục có thể vắt qua trang (Hoạt động 3) → chunk không được cắt theo trang.

---

## 0.5. Đánh giá lại — RAG có thừa cho việc sinh bài tập tiếng Anh không?

**Kết luận: RAG đầy đủ (vector search + rerank + judge lặp) là thừa cho phase 1; phần “đọc cấu trúc tài liệu” thì không thừa.**

| Lý do thừa | Giải thích |
|---|---|
| Tài liệu nhỏ | Một giáo án thường 2–10 trang ≈ 2.000–8.000 token. LLM hiện có ngữ cảnh 128k+, đưa cả tài liệu vào vừa rẻ vừa đủ độ phủ. Vector top-k chỉ có lợi khi kho tài liệu lớn hơn ngữ cảnh. |
| Gia sư đã chỉ rõ nguồn | Với `@tài liệu › mục`, gia sư tự chọn phạm vi, không cần “tìm” nữa. |
| Bài tập tiếng Anh không cần “tra cứu sự kiện” | LLM đã biết ngữ pháp. Tài liệu chỉ giúp câu hỏi **bám nội dung đã dạy** (đúng chủ điểm, từ vựng, ví dụ, độ khó), chứ không cung cấp kiến thức mà LLM không có. Câu hỏi “ngữ cảnh đã đủ chưa” vì thế ít ý nghĩa. |
| Judge lặp | Khi cả mục đã nằm trong ngữ cảnh thì không còn gì để lấy thêm; judge chỉ còn tác dụng cảnh báo, tốn thêm lượt gọi. |

| Phần vẫn đáng làm | Vì sao |
|---|---|
| Docling → Markdown, nhận diện đề mục, bảng | Chuyển PDF/DOCX thành văn bản sạch cho LLM; tạo mục lục để chọn `@tài liệu › mục` |
| Chunk theo đề mục / bảng | Mỗi mục là một khối có thể chọn, đếm token, hiển thị nguồn |
| Embedding + pgvector + hybrid search | Chỉ dùng khi **không @** (tìm trong mọi tài liệu của lớp) hoặc mục được chọn vượt ngân sách; cũng là nền cho trợ lý hỏi đáp của học sinh (phase 2) và phần “RAG” trong báo cáo đồ án. Chi phí thêm nhỏ vì model embedding đã có trên Ollama |

**Phạm vi phase 1 sau khi rút gọn:** Docling + chunk theo đề mục/bảng + mục lục + `@tài liệu › mục` + đường “lấy hết nếu vừa ngân sách” + hybrid search làm dự phòng. **Không làm** ở phase 1: LLM dựng mục lục, LLM chọn mục (tầng route), reranker, judge lặp — ghi lại ở mục 8.9 làm hướng mở rộng.

---

## 1. Kiến trúc tổng thể

Giữ nguyên AD-2: **AI service chỉ xử lý (convert, chunk, embed) và trả kết quả; backend lưu vào pgvector và truy vấn.**

```
Gia sư upload PDF/DOCX
   │
Backend: lưu MinIO + lesson_materials(index_status=PENDING) ── trả 201 ngay
   │ (sau commit) sự kiện MaterialUploaded
   ▼
RagIndexWorker (@Async, 1 luồng)
   │ multipart: bytes tệp + material_id + file_type
   ▼
AI service  POST /api/v1/ai/rag/ingest
   Docling → DoclingDocument → Markdown đầy đủ
   → Chunker (theo đề mục / bảng / tách bảng dài)
   → Embedding (passage) theo lô
   ◄── trả { markdown, chunks[{content, embed_text, metadata, embedding}], stats }
   │
Backend: 1 transaction: xóa chunk cũ của material → insert chunk mới → index_status=READY
         (lỗi → FAILED + index_error; có nút "Xử lý lại")

Truy vấn:
Backend nhận câu hỏi ─► AI  POST /api/v1/ai/embed {kind: "query"} ─► vector
         ─► SQL pgvector (lọc theo lớp/buổi) + full-text ─► hợp nhất RRF ─► top-k chunk
         ─► dùng cho LLM (quiz chat …) hoặc trả về API tìm kiếm
```

Lý do gửi **bytes** chứ không gửi presigned URL: presigned URL đang ký theo `localhost:9000`, container `ai` không truy cập được địa chỉ đó; tệp ≤ 20 MB nên gửi thẳng là đơn giản nhất.

---

## 2. Bước 1 — Chỉ nhận PDF, DOCX

Đã xác định đủ các chỗ cần sửa:

| File | Thay đổi |
|---|---|
| `ClassOccurrenceService.java` | Bỏ `MATERIAL_IMAGE_TYPES`, `MATERIAL_AUDIO_TYPES`; `resolveMaterialType` chỉ nhận `application/pdf` → `PDF` và `…wordprocessingml.document` → `DOCX`; **bỏ `application/msword` (.doc)** vì Docling không đọc `.doc` |
| Thêm kiểm tra phụ | Đối chiếu đuôi tệp (`.pdf`/`.docx`) và magic bytes (`%PDF-` / `PK\x03\x04`) vì `Content-Type` do trình duyệt gửi, có thể sai |
| `ErrorCode.MATERIAL_FILE_TYPE_INVALID` | Thông báo: “Định dạng tệp không hợp lệ — chỉ nhận PDF hoặc DOCX” |
| `ManageSessions.jsx` | `MATERIAL_ACCEPT = ".pdf,.docx"`, danh sách đuôi, 3 câu chữ hướng dẫn/lỗi |
| `classroomApi.js` | Sửa JSDoc; **giữ** nhãn `IMAGE`/`AUDIO` để hiển thị tài liệu cũ |
| `ClassOccurrenceServiceTest` | Thêm test: ảnh, âm thanh, `.doc` bị từ chối; DOCX hợp lệ |
| Tài liệu | `API_DESIGN.md`, `ARCHITECTURE.md` (AD-6), `prd.md` (FR-12), `ERD.md`, `class_diagram.md` |

DB: **giữ** CHECK `file_type` gồm `IMAGE/AUDIO` để không vỡ dữ liệu cũ; tài liệu cũ loại này có `index_status = SKIPPED`.

---

## 3. Bước 2 — Hạ tầng: pgvector + AI service

### 3.1. PostgreSQL
- Đổi image `postgres:16-alpine` → `pgvector/pgvector:0.8.7-pg16-bookworm` (pgvector không có bản Alpine chính thức; 0.8.7 là bản mới nhất, đã vá lỗi CVE của 0.8.2). Kiểm tra lại tag trên Docker Hub khi làm.
- **Rủi ro:** đổi từ Alpine (musl) sang Debian (glibc) làm thay đổi thứ tự so sánh chuỗi của collation `en_US.utf8` → index trên cột text có thể sai. Vì dữ liệu dev đến từ Flyway V1–V2, cách an toàn nhất là **xóa volume `postgres_data` và tạo lại**. **Đã chốt: xóa volume và tạo lại** (`docker compose down` → `docker volume rm <project>_postgres_data` → `docker compose up -d`). Ghi hướng dẫn vào mô tả PR để cả nhóm làm theo.
- Migration `V4__rag_material_chunks.sql`: `CREATE EXTENSION IF NOT EXISTS vector;` (user `tutor_user` là superuser trong container nên tạo được).

### 3.2. AI service
- Thêm vào `ai/requirements.txt`: `docling`, `python-multipart`; cài torch **bản CPU** (`--index-url https://download.pytorch.org/whl/cpu`) để image không kéo CUDA (tiết kiệm vài GB). Torch chỉ phục vụ Docling.
- Tải sẵn model Docling (layout + TableFormer) khi build image và mount volume `hf_cache` để không tải lại.
- Giới hạn tài nguyên: xử lý **một tệp một lúc** (semaphore), `OMP_NUM_THREADS=4`, model nạp một lần lúc khởi động (lazy, giữ trong RAM).
- Ước tính RAM: Docling (layout + TableFormer) ~1–1.5 GB. Con số cụ thể sẽ đo ở bước 4.0.

### 3.3. Embedding qua Ollama (đã chốt)
- Bạn đã pull `qllama/multilingual-e5-small` (131 MB) bằng Ollama → AI service **không cần `sentence-transformers`**, chỉ gọi HTTP `POST {OLLAMA_BASE_URL}/api/embed` với `{"model": ..., "input": [...]}` theo lô.
- AI service tự thêm tiền tố `query: ` / `passage: ` trước khi gửi (Ollama không tự thêm).
- `qllama/...` là bản cộng đồng đóng gói lại, không phải bản chính thức của intfloat → spike kiểm tra: số chiều = 384, vector đã chuẩn hóa L2 chưa (chưa thì AI service tự chuẩn hóa), và giới hạn 512 token (Ollama cắt bớt khi vượt — chunker đã giữ ≤ 400 token).
- Cấu hình: `OLLAMA_BASE_URL` (mặc định `http://host.docker.internal:11434`, compose thêm `extra_hosts: host.docker.internal:host-gateway`), `EMBEDDING_MODEL=qllama/multilingual-e5-small`.
- Ollama trên máy mặc định chỉ nghe `127.0.0.1` → container không gọi được. Cách xử lý (chọn khi làm bước 2): đặt `OLLAMA_HOST=0.0.0.0` cho Ollama trên máy, **hoặc** thêm service `ollama` (image `ollama/ollama`, volume `ollama_data`, tự pull model lúc khởi động) vào `docker-compose.yml` để cả nhóm chạy `docker compose up` là có — đề xuất cách này vì đáp ứng DoD.

---

## 4. Bước 3 — Xử lý tài liệu bằng Docling

### 4.0. Spike đo đạc (làm đầu tiên, trong thư mục tạm, không đụng repo)
Chạy Docling trên tệp giáo án mẫu + 1 tệp DOCX tự soạn có heading, bảng dài. Ghi lại: thời gian, RAM đỉnh, Markdown đầu ra, cấp đề mục, bảng có giữ đúng 4 cột không, chân trang có bị gắn nhãn `page_footer` không. Kết quả spike quyết định các tham số dưới đây.

### 4.1. Cấu hình convert
| | PDF | DOCX |
|---|---|---|
| Backend | Pipeline PDF chuẩn | `MsWordDocumentBackend` (đọc trực tiếp XML, không cần model) |
| OCR | `do_ocr=False` (tài liệu có lớp chữ). Nếu một trang không có chữ → đánh dấu `needs_ocr` trong stats, **không OCR ở phase 1** | Không áp dụng |
| Bảng | `do_table_structure=True`, `TableFormerMode.ACCURATE`, `do_cell_matching=True` | Bảng Word đọc trực tiếp |
| Cấp đề mục | Bật `HeadingHierarchyOptions(enabled=True)` (bookmark → đánh số → cỡ chữ), có từ Docling 2.144 theo tài liệu thứ cấp — **kiểm tra lại bản đang cài**. Xem 4.2 | Lấy từ style Heading 1–6 của Word |
| Ảnh | `generate_picture_images=False` (phase 1 bỏ ảnh, chỉ giữ chú thích nếu có) | như trên |
| Giới hạn | `max_num_pages=60`, timeout 180 s/tệp | |

Đầu ra: `DoclingDocument` + `export_to_markdown()` (Markdown đầy đủ, lưu lên MinIO `lesson-materials/{lessonId}/{uuid}.md` để xem lại và gỡ lỗi).

### 4.2. Xác định đề mục — tổng quát, không dùng luật từ khóa
**Nguyên tắc: tách hai việc.**

| Việc | Cần độ chính xác | Lấy từ đâu |
|---|---|---|
| **Ranh giới chunk** (chỗ nào bắt đầu một mục mới) | Cao | Mọi phần tử Docling gắn nhãn `title` / `section_header`. Nhãn này do **model layout nhìn hình ảnh trang** sinh ra (cỡ chữ, đậm, khoảng trắng), không dựa vào chữ tiếng Việt hay tiếng Anh → tổng quát. **Không cần biết cấp** để cắt chunk. |
| **Cấp đề mục** (để dựng `heading_path`, mục lục, lọc theo mục) | Vừa phải: sai cấp chỉ làm đường dẫn kém đẹp, không làm hỏng chunk | Theo thứ tự tin cậy dưới đây |

**Thứ tự lấy cấp đề mục** (dừng ở nguồn đầu tiên có dữ liệu):
1. **DOCX**: style `Heading 1…6` / outline level của Word — chính xác, không cần đoán.
2. **PDF có bookmark** (xuất từ Word/Google Docs có bật “tạo bookmark”): dùng cây bookmark.
3. **PDF không bookmark**: đặc trưng trình bày — gom cụm theo cỡ chữ + đậm + **họ đánh số** (La Mã `I.`, số `1.`, số nhiều cấp `1.1`, chữ cái `a)`, không đánh số). Họ đánh số là tín hiệu hình thức, không phải từ khóa (“Hoạt động”, “Nhóm”…). `HeadingHierarchyOptions` của Docling làm đúng việc này — spike sẽ kiểm tra nó đọc giáo án mẫu ra sao.
4. **Lượt LLM “dựng mục lục”** — **không làm ở phase 1** (xem 0.5); để mở rộng khi spike cho thấy bước 3 đọc cấp đề mục PDF quá kém. Một lần mỗi tài liệu, chạy nền lúc ingest, áp dụng khi tài liệu là PDF không bookmark:
   - **Vào**: danh sách ứng viên đề mục (mọi `section_header` + dòng ngắn đứng riêng, in đậm mà Docling để là `text`), mỗi ứng viên kèm `id`, cỡ chữ, đậm, cấp đoán ở bước 3, 80 ký tự đầu nội dung bên dưới. Khoảng 1–2k token cho giáo án 10 trang.
   - **Ra (JSON)**: `[{id, is_heading, level, role}]` với `role ∈ THEORY | EXERCISE | ANSWER_KEY | OTHER`.
   - **Ràng buộc**: chỉ được chọn trong danh sách `id` đã gửi (không tự thêm đề mục), `level` 1–6, không đảo thứ tự. Kiểm tra lại đầu ra; sai định dạng hoặc lỗi gọi LLM → dùng kết quả bước 3, tài liệu vẫn `READY`.
   - Lượt này cũng thay luật từ khóa để gắn `content_role` (mục 5.5), xử lý được cả giáo án tiếng Anh lẫn tiếng Việt, kiểu đặt tên bất kỳ.
5. **Không có đề mục nào** (văn bản trơn): tách theo đoạn với ngân sách token (mục 5.2 bước 3), `heading_path = [tên tệp]`. Chunking không bao giờ phụ thuộc hoàn toàn vào việc đọc đúng đề mục.

Sau khi ingest, mục lục cuối cùng được lưu vào `lesson_materials.outline` (mục 7.1) — dùng cho lọc theo mục ở retrieval (mục 8) và để gia sư xem lại “AI đọc tài liệu của bạn thành các mục sau”.

### 4.3. Làm sạch
- Bỏ phần tử có nhãn `page_header`, `page_footer`; bỏ thêm dòng lặp ≥ 50% số trang (bắt chân trang “Page x of 4” nếu Docling gắn sai nhãn).
- Gộp đoạn bị cắt giữa trang (đoạn cuối trang không kết thúc bằng dấu câu + đoạn đầu trang sau viết thường).
- Chuẩn hóa Unicode NFC (tiếng Việt có 2 kiểu dựng dấu), gộp khoảng trắng, giữ nguyên `•`, `→`, `(+)/(-)/(?)`.
- Hộp ghi chú (“Lưu ý quan trọng…”, “Đáp án nhanh…”) giữ là đoạn riêng.

### 4.4. Gợi ý cho gia sư — prompt mẫu (giúp chất lượng, **không bắt buộc**)
Hệ thống vẫn chạy được với tài liệu bất kỳ (mục 4.2); prompt chỉ giúp tài liệu rơi vào trường hợp tốt nhất (có style Heading thật).

**Trên UI** (hộp tải tài liệu ở `ManageSessions.jsx`): dòng chữ “Mẹo: nên tải tệp .docx có dùng kiểu Đề mục 1/2/3” + nút `Sao chép prompt mẫu`.

**Prompt mẫu** (gia sư dán vào ChatGPT/Gemini… trước yêu cầu soạn bài):
```
Soạn giáo án theo đúng cấu trúc sau để tôi tải lên hệ thống:
- Một tiêu đề chính (Heading 1) là tên bài giảng.
- Mỗi phần lớn là Heading 2 (ví dụ: Mục tiêu, Lý thuyết, Luyện tập, Đáp án).
- Mục con là Heading 3, không sâu quá Heading 4.
- Kiến thức dạng so sánh/công thức trình bày bằng BẢNG thật, có dòng tiêu đề cột; không chèn bảng dạng ảnh.
- Mỗi câu hỏi bài tập viết thành đoạn thường hoặc danh sách đánh số, KHÔNG dùng Heading cho từng câu.
- Đáp án gom vào một phần riêng có tiêu đề "Đáp án".
- Không dùng emoji, không đặt nội dung quan trọng trong hộp văn bản nổi (text box).
```
Kèm hướng dẫn 1 dòng: “Dán kết quả vào Word hoặc Google Docs, kiểm tra các đề mục đang ở kiểu Heading, rồi tải về dạng .docx”.

---

## 5. Bước 4 — Chunking

Chunk được tạo bằng cách **duyệt cây `DoclingDocument`** (theo thứ tự đọc) và sinh Markdown cho từng chunk. Kết quả tương đương “tách Markdown theo header”, nhưng giữ được số trang và vị trí bảng — nếu tách trên chuỗi Markdown thuần thì mất thông tin trang.

### 5.1. Ngân sách token (theo tokenizer của model embedding)
| Tham số | Giá trị | Lý do |
|---|---|---|
| `MAX_TOKENS` | 400 | e5-small nhận tối đa 512 token; chừa ~80 token cho tiền tố ngữ cảnh + `passage: ` |
| `MIN_TOKENS` | 60 | nhỏ hơn thì gộp với chunk anh em |
| `OVERLAP` | 1 câu / 1 mục danh sách (≤ 50 token) | chỉ khi phải tách một mục văn bản dài; bảng không overlap |

### 5.2. Chunk văn bản (theo đề mục)
1. Duy trì ngăn xếp đề mục (cấp lấy theo 4.2) → `heading_path = ["Giáo án…", "II. Tiến trình…", "2. Hoạt động 2…", "Nhóm 1: Các thì Hiện tại"]`; mỗi chunk ghi `section_id` = id của đề mục lá trong mục lục.
2. Gom mọi đoạn văn/danh sách/hộp ghi chú nằm dưới cùng một đề mục lá thành **một chunk** cho đến khi gặp **bất kỳ** đề mục mới nào (không xét cấp) hoặc bảng.
3. Mục quá dài (> `MAX_TOKENS`): tách tại ranh giới đoạn → mục danh sách → câu. **Không** tách giữa câu hỏi trắc nghiệm và 4 phương án; không tách giữa một quy tắc và ví dụ của nó.
4. Mục quá ngắn (< `MIN_TOKENS`, vd. “Nhóm 1: Các thì Hiện tại” chỉ có tiêu đề rồi đến bảng): không tạo chunk riêng, chỉ đưa vào `heading_path` của chunk kế tiếp.
5. Đoạn mở đầu trước đề mục đầu tiên (tiêu đề, “Đối tượng… Thời lượng…”) → một chunk `DOC_INTRO`.

### 5.3. Chunk bảng
Mỗi bảng **luôn** là chunk riêng, không trộn với văn bản.

1. **Bảng vừa ngân sách** → 1 chunk `TABLE`, `content` = bảng Markdown đầy đủ.
2. **Bảng dài** → tách theo dòng, gom tham lam các dòng liên tiếp đến khi gần `MAX_TOKENS`; **mỗi phần lặp lại dòng tiêu đề cột** → `TABLE_PART` với `table_part = i`, `table_part_total = n`, `row_start/row_end`.
3. **Một dòng vẫn quá dài** (ô nhiều chữ): chuyển dòng đó sang dạng “cột: giá trị” và tách theo ô; nếu một ô vẫn quá dài thì tách theo câu trong ô, mỗi phần giữ tên cột + giá trị cột đầu (khóa dòng, vd. “Tên thì: Quá khứ hoàn thành”).
4. **Bảng vắt trang**: Docling có thể trả về 2 bảng; gộp lại nếu bảng sau liền ngay bảng trước, cùng số cột và (không có dòng tiêu đề hoặc tiêu đề trùng).
5. **Văn bản để embed khác với văn bản hiển thị**: Markdown có ký tự `|` nhúng kém, nên `embed_text` của bảng viết lại theo từng dòng:
   ```
   Nhóm 1: Các thì Hiện tại (bảng, dòng 1–3)
   Tên thì: 1. Hiện tại đơn (Present Simple); Công thức: (+) S + V(s/es) … ; Cách dùng: Thói quen… ; Dấu hiệu: always, usually…
   Tên thì: 2. Hiện tại tiếp diễn …
   ```
   `content` vẫn là bảng Markdown để đưa cho LLM và hiển thị.
6. Câu dẫn ngay trước bảng (nếu ≤ 1 câu) và caption được chép vào đầu chunk bảng.

Với tài liệu mẫu: 3 bảng (3, 3, 2 dòng) mỗi bảng ~250–400 token → dự kiến 1 chunk/bảng; nếu vượt thì tách 2 phần, phần nào cũng có dòng tiêu đề.

### 5.4. Tiền tố ngữ cảnh khi embed
```
passage: [Giáo án Chuyên đề: Hệ thống các thì > II. Tiến trình bài giảng > 3. Hoạt động 3: Các "bẫy" thường gặp]
<nội dung chunk>
```
Đường dẫn đề mục giúp các chunk ngắn (“After + S + V(QKHT)…”) vẫn tìm được bằng câu hỏi chung chung như “bẫy thì quá khứ hoàn thành”.

### 5.5. Gắn cờ nội dung
| Cờ | Cách nhận biết | Dùng để |
|---|---|---|
| `content_role = ANSWER_KEY` | Phase 1: tiêu đề mục (hoặc mục cha) chứa “đáp án / answer key / answers / key”, không phân biệt hoa thường, bỏ dấu; chunk thừa hưởng role của mục chứa nó. Prompt mẫu (4.4) yêu cầu đặt đáp án dưới tiêu đề “Đáp án” nên khớp ổn định. Mở rộng: LLM gắn role (4.2 bước 4) | **Ẩn với học sinh**; khi sinh quiz thì không lộ đáp án vào câu hỏi |
| `content_role = EXERCISE` | Mở rộng (LLM gắn role); phase 1 chưa dùng | Lọc khi muốn lấy bài tập mẫu |
| `content_role = THEORY` | Mặc định (cả khi LLM lỗi) | |
| `lang` = `vi` / `en` / `mixed` | Tỉ lệ ký tự có dấu tiếng Việt | Thống kê, tinh chỉnh sau này |

### 5.6. Dự kiến chunk cho tài liệu mẫu (~14 chunk)
`DOC_INTRO` · I. Mục tiêu · Hoạt động 1 · Bảng Nhóm 1 · Lưu ý quan trọng · Bảng Nhóm 2 · Bảng Nhóm 3 · Hoạt động 3 (quy tắc 1–2) · Hoạt động 3 (quy tắc 3–4) · Bài 1 · Bài 2 · Đáp án (ANSWER_KEY) · III. Dặn dò. Sẽ đối chiếu với kết quả thật ở spike.

---

## 6. Model embedding

### 6.1. Đã chốt: `intfloat/multilingual-e5-small` (chạy qua Ollama: `qllama/multilingual-e5-small`, xem 3.3)
| Tiêu chí | e5-small |
|---|---|
| Kích thước | 118M tham số (~470 MB fp32), vector **384 chiều** |
| Ngữ cảnh tối đa | 512 token (khớp ngân sách chunk 400) |
| Ngôn ngữ | Đa ngữ, có tiếng Việt và tiếng Anh |
| Giấy phép | MIT |
| Cách dùng | Bắt buộc tiền tố `query: ` cho câu hỏi và `passage: ` cho tài liệu; chuẩn hóa L2, so khớp cosine |
| Tốc độ CPU | Nhanh nhất trong các ứng viên; embed vài chục chunk/tài liệu mất vài giây |

Lý do chọn: máy chỉ có CPU và RAM trống ít; Docling đã chiếm phần lớn bộ nhớ. Trên VN-MTEB (truy xuất tiếng Việt), e5-small (34.1) gần như ngang e5-base (34.5) dù nhỏ hơn hơn 2 lần. Phần thua kém về độ chính xác được bù bằng **tìm kiếm lai với full-text** (mục 7).

### 6.2. Ứng viên so sánh (đổi bằng biến môi trường, không đổi code)
| Model | Tham số | Chiều | Max token | VN-MTEB Retrieval | Ghi chú |
|---|---|---|---|---|---|
| multilingual-e5-small | 118M | 384 | 512 | 34.1 | **Mặc định** |
| multilingual-e5-base | 278M | 768 | 512 | 34.5 | Không đáng nâng cấp |
| gte-multilingual-base | 305M | 768 | 8192 | 38.4 | Lựa chọn nâng cấp nếu đo thấy e5-small kém; cần `trust_remote_code` |
| bge-m3 | 568M | 1024 | 8192 | 39.8 | Tốt nhưng ~2.2 GB RAM, chậm trên CPU |
| embeddinggemma-300m | 308M | 768 (MRL 128–512) | 2048 | chưa có điểm VN | Phải chấp nhận giấy phép Gemma |
| Qwen3-Embedding-0.6B | 595M | ≤1024 | 32k | chưa có điểm truy xuất VN | Nặng nhất; tụt hạng ở ngôn ngữ Đông Nam Á (SEA-BED) |

Số liệu VN-MTEB là trung bình 15 bộ truy xuất dịch máy từ tiếng Anh, chỉ mang tính tham khảo. Bước 9 sẽ đo trên chính giáo án của dự án.

### 6.3. Đổi model
Cột `embedding vector(384)` gắn cứng số chiều. Lưu `embedding_model` trên từng chunk; đổi model = migration đổi số chiều + chạy lại toàn bộ index (có endpoint reindex-all cho admin). Truy vấn luôn lọc `embedding_model = <model hiện tại>`.

---

## 7. Lưu trữ — thiết kế bảng & metadata (V4)

### 7.1. Thêm cột vào `lesson_materials`
| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| `index_status` | varchar(20) NOT NULL DEFAULT 'PENDING', CHECK `PENDING/PROCESSING/READY/FAILED/SKIPPED` | Trạng thái xử lý |
| `index_error` | text | Lỗi gần nhất (hiển thị ngắn cho gia sư) |
| `index_attempts` | smallint DEFAULT 0 | Số lần thử |
| `indexed_at` | timestamptz | |
| `content_sha256` | char(64) | Bỏ qua xử lý lại nếu nội dung không đổi |
| `markdown_url` | varchar(500) | Bản Markdown trên MinIO |
| `page_count`, `chunk_count`, `total_tokens` | int | Thống kê; `total_tokens` dùng quyết định “lấy cả tài liệu” ở 8.3 |
| `outline` | jsonb | Mục lục: `[{section_id, parent_id, level, title, role, page_start, token_count, chunk_from, chunk_to}]` — dùng cho dropdown @mục, LLM chọn mục, hiển thị cho gia sư |
| `outline_source` | varchar(20) | `DOCX_STYLE / PDF_BOOKMARK / LAYOUT / LLM / NONE` — biết mục lục tin cậy đến đâu, phục vụ đánh giá |

Dữ liệu cũ: PDF/DOCX → `PENDING` (worker tự xử lý), IMAGE/AUDIO → `SKIPPED`.

### 7.2. Bảng mới `material_chunks`
```sql
CREATE TABLE material_chunks (
    id               bigserial PRIMARY KEY,
    material_id      bigint  NOT NULL REFERENCES lesson_materials(id) ON DELETE CASCADE,
    -- khóa phân quyền, chép xuống để lọc nhanh, không cần JOIN khi tìm kiếm
    lesson_id        bigint  NOT NULL,
    class_id         bigint  NOT NULL,
    tutor_id         bigint  NOT NULL,
    -- vị trí
    chunk_index      int     NOT NULL,           -- thứ tự trong tài liệu, dùng lấy chunk lân cận
    chunk_type       varchar(20) NOT NULL,       -- DOC_INTRO | TEXT | TABLE | TABLE_PART
    content_role     varchar(20) NOT NULL DEFAULT 'THEORY', -- THEORY | EXERCISE | ANSWER_KEY
    section_id       int,                        -- id đề mục lá trong lesson_materials.outline
    heading_path     text[]  NOT NULL DEFAULT '{}',
    section_title    varchar(300),               -- đề mục lá, để hiển thị nguồn
    page_start       int,
    page_end         int,
    -- bảng
    table_index      int,                        -- bảng thứ mấy trong tài liệu
    table_part       int,
    table_part_total int,
    row_start        int,
    row_end          int,
    -- nội dung
    content          text    NOT NULL,           -- Markdown, đưa cho LLM / hiển thị
    embed_text       text    NOT NULL,           -- văn bản đã embed (có tiền tố ngữ cảnh)
    lang             varchar(5),                 -- vi | en | mixed
    token_count      int     NOT NULL,
    content_tsv      tsvector GENERATED ALWAYS AS
                       (to_tsvector('simple', immutable_unaccent(coalesce(section_title,'') || ' ' || content))) STORED,
    embedding        vector(384) NOT NULL,
    embedding_model  varchar(100) NOT NULL,
    metadata         jsonb   NOT NULL DEFAULT '{}', -- mở rộng: caption, docling labels, needs_ocr…
    created_at       timestamptz NOT NULL DEFAULT now(),
    UNIQUE (material_id, chunk_index)
);
CREATE INDEX idx_mc_embedding ON material_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_mc_class     ON material_chunks (class_id, lesson_id);
CREATE INDEX idx_mc_material  ON material_chunks (material_id, section_id);
CREATE INDEX idx_mc_tsv       ON material_chunks USING gin (content_tsv);
```
- `immutable_unaccent` là hàm bọc `unaccent` khai báo `IMMUTABLE` (bắt buộc để dùng trong cột generated). Cấu hình `simple` vì Postgres không có bộ tách từ tiếng Việt; bỏ dấu giúp gõ “qua khu hoan thanh” vẫn khớp.
- Vì sao chép `class_id/tutor_id` xuống chunk: mọi truy vấn đều lọc theo lớp (AD-3), chép xuống thì lọc + tìm vector trong một câu SQL. Lớp/buổi không đổi chủ sau khi tạo nên không lo lệch dữ liệu.
- Dữ liệu nhỏ (vài nghìn chunk/lớp) → khi lọc theo `class_id`, Postgres thường quét tuần tự chính xác, nhanh hơn HNSW. HNSW để sẵn cho tìm kiếm trên toàn bộ tài liệu của gia sư; bật `SET hnsw.iterative_scan = relaxed_order` (pgvector ≥ 0.8) để lọc không bị thiếu kết quả.

---

## 8. Retrieval

### 8.1. Phạm vi & phân quyền (AD-3)
| Người gọi | Phạm vi được tìm |
|---|---|
| Gia sư | Lớp của mình; tùy chọn thu hẹp theo `lesson_id` hoặc `material_ids` |
| Học sinh (nếu làm sau) | Lớp của mình, **loại `content_role = ANSWER_KEY`**, chỉ buổi đang `PUBLISHED` |

### 8.2. Tầng 1 — Lọc metadata cứng bằng @mention (không LLM, không đoán)
- Trong ô chat của trợ lý soạn quiz, gõ `@` → dropdown các tài liệu `READY` của lớp, hiển thị `Buổi 3 · Giáo án các thì.pdf`. Chọn xong, frontend gửi **`material_ids` dạng ID** trong request — backend không tách tên tài liệu ra từ câu chữ, nên không có chuyện khớp nhầm tên.
- **Đã chốt — làm ở phase 1:** chọn thêm mục: `@Giáo án các thì › Hoạt động 3` → gửi kèm `section_ids` (lấy từ `outline`, chọn mục cha thì gồm mọi mục con). Đây là cách lọc theo mục **chắc chắn nhất**, gia sư tự chỉ, không tốn LLM. Có thể @ nhiều tài liệu/mục trong một yêu cầu.
- Backend kiểm tra mọi `material_id` thuộc lớp của gia sư (AD-3) → không thuộc thì 403; `section_id` không có trong outline → bỏ qua.

### 8.3. Tầng 2 — Lấy hết hay tìm kiếm?
Phạm vi = các mục/tài liệu đã @, **bỏ `ANSWER_KEY`**.
1. **Tổng token của phạm vi ≤ `FULL_CONTEXT_BUDGET`** (mặc định 6.000) → đưa **toàn bộ** chunk theo thứ tự đọc, kèm tiêu đề mục. Không gọi embedding, không search. Đây là trường hợp thường gặp (giáo án mẫu ~4 trang). Với sinh quiz: đủ độ phủ, không sót.
2. **Vượt ngân sách** (tài liệu dài mà gia sư chỉ @ tài liệu, không chọn mục) → hybrid search (8.4) trong phạm vi đó, với câu yêu cầu của gia sư làm truy vấn; trả kèm gợi ý cho gia sư: “Tài liệu dài, hãy chọn mục cụ thể để câu hỏi bám sát hơn”.
3. **Không @ gì** → hybrid search trên mọi tài liệu `READY` của lớp; không có kết quả vượt ngưỡng → sinh quiz như hiện nay (không dùng tài liệu) và báo “Không tìm thấy nội dung liên quan trong tài liệu của lớp”.

### 8.4. Tầng 3 — Hybrid search (trong phạm vi đã lọc)
1. **Chuẩn hóa câu hỏi**: NFC, cắt khoảng trắng, giới hạn 500 ký tự (dùng `search_query` nếu có).
2. **Dense**: AI `/embed` với tiền tố `query: ` → lấy top 20 theo cosine trong phạm vi.
3. **Lexical**: `websearch_to_tsquery('simple', immutable_unaccent(:q))` trên `content_tsv` → top 20 theo `ts_rank_cd`. Bắt tốt từ khóa chính xác (“since”, “by the time”, “V3/ed”) mà embedding nhỏ hay bỏ sót.
4. **Hợp nhất RRF**: `score = Σ 1/(60 + rank_i)` → top `k` (mặc định 6).
5. **Ngưỡng**: nếu cosine tốt nhất < ngưỡng (đo ở bước 9, dự kiến ~0.78 với e5) **và** không có kết quả lexical → trả “không tìm thấy trong tài liệu”, không ép LLM bịa.
6. **Mở rộng ngữ cảnh**:
   - Trúng `TABLE_PART` → kéo thêm các phần cùng `table_index` nếu tổng token còn trong ngân sách (để LLM thấy đủ bảng).
   - Hai chunk liền nhau (`chunk_index` kề nhau, cùng mục) → gộp thành một đoạn.
   - Sắp lại theo (`material_id`, `chunk_index`) để giữ thứ tự đọc.
7. **Ngân sách ngữ cảnh** cho LLM: tối đa ~2.500 token; mỗi đoạn kèm nguồn `[tên tệp — mục — trang x]`.

Một câu SQL (CTE) làm bước 2–4; backend chỉ cần gọi AI để lấy vector câu hỏi.

### 8.5. Luồng phase 1 (backend điều phối, giữ AD-2)
```
FE (yêu cầu + @material_ids/@section_ids)
 → BE kiểm quyền, đọc outline, tính tổng token phạm vi
 → [≤ ngân sách] lấy hết chunk theo thứ tự
 → [vượt / không @] AI /embed → BE SQL hybrid (RRF) → top-k
 → AI /quiz/chat (ngữ cảnh + nguồn, dặn: bám nội dung tài liệu, không chép đáp án)
 → FE hiển thị câu hỏi + “Nguồn: Giáo án các thì › Hoạt động 3”
```

### 8.6. Nơi dùng kết quả — **đã chốt: A**
Trợ lý soạn quiz hiện có (`QuizAiAssistant` → `/quiz/chat`), gia sư @ tài liệu › mục. Ô tìm kiếm cho gia sư (B) và hỏi đáp cho học sinh (C) để sau; API tìm kiếm vẫn làm để chạy bộ đánh giá.

---

## 8.9. Hướng mở rộng (không làm ở phase 1)
Giữ lại thiết kế dưới đây để đưa vào phần “hướng phát triển” của báo cáo, hoặc làm nếu bộ đánh giá cho thấy cần.

### 8.9.1. LLM chọn mục (route)
Khi tài liệu dài và gia sư không chọn mục: LLM nhận **mục lục** (không nhận nội dung) + yêu cầu, trả `section_ids` — chỉ được chọn id có sẵn. Thay cho bước 8.3.2.

### 8.9.2. Reranker
- Chỉ chạy khi đi qua tầng 3 (đường “lấy hết” không cần xếp hạng). Sau lọc metadata, số ứng viên nhỏ (≤ 20–30) nên cross-encoder trên CPU chấp nhận được.
- Ứng viên: `Alibaba-NLP/gte-multilingual-reranker-base` (~306M, đa ngữ, Apache-2.0) — nhẹ hơn `bge-reranker-v2-m3` (~568M). **Kiểm tra lại kích thước, giấy phép và đo độ trễ ở spike** trước khi chốt.
- Bật/tắt bằng biến môi trường; bộ đánh giá (mục 10) so sánh có/không rerank — chỉ giữ nếu Hit@k tăng rõ.
- RRF top 20 → rerank → top 6 → sang 8.9.3.

### 8.9.3. Judge — đánh giá ngữ cảnh đã đủ chưa, thiếu thì lấy thêm
Ý tưởng là một dạng **Corrective RAG**. Không làm ở phase 1 vì đường “lấy hết” đã chiếm phần lớn trường hợp (xem 0.5).

**Về model Jev (TypeSafe, ra 09/2026, bản mới nhất 1.14):**
| | |
|---|---|
| Là gì | “Decision model” (System-1): không sinh văn bản, trả lời câu hỏi có kiểu `noul` (có/không → xác suất), `choice` (chọn nhãn → phân phối xác suất), `score` (thang thứ bậc). Một lần chạy, ~0,4–0,5 s/lượt |
| Giá / cách dùng | ~0,042 USD/1 triệu token vào, đầu ra miễn phí. **Đóng, chỉ qua API** (TypeSafe, OpenRouter Decisions API, Cloudflare, Vercel) — không chạy local, API riêng (không tương thích OpenAI chat) → phải viết client mới trong `llm.py` |
| Giới hạn | 64K token/yêu cầu; nhà cung cấp khuyên rút gọn đầu vào > ~8K token |
| Mạnh | Đánh giá cặp, phân loại có/không, kiểm chứng claim có dựa trên tài liệu (ngang model frontier trên LLM-AggreFact), rất rẻ, xác suất ổn định giữa các lần gọi |
| Yếu | Ngữ cảnh dài (8K–32K tụt ~10 điểm so với GPT-5.6); **đếm, số học** (câu “đủ cho 10 câu không?” cần đếm); thiên vị phương án đầu trong `choice`; dễ chấp nhận claim sai hơn (false verification 23% so với 14%); tiếng Anh tốt nhất, **chưa có số liệu tiếng Việt** |

**Đánh giá cho dự án:** Jev hợp với việc **có/không đơn giản** (vd. sau khi sinh: “câu hỏi này có dựa trên đoạn tài liệu X không?” cho từng câu — rẻ, nhanh). Không hợp với vai judge “ngữ cảnh đủ cho N câu chưa, thiếu gì, lấy gì tiếp” vì cần đếm, cần sinh danh sách ý thiếu và truy vấn mới — Jev không sinh văn bản được. Nếu làm 8.9.3 thì: judge sinh JSON bằng LLM hiện có; Jev (tùy chọn) chỉ làm bước kiểm tra từng câu hỏi bám tài liệu. Cần bộ đánh giá tiếng Việt nhỏ trước khi tin dùng.

Thiết kế judge (nếu làm), với các điều kiện sau để không lặp vô hạn hay tốn kém:

**Đầu vào judge** (`/rag/judge`): yêu cầu (vd. “10 câu trắc nghiệm về các thì quá khứ”), các đoạn ngữ cảnh đã lấy, **mục lục các mục chưa lấy**.

**Đầu ra (JSON)**:
```json
{
  "verdict": "SUFFICIENT | PARTIAL | INSUFFICIENT",
  "covered": ["quá khứ đơn", "quá khứ tiếp diễn"],
  "missing": ["quá khứ hoàn thành"],
  "next_action": { "type": "ADD_SECTIONS | SEARCH | STOP", "section_ids": [], "query": "" },
  "max_items_supported": 6
}
```

**Vòng lặp (backend điều phối):**
1. `SUFFICIENT` → sinh quiz.
2. `PARTIAL/INSUFFICIENT` + `ADD_SECTIONS` → lấy thêm các mục đó (id phải có trong mục lục); `SEARCH` → chạy tầng 3 với `query` mới, loại chunk đã có.
3. Dừng khi: `SUFFICIENT`, **tối đa 2 vòng bổ sung**, hết ngân sách ngữ cảnh, hoặc vòng mới không thêm được chunk nào.
4. Vẫn thiếu → **không để LLM bịa**: sinh đúng `max_items_supported` câu, và trả kèm cảnh báo cho gia sư: “Bài giảng chỉ đủ nội dung cho 6 câu; phần *quá khứ hoàn thành* không có trong tài liệu”. Gia sư có thể chọn “Cho phép dùng kiến thức chung” để sinh nốt (câu đó gắn nhãn `Ngoài tài liệu`).

**Lưu ý:**
- Ở đường “lấy hết” (8.3 bước 1), judge **không có gì để lấy thêm**, chỉ còn tác dụng cảnh báo tài liệu thiếu. Vẫn nên chạy để có `max_items_supported`, hoặc gộp phán đoán này vào chính lời gọi sinh quiz cho đỡ 1 lượt.
- Judge dùng model rẻ/nhanh qua `LLM_JUDGE_MODEL`, nhiệt độ 0; mặc định dùng `LLM_MODEL` hiện có nếu không cấu hình.
- Chi phí xấu nhất mỗi yêu cầu: route 1 + judge 3 + sinh 1 = 5 lượt LLM. Thường gặp (giáo án nhỏ): judge 1 + sinh 1.
- Ghi log `verdict`, số vòng, số chunk mỗi vòng → số liệu cho báo cáo (bao nhiêu % yêu cầu phải lấy thêm, judge có cải thiện chất lượng không).

### 8.9.4. Phase 1 xử lý “tài liệu không đủ” thế nào (đã chốt câu 5)
Không có judge riêng: prompt `/quiz/chat` dặn LLM chỉ dùng nội dung tài liệu; nếu tài liệu không đủ cho số câu yêu cầu thì sinh ít hơn và trả thêm trường `coverage_note` (vd. “Tài liệu chỉ đủ cho 6 câu; không có phần quá khứ hoàn thành”). FE hiện ghi chú này cho gia sư. Gộp vào lời gọi sinh quiz nên không tốn thêm lượt.

---

## 9. API

### AI service (nội bộ)
| Endpoint | Vào | Ra |
|---|---|---|
| `POST /api/v1/ai/rag/ingest` | multipart: `file`, `file_type` (PDF/DOCX), `material_id` | `{ markdown, page_count, embedding_model, chunks: [ {chunk_index, chunk_type, content_role, heading_path, section_title, page_start, page_end, table_*, row_*, content, embed_text, lang, token_count, embedding[], metadata} ], stats: {elapsed_ms, needs_ocr_pages[]} }` |
| `POST /api/v1/ai/embed` | `{ texts: [...], kind: "query" \| "passage" }` | `{ model, dim, vectors: [[...]] }` |
| (sửa) `POST /api/v1/ai/quiz/chat` | thêm `contexts: [{source, content}]` (tùy chọn) | thêm `coverage_note` |

`/rag/ingest` trả thêm `outline` và `outline_source` (mục 4.2). Mở rộng (8.9, không làm phase 1): `/rag/route`, `/rag/rerank`, `/rag/judge`.

Lỗi: 422 (tệp hỏng/không đọc được), 413 (quá số trang), 502/504 (quá tải/timeout).

### Backend
| Method | Path | Quyền | Việc |
|---|---|---|---|
| (sửa) POST | `/lessons/{id}/materials` | TUTOR | Lưu + `PENDING`, phát sự kiện sau commit |
| POST | `/lessons/{id}/materials/{materialId}/reindex` | TUTOR chủ lớp | Xử lý lại khi `FAILED` |
| GET | `/classes/{classId}/materials/outline` | TUTOR chủ lớp | Danh sách tài liệu `READY` + mục lục, cho dropdown `@tài liệu › mục` |
| GET | `/classes/{classId}/materials/search?q=&materialIds=&k=` | TUTOR chủ lớp | Trả top-k chunk + nguồn (chạy bộ đánh giá, gỡ lỗi) |
| (sửa) POST | API trợ lý quiz hiện có | TUTOR | Nhận thêm `materialIds`, `sectionIds`; backend dựng ngữ cảnh theo 8.3 rồi gửi `/quiz/chat` |
| (sửa) GET danh sách tài liệu | | | Trả thêm `indexStatus`, `chunkCount`, `indexError` |

### Worker (backend)
- `@TransactionalEventListener(AFTER_COMMIT)` + `@Async("ragExecutor")`, executor **1 luồng**, hàng đợi 50.
- Cập nhật `PROCESSING` → gọi AI (timeout đọc 300 s, không retry tự động vì việc nặng) → transaction ghi chunk → `READY`.
- Job `@Scheduled` mỗi 5 phút: nhặt `PENDING` bị bỏ sót (backend khởi động lại) và `PROCESSING` quá 10 phút → về `PENDING`; tối đa 3 lần thử rồi `FAILED`.
- Xóa tài liệu → chunk tự xóa (`ON DELETE CASCADE`) + xóa tệp `.md` trên MinIO.
- `content_sha256` trùng với bản đã `READY` → bỏ qua, không embed lại.
- Ghi audit `INDEX_LESSON_MATERIAL`, và ghi số chunk/thời gian để phục vụ thống kê chi phí (WBS 9.2).

### Frontend (`ManageSessions.jsx`)
- Badge trạng thái bên cạnh mỗi tài liệu: `Đang xử lý` (blue, `Loader2`), `Sẵn sàng cho AI` (emerald), `Lỗi xử lý` (rose + nút `Xử lý lại`), tài liệu cũ không hỗ trợ → không hiện badge.
- Tự tải lại trạng thái mỗi 5 s khi còn tài liệu `PENDING/PROCESSING`.

---

## 10. Kiểm thử & đánh giá

### Unit test (AI service, `pytest`)
- Dựng mục lục: DOCX có style Heading → cấp đúng; PDF không bookmark → cấp theo cỡ chữ/họ đánh số; LLM trả id lạ / level ngoài 1–6 / JSON hỏng → rơi về kết quả layout, tài liệu vẫn `READY`; tài liệu không đề mục → chunk theo đoạn.
- Câu bài tập `1. Look!` **không** thành đề mục (vì Docling không gắn `section_header`, và nếu là ứng viên thì LLM loại).
- Bảng nhỏ → 1 chunk; bảng 40 dòng → nhiều phần, phần nào cũng có dòng tiêu đề, `row_start/row_end` liên tục, không mất dòng; một dòng quá dài → tách theo ô.
- Không chunk nào vượt `MAX_TOKENS`; câu trắc nghiệm không tách khỏi phương án.
- Chân trang “Page x of y” không xuất hiện trong chunk.
- “Đáp án nhanh…” → `ANSWER_KEY`.
- Snapshot: giáo án mẫu → danh sách chunk (lưu file JSON kỳ vọng).

### Backend (JUnit, Mockito)
- Upload chỉ nhận PDF/DOCX (đuôi, Content-Type, magic bytes).
- Worker: thành công / AI lỗi → `FAILED` / tệp trùng hash → bỏ qua.
- Tìm kiếm: gia sư khác lớp → 403; học sinh không thấy `ANSWER_KEY`.

### Bộ đánh giá truy xuất (phục vụ cả báo cáo đồ án)
~25 câu hỏi trên giáo án mẫu, trộn Việt/Anh/không dấu, mỗi câu gắn chunk đúng. Ví dụ:
- “Dấu hiệu nhận biết thì hiện tại hoàn thành” → bảng Nhóm 1
- “when vs while past continuous” → Hoạt động 3, quy tắc 2
- “sau as soon as có dùng will không” → quy tắc 4
- “cong thuc qua khu hoan thanh” (không dấu) → bảng Nhóm 2
- “đáp án bài 2” → ANSWER_KEY (gia sư thấy, học sinh không)

Chỉ số: Hit@1, Hit@5, MRR. So sánh các cấu hình: dense e5-small, lexical, hybrid e5-small, hybrid gte-multilingual-base, hybrid + rerank → chọn cấu hình cuối và ngưỡng ở 8.4.

Bổ sung:
- **DOCX vs PDF** cùng nội dung → so `outline_source` và độ đúng cấp đề mục.
- **Quiz có/không dùng tài liệu**: cùng 5 yêu cầu, sinh quiz khi không @ và khi @ giáo án → gia sư chấm tay số câu bám nội dung đã dạy. Đây là số liệu trả lời trực tiếp câu “RAG có ích không” cho báo cáo.
- **`coverage_note`**: ~5 yêu cầu cố ý vượt nội dung tài liệu → LLM có báo thiếu đúng không.
- (Mở rộng 8.9) route / judge / Jev: chỉ đo nếu làm.

---

## 11. Thứ tự thực hiện (mỗi bước dừng cho bạn kiểm tra)

| # | Việc | Kết quả kiểm tra được |
|---|---|---|
| 0 | Spike: cài Docling vào thư mục tạm, chạy trên giáo án mẫu; gọi Ollama e5-small | Markdown, mục lục, danh sách chunk, thời gian, RAM, số chiều vector — gửi bạn xem |
| 1 | Chỉ nhận PDF/DOCX (mục 2) | Upload ảnh/âm thanh/.doc bị từ chối, test xanh |
| 2 | Đổi image pgvector + service Ollama trong compose + migration V4 | `\dx` có `vector`, bảng `material_chunks` tạo được, AI gọi được Ollama |
| 3 | AI service: convert + mục lục (DOCX style → bookmark → layout) + chunker + unit test | `pytest` xanh, snapshot giáo án mẫu (PDF) + bản DOCX cùng nội dung |
| 4 | AI service: embedding qua Ollama + `/rag/ingest` + `/embed` + Dockerfile | `curl` ingest giáo án mẫu trả chunk + vector + outline |
| 5 | Backend: cột trạng thái + outline, worker, reindex, xóa | Upload → READY, số chunk đúng |
| 6 | Backend: API outline, lọc @tài liệu › mục, “lấy hết nếu vừa ngân sách”, search hybrid, phân quyền | Bộ câu hỏi đánh giá chạy được |
| 7 | Frontend: badge trạng thái, prompt mẫu, dropdown `@tài liệu › mục` trong trợ lý quiz | Kiểm thử tay light/dark, mobile |
| 8 | Nối vào `/quiz/chat` + `coverage_note` + hiển thị nguồn | Quiz sinh từ giáo án mẫu bám nội dung, có nguồn, báo thiếu khi vượt tài liệu |
| 9 | Đánh giá + cập nhật `ARCHITECTURE.md` (AD mới cho RAG), `ERD.md`, `API_DESIGN.md`, `ai/README.md` | Bảng số liệu cho báo cáo |

## 12. Rủi ro
| Rủi ro | Cách xử lý |
|---|---|
| Image AI service phình to (torch + model Docling, vài GB), build lâu | torch CPU, tải model lúc build, cache volume |
| RAM laptop thiếu khi chạy cùng Rocket.Chat | Xử lý 1 tệp/lần, giới hạn luồng, có thể tắt profile `messaging` khi dev RAG |
| Docling đọc sai cấp đề mục / bảng | Ranh giới chunk không phụ thuộc cấp; cấp lấy theo DOCX style → bookmark → layout; prompt mẫu khuyến khích DOCX; snapshot test; spike bước 0 sẽ lộ sớm. Nếu PDF quá kém → bật LLM dựng mục lục (8.9 / 4.2 bước 4) |
| `qllama/multilingual-e5-small` là bản cộng đồng | Spike so số chiều + chuẩn hóa; ghi rõ digest model trong README |
| Ollama trên máy không cho container gọi | Service `ollama` trong compose (3.3) |
| PDF scan không có chữ | Phase 1 báo `needs_ocr`, chunk rỗng → `FAILED` với thông báo rõ “Tệp là ảnh scan, chưa hỗ trợ” |
| Đổi image Postgres ảnh hưởng cả nhóm | Thông báo trước, hướng dẫn xóa volume trong mô tả PR |
| Phiên bản Docling/pgvector khác tài liệu | Ghim phiên bản trong `requirements.txt` và tag image sau khi spike |

## 13. Đã chốt
1. Dùng cho trợ lý soạn quiz; làm `@tài liệu › mục` ở phase 1; bỏ LLM chọn mục (để mở rộng).
2. `multilingual-e5-small` qua Ollama (`qllama/multilingual-e5-small`).
3. Đổi image pgvector → xóa volume Postgres tạo lại.
4. Spike bước 0 (chạy thử Docling trên giáo án mẫu để xem nó đọc đề mục, bảng ra sao trước khi viết code thật) là bước đầu tiên **khi bạn cho phép bắt đầu code**; chưa cài gì cho tới lúc đó.
5. Tài liệu không đủ → chỉ sinh số câu tài liệu cho phép + `coverage_note` cảnh báo.
6. Phase 1 rút gọn theo 0.5: không reranker, không judge lặp, không LLM trong chunking; Jev ghi ở 8.9.3, không dùng.
