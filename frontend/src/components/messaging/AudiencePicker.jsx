import clsx from "clsx";
import { Lock } from "lucide-react";
import { AUDIENCE } from "../../lib/messagingApi";

const STAFF_OPTIONS = [
  { value: AUDIENCE.ALL, label: "Cả hai" },
  { value: AUDIENCE.PARENT, label: "Chỉ phụ huynh" },
  { value: AUDIENCE.TUTOR, label: "Chỉ gia sư" },
];

/**
 * Chọn người nhận tin. Nhân viên hỗ trợ chọn một trong ba; phụ huynh/gia sư chọn gửi cả phòng hoặc trả lời riêng nhân viên hỗ trợ.
 * Lựa chọn được giữ nguyên sau khi gửi để tin tiếp theo không vô tình gửi cho cả phòng.
 */
export default function AudiencePicker({ viewer, value, onChange }) {
  const options = viewer === "STAFF"
    ? STAFF_OPTIONS
    : [
        { value: AUDIENCE.ALL, label: "Cả phòng" },
        { value: viewer === "PARENT" ? AUDIENCE.PARENT : AUDIENCE.TUTOR, label: "Trả lời riêng nhân viên hỗ trợ" },
      ];

  return (
    <div className="mb-2 flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Người nhận tin nhắn">
      <span className="text-xs text-slate-500 dark:text-slate-400">Gửi đến:</span>
      {options.map((option) => {
        const active = option.value === value;
        const isPrivate = option.value !== AUDIENCE.ALL;
        return (
          <button key={option.value} type="button" role="radio" aria-checked={active} onClick={() => onChange(option.value)}
            className={clsx(
              "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-all active:scale-[0.98]",
              !active && "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800",
              active && !isPrivate && "border-blue-600 bg-blue-600 text-white",
              active && isPrivate && "border-violet-600 bg-violet-600 text-white")}>
            {isPrivate && <Lock size={11} />} {option.label}
          </button>
        );
      })}
    </div>
  );
}
