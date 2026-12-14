import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  NotebookText,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import clsx from "clsx";
import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ConfirmModal from "../../../components/ui/ConfirmModal";
import {
  apiDeleteTeachingLog,
  apiGetClassTeachingLogs,
  apiSaveTeachingLog,
  mapTeachingLogItem,
  todayISO,
} from "../../../lib/classroomApi";

/**
 * Tab "Nhật ký dạy học" của workspace lớp — menu tập trung thêm/xem/sửa/xóa
 * toàn bộ nhật ký (kiến thức + dặn dò) của lớp này, mới nhất trước. Mỗi dòng
 * khớp đúng 1 ô ca (log_date + start_time); thêm/sửa/xóa dùng lại API nhật ký
 * của lưới lịch (apiSaveTeachingLog upsert theo ngày+giờ / apiDeleteTeachingLog).
 */
export default function ManageTeachingLogs({ token, classId, classDetail }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const load = useCallback(async () => {
    if (!token || !classId) return;
    setLoading(true);
    setError("");
    try {
      const items = await apiGetClassTeachingLogs(token, classId);
      setLogs((items || []).map(mapTeachingLogItem));
    } catch (err) {
      setError(err.message || "Không thể tải nhật ký dạy học.");
    } finally {
      setLoading(false);
    }
  }, [token, classId]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        String(l.knowledge || "").toLowerCase().includes(q) ||
        String(l.homework || "").toLowerCase().includes(q) ||
        l.dateLabel.includes(q),
    );
  }, [logs, searchQuery]);

  // ---------------- Modal xem / sửa 1 nhật ký
  const [editing, setEditing] = useState(null); // log item đang sửa
  const [form, setForm] = useState({ knowledge: "", homework: "" });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const openEdit = (log) => {
    setEditing(log);
    setForm({ knowledge: log.knowledge || "", homework: log.homework || "" });
    setFormError("");
  };

  const closeEdit = () => {
    setEditing(null);
    setFormError("");
  };

  const handleSave = async () => {
    if (!token || !editing || saving) return;
    const knowledge = form.knowledge.trim();
    const homework = form.homework.trim();
    if (!knowledge && !homework) {
      setFormError("Vui lòng nhập ít nhất một nội dung (kiến thức hoặc dặn dò).");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await apiSaveTeachingLog(token, classId, {
        logDate: editing.logDate,
        startTime: editing.startTime,
        endTime: editing.endTime,
        knowledge: knowledge || null,
        homework: homework || null,
      });
      showToast("Đã cập nhật nhật ký dạy học.", "success");
      closeEdit();
      load();
    } catch (err) {
      setFormError(err.message || "Không thể lưu nhật ký dạy học.");
    } finally {
      setSaving(false);
    }
  };

  // ---------------- Modal thêm nhật ký mới
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    logDate: "",
    startTime: "",
    endTime: "",
    knowledge: "",
    homework: "",
  });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const openCreate = () => {
    setCreateForm({
      logDate: todayISO(),
      startTime: "",
      endTime: "",
      knowledge: "",
      homework: "",
    });
    setCreateError("");
    setShowCreate(true);
  };

  const closeCreate = () => {
    setShowCreate(false);
    setCreateError("");
  };

  const handleCreate = async () => {
    if (!token || creating) return;
    const { logDate, startTime, endTime } = createForm;
    const knowledge = createForm.knowledge.trim();
    const homework = createForm.homework.trim();
    if (!logDate || !startTime || !endTime) {
      setCreateError("Vui lòng chọn đầy đủ ngày, giờ bắt đầu và giờ kết thúc.");
      return;
    }
    if (endTime <= startTime) {
      setCreateError("Giờ kết thúc phải sau giờ bắt đầu.");
      return;
    }
    if (!knowledge && !homework) {
      setCreateError("Vui lòng nhập ít nhất một nội dung (kiến thức hoặc dặn dò).");
      return;
    }
    setCreating(true);
    setCreateError("");
    try {
      await apiSaveTeachingLog(token, classId, {
        logDate,
        startTime,
        endTime,
        knowledge: knowledge || null,
        homework: homework || null,
      });
      showToast("Đã thêm nhật ký dạy học.", "success");
      closeCreate();
      load();
    } catch (err) {
      setCreateError(err.message || "Không thể thêm nhật ký dạy học.");
    } finally {
      setCreating(false);
    }
  };

  // ---------------- Xóa 1 nhật ký
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!token || !confirmDelete || deleting) return;
    setDeleting(true);
    try {
      await apiDeleteTeachingLog(token, classId, confirmDelete.logId);
      setConfirmDelete(null);
      if (editing && editing.logId === confirmDelete.logId) closeEdit();
      showToast("Đã xóa nhật ký dạy học.", "success");
      load();
    } catch (err) {
      showToast(err.message || "Không thể xóa nhật ký dạy học.", "error");
    } finally {
      setDeleting(false);
    }
  };

  // ---------------- Toast
  const [toast, setToast] = useState(null);
  const showToast = (text, type = "success") => setToast({ text, type });
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toast && (
        <div
          className={clsx(
            "fixed bottom-6 right-6 z-50 flex max-w-md items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl",
            toast.type === "error" ? "bg-rose-600" : "bg-emerald-600",
          )}
        >
          {toast.type === "error" ? (
            <AlertCircle size={16} className="shrink-0" />
          ) : (
            <CheckCircle2 size={16} className="shrink-0" />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 opacity-80 hover:opacity-100"
            aria-label="Đóng thông báo"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Nhật ký dạy học
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {classDetail?.studentName
              ? `Toàn bộ nhật ký (kiến thức + dặn dò) đã ghi cho ${classDetail.studentName}.`
              : "Toàn bộ nhật ký dạy học đã ghi cho lớp này."}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Badge tone="blue">{logs.length} nhật ký</Badge>
          <Button size="sm" onClick={openCreate} className="shrink-0 cursor-pointer text-xs font-bold">
            <Plus size={14} /> Thêm nhật ký
          </Button>
        </div>
      </div>

      <Card padded={false} className="p-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo nội dung hoặc ngày (dd/mm/yyyy)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs outline-none focus:border-blue-400 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>
      </Card>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : error ? (
        <Card className="py-12 text-center">
          <AlertCircle size={28} className="mx-auto text-rose-400" />
          <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw size={14} /> Thử lại
            </Button>
          </div>
        </Card>
      ) : logs.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 py-12 text-center">
          <NotebookText size={28} className="text-slate-300 dark:text-slate-700" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Chưa có nhật ký dạy học nào.
          </p>
          <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Ghi nhật ký (kiến thức + dặn dò) cho từng ca dạy ở tab "Lịch dạy", hoặc thêm trực
            tiếp tại đây sau mỗi buổi học.
          </p>
          <Button size="sm" onClick={openCreate} className="mt-1 cursor-pointer text-xs font-bold">
            <Plus size={14} /> Thêm nhật ký đầu tiên
          </Button>
        </Card>
      ) : filteredLogs.length === 0 ? (
        <Card className="py-10 text-center text-xs text-slate-400">
          Không tìm thấy nhật ký phù hợp.
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filteredLogs.map((log) => (
            <Card key={log.logId} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    <CalendarDays size={15} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      {log.dayLabel}, {log.dateLabel}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <Clock size={11} /> {log.timeLabel}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(log)}
                    className="cursor-pointer text-xs font-semibold"
                  >
                    <Pencil size={12} /> Sửa
                  </Button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(log)}
                    className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                    title="Xóa nhật ký"
                    aria-label="Xóa nhật ký"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {log.knowledge && (
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Kiến thức: </span>
                  {log.knowledge}
                </p>
              )}
              {log.homework && (
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Dặn dò: </span>
                  {log.homework}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Modal sửa 1 nhật ký */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={closeEdit}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                  <NotebookText size={18} />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    Sửa nhật ký dạy học
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {editing.dayLabel}, {editing.dateLabel} · {editing.timeLabel}
                  </p>
                </div>
              </div>
              <button
                onClick={closeEdit}
                className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle size={14} className="mt-0.5 shrink-0 text-rose-500" />
                <div className="flex-1">{formError}</div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="edit-log-knowledge"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Kiến thức đã hoàn thành trong buổi học
                </label>
                <textarea
                  id="edit-log-knowledge"
                  rows={3}
                  value={form.knowledge}
                  onChange={(e) => setForm((f) => ({ ...f, knowledge: e.target.value }))}
                  placeholder="Nhập chi tiết ngữ pháp, từ vựng và bài tập đã giảng trong buổi..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-log-homework"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Dặn dò về nhà &amp; bài tập cần nộp
                </label>
                <textarea
                  id="edit-log-homework"
                  rows={3}
                  value={form.homework}
                  onChange={(e) => setForm((f) => ({ ...f, homework: e.target.value }))}
                  placeholder="Ghi rõ bài tập cần làm, thời hạn nộp và yêu cầu luyện tập..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Button variant="secondary" size="sm" onClick={closeEdit} type="button">
                Hủy
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving} className="cursor-pointer">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {saving ? "Đang lưu..." : "Lưu nhật ký"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal thêm nhật ký mới */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={closeCreate}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                  <Plus size={18} />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    Thêm nhật ký dạy học
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {classDetail?.className || "Lớp học"}
                  </p>
                </div>
              </div>
              <button
                onClick={closeCreate}
                className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            {createError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle size={14} className="mt-0.5 shrink-0 text-rose-500" />
                <div className="flex-1">{createError}</div>
              </div>
            )}

            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="create-log-date"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Ngày dạy
                  </label>
                  <input
                    id="create-log-date"
                    type="date"
                    value={createForm.logDate}
                    onChange={(e) => setCreateForm((f) => ({ ...f, logDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-log-start"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Giờ bắt đầu
                  </label>
                  <input
                    id="create-log-start"
                    type="time"
                    value={createForm.startTime}
                    onChange={(e) => setCreateForm((f) => ({ ...f, startTime: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="create-log-end"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Giờ kết thúc
                  </label>
                  <input
                    id="create-log-end"
                    type="time"
                    value={createForm.endTime}
                    onChange={(e) => setCreateForm((f) => ({ ...f, endTime: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="create-log-knowledge"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Kiến thức đã hoàn thành trong buổi học
                </label>
                <textarea
                  id="create-log-knowledge"
                  rows={3}
                  value={createForm.knowledge}
                  onChange={(e) => setCreateForm((f) => ({ ...f, knowledge: e.target.value }))}
                  placeholder="Nhập chi tiết ngữ pháp, từ vựng và bài tập đã giảng trong buổi..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="create-log-homework"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Dặn dò về nhà &amp; bài tập cần nộp
                </label>
                <textarea
                  id="create-log-homework"
                  rows={3}
                  value={createForm.homework}
                  onChange={(e) => setCreateForm((f) => ({ ...f, homework: e.target.value }))}
                  placeholder="Ghi rõ bài tập cần làm, thời hạn nộp và yêu cầu luyện tập..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Button variant="secondary" size="sm" onClick={closeCreate} type="button">
                Hủy
              </Button>
              <Button size="sm" onClick={handleCreate} disabled={creating} className="cursor-pointer">
                {creating ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {creating ? "Đang lưu..." : "Lưu nhật ký"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Xác nhận xóa */}
      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Xóa nhật ký dạy học?"
        message={
          confirmDelete
            ? `Bạn có chắc muốn xóa nhật ký ca ${confirmDelete.timeLabel} ngày ${confirmDelete.dateLabel}? Hành động này không thể hoàn tác.`
            : ""
        }
        confirmLabel="Xóa nhật ký"
        confirmTone="rose"
        icon={Trash2}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
