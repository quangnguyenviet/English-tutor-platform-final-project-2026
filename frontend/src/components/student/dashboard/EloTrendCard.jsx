import { Link } from "react-router-dom";
import { TrendingUp } from "lucide-react";
import Badge from "../../ui/Badge";
import StudentSectionHeader from "../StudentSectionHeader";
import { ErrorBox, SkeletonRows } from "../AsyncBlock";
import { getEloRank } from "../../../lib/eloModel";
import { eloChangeTone, formatEloChange } from "../../../lib/studentModel";

const W = 140;
const H = 48;

/** Đường xu hướng Elo theo tuần; ít hơn 2 điểm thì không vẽ. */
function Sparkline({ points }) {
  if (points.length < 2) return null;
  const values = points.map((point) => point.elo);
  const min = Math.min(...values);
  const span = Math.max(1, Math.max(...values) - min);
  const coords = values
    .map((value, index) => `${2 + (index * (W - 4)) / (values.length - 1)},${H - 4 - ((value - min) / span) * (H - 8)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-12 w-36 shrink-0" role="img" aria-label="Xu hướng Elo theo tuần">
      <polyline
        points={coords}
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-sky-500 dark:stroke-[#00BFFF]"
      />
    </svg>
  );
}

export default function EloTrendCard({ elo, lastChange, history, loading, error }) {
  const rank = typeof elo === "number" ? getEloRank(elo) : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <StudentSectionHeader icon={TrendingUp} title="Elo & tiến bộ" to="/student/progress" linkLabel="Chi tiết" />
      {loading && <SkeletonRows rows={1} className="h-16" />}
      {!loading && error && <ErrorBox message={error} />}
      {!loading && !error && rank && (
        <>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-3xl font-semibold leading-none tabular-nums text-slate-900 dark:text-white">
                {rank.elo.toLocaleString("vi-VN")}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone="violet" size="xs" bordered>Hạng {rank.tier.name}</Badge>
                {lastChange != null && (
                  <Badge tone={eloChangeTone(lastChange)} size="xs" bordered>{formatEloChange(lastChange)}</Badge>
                )}
              </div>
            </div>
            <Sparkline points={history || []} />
          </div>
          {rank.next && (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Còn <span className="font-mono font-semibold">{rank.pointsToNext}</span> điểm để lên hạng {rank.next.name}.
            </p>
          )}
          {(history || []).length >= 2 && (
            <p className="mt-1 text-right text-[11px] text-slate-400">{history.length} tuần gần nhất</p>
          )}
        </>
      )}
      {!loading && !error && !rank && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Hoàn thành bài kiểm tra đầu tiên để có Elo. <Link to="/student/exercises" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">Làm bài ngay</Link>
        </p>
      )}
    </section>
  );
}
