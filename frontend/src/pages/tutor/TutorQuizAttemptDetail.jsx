import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, CircleHelp, Clock3, FileQuestion, XCircle } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiGetTutorQuizAttemptDetail } from "../../lib/quizApi";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ProgressBar from "../../components/ui/ProgressBar";
import { SkeletonRows } from "../../components/student/AsyncBlock";

const FILTERS = [
  { id: "all", label: "Tất cả" },
  { id: "correct", label: "Câu đúng" },
  { id: "wrong", label: "Câu sai" },
  { id: "unanswered", label: "Chưa trả lời" },
];

function statusMeta(status) {
  if (status === "COMPLETED") return { label: "Đã hoàn thành", tone: "emerald" };
  if (status === "EXPIRED") return { label: "Quá hạn", tone: "rose" };
  return { label: "Đang làm", tone: "amber" };
}

function formatDate(value, fallback = "—") {
  return value ? new Date(value).toLocaleString("vi-VN") : fallback;
}

function questionState(question) {
  if (!question.answered) return "unanswered";
  return question.isCorrect ? "correct" : "wrong";
}

function Option({ letter, text, selected, correct, answered }) {
  const tone = correct
    ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
    : selected
      ? "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
      : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400";

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${tone}`}>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{letter}</span>
      <span className="min-w-0 flex-1">{text || "—"}</span>
      {correct && <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" size={16} />}
      {!correct && selected && answered && <XCircle className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" size={16} />}
    </div>
  );
}

function QuestionCard({ question }) {
  const state = questionState(question);
  const meta = state === "correct"
    ? { label: "Đúng", tone: "emerald", icon: CheckCircle2 }
    : state === "wrong"
      ? { label: "Sai", tone: "rose", icon: XCircle }
      : { label: "Chưa trả lời", tone: "amber", icon: CircleHelp };
  const Icon = meta.icon;
  const options = [["A", question.optionA], ["B", question.optionB], ["C", question.optionC], ["D", question.optionD]];

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-mono text-sm font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">{question.orderNo}</span>
          <div>
            <h3 className="text-sm font-semibold leading-6 text-slate-900 dark:text-white">{question.content}</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {question.skillName || "Chưa phân loại kỹ năng"}{question.cefrLevel ? ` · CEFR ${question.cefrLevel}` : ""}
            </p>
          </div>
        </div>
        <Badge tone={meta.tone}><Icon size={13} /> {meta.label}</Badge>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(([letter, text]) => (
          <Option
            key={letter}
            letter={letter}
            text={text}
            selected={question.selectedAnswer === letter}
            correct={question.correctAnswer === letter}
            answered={question.answered}
          />
        ))}
      </div>

      <div className="grid gap-2 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-2">
        <p>Học sinh chọn: <strong className="font-mono text-slate-900 dark:text-white">{question.selectedAnswer || "Chưa chọn"}</strong></p>
        <p>Đáp án đúng: <strong className="font-mono text-emerald-700 dark:text-emerald-400">{question.correctAnswer || "—"}</strong></p>
      </div>
      {question.explanation && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300">
          <p className="font-semibold">Giải thích</p>
          <p className="mt-1 leading-6">{question.explanation}</p>
        </div>
      )}
    </Card>
  );
}

export default function TutorQuizAttemptDetail() {
  const { classId, quizId, attemptId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      setDetail(await apiGetTutorQuizAttemptDetail(token, quizId, attemptId));
    } catch (err) {
      setError(err.message || "Không thể tải chi tiết bài làm.");
    } finally {
      setLoading(false);
    }
  }, [token, quizId, attemptId]);

  useEffect(() => { load(); }, [load]);

  const questions = useMemo(() => {
    const items = Array.isArray(detail?.questions) ? detail.questions : [];
    return filter === "all" ? items : items.filter((question) => questionState(question) === filter);
  }, [detail, filter]);

  if (loading) return <div className="space-y-5"><SkeletonRows rows={5} /></div>;
  if (error) {
    return (
      <Card className="space-y-4 py-12 text-center">
        <FileQuestion size={36} className="mx-auto text-rose-400" />
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{error}</p>
        <div className="flex justify-center gap-2"><Button variant="outline" size="sm" onClick={load}>Thử lại</Button><Button size="sm" onClick={() => navigate(`/tutor/classes/${classId}/exercises`)}>Về bài tập</Button></div>
      </Card>
    );
  }

  const status = statusMeta(detail?.status);
  const total = detail?.totalQuestions ?? detail?.questions?.length ?? 0;
  const correct = detail?.correctCount ?? 0;
  const answered = detail?.questions?.filter((question) => question.answered).length ?? 0;
  const wrong = Math.max(0, answered - correct);
  const unanswered = Math.max(0, total - answered);
  const accuracy = total ? Math.round((correct / total) * 100) : 0;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to={`/tutor/classes/${classId}/exercises`} className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"><ArrowLeft size={14} /> Về danh sách bài tập</Link>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Chi tiết bài làm học sinh</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{detail?.title || "Bài quiz"}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Lượt làm #{attemptId} · Chỉ xem</p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <Card className="grid gap-4 p-5 sm:grid-cols-4">
        <div><p className="text-xs text-slate-500 dark:text-slate-400">Bắt đầu</p><p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">{formatDate(detail?.startedAt)}</p></div>
        <div><p className="text-xs text-slate-500 dark:text-slate-400">Kết thúc</p><p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">{formatDate(detail?.completedAt, "Chưa hoàn tất")}</p></div>
        <div><p className="text-xs text-slate-500 dark:text-slate-400">Elo thay đổi</p><p className="mt-1 font-mono text-lg font-bold text-blue-700 dark:text-blue-300">{detail?.eloChange ?? 0}</p></div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><Clock3 size={16} /> Dữ liệu bài làm đã lưu</div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-4">
        {[{ label: "Câu đúng", value: correct, tone: "emerald" }, { label: "Câu sai", value: wrong, tone: "rose" }, { label: "Chưa trả lời", value: unanswered, tone: "amber" }, { label: "Tỷ lệ đúng", value: `${accuracy}%`, tone: "blue" }].map((item) => (
          <Card key={item.label} className={`border-${item.tone}-200 dark:border-${item.tone}-900/50`}><p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p><p className={`mt-1 font-mono text-2xl font-bold text-${item.tone}-700 dark:text-${item.tone}-400`}>{item.value}</p></Card>
        ))}
      </div>
      <ProgressBar value={accuracy} tone="blue" />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc câu hỏi">
        {FILTERS.map((item) => <Button key={item.id} variant={filter === item.id ? "primary" : "outline"} size="sm" onClick={() => setFilter(item.id)}>{item.label}</Button>)}
      </div>
      {questions.length ? questions.map((question) => <QuestionCard key={question.id} question={question} />) : <Card className="py-12 text-center"><CircleHelp size={32} className="mx-auto text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Không có câu hỏi nào trong bộ lọc này.</p></Card>}
    </div>
  );
}
