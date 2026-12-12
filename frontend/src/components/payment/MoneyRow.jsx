/** Dòng danh sách tối giản cho các trang của Kế toán: chỉ thông tin chính, bấm để xem chi tiết. */
export default function MoneyRow({ title, sub, amount, note, alert = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3 text-left transition hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-slate-800/40"
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{title}</span>
        {sub && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{sub}</span>}
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-mono text-sm font-semibold text-slate-900 dark:text-white">{amount}</span>
        {note && (
          <span className={`block text-xs ${alert ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"}`}>
            {note}
          </span>
        )}
      </span>
    </button>
  );
}
