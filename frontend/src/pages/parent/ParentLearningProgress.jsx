import { Link } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import { progressStats, quizScore, weeklyScores } from "../../lib/parentProgressModel";
import { formatDate, formatTimeRange, ProgressFilters, ProgressState, Stat, useChildProgress } from "./lessonLogShared";

const QUIZ_LIMIT = 5;

function quizBadge(quiz) {
  const score = quizScore(quiz);
  if (score !== null) return { tone: "emerald", label: `${score.toFixed(1)}/10` };
  if (quiz.completedAt) return { tone: "blue", label: "Đã nộp" };
  if (!quiz.deadline) return { tone: "amber", label: "Chưa làm" };
  return new Date(quiz.deadline) < new Date()
    ? { tone: "rose", label: "Quá hạn" }
    : { tone: "amber", label: `Hạn ${formatDate(quiz.deadline).slice(0, 5)}` };
}

/** Tiến độ của con: số liệu nhanh, điểm kiểm tra theo tuần, buổi học gần nhất và bài kiểm tra. */
export default function ParentLearningProgress() {
  const progress = useChildProgress();
  const { data, query } = progress;

  return (
    <div className="mx-auto min-h-[60dvh] max-w-7xl 2xl:max-w-[1440px] space-y-6 px-4 py-6 lg:px-8 2xl:px-12 lg:py-8">
      <PageHeader className="!mb-0" title="Tiến độ của con" />
      <ProgressState list={progress.children} error={progress.error} />
      {data && (
        <>
          <ProgressFilters {...progress} />
          <ProgressBody data={data} query={query} />
        </>
      )}
    </div>
  );
}

function ProgressBody({ data, query }) {
  const stats = progressStats(data);
  const scores = weeklyScores(data.quizzes);
  const today = new Date().toLocaleDateString("sv-SE");
  const heldSessions = data.sessions.filter((s) => s.date.slice(0, 10) <= today);
  const latest = heldSessions[0];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Buổi đã học" value={heldSessions.length} />
        <Stat label="Bài kiểm tra đã làm" value={stats.completionRate === null ? "–" : `${stats.completionRate}%`} />
        <Stat label="Điểm trung bình" value={stats.averageScore === null ? "–" : stats.averageScore.toFixed(1)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="text-base font-semibold text-foreground">Điểm theo tuần</h2>
          {scores.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Chưa có bài kiểm tra nào được nộp.</p>
          ) : (
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scores} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 10]} ticks={[0, 2.5, 5, 7.5, 10]} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => [value, "Điểm"]} labelFormatter={(week) => `Tuần ${week}`}
                    contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
                  <Line type="monotone" dataKey="score" stroke="#3B82F6" strokeWidth={3} dot={{ r: 4, fill: "#3B82F6", strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="text-base font-semibold text-foreground">Buổi học gần nhất</h2>
          {!latest ? (
            <p className="mt-3 text-sm text-muted-foreground">Chưa có buổi học nào được ghi nhận.</p>
          ) : (
            <>
              <div className="mt-3 text-sm">
                <p className="font-semibold text-foreground">Buổi {latest.number} · {formatDate(latest.date)}</p>
                <p className="text-xs text-muted-foreground">{latest.className} · {formatTimeRange(latest)} · {latest.tutorName}</p>
              </div>
              <div className="mt-4 border-t border-border pt-3 text-sm">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Nội dung đã học</p>
                <p className="mt-1 whitespace-pre-line text-foreground">{latest.knowledge || "Gia sư chưa ghi nội dung."}</p>
              </div>
              <div className="mt-3 border-t border-border pt-3 text-sm">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Bài tập về nhà</p>
                <p className="mt-1 whitespace-pre-line text-foreground">{latest.homework || "Không có bài tập."}</p>
              </div>
              <Link to={`/parent/progress/log${query}`}
                className="mt-4 inline-flex cursor-pointer rounded-[10px] border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.98]">
                Xem toàn bộ nhật ký buổi học
              </Link>
            </>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="text-base font-semibold text-foreground">Bài kiểm tra gần đây</h2>
        {data.quizzes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Gia sư chưa giao bài kiểm tra nào.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {data.quizzes.slice(0, QUIZ_LIMIT).map((quiz) => {
              const badge = quizBadge(quiz);
              return (
                <li key={quiz.id} className="flex items-center gap-3 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{quiz.title || "Bài kiểm tra"}</p>
                    <p className="truncate text-xs text-muted-foreground">{quiz.className}</p>
                  </div>
                  <Badge tone={badge.tone} bordered>{badge.label}</Badge>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
