import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { CalendarDays } from "lucide-react";
import Badge from "../../ui/Badge";
import StudentSectionHeader from "../StudentSectionHeader";
import { EmptyState, ErrorBox, SkeletonRows } from "../AsyncBlock";
import { formatSessionTime, todayISO } from "../../../lib/classroomApi";
import { buildWeekDays, isStudentSessionLearned, studentSessionState } from "../../../lib/studentModel";

const SHORT_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

/** Dải lịch 7 ngày của tuần hiện tại; bấm một ngày để xem các buổi trong ngày đó. */
export default function WeekCard({ weekStart, items, loading, error, onRetry }) {
  const today = todayISO();
  const days = useMemo(() => (weekStart ? buildWeekDays(weekStart, items || []) : []), [weekStart, items]);
  const [picked, setPicked] = useState(null);
  const activeDate = picked || (days.some((day) => day.date === today) ? today : days[0]?.date);
  const active = days.find((day) => day.date === activeDate);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <StudentSectionHeader icon={CalendarDays} title="Lịch tuần này" to="/student/schedule" linkLabel="Xem lịch" />
      {loading && <SkeletonRows rows={2} className="h-14" />}
      {!loading && error && <ErrorBox message={error} onRetry={onRetry} />}
      {!loading && !error && (
        <>
          <div className="mb-3 grid grid-cols-7 gap-1.5">
            {days.map((day, index) => {
              const selected = day.date === activeDate;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setPicked(day.date)}
                  aria-pressed={selected}
                  className={clsx(
                    "cursor-pointer rounded-xl border py-2 text-center transition-all active:scale-[0.98]",
                    selected
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800",
                  )}
                >
                  <span className={clsx("block text-[11px]", selected ? "text-blue-100" : "text-slate-400")}>
                    {SHORT_LABELS[index]}
                  </span>
                  <span
                    className={clsx(
                      "my-0.5 block font-mono text-sm font-semibold",
                      !selected && (day.date === today ? "text-blue-600 dark:text-blue-400" : "text-slate-900 dark:text-white"),
                    )}
                  >
                    {Number(day.date.slice(8, 10))}
                  </span>
                  <span
                    className={clsx(
                      "mx-auto block h-1.5 w-1.5 rounded-full",
                      day.sessions.length === 0
                        ? "bg-transparent"
                        : selected
                          ? "bg-white"
                          : day.sessions.every(isStudentSessionLearned) ? "bg-emerald-500" : "bg-sky-500 dark:bg-[#00BFFF]",
                    )}
                  />
                </button>
              );
            })}
          </div>

          {!active || active.sessions.length === 0 ? (
            <EmptyState compact icon={CalendarDays} title="Không có buổi học trong ngày này" />
          ) : (
            <ul>
              {active.sessions.map((session) => {
                const meta = studentSessionState(session);
                return (
                  <li key={session.sessionId ?? session.id} className="flex gap-3 border-t border-slate-200 py-3 first:border-t-0 first:pt-0 dark:border-slate-800">
                    <div className="w-14 shrink-0 font-mono text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {formatSessionTime(session.startTime)}
                      <br />
                      {formatSessionTime(session.endTime)}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Link
                        to={session.classId ? `/student/classes/${session.classId}` : "/student/schedule"}
                        className="block truncate text-sm font-medium text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                      >
                        {session.title || session.className || "Buổi học"}
                      </Link>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {[session.className, session.tutorName && `Gia sư ${session.tutorName}`].filter(Boolean).join(" · ")}
                      </p>
                      <Badge tone={meta.tone} size="xs" bordered>
                        {meta.label}
                      </Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
