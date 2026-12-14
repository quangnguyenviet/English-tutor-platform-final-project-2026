/**
 * Mở link tải (backend ký sẵn với Content-Disposition: attachment) — trình duyệt
 * lưu tệp về máy với tên gốc, không rời trang hiện tại.
 */
export function triggerDownload(url) {
  const a = document.createElement("a");
  a.href = url;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
