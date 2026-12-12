import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarClock, CheckCircle2, PartyPopper, XCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { apiAnswerReview, apiGetDueReviews, apiGetReviewStats } from "../../lib/studentApi";
import { normalizeQuestion } from "../../lib/studentModel";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import ProgressBar from "../../components/ui/ProgressBar";
import { ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";

const SESSION_LIMIT = 20;
const LETTERS = ["A", "B", "C", "D"];

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatDay(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" }).format(new Date(value));
}

const DAY_SECONDS = 86400;

function intervalText(seconds) {
  if (seconds == null) return "";
  if (seconds < DAY_SECONDS) return "ngay sau đợt này";
  const days = Math.round(seconds / DAY_SECONDS);
  return days === 1 ? "Ngày mai" : `${days} ngày nữa`;
}

function optionClass(key, selected, feedback) {
  const base =
    "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all";
  if (!feedback) {
    return `${base} cursor-pointer active:scale-[0.99] border-slate-200 bg-white text-slate-800 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-800`;
  }
  if (key === feedback.correctAnswer) {
    return `${base} border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300`;
  }
  if (key === selected && !feedback.isCorrect) {
    return `${base} border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300`;
  }
  return `${base} border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500`;
}

/** Phiên ôn tập ngắt quãng (SM-2): chọn đáp án là chấm và lên lịch ngay, không cần tự đánh giá. */
export default function SpacedRepetitionSession() {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongItems, setWrongItems] = useState([]); // câu sai của đợt này, để làm lại ở đợt sau
  const [selected, setSelected] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const shownAt = useRef(0);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setLoadError("");
    try {
      const [due, reviewStats] = await Promise.all([
        apiGetDueReviews(token, SESSION_LIMIT),
        apiGetReviewStats(token),
      ]);
      setItems(Array.isArray(due) ? due : []);
      setStats(reviewStats);
      setIndex(0);
      setCorrectCount(0);
      setWrongItems([]);
      setSelected("");
      setFeedback(null);
    } catch (err) {
      setLoadError(err.message || "Không tải được thẻ ôn tập");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const current = items[index] ?? null;
  // Xáo thứ tự đáp án mỗi thẻ để không nhớ theo vị trí; vẫn gửi đúng khoá A–D gốc.
  const question = useMemo(() => {
    const base = current ? normalizeQuestion(current) : null;
    return base ? { ...base, options: shuffle(base.options) } : null;
  }, [current, index]);

  useEffect(() => {
    shownAt.current = performance.now();
    setSelected("");
    setFeedback(null);
    setError("");
  }, [current?.cardId, index]);

  async function answer(key) {
    if (!current || feedback || submitting) return;
    const responseMs = Math.round(performance.now() - shownAt.current);
    setSelected(key);
    setSubmitting(true);
    setError("");
    try {
      const result = await apiAnswerReview(token, current.cardId, key, responseMs);
      setFeedback(result);
      if (result.isCorrect) setCorrectCount((value) => value + 1);
    } catch (err) {
      setSelected("");
      setError(err.message || "Không thể chấm đáp án");
    } finally {
      setSubmitting(false);
    }
  }

  function next() {
    if (!feedback.isCorrect) setWrongItems((list) => [...list, current]);
    // Xoá kết quả cũ cùng lúc để thẻ lặp lại không hiện sẵn đáp án.
    setFeedback(null);
    setSelected("");
    setIndex((value) => value + 1);
  }

  function retryWrong() {
    setItems(wrongItems);
    setWrongItems([]);
    setIndex(0);
    setCorrectCount(0);
  }

  const total = items.length;
  const finished = !loading && !loadError && total > 0 && index >= total;
  const empty = !loading && !loadError && total === 0;

  // Hết đợt thì tải lại số liệu để biết còn thẻ đến hạn không.
  useEffect(() => {
    if (finished) apiGetReviewStats(token).then(setStats).catch(() => {});
  }, [finished, token]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-3xl space-y-6 px-4 py-6 pb-12 lg:px-8 lg:py-8">
      <PageHeader
        className="mb-0"
        title="Ôn tập ngắt quãng"
        actions={
          <Button as={Link} to="/student/exercises" variant="outline" size="sm">
            <ArrowLeft size={14} />
            Quay lại
          </Button>
        }
      />

      {loading ? (
        <SkeletonRows rows={2} className="h-32" />
      ) : loadError ? (
        <ErrorBox message={loadError} onRetry={load} />
      ) : empty ? (
        <Card className="py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
            <PartyPopper size={22} />
          </span>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Hôm nay đã xong</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {stats?.nextReview
              ? `Thẻ kế tiếp đến hạn ngày ${formatDay(stats.nextReview)}.`
              : stats?.totalCount
                ? "Chưa có thẻ nào đến hạn."
                : "Chưa có thẻ ôn tập. Câu làm sai sẽ tự xuất hiện ở đây."}
          </p>
        </Card>
      ) : finished ? (
        <Card className="py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
            <CheckCircle2 size={22} />
          </span>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Hoàn thành đợt ôn</h2>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">
            {correctCount} / {total}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">câu đúng</p>
          <div className="mt-5 flex justify-center gap-2">
            {wrongItems.length > 0 ? (
              <Button onClick={retryWrong}>Làm lại {wrongItems.length} câu sai</Button>
            ) : (
              (stats?.dueCount ?? 0) > 0 && <Button onClick={load}>Ôn tiếp</Button>
            )}
            <Button as={Link} to="/student/exercises" variant="outline">
              Về Bài tập
            </Button>
          </div>
        </Card>
      ) : (
        question && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <ProgressBar value={(index / total) * 100} size="sm" />
              <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
                {index + 1}/{total}
              </span>
            </div>

            <Card className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {question.skillName && <Badge skill={question.skillName}>{question.skillName}</Badge>}
                {question.cefrLevel && <Badge tone="slate">{question.cefrLevel}</Badge>}
              </div>
              <p className="text-base font-medium leading-relaxed text-slate-900 dark:text-white">
                {question.content}
              </p>

              <div className="space-y-2">
                {question.options.map((option, position) => (
                  <button
                    key={option.key}
                    type="button"
                    disabled={Boolean(feedback) || submitting}
                    onClick={() => answer(option.key)}
                    className={optionClass(option.key, selected, feedback)}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-current/30 font-mono text-xs font-semibold">
                      {LETTERS[position]}
                    </span>
                    <span className="min-w-0 flex-1">{option.text}</span>
                    {feedback && option.key === feedback.correctAnswer && <CheckCircle2 size={18} className="shrink-0" />}
                    {feedback && option.key === selected && !feedback.isCorrect && (
                      <XCircle size={18} className="shrink-0" />
                    )}
                  </button>
                ))}
              </div>

              {error && <ErrorBox message={error} />}
            </Card>

            {feedback && (
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={feedback.isCorrect ? "emerald" : "rose"}>
                    {feedback.isCorrect ? "Chính xác" : "Chưa đúng"}
                  </Badge>
                  <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <CalendarClock size={14} />
                    Ôn lại: {intervalText(feedback.intervalSeconds)}
                    {feedback.intervalSeconds >= DAY_SECONDS && ` (${formatDay(feedback.nextReview)})`}
                  </span>
                </div>
                {feedback.explanation && (
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-white">Giải thích: </span>
                    {feedback.explanation}
                  </p>
                )}
                <div className="flex justify-end">
                  <Button onClick={next} autoFocus>
                    {index + 1 >= total ? "Hoàn thành" : "Tiếp tục"}
                    <ArrowRight size={16} />
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )
      )}
    </div>
  );
}
