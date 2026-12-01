import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Music,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Button from "../ui/Button";
import { FILE_TYPE_LABELS, formatBytes } from "../../lib/classroomApi";
import { triggerDownload } from "../../lib/download";

const PdfViewer = lazy(() => import("./PdfViewer"));
const DocxViewer = lazy(() => import("./DocxViewer"));

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.25;
const ZOOMABLE = new Set(["PDF", "DOCX", "IMAGE"]);

function Skeleton() {
  return <div className="mx-auto my-4 h-[70vh] w-[calc(100%-2rem)] max-w-3xl animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />;
}

function ImageView({ url, zoom, scrollRoot, onError }) {
  const [natural, setNatural] = useState(0);
  const fit = scrollRoot ? Math.min(natural, Math.max(scrollRoot.clientWidth - 32, 200)) : natural;
  return (
    <div className="flex min-w-fit justify-center p-4">
      <img
        src={url}
        alt=""
        onLoad={(e) => setNatural(e.currentTarget.naturalWidth)}
        onError={onError}
        style={natural ? { width: fit * zoom, maxWidth: "none" } : { maxWidth: "100%" }}
        className="rounded-lg bg-white shadow-sm"
      />
    </div>
  );
}

function AudioView({ url, fileName, onError }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-6">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
        <Music size={28} />
      </span>
      <p className="max-w-full truncate text-sm font-medium text-slate-900 dark:text-white">{fileName}</p>
      <audio controls autoPlay={false} src={url} onError={onError} className="w-full max-w-md" />
    </div>
  );
}

/**
 * Xem tài liệu bài giảng ngay trên web (modal toàn màn hình): PDF (pdf.js), DOCX
 * (docx-preview), ảnh, âm thanh; phóng to/thu nhỏ; nút tải về máy.
 *
 * @param material  `{ materialId, fileName, fileType, fileSize }`
 * @param getAccess `(mode: "view" | "download") => Promise<{ url, viewer }>`
 */
