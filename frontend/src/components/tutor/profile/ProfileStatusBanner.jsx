import { AlertTriangle, CheckCircle2, Clock, Slash, User } from "lucide-react";

/** Cấu hình hiển thị cho từng trạng thái hồ sơ. */
const STATUS_CONFIG = {
  INCOMPLETE: { label: "Chưa hoàn thiện", tone: "amber", Icon: User },
  PENDING: { label: "Đang chờ duyệt", tone: "amber", Icon: Clock },
  ACTIVE: { label: "Đã duyệt", tone: "emerald", Icon: CheckCircle2 },
  REJECTED: { label: "Bị từ chối", tone: "rose", Icon: AlertTriangle },
  INACTIVE: { label: "Tạm ngưng", tone: "slate", Icon: Slash },
};

// Class màu (có dark mode) cho từng tông của badge trạng thái hồ sơ.
const TONE_CLASS = {
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
  emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
  rose: "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400",
  slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

/** Badge gọn hiển thị trạng thái hồ sơ — đặt cạnh tiêu đề trang. */
export function ProfileStatusBadge({ profileStatus }) {
  const config = STATUS_CONFIG[profileStatus] || STATUS_CONFIG.INCOMPLETE;
  const Icon = config.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ${TONE_CLASS[config.tone]}`}
    >
      <Icon size={14} />
      {config.label}
    </span>
  );
}

/**
 * ProfileStatusBanner — chỉ hiển thị lý do từ chối (khi REJECTED). Trạng thái
 * chung đã gọn trong ProfileStatusBadge cạnh tiêu đề trang.
 *
 * @param {string} profileStatus
 * @param {string} [rejectionReason]
 */
export default function ProfileStatusBanner({ profileStatus, rejectionReason }) {
  if (profileStatus !== "REJECTED" || !rejectionReason) return null;

  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 dark:border-rose-900/60 dark:bg-rose-950/30">
      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
          Lý do từ chối
        </p>
        <p className="mt-0.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {rejectionReason}
        </p>
      </div>
    </div>
  );
}
