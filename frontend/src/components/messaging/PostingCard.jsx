import { Calendar, CheckCircle2, Clock, Lock, Sparkles, Trash2, Users } from "lucide-react";
import Button from "../ui/Button";
import { GENDER_OPTIONS, TUTOR_OPTIONS, labelOf } from "../../lib/postingOptions";
import { CLASS_MODE_LABEL, formatVnd, purposeLabel, timeAgo } from "../../lib/messagingApi";

const STATUS_BADGE = {
  NEW: { label: "Chờ trung tâm duyệt", tone: "amber", pulse: false },
  OPEN: { label: "Đang tìm gia sư", tone: "emerald", pulse: true },
  REMATCH: { label: "Đang ghép lại gia sư", tone: "amber", pulse: true },
  MATCHED: { label: "Đã có lớp", tone: "slate", icon: CheckCircle2 },
  CANCELLED: { label: "Đã hủy", tone: "rose" },
};

function StatusBadge({ status }) {
  const cfg = STATUS_BADGE[status] || { label: status, tone: "slate" };
  const Icon = cfg.icon;
  const toneClass = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40",
    amber: "bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40",
    slate: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    rose: "bg-rose-50 text-rose-700 border-rose-200/70 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40",
  }[cfg.tone];
  const dotClass = { emerald: "bg-emerald-500", amber: "bg-amber-500" }[cfg.tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClass}`}>
      {Icon && <Icon size={13} />}
      {!Icon && dotClass && <span className={`h-1.5 w-1.5 rounded-full ${dotClass} ${cfg.pulse ? "animate-pulse" : ""}`} />}
      {cfg.label}
    </span>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-800/50">
      <span className="block text-[11px] text-slate-400 dark:text-slate-500">{label}</span>
      <span className="mt-0.5 block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{value}</span>
    </div>
  );
}

/** Thẻ 1 tin đăng tìm gia sư trong trang "Tin của tôi": thông số chính, yêu cầu đặc biệt và các hành động theo trạng thái. */
export default function PostingCard({ posting: p, unread, expanded, canSeeApplicants, closing,
  onToggleDetail, onOpenApplicants, onRequestClose, onRequestDelete, onCreateNew }) {
  const schedule = p.sessionsPerWeek
    ? `${p.sessionsPerWeek} buổi/tuần${p.sessionDurationMinutes ? ` (${p.sessionDurationMinutes} phút)` : ""}`
    : "Chưa cung cấp";
  const area = [p.ward, p.province].filter(Boolean).join(", ") || "Chưa cung cấp";

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-blue-300/80 sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800/60">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold tracking-wide text-slate-700 dark:bg-slate-800 dark:text-slate-300">#{p.id}</span>
          <StatusBadge status={p.status} />
          {unread && <span className="h-2 w-2 rounded-full bg-rose-500" role="img" aria-label="Có thông báo mới" />}
        </div>
        <span className="flex items-center gap-1 text-xs text-slate-400">
          <Calendar size={13} /> Đăng {timeAgo(p.createdAt)}
        </span>
      </div>

      <div className="space-y-3.5 py-4">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-blue-600">{p.studentGrade || "Chưa chọn khối lớp"}</div>
          <h3 className="text-base font-bold leading-snug text-slate-900 sm:text-lg dark:text-white">{purposeLabel(p.purpose)}</h3>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
          <Stat label="Học phí dự kiến / buổi" value={p.referencePrice ? formatVnd(p.referencePrice) : "Thỏa thuận"} />
          <Stat label="Lịch & Thời lượng" value={schedule} />
          <Stat label="Hình thức học" value={p.teachingMode ? CLASS_MODE_LABEL[p.teachingMode] : "Chưa cung cấp"} />
          <Stat label="Khu vực" value={area} />
        </div>

        {p.note && (
          <div className="flex items-start gap-2 rounded-xl border border-blue-100/80 bg-blue-50/40 px-3.5 py-2 text-xs text-slate-600 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-slate-300">
            <Sparkles size={15} className="mt-0.5 shrink-0 text-blue-500" />
            <span><strong className="font-semibold text-slate-700 dark:text-slate-200">Yêu cầu gia sư:</strong> {p.note}</span>
          </div>
        )}

        {p.status === "CANCELLED" && p.cancelReason && (
          <p className="text-xs text-rose-600 dark:text-rose-400">Lý do hủy: {p.cancelReason}</p>
        )}

        {expanded && (
          <dl className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
            {[["Yêu cầu giới tính", labelOf(GENDER_OPTIONS, p.genderRequirement)],
              ["Yêu cầu gia sư", labelOf(TUTOR_OPTIONS, p.tutorRequirement)],
              ["Thời gian có thể học", p.availableTime],
              ["Địa chỉ chi tiết", p.address]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="shrink-0 text-slate-500 dark:text-slate-400">{k}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-slate-900 dark:text-white">{v || "Chưa cung cấp"}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onToggleDetail}
            className="cursor-pointer rounded-xl border border-transparent px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200">
            {expanded ? "Thu gọn" : "Xem chi tiết"}
          </button>
          {(p.status === "NEW" || p.status === "OPEN") && (
            <button type="button" onClick={onRequestClose} disabled={closing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:border-amber-200 hover:bg-amber-50 hover:text-amber-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:border-amber-800 dark:hover:bg-amber-950/30">
              <Lock size={13} />
              <span>{p.status === "NEW" ? "Hủy tin" : "Đóng tin"}</span>
            </button>
          )}
          {p.status === "CANCELLED" && (
            <button type="button" onClick={onCreateNew}
              className="cursor-pointer rounded-xl border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-600 transition-all hover:bg-blue-50 dark:border-blue-800 dark:hover:bg-blue-950/30">
              Tạo tin mới
            </button>
          )}
          {(p.status === "NEW" || p.status === "CANCELLED") && (
            <button type="button" onClick={onRequestDelete} disabled={closing} title="Xóa tin"
              className="cursor-pointer rounded-xl border border-transparent p-1.5 text-slate-400 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:border-rose-800 dark:hover:bg-rose-950/30">
              <Trash2 size={15} />
            </button>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          {p.status === "MATCHED" && (
            <span className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
              Lớp dạy thử đã được tạo từ tin này
            </span>
          )}
          {canSeeApplicants && (
            <Button size="sm" className="cursor-pointer" onClick={onOpenApplicants}>
              <Users size={15} /> Xem gia sư ứng tuyển
              <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-xs font-bold">{p.applicantCount ?? 0}</span>
            </Button>
          )}
          {p.status === "NEW" && (
            <span className="flex items-center gap-1.5 rounded-xl border border-amber-100 bg-amber-50/80 px-3 py-2 text-xs font-medium text-amber-600 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-400">
              <Clock size={14} /> Dự kiến duyệt trong 24h
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
