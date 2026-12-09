import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, ClipboardList, Clock3, History, X } from "lucide-react";
import { apiGetQuizAttempts } from "../../lib/studentApi";
import { eloChangeTone, formatEloChange, formatDeadline, isPastDeadline, quizProgressPercent, quizWorkState } from "../../lib/studentModel";
import { useAuth } from "../../context/AuthContext";
import Badge from "../ui/Badge";
import Card from "../ui/Card";
import { EmptyState, ErrorBox, SkeletonRows } from "./AsyncBlock";

const ATTEMPT_STATUS_META = {
  ACTIVE: { label: "Đang làm", tone: "amber" },
  COMPLETED: { label: "Đã hoàn thành", tone: "emerald" },
};

function formatAttemptTime(value) {
  if (!value) return "Chưa hoàn tất";
  return new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

/** Modal lịch sử các lượt làm của một quiz (lazy-load theo từng quiz). */
export function AttemptHistory({ quiz, onClose }) {
  const { token } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", items: [] });

  useEffect(() => {
    let cancelled = false;
    apiGetQuizAttempts(token, quiz.id)
      .then((items) => {
        if (!cancelled) setState({ loading: false, error: "", items: Array.isArray(items) ? items : [] });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: err.message, items: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [token, quiz.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Lịch sử làm bài ${quiz.title}`}
    >
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 flex items-start justify-between gap-3 border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">Lịch sử làm bài</p>
            <h2 className="mt-1 truncate text-lg font-semibold text-slate-900 dark:text-white">{quiz.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng lịch sử"
            className="shrink-0 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 p-5">
          {state.loading && <SkeletonRows rows={3} />}
          {!state.loading && state.error && <ErrorBox message={state.error} />}
          {!state.loading && !state.error && state.items.length === 0 && (
            <EmptyState
              icon={History}
              title="Chưa có lượt làm nào"
              description="Lượt làm đầu tiên sẽ xuất hiện sau khi bạn bắt đầu bài."
            />
          )}
          {!state.loading &&
            !state.error &&
            state.items.map((attempt, index) => {
              const meta = ATTEMPT_STATUS_META[attempt.status] ?? { label: attempt.status || "Không rõ", tone: "slate" };
              return (
                <div key={attempt.id ?? index} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      Lượt {state.items.length - index}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>Bắt đầu: {formatAttemptTime(attempt.startedAt)}</span>
                    <span>Kết thúc: {formatAttemptTime(attempt.completedAt)}</span>
                    <span>
                      Đúng:{" "}
                      <strong className="font-mono text-slate-900 dark:text-white">
                        {attempt.correctCount ?? 0}/{attempt.totalQuestions ?? 0}
                      </strong>
                    </span>
                    <span className="flex items-center gap-1">
                      Elo: <Badge tone={eloChangeTone(attempt.eloChange)} size="xs">{formatEloChange(attempt.eloChange)}</Badge>
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

/** "Còn 2 ngày" / "Còn 5 giờ" / "Quá hạn" — ngắn gọn thay cho ngày giờ đầy đủ. */
function deadlineText(deadline) {
  const diff = new Date(deadline) - new Date();
  if (diff <= 0) return "Quá hạn";
  const hours = Math.ceil(diff / 3_600_000);
  if (hours < 24) return `Còn ${hours} giờ`;
  return `Còn ${Math.ceil(hours / 24)} ngày`;
}

/** Vòng trạng thái: icon (chưa làm), tiến độ x/y (đang làm), dấu tích (đã xong). */
function StatusRing({ state, answered, total }) {
  if (state === "COMPLETED") {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
        <Check size={18} strokeWidth={2.5} />
      </span>
    );
  }
  if (state === "IN_PROGRESS") {
    const percent = quizProgressPercent(answered, total);
    return (
      <span
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        style={{ background: `conic-gradient(#2563eb ${percent}%, rgba(148,163,184,.3) 0)` }}
      >
        <span className="absolute inset-[3px] rounded-full bg-white dark:bg-slate-900" />
        <span className="relative font-mono text-[11px] font-medium text-slate-700 dark:text-slate-200">
          {answered}/{total}
        </span>
      </span>
    );
  }
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
      <ClipboardList size={18} />
    </span>
  );
}

/**
 * Thẻ một bài tập (quiz): vòng trạng thái, tên, một dòng thông tin ngắn, hạn nộp và
 * nút hành động. Nhấp vào thẻ để bắt đầu / làm tiếp / xem lại; nút đồng hồ mở lịch sử.
 * Dùng chung cho trang Bài tập và tab bài tập trong chi tiết lớp.
 */
export function QuizExerciseCard({ quiz, onHistory }) {
  const navigate = useNavigate();
  const workState = quizWorkState(quiz);
  const total = quiz.totalQuestions ?? 0;
  const answered = quiz.answeredCount ?? 0;
  const late = workState !== "COMPLETED" && isPastDeadline(quiz.deadline);
  const action = { NOT_STARTED: "Bắt đầu", IN_PROGRESS: "Làm tiếp", COMPLETED: "Xem lại" }[workState];
  const meta = [quiz.sessionTitle, total > 0 ? `${total} câu` : null, quiz.tutorName].filter(Boolean);

  function openQuiz() {
    navigate(`/student/exercises/${quiz.id}`);
  }

  return (
    <Card
      className="flex cursor-pointer items-center gap-3.5 !p-3.5 transition-all hover:-translate-y-px hover:border-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:border-blue-800"
      onClick={openQuiz}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openQuiz();
        }
      }}
      role="link"
      tabIndex={0}
    >
      <StatusRing state={workState} answered={answered} total={total} />
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{quiz.title}</h2>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
          {meta.map((item, index) => (
            <span key={item} className="flex items-center gap-1.5">
              {index > 0 && <span className="h-[3px] w-[3px] rounded-full bg-slate-300 dark:bg-slate-600" />}
              {item}
            </span>
          ))}
          {quiz.deadline && workState !== "COMPLETED" && (
            <span
              className={`flex items-center gap-1 font-medium ${
                late ? "text-rose-600 dark:text-rose-400" : "text-amber-700 dark:text-amber-400"
              }`}
              title={`Hạn ${formatDeadline(quiz.deadline)}`}
            >
              <Clock3 size={12} />
              {deadlineText(quiz.deadline)}
            </span>
          )}
        </p>
      </div>
      <span
        className={`hidden shrink-0 items-center gap-1 text-[13px] font-medium sm:flex ${
          workState === "COMPLETED" ? "text-slate-500 dark:text-slate-400" : "text-blue-700 dark:text-blue-400"
        }`}
      >
        {action}
        {workState !== "COMPLETED" && <ArrowRight size={14} />}
      </span>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onHistory(quiz);
        }}
        aria-label={`Xem lịch sử ${quiz.title}`}
        title="Lịch sử làm bài"
        className="shrink-0 cursor-pointer rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400"
      >
        <History size={17} />
      </button>
    </Card>
  );
}
