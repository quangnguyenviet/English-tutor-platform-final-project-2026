import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Badge from "../../components/ui/Badge";
import PageHeader from "../../components/ui/PageHeader";
import { progressStats } from "../../lib/parentProgressModel";
import { ProgressFilters, ProgressState, SessionItem, Stat, useChildProgress } from "./lessonLogShared";

const PAGE_SIZE = 6;

/** Toàn bộ nhật ký buổi học của con buổi mới nhất ở trên; bấm một buổi để xem chi tiết. */
export default function ParentLessonLog() {
  const progress = useChildProgress();
  const { data, query, classId, setFilter } = progress;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const sessions = data?.sessions || [];
  const today = new Date().toLocaleDateString("sv-SE");
  const firstHeld = sessions.findIndex((s) => s.date.slice(0, 10) <= today);
  const thisMonth = new Date().toLocaleDateString("sv-SE").slice(0, 7);
  const inThisMonth = sessions.filter((s) => s.date.startsWith(thisMonth)).length;

  return (
    <div className="mx-auto min-h-[60dvh] max-w-5xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <Link to={`/parent/progress${query}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft size={15} /> Tiến độ của con
      </Link>
      <PageHeader className="!mb-0" title="Nhật ký buổi học"
        actions={data && <Badge tone="slate" bordered>{sessions.length} buổi</Badge>} />

      <ProgressState list={progress.children} error={progress.error} />
      {data && (
        <>
          <ProgressFilters {...progress} classId={classId}
            setFilter={(key, value) => { setFilter(key, value); setVisibleCount(PAGE_SIZE); }} />

          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Tổng số buổi" value={sessions.length} />
            <Stat label="Buổi trong tháng này" value={inThisMonth} />
            <Stat label="Bài kiểm tra chưa làm" value={progressStats(data).pendingCount} />
          </div>
          {sessions.length === 0 && <p className="text-sm text-muted-foreground">Chưa có buổi học nào được ghi nhận.</p>}
        </>
      )}

      <ol className="space-y-3">
        {sessions.slice(0, visibleCount).map((session, index) => (
          <SessionItem key={session.id} session={session} open={index === Math.max(firstHeld, 0)} />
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
