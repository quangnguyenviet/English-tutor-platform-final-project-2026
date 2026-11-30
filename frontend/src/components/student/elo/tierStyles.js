import { Award, Crown, Gem, Medal, Shield, Star } from "lucide-react";

/** Màu và biểu tượng của từng hạng Elo (khóa trùng với `ELO_TIERS`). */
export const TIER_STYLES = {
  bronze: {
    icon: Shield,
    solid: "bg-orange-700 dark:bg-orange-500",
    face: "bg-orange-100 text-orange-800 dark:bg-[#2a1c12] dark:text-orange-300",
    text: "text-orange-800 dark:text-orange-300",
    panel: "border-orange-200 bg-orange-50/60 dark:border-orange-800/40 dark:bg-orange-950/20",
  },
  silver: {
    icon: Medal,
    solid: "bg-slate-500 dark:bg-slate-300",
    face: "bg-slate-100 text-slate-700 dark:bg-[#1d2738] dark:text-slate-200",
    text: "text-slate-700 dark:text-slate-200",
    panel: "border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800/40",
  },
  gold: {
    icon: Award,
    solid: "bg-amber-500 dark:bg-amber-400",
    face: "bg-amber-100 text-amber-700 dark:bg-[#2b230f] dark:text-amber-300",
    text: "text-amber-700 dark:text-amber-300",
    panel: "border-amber-200 bg-amber-50/70 dark:border-amber-800/40 dark:bg-amber-950/20",
  },
  platinum: {
    icon: Star,
    solid: "bg-teal-500 dark:bg-teal-400",
    face: "bg-teal-100 text-teal-700 dark:bg-[#0f2a2a] dark:text-teal-300",
    text: "text-teal-700 dark:text-teal-300",
    panel: "border-teal-200 bg-teal-50/70 dark:border-teal-800/40 dark:bg-teal-950/20",
  },
  diamond: {
    icon: Gem,
    solid: "bg-blue-600 dark:bg-blue-400",
    face: "bg-blue-100 text-blue-700 dark:bg-[#10223f] dark:text-blue-300",
    text: "text-blue-700 dark:text-blue-300",
    panel: "border-blue-200 bg-blue-50/70 dark:border-blue-800/40 dark:bg-blue-950/20",
  },
  master: {
    icon: Crown,
    solid: "bg-violet-600 dark:bg-violet-400",
    face: "bg-violet-100 text-violet-700 dark:bg-[#221a3d] dark:text-violet-300",
    text: "text-violet-700 dark:text-violet-300",
    panel: "border-violet-200 bg-violet-50/70 dark:border-violet-800/40 dark:bg-violet-950/20",
  },
};
