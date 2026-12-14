import { initials } from "./feeUtils";

/** Avatar xám trung tính: trang phí chỉ để badge trạng thái mang màu. */
export default function PlainAvatar({ name, size = "h-9 w-9 text-xs" }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 ${size}`}>
      {initials(name)}
    </span>
  );
}
