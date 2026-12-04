import { useEffect, useState } from "react";
import clsx from "clsx";
import { ChevronDown, ChevronUp } from "lucide-react";
import FlagBadge from "./FlagBadge";
import { blockedTextOf, flagLevel, isParticipantViolation } from "../../lib/chatFlag";
import { apiStaffGetPiiEvents } from "../../lib/messagingApi";

/** Dải cảnh báo trong đoạn chat: số lần vi phạm và nội dung từng tin đã bị chặn. */
export default function FlagBanner({ roomId, count, token, refreshTick, onFocusMessage }) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    apiStaffGetPiiEvents(token, { roomId, type: "PII_BLOCKED" })
      .then((list) => {
        if (!active) return;
        setEvents(list.filter(isParticipantViolation));
        setError("");
      })
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [open, roomId, token, count, refreshTick]);

  const level = flagLevel(count);
  if (!level) return null;

  return (
    <div role="alert" className={clsx("relative z-20 shrink-0 border-b px-4 py-2",
      level.key === "notice"
        ? "border-amber-200 bg-amber-50 dark:border-amber-800/40 dark:bg-amber-950/40"
        : "border-rose-200 bg-rose-50 dark:border-rose-800/40 dark:bg-rose-950/40")}>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-haspopup="listbox"
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left">
        <FlagBadge count={count} />
        <span className="flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
          Xem tin bị chặn
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </button>
      {open && (
        <ul role="listbox" aria-label="Danh sách tin bị chặn"
          className="absolute left-4 right-4 top-full mt-1 max-h-60 space-y-1 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
          {error && <li className="p-2 text-xs text-rose-600 dark:text-rose-400">{error}</li>}
          {!events && !error && <li className="h-10 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
          {events?.length === 0 && <li className="p-2 text-xs text-slate-500 dark:text-slate-400">Chưa có tin bị chặn.</li>}
          {events?.map((event) => {
            const canOpen = Boolean(event.rcMessageId && onFocusMessage);
            return (
              <li key={event.id} role="option" aria-selected="false" aria-disabled={!canOpen}
                tabIndex={canOpen ? 0 : -1}
                onClick={canOpen ? () => { onFocusMessage(event.rcMessageId); setOpen(false); } : undefined}
                onKeyDown={canOpen ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onFocusMessage(event.rcMessageId);
                    setOpen(false);
                  }
                } : undefined}
                className={clsx("rounded-lg p-2 text-xs",
                  canOpen
                    ? "cursor-pointer hover:bg-blue-50 focus:bg-blue-50 focus:outline-none dark:hover:bg-blue-950/40 dark:focus:bg-blue-950/40"
                    : "opacity-60")}>
                <p className="flex justify-between gap-3 text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{event.senderName || "Không rõ người gửi"}</span>
                  <span className="font-mono">{new Date(event.createdAt).toLocaleString("vi-VN", { hour12: false })}</span>
                </p>
                <p className="mt-0.5 line-clamp-2 break-words text-slate-800 dark:text-slate-200">{blockedTextOf(event)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
