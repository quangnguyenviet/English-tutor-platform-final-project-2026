import { useMemo, useState } from "react";
import { ChevronDown, Download, Eye, FileAudio, FileImage, FileText, Loader2 } from "lucide-react";
import MaterialViewer from "../../components/materials/MaterialViewer";
import PageHeader from "../../components/ui/PageHeader";
import { useAuth } from "../../context/AuthContext";
import { triggerDownload } from "../../lib/download";
import { apiGetMaterialAccess, apiGetMyClassMaterials, apiGetMyClasses } from "../../lib/studentApi";
import { FILE_TYPE_LABELS, formatBytes, formatSessionDate } from "../../lib/classroomApi";
import { useStudentData } from "../../hooks/useStudentData";
import { EmptyState, ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";

function MaterialIcon({ type }) {
  if (type === "AUDIO") return <FileAudio size={19} />;
  if (type === "IMAGE") return <FileImage size={19} />;
  return <FileText size={19} />;
}

/** Tài liệu & video của mọi lớp (mọi gia sư), có bộ lọc theo gia sư. */
export default function StudentMaterials() {
  const { token } = useAuth();
  const [tutorFilter, setTutorFilter] = useState("all");
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState("");
  const [viewing, setViewing] = useState(null);

  const { data, loading, error, retry } = useStudentData(async (authToken) => {
    const classes = await apiGetMyClasses(authToken);
    const list = Array.isArray(classes) ? classes : classes?.content ?? [];
    const groups = await Promise.all(
      list.map(async (cls) => {
        const items = await apiGetMyClassMaterials(authToken, cls.classId).catch(() => []);
        return (Array.isArray(items) ? items : []).map((m) => ({
          ...m,
          classId: cls.classId,
          className: cls.className,
          tutorId: cls.tutorId,
          tutorName: cls.tutorName,
        }));
      }),
    );
    return groups.flat().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }, []);

  const materials = Array.isArray(data) ? data : [];
  const tutors = useMemo(() => {
    const map = new Map();
    materials.forEach((m) => map.set(String(m.tutorId), m.tutorName));
    return [...map.entries()];
  }, [materials]);
  const shown = tutorFilter === "all" ? materials : materials.filter((m) => String(m.tutorId) === tutorFilter);

  async function openMaterial(item, mode) {
    setNotice("");
    if (mode === "preview") {
      setViewing(item);
      return;
    }
    setBusy(item.materialId);
    try {
      const access = await apiGetMaterialAccess(token, item.materialId, "download");
      triggerDownload(access.url ?? access.accessUrl);
    } catch (err) {
      setNotice(err.message || "Không thể mở tài liệu.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 pb-12 lg:px-8 lg:py-8">
      <PageHeader className="mb-0" title="Tài liệu & video" />

      {materials.length > 0 && (
        <div className="relative w-full sm:w-64">
          <select
            aria-label="Gia sư"
            value={tutorFilter}
            onChange={(e) => setTutorFilter(e.target.value)}
            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm font-medium text-slate-900 transition-colors hover:border-blue-300 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-blue-800"
          >
            <option value="all">Tất cả gia sư</option>
            {tutors.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
      )}

      {notice && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400">{notice}</div>}
      {loading ? <SkeletonRows rows={3} /> : error ? <ErrorBox message={error} onRetry={retry} /> : shown.length === 0 ? (
        <EmptyState icon={FileText} title="Chưa có tài liệu" description="Tài liệu sẽ xuất hiện khi gia sư đính kèm vào bài giảng." />
      ) : (
        <div className="grid max-w-3xl gap-2.5">
          {shown.map((item) => (
            <div
              key={item.materialId}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
            >
              <button type="button" title="Xem trực tiếp" onClick={() => openMaterial(item, "preview")} className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"><MaterialIcon type={item.fileType} /></button>
              <button type="button" onClick={() => openMaterial(item, "preview")} className="min-w-0 flex-1 cursor-pointer text-left">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{item.fileName}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                  {item.tutorName} · {FILE_TYPE_LABELS[item.fileType] ?? item.fileType} · {formatBytes(item.fileSize)}
                  {item.createdAt ? ` · ${formatSessionDate(String(item.createdAt).slice(0, 10))}` : ""}
                </span>
              </button>
              <button
                type="button"
                title="Xem"
                aria-label="Xem"
                onClick={() => openMaterial(item, "preview")}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <Eye size={16} />
              </button>
              <button
                type="button"
                title="Tải xuống"
                aria-label="Tải xuống"
                disabled={busy === item.materialId}
                onClick={() => openMaterial(item, "download")}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                {busy === item.materialId ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              </button>
            </div>
          ))}
        </div>
      )}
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
