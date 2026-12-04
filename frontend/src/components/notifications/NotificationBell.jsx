import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import NotificationList from "./NotificationList";
import { useNotifications } from "./useNotifications";

/** Chuông thông báo của phụ huynh, lễ tân và gia sư; có thông báo chưa xem thì hiện chấm đỏ. */
export default function NotificationBell() {
  const { items, error, unread, openItem, markAll } = useNotifications();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => { if (!containerRef.current?.contains(e.target)) setOpen(false); };
    const onKeyDown = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        aria-label={unread > 0 ? "Thông báo, có thông báo chưa xem" : "Thông báo"}
        className="relative cursor-pointer rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800">
        <Bell size={18} />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500 dark:border-slate-950" />}
      </button>
      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Thông báo</p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="cursor-pointer text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                Đánh dấu đã đọc tất cả
              </button>
            )}
          </div>
          {error && <p role="alert" className="px-4 py-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
          <div className="max-h-[60dvh] overflow-y-auto">
            <NotificationList items={items} onOpen={(item) => { setOpen(false); openItem(item); }} />
          </div>
        </div>
      )}
    </div>
  );
}
