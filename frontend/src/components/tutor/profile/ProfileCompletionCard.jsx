import Card from "../../ui/Card";

/**
 * ProfileCompletionCard — thẻ % hoàn thiện hồ sơ + checklist (phong cách prototype).
 * @param {{label:string, ok:boolean}[]} checklist
 */
export default function ProfileCompletionCard({ checklist }) {
  const done = checklist.filter((c) => c.ok).length;
  const pct = checklist.length ? Math.round((done / checklist.length) * 100) : 0;

  return (
    <Card>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="sm:w-60 shrink-0">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-blue-600 dark:text-blue-400">
              {pct}%
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              hoàn thiện hồ sơ
            </span>
          </div>
          <div className="mt-2.5 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {pct === 100
              ? "Hồ sơ của bạn đã hoàn thiện."
              : `Còn ${checklist.length - done} mục cần hoàn thiện.`}
          </p>
        </div>

        <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
          {checklist.map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-sm">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                  item.ok
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-slate-300 text-transparent dark:border-slate-600"
                }`}
              >
                ✓
              </span>
              <span
                className={
                  item.ok
                    ? "text-slate-400 line-through dark:text-slate-500"
                    : "text-slate-700 dark:text-slate-300"
                }
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
