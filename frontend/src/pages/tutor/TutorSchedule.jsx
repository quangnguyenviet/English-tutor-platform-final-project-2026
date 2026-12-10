import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  MapPin,
  NotebookPen,
  NotebookText,
  RefreshCw,
  Save,
  Trash2,
  UserRound,
  Video,
  XCircle,
} from "lucide-react";
import { useTutorWeekSchedule } from "../../hooks/useTutorWeekSchedule";
import {
  TEACHING_MODE_LABELS,
  apiDeleteTeachingLog,
  apiSaveTeachingLog,
  dayOfWeekLabel,
  formatSessionDate,
  todayISO,
} from "../../lib/classroomApi";
import { addDays, buildWeekDays, weekRangeLabel, weekStartOf } from "../../lib/studentModel";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import { ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";

const STATUS_META = {
  UPCOMING: { label: "Sắp dạy", tone: "blue", icon: Clock3 },
  IN_PROGRESS: { label: "Đang diễn ra", tone: "amber", icon: AlertCircle },
  COMPLETED: { label: "Đã có nhật ký", tone: "emerald", icon: CheckCircle2 },
  MISSING_LOG: { label: "Chờ nhật ký", tone: "amber", icon: NotebookPen },
  RESCHEDULED: { label: "Đã dời lịch", tone: "amber", icon: RefreshCw },
  CANCELLED: { label: "Đã hủy", tone: "rose", icon: XCircle },
};

const STATUS_BAR = {
  blue: "bg-blue-500",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  rose: "bg-rose-500",
};

const STATUS_SURFACE = {
  blue: "border-blue-200 dark:border-blue-900",
  amber: "border-amber-200 dark:border-amber-900",
  emerald: "border-emerald-200 dark:border-emerald-900",
  rose: "border-rose-200 dark:border-rose-900",
};

const STATUS_TEXT = {
  blue: "text-blue-700 dark:text-blue-400",
  amber: "text-amber-700 dark:text-amber-400",
  emerald: "text-emerald-700 dark:text-emerald-400",
  rose: "text-rose-700 dark:text-rose-400",
};

const SURFACE = {
  blue: "border-blue-200 bg-blue-50/70 dark:border-blue-900 dark:bg-blue-950/20",
  amber: "border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/20",
  emerald: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20",
  rose: "border-rose-200 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/20",
};

function statusMeta(item) {
  return STATUS_META[item.status] ?? STATUS_META.UPCOMING;
}

function workspaceUrl(item) {
  return `/tutor/classes/${item.classId}/overview`;
}

/** Ô ca có thể ghi nhật ký: ca thường/đã dời (date đã là ca thực diễn ra); ca đã hủy thì không. */
function canLogItem(item) {
  if (item.source === "EXCEPTION" && item.exception?.type === "CANCELLED") return false;
  return true;
}

function SessionCard({ item, onOpen }) {
  const meta = statusMeta(item);
  const StatusIcon = meta.icon;
  const mode = item.teachingMode || item.classTeachingMode;
  return (
    <Card className={clsx("cursor-pointer p-4 transition-shadow hover:shadow-md", SURFACE[meta.tone])} onClick={() => onOpen(item)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.className}</p>
            {item.trial && <Badge tone="violet">Dạy thử</Badge>}
            <Badge tone={meta.tone}><StatusIcon size={13} />{meta.label}</Badge>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <UserRound size={13} />{item.studentName}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">{formatSessionDate(item.date)} · {item.startTime}–{item.endTime}</span>
            {mode && (
              <span className="inline-flex items-center gap-1.5">
                {mode === "ONLINE" ? <Video size={13} /> : <MapPin size={13} />}
                {TEACHING_MODE_LABELS[mode] || mode}
              </span>
            )}
          </div>
          {item.originalDate && (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
              Dời từ ngày {formatSessionDate(item.originalDate)}.
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={() => onOpen(item)}>
          Xem chi tiết <ChevronRight size={15} />
        </Button>
      </div>
    </Card>
  );
}

export default function TutorSchedule() {
  const [weekStart, setWeekStart] = useState(() => weekStartOf(todayISO()));
  const { classes, occurrences, loading, error, partialError, reload, token } = useTutorWeekSchedule(weekStart);
  const days = useMemo(() => buildWeekDays(weekStart, occurrences), [weekStart, occurrences]);
  const currentWeek = weekStartOf(todayISO());

  const [activeItem, setActiveItem] = useState(null);
  const [logForm, setLogForm] = useState({ knowledge: "", homework: "" });
  const [logSaving, setLogSaving] = useState(false);
  const [logDeleting, setLogDeleting] = useState(false);
  const [logError, setLogError] = useState("");

  const openItem = (item) => {
    setActiveItem(item);
    setLogForm({ knowledge: item.log?.knowledge || "", homework: item.log?.homework || "" });
    setLogError("");
  };

  const closeItem = () => {
    setActiveItem(null);
    setLogError("");
  };

  const handleSaveLog = async () => {
    if (!token || !activeItem || logSaving) return;
    const knowledge = logForm.knowledge.trim();
    const homework = logForm.homework.trim();
    if (!knowledge && !homework) {
      setLogError("Vui lòng nhập ít nhất một nội dung (kiến thức hoặc dặn dò).");
      return;
    }
    setLogSaving(true);
    setLogError("");
    try {
      await apiSaveTeachingLog(token, activeItem.classId, {
        logDate: activeItem.date,
        startTime: activeItem.startTime,
        endTime: activeItem.endTime,
        knowledge: knowledge || null,
        homework: homework || null,
      });
      closeItem();
      reload();
    } catch (err) {
      setLogError(err.message || "Không thể lưu nhật ký dạy học.");
    } finally {
      setLogSaving(false);
    }
  };

  const handleDeleteLog = async () => {
    if (!token || !activeItem?.log?.logId || logDeleting) return;
    setLogDeleting(true);
    setLogError("");
    try {
      await apiDeleteTeachingLog(token, activeItem.classId, activeItem.log.logId);
      closeItem();
      reload();
    } catch (err) {
      setLogError(err.message || "Không thể xóa nhật ký dạy học.");
    } finally {
      setLogDeleting(false);
    }
  };

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Lịch tổng hợp tất cả lớp</p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Lịch dạy</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {loading
              ? "Đang tải lịch..."
              : `${occurrences.length} ca dạy từ ${classes.length} lớp trong tuần được chọn.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2" aria-label="Chọn tuần">
          <Button variant="outline" size="sm" aria-label="Tuần trước" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft size={16} /></Button>
          <span className="min-w-[11.5rem] text-center font-mono text-xs font-semibold text-slate-900 dark:text-white">{weekRangeLabel(weekStart)}</span>
          <Button variant="outline" size="sm" aria-label="Tuần sau" onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight size={16} /></Button>
          {weekStart !== currentWeek && <Button variant="ghost" size="sm" onClick={() => setWeekStart(currentWeek)}>Tuần này</Button>}
        </div>
      </div>

      {partialError && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400">{partialError}</div>
      )}

      {loading ? (
        <SkeletonRows rows={3} className="h-24" />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        <>
          <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7" aria-label="Lịch dạy theo ngày">
            {days.map((day) => {
              const isToday = day.date === todayISO();
              return (
                <div key={day.date} className={clsx("flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-white transition-colors dark:bg-slate-900", isToday ? "border-blue-300 ring-1 ring-blue-300/60 dark:border-blue-800 dark:ring-blue-800/60" : "border-slate-200 dark:border-slate-800")}>
                  <div className={clsx("border-b px-3 py-2.5", isToday ? "border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/30" : "border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/40")}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">{day.label}</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white">{day.date.slice(8)}</p>
                      </div>
                      {isToday ? <Badge tone="blue">Hôm nay</Badge> : <p className="text-[11px] text-slate-400 dark:text-slate-500">{day.sessions.length ? `${day.sessions.length} buổi` : "Trống lịch"}</p>}
                    </div>
                  </div>
                  <div className="flex-1 space-y-2 p-2.5">
                    {day.sessions.length ? day.sessions.map((item) => {
                      const meta = statusMeta(item);
                      return (
                        <button key={`${item.classId}-${item.occurrenceKey}`} type="button" onClick={() => openItem(item)} className={clsx("relative block w-full cursor-pointer overflow-hidden rounded-lg border bg-white py-2.5 pl-3.5 pr-2.5 text-left transition-all hover:border-blue-400 hover:shadow-sm active:scale-[0.98] dark:bg-slate-900 dark:hover:border-blue-700", STATUS_SURFACE[meta.tone])}>
                          <span aria-hidden="true" className={clsx("absolute inset-y-0 left-0 w-1", STATUS_BAR[meta.tone])} />
                          <p className="line-clamp-2 text-xs font-semibold text-slate-900 dark:text-white">{item.className}</p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">{item.studentName}</p>
                          <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">{item.startTime}–{item.endTime}</p>
                          <p className={clsx("mt-1 text-[11px] font-medium", STATUS_TEXT[meta.tone])}>{meta.label}</p>
                        </button>
                      );
                    }) : (
                      <div className="flex h-full min-h-[120px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-200 px-2 py-6 dark:border-slate-800">
                        <CalendarDays size={22} className="text-slate-300 dark:text-slate-600" />
                        <p className="text-xs font-medium text-slate-400 dark:text-slate-500">Trống lịch</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <section aria-label="Buổi dạy trong tuần">
            <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Buổi dạy trong tuần</h2>
            {occurrences.length ? (
              <div className="space-y-2.5">{occurrences.map((item) => <SessionCard key={`${item.classId}-${item.occurrenceKey}`} item={item} onOpen={openItem} />)}</div>
            ) : (
              <Card className="py-10 text-center">
                <CalendarDays size={30} className="mx-auto text-slate-300 dark:text-slate-600" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">Tuần này chưa có buổi dạy</p>
              </Card>
            )}
          </section>
        </>
      )}

      <Modal
        open={Boolean(activeItem)}
        onClose={closeItem}
        title={activeItem?.className || "Lớp học"}
        description={activeItem ? `${dayOfWeekLabel(activeItem.dayOfWeek)}, ${formatSessionDate(activeItem.date)} · ${activeItem.startTime}–${activeItem.endTime}` : ""}
        maxWidth="max-w-lg"
      >
        {activeItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const meta = statusMeta(activeItem);
                const StatusIcon = meta.icon;
                return <Badge tone={meta.tone}><StatusIcon size={13} />{meta.label}</Badge>;
              })()}
              {activeItem.trial && <Badge tone="violet">Dạy thử</Badge>}
            </div>

            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-1.5"><UserRound size={13} />Học sinh: <span className="font-semibold text-slate-900 dark:text-white">{activeItem.studentName}</span></p>
              {(activeItem.teachingMode || activeItem.classTeachingMode) && (
                <p className="flex items-center gap-1.5">
                  {(activeItem.teachingMode || activeItem.classTeachingMode) === "ONLINE" ? <Video size={13} /> : <MapPin size={13} />}
                  Hình thức: {TEACHING_MODE_LABELS[activeItem.teachingMode || activeItem.classTeachingMode] || activeItem.teachingMode}
                </p>
              )}
              {activeItem.originalDate && (
                <p className="text-amber-700 dark:text-amber-400">Dời từ ngày {formatSessionDate(activeItem.originalDate)}.</p>
              )}
              {activeItem.source === "EXCEPTION" && activeItem.exception?.type === "CANCELLED" && (
                <p className="text-rose-700 dark:text-rose-400">
                  Đã hủy ca này{activeItem.exception.reason ? `. Lý do: ${activeItem.exception.reason}` : "."}
                </p>
              )}
            </div>

            {canLogItem(activeItem) ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <NotebookText size={14} /> Nhật ký dạy học
                </p>

                {logError && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                    <AlertCircle size={13} className="mt-0.5 shrink-0 text-rose-500" />
                    <div className="flex-1">{logError}</div>
                  </div>
                )}

                <div>
                  <label htmlFor="sched-log-knowledge" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Kiến thức đã hoàn thành trong buổi học
                  </label>
                  <textarea
                    id="sched-log-knowledge"
                    rows={3}
                    value={logForm.knowledge}
                    onChange={(e) => setLogForm((f) => ({ ...f, knowledge: e.target.value }))}
                    placeholder="Nhập chi tiết ngữ pháp, từ vựng và bài tập đã giảng trong buổi..."
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-relaxed outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="sched-log-homework" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Dặn dò về nhà &amp; bài tập cần nộp
                  </label>
                  <textarea
                    id="sched-log-homework"
                    rows={3}
                    value={logForm.homework}
                    onChange={(e) => setLogForm((f) => ({ ...f, homework: e.target.value }))}
                    placeholder="Ghi rõ bài tập cần làm, thời hạn nộp và yêu cầu luyện tập..."
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-relaxed outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  {activeItem.log?.logId ? (
                    <Button variant="danger" size="sm" type="button" onClick={handleDeleteLog} disabled={logDeleting} className="cursor-pointer text-xs font-bold">
                      {logDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                      Xóa nhật ký
                    </Button>
                  ) : <span />}
                  <Button size="sm" type="button" onClick={handleSaveLog} disabled={logSaving} className="cursor-pointer text-xs font-bold">
                    {logSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    {logSaving ? "Đang lưu..." : "Lưu nhật ký"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-300">
                Ca đã hủy, không thể ghi nhật ký.
              </div>
            )}

            <Button as={Link} to={workspaceUrl(activeItem)} variant="secondary" className="w-full cursor-pointer justify-center text-xs font-bold">
              <BookOpen size={14} /> Mở không gian lớp học <ArrowRight size={14} />
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
