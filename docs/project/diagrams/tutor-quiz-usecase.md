# Sơ đồ Use Case chi tiết — Gia sư soạn và giao Quiz

**Phạm vi:** UC-T06 — Soạn & Giao Quiz ôn tập qua Trợ lý AI, bao gồm soạn thủ công, nhập JSON, hỗ trợ AI, lưu nháp, giao bài, theo dõi trạng thái và các thao tác sau khi giao.

**Tác nhân chính:** Gia sư  
**Tác nhân liên quan:** Học sinh, Backend, AI Service, Dịch vụ thông báo, Audit Log

> Tài liệu này mô tả nghiệp vụ và tương tác hệ thống theo mô hình hiện tại của EnglishPath. Quiz được gắn với **Bài giảng (`lesson`)**, không gắn trực tiếp với ca dạy.

---

## 1. Phạm vi và mục tiêu

Tính năng cho phép gia sư:

1. Chọn một bài giảng thuộc lớp đang phụ trách.
2. Tạo bộ câu hỏi trắc nghiệm theo bốn cách:
   - Soạn thủ công;
   - Nhập dữ liệu JSON;
   - Nhờ Trợ lý AI sinh hoặc chỉnh sửa câu hỏi;
   - Kết hợp các cách trên trong cùng một bản nháp.
3. Kiểm tra và chỉnh sửa câu hỏi trước khi lưu.
4. Lưu quiz ở trạng thái `DRAFT`.
5. Giao quiz cho học sinh với hạn nộp.
6. Theo dõi việc học sinh bắt đầu làm, hoàn thành hoặc quá hạn.
7. Đổi hạn nộp, chỉnh sửa có kiểm soát hoặc thu hồi quiz đã giao theo quy tắc nghiệp vụ.

### 1.1. Ngoài phạm vi

- Không giao cùng một quiz cho nhiều học sinh; mỗi `lesson` thuộc một `class`, và lớp hiện có một học sinh.
- AI không tự lưu quiz và không tự giao quiz.
- AI Service không truy cập trực tiếp cơ sở dữ liệu nghiệp vụ.
- Không gửi tên, số điện thoại hoặc dữ liệu định danh trực tiếp của học sinh sang AI Service.
- Không hỗ trợ nhiều lượt làm cho cùng một quiz.

---

## 2. Sơ đồ Use Case tổng quát

```mermaid
flowchart LR
    T[Gia sư]
    S[Học sinh]
    B[Backend EnglishPath]
    AI[AI Service]
    N[Dịch vụ thông báo]
    AL[Audit Log]

    subgraph Q[Phân hệ Quản lý Quiz]
        UC1((Mở không gian soạn quiz))
        UC2((Soạn câu hỏi thủ công))
        UC3((Nhập quiz từ JSON))
        UC4((Nhờ AI tạo / sửa câu hỏi))
        UC5((Kiểm tra và chỉnh sửa quiz))
        UC6((Lưu quiz nháp))
        UC7((Giao quiz))
        UC8((Đổi hạn nộp))
        UC9((Sửa quiz đã giao))
        UC10((Thu hồi quiz))
        UC11((Theo dõi trạng thái làm bài))
    end

    T --> UC1
    T --> UC2
    T --> UC3
    T --> UC4
    T --> UC5
    T --> UC6
    T --> UC7
    T --> UC8
    T --> UC9
    T --> UC10
    S --> UC11

    UC1 --> B
    UC2 --> B
    UC3 --> B
    UC4 --> B
    UC4 --> AI
    UC5 --> B
    UC6 --> B
    UC7 --> B
    UC7 --> N
    UC7 --> AL
    UC8 --> B
    UC8 --> N
    UC8 --> AL
    UC9 --> B
    UC9 --> AL
    UC10 --> B
    UC10 --> AL
    UC11 --> B
```

### 2.1. Quan hệ giữa các Use Case