export default function MaterialViewer({ material, getAccess, onClose }) {
  const [access, setAccess] = useState(null);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [pdfInfo, setPdfInfo] = useState({ page: 1, total: 0 });
  const [downloading, setDownloading] = useState(false);
  const [scrollRoot, setScrollRoot] = useState(null);
  const retried = useRef(false);
  const pdfRef = useRef(null);
  // Giữ hàm mới nhất của cha mà không làm effect tải lại khi cha render lại.
  const getAccessRef = useRef(getAccess);
  getAccessRef.current = getAccess;

  const loadAccess = useCallback(() => {
    setError("");
    return getAccessRef.current("view")
      .then(setAccess)
      .catch((err) => setError(err.message || "Không thể mở tài liệu."));
  }, []);

  useEffect(() => {
    loadAccess();
  }, [loadAccess]);

  // Link ký sẵn hết hạn (10 phút) → xin link mới một lần rồi mới báo lỗi.
  const handleViewError = useCallback(() => {
    if (!retried.current) {
      retried.current = true;
      setAccess(null);
      loadAccess();
      return;
    }
    setError("Không thể hiển thị tệp này. Vui lòng tải xuống để xem.");
  }, [loadAccess]);

  const handleDownload = useCallback(async () => {
    setDownloading(true);
    try {
      const { url } = await getAccessRef.current("download");
      triggerDownload(url);
    } catch (err) {
      setError(err.message || "Không thể tải tệp. Vui lòng thử lại.");
    } finally {
      setDownloading(false);
    }
  }, []);

  const viewer = access?.viewer ?? (access?.previewable === false ? "NONE" : null);
  const canZoom = ZOOMABLE.has(viewer) && !error;
  const zoomBy = useCallback(
    (delta) => setZoom((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +(z + delta).toFixed(2)))),
    [],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (!canZoom || e.target.closest?.("input, textarea")) return;
      if (e.key === "+" || e.key === "=") zoomBy(ZOOM_STEP);
      if (e.key === "-") zoomBy(-ZOOM_STEP);
      if (e.key === "0") setZoom(1);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, canZoom, zoomBy]);

  const meta = [FILE_TYPE_LABELS[material.fileType] ?? material.fileType, formatBytes(material.fileSize)]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-slate-100 dark:bg-[#0B1220]"
      role="dialog"
      aria-modal="true"
      aria-label={`Xem tài liệu ${material.fileName ?? ""}`}
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 sm:px-4">
        <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 sm:flex">
          <FileText size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{material.fileName}</p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{meta}</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleDownload} disabled={downloading} className="cursor-pointer">
          {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          <span className="hidden sm:inline">Tải xuống</span>
        </Button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X size={18} />
        </button>
      </header>

      <div ref={setScrollRoot} className="relative flex-1 overflow-auto">
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-300">{error}</p>
            <Button size="sm" onClick={handleDownload} disabled={downloading} className="cursor-pointer">
              <Download size={14} />
              Tải xuống
            </Button>
          </div>
        ) : !access ? (
          <Skeleton />
        ) : viewer === "NONE" ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Định dạng này chưa xem trực tiếp được. Vui lòng tải xuống để mở trên máy.
            </p>
            <Button size="sm" onClick={handleDownload} disabled={downloading} className="cursor-pointer">
              <Download size={14} />
              Tải xuống
            </Button>
          </div>
        ) : (
          <Suspense fallback={<Skeleton />}>
            {viewer === "PDF" && (
              <PdfViewer
                ref={pdfRef}
                url={access.url}
                zoom={zoom}
                scrollRoot={scrollRoot}
                onInfo={setPdfInfo}
                onError={handleViewError}
              />
            )}
            {viewer === "DOCX" && (
              <DocxViewer url={access.url} zoom={zoom} scrollRoot={scrollRoot} onError={handleViewError} />
            )}
            {viewer === "IMAGE" && (
              <ImageView url={access.url} zoom={zoom} scrollRoot={scrollRoot} onError={handleViewError} />
            )}
            {viewer === "AUDIO" && (
              <AudioView url={access.url} fileName={material.fileName} onError={handleViewError} />
            )}
          </Suspense>
        )}
      </div>

      {canZoom && access && (
        <footer className="flex items-center justify-center gap-1 border-t border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
          {viewer === "PDF" && pdfInfo.total > 0 && (
            <div className="mr-2 flex items-center gap-1">
              <ToolButton label="Trang trước" disabled={pdfInfo.page <= 1} onClick={() => pdfRef.current?.goToPage(pdfInfo.page - 1)}>
                <ChevronLeft size={16} />
              </ToolButton>
              <span className="min-w-14 text-center font-mono text-xs text-slate-600 dark:text-slate-300">
                {pdfInfo.page} / {pdfInfo.total}
              </span>
              <ToolButton label="Trang sau" disabled={pdfInfo.page >= pdfInfo.total} onClick={() => pdfRef.current?.goToPage(pdfInfo.page + 1)}>
                <ChevronRight size={16} />
              </ToolButton>
            </div>
          )}
          <ToolButton label="Thu nhỏ" disabled={zoom <= ZOOM_MIN} onClick={() => zoomBy(-ZOOM_STEP)}>
            <ZoomOut size={16} />
          </ToolButton>
          <button
            type="button"
            onClick={() => setZoom(1)}
            title="Vừa khung"
            className="min-w-14 cursor-pointer rounded-lg px-2 py-1 font-mono text-xs text-slate-600 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {Math.round(zoom * 100)}%
          </button>
          <ToolButton label="Phóng to" disabled={zoom >= ZOOM_MAX} onClick={() => zoomBy(ZOOM_STEP)}>
            <ZoomIn size={16} />
          </ToolButton>
        </footer>
      )}
    </div>
  );
}

function ToolButton({ label, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="cursor-pointer rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
      {...props}
    >
      {children}
    </button>
  );
}
