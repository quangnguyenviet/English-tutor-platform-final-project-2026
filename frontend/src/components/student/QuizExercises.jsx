import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock, History, X } from "lucide-react";
import { apiGetQuizAttempts } from "../../lib/studentApi";
import { deadlineInfo, eloChangeTone, formatEloChange, quizProgressPercent } from "../../lib/studentModel";
import { formatSessionDate } from "../../lib/classroomApi";
import { useAuth } from "../../context/AuthContext";
import Badge from "../ui/Badge";
import Card from "../ui/Card";
import ProgressBar from "../ui/ProgressBar";
import { EmptyState, ErrorBox, SkeletonRows } from "./AsyncBlock";

const STATUS_META = {
  ASSIGNED: { label: "Chưa làm", tone: "blue" },
  IN_PROGRESS: { label: "Đang làm", tone: "amber" },
  COMPLETED: { label: "Đã hoàn thành", tone: "emerald" },
  EXPIRED: { label: "Quá hạn", tone: "rose" },
};

const ATTEMPT_STATUS_META = {
  ACTIVE: { label: "Đang làm", tone: "amber" },
  COMPLETED: { label: "Đã hoàn thành", tone: "emerald" },
  EXPIRED: { label: "Quá hạn", tone: "rose" },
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

/**
 * Thẻ một bài tập (quiz): trạng thái, hạn nộp, tiến độ; nhấp vào card để
 * bắt đầu, làm tiếp hoặc làm lại và nút xem lịch sử. Trùng nội dung với màn bài tập cũ,
 * dùng chung cho trang Bài tập và tab bài tập trong chi tiết lớp.
 */
export function QuizExerciseCard({ quiz, onHistory }) {
  const navigate = useNavigate();
  const meta = STATUS_META[quiz.status] ?? { label: quiz.status || "Cần làm", tone: "blue" };
  const total = quiz.totalQuestions ?? 0;
  const answered = quiz.answeredCount ?? 0;
  const deadline = deadlineInfo(quiz.deadline);
  const overdue = quiz.status !== "COMPLETED" && deadline.overdue;

  function openQuiz() {
    if (!overdue) navigate(`/student/exercises/${quiz.id}`);
  }

  return (
    <Card
      className={`p-4 transition-colors hover:border-blue-300 dark:hover:border-blue-800 ${
        !overdue ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" : ""
      }`}
      onClick={openQuiz}
      onKeyDown={(event) => {
        if (!overdue && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          openQuiz();
        }
      }}
      role={!overdue ? "link" : undefined}
      tabIndex={!overdue ? 0 : undefined}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            {quiz.sessionTitle && <Badge tone="slate">{quiz.sessionTitle}</Badge>}
          </div>
          <h2 className="truncate text-base font-semibold text-slate-900 dark:text-white">{quiz.title}</h2>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {[quiz.tutorName, quiz.sessionTitle].filter(Boolean).join(" · ")}
          </p>
          <p
            className={`flex items-center gap-1.5 text-xs ${
              overdue ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <CalendarClock size={14} />
            {quiz.deadline
              ? `Hạn nộp ${formatSessionDate(String(quiz.deadline).slice(0, 10))} · ${deadline.label}`
              : "Không có hạn nộp"}
          </p>
          {total > 0 && (
            <div className="max-w-xs space-y-1">
              <ProgressBar value={quizProgressPercent(answered, total)} />
              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {answered}/{total} câu
              </p>
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onHistory(quiz);
            }}
            aria-label={`Xem lịch sử ${quiz.title}`}
            title="Xem lịch sử làm bài"
            className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition-colors hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:text-slate-400 dark:hover:border-blue-800 dark:hover:text-blue-400"
          >
            <History size={17} />
          </button>
        </div>
      </div>
    </Card>
  );
}
