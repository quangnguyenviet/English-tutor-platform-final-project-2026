import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronDown, ClipboardList, RotateCcw } from "lucide-react";
import { apiGetMyClasses, apiGetMyQuizzes, apiGetReviewStats } from "../../lib/studentApi";
import { classLabel, quizWorkState } from "../../lib/studentModel";
import { useStudentData } from "../../hooks/useStudentData";
import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import { EmptyState, ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";
import { AttemptHistory, QuizExerciseCard } from "../../components/student/QuizExercises";

export default function StudentExercises() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [tab, setTab] = useState("todo");
  const { data: classesData, loading: classesLoading, error: classesError, retry: retryClasses } = useStudentData(
    (token) => apiGetMyClasses(token),
    [],
  );
  const { data: reviewStats } = useStudentData((token) => apiGetReviewStats(token), []);
  const dueCount = reviewStats?.dueCount ?? 0;
  const classes = useMemo(() => (Array.isArray(classesData) ? classesData : []), [classesData]);
  const classFromUrl = searchParams.get("class");
  const selectedClassId = classes.some((item) => String(item.classId) === classFromUrl) ? classFromUrl : classes[0]?.classId;

  useEffect(() => {
    if (selectedClassId != null && String(selectedClassId) !== classFromUrl) {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set("class", selectedClassId);
          return next;
        },
        { replace: true },
      );
    }
  }, [selectedClassId, classFromUrl, setSearchParams]);

  const { data, loading, error, retry } = useStudentData(
    (token) => apiGetMyQuizzes(token, null, selectedClassId),
    [selectedClassId],
  );
  const quizzes = useMemo(
    () => (Array.isArray(data) ? data : data?.content ?? []),
    [data],
  );

  const todoQuizzes = useMemo(() => quizzes.filter((quiz) => quizWorkState(quiz) !== "COMPLETED"), [quizzes]);
  const doneQuizzes = useMemo(() => quizzes.filter((quiz) => quizWorkState(quiz) === "COMPLETED"), [quizzes]);
  const visibleQuizzes = tab === "todo" ? todoQuizzes : doneQuizzes;

  function chooseClass(id) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set("class", id);
        return next;
      },
      { replace: true },
    );
  }

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 pb-12 lg:px-8 lg:py-8">
      <PageHeader
        className="mb-0"
        title="Bài tập & Kiểm tra"
        actions={
          <Button as={Link} to="/student/exercises/review" variant={dueCount > 0 ? "primary" : "outline"} size="sm">
            <RotateCcw size={16} />
            Ôn tập
            {dueCount > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 font-mono text-xs">{dueCount}</span>
            )}
          </Button>
        }
      />

      {classesLoading ? (
        <SkeletonRows rows={1} className="h-12" />
      ) : classesError ? (
        <ErrorBox message={classesError} onRetry={retryClasses} />
      ) : classes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <select
              aria-label="Lớp học"
              value={selectedClassId ?? ""}
              onChange={(event) => chooseClass(event.target.value)}
              className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm font-medium text-slate-900 transition-colors hover:border-blue-300 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-blue-800"
            >
              {classes.map((item) => (
                <option key={item.classId} value={item.classId}>
                  {classLabel(item)}
                </option>
              ))}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
          <div
            role="tablist"
            aria-label="Trạng thái"
            className="inline-flex gap-0.5 rounded-xl border border-slate-200 bg-slate-100 p-[3px] dark:border-slate-800 dark:bg-slate-900"
          >
            {[
              ["todo", "Cần làm", todoQuizzes.length],
              ["done", "Đã xong", doneQuizzes.length],
            ].map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[13px] font-medium transition-all ${
                  tab === key
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {label}
                <span className={`font-mono text-[11px] ${tab === key ? "text-blue-600 dark:text-blue-400" : "text-slate-400"}`}>
                  {count}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {loading ? (
        <SkeletonRows rows={3} />
      ) : error ? (
        <ErrorBox message={error} onRetry={retry} />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Chưa có bài tập trong lớp này"
          description="Khi gia sư giao bài mới, bài sẽ xuất hiện tại đây."
        />
      ) : visibleQuizzes.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tab === "todo" ? "Không còn bài cần làm" : "Chưa có bài nào hoàn thành"}
        />
      ) : (
        <div className="grid max-w-3xl gap-2.5">
          {visibleQuizzes.map((quiz) => <QuizExerciseCard key={quiz.id} quiz={quiz} onHistory={setSelectedHistory} />)}
        </div>
      )}

      {selectedHistory && <AttemptHistory quiz={selectedHistory} onClose={() => setSelectedHistory(null)} />}
    </div>
  );
}
