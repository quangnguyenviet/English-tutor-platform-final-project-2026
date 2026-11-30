import clsx from "clsx";
import { Flame, TrendingDown, TrendingUp } from "lucide-react";
import { useCountUp } from "../../../hooks/useCountUp";
import { answerCheer, getEloRank } from "../../../lib/eloModel";
import { formatEloChange } from "../../../lib/studentModel";
import { EloEmblem, EloProgress } from "./EloParts";
import { TIER_STYLES } from "./tierStyles";

/** Nhãn chuỗi câu đúng liên tiếp; chỉ hiện từ 2 câu. */
export function EloStreakChip({ streak }) {
  if (streak < 2) return null;
  return (
    <span key={streak} className="elo-pop inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400">
      <Flame size={14} className="fill-current" /> Chuỗi {streak}
    </span>
  );
}

/**
 * Phần thưởng Elo sau một câu. `fresh` là câu vừa trả lời: điểm chạy từ trước sang sau kèm lời cổ vũ;
 * xem lại câu cũ thì hiện tĩnh.
 */
export default function EloAnswerReward({ feedback, fresh = false, streak = 0 }) {
  const { eloBefore, eloAfter, eloChange, isCorrect } = feedback;
  const shown = useCountUp(fresh ? eloBefore : eloAfter, eloAfter);
  // Hạng và thanh tiến độ đi theo con số đang chạy nên tự đổi màu khi vượt mốc.
  const rank = getEloRank(shown);
  const gained = eloChange > 0;

  return (
    <div className={clsx("rounded-2xl border p-3.5", TIER_STYLES[rank.tier.key].panel)}>
      <div className="flex items-center gap-3">
        <EloEmblem tierKey={rank.tier.key} size="sm" />
        <div className="min-w-0 flex-1">
          <p className={clsx("text-xs font-bold uppercase tracking-wider", TIER_STYLES[rank.tier.key].text)}>Hạng {rank.tier.name}</p>
          <p className="flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold leading-tight tabular-nums text-slate-900 dark:text-white">{shown}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">ELO</span>
          </p>
        </div>
        <span className={clsx("inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 font-mono text-lg font-bold",
          fresh && "elo-pop",
          gained
            ? "bg-emerald-600 text-white dark:bg-emerald-500"
            : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200")}>
          {eloChange < 0 ? <TrendingDown size={17} /> : <TrendingUp size={17} />}
          {formatEloChange(eloChange)}
        </span>
      </div>
      <EloProgress rank={rank} className="mt-3" />
      {fresh && (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200" aria-live="polite">
          {answerCheer(isCorrect, streak)}
          <EloStreakChip streak={streak} />
        </p>
      )}
    </div>
  );
}
