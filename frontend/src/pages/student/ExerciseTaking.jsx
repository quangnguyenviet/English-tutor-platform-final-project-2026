import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ListChecks,
  Loader2,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  apiAddReviewCard,
  apiRemoveReviewCard,
  apiAnswerQuestion,
  apiGetQuizDetail,
  apiGetQuizResult,
  apiStartAttempt,
  apiSubmitAttempt,
} from "../../lib/studentApi";
import { getEloRank, resultHeadline } from "../../lib/eloModel";
import {
  formatEloChange,
  normalizeQuestion,
  quizProgressPercent,
} from "../../lib/studentModel";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ProgressBar from "../../components/ui/ProgressBar";
import { ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";
import EloAnswerReward, { EloStreakChip } from "../../components/student/elo/EloAnswerReward";
import EloResultPanel from "../../components/student/elo/EloResultPanel";
import EloTierUpModal from "../../components/student/elo/EloTierUpModal";
import { EloBurst } from "../../components/student/elo/EloParts";

/** Diễn biến của lượt làm bài đang mở (không lưu lại), dùng cho hiệu ứng Elo. */
const EMPTY_RUN = { freshId: null, streak: 0, bestStreak: 0, startElo: null, finished: false };

function optionClass({ locked, selected, feedback, optionKey }) {
  const base = "relative flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] transition-all";
  if (!locked) {
    return `${base} cursor-pointer border-slate-200 bg-white text-slate-900 hover:border-blue-300 hover:bg-blue-50/60 active:scale-[0.995] dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-blue-800 dark:hover:bg-blue-950/30`;
  }
  if (feedback && optionKey === feedback.correctAnswer) {
    return `${base} border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400`;
  }
  if (selected && feedback && !feedback.isCorrect) {
    return `${base} border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400`;
  }
  return `${base} cursor-default border-slate-200 bg-white text-slate-500 opacity-55 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400`;
}

/** Ô số câu trong bảng điều hướng: xanh = đúng, đỏ = sai, viền xanh dương = đang xem. */
function navCellClass(item, active) {
  const base = "flex aspect-square min-w-[34px] cursor-pointer items-center justify-center rounded-lg border text-xs font-medium transition-all active:scale-95";
  const tone = !item.answered
    ? "border-slate-200 bg-white text-slate-500 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
    : item.feedback?.isCorrect
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400"
      : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400";
  return `${base} ${tone}${active ? " ring-2 ring-blue-500 ring-offset-1 ring-offset-transparent" : ""}`;
}

function toNavigableQuestion(raw) {
  const question = normalizeQuestion(raw);
  if (!question) return null;
  const answered = Boolean(raw?.answered);
  return {
    ...question,
    answered,
    selectedAnswer: answered ? raw.selectedAnswer : null,
    feedback: answered
      ? {
          isCorrect: Boolean(raw.isCorrect),
          selectedAnswer: raw.selectedAnswer,
          correctAnswer: raw.correctAnswer,
          explanation: raw.explanation,
        }
      : null,
  };
}

function ResultSummary({ result, run, onReview, onRetake, canRetake }) {
  const correct = result?.correctCount ?? 0;
  const total = result?.totalQuestions ?? 0;
  const wrong = result?.wrongCount ?? Math.max(0, total - correct);
  const eloChange = result?.totalEloChange ?? result?.eloChange ?? 0;

  return (
    <Card className="space-y-5 p-6 text-center">
      <span className="elo-pop relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
        <Trophy size={30} />
        {run.finished && correct * 2 >= total && <EloBurst count={20} distance={90} />}
      </span>
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{resultHeadline(correct, total)}</h1>
        {result?.title && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{result.title}</p>}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
          <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400">{correct}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Câu đúng</p>
        </div>
        <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-950/40">
          <p className="font-mono text-2xl font-bold text-rose-700 dark:text-rose-400">{wrong}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Câu sai</p>
        </div>
        <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/40">
          <p className="font-mono text-2xl font-bold text-blue-700 dark:text-blue-400">
            {formatEloChange(eloChange)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Elo thay đổi</p>
        </div>
      </div>
      {result?.currentElo != null && (
        <EloResultPanel
          currentElo={result.currentElo}
          fromElo={run.finished ? run.startElo : null}
          bestStreak={run.bestStreak}
        />
      )}
      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        {total > 0 && (
          <Button type="button" variant="outline" onClick={onReview}>
            <ListChecks size={16} />
            Xem lại từng câu
          </Button>
        )}
        {canRetake && (
          <Button type="button" variant="outline" onClick={onRetake}>
            <RotateCcw size={16} />
            Làm lại
          </Button>
        )}
        {wrong > 0 && (
          <Button as={Link} to="/student/exercises/review" variant="outline">
            <RotateCcw size={16} />
            Ôn tập ngắt quãng
          </Button>
        )}
        <Button as={Link} to="/student/exercises">
          Về danh sách bài
          <ArrowRight size={16} />
        </Button>
      </div>
    </Card>
  );
}

export default function ExerciseTaking() {
  const { exerciseId: quizId } = useParams();
  const { token } = useAuth();

  const [phase, setPhase] = useState("loading");
  const [error, setError] = useState("");
  const [answerError, setAnswerError] = useState("");
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submittingQuestionId, setSubmittingQuestionId] = useState(null);
  const [submittingAttempt, setSubmittingAttempt] = useState(false);
  const [pendingSelection, setPendingSelection] = useState(null);
  const [result, setResult] = useState(null);
  const [addingReviewQuestionId, setAddingReviewQuestionId] = useState(null);
  // Các câu đã nằm trong danh sách ôn tập (do tự thêm hoặc đã có sẵn).
  const [reviewSaved, setReviewSaved] = useState(() => new Map());
  const [run, setRun] = useState(EMPTY_RUN);
  const [tierUpElo, setTierUpElo] = useState(null);
  // Hạng cao nhất đã ăn mừng trong lượt này, tránh mừng lại khi điểm lên xuống quanh mốc.
  const celebratedTier = useRef(-1);

  const loadResult = useCallback(async () => {
    const summary = await apiGetQuizResult(token, quizId);
    setResult(summary);
    return summary;
  }, [token, quizId]);

  // "Xem kết quả" từ trang giới thiệu: chỉ đọc lượt đã nộp, không tạo lượt làm lại.
  const viewOnly = useSearchParams()[0].get("view") === "result";

  const start = useCallback(async () => {
    if (!token) return;
    setPhase("loading");
    setError("");
    setAnswerError("");
    setPendingSelection(null);
    setRun(EMPTY_RUN);
    setTierUpElo(null);
    celebratedTier.current = -1;
    try {
      // Đọc chi tiết trước (mất hiện theo lượt mới nhất) để biết trạng thái thật của quiz
      // mà không cần tạo một lượt mới ngay khi chỉ xem kết quả.
      const detail = await apiGetQuizDetail(token, quizId);
      const nextQuestions = (detail?.questions || []).map(toNavigableQuestion).filter(Boolean);
      setQuestions(nextQuestions);
      const base = {
        title: detail?.title ?? "",
        totalQuestions: detail?.totalQuestions ?? nextQuestions.length,
        answeredCount: detail?.answeredCount ?? 0,
        completed: false,
        attemptId: null,
      };

      if (viewOnly) {
        setAttempt({ ...base, completed: true });
        await loadResult();
        setCurrentIndex(0);
        setPhase("summary");
        return;
      }

      // Chưa hoàn thành thì làm tiếp; đã hoàn thành thì bắt đầu lượt retake mới.
      const state = await apiStartAttempt(token, quizId);
      setResult(null);

      // Đọc lại detail sau khi start để lấy câu hỏi/tiến độ của attempt vừa resume hoặc tạo mới.
      const currentDetail = await apiGetQuizDetail(token, quizId);
      const currentQuestions = (currentDetail?.questions || []).map(toNavigableQuestion).filter(Boolean);
      setQuestions(currentQuestions);
      setAttempt({
        ...base,
        title: currentDetail?.title ?? base.title,
        totalQuestions: currentDetail?.totalQuestions ?? currentQuestions.length,
        attemptId: state?.attemptId ?? null,
        answeredCount: state?.answeredCount ?? currentDetail?.answeredCount ?? 0,
        completed: Boolean(state?.completed),
      });

      if (state?.completed) {
        await loadResult();
        setCurrentIndex(0);
        setPhase("summary");
        return;
      }

      const nextId = state?.nextQuestion?.id ?? state?.question?.id;
      const nextIndex = currentQuestions.findIndex((item) => item.id === nextId);
      const firstUnanswered = currentQuestions.findIndex((item) => !item.answered);
      setCurrentIndex(nextIndex >= 0 ? nextIndex : Math.max(0, firstUnanswered));
      setPhase("question");
    } catch (err) {
      setError(err.message);
      setPhase("error");
    }
  }, [token, quizId, loadResult, viewOnly]);

  /** Làm lại: tạo một lượt mới (lượt COMPLETED không chặn), giữ nguyên lịch sử lượt trước. */
  const retake = useCallback(async () => {
    if (!token) return;
    setPhase("loading");
    setAnswerError("");
    setPendingSelection(null);
    setRun(EMPTY_RUN);
    setTierUpElo(null);
    setResult(null);
    celebratedTier.current = -1;
    try {
      const state = await apiStartAttempt(token, quizId);
      const detail = await apiGetQuizDetail(token, quizId);
      const nextQuestions = (detail?.questions || []).map(toNavigableQuestion).filter(Boolean);
      setQuestions(nextQuestions);
      setAttempt({
        title: detail?.title ?? state?.title ?? "",
        totalQuestions: detail?.totalQuestions ?? state?.totalQuestions ?? nextQuestions.length,
        answeredCount: 0,
        completed: false,
        attemptId: state?.attemptId ?? null,
      });
      const nextId = state?.nextQuestion?.id;
      const nextIndex = nextId != null ? nextQuestions.findIndex((item) => item.id === nextId) : -1;
      setCurrentIndex(nextIndex >= 0 ? nextIndex : 0);
      setPhase("question");
    } catch (err) {
      setError(err.message);
      setPhase("error");
    }
  }, [token, quizId]);

  useEffect(() => {
    start();
  }, [start]);

  async function handleSelect(optionKey) {
    const current = questions[currentIndex];
    if (!current || current.answered || submittingQuestionId != null) return;
    setPendingSelection(optionKey);
    setSubmittingQuestionId(current.id);
    setAnswerError("");
    try {
      const feedback = await apiAnswerQuestion(token, quizId, current.id, optionKey);
      setQuestions((items) =>
        items.map((item) =>
          item.id === current.id
            ? { ...item, answered: true, selectedAnswer: feedback.selectedAnswer ?? optionKey, feedback }
            : item,
        ),
      );
      recordRun(current.id, feedback);
      setReviewSaved((prev) => new Map(prev).set(current.id, Boolean(feedback.inReview)));
      setAttempt((previous) => ({
        ...previous,
        answeredCount:
          feedback.answeredCount
          ?? Math.min((previous?.answeredCount ?? 0) + 1, previous?.totalQuestions ?? 0),
        completed: Boolean(feedback.completed),
      }));
    } catch (err) {
      setAnswerError(err.message || "Không thể lưu câu trả lời. Vui lòng thử lại.");
    } finally {
      setSubmittingQuestionId(null);
      setPendingSelection(null);
    }
  }

  /** Cập nhật chuỗi đúng và kiểm tra lên hạng sau câu vừa trả lời. */
  function recordRun(questionId, feedback) {
    setRun((previous) => {
      const streak = feedback.isCorrect ? previous.streak + 1 : 0;
      return {
        freshId: questionId,
        streak,
        bestStreak: Math.max(previous.bestStreak, streak),
        startElo: previous.startElo ?? feedback.eloBefore ?? null,
        finished: Boolean(feedback.completed),
      };
    });
    if (feedback.eloBefore == null || feedback.eloAfter == null) return;
    const before = getEloRank(feedback.eloBefore).index;
    const after = getEloRank(feedback.eloAfter).index;
    if (after > before && after > celebratedTier.current) {
      celebratedTier.current = after;
      setTierUpElo(feedback.eloAfter);
    }
  }

  function moveQuestion(offset) {
    setRun((previous) => ({ ...previous, freshId: null }));
    setCurrentIndex((index) => Math.max(0, Math.min(questions.length - 1, index + offset)));
    setAnswerError("");
    setPendingSelection(null);
  }

  /** Bật/tắt lưu một câu vào ôn tập; câu sai mặc định đã lưu sẵn, học sinh có thể bỏ lưu. */
  async function toggleReview(questionId, saved) {
    if (addingReviewQuestionId != null) return;
    setAddingReviewQuestionId(questionId);
    setAnswerError("");
    try {
      if (saved) await apiRemoveReviewCard(token, quizId, questionId);
      else await apiAddReviewCard(token, quizId, questionId);
      setReviewSaved((prev) => new Map(prev).set(questionId, !saved));
    } catch (err) {
      setAnswerError(err.message || "Không thể cập nhật danh sách ôn tập.");
    } finally {
      setAddingReviewQuestionId(null);
    }
  }

  async function submitAttempt() {
    if (submittingAttempt || submittingQuestionId != null || !attempt || attempt.completed) return;
    const unanswered = Math.max(0, total - answered);
    const message = unanswered > 0
      ? `Bạn còn ${unanswered} câu chưa trả lời. Các câu này sẽ được tính là chưa đúng. Bạn vẫn muốn nộp bài?`
      : "Bạn đã trả lời đủ các câu. Bạn có chắc muốn nộp bài?";
    if (!window.confirm(message)) return;
    setSubmittingAttempt(true);
    setAnswerError("");
    try {
      await apiSubmitAttempt(token, quizId);
      await loadResult();
      setAttempt((previous) => ({ ...previous, completed: true }));
      setRun((previous) => ({ ...previous, finished: true }));
      setPhase("summary");
    } catch (err) {
      setAnswerError(err.message || "Không thể nộp bài. Vui lòng thử lại.");
    } finally {
      setSubmittingAttempt(false);
    }
  }

  async function showSummary() {
    try {
      if (!result) await loadResult();
      setPhase("summary");
    } catch (err) {
      setAnswerError(err.message || "Không thể tải kết quả bài làm.");
    }
  }

  const question = questions[currentIndex] ?? null;
  const feedback = question?.feedback ?? null;
  const selected = question?.selectedAnswer
    ?? (submittingQuestionId === question?.id ? pendingSelection : null);
  const total = attempt?.totalQuestions ?? questions.length;
  const answered = attempt?.answeredCount ?? 0;
  const isSubmitting = submittingQuestionId === question?.id;
  const isFresh = question != null && run.freshId === question.id && feedback?.eloChange != null;

  const locked = question?.answered || isSubmitting;
  const isLast = currentIndex >= questions.length - 1;
  const hasElo = feedback?.eloChange != null && feedback?.eloBefore != null && feedback?.eloAfter != null;
  const inReview = question != null && (reviewSaved.get(question.id) ?? Boolean(feedback?.inReview));

  /** Nút chính sau khi trả lời: câu tiếp, nộp bài (câu cuối) hoặc xem tổng kết (bài đã nộp). */
  function goNext() {
    if (!isLast) moveQuestion(1);
    else if (attempt?.completed) showSummary();
    else submitAttempt();
  }

  // Phím tắt: 1-4 chọn đáp án, ←/→ chuyển câu, Enter sang câu tiếp khi đã trả lời.
  useEffect(() => {
    if (phase !== "question" || !question || tierUpElo != null) return undefined;
    function onKey(event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^(input|textarea|select)$/i.test(event.target?.tagName ?? "")) return;
      if (event.key >= "1" && event.key <= "4") {
        const option = question.options[Number(event.key) - 1];
        if (option) handleSelect(option.key);
      } else if (event.key === "ArrowLeft" && currentIndex > 0) {
        moveQuestion(-1);
      } else if (event.key === "ArrowRight" && !isLast) {
        moveQuestion(1);
      } else if (event.key === "Enter" && question.answered && event.target?.tagName !== "BUTTON") {
        goNext();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const submitLabel = submittingAttempt ? "Đang nộp bài..." : `Nộp bài (${answered}/${total})`;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-5xl space-y-4 px-4 py-5 pb-10 lg:px-8 lg:py-6">
      {phase === "loading" && <SkeletonRows rows={3} className="h-24" />}
      {phase === "error" && <ErrorBox message={error} onRetry={start} />}
      {phase === "summary" && (
        <div className="mx-auto max-w-3xl">
          <ResultSummary
            result={result}
            run={run}
            canRetake
            onReview={() => {
              setRun((previous) => ({ ...previous, freshId: null }));
              setCurrentIndex(0);
              setPhase("question");
            }}
            onRetake={retake}
          />
        </div>
      )}

      {phase === "question" && question && (
        <>
          <header className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Link
                to="/student/exercises"
                aria-label="Danh sách bài"
                title="Danh sách bài"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <ArrowLeft size={18} />
              </Link>
              <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold text-slate-900 dark:text-white">
                {attempt?.title}
              </h1>
              <EloStreakChip streak={run.streak} />
              <span className="shrink-0 font-mono text-sm text-slate-500 dark:text-slate-400">
                {answered}/{total}
              </span>
            </div>
            <ProgressBar value={quizProgressPercent(answered, total)} size="sm" />
          </header>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
            <div className="min-w-0 space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden" aria-label="Danh sách câu">
                {questions.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIndex(index)}
                    aria-label={`Câu ${index + 1}`}
                    aria-current={index === currentIndex}
                    className={`${navCellClass(item, index === currentIndex)} w-[34px] shrink-0`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>

              <Card className="space-y-3.5 p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  {question.skillName && <Badge skill={question.skillName}>{question.skillName}</Badge>}
                  {question.cefrLevel && <Badge tone="slate">{question.cefrLevel}</Badge>}
                  <span className="ml-auto font-mono text-xs text-slate-400">
                    Câu {currentIndex + 1}/{questions.length}
                  </span>
                </div>
                <p className="text-[17px] font-medium leading-relaxed text-slate-900 dark:text-white">
                  {question.content}
                </p>

                <div className="space-y-2" role="radiogroup" aria-label="Các đáp án">
                  {question.options.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      role="radio"
                      aria-checked={selected === option.key}
                      disabled={locked}
                      onClick={() => handleSelect(option.key)}
                      className={`${optionClass({
                        locked,
                        selected: selected === option.key,
                        feedback,
                        optionKey: option.key,
                      })}${isFresh && selected === option.key && !feedback.isCorrect ? " elo-shake" : ""}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-current/30 font-mono text-xs font-semibold">
                        {option.key}
                      </span>
                      <span className="min-w-0 flex-1">{option.text}</span>
                      {isSubmitting && selected === option.key && <Loader2 size={16} className="shrink-0 animate-spin" />}
                      {feedback && option.key === feedback.correctAnswer && <CheckCircle2 size={18} className="shrink-0" />}
                      {feedback && selected === option.key && !feedback.isCorrect && <XCircle size={18} className="shrink-0" />}
                    </button>
                  ))}
                </div>

                {answerError && <ErrorBox message={answerError} />}

                {feedback && (
                  <div className="elo-pop space-y-3 pt-1" key={question.id}>
                    <div className="flex items-center justify-between gap-3">
                      <p
                        className={`flex items-center gap-2 text-[15px] font-semibold ${
                          feedback.isCorrect
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {feedback.isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                        {feedback.isCorrect ? "Chính xác" : `Đáp án đúng: ${feedback.correctAnswer}`}
                      </p>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={addingReviewQuestionId !== null}
                          onClick={() => toggleReview(question.id, inReview)}
                          aria-label={inReview ? "Bỏ khỏi danh sách ôn tập" : "Lưu vào ôn tập"}
                          aria-pressed={inReview}
                          title={inReview ? "Bấm để bỏ lưu khỏi ôn tập" : "Lưu vào ôn tập"}
                          className={`flex cursor-pointer items-center justify-center rounded-xl border p-2 transition-all active:scale-[0.97] ${
                            inReview
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400"
                              : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800"
                          }`}
                        >
                          {addingReviewQuestionId === question.id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Bookmark size={16} className={inReview ? "fill-current" : ""} />
                          )}
                        </button>
                        <Button type="button" size="sm" onClick={goNext} disabled={submittingAttempt}>
                          {isLast ? (
                            attempt?.completed ? (
                              <>
                                <Trophy size={15} />
                                Xem tổng kết
                              </>
                            ) : (
                              <>
                                {submittingAttempt ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                                {submitLabel}
                              </>
                            )
                          ) : (
                            <>
                              Câu tiếp
                              <ArrowRight size={15} />
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    {(hasElo || feedback.explanation) && (
                      <div className={`grid gap-2.5 ${hasElo && feedback.explanation ? "sm:grid-cols-[220px_minmax(0,1fr)]" : ""}`}>
                        {hasElo && <EloAnswerReward key={question.id} feedback={feedback} fresh={isFresh} />}
                        {feedback.explanation && (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Giải thích
                            </p>
                            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                              {feedback.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </Card>

              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentIndex === 0}
                  onClick={() => moveQuestion(-1)}
                  aria-label="Câu trước"
                  title="Câu trước"
                >
                  <ArrowLeft size={17} />
                </Button>
                <p className="hidden text-xs text-slate-400 lg:block">
                  Phím <kbd className="rounded border border-slate-200 px-1 font-mono dark:border-slate-700">1</kbd>–
                  <kbd className="rounded border border-slate-200 px-1 font-mono dark:border-slate-700">4</kbd> chọn đáp án ·{" "}
                  <kbd className="rounded border border-slate-200 px-1 font-mono dark:border-slate-700">←</kbd>
                  <kbd className="rounded border border-slate-200 px-1 font-mono dark:border-slate-700">→</kbd> chuyển câu
                </p>
                {!feedback && !isLast && (
                  <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => moveQuestion(1)}>
                    Bỏ qua
                  </Button>
                )}
                {!feedback && isLast && !attempt?.completed && (
                  <Button
                    type="button"
                    size="sm"
                    className="ml-auto"
                    disabled={submittingAttempt || submittingQuestionId != null}
                    onClick={submitAttempt}
                  >
                    <CheckCircle2 size={15} />
                    {submitLabel}
                  </Button>
                )}
              </div>
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Câu hỏi</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {questions.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCurrentIndex(index)}
                      aria-label={`Câu ${index + 1}`}
                      aria-current={index === currentIndex}
                      className={navCellClass(item, index === currentIndex)}
                    >
                      {index + 1}
                    </button>
                  ))}
                </div>
                <div className="flex gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-emerald-500" />Đúng</span>
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-rose-500" />Sai</span>
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-blue-500" />Đang xem</span>
                </div>
                {attempt?.completed ? (
                  <Button type="button" size="sm" className="w-full" onClick={showSummary}>
                    <Trophy size={15} />
                    Xem tổng kết
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant={answered >= total ? "primary" : "outline"}
                    className="w-full"
                    disabled={submittingAttempt || submittingQuestionId != null}
                    onClick={submitAttempt}
                  >
                    <CheckCircle2 size={15} />
                    {submitLabel}
                  </Button>
                )}
              </div>
            </aside>
          </div>
        </>
      )}

      {tierUpElo != null && <EloTierUpModal elo={tierUpElo} onClose={() => setTierUpElo(null)} />}
    </div>
  );
}
