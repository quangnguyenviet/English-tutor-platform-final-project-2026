import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Badge from "../../components/ui/Badge";
import PageHeader from "../../components/ui/PageHeader";
import { ChildPills, SessionItem, Stat, useSelectedChild } from "./lessonLogShared";

const PAGE_SIZE = 6;

/** Toàn bộ nhật ký buổi học của con (dữ liệu mẫu), buổi mới nhất ở trên; bấm một buổi để xem chi tiết. */
export default function ParentLessonLog() {
  const { children, child, select, query } = useSelectedChild();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const sessions = child.sessions;
  const unfinishedTasks = sessions.flatMap((s) => s.tasks).filter((t) => t.tone === "amber").length;
  const missedOrMakeup = sessions.filter((s) => s.status.label !== "Hoàn thành").length;

  return (
    <div className="mx-auto min-h-[60dvh] max-w-5xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <Link to={`/parent/progress${query}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft size={15} /> Tiến độ của con
      </Link>
      <PageHeader className="!mb-0" eyebrow="Phụ huynh" title="Nhật ký buổi học"
        description="Toàn bộ buổi học, nhận xét của gia sư và bài tập của con."
        actions={<Badge tone="slate" bordered>{sessions.length} buổi</Badge>} />

      <ChildPills children={children} child={child} onSelect={(id) => { select(id); setVisibleCount(PAGE_SIZE); }} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Tổng số buổi" value={sessions.length} />
        <Stat label="Bài tập chưa hoàn thành" value={unfinishedTasks} />
        <Stat label="Buổi vắng / học bù" value={missedOrMakeup} />
      </div>

      <ol className="space-y-3">
        {sessions.slice(0, visibleCount).map((session, index) => (
          <SessionItem key={`${child.id}-${session.number}`} session={session} open={index === 0} />
        ))}
      </ol>
      {visibleCount < sessions.length && (
        <div className="text-center">
          <button type="button" onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="cursor-pointer rounded-[10px] border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.98]">
            Xem các buổi cũ hơn
          </button>
        </div>
      )}
    </div>
  );
}
