import { useEffect, useState } from "react";
import {
  Download,
  Eye,
  FileText,
  Loader2,
  MapPin,
  NotebookPen,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { apiGetMaterialAccess, apiGetSessionMaterials } from "../../lib/studentApi";
import {
  FILE_TYPE_LABELS,
  SESSION_STATUS_META,
  TEACHING_MODE_LABELS,
  formatBytes,
  formatSessionDate,
  formatSessionTime,
  todayISO,
} from "../../lib/classroomApi";
import {
  isMaterialUnavailableError,
  materialAction,
  sessionLogState,
} from "../../lib/studentModel";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import MaterialViewer from "../materials/MaterialViewer";
import { triggerDownload } from "../../lib/download";
import { ErrorBox, SkeletonRows } from "./AsyncBlock";

function MaterialRow({ material, onOpen, busy, state }) {
  const action = materialAction(material, state);
  const unavailable = action === "unavailable";

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
      {/* Bấm vào tài liệu → xem trực tiếp trên web */}
      <button
        type="button"
        disabled={unavailable}
        onClick={() => onOpen(material, "preview")}
        title={unavailable ? undefined : "Xem trực tiếp"}
        className="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg text-left transition-colors hover:text-blue-600 disabled:cursor-default"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
          <FileText size={18} />
        </span>
        <span className="min-w-0">
          <span
            className={`block truncate text-sm font-medium ${
              unavailable
                ? "text-slate-400 line-through dark:text-slate-500"
                : "text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
            }`}
          >
            {material.fileName ?? material.title}
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {[FILE_TYPE_LABELS[material.fileType] ?? material.fileType, formatBytes(material.fileSize)]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </button>
      {unavailable ? (
        <Badge tone="slate">Không còn khả dụng</Badge>
      ) : (
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpen(material, "preview")} className="cursor-pointer">
            <Eye size={14} />
            Xem
          </Button>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => onOpen(material, "download")} className="cursor-pointer">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Tải xuống
          </Button>
        </div>
      )}
    </li>
  );
}

/**
 * Chi tiết buổi học dành cho học sinh: thông tin chung, tài liệu (xem/tải), quiz, nhật ký.
 * `onClose` đóng modal; `onLoaded` (tuỳ chọn) báo dữ liệu đã tải.
 */
export default function StudentSessionDetail({ sessionId, sessionStatus, sessionItem, onClose }) {
  const { token } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [materialState, setMaterialState] = useState({}); // id → { previewable, unavailable }
  const [notice, setNotice] = useState("");
  const [viewing, setViewing] = useState(null); // tài liệu đang mở trong trình xem

  // V16: chi tiết buổi = item từ danh sách (lịch / lịch sử) + tài liệu lớp theo buổi.
  const detail = sessionItem ? { ...sessionItem, status: sessionItem.status ?? sessionStatus } : null;

  useEffect(() => {
    let cancelled = false;
    setMaterials([]);
    setMaterialsLoading(true);
    setError("");
    if (!token || !sessionId || detail?.hasLog === false) {
      setMaterialsLoading(false);
      return;
    }
    apiGetSessionMaterials(token, sessionId)
      .then((items) => !cancelled && setMaterials(items || []))
      .catch(() => !cancelled && setMaterials([]))
      .finally(() => !cancelled && setMaterialsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [token, sessionId, detail?.hasLog]);

  async function openMaterial(material, mode) {
    const materialId = material.materialId ?? material.id;
    setNotice("");
    // Xem: mở trình xem ngay trong trang (trình xem tự lấy link).
    if (mode === "preview") {
      setViewing({ ...material, materialId });
      return;
    }
    setBusyId(materialId);
    try {
      const access = await apiGetMaterialAccess(token, materialId, "download");
      setMaterialState((prev) => ({ ...prev, [materialId]: { previewable: access.previewable } }));
      triggerDownload(access.url ?? access.accessUrl);
    } catch (err) {
      if (isMaterialUnavailableError(err)) {
        setMaterialState((prev) => ({ ...prev, [materialId]: { unavailable: true } }));
      } else {
        setNotice(err.message);
      }
    } finally {
      setBusyId(null);
    }
  }

  const statusMeta = SESSION_STATUS_META[detail?.status] ?? { label: detail?.status, tone: "slate" };
  const log = detail ? sessionLogState(detail) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết buổi học"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Chi tiết buổi học</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        {materialsLoading && <SkeletonRows rows={1} />}
        {error && <ErrorBox message={error} />}

        {detail && (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {detail.status && <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>}
                {detail.sessionNumber != null && <Badge tone="slate">Buổi {detail.sessionNumber}</Badge>}
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {detail.title || "Buổi học"}
              </p>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {formatSessionDate(detail.sessionDate)} · {formatSessionTime(detail.startTime)} –{" "}
                {formatSessionTime(detail.endTime)}
              </p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {detail.tutorName && <span>Gia sư {detail.tutorName}</span>}
                {detail.teachingMode && <span>{TEACHING_MODE_LABELS[detail.teachingMode]}</span>}
                {detail.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} />
                    {detail.location}
                  </span>
                )}
              </p>
              {detail.meetingUrl && String(detail.sessionDate) >= todayISO() && detail.status !== "CANCELLED" && (
                <Button
                  as="a"
                  href={detail.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                  className="mt-1"
                >
                  <Video size={14} />
                  {detail.status === "IN_PROGRESS" ? "Vào lớp học trực tuyến" : "Mở liên kết buổi học"}
                </Button>
              )}
            </div>

            <section className="space-y-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Tài liệu</h3>
              {notice && (
                <p className="rounded-xl bg-amber-50 p-2.5 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                  {notice}
                </p>
              )}
              {materials.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">Buổi này chưa có tài liệu.</p>
              ) : (
                <ul className="space-y-2">
                  {materials.map((material) => (
                    <MaterialRow
                      key={material.materialId ?? material.id}
                      material={material}
                      busy={busyId === (material.materialId ?? material.id)}
                      state={materialState[material.materialId ?? material.id]}
                      onOpen={openMaterial}
                    />
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <NotebookPen size={16} />
                Nhật ký buổi học
              </h3>
              {log.kind === "ready" ? (
                <div className="space-y-3 text-sm">
                  {detail.logKnowledge && (
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Kiến thức đã học</p>
                      <p className="mt-1 whitespace-pre-line text-slate-900 dark:text-white">{detail.logKnowledge}</p>
                    </div>
                  )}
                  {detail.logHomework && (
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Bài tập về nhà</p>
                      <p className="mt-1 whitespace-pre-line text-slate-900 dark:text-white">{detail.logHomework}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">{log.label}</p>
              )}
            </section>
          </div>
        )}
      </div>
      {viewing && (
        <MaterialViewer
          material={viewing}
          getAccess={(mode) => apiGetMaterialAccess(token, viewing.materialId, mode)}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}
