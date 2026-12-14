import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { ArrowRight, Crown } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  apiGetRecentResults,
  apiGetEloLeaderboard,
  apiGetMyDashboard,
  apiGetMyQuizzes,
  apiGetMySessions,
} from "../../lib/studentApi";
import { formatEloChange, quizWorkState } from "../../lib/studentModel";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import EloRankCard from "../../components/student/elo/EloRankCard";
import EloBadge from "../../components/student/elo/EloBadge";
import { TIER_STYLES } from "../../components/student/elo/tierStyles";
import { ELO_TIERS, getEloRank } from "../../lib/eloModel";
import Modal from "../../components/ui/Modal";
import { EmptyState, ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";

const asList = (value) => (Array.isArray(value) ? value : value?.content ?? []);

const initials = (name = "") =>
  name.trim().split(/\s+/).slice(-2).map((word) => word[0]).join("").toUpperCase();

const PODIUM_TEXT = [
  "text-amber-500 dark:text-amber-400",
  "text-slate-400 dark:text-slate-300",
  "text-orange-600 dark:text-orange-400",
];

function StatTile({ label, value }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
    </Card>
  );
}

/** Điểm số một bài: tô màu theo tỷ lệ đúng. */
function scoreTone(percent) {
  if (percent >= 80) return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400";
  if (percent >= 60) return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400";
  return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400";
}

/** Đường Elo qua các bài gần nhất, vẽ bằng SVG thuần. */
function EloSparkline({ points }) {
  const W = 320;
  const H = 92;
  const pad = 8;
  const values = points;
  const lo = Math.min(...values) - 8;
  const hi = Math.max(...values) + 8;
  const coords = values.map((v, i) => [
    pad + (i * (W - 2 * pad)) / (values.length - 1),
    H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad),
  ]);
  const line = coords.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = coords[coords.length - 1];
  const gain = values[values.length - 1] - values[0];

  return (
    <Card className="flex flex-col justify-center">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Elo {points.length - 1} bài gần nhất</span>
        <span
          className={clsx(
            "font-mono font-semibold",
            gain >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
          )}
        >
          {gain > 0 ? `+${gain}` : gain}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-24 w-full" role="img" aria-label="Biểu đồ Elo qua các bài gần nhất">
        <path d={`${line} L${lx} ${H} L${coords[0][0]} ${H}Z`} className="fill-blue-600 opacity-10" />
        <path d={line} className="fill-none stroke-blue-600 dark:stroke-blue-400" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={lx} cy={ly} r="4.5" className="fill-white stroke-blue-600 dark:fill-slate-900 dark:stroke-blue-400" strokeWidth="2.5" />
      </svg>
    </Card>
  );
}

