import clsx from "clsx";
import { Flame } from "lucide-react";
import { useCountUp } from "../../../hooks/useCountUp";
import { getEloRank } from "../../../lib/eloModel";
import { formatEloChange } from "../../../lib/studentModel";
import { EloEmblem, EloProgress } from "./EloParts";
import { TIER_STYLES } from "./tierStyles";

/**
 * Bảng hạng ở màn tổng kết. `fromElo` là điểm đầu lượt làm vừa xong (null khi mở lại bài cũ,
 * lúc đó chỉ hiện điểm hiện tại, không chạy số).
 */
export default function EloResultPanel({ currentElo, fromElo, bestStreak = 0 }) {
  const target = Math.round(currentElo);
  const start = fromElo == null ? target : Math.round(fromElo);
  const shown = useCountUp(start, target, 1600);
  const rank = getEloRank(shown);
  const sessionChange = target - start;

  return (
    <div className={clsx("rounded-2xl border p-4 text-left", TIER_STYLES[rank.tier.key].panel)}>
      <div className="flex items-center gap-4">
        <EloEmblem key={rank.tier.key} tierKey={rank.tier.key} size="md" className="elo-pop" />
        <div className="min-w-0 flex-1">
          <p className={clsx("text-sm font-bold uppercase tracking-wider", TIER_STYLES[rank.tier.key].text)}>Hạng {rank.tier.name}</p>
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="font-mono text-3xl font-bold leading-tight tabular-nums text-slate-900 dark:text-white">{shown}</span>
            <span className="text-sm text-slate-500 dark:text-slate-400">ELO</span>
            {sessionChange !== 0 && (
              <span className={clsx("elo-pop font-mono text-sm font-bold",
                sessionChange > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400")}>
                {formatEloChange(sessionChange)} lượt này
              </span>
            )}
          </p>
        </div>
      </div>
      <EloProgress rank={rank} className="mt-3" />
      {bestStreak >= 2 && (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-amber-700 dark:text-amber-400">
          <Flame size={15} className="fill-current" /> Chuỗi đúng dài nhất: {bestStreak} câu
        </p>
      )}
    </div>
  );
}
