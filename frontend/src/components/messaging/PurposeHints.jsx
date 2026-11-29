import clsx from "clsx";

const PURPOSE_HINTS = [
  "Củng cố học phổ thông",
  "Luyện thi chứng chỉ (IELTS, TOEIC, VSTEP...)",
  "Giao tiếp",
  "Luyện thi học kỳ",
];

/** Gợi ý mục đích học dưới ô nhập: bấm để điền nhanh vào ô, phụ huynh vẫn sửa hoặc tự gõ nội dung khác được. */
export default function PurposeHints({ value, onSelect }) {
  return (
    <div role="group" aria-label="Gợi ý mục đích học" className="flex flex-wrap gap-2">
      {PURPOSE_HINTS.map((hint) => {
        const selected = value === hint;
        return (
          <button key={hint} type="button" aria-pressed={selected} onClick={() => onSelect(hint)}
            className={clsx(
              "cursor-pointer rounded-full border px-2.5 py-1 text-left text-xs font-medium transition-all active:scale-[0.98]",
              selected
                ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/40 dark:text-blue-400"
                : "border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-400",
            )}>
            {hint}
          </button>
        );
      })}
    </div>
  );
}
