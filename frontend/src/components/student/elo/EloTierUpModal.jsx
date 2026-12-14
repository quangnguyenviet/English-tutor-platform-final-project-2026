import { useEffect, useState } from "react";
import clsx from "clsx";
import Button from "../../ui/Button";
import { getEloRank } from "../../../lib/eloModel";
import { EloBurst, EloEmblem, EloProgress } from "./EloParts";
import { TIER_STYLES } from "./tierStyles";

/** Màn ăn mừng khi lên hạng; chờ `delay` mili giây để hiệu ứng cộng điểm chạy xong trước. */
export default function EloTierUpModal({ elo, onClose, delay = 1100 }) {
  const [visible, setVisible] = useState(false);
  const rank = getEloRank(elo);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  useEffect(() => {
    if (!visible) return undefined;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div className="fade-in fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm"
      role="dialog" aria-modal="true" aria-labelledby="elo-tier-up-title">
      <div className="elo-pop w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-700 dark:bg-[#111C31]">
        <div className="relative mx-auto w-fit py-3">
          <EloBurst count={22} distance={120} />
          <EloEmblem tierKey={rank.tier.key} size="lg" className="elo-pop" />
        </div>
        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Thăng hạng</p>
        <h2 id="elo-tier-up-title" className={clsx("mt-1 text-2xl font-bold", TIER_STYLES[rank.tier.key].text)}>
          Bạn đã lên hạng {rank.tier.name}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Điểm hiện tại: <b className="font-mono">{rank.elo} ELO</b>
        </p>
        <EloProgress rank={rank} className="mt-4 text-left" />
        <Button className="mt-5 w-full cursor-pointer" onClick={onClose} autoFocus>Tiếp tục chinh phục</Button>
      </div>
    </div>
  );
}