```mermaid
flowchart TD
    A[Chọn bài giảng] --> B[Mở không gian soạn quiz]
    B --> C{Nguồn câu hỏi}
    C -->|Soạn tay| D[Nhập câu hỏi]
    C -->|JSON| E[Kiểm định và nhập JSON]
    C -->|AI| F[Gửi yêu cầu AI]
    F --> G[AI trả đề xuất]
    G --> H[Gộp vào biểu mẫu + Hoàn tác]
    D --> I[Kiểm tra / chỉnh sửa]
    E --> I
    H --> I
    I --> J{Hành động}
    J -->|Lưu nháp| K[DRAFT]
    J -->|Giao bài| L[Chọn hạn nộp]
    L --> M[ASSIGNED]
    M --> N{Học sinh làm bài}
    N -->|Bắt đầu| O[IN_PROGRESS]
    N -->|Trả lời đủ| P[COMPLETED]
    N -->|Truy cập sau hạn| Q[EXPIRED]
    M --> R[Đổi hạn / sửa / thu hồi theo quy tắc]
    P --> R
    Q --> R
```

---

## 3. Danh sách Use Case thành phần

| Mã | Use Case | Tác nhân chính | Điều kiện kết thúc |
|---|---|---|---|
| UC-T06.1 | Mở không gian soạn quiz | Gia sư | Form soạn quiz hiển thị đúng bài giảng và ngữ cảnh học sinh |
| UC-T06.2 | Soạn câu hỏi thủ công | Gia sư | Danh sách câu hỏi hợp lệ nằm trong form |
| UC-T06.3 | Nhập quiz từ JSON | Gia sư | JSON hợp lệ được chuyển thành câu hỏi nháp |
| UC-T06.4 | Nhờ AI tạo hoặc sửa câu hỏi | Gia sư, AI Service | Đề xuất AI được gộp vào form; gia sư vẫn là người quyết định |
| UC-T06.5 | Kiểm tra và chỉnh sửa quiz | Gia sư | Quiz đạt điều kiện tối thiểu để lưu hoặc giao |
| UC-T06.6 | Lưu quiz nháp | Gia sư | Quiz ở `DRAFT` |
| UC-T06.7 | Giao quiz | Gia sư, Học sinh | Quiz ở `ASSIGNED`, học sinh nhận thông báo |
| UC-T06.8 | Theo dõi trạng thái làm bài | Học sinh, Backend | Trạng thái và kết quả được cập nhật |
| UC-T06.9 | Đổi hạn nộp | Gia sư | Hạn nộp mới được lưu và ghi audit |
| UC-T06.10 | Sửa quiz đã giao | Gia sư | Nội dung hiện có được sửa, bài làm bị ảnh hưởng được chấm lại |
| UC-T06.11 | Thu hồi quiz | Gia sư | Tiến độ bị xóa, quiz trở về `DRAFT`, audit vẫn giữ |

---

## 4. Quy tắc nghiệp vụ và trạng thái

### 4.1. Quyền truy cập

- Gia sư phải đăng nhập bằng JWT hợp lệ.
- Gia sư chỉ được thao tác với quiz thuộc `lesson` của lớp mà họ đang phụ trách.
- Mọi endpoint phải kiểm tra ownership ở Backend; không tin `lessonId`, `quizId` hoặc `tutorId` do frontend gửi lên.
- AI Chat cũng phải kiểm tra ownership trước khi gom ngữ cảnh gửi sang AI Service.

### 4.2. Trạng thái Quiz

| Trạng thái | Ý nghĩa | Thao tác được phép |
|---|---|---|
| `DRAFT` | Quiz đã lưu nhưng chưa giao | Sửa, xóa câu, thêm câu, giao, thu hồi không áp dụng |
| `ASSIGNED` | Đã giao cho học sinh, còn hạn hoặc đang chờ làm | Đổi hạn, sửa nội dung hiện có, thu hồi |
| `IN_PROGRESS` | Học sinh đã bắt đầu làm nhưng chưa trả lời đủ | Gia sư được đổi hạn, sửa nội dung hiện có, thu hồi |
| `COMPLETED` | Học sinh đã trả lời đủ | Xem kết quả, sửa nội dung hiện có, thu hồi |
| `EXPIRED` | Học sinh truy cập sau hạn hoặc quiz đã hết hạn | Xem kết quả/trạng thái, thu hồi theo quy tắc |

