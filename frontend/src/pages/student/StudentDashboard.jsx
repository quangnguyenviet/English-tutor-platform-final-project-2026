import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Layers,
  Search,
  TrendingUp,
} from "lucide-react";
import {
  apiGetEloHistory,
  apiGetMyClasses,
  apiGetMyDashboard,
  apiGetMySchedule,
  apiGetReviewStats,
} from "../../lib/studentApi";
import {
  classLabel,
  dashboardArea,
  isStudentSessionLearned,
  quizProgressPercent,
  quizWorkState,
} from "../../lib/studentModel";
import { getEloRank } from "../../lib/eloModel";
import { useStudentData } from "../../hooks/useStudentData";
import { useAuth } from "../../context/AuthContext";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import StudentMetricCard from "../../components/student/StudentMetricCard";
import StudentSectionHeader from "../../components/student/StudentSectionHeader";
import WeekCard from "../../components/student/dashboard/WeekCard";
import EloTrendCard from "../../components/student/dashboard/EloTrendCard";
import { EmptyState, ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";

const panel = "rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900";
const MODE_LABELS = { ONLINE: "Online", OFFLINE: "Offline", AT_HOME: "Tại nhà" };

/** "1|19:00:00|20:30:00" → "T2 19:00–20:30". */
function slotLabel(raw) {
  const [day, start, end] = String(raw).split("|");
  const dayNum = Number(day);
  const dayText = dayNum === 7 ? "CN" : `T${dayNum + 1}`;
  if (!start || !end) return String(raw);
  return `${dayText} ${start.slice(0, 5)}–${end.slice(0, 5)}`;
}

/** Thẻ một lớp: tên, gia sư, lịch tuần và số bài đang chờ. */
function ClassCard({ item, pendingCount }) {
  const slots = Array.isArray(item.weeklySlots) ? item.weeklySlots.slice(0, 3) : [];
  return (
    <Link
      to={`/student/classes/${item.classId}`}
      className="group block cursor-pointer space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 transition-all hover:border-blue-300 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
            {classLabel(item)}
          </p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {MODE_LABELS[item.teachingMode] || item.teachingMode}
            {item.status === "TRIAL" ? " · Học thử" : ""}
          </p>
        </div>
        {pendingCount > 0 ? (
          <Badge tone="amber" size="xs" bordered>{pendingCount} bài chờ</Badge>
        ) : (
          <Badge tone="emerald" size="xs" bordered>Đã xong bài</Badge>
        )}
      </div>
      {item.tutorName && (
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-[11px] font-semibold text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/40 dark:text-blue-400">
            {item.tutorName.trim().split(/\s+/).slice(-2).map((part) => part[0]).join("").toUpperCase()}
          </span>
          <span className="truncate text-xs text-slate-500 dark:text-slate-400">Gia sư {item.tutorName}</span>
        </div>
      )}
      {slots.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {slots.map((slot) => (
            <span key={slot} className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {slotLabel(slot)}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}

/** Một dòng bài cần làm: tên bài, lớp, tiến độ nếu đang làm dở. */
function TaskRow({ quiz }) {
  const inProgress = quizWorkState(quiz) === "IN_PROGRESS";
  const percent = quizProgressPercent(quiz.answeredCount, quiz.totalQuestions);
  return (
    <li className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          inProgress ? "bg-amber-50 dark:bg-amber-950/40" : "bg-blue-50 dark:bg-blue-950/40"
        }`}
      >
        <ClipboardList
          size={18}
          className={inProgress ? "text-amber-600 dark:text-amber-400" : "text-blue-600 dark:text-blue-400"}
          strokeWidth={1.75}
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{quiz.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          {quiz.className && <span className="truncate">{quiz.className}</span>}
          {inProgress && (
            <Badge tone="amber" size="xs" bordered>
              Đã làm {quiz.answeredCount}/{quiz.totalQuestions} câu · {percent}%
            </Badge>
          )}
        </div>
      </div>
      <Button as={Link} to={`/student/exercises/${quiz.id}`} size="sm" variant={inProgress ? "primary" : "outline"}>
        {inProgress ? "Làm tiếp" : "Làm bài"}
        <ArrowRight size={14} />
      </Button>
    </li>
  );
}

export default function StudentDashboard() {
  const { session } = useAuth();
  const dash = useStudentData((token) => apiGetMyDashboard(token), []);
  const classes = useStudentData((token) => apiGetMyClasses(token), []);
  const schedule = useStudentData((token) => apiGetMySchedule(token), []);
  const reviews = useStudentData((token) => apiGetReviewStats(token), []);
  const eloHistory = useStudentData((token) => apiGetEloHistory(token, 6), []);

  const data = dash.data;
  const elo = dashboardArea(data, "elo");
  const quizzesArea = dashboardArea(data, "pendingQuizzes");
  const pending = Array.isArray(quizzesArea.value) ? quizzesArea.value : [];
  const eloValue = elo.value?.current ?? elo.value?.elo ?? elo.value;
  const eloChange = elo.value?.lastChange ?? elo.value?.change;
  const doing = pending.filter((quiz) => quizWorkState(quiz) === "IN_PROGRESS");
  const todo = pending.filter((quiz) => quizWorkState(quiz) !== "IN_PROGRESS");

  const classList = Array.isArray(classes.data) ? classes.data : [];
  const pendingByClass = pending.reduce((map, quiz) => {
    if (quiz.classId != null) map.set(quiz.classId, (map.get(quiz.classId) || 0) + 1);
    return map;
  }, new Map());

  const weekItems = schedule.data?.items || [];
  const doneThisWeek = weekItems.filter((item) => isStudentSessionLearned(item)).length;
  const dueReviews = reviews.data?.dueCount ?? 0;
  const reviewedToday = reviews.data?.reviewedToday ?? 0;
  const nextReview = reviews.data?.nextReview ? new Date(reviews.data.nextReview) : null;
  const pendingReady = !dash.loading && !quizzesArea.error;

  return (
    <div className="min-h-[100dvh] w-full space-y-6 px-4 py-6 pb-12 lg:px-8 lg:py-8">
      <PageHeader
        className="mb-0"
        eyebrow="Tổng quan"
        title={`Xin chào, ${data?.student?.fullName ?? session?.name ?? "bạn"}`}
      />

      {dash.error && <ErrorBox message={dash.error} onRetry={dash.retry} />}

      <section aria-label="Chỉ số" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StudentMetricCard
          to="/student/classes"
          icon={BookOpen}
          tone="blue"
          value={classes.loading || classes.error ? "–" : classList.length}
          label="Lớp đang học"
        />
        <StudentMetricCard
          to="/student/exercises"
          icon={ClipboardList}
          tone="amber"
          value={pendingReady ? pending.length : "–"}
          label="Bài cần làm"
        />
        <StudentMetricCard
          to="/student/schedule"
          icon={CalendarClock}
          tone="emerald"
          value={schedule.loading || schedule.error ? "–" : weekItems.length}
          label={
            schedule.loading || schedule.error
              ? "Buổi học tuần này"
              : `Buổi học tuần này · ${doneThisWeek} đã xong`
          }
        />
        <StudentMetricCard
          to="/student/progress"
          icon={TrendingUp}
          tone="blue"
          value={dash.loading || elo.error || typeof eloValue !== "number" ? "–" : getEloRank(eloValue).elo.toLocaleString("vi-VN")}
          label="Elo hiện tại"
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {/* Lớp học của tôi */}
          <section className={panel}>
            <StudentSectionHeader icon={BookOpen} title="Lớp học của tôi" to="/student/classes" linkLabel="Xem tất cả" />
            {classes.loading && <SkeletonRows rows={2} className="h-28" />}
            {!classes.loading && classes.error && <ErrorBox message={classes.error} onRetry={classes.retry} />}
            {!classes.loading && !classes.error && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {classList.map((item) => (
                  <ClassCard key={item.classId} item={item} pendingCount={pendingByClass.get(item.classId) || 0} />
                ))}
                <Link
                  to="/student/marketplace"
                  className="flex min-h-[8rem] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 p-4 text-center text-slate-500 transition-all hover:border-blue-300 active:scale-[0.99] dark:border-slate-800 dark:text-slate-400 dark:hover:border-blue-800"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    <Search size={18} />
                  </span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">Tìm thêm gia sư</span>
                  <span className="text-xs">Khám phá gia sư phù hợp trên Marketplace</span>
                </Link>
              </div>
            )}
          </section>

          {/* Bài cần làm */}
          <section className={panel}>
            <StudentSectionHeader icon={ClipboardList} title="Bài cần làm" to="/student/exercises" linkLabel="Xem tất cả" />
            {dash.loading && <SkeletonRows rows={2} className="h-16" />}
            {!dash.loading && quizzesArea.error && <ErrorBox message={quizzesArea.error} />}
            {pendingReady && pending.length === 0 && (
              <EmptyState compact icon={ClipboardList} title="Bạn đã hoàn thành hết bài" description="Bài mới sẽ hiện ở đây khi gia sư giao." />
            )}
            {pendingReady && pending.length > 0 && (
              <div className="space-y-4">
                {doing.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Đang làm dở</p>
                    <ul className="space-y-2">{doing.slice(0, 3).map((quiz) => <TaskRow key={quiz.id} quiz={quiz} />)}</ul>
                  </div>
                )}
                {todo.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Chưa làm</p>
                    <ul className="space-y-2">{todo.slice(0, 4).map((quiz) => <TaskRow key={quiz.id} quiz={quiz} />)}</ul>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <WeekCard
            weekStart={schedule.data?.weekStart}
            items={weekItems}
            loading={schedule.loading}
            error={schedule.error}
            onRetry={schedule.retry}
          />

          {/* Ôn tập hôm nay */}
          <section className={panel}>
            <StudentSectionHeader icon={Layers} title="Ôn tập hôm nay" />
            {reviews.loading && <SkeletonRows rows={1} className="h-14" />}
            {!reviews.loading && reviews.error && <ErrorBox message={reviews.error} onRetry={reviews.retry} />}
            {!reviews.loading && !reviews.error && (
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/40">
                  <Layers size={18} className="text-violet-600 dark:text-violet-400" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  {dueReviews > 0 ? (
                    <>
                      <p className="text-sm text-slate-900 dark:text-white">
                        <span className="font-mono text-2xl font-bold tabular-nums">{dueReviews}</span>{" "}
                        <span className="text-xs text-slate-500 dark:text-slate-400">thẻ cần ôn</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {reviewedToday > 0 ? `Hôm nay đã ôn ${reviewedToday} thẻ` : "Hôm nay bạn chưa ôn thẻ nào"}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-slate-900 dark:text-white">Không có thẻ nào cần ôn lúc này.</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {reviewedToday > 0 ? `Hôm nay đã ôn ${reviewedToday} thẻ` : "Chưa có thẻ ôn tập nào"}
                        {nextReview && ` · Thẻ kế tiếp: ${nextReview.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}`}
                      </p>
                    </>
                  )}
                </div>
                {dueReviews > 0 && (
                  <Button as={Link} to="/student/exercises/review" size="sm">Bắt đầu ôn</Button>
                )}
              </div>
            )}
          </section>

          <EloTrendCard
            elo={typeof eloValue === "number" ? eloValue : null}
            lastChange={eloChange}
            history={Array.isArray(eloHistory.data) ? eloHistory.data : []}
            loading={dash.loading}
            error={elo.error}
          />
        </div>
      </div>
    </div>
  );
}