/** Chặng đường hạng Elo: các hạng xếp hàng ngang, mỗi hạng có sao ở trên và tên ở dưới. */
function EloLadderModal({ open, elo, onClose }) {
  const rank = getEloRank(elo);

  return (
    <Modal open={open} onClose={onClose} title="Chặng đường hạng Elo" description="Làm bài đúng để tăng Elo và đi lên các hạng cao hơn." maxWidth="max-w-4xl">
      <div className="p-5">
        <ol className="grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-6">
          {ELO_TIERS.map((tier, index) => {
            const style = TIER_STYLES[tier.key];
            const current = index === rank.index;
            const next = ELO_TIERS[index + 1];
            return (
              <li key={tier.key} aria-current={current ? "step" : undefined} className="flex flex-col items-center text-center">
                <div>
                  <EloBadge tierKey={tier.key} width={88} className={clsx("transition-transform", current && "scale-110 drop-shadow-lg")} />
                </div>
                <p className={clsx("mt-1 text-sm font-bold", style.text)}>{tier.name}</p>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {next ? `${tier.min} – ${next.min - 1}` : `${tier.min}+`}
                </p>
                {current ? (
                  <span className="mt-1.5 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Bạn ở đây · {rank.elo}
                  </span>
                ) : index > rank.index ? (
                  <span className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">Còn {tier.min - rank.elo} điểm</span>
                ) : (
                  <span className="mt-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">Đã đạt</span>
                )}
              </li>
            );
          })}
        </ol>

        {rank.next && (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-blue-500" style={{ width: `${rank.progress}%` }} />
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Còn <b className="font-mono text-slate-900 dark:text-white">{rank.pointsToNext}</b> điểm để lên hạng{" "}
              <b className={TIER_STYLES[rank.next.key].text}>{rank.next.name}</b>
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}

function LeaderboardRow({ entry }) {
  const podium = entry.rank <= 3;
  const rankInfo = getEloRank(entry.elo).tier;
  const tier = { key: rankInfo.key, name: rankInfo.name, text: TIER_STYLES[rankInfo.key].text };
  return (
    <li
      className={clsx(
        "flex items-center gap-3 px-4 py-3 sm:px-5",
        entry.me && "bg-blue-50 dark:bg-blue-950/30"
      )}
    >
      <span className={clsx("flex w-7 shrink-0 justify-center font-mono text-sm font-semibold", podium ? PODIUM_TEXT[entry.rank - 1] : "text-slate-500 dark:text-slate-400")}>
        {podium ? <Crown size={20} strokeWidth={1.75} className="fill-current" /> : entry.rank}
      </span>
      <span
        className={clsx(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
          entry.me
            ? "border-blue-600 bg-blue-600 text-white"
            : "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
        )}
      >
        {initials(entry.name)}
      </span>
      <p className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 dark:text-white">
        {entry.name}
        {entry.me && (
          <span className="ml-2 rounded-full border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-800/40 dark:bg-slate-900 dark:text-blue-400">
            Bạn
          </span>
        )}
      </p>
      <span className="flex shrink-0 items-center gap-2">
        <span className={clsx("hidden items-center gap-1 text-xs font-semibold sm:flex", tier.text)}>
          <EloBadge tierKey={tier.key} width={22} />
          {tier.name}
        </span>
        <span className="w-12 text-right font-mono text-sm font-semibold text-slate-900 dark:text-white">{entry.elo}</span>
      </span>
    </li>
  );
}

function Leaderboard({ data }) {
  const top = data?.top ?? [];
  const me = data?.me;
  const meInTop = me && top.some((entry) => entry.me);

  return (
    <Card padded={false} className="overflow-hidden" aria-label="Bảng xếp hạng Elo">
      <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Bảng xếp hạng Elo</h2>
      </div>
      {top.length > 0 ? (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {top.map((entry) => (
            <LeaderboardRow key={`${entry.rank}-${entry.name}`} entry={entry} />
          ))}
          {me && !meInTop && (
            <>
              <li aria-hidden="true" className="py-1 text-center text-xs tracking-[0.3em] text-slate-400">···</li>
              <LeaderboardRow entry={me} />
            </>
          )}
        </ul>
      ) : (
        <p className="px-5 py-8 text-center text-xs text-slate-400">Chưa có dữ liệu xếp hạng.</p>
      )}
    </Card>
  );
}

export default function StudentProgress() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dashboardData, setDashboardData] = useState(null);
  const [sessionsData, setSessionsData] = useState([]);
  const [quizzesData, setQuizzesData] = useState([]);
  const [recentResults, setRecentResults] = useState([]);
  const [leaderboard, setLeaderboard] = useState(null);
  const [ladderOpen, setLadderOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      apiGetMyDashboard(token),
      apiGetMySessions(token),
      apiGetMyQuizzes(token),
      apiGetRecentResults(token, 8),
      apiGetEloLeaderboard(token),
    ]);
    const [dash, sess, quiz, recent, board] = results;

    if (dash.status === "fulfilled") setDashboardData(dash.value);
    if (sess.status === "fulfilled") setSessionsData(asList(sess.value));
    if (quiz.status === "fulfilled") setQuizzesData(asList(quiz.value));
    if (recent.status === "fulfilled") setRecentResults(asList(recent.value));
    if (board.status === "fulfilled") setLeaderboard(board.value);

    if (results.every((r) => r.status === "rejected")) {
      setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const completedSessions = useMemo(
    () => sessionsData.filter((s) => s.status === "COMPLETED"),
    [sessionsData]
  );
  const completedQuizzes = useMemo(
    () => quizzesData.filter((q) => quizWorkState(q) === "COMPLETED"),
    [quizzesData]
  );
  const completionRate = quizzesData.length
    ? Math.round((completedQuizzes.length / quizzesData.length) * 100)
    : 0;

  const currentElo = dashboardData?.elo?.current ?? null;

  // Chuỗi Elo theo thời gian: điểm trước bài cũ nhất rồi đến Elo sau từng bài.
  const eloSeries = useMemo(() => {
    const ordered = recentResults.filter((r) => r.eloAfter != null).slice().reverse();
    if (!ordered.length) return [];
    return [ordered[0].eloAfter - (ordered[0].eloChange ?? 0), ...ordered.map((r) => r.eloAfter)];
  }, [recentResults]);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        className="mb-0"
        title="Kết quả & Tiến bộ"
        actions={
          <Button as={Link} to="/student/exercises" size="sm">
            Tiếp tục làm bài
            <ArrowRight size={16} />
          </Button>
        }
      />

      {loading && <SkeletonRows rows={4} className="h-24" />}
      {!loading && error && <ErrorBox message={error} onRetry={loadData} />}

      {!loading && !error && (
        <div className="space-y-6">
          {currentElo != null && (
            <div className={clsx("grid gap-4", eloSeries.length > 1 && "lg:grid-cols-[1.1fr_1fr]")}>
              <button
                type="button"
                onClick={() => setLadderOpen(true)}
                aria-label="Xem các mốc hạng Elo"
                className="cursor-pointer rounded-2xl text-left transition-transform hover:-translate-y-0.5 active:scale-[0.995]"
              >
                <EloRankCard elo={currentElo} lastChange={dashboardData.elo.lastChange} />
              </button>
              {eloSeries.length > 1 && <EloSparkline points={eloSeries} />}
            </div>
          )}

          <section aria-label="Chỉ số tiến bộ" className="grid grid-cols-3 gap-3">
            <StatTile label="Bài đã làm" value={completedQuizzes.length} />
            <StatTile label="Tỷ lệ hoàn thành" value={`${completionRate}%`} />
            <StatTile label="Buổi đã học" value={completedSessions.length} />
          </section>

          <div className="grid gap-6 lg:grid-cols-[3fr_2fr] lg:items-start">
            <Leaderboard data={leaderboard} />

            <Card padded={false} className="overflow-hidden" aria-label="Kết quả gần đây">
              <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Kết quả gần đây</h2>
              </div>
              {recentResults.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentResults.slice(0, 5).map((r) => {
                    const percent = r.totalQuestions ? Math.round((r.correctCount / r.totalQuestions) * 100) : 0;
                    return (
                      <Link
                        key={`${r.quizId}-${r.completedAt}`}
                        to={`/student/exercises/${r.quizId}`}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 sm:px-5"
                      >
                        <span className={clsx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-mono text-[13px] font-semibold", scoreTone(percent))}>
                          {percent}%
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{r.title}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {[r.lessonTitle, r.tutorName].filter(Boolean).join(" · ")} · {r.correctCount}/{r.totalQuestions} câu
                          </p>
                        </div>
                        <span className={clsx("font-mono text-[13px] font-semibold", r.eloChange > 0 ? "text-emerald-600 dark:text-emerald-400" : r.eloChange < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-400")}>
                          {formatEloChange(r.eloChange)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="Chưa có bài hoàn thành" description="Làm bài tập để thấy kết quả tại đây." />
              )}
              <Link
                to="/student/exercises"
                className="flex justify-center border-t border-slate-200 py-3 text-sm font-medium text-blue-600 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-blue-400 dark:hover:bg-slate-800/50"
              >
                Xem tất cả bài tập
              </Link>
            </Card>
          </div>
        </div>
      )}

      {currentElo != null && (
        <EloLadderModal open={ladderOpen} elo={currentElo} onClose={() => setLadderOpen(false)} />
      )}
    </div>
  );
}
