import clsx from "clsx";
import { UserRound } from "lucide-react";
import Avatar from "../ui/Avatar";
import { initialsOf } from "../../lib/messagingApi";

const ROLE_LABEL = { PARENT: "Phụ huynh", TUTOR: "Gia sư", STAFF: "Nhân viên hỗ trợ" };

/** Ba thành viên của phòng chat (phụ huynh, gia sư, nhân viên hỗ trợ phụ trách) kèm chấm trạng thái online. */
export default function ParticipantAvatars({ participants }) {
  if (!participants?.length) return null;
  const hasStaff = participants.some((p) => p.role === "STAFF");

  return (
    <ul className="flex items-start gap-3" aria-label="Thành viên đoạn chat">
      {participants.map((p) => {
        const state = p.online ? "Đang online" : "Đang offline";
        return (
          <li key={p.userId} className="flex flex-col items-center gap-0.5" title={`${p.fullName} · ${ROLE_LABEL[p.role]} · ${state}`}>
            <span className="relative">
              <Avatar initials={initialsOf(p.fullName)} src={p.avatarUrl} size="sm" />
              <span aria-hidden="true" className={clsx(
                "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900",
                p.online ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600")} />
            </span>
            <span className="text-[10px] leading-tight text-slate-500 dark:text-slate-400">
              {ROLE_LABEL[p.role]}<span className="sr-only">: {p.fullName}, {state}</span>
            </span>
          </li>
        );
      })}
      {!hasStaff && (
        <li className="flex flex-col items-center gap-0.5" title="Chờ phân công nhân viên hỗ trợ">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400 dark:border-slate-700">
            <UserRound size={14} />
          </span>
          <span className="text-[10px] leading-tight text-slate-500 dark:text-slate-400">Chờ gán</span>
        </li>
      )}
    </ul>
  );
}
