import clsx from "clsx";

const formatTime = (iso) =>
  new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

/** Chưa xem: nền sáng; đã bấm vào: nền tối hơn. */
export default function NotificationList({ items, onOpen }) {
  if (items.length === 0) {
    return <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có thông báo nào.</p>;
  }
  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-700">
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => onOpen(item)}
            className={clsx("block w-full cursor-pointer space-y-0.5 px-4 py-3 text-left transition-colors", item.read
              ? "bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-900"
              : "bg-white hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-slate-700")}>
            <p className={clsx("text-sm text-slate-900 dark:text-white", item.read ? "font-medium" : "font-semibold")}>{item.title}</p>
            <p className="text-xs text-slate-600 dark:text-slate-300">{item.content}</p>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{formatTime(item.createdAt)}</p>
          </button>
        </li>
      ))}
    </ul>
  );
}
