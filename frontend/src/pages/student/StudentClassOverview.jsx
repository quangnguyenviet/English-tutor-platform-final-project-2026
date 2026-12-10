import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  CalendarDays,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageSquare,
  X,
  MapPin,
  Target,
  UserRound,
  Video,
  Wallet,
} from "lucide-react";
import {
  CLASS_STATUS_META,
  TEACHING_MODE_LABELS,
  dayOfWeekLabel,
  formatSessionDate,
  formatSessionTime,
} from "../../lib/classroomApi";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Avatar from "../../components/ui/Avatar";
import { apiGetPublicTutor } from "../../lib/tutorApi";

function Info({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon size={14} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{value || "—"}</p>
      </div>
    </div>
  );
}

export default function StudentClassOverview() {
  const { detail, basePath } = useOutletContext();
  const [tutorOpen, setTutorOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    let alive = true;
    if (!detail.tutorId) return undefined;
    apiGetPublicTutor(detail.tutorId)
      .then((t) => alive && setAvatarUrl(t?.avatarUrl || ""))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [detail.tutorId]);
  const status = CLASS_STATUS_META[detail.status] ?? { label: detail.status, tone: "slate" };
  const fee = detail.pricePerSession
    ? `${Number(detail.pricePerSession).toLocaleString("vi-VN")} ₫/buổi`
    : "Thỏa thuận";

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status.tone}>{status.label}</Badge>
          <Badge tone="slate">{TEACHING_MODE_LABELS[detail.teachingMode] ?? detail.teachingMode}</Badge>
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{detail.className}</h1>
      </div>

      <section className="grid grid-cols-3 gap-3" aria-label="Thống kê lớp học">
        {[
          { icon: CalendarDays, value: detail.completedSessions, label: "Buổi đã học", to: "schedule" },
          { icon: ClipboardCheck, value: detail.quizCount, label: "Bài tập", to: "exercises" },
          { icon: FileText, value: detail.materialCount, label: "Tài liệu", to: "materials" },
        ].map(({ icon: Icon, value, label, to }) => (
          <Link key={label} to={`${basePath}/${to}`} className="block rounded-2xl transition-colors hover:[&>div]:border-blue-300 dark:hover:[&>div]:border-blue-800">
          <Card className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white">{value ?? 0}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{label}</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                <Icon size={18} />
              </span>
            </div>
          </Card>
          </Link>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">Thông tin lớp học</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <button type="button" onClick={() => setTutorOpen(true)} className="cursor-pointer rounded-xl text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50" aria-label="Xem thông tin gia sư">
              <Info icon={UserRound} label="Gia sư (xem thông tin)" value={detail.tutorName} />
            </button>
            <Info icon={detail.teachingMode === "ONLINE" ? Video : MapPin} label="Hình thức" value={TEACHING_MODE_LABELS[detail.teachingMode]} />
            <Info icon={Wallet} label="Học phí" value={fee} />
            <Info icon={CalendarDays} label="Ngày bắt đầu" value={detail.activeFrom ? formatSessionDate(detail.activeFrom) : "Chưa cập nhật"} />
            <Info icon={GraduationCap} label="Trường" value={detail.school} />
            <Info icon={Target} label="Mục tiêu học tập" value={detail.learningGoal} />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">Lịch học cố định</h2>
          {detail.schedules?.length ? (
            <div className="space-y-2">
              {detail.schedules.map((slot, index) => (
                <div key={`${slot.dayOfWeek}-${slot.startTime}-${index}`} className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-900 dark:bg-blue-950/20">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-blue-800 dark:text-blue-300">{dayOfWeekLabel(slot.dayOfWeek)}</p>
                    <Badge tone="blue">{formatSessionTime(slot.startTime)}–{formatSessionTime(slot.endTime)}</Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : detail.trialSession ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Buổi học thử</p>
              <p className="mt-1 font-mono text-xs text-amber-700 dark:text-amber-400">
                {formatSessionDate(detail.trialSession.sessionDate)} · {formatSessionTime(detail.trialSession.startTime)}–{formatSessionTime(detail.trialSession.endTime)}
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">Gia sư chưa thiết lập lịch cố định.</p>
          )}
        </Card>
      </div>

      {tutorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setTutorOpen(false)}>
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setTutorOpen(false)} aria-label="Đóng" className="absolute right-3 top-3 cursor-pointer rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
              <X size={18} />
            </button>
            <div className="flex items-center gap-3">
              <Avatar src={avatarUrl} initials={(detail.tutorName || "GS").trim().split(/\s+/).slice(-2).map((p) => p[0].toUpperCase()).join("")} size="lg" />
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{detail.tutorName}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Gia sư của lớp</p>
              </div>
            </div>
            <div className="mt-5 grid gap-2">
              <Button as={Link} to={`/student/tutors/${detail.tutorId}`} variant="outline" className="w-full">
                <UserRound size={15} /> Xem chi tiết trang cá nhân
              </Button>
              <Button as={Link} to={`${basePath}/messages`} className="w-full">
                <MessageSquare size={15} /> Nhắn tin
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
