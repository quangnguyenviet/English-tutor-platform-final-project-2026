import { useEffect, useState } from "react";
import clsx from "clsx";
import { Loader2, Search, X } from "lucide-react";
import Badge from "../ui/Badge";
import { apiGetEligibleClasses } from "../../lib/complaintApi";
import {
  CLASS_STATUS_META,
  TEACHING_MODE_LABEL,
  classEligibility,
  metaOf,
  windowLabel,
} from "../../lib/complaintModel";
import { inputClass } from "./fields";

/** Tóm tắt một lớp học (dùng khi đã chọn, trong danh sách kết quả và trong chi tiết đơn). */
export function ClassSummary({ item, note }) {
  const status = metaOf(CLASS_STATUS_META, item.status || item.classStatus);
  const mode = item.teachingMode;
  const window = windowLabel(item);
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="truncate text-sm font-medium text-slate-900 dark:text-white">{item.className}</span>
        <Badge tone={status.tone} size="xs">{status.label}</Badge>
        {mode && <Badge tone="neutral" size="xs">{TEACHING_MODE_LABEL[mode] || mode}</Badge>}
      </div>
      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
        HS {item.studentName || "—"}
        {item.parentName ? ` · PH ${item.parentName}` : ""}
        {item.parentPhone ? ` · ${item.parentPhone}` : ""}
      </p>
      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
        {item.tutorName ? `Gia sư: ${item.tutorName}` : "Chưa có gia sư"}
        {window ? ` · ${window}` : ""}
      </p>
      {note && <p className="text-xs text-rose-600 dark:text-rose-400">{note}</p>}
    </div>
  );
}

/**
 * Tìm và chọn lớp đang dạy thử hoặc còn trong tháng đầu học chính thức,
 * theo tên lớp, học sinh, gia sư, phụ huynh hoặc SĐT.
 */
export default function ClassPicker({ value, onChange, error }) {
  const [keyword, setKeyword] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const searching = keyword.trim().length > 0;

  useEffect(() => {
    if (value || !keyword.trim()) {
      setItems([]);
      setLoading(false);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    const t = setTimeout(async () => {
      setLoadError("");
      try {
        const list = await apiGetEligibleClasses(keyword);
        if (alive) setItems(list || []);
      } catch (err) {
        if (alive) setLoadError(err.message);
      } finally {
        if (alive) setLoading(false);
      }
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [keyword, value]);

  if (value) {
    const eligibility = classEligibility(value);
    return (
      <div className="space-y-1.5">
        <div
          className={clsx(
            "flex items-start gap-3 rounded-xl border p-3",
            eligibility.ok
              ? "border-blue-200 bg-blue-50/50 dark:border-blue-800/40 dark:bg-blue-950/20"
              : "border-rose-200 bg-rose-50/50 dark:border-rose-800/40 dark:bg-rose-950/20"
          )}
        >
          <div className="min-w-0 flex-1">
            <ClassSummary item={value} note={eligibility.ok ? null : eligibility.reason} />
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Chọn lớp khác"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X size={16} />
          </button>
        </div>
        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Nhập tên lớp, học sinh, phụ huynh hoặc SĐT để tìm"
          className={clsx(inputClass, "pl-9")}
        />
        {loading && <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />}
      </div>
      {searching && (
        <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
          {loadError ? (
            <p className="p-3 text-sm text-rose-600 dark:text-rose-400">{loadError}</p>
          ) : items.length === 0 && !loading ? (
            <p className="p-3 text-sm text-slate-500 dark:text-slate-400">Không tìm thấy lớp phù hợp.</p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {items.map((item) => {
                const eligibility = classEligibility(item);
                return (
                  <li key={item.classId}>
                    <button
                      type="button"
                      disabled={!eligibility.ok}
                      onClick={() => onChange(item)}
                      className="w-full cursor-pointer p-3 text-left transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-slate-800/60"
                    >
                      <ClassSummary item={item} note={eligibility.ok ? null : eligibility.reason} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}
