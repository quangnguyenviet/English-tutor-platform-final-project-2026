import clsx from "clsx";
import { TIER_STYLES } from "./tierStyles";
import EloBadge from "./EloBadge";

const emblemWidths = { sm: 44, md: 72, lg: 124 };

/** Huy hiệu khiên của một hạng; `locked` dùng cho hạng chưa đạt (xám, mờ). */
export function EloEmblem({ tierKey, size = "md", locked = false, className }) {
  return (
    <EloBadge
      tierKey={tierKey}
      width={emblemWidths[size]}
      className={clsx(locked && "opacity-40 grayscale", className)}
    />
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
