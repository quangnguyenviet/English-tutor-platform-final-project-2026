import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ListPlus, X } from "lucide-react";
import Button from "../ui/Button";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/20";

const labelClass = "mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200";

/**
 * Modal tạo kỹ năng mới cho lớp, mở từ dropdown "Gắn kỹ năng" trong form câu hỏi.
 * @param {function} onCreate  `({ name, description }) => Promise<boolean>`
 * @param {function} onClose
 */
export default function CreateSkillModal({ onCreate, onClose }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Vui lòng nhập tên kỹ năng.");
      return;
    }
    setError("");
    setSubmitting(true);
    const ok = await onCreate({ name: name.trim(), description: description.trim() });
    setSubmitting(false);
    if (!ok) setError("Không thể tạo kỹ năng. Vui lòng thử lại.");
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo kỹ năng mới"
    >
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-md flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0B1220] sm:rounded-2xl"
      >
        <div className="flex items-center gap-3 px-5 pt-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400">
            <ListPlus size={18} />
          </span>
          <h2 className="min-w-0 flex-1 text-base font-semibold text-slate-900 dark:text-white">Tạo kỹ năng mới</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <div>
            <label htmlFor="new-skill-name" className={labelClass}>
              Tên kỹ năng <span className="text-rose-500">*</span>
            </label>
            <input
              id="new-skill-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Thì quá khứ đơn"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="new-skill-description" className={labelClass}>
              Mô tả (tuỳ chọn)
            </label>
            <textarea
              id="new-skill-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú ngắn về kỹ năng này..."
              className={`${inputClass} resize-y`}
            />
          </div>
          {error && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} className="cursor-pointer">
            Hủy
          </Button>
          <Button type="submit" size="sm" disabled={submitting} className="cursor-pointer">
            {submitting ? "Đang tạo..." : "Tạo kỹ năng"}
          </Button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
