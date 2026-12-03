import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Layers,
  ListChecks,
  Loader2,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  apiAddReviewCard,
  apiAnswerQuestion,
  apiGetQuizDetail,
  apiGetQuizResult,
  apiGetReviewDecks,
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
  const base = "relative flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all";
  if (!locked) {
    return `${base} cursor-pointer border-slate-200 bg-white text-slate-900 hover:border-blue-300 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-blue-800`;
  }
  if (feedback && optionKey === feedback.correctAnswer) {
    return `${base} border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400`;
  }
  if (selected && feedback && !feedback.isCorrect) {
    return `${base} border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400`;
  }
  return `${base} cursor-not-allowed border-slate-200 bg-white text-slate-500 opacity-70 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400`;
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
          <Button as={Link} to="/student/spaced-repetition" variant="outline">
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
  const [manuallyAddedReview, setManuallyAddedReview] = useState(() => new Map());
  const [reviewDecks, setReviewDecks] = useState([]);
  const [deckPickerQuestionId, setDeckPickerQuestionId] = useState(null);
  const [run, setRun] = useState(EMPTY_RUN);
  const [tierUpElo, setTierUpElo] = useState(null);
  // Hạng cao nhất đã ăn mừng trong lượt này, tránh mừng lại khi điểm lên xuống quanh mốc.
  const celebratedTier = useRef(-1);

  useEffect(() => {
    if (!token) return;
    apiGetReviewDecks(token)
      .then((decks) => setReviewDecks(Array.isArray(decks) ? decks : []))
      .catch(() => setReviewDecks([]));
  }, [token]);

  // Câu nào đã có thẻ trong deck nào (bất kể do auto hay thêm thủ công).
  const decksOf = (questionId) => manuallyAddedReview.get(questionId) ?? new Set();

  const loadResult = useCallback(async () => {
    const summary = await apiGetQuizResult(token, quizId);
    setResult(summary);
    return summary;
  }, [token, quizId]);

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
        completed: detail?.status === "COMPLETED",
        expired: detail?.status === "EXPIRED",
        attemptId: null,
      };

      // Quá hạn → chỉ xem thông báo, không tạo lượt mới.
      if (detail?.status === "EXPIRED") {
        setAttempt(base);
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
      setError(
        err.code === 1410 || err.status === 410
          ? "Bài quiz này đã quá hạn nên không thể làm tiếp."
          : err.message,
      );
      setPhase("error");
    }
  }, [token, quizId, loadResult]);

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
      setError(
        err.code === 1410 || err.status === 410
          ? "Bài quiz này đã quá hạn nên không thể làm lại."
          : err.message,
      );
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
      // inReview (bất kỳ deck nào): coi như câu đã nằm trong deck mặc định.
      if (feedback.inReview) {
        const defaultDeck = reviewDecks.find((d) => d.isDefault);
        setManuallyAddedReview((prev) => {
          const next = new Map(prev);
          const set = new Set(prev.get(current.id));
          if (defaultDeck) set.add(defaultDeck.id);
          next.set(current.id, set);
          return next;
        });
      }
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

  async function addReview(questionId, deckId) {
    if (addingReviewQuestionId != null) return;
    setAddingReviewQuestionId(questionId);
    setAnswerError("");
    setDeckPickerQuestionId(null);
    try {
      await apiAddReviewCard(token, quizId, questionId, deckId ?? undefined);
      setManuallyAddedReview((prev) => {
        const next = new Map(prev);
        const set = new Set(prev.get(questionId));
        set.add(deckId ?? null); // null = đã thêm (deck mặc định, không rõ id)
        next.set(questionId, set);
        return next;
      });
    } catch (err) {
      setAnswerError(err.message || "Không thể thêm câu vào danh sách ôn.");
    } finally {
      setAddingReviewQuestionId(null);
    }
  }

  /** Mở bộ chọn deck; chỉ 1 deck thì thêm thẳng (về deck mặc định). */
  function openDeckPicker(questionId) {
    const available = reviewDecks.filter((deck) => !decksOf(questionId).has(deck.id));
    if (available.length === 0) return;
    setDeckPickerQuestionId(questionId);
  }

  function onPickDeck(questionId, deckId) {
    addReview(questionId, deckId);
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

  return (
    <div className="mx-auto min-h-[100dvh] max-w-3xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <Link
        to="/student/exercises"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-blue-600 dark:text-slate-400"
      >
        <ArrowLeft size={16} />
        Danh sách bài
      </Link>

      {phase === "loading" && <SkeletonRows rows={3} className="h-24" />}
      {phase === "error" && <ErrorBox message={error} onRetry={start} />}
      {phase === "summary" && (
        <ResultSummary
          result={result}
          run={run}
          canRetake={attempt?.expired !== true}
          onReview={() => {
            setRun((previous) => ({ ...previous, freshId: null }));
            setCurrentIndex(0);
            setPhase("question");
          }}
          onRetake={retake}
        />
      )}

      {phase === "question" && question && (
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-base font-semibold text-slate-900 dark:text-white">{attempt?.title}</h1>
              <div className="flex shrink-0 items-center gap-2">
                <EloStreakChip streak={run.streak} />
                <Badge tone={attempt?.completed ? "emerald" : "blue"}>
                  {attempt?.completed ? "Đã hoàn thành" : `${answered}/${total} câu đã làm`}
                </Badge>
              </div>
            </div>
            <ProgressBar value={quizProgressPercent(answered, total)} />
            {answered < total && (
              <p className="text-right text-xs text-amber-700 dark:text-amber-400">
                Còn {total - answered} câu chưa trả lời; bạn vẫn có thể nộp bài.
              </p>
            )}
          </div>

          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {question.skillName && <Badge skill={question.skillName}>{question.skillName}</Badge>}
                {question.cefrLevel && <Badge tone="slate">{question.cefrLevel}</Badge>}
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                Câu {currentIndex + 1}/{questions.length}
              </span>
            </div>
            <p className="text-base font-medium leading-relaxed text-slate-900 dark:text-white">
              {question.content}
            </p>

            <div className="space-y-2.5" role="radiogroup" aria-label="Các đáp án">
              {question.options.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={selected === option.key}
                  disabled={question.answered || isSubmitting}
                  onClick={() => handleSelect(option.key)}
                  className={`${optionClass({
                    locked: question.answered || isSubmitting,
                    selected: selected === option.key,
                    feedback,
                    optionKey: option.key,
                  })}${isFresh && selected === option.key && !feedback.isCorrect ? " elo-shake" : ""}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current font-mono text-xs font-semibold">
                    {option.key}
                  </span>
                  <span className="min-w-0 flex-1">{option.text}</span>
                  {isSubmitting && selected === option.key && <Loader2 size={16} className="shrink-0 animate-spin" />}
                  {feedback && option.key === feedback.correctAnswer && <CheckCircle2 size={18} className="shrink-0" />}
                  {feedback && selected === option.key && !feedback.isCorrect && <XCircle size={18} className="shrink-0" />}
                  {isFresh && selected === option.key && (
                    <>
                      <span aria-hidden="true"
                        className={`elo-float absolute -top-3 right-10 z-20 rounded-full px-3 py-1 font-mono text-lg font-bold text-white shadow-lg ${
                          feedback.isCorrect ? "bg-emerald-600" : "bg-slate-500"
                        }`}>
                        {formatEloChange(feedback.eloChange)}
                      </span>
                      {feedback.isCorrect && (
                        <span className="absolute right-6 top-1/2 h-0 w-0">
                          <EloBurst />
                        </span>
                      )}
                    </>
                  )}
                </button>
              ))}
            </div>

            {answerError && <ErrorBox message={answerError} />}
          </Card>

          {feedback && (
            <Card
              className={`space-y-3 p-5 ${
                feedback.isCorrect
                  ? "border-emerald-200 dark:border-emerald-800/40"
                  : "border-rose-200 dark:border-rose-800/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`flex items-center gap-2 text-base font-semibold ${
                    feedback.isCorrect
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-700 dark:text-rose-400"
                  }`}
                >
                  {feedback.isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  {feedback.isCorrect ? "Chính xác" : `Chưa đúng — đáp án đúng là ${feedback.correctAnswer}`}
                </p>
              </div>
              {feedback.eloChange != null && feedback.eloBefore != null && feedback.eloAfter != null && (
                <EloAnswerReward key={question.id} feedback={feedback} fresh={isFresh} streak={run.streak} />
              )}
              {feedback.explanation && (
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Giải thích: </span>
                  {feedback.explanation}
                </p>
              )}
              {(() => {
                const addedDecks = decksOf(question.id);
                const inReview = feedback.inReview || manuallyAddedReview.has(question.id);
                const availableDecks = reviewDecks.filter((deck) => {
                  if (addedDecks.has(deck.id)) return false;
                  // null trong Set = đã thêm (deck mặc định) nhưng không rõ id
                  return !(deck.isDefault && addedDecks.has(null));
                });
                const pickerOpen = deckPickerQuestionId === question.id;
                return (
                  <div className="space-y-2">
                    {inReview && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 size={14} /> Đã trong danh sách ôn tập
                      </p>
                    )}
                    {pickerOpen ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                          <Layers size={14} /> Thêm câu này vào bộ thẻ nào?
                        </p>
                        <div className="space-y-1.5">
                          {availableDecks.map((deck) => (
                            <button
                              key={deck.id}
                              type="button"
                              onClick={() => onPickDeck(question.id, deck.id)}
                              className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition-all active:scale-[0.98] hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-blue-700"
                            >
                              <span className="flex items-center gap-1.5">
                                <BookmarkPlus size={14} />
                                {deck.name}
                              </span>
                              {deck.isDefault && <Badge tone="blue">Mặc định</Badge>}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeckPickerQuestionId(null)}
                          className="mt-2 text-xs font-medium text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : !(inReview && availableDecks.length === 0) ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={addingReviewQuestionId !== null}
                        onClick={() => {
                          if (availableDecks.length === 0) return;
                          if (availableDecks.length === 1) onPickDeck(question.id, availableDecks[0].id);
                          else openDeckPicker(question.id);
                        }}
                      >
                        {addingReviewQuestionId === question.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <BookmarkPlus size={14} />
                        )}
                        {inReview ? "Thêm vào bộ thẻ khác" : "Thêm vào danh sách ôn"}
                      </Button>
                    ) : null}
                  </div>
                );
              })()}
            </Card>
          )}

          <Card className="p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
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
              <div className="text-center">
                <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                  {currentIndex + 1} / {questions.length}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentIndex >= questions.length - 1}
                onClick={() => moveQuestion(1)}
                aria-label="Câu tiếp theo"
                title="Câu tiếp theo"
              >
                <ArrowRight size={17} />
              </Button>
            </div>
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {!attempt?.completed && (
                <Button
                  type="button"
                  className="w-full"
                  disabled={submittingAttempt || submittingQuestionId != null}
                  onClick={submitAttempt}
                >
                  {submittingAttempt ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {submittingAttempt ? "Đang nộp bài..." : `Nộp bài (${answered}/${total})`}
                </Button>
              )}
              {attempt?.completed && (
                <div className="flex justify-center">
                  <Button type="button" size="sm" onClick={showSummary}>
                    <Trophy size={16} />
                    Xem tổng kết
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </>
      )}

      {tierUpElo != null && <EloTierUpModal elo={tierUpElo} onClose={() => setTierUpElo(null)} />}
    </div>
  );
}
