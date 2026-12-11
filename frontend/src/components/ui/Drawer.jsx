import { useEffect } from "react";
import { X } from "lucide-react";
import clsx from "clsx";

/**
 * Ngăn chi tiết trượt từ bên phải. Đóng bằng nút X, phím Esc hoặc bấm nền mờ.
 * `header` là phần dưới tiêu đề (badge...), `tabs` là [{ key, label }], `footer` là thanh nút cuối ngăn.
 */
export default function Drawer({ open, onClose, title, subtitle, avatar, header, tabs, activeTab, onTabChange, footer, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={clsx(
          "fixed inset-0 z-40 bg-slate-900/45 transition-opacity duration-200",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        aria-hidden={!open}
        className={clsx(
          "fixed right-0 top-0 z-50 flex h-[100dvh] w-full max-w-[480px] flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out dark:border-slate-800 dark:bg-slate-900",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        {open && (
          <>
            <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              {avatar}
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
                {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
                {header && <div className="mt-2">{header}</div>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:text-slate-900 active:scale-[0.98] dark:border-slate-700 dark:text-slate-400 dark:hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
            {tabs?.length > 0 && (
              <div role="tablist" className="flex gap-5 border-b border-slate-200 px-5 dark:border-slate-800">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === t.key}
                    onClick={() => onTabChange?.(t.key)}
                    className={clsx(
                      "-mb-px cursor-pointer border-b-2 py-3 text-sm font-medium transition-colors",
                      activeTab === t.key
                        ? "border-blue-600 text-blue-700 dark:border-blue-500 dark:text-blue-400"
                        : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">{children}</div>
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
                {footer}
              </div>
            )}
          </>
        )}
      </aside>
    </>
  );
}
