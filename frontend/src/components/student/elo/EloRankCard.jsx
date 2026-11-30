import { Link } from "react-router-dom";
import clsx from "clsx";
import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import Badge from "../../ui/Badge";
import { useCountUp } from "../../../hooks/useCountUp";
import { ELO_TIERS, getEloRank } from "../../../lib/eloModel";
import { eloChangeTone, formatEloChange } from "../../../lib/studentModel";
import { EloEmblem, EloProgress } from "./EloParts";
import { TIER_STYLES } from "./tierStyles";

/**
 * Thẻ hạng Elo của học sinh. `showLadder` hiện toàn bộ lộ trình hạng,
 * `to` thêm liên kết sang trang xem lộ trình.
 */
export default function EloRankCard({ elo, lastChange, showLadder = false, to }) {
  const rank = getEloRank(elo);
  // Điểm và thanh tiến độ cùng chạy từ mốc đầu hạng lên điểm hiện tại.
  const shown = useCountUp(rank.tier.min || Math.max(0, rank.elo - 200), rank.elo, 1100);
  const style = TIER_STYLES[rank.tier.key];

  return (
    <section aria-label="Hạng Elo" className={clsx("fade-slide-in rounded-2xl border p-4 sm:p-5", style.panel)}>
      <div className="flex items-center gap-4 sm:gap-5">
        <EloEmblem tierKey={rank.tier.key} size="md" className="elo-pop" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className={clsx("text-sm font-bold uppercase tracking-wider", style.text)}>Hạng {rank.tier.name}</p>
            {lastChange != null && (
              <Badge tone={eloChangeTone(lastChange)} size="xs">
                {lastChange < 0 ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                Câu gần nhất {formatEloChange(lastChange)}
              </Badge>
            )}
          </div>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono text-4xl font-bold leading-none tabular-nums text-slate-900 dark:text-white">{shown}</span>
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">ELO</span>
          </p>
        </div>
        {to && (
          <Link to={to} className="hidden shrink-0 cursor-pointer items-center gap-1 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400 sm:flex">
            Xem lộ trình hạng <ArrowRight size={15} />
          </Link>
        )}
      </div>

      <EloProgress rank={{ ...rank, progress: getEloRank(shown).progress }} className="mt-4" />

      {showLadder && (
        <ol className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200 pt-4 dark:border-slate-800 sm:grid-cols-6">
          {ELO_TIERS.map((tier, index) => {
            const current = index === rank.index;
            return (
              <li key={tier.key} aria-current={current ? "step" : undefined}
                className={clsx("flex flex-col items-center gap-1 rounded-xl border p-2 text-center",
                  current ? "border-slate-300 bg-white shadow-sm dark:border-slate-600 dark:bg-slate-900" : "border-transparent")}>
                <EloEmblem tierKey={tier.key} size="sm" locked={index > rank.index} />
                <span className={clsx("text-xs font-semibold", index > rank.index ? "text-slate-400 dark:text-slate-500" : TIER_STYLES[tier.key].text)}>{tier.name}</span>
                <span className="text-xs tabular-nums text-slate-400 dark:text-slate-500">{current ? "Hiện tại" : `${tier.min}+`}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