### 4.3. Quy tắc chuyển trạng thái

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Gia sư lưu quiz
    DRAFT --> ASSIGNED: Giao bài + deadline hợp lệ
    ASSIGNED --> IN_PROGRESS: Học sinh bắt đầu làm
    ASSIGNED --> EXPIRED: Truy cập sau deadline
    IN_PROGRESS --> COMPLETED: Trả lời đủ câu hỏi
    IN_PROGRESS --> EXPIRED: Quá deadline khi chưa hoàn thành
    ASSIGNED --> DRAFT: Gia sư thu hồi
    IN_PROGRESS --> DRAFT: Gia sư thu hồi
    COMPLETED --> DRAFT: Gia sư thu hồi
    EXPIRED --> DRAFT: Gia sư thu hồi
    ASSIGNED --> ASSIGNED: Đổi deadline / sửa nội dung hiện có
    IN_PROGRESS --> IN_PROGRESS: Sửa nội dung + rescore
    COMPLETED --> COMPLETED: Sửa nội dung + rescore
```

### 4.4. Quy tắc dữ liệu câu hỏi

Mỗi câu hỏi phải có:

- Nội dung câu hỏi không rỗng;
- Đúng bốn lựa chọn A, B, C, D;
- Một đáp án đúng thuộc A–D;
- Độ khó CEFR hợp lệ từ `A1` đến `C2`;
- Mã kỹ năng thuộc danh mục kỹ năng hợp lệ;
- Giải thích đáp án nếu nguồn dữ liệu cung cấp hoặc AI sinh ra;
- Thứ tự câu hỏi ổn định trong quiz.

---

## 5. Đặc tả luồng chi tiết

### UC-T06.1 — Mở không gian soạn quiz

**Tiền điều kiện**

- Gia sư đã đăng nhập.
- Lớp học ở trạng thái `ACTIVE` hoặc trạng thái được nghiệp vụ cho phép.
- Bài giảng tồn tại và thuộc lớp của gia sư.

**Luồng chính**

1. Gia sư mở chi tiết lớp học và chọn tab **Bài giảng**.
2. Gia sư chọn một bài giảng.
3. Gia sư nhấp **Soạn Quiz** hoặc mở một quiz `DRAFT` có sẵn.
4. Backend kiểm tra quyền sở hữu bài giảng.
5. Hệ thống tải danh sách quiz của bài giảng và hiển thị không gian làm việc hai khu vực:
   - Khu vực câu hỏi: danh sách câu hỏi, biểu mẫu chỉnh sửa, xem trước đáp án;
   - Khu vực trợ lý: chat AI, lịch sử tối đa 10 tin gần nhất, nút hoàn tác và tùy chọn nhập JSON.
6. Hệ thống có thể hiển thị bảng thống kê kỹ năng học sinh, ưu tiên kỹ năng có tỷ lệ sai cao hoặc lâu chưa ôn.

**Luồng ngoại lệ**

- Bài giảng không thuộc gia sư: trả lỗi `403`, không tiết lộ dữ liệu.
- Bài giảng không tồn tại: trả lỗi `404`.
- Quiz đã ở trạng thái khác `DRAFT`: mở chế độ phù hợp, không cho thao tác dành riêng cho bản nháp.

### UC-T06.2 — Soạn câu hỏi thủ công

1. Gia sư chọn **Thêm câu hỏi**.
2. Hệ thống tạo một dòng câu hỏi mới trên form.
3. Gia sư nhập nội dung, bốn lựa chọn, đáp án đúng, mức CEFR, kỹ năng và giải thích.
4. Gia sư có thể sắp xếp lại hoặc xóa câu hỏi khi quiz còn `DRAFT`.
5. Frontend kiểm tra nhanh dữ liệu; Backend kiểm tra lại toàn bộ khi lưu.

### UC-T06.3 — Nhập quiz từ JSON

1. Gia sư mở hộp thoại **Nhập JSON**.
2. Gia sư dán dữ liệu từ công cụ AI bên ngoài.
3. Hệ thống phân tích JSON và kiểm tra schema từng câu.
4. Nếu hợp lệ, câu hỏi được nạp vào form dưới dạng bản nháp để gia sư xem lại.
5. Nếu không hợp lệ, hệ thống chỉ rõ vị trí lỗi, ví dụ: thiếu đáp án đúng tại câu 2, sai CEFR hoặc thiếu lựa chọn D.
6. Gia sư sửa dữ liệu và thực hiện kiểm tra lại.

Dữ liệu nhập chỉ làm thay đổi form hiện tại; chưa ghi vào CSDL cho đến khi gia sư chọn **Lưu nháp** hoặc **Giao bài**.

### UC-T06.4 — Nhờ AI tạo hoặc sửa câu hỏi

1. Gia sư nhập yêu cầu tự nhiên, ví dụ: *Tạo 5 câu về thì quá khứ ở mức B1, tập trung vào kỹ năng học sinh hay sai*.
2. Frontend gửi tin nhắn, lịch sử gần nhất và toàn bộ câu hỏi đang có trên form.
3. Backend kiểm tra quyền, lấy ngữ cảnh học sinh ở dạng ẩn danh và danh mục kỹ năng hợp lệ.
4. Backend gọi AI Service qua mạng nội bộ.
5. AI Service kiểm tra schema và trả về nhận xét cùng các câu hỏi đề xuất.
6. Nếu câu có `index` hợp lệ, hệ thống thay câu tương ứng; nếu `index` là `null`, hệ thống thêm câu mới ở cuối.
7. Frontend hiển thị đủ bốn lựa chọn, đáp án đúng, CEFR, kỹ năng và giải thích.
8. Gia sư xem kết quả trong form; thao tác gộp được lưu snapshot để có thể **Hoàn tác**.

**Kiểm soát bắt buộc**

- AI không được tự ghi quiz hoặc tự chuyển trạng thái.
- Chỉ gửi mã học sinh ẩn danh dạng `HS-{id}`, cấp độ, mục tiêu, thống kê kỹ năng và dữ liệu cần thiết của quiz.
- Nếu AI trả chỉ số câu không hợp lệ, hệ thống thêm câu ở cuối và hiển thị cảnh báo cho gia sư.
- Lỗi timeout hoặc lỗi mạng cho phép **Thử lại**, không làm mất dữ liệu đang có trên form.

### UC-T06.5 — Kiểm tra và chỉnh sửa quiz

Trước khi lưu hoặc giao, gia sư phải kiểm tra:

- Tiêu đề quiz không rỗng;
- Có ít nhất một câu hỏi;
- Mỗi câu có đúng bốn lựa chọn;
- Có đúng một đáp án đúng;
- CEFR và mã kỹ năng hợp lệ;
- Không có câu hỏi rỗng hoặc lựa chọn trùng ngoài chủ ý;
- Hạn nộp là thời điểm hợp lệ nếu chọn giao bài.

Gia sư có thể sửa trực tiếp nội dung, thay đáp án, thay thẻ kỹ năng, thay độ khó, xóa câu hoặc hoàn tác kết quả AI. Backend vẫn là nơi xác thực cuối cùng.

### UC-T06.6 — Lưu quiz nháp

1. Gia sư nhấp **Lưu nháp**.
2. Frontend gửi tiêu đề, danh sách câu hỏi và metadata cần thiết.
3. Backend kiểm tra ownership và schema.
4. Trong một transaction, hệ thống tạo hoặc cập nhật quiz và các câu hỏi.
5. Quiz được giữ ở `DRAFT`.
6. Hệ thống trả chi tiết quiz để frontend cập nhật `quizId` và hiển thị thông báo thành công.

### UC-T06.7 — Giao quiz

1. Gia sư nhấp **Giao bài**.
2. Hệ thống mở hộp thoại yêu cầu nhập hạn nộp.
3. Gia sư xác nhận hạn nộp.
4. Backend kiểm tra quiz ở `DRAFT`, quyền sở hữu, số câu và deadline.
5. Trong transaction, hệ thống cập nhật quiz sang `ASSIGNED` và lưu deadline.
6. Hệ thống tạo thông báo cho học sinh.
7. Hệ thống ghi audit log gồm gia sư, quiz, thời điểm, deadline cũ/mới nếu có.
8. Frontend hiển thị trạng thái **Đã giao**.

**Ngoại lệ:** không cho giao quiz không có câu, deadline trong quá khứ, quiz không thuộc gia sư hoặc quiz đã giao trước đó.

### UC-T06.8 — Học sinh bắt đầu và hoàn thành quiz

1. Học sinh mở thông báo hoặc danh sách bài tập.
2. Backend kiểm tra quiz thuộc lớp của học sinh và còn quyền truy cập.
3. Lần mở đầu tiên chuyển trạng thái từ `ASSIGNED` sang `IN_PROGRESS` và lưu thời điểm bắt đầu.
4. Học sinh trả lời từng câu; đáp án được lưu theo lượt duy nhất.
5. Khi trả lời đủ, Backend chấm điểm, cập nhật điểm từng câu, kỹ năng liên quan, Elo và danh sách ôn tập theo nghiệp vụ học tập.
6. Quiz chuyển sang `COMPLETED`.
7. Nếu học sinh truy cập sau deadline, hệ thống chuyển hoặc giữ trạng thái `EXPIRED` theo quy tắc chấm hạn và chặn nộp bài.

### UC-T06.9 — Đổi hạn nộp

1. Gia sư mở quiz đã giao và chọn **Đổi hạn nộp**.
2. Hệ thống kiểm tra quyền sở hữu và trạng thái quiz.
3. Gia sư nhập deadline mới.
4. Backend kiểm tra deadline hợp lệ, cập nhật trong transaction và ghi audit.
5. Hệ thống gửi thông báo cập nhật cho học sinh nếu nghiệp vụ thông báo được bật.

### UC-T06.10 — Sửa quiz đã giao và chấm lại

- Chỉ được sửa nội dung các câu hỏi đã tồn tại.
- Không được thêm câu hỏi mới hoặc xóa câu hỏi sau khi quiz đã giao.
- Sau khi cập nhật, Backend dùng đáp án đã lưu để chấm lại các bài làm bị ảnh hưởng.
- Hệ thống cập nhật điểm, kết quả từng câu và kỹ năng liên quan một cách nhất quán.
- Không cập nhật Elo, danh sách ôn tập hoặc gửi thông báo mới chỉ vì thao tác rescore.
- Ghi audit log về người sửa, các câu bị sửa và kết quả rescore.

### UC-T06.11 — Thu hồi quiz

1. Gia sư chọn **Thu hồi quiz** ở quiz đã giao.
2. Hệ thống yêu cầu xác nhận và cảnh báo rằng tiến độ làm bài sẽ bị xóa.
3. Backend kiểm tra ownership và trạng thái hiện tại.
4. Trong transaction, hệ thống xóa lịch sử/tiến độ và đáp án làm bài liên quan.
5. Quiz chuyển về `DRAFT` để gia sư chỉnh sửa và giao lại.
6. Audit log được giữ lại; không xóa lịch sử thao tác vận hành.
7. Frontend hiển thị quiz như bản nháp.

---

## 6. Bản đồ API và bảng dữ liệu theo thao tác

| Thao tác | API chính | Bảng đọc | Bảng ghi | Tính nguyên tử / kiểm soát |
|---|---|---|---|---|
| Mở danh sách quiz | `GET /api/v1/lessons/{lessonId}/quizzes` | `lessons`, `classes`, `quizzes` | Không | Kiểm tra `tutor_id` của lớp |
| Xem chi tiết quiz | `GET /api/v1/quizzes/{id}` | `quizzes`, `quiz_questions` | Không | Kiểm tra ownership |
| Tạo quiz | `POST /api/v1/lessons/{lessonId}/quizzes` | `lessons`, `classes`, `skills` | `quizzes`, `quiz_questions` | Một transaction |
| Sửa quiz nháp | `PUT /api/v1/quizzes/{id}` | `quizzes`, `quiz_questions`, `skills` | `quizzes`, `quiz_questions` | Chỉ `DRAFT`; thay câu hỏi nhất quán |
| Chat AI | `POST /api/v1/lessons/{lessonId}/quizzes/ai-chat` | `lessons`, `classes`, `skills`, `v_student_skill_stats`; `quizzes`, `quiz_questions` khi fallback | Không | Read-only; AI không truy cập DB |
| Giao quiz | `POST /api/v1/quizzes/{id}/assign` | `quizzes`, `quiz_questions`, `classes` | `quizzes`, `notifications`, `audit_logs` | Cập nhật trạng thái + deadline trong transaction |
| Bắt đầu làm | API học sinh tương ứng | `quizzes`, `classes` | `quizzes`, `quiz_answers` | Một lượt làm; chuyển `ASSIGNED → IN_PROGRESS` |
| Nộp bài | API học sinh tương ứng | `quizzes`, `quiz_questions`, `quiz_answers`, `skills` | `quiz_answers`, dữ liệu kỹ năng/Elo/ôn tập | Chấm điểm và cập nhật kết quả trong transaction |
| Đổi deadline | API quản lý deadline | `quizzes` | `quizzes`, `notifications`, `audit_logs` | Kiểm tra phiên bản/trạng thái hiện tại |
| Sửa quiz đã giao | API cập nhật quiz mở rộng | `quizzes`, `quiz_questions`, `quiz_answers` | `quiz_questions`, kết quả làm bài, `audit_logs` | Không thêm/xóa câu; rescore nhất quán |
| Thu hồi quiz | API thu hồi mở rộng | `quizzes`, `quiz_answers`, tiến độ làm bài | `quizzes`, `quiz_answers`, tiến độ, `audit_logs` | Xóa tiến độ + chuyển `DRAFT` trong transaction |

> Tên bảng kết quả kỹ năng, Elo và ôn tập cần đối chiếu với migration hiện hành trước khi triển khai endpoint tương ứng. Bảng trên thể hiện trách nhiệm nghiệp vụ, không thay thế schema thực tế.

---

## 7. Sơ đồ tuần tự — Luồng giao quiz

```mermaid
sequenceDiagram
    autonumber
    actor T as Gia sư
    participant FE as Frontend
    participant API as Backend API
    participant DB as PostgreSQL
    participant N as Notification
    participant AL as Audit Log
    actor S as Học sinh

    T->>FE: Chọn bài giảng và quiz DRAFT
    FE->>API: GET chi tiết quiz
    API->>DB: Đọc lessons, classes, quizzes, quiz_questions
    DB-->>API: Chi tiết quiz
    API-->>FE: Hiển thị form kiểm tra

    T->>FE: Nhập deadline và bấm Giao bài
    FE->>API: POST /quizzes/{id}/assign
    API->>DB: Kiểm tra ownership, trạng thái, câu hỏi, deadline
    alt Dữ liệu không hợp lệ
        API-->>FE: Lỗi nghiệp vụ
        FE-->>T: Hiển thị lỗi, giữ nguyên form
    else Hợp lệ
        API->>DB: UPDATE quizzes: DRAFT -> ASSIGNED
        API->>DB: INSERT notifications
        API->>DB: INSERT audit_logs
        API-->>FE: Quiz đã giao
        FE-->>T: Hiển thị trạng thái Đã giao
        N-->>S: Thông báo quiz mới
    end

    S->>API: Mở quiz
    API->>DB: Kiểm tra học sinh thuộc lớp
    API->>DB: UPDATE quizzes: ASSIGNED -> IN_PROGRESS
    API-->>S: Nội dung quiz

    S->>API: Nộp đáp án
    API->>DB: Ghi quiz_answers và chấm điểm
    API->>DB: Cập nhật kỹ năng, Elo, danh sách ôn tập
    API-->>S: Kết quả và giải thích
