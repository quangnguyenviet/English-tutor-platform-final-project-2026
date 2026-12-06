import { Link } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import { ChildPills, Stat, TaskList, useSelectedChild } from "./lessonLogShared";

/** Tiến độ của con (dữ liệu mẫu): số liệu nhanh, điểm theo tuần và buổi học gần nhất. */
export default function ParentLearningProgress() {
  const { children, child, select, query } = useSelectedChild();
  const latest = child.sessions[0];

  return (
    <div className="mx-auto min-h-[60dvh] max-w-7xl 2xl:max-w-[1440px] space-y-6 px-4 py-6 lg:px-8 2xl:px-12 lg:py-8">
      <PageHeader className="!mb-0" eyebrow="Phụ huynh" title="Tiến độ của con" description="Kết quả học tập theo tuần." />

      <ChildPills children={children} child={child} onSelect={select} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Buổi đã học" value={child.sessions.length} />
        <Stat label="Bài tập hoàn thành" value={`${child.stats.completedHomeworkRate}%`} />
        <Stat label="Điểm trung bình" value={child.stats.averageScore.toFixed(1)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="text-base font-semibold text-foreground">Điểm theo tuần</h2>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={child.weeklyScores} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 10]} ticks={[0, 2.5, 5, 7.5, 10]} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => [value, "Điểm"]}
                  contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
                <Line type="monotone" dataKey="score" stroke="#3B82F6" strokeWidth={3} dot={{ r: 4, fill: "#3B82F6", strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="text-base font-semibold text-foreground">Buổi học gần nhất</h2>
          <div className="mt-3 flex items-start justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="font-semibold text-foreground">Buổi {latest.number} · {latest.date}</p>
              <p className="text-xs text-muted-foreground">{latest.topic}</p>
            </div>
            <Badge tone={latest.status.tone} bordered>{latest.status.label}</Badge>
          </div>
          <div className="mt-4 border-t border-border pt-3 text-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Lời nhắc của gia sư</p>
            <p className="mt-1 text-foreground">{latest.reminder || "Chưa có lời nhắc."}</p>
          </div>
          <div className="mt-3 border-t border-border pt-3 text-sm">
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Bài tập cần hoàn thiện</p>
            <TaskList tasks={latest.tasks} />
          </div>
          <Link to={`/parent/progress/log${query}`}
            className="mt-4 inline-flex cursor-pointer rounded-[10px] border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.98]">
            Xem toàn bộ nhật ký buổi học
          </Link>
        </Card>
      </div>
    </div>
  );
}
