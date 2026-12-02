import { useEffect, useState } from "react";
import clsx from "clsx";
import { ChevronDown, ChevronUp } from "lucide-react";
import FlagBadge from "./FlagBadge";
import { blockedTextOf, flagLevel, isParticipantViolation } from "../../lib/chatFlag";
import { apiStaffGetPiiEvents } from "../../lib/messagingApi";

/** Dải cảnh báo trong đoạn chat: số lần vi phạm và nội dung từng tin đã bị chặn. */
export default function FlagBanner({ roomId, count, token, refreshTick }) {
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
    <div role="alert" className={clsx("shrink-0 border-b px-4 py-2",
      level.key === "notice"
        ? "border-amber-200 bg-amber-50 dark:border-amber-800/40 dark:bg-amber-950/40"
        : "border-rose-200 bg-rose-50 dark:border-rose-800/40 dark:bg-rose-950/40")}>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left">
        <FlagBadge count={count} />
        <span className="flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
          {open ? "Ẩn tin bị chặn" : "Xem tin bị chặn"}
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </button>
      {open && (
        <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto overscroll-contain [@media(max-height:820px)]:max-h-20">
          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
          {!events && !error && <div className="h-10 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
          {events?.map((event) => (
            <div key={event.id} className="rounded-xl border border-slate-200 bg-white p-2 text-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="flex justify-between gap-3 text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-700 dark:text-slate-200">{event.senderName || "Không rõ người gửi"}</span>
                <span className="font-mono">{new Date(event.createdAt).toLocaleString("vi-VN", { hour12: false })}</span>
              </p>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-slate-800 dark:text-slate-200">
                {blockedTextOf(event)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
