import clsx from "clsx";
import { Flame } from "lucide-react";
import { useCountUp } from "../../../hooks/useCountUp";
import { getEloRank } from "../../../lib/eloModel";
import { formatEloChange } from "../../../lib/studentModel";
import { EloEmblem } from "./EloParts";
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
 * Khối Elo gọn sau một câu: huy hiệu hạng, điểm chạy từ trước sang sau, chip thay đổi và thanh tiến độ.
 * `fresh` là câu vừa trả lời (điểm chạy lên/xuống); xem lại câu cũ thì hiện tĩnh.
 */
export default function EloAnswerReward({ feedback, fresh = false }) {
  const { eloBefore, eloAfter, eloChange } = feedback;
  const shown = useCountUp(fresh ? eloBefore : eloAfter, eloAfter);
  // Hạng và thanh tiến độ đi theo con số đang chạy nên tự đổi huy hiệu khi vượt mốc.
  const rank = getEloRank(shown);
  const style = TIER_STYLES[rank.tier.key];
  const gained = eloChange > 0;

  return (
    <div className="grid content-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-center gap-3">
        <EloEmblem key={rank.tier.key} tierKey={rank.tier.key} size="sm" className={fresh ? "elo-pop" : undefined} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className={clsx("text-[11px] font-semibold uppercase tracking-wider", style.text)}>{rank.tier.name}</p>
          <p className="flex items-baseline gap-2">
            <span className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">{shown}</span>
            <span
              className={clsx(
                "rounded-full px-2 py-0.5 font-mono text-xs font-semibold",
                fresh && "elo-pop",
                gained
                  ? "bg-emerald-600 text-white dark:bg-emerald-500"
                  : "border border-rose-200 bg-white text-rose-700 dark:border-rose-800/40 dark:bg-slate-900 dark:text-rose-400",
              )}
            >
              {formatEloChange(eloChange)}
            </span>
          </p>
        </div>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rank.progress}
        aria-label="Tiến độ lên hạng kế tiếp"
      >
        <div className={clsx("h-full rounded-full transition-[width] duration-500", style.solid)} style={{ width: `${rank.progress}%` }} />
      </div>
      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
        {rank.next ? `${rank.pointsToNext} nữa lên ${rank.next.name}` : "Hạng cao nhất"}
      </p>
    </div>
  );
}
