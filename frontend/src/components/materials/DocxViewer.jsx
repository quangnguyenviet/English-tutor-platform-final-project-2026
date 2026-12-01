import { useEffect, useRef, useState } from "react";

/**
 * Trình xem DOCX bằng `docx-preview` (tải lười): dựng tệp Word thành HTML theo khổ trang.
 * Phóng to/thu nhỏ bằng CSS `zoom` trên mức “vừa chiều rộng khung”.
 */
export default function DocxViewer({ url, zoom, scrollRoot, onError }) {
  const bodyRef = useRef(null);
  const styleRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [docWidth, setDocWidth] = useState(0);
  const [fitScale, setFitScale] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([import("docx-preview"), fetch(url)])
      .then(async ([lib, res]) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        if (cancelled) return;
        bodyRef.current.innerHTML = "";
        styleRef.current.innerHTML = "";
        await lib.renderAsync(blob, bodyRef.current, styleRef.current, {
          className: "docx",
          inWrapper: true,
          breakPages: true,
          ignoreLastRenderedPageBreak: true,
          experimental: true,
        });
        if (cancelled) return;
        // Đo khi chưa áp zoom (đang ẩn bằng visibility, vẫn có kích thước).
        const wrapper = bodyRef.current.querySelector(".docx-wrapper");
        setDocWidth(wrapper?.scrollWidth || bodyRef.current.scrollWidth);
        setLoading(false);
      })
      .catch((err) => !cancelled && onError?.(err));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  useEffect(() => {
    if (!docWidth || !scrollRoot) return undefined;
    const update = () => {
      const available = Math.max(scrollRoot.clientWidth - 32, 200);
      setFitScale(Math.min(available / docWidth, 1));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scrollRoot);
    return () => observer.disconnect();
  }, [docWidth, scrollRoot]);

  return (
    <div className="min-w-fit px-4 py-4">
      {loading && <div className="mx-auto h-[70vh] w-full max-w-3xl animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
      <div ref={styleRef} />
      <div
        ref={bodyRef}
        className="material-docx mx-auto"
        style={
          loading
            ? { visibility: "hidden", height: 0, overflow: "hidden", width: "max-content" }
            : { zoom: fitScale * zoom, width: "max-content" }
        }
      />
    </div>
  );
}
