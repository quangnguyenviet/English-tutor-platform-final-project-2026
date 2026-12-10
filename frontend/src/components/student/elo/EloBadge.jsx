import clsx from "clsx";
import { TIER_STYLES } from "./tierStyles";

const SHIELD = "M50 4 L90 16 L90 62 Q90 88 50 108 Q10 88 10 62 L10 16 Z";
const INNER = "M50 11 L83 21 L83 61 Q83 82 50 99 Q17 82 17 61 L17 21 Z";
const WING = "M12 30 L-10 12 L-5 34 L-12 40 L-3 54 L12 50 Z";

/** Họa tiết giữa khiên của từng hạng; tô trắng, viền theo màu hạng. */
function Motif({ tierKey }) {
  const sword = (
    <>
      <path d="M50 22 L56 34 L56 68 L50 76 L44 68 L44 34 Z" />
      <rect x="33" y="64" width="34" height="7" rx="3.5" />
      <rect x="46.5" y="70" width="7" height="14" rx="2" />
      <circle cx="50" cy="87" r="4" />
    </>
  );
  switch (tierKey) {
    case "bronze":
      return <path d="M50 26 L60 40 L60 68 L50 84 L40 68 L40 40 Z" />;
    case "silver":
      return sword;
    case "gold":
      return (
        <>
          <path d="M44 28 H56 V44 H70 V56 H56 V84 H44 V56 H30 V44 H44 Z" />
          <circle cx="50" cy="50" r="4" className="fill-current" />
        </>
      );
    case "platinum":
      return sword;
    case "diamond":
      return (
        <>
          <path d="M32 44 L41 30 H59 L68 44 L50 82 Z" />
          <path d="M32 44 H68 M41 30 L50 44 L59 30 M50 44 V82 M41 44 L50 82 M59 44 L50 82" fill="none" className="stroke-current" strokeWidth="1.6" strokeLinejoin="round" />
        </>
      );
    default:
      return (
        <>
          <path d="M31 66 L29 38 L41 51 L50 32 L59 51 L71 38 L69 66 Z" />
          <rect x="31" y="66" width="38" height="8" rx="3" />
          <circle cx="50" cy="55" r="4.5" className="fill-current" />
        </>
      );
  }
}

/**
 * Huy hiệu khiên của một hạng Elo, vẽ bằng SVG: gradient theo bảng màu hạng,
 * hạng từ Bạch Kim trở lên có thêm cánh. Kích thước theo chiều rộng (`width`, px).
 */
export default function EloBadge({ tierKey, width = 80, className }) {
  const style = TIER_STYLES[tierKey];
  const winged = tierKey === "platinum" || tierKey === "diamond" || tierKey === "master";
  const gid = `eloBadge-${tierKey}`;

  return (
    <svg
      aria-hidden="true"
      viewBox="-14 0 128 112"
      width={width}
      height={(width * 112) / 128}
      className={clsx("shrink-0 overflow-visible", className)}
    >
      <defs>
        <linearGradient id={gid} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={style.from} />
          <stop offset="1" stopColor={style.to} />
        </linearGradient>
      </defs>
      {winged && (
        <g fill={style.to} stroke={style.edge} strokeWidth="2" strokeLinejoin="round">
          <path d={WING} />
          <path d={WING} transform="translate(100 0) scale(-1 1)" />
        </g>
      )}
      <path d={SHIELD} fill={style.edge} />
      <path d={INNER} fill={`url(#${gid})`} stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
      <g fill="#fff" fillOpacity="0.95" stroke={style.edge} strokeWidth="2" strokeLinejoin="round" style={{ color: style.edge }}>
        <Motif tierKey={tierKey} />
      </g>
    </svg>
  );
}
