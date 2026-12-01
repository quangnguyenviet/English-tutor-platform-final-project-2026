# Kế hoạch: Xem tài liệu bài giảng trực tiếp trên web

## 0. Hiện trạng (đã kiểm tra trong repo)
- API `GET /api/v1/materials/{id}/access-url` (`ClassOccurrenceService.getMaterialAccessUrl`) trả link MinIO ký sẵn 10 phút + cờ `previewable` (PDF, IMAGE, AUDIO = true; DOCX = false).
- **Học sinh** (`StudentSessionDetail.jsx`, `StudentClassMaterials.jsx`): nút `Xem` và `Tải xuống` đều chỉ `window.open(url)` — mở tab mới, trình duyệt tự quyết định hiển thị hay tải. DOCX bấm `Xem` → báo “không hỗ trợ xem trực tiếp”.
- **Gia sư** (`ManageSessions.jsx`): chỉ có `handleDownloadMaterial` → `window.open(url)`, không có nút xem.
- Link ký sẵn không gắn `Content-Disposition` → nút `Tải xuống` thực chất cũng chỉ mở tab, có khi không tải; tên tệp khi tải là UUID thay vì tên gốc.
- Frontend chưa có thư viện xem PDF/DOCX.

## 1. Mục tiêu
Bấm `Xem` → mở **trình xem ngay trong trang** (modal toàn màn hình), không rời trang, không phải tải về:

| Loại | Cách hiển thị |
|---|---|
| PDF | Trình xem PDF (xem mục 3 — cần chốt) |
| DOCX | Thư viện `docx-preview` (Apache-2.0) dựng tệp Word thành HTML ngay trên trình duyệt: giữ tiêu đề, bảng, danh sách, ảnh, đậm/nghiêng |
| Ảnh | `<img>` vừa khung, bấm để phóng to/thu nhỏ |
| Âm thanh | `<audio controls>` (phát, tua, chỉnh tốc độ của trình duyệt) |
| `.doc` (Word cũ, đang lưu loại DOCX) | Không dựng được → chỉ cho tải, thông báo rõ |

Nút `Tải xuống` tải thật, đúng tên tệp gốc.

> Lưu ý: “xem không cần tải” là trải nghiệm, **không phải chống tải**. Trình duyệt vẫn phải nhận nội dung tệp để hiển thị, người dùng rành kỹ thuật vẫn lấy được tệp. Chặn tải thật sự (DRM) nằm ngoài phạm vi.

## 2. Backend
1. `StorageService.presignedUrl(key, ttl, ResponseOverrides)` — thêm overload gắn tham số S3 `response-content-disposition` và `response-content-type` vào link ký sẵn (AWS SDK `GetObjectRequest.responseContentDisposition/responseContentType`; MinIO hỗ trợ).
2. `GET /api/v1/materials/{id}/access-url?mode=view|download` (mặc định `view`, giữ tương thích):
   - `view` → `inline; filename*=UTF-8''<tên gốc>` + content-type đúng theo `file_type`/đuôi tệp.
   - `download` → `attachment; filename*=UTF-8''<tên gốc>`.
3. `MaterialAccessUrlResponse` thêm `fileType`, `fileName`, `contentType`, `viewer` (`PDF | DOCX | IMAGE | AUDIO | NONE`); `previewable = viewer != NONE` (DOCX thành true; tên tệp đuôi `.doc` → `NONE`).
4. Phân quyền giữ nguyên (`requireMaterialAccess`: gia sư/học sinh của lớp).
5. Test (`ClassOccurrenceServiceTest`): `mode=download` gắn `attachment` + tên gốc tiếng Việt có dấu; `mode=view` gắn `inline`; DOCX → `viewer=DOCX`; `.doc` → `NONE`.
6. Tài liệu: `API_DESIGN.md` §3.6 thêm tham số `mode` và các trường mới.

## 3. Frontend
1. Component mới `components/materials/MaterialViewer.jsx` (dùng chung gia sư + học sinh):
   - Modal toàn màn hình, nền theo chuẩn `AGENTS.md` (light/dark), đầu modal: tên tệp, loại · dung lượng, nút `Tải xuống` (`Download`), `Mở tab mới` (`ExternalLink`), `Đóng` (`X`); phím `Esc` để đóng.
   - Thân: chọn renderer theo `viewer`; trạng thái đang tải (skeleton), lỗi (“Không thể hiển thị tệp, vui lòng tải xuống”) + nút tải.
   - Link hết hạn 10 phút: khi lỗi tải thì gọi lại `access-url` một lần.
