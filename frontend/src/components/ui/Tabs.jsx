import clsx from "clsx";

/**
 * Tabs — thanh tab ngang dùng chung (trang hồ sơ gia sư).
 * @param {{id:string,label:string,icon?:Function}[]} tabs
 * @param {string} active
 * @param {function} onChange - (id) => void
 */
export default function Tabs({ tabs, active, onChange, className }) {
  return (
    <div
      role="tablist"
      className={clsx(
        "flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800",
        className,
      )}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={clsx(
              "shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-2.5 -mb-px text-sm font-semibold border-b-2 transition-colors cursor-pointer",
              isActive
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200",
            )}
          >
            {Icon && <Icon className="w-4 h-4" />}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
