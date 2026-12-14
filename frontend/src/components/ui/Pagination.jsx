import { getPageWindow } from "../../lib/pagination";

const base = "flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-full border px-3 text-[13px] font-medium transition-colors active:scale-[0.98] disabled:pointer-events-none disabled:opacity-30";

/** Phân trang dạng ô số: ‹ 1 2 3 › (trang bắt đầu từ 1); chỉ hiện khi có từ 2 trang. */
export default function Pagination({ page, totalPages, onChange, className = "" }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Phân trang" className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`}>
      <button type="button" aria-label="Trang trước" disabled={page === 1} onClick={() => onChange(page - 1)}
        className={`${base} border-border bg-card text-foreground hover:bg-muted`}>‹</button>
      {getPageWindow(page, totalPages).map((n) => (
        <button key={n} type="button" aria-current={n === page ? "page" : undefined} onClick={() => onChange(n)}
          className={`${base} ${n === page ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}>
          {n}
        </button>
      ))}
      <button type="button" aria-label="Trang sau" disabled={page === totalPages} onClick={() => onChange(page + 1)}
        className={`${base} border-border bg-card text-foreground hover:bg-muted`}>›</button>
    </nav>
  );
}