2. **PDF — đã chốt B: `pdfjs-dist` (Mozilla, Apache-2.0)**:
   - Tải lười (`import()` chỉ khi mở PDF), worker chạy riêng (`pdf.worker` qua `?url` của Vite).
   - Vẽ từng trang ra `<canvas>` theo chiều rộng khung (vừa màn hình điện thoại), chỉ vẽ trang sắp hiện ra khi cuộn (IntersectionObserver) để tệp nhiều trang không nặng.
   - Thanh công cụ: số trang `3 / 12`, trang trước/sau, phóng to/thu nhỏ (`ZoomIn`, `ZoomOut`), vừa chiều rộng.
   - Thêm lớp chữ (text layer) để bôi đen/sao chép được chữ trong PDF — làm nếu kịp, không bắt buộc.
   - Ghim phiên bản `pdfjs-dist` trong `package.json`; dùng bản build tương thích trình duyệt phổ biến.
3. DOCX: `docx-preview` tải lười (`import()` khi mở), `fetch(url)` → `blob` → `renderAsync` vào khung. Cần MinIO cho phép CORS từ origin frontend — **kiểm tra khi làm**; nếu MinIO chặn thì thêm endpoint backend trả thẳng nội dung tệp (proxy, có kiểm quyền) cho riêng DOCX.
4. Gắn vào 3 màn hình:
   - `ManageSessions.jsx` (gia sư): thêm nút `Xem` cạnh `Tải xuống`; `Tải xuống` gọi `mode=download`.
   - `StudentSessionDetail.jsx`, `StudentClassMaterials.jsx` (học sinh): `Xem` mở `MaterialViewer` thay vì tab mới; `Tải xuống` gọi `mode=download`; bỏ thông báo “DOCX không hỗ trợ xem trực tiếp”.
5. API client: `apiGetMaterialAccessUrl(token, id, mode)` (`classroomApi.js`), `apiGetMaterialAccess(token, id, mode)` (`studentApi.js`); cập nhật `materialAction` trong `studentModel.js`.
6. Thêm thư viện: `docx-preview`, `pdfjs-dist` vào `frontend/package.json`.
7. PDF cũng cần `fetch` từ MinIO (pdf.js đọc tệp qua XHR) → điều kiện CORS ở mục 3.3 áp dụng cho cả PDF; nếu MinIO chặn thì endpoint proxy dùng chung cho PDF và DOCX.

## 4. Thứ tự làm (mỗi bước dừng kiểm tra)
| # | Việc | Kiểm tra |
|---|---|---|
| 1 | Backend: overload presign + `mode` + trường mới + test | `mvn test` lớp liên quan xanh; `curl` thấy link có `response-content-disposition` |
| 2 | Frontend: `MaterialViewer` với ảnh, âm thanh, PDF | Xem được trên Chrome desktop + điện thoại (DevTools mobile) |
| 3 | DOCX bằng `docx-preview` (+ CORS/proxy nếu cần) | Mở được DOCX có bảng, đề mục, ảnh |
| 4 | Gắn vào 3 màn hình, nút tải đúng tên tệp | Kiểm thử tay light/dark, mobile; `npm run build` xanh |
| 5 | Cập nhật `API_DESIGN.md` | |

## 5. Rủi ro
| Rủi ro | Cách xử lý |
|---|---|
| MinIO chặn CORS khi `fetch` DOCX | Endpoint proxy ở backend cho DOCX |
| `docx-preview` hiển thị lệch định dạng phức tạp (text box, công thức, SmartArt) | Chấp nhận; luôn có nút `Tải xuống` |
| Tệp lớn (gần 20 MB) tải chậm khi xem | Hiện skeleton + tên tệp; PDF bản B vẽ trang theo nhu cầu |
| Link ký sẵn host `localhost:9000` (môi trường dev) | Giữ như hiện tại, không đổi trong phạm vi này |

## 6. Câu hỏi cần chốt
1. ~~PDF~~ → đã chốt **B** (pdf.js).
2. ~~Ẩn nút tải với học sinh~~ → không ẩn: bấm vào tài liệu để xem trực tiếp, hoặc bấm `Tải xuống` để lưu về máy. Có phóng to/thu nhỏ khi xem.

## 7. Đã làm (01/12/2026)
- MinIO đã trả CORS cho `http://localhost:5173` → không cần endpoint proxy.
- `pdfjs-dist@6.5.438`, `docx-preview@0.4.1` (ghim phiên bản, tải lười — tách chunk riêng, không vào bundle chính).
- pdf.js dùng bản `legacy` (`pdfjs-dist/legacy/build/…`) cho cả thư viện và worker để tương thích trình duyệt cũ hơn.
- Phóng to/thu nhỏ 50–300% (nút, phím `+` `-` `0`), áp cho PDF, DOCX, ảnh.
