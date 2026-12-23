import { Search } from "lucide-react";
import Badge from "../../../components/ui/Badge";

// Huy hiệu trạng thái từ một mục meta { label, tone } (lấy từ các bảng *_STATUS).
export function StatusBadge({ meta }) {
  if (!meta) return null;
  return (
    <Badge tone={meta.tone} bordered className="whitespace-nowrap">
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {meta.label}
    </Badge>
  );
}

// Ô tìm kiếm có biểu tượng kính lúp; chỉ báo giá trị ra ngoài, việc trì hoãn gọi API do useDebounced lo.
export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="order-first flex h-10 w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-400 transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 sm:order-none sm:ml-auto sm:w-80 dark:border-slate-800 dark:bg-slate-950/40 dark:focus-within:ring-blue-950">
      <Search size={16} className="shrink-0" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
      />
    </label>
  );
}

// Tiêu đề nhỏ của từng khối trong ngăn chi tiết.
export function SectionTitle({ children }) {
  return <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{children}</h3>;
}

/** Danh sách "nhãn – giá trị" trong ngăn chi tiết. */
export function InfoList({ rows }) {
  return (
    <dl className="grid grid-cols-[130px_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
      {rows.map(([label, value, mono]) => (
        <div key={label} className="contents">
          <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
          <dd className={`break-words font-medium text-slate-900 dark:text-white ${mono ? "font-mono" : ""}`}>
            {value || <span className="font-normal text-slate-400">Chưa cập nhật</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// Khối thông báo rỗng dùng chung (không có dữ liệu hoặc lọc không ra kết quả).
export function EmptyState({ text = "Không có kết quả phù hợp", hint = "Thử đổi từ khóa hoặc bỏ bớt bộ lọc." }) {
  return (
    <div className="px-4 py-12 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800">
        <Search size={20} />
      </div>
      <p className="font-semibold text-slate-900 dark:text-white">{text}</p>
      {hint && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

// Khung chờ dạng dòng bảng trong lúc tải danh sách.
export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

/** Thanh thao tác khi chọn nhiều dòng. */
export function BulkBar({ count, onClear, children }) {
  if (!count) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-medium text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/40 dark:text-blue-400">
      <span>
        Đã chọn <b className="font-mono">{count}</b>
      </span>
      {children}
      <button type="button" onClick={onClear} className="ml-auto cursor-pointer rounded-lg px-2 py-1 text-slate-600 transition hover:bg-white/60 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800">
        Bỏ chọn
      </button>
    </div>
  );
}

/** "Hiển thị 1–20 / 57" + phân trang. */
export function PagerRow({ page, size, total, children }) {
  const from = total ? (page - 1) * size + 1 : 0;
  const to = Math.min(page * size, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-3 py-2.5 text-[13px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
      <span>
        Hiển thị <b className="font-mono text-slate-700 dark:text-slate-200">{from}–{to}</b> / <span className="font-mono">{total}</span>
      </span>
      {children}
    </div>
  );
}
