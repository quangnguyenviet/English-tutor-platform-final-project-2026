import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ClipboardList, RotateCcw } from "lucide-react";
import { apiGetMyClasses, apiGetMyQuizzes } from "../../lib/studentApi";
import { classLabel, sortQuizzesByDeadline } from "../../lib/studentModel";
import { useStudentData } from "../../hooks/useStudentData";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import { EmptyState, ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";
import { AttemptHistory, QuizExerciseCard } from "../../components/student/QuizExercises";

export default function StudentExercises() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedHistory, setSelectedHistory] = useState(null);
  const { data: classesData, loading: classesLoading, error: classesError, retry: retryClasses } = useStudentData(
    (token) => apiGetMyClasses(token),
    [],
  );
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
    () => sortQuizzesByDeadline(Array.isArray(data) ? data : data?.content ?? []),
    [data],
  );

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
        eyebrow="Nhiệm vụ học tập"
        title="Bài tập & Kiểm tra"
        description="Chọn lớp để xem bài tập và theo dõi lịch sử các lượt làm."
        actions={
          <Button as={Link} to="/student/spaced-repetition" variant="outline" size="sm">
            <RotateCcw size={16} />
            Ôn tập ngắt quãng
          </Button>
        }
      />

      {classesLoading ? (
        <SkeletonRows rows={1} className="h-12" />
      ) : classesError ? (
        <ErrorBox message={classesError} onRetry={retryClasses} />
      ) : classes.length > 0 ? (
        <div role="tablist" aria-label="Lớp học" className="flex gap-2 overflow-x-auto pb-1">
          {classes.map((item) => {
            const active = String(item.id) === String(selectedClassId);
            return (
              <button
                key={item.classId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => chooseClass(item.classId)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all active:scale-[0.98] ${
                  active
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800"
                }`}
              >
                {classLabel(item)}
                {item.quizCount != null && <Badge tone={active ? "slate" : "blue"} size="xs">{item.quizCount}</Badge>}
              </button>
            );
          })}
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
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz) => <QuizExerciseCard key={quiz.id} quiz={quiz} onHistory={setSelectedHistory} />)}
        </div>
      )}

      {selectedHistory && <AttemptHistory quiz={selectedHistory} onClose={() => setSelectedHistory(null)} />}
    </div>
  );
}
