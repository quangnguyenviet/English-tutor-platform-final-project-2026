import { useOutletContext } from "react-router-dom";
import { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import { apiGetMyQuizzes } from "../../lib/studentApi";
import { sortQuizzesByDeadline } from "../../lib/studentModel";
import { useStudentData } from "../../hooks/useStudentData";
import { EmptyState, ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";
import { AttemptHistory, QuizExerciseCard } from "../../components/student/QuizExercises";

export default function StudentClassExercises() {
  const { classId, detail } = useOutletContext();
  const [selectedHistory, setSelectedHistory] = useState(null);
  const { data, loading, error, retry } = useStudentData((token) => apiGetMyQuizzes(token, null, classId), [classId]);
  const quizzes = useMemo(
    () => sortQuizzesByDeadline(Array.isArray(data) ? data : data?.content ?? []),
    [data],
  );

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">{detail.className}</p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bài tập</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Làm bài được giao và xem lịch sử các lượt làm.</p>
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
        <div className="space-y-3">
          {quizzes.map((quiz) => <QuizExerciseCard key={quiz.id} quiz={quiz} onHistory={setSelectedHistory} />)}
        </div>
      )}

      {selectedHistory && <AttemptHistory quiz={selectedHistory} onClose={() => setSelectedHistory(null)} />}
    </div>
  );
}