```

---

## 8. Các luồng lỗi và thông báo người dùng

| Tình huống | Mã/lớp lỗi gợi ý | Hành vi hệ thống |
|---|---|---|
| Chưa đăng nhập hoặc token hết hạn | `401` | Điều hướng đăng nhập, không mất bản nháp cục bộ nếu có |
| Không sở hữu bài giảng/quiz | `403` | Không tiết lộ quiz tồn tại hay không |
| Không tìm thấy bài giảng/quiz | `404` | Hiển thị thông báo không tìm thấy dữ liệu |
| Quiz không ở `DRAFT` khi giao | Lỗi trạng thái nghiệp vụ | Từ chối giao, tải lại trạng thái mới nhất |
| Deadline quá khứ | Lỗi xác thực | Yêu cầu chọn thời điểm tương lai |
| JSON sai schema | Lỗi nhập dữ liệu | Nêu trường và câu bị lỗi để sửa |
| AI timeout hoặc lỗi mạng | `AI_SERVICE_UNAVAILABLE` | Hiển thị **Thử lại**, giữ câu hỏi hiện có |
| AI trả chỉ số câu không hợp lệ | Cảnh báo dữ liệu | Thêm câu ở cuối, yêu cầu gia sư kiểm tra |
| Học sinh truy cập sau deadline | Lỗi hạn nộp | Chuyển `EXPIRED` hoặc chặn nộp theo chính sách |
| Xung đột khi cập nhật đồng thời | Lỗi phiên bản | Tải lại dữ liệu, không ghi đè thay đổi mới hơn |

---

## 9. Ma trận truy xuất yêu cầu

| Yêu cầu | Phần tài liệu đáp ứng |
|---|---|
| Gia sư tạo quiz gắn với bài giảng | UC-T06.1, UC-T06.6 |
| Soạn thủ công câu hỏi A–D | UC-T06.2, UC-T06.5 |
| Import JSON từ công cụ ngoài | UC-T06.3 |
| AI hỗ trợ theo hồ sơ kỹ năng | UC-T06.4 |
| AI không tự lưu/giao và không nhận PII | UC-T06.4, mục Ngoài phạm vi |
| Lưu nháp và giao có deadline | UC-T06.6, UC-T06.7 |
| Theo dõi bắt đầu/hoàn thành/quá hạn | UC-T06.8 |
| Đổi deadline | UC-T06.9 |
| Sửa quiz đã giao và rescore | UC-T06.10 |
| Thu hồi và giao lại sau khi chỉnh sửa | UC-T06.11 |
| Audit và notification | UC-T06.7, UC-T06.9, UC-T06.10, UC-T06.11 |

---

## 10. Tiêu chí chấp nhận nghiệp vụ

- [ ] Chỉ gia sư sở hữu lớp/bài giảng mới có thể tạo và quản lý quiz.
- [ ] Quiz mới được lưu ở `DRAFT` và chưa tạo thông báo cho học sinh.
- [ ] Quiz chỉ được giao khi có câu hỏi hợp lệ và deadline hợp lệ.
- [ ] Giao thành công chuyển quiz sang `ASSIGNED`, tạo thông báo và audit log.
- [ ] Học sinh chỉ có một lượt làm; trạng thái `IN_PROGRESS`, `COMPLETED`, `EXPIRED` được cập nhật đúng.
- [ ] AI chỉ trả đề xuất; gia sư có thể kiểm tra và hoàn tác trước khi lưu.
- [ ] JSON sai cấu trúc không được ghi vào CSDL.
- [ ] Quiz đã giao không được thêm/xóa câu; sửa câu phải rescore bài làm bị ảnh hưởng.
- [ ] Thu hồi xóa tiến độ làm bài, chuyển quiz về `DRAFT` và giữ audit log.
- [ ] Mọi lỗi quyền, deadline, trạng thái và AI đều có thông báo rõ ràng bằng tiếng Việt.

---

## 11. Tài liệu tham chiếu

- [Usecase_Tutor.md](../../Usecase/Usecase_Tutor.md) — UC-T05, UC-T06, UC-T06b.
- [quiz-ai-authoring.md](quiz-ai-authoring.md) — sơ đồ tuần tự chi tiết cho một lượt hội thoại AI.
- `memory-bank/activeContext.md` — các quyết định nghiệp vụ đã chốt cho thu hồi, đổi deadline, `IN_PROGRESS` và rescore.

*Lưu ý: Khi schema hoặc API thay đổi, cần cập nhật đồng thời tài liệu này, Use Case gia sư, ERD/migration và test integration.*

