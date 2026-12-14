import { useOutletContext } from "react-router-dom";
import { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import { apiGetMyQuizzes } from "../../lib/studentApi";
import { useStudentData } from "../../hooks/useStudentData";
import { EmptyState, ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";
import { AttemptHistory, QuizExerciseCard } from "../../components/student/QuizExercises";

export default function StudentClassExercises() {
  const { classId } = useOutletContext();
  const [selectedHistory, setSelectedHistory] = useState(null);
  const { data, loading, error, retry } = useStudentData((token) => apiGetMyQuizzes(token, null, classId), [classId]);
  const quizzes = useMemo(
    () => (Array.isArray(data) ? data : data?.content ?? []),
    [data],
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bài tập</h1>
      </div>

      {loading ? (
        <SkeletonRows rows={3} />
      ) : error ? (
        <ErrorBox message={error} onRetry={retry} />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Chưa có bài tập trong lớp này"
          description="Bài tập gia sư giao cho lớp sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="grid max-w-3xl gap-2.5">
          {quizzes.map((quiz) => <QuizExerciseCard key={quiz.id} quiz={quiz} onHistory={setSelectedHistory} />)}
        </div>
      )}

      {selectedHistory && <AttemptHistory quiz={selectedHistory} onClose={() => setSelectedHistory(null)} />}
    </div>
  );
}
