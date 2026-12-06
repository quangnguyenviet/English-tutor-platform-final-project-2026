import clsx from "clsx";

/** Số mục chưa xem; quá 9 hiện "9+", bằng 0 thì ẩn. */
export default function CountBadge({ count, className }) {
  if (!count) return null;
  return (
    <span className={clsx("flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[10px] font-semibold leading-none text-white", className)}>
      {count > 9 ? "9+" : count}
    </span>
  );
}
