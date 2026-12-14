import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import clsx from "clsx";
import { Bell } from "lucide-react";
import NotificationList from "./NotificationList";
import CountBadge from "./CountBadge";
import { useNotifications } from "./useNotifications";

/** Chuông thông báo của học viên, phụ huynh, nhân viên hỗ trợ và gia sư; hiện số thông báo chưa xem.
 * variant="menu": hiện thành một dòng trong danh sách menu (dùng cho sidebar gia sư), dẫn tới trang thông báo riêng thay vì mở dropdown. */
export default function NotificationBell({ variant = "icon", to = "/tutor/notifications" }) {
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

  if (variant === "menu") {
    return (
      <NavLink to={to}
        className={({ isActive }) => clsx(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
          isActive
            ? "accent-bg-light accent-text-dark dark:accent-bg-dark dark:accent-text-dark"
            : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        )}>
        <Bell size={18} strokeWidth={1.75} />
        <span className="flex-1">Thông báo</span>
        {unread > 0 && (
          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-950 dark:text-rose-400">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </NavLink>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        aria-label={unread > 0 ? `Thông báo, ${unread} chưa xem` : "Thông báo"}
        className="relative cursor-pointer rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800">
        <Bell size={18} />
        <CountBadge count={unread} className="absolute -right-0.5 -top-0.5" />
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
