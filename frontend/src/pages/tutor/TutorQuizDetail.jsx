import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Pencil } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { apiGetQuiz, QUIZ_STATUS_META, formatDeadlineLabel } from "../../lib/quizApi";

export default function TutorQuizDetail() {
  const { classId, quizId } = useParams();
  const [searchParams] = useSearchParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token || !quizId) return;
    setLoading(true);
    apiGetQuiz(token, quizId)
      .then(setQuiz)
      .catch((loadError) => setError(loadError.message || "Không thể tải chi tiết quiz."))
      .finally(() => setLoading(false));
  }, [token, quizId]);

  const backTo = `/tutor/classes/${classId}/exercises`;
  const lessonId = quiz?.lessonId ?? searchParams.get("lessonId");
  const editHref = lessonId
    ? `/tutor/classes/${classId}/lessons/quiz/${lessonId}?quizId=${quiz.quizId}&from=exercises`
    : backTo;
  const status = QUIZ_STATUS_META[quiz?.status] || { label: quiz?.status || "Không xác định", tone: "slate" };

  if (loading) return <Card><div className="h-6 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /><div className="mt-4 h-32 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" /></Card>;
  if (error) return <Card className="space-y-4"><p className="text-sm text-rose-600 dark:text-rose-400">{error}</p><Button variant="secondary" size="sm" onClick={() => navigate(backTo)}>Quay lại</Button></Card>;
  if (!quiz) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"><ArrowLeft size={16} /> Quay lại bài tập</Link>
        <Button as={Link} to={editHref} size="sm"><Pencil size={14} /> Sửa quiz</Button>
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold text-slate-900 dark:text-white">{quiz.title}</h1><Badge tone={status.tone}>{status.label}</Badge></div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Chi tiết quiz và nội dung câu hỏi ở chế độ chỉ đọc.</p>
      </div>
      <Card>
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Số câu hỏi</p><p className="mt-1 font-semibold text-slate-900 dark:text-white">{quiz.questions?.length ?? quiz.totalQuestions ?? 0}</p></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Hạn làm bài</p><p className="mt-1 font-semibold text-slate-900 dark:text-white">{quiz.deadline ? formatDeadlineLabel(quiz.deadline) : "Chưa đặt hạn"}</p></div>
          <div><p className="text-xs text-slate-500 dark:text-slate-400">Bài giảng</p><p className="mt-1 inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white"><BookOpen size={14} /> {quiz.lessonTitle || `Bài giảng ${quiz.lessonId || ""}`}</p></div>
        </div>
      </Card>
      <div className="space-y-3">
        {(quiz.questions || []).map((question, index) => (
          <Card key={question.questionId ?? index} className="space-y-3">
            <div className="flex items-start gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">{index + 1}</span><h2 className="text-sm font-semibold text-slate-900 dark:text-white">{question.questionText}</h2></div>
            <div className="grid gap-2 sm:grid-cols-2">
              {["A", "B", "C", "D"].map((letter) => {
                const value = question[`option${letter}`];
                return <div key={letter} className={`rounded-lg border px-3 py-2 text-sm ${question.correctAnswer === letter ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300"}`}><span className="mr-2 font-semibold">{letter}.</span>{value}</div>;
              })}
            </div>
            {(question.explanation || question.cefrLevel || question.skillCode) && <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">{question.explanation && <p><strong>Giải thích:</strong> {question.explanation}</p>}<p>{question.cefrLevel && `CEFR: ${question.cefrLevel}`}{question.cefrLevel && question.skillCode && " · "}{question.skillCode && `Kỹ năng: ${question.skillCode}`}</p></div>}
          </Card>
        ))}
      </div>
    </div>
  );
}
