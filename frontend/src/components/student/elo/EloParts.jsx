import clsx from "clsx";
import { Lock } from "lucide-react";
import { TIER_STYLES } from "./tierStyles";

const emblemSizes = {
  sm: { box: "h-10 w-10", icon: 17 },
  md: { box: "h-16 w-16", icon: 28 },
  lg: { box: "h-28 w-28", icon: 52 },
};

/** Huy hiệu lục giác của một hạng; `locked` dùng cho hạng chưa đạt. */
export function EloEmblem({ tierKey, size = "md", locked = false, className }) {
  const style = TIER_STYLES[tierKey];
  const Icon = locked ? Lock : style.icon;
  const { box, icon } = emblemSizes[size];

  return (
    <span aria-hidden="true"
      className={clsx("elo-hexagon relative flex shrink-0 items-center justify-center", box,
        locked ? "bg-slate-200 dark:bg-slate-700" : style.solid, className)}>
      <span className={clsx("elo-hexagon absolute inset-[3px] flex items-center justify-center",
        locked ? "bg-slate-50 text-slate-400 dark:bg-[#151d33] dark:text-slate-500" : style.face)}>
        <Icon size={icon} strokeWidth={1.75} />
      </span>
      {!locked && size !== "sm" && (
        <span className="elo-hexagon absolute inset-0 overflow-hidden">
          <span className="elo-shine absolute inset-y-0 left-0 w-1/4 bg-white/50" />
        </span>
      )}
    </span>
  );
}

/** Thanh tiến độ tới hạng kế tiếp, tô theo màu hạng hiện tại. */
export function EloProgress({ rank, className }) {
  const style = TIER_STYLES[rank.tier.key];
  return (
    <div className={className}>
      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800"
        role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={rank.progress}
        aria-label="Tiến độ lên hạng kế tiếp">
        <div className={clsx("h-full rounded-full", style.solid)} style={{ width: `${rank.progress}%` }} />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {rank.next
            ? <>Còn <b className="font-mono text-slate-900 dark:text-white">{rank.pointsToNext}</b> điểm để lên hạng <b className={TIER_STYLES[rank.next.key].text}>{rank.next.name}</b></>
            : "Bạn đang ở hạng cao nhất"}
        </span>
        {rank.next && <span className="shrink-0 font-mono">{rank.next.min}</span>}
      </div>
    </div>
  );
}

const particleColors = ["bg-emerald-500", "bg-amber-400", "bg-blue-500", "bg-teal-400"];

/** Chùm hạt bung ra một lần quanh tâm của phần tử cha (cha cần `relative`). */
export function EloBurst({ count = 14, distance = 44 }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-10">
      {Array.from({ length: count }, (_, i) => (
        <span key={i}
          className={clsx("elo-burst absolute -ml-1 -mt-1 h-2 w-2 rounded-full", particleColors[i % particleColors.length])}
          style={{ "--angle": `${(360 / count) * i}deg`, "--distance": `${i % 2 ? distance : distance * 0.65}px` }} />
      ))}
    </span>
  );
}
