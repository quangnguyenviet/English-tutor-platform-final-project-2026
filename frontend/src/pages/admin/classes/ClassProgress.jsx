import clsx from "clsx";
import { Check, Clock, X } from "lucide-react";
import { buildProgress } from "./classMeta";

const dotClass = {
  "": "border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900",
  cur: "border-2 border-blue-600 bg-white text-blue-700 dark:border-blue-500 dark:bg-slate-900 dark:text-blue-400",
  done: "border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500",
  bad: "border-rose-600 bg-rose-600 text-white dark:border-rose-500 dark:bg-rose-500",
};

const labelClass = {
  "": "text-slate-500 dark:text-slate-400",
  cur: "font-semibold text-slate-900 dark:text-white",
  done: "text-slate-900 dark:text-white",
  bad: "font-medium text-rose-700 dark:text-rose-400",
};

/** Tiến trình dọc của lớp trong ngăn chi tiết: bước đã xong, đang ở, thất bại / hủy. */
export default function ClassProgress({ item }) {
  const steps = buildProgress(item);
  return (
    <ol className="space-y-0">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex gap-3 pb-3.5 last:pb-0">
          {i < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={clsx(
                "absolute left-[10.5px] top-6 bottom-0.5 w-px",
                s.state === "done" ? "bg-blue-600 dark:bg-blue-500" : "bg-slate-200 dark:bg-slate-800",
              )}
            />
          )}
          <span
            className={clsx(
              "relative flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border font-mono text-xs",
              dotClass[s.state],
            )}
          >
            {s.state === "done" ? <Check size={12} /> : s.state === "bad" ? <X size={12} /> : i + 1}
          </span>
          <div className="min-w-0 text-sm">
            <p className={labelClass[s.state]}>{s.label}</p>
            {s.sub && (
              <p
                className={clsx(
                  "mt-0.5 flex items-center gap-1 text-xs",
                  s.late ? "font-medium text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400",
                )}
              >
                {s.late && <Clock size={12} />}
                {s.sub}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
