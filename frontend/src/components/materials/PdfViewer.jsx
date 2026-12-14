import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * Tải lười pdf.js + worker (chỉ khi mở PDF) để không làm nặng bundle chính.
 * Dùng bản `legacy` (có sẵn polyfill) để chạy được trên trình duyệt / điện thoại
 * đời cũ hơn; thư viện và worker phải cùng một bản.
 */
let pdfjsPromise = null;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import("pdfjs-dist/legacy/build/pdf.mjs"),
      import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

const PAGE_GAP = 12;

/** Một trang PDF: chỉ vẽ ra canvas khi trang sắp cuộn tới (IntersectionObserver). */
function PdfPage({ doc, pageNumber, scale, baseSize, root }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [visible, setVisible] = useState(false);
  // Kích thước trang ở scale 1 — tạm lấy theo trang 1 cho tới khi trang này được tải.
  const [pageSize, setPageSize] = useState(baseSize);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setVisible(true),
      { root, rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [root]);

  useEffect(() => {
    if (!visible) return undefined;
    let task = null;
    let cancelled = false;
    doc.getPage(pageNumber).then((page) => {
      if (cancelled) return;
      const unscaled = page.getViewport({ scale: 1 });
      setPageSize({ width: unscaled.width, height: unscaled.height });
      const viewport = page.getViewport({ scale });
      const ratio = window.devicePixelRatio || 1;
      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width * ratio);
      canvas.height = Math.floor(viewport.height * ratio);
      task = page.render({
        canvas,
        viewport,
        transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined,
      });
      task.promise.catch(() => {});
    });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, pageNumber, scale, visible]);

  const width = pageSize.width * scale;
  const height = pageSize.height * scale;

  return (
    <div
      ref={wrapRef}
      data-page={pageNumber}
      className="mx-auto bg-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-700"
      style={{ width, height, marginBottom: PAGE_GAP }}
    >
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}

/**
 * Trình xem PDF bằng pdf.js: vẽ từng trang vừa chiều rộng khung × `zoom`.
 * Báo số trang qua `onInfo({ page, total })`; `ref.goToPage(n)` để chuyển trang.
 */
const PdfViewer = forwardRef(function PdfViewer({ url, zoom, scrollRoot, onInfo, onError }, ref) {
  const [doc, setDoc] = useState(null);
  const [baseSize, setBaseSize] = useState(null); // kích thước trang 1 ở scale 1
  const [fitScale, setFitScale] = useState(1);
  const listRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let task = null;
    loadPdfjs()
      .then((pdfjs) => {
        task = pdfjs.getDocument({ url });
        return task.promise;
      })
      .then(async (pdf) => {
        const first = await pdf.getPage(1);
        if (cancelled) return;
        const viewport = first.getViewport({ scale: 1 });
        setBaseSize({ width: viewport.width, height: viewport.height });
        setDoc(pdf);
        onInfo?.({ page: 1, total: pdf.numPages });
      })
      .catch((err) => !cancelled && onError?.(err));
    return () => {
      cancelled = true;
      task?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Vừa chiều rộng khung (trừ lề), tính lại khi đổi kích thước cửa sổ.
  useEffect(() => {
    if (!baseSize || !scrollRoot) return undefined;
    const update = () => {
      const available = Math.max(scrollRoot.clientWidth - 32, 200);
      setFitScale(Math.min(available / baseSize.width, 2));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scrollRoot);
    return () => observer.disconnect();
  }, [baseSize, scrollRoot]);

  // Trang hiện tại = trang có đỉnh gần mép trên khung nhất.
  useEffect(() => {
    if (!doc || !scrollRoot) return undefined;
    const onScroll = () => {
      const pages = listRef.current?.querySelectorAll("[data-page]") ?? [];
      const top = scrollRoot.getBoundingClientRect().top;
      let current = 1;
      pages.forEach((el) => {
        if (el.getBoundingClientRect().top - top <= scrollRoot.clientHeight / 3) {
          current = Number(el.dataset.page);
        }
      });
      onInfo?.({ page: current, total: doc.numPages });
    };
    scrollRoot.addEventListener("scroll", onScroll, { passive: true });
    return () => scrollRoot.removeEventListener("scroll", onScroll);
  }, [doc, scrollRoot, onInfo]);

  useImperativeHandle(ref, () => ({
    goToPage(n) {
      listRef.current?.querySelector(`[data-page="${n}"]`)?.scrollIntoView({ block: "start" });
    },
  }));

  if (!doc || !baseSize) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-3 p-4">
        <div className="h-[70vh] animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  const scale = fitScale * zoom;
  return (
    <div ref={listRef} className="min-w-fit px-4 py-4">
      {Array.from({ length: doc.numPages }, (_, i) => (
        <PdfPage
          key={i + 1}
          doc={doc}
          pageNumber={i + 1}
          scale={scale}
          baseSize={baseSize}
          root={scrollRoot}
        />
      ))}
    </div>
  );
});

export default PdfViewer;
