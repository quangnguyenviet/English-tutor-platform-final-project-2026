import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarClock,
  EllipsisVertical,
  FileQuestion,
  History,
  Pencil,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import { apiGetClassLessons } from "../../../lib/classroomApi";
import {
  QUIZ_STATUS_META,
  apiGetLessonQuizzes,
  apiChangeQuizDeadline,
  apiGetTutorQuizAttempts,
  apiRevokeQuiz,
  formatDeadlineInput,
  formatDeadlineLabel,
} from "../../../lib/quizApi";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import { ErrorBox, SkeletonRows } from "../../../components/student/AsyncBlock";

const TABS = [
  { id: "assigned", label: "Đã giao", icon: CalendarClock },
  { id: "draft", label: "Bản nháp", icon: Pencil },
];

function inTab(quiz, tab) {
  if (tab === "assigned") {
    return ["ASSIGNED", "IN_PROGRESS", "EXPIRED", "COMPLETED"].includes(quiz.status);
  }
  if (tab === "draft") return quiz.status === "DRAFT";
  return false;
}

export default function ManageAssignments({ token, classId, basePath }) {
  const [tab, setTab] = useState("assigned");
  const [quizzes, setQuizzes] = useState([]);
  const [lessonCount, setLessonCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [partialError, setPartialError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [openMenuQuizId, setOpenMenuQuizId] = useState(null);
  const [historyQuiz, setHistoryQuiz] = useState(null);

  const load = useCallback(async () => {
    if (!token || !classId) return;
    setLoading(true);
    setError("");
    setPartialError("");
    try {
      const lessonResult = await apiGetClassLessons(token, classId);
      const lessons = Array.isArray(lessonResult) ? lessonResult : [];
      setLessonCount(lessons.length);
      const results = await Promise.allSettled(
        lessons.map(async (lesson) => {
          const items = await apiGetLessonQuizzes(token, lesson.lessonId);
          return (Array.isArray(items) ? items : []).map((quiz) => ({
            ...quiz,
            lessonId: lesson.lessonId,
            lessonTitle: lesson.title || `Bài giảng ${lesson.lessonNumber || ""}`.trim(),
          }));
        }),
      );
      const failed = results.filter((result) => result.status === "rejected").length;
      const loaded = results
        .filter((result) => result.status === "fulfilled")
        .flatMap((result) => result.value)
        .sort((left, right) => Number(right.quizId) - Number(left.quizId));
      setQuizzes(loaded);
      if (failed) setPartialError(`Không tải được bài tập của ${failed} bài giảng.`);
    } catch (loadError) {
      setError(loadError.message || "Không thể tải danh sách bài tập.");
      setQuizzes([]);
      setLessonCount(0);
    } finally {
      setLoading(false);
    }
  }, [token, classId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (openMenuQuizId == null) return undefined;
    const closeMenu = (event) => {
      if (!event.target.closest(`[data-quiz-menu="${openMenuQuizId}"]`)) {
        setOpenMenuQuizId(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpenMenuQuizId(null);
    };
    document.addEventListener("pointerdown", closeMenu);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", closeMenu);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuQuizId]);

  const visible = useMemo(() => quizzes.filter((quiz) => inTab(quiz, tab)), [quizzes, tab]);
  const countFor = (tabId) => quizzes.filter((quiz) => inTab(quiz, tabId)).length;

  async function handleDeadline(quiz) {
    const value = window.prompt("Nhập thời hạn mới (YYYY-MM-DDTHH:mm):", formatDeadlineInput(quiz.deadline));
    if (!value) return;
    setActionBusy(true);
    try {
      const updated = await apiChangeQuizDeadline(token, quiz.quizId, new Date(value).toISOString());
      setQuizzes((items) => items.map((item) => item.quizId === quiz.quizId ? { ...item, ...updated } : item));
    } catch (err) {
      setPartialError(err.message || "Không thể đổi thời hạn quiz.");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleHistory(quiz) {
    setHistoryQuiz({ ...quiz, loading: true, error: "", attempts: [] });
    try {
      const attempts = await apiGetTutorQuizAttempts(token, quiz.quizId);
      setHistoryQuiz((current) => current?.quizId === quiz.quizId
        ? { ...current, loading: false, attempts: Array.isArray(attempts) ? attempts : [] }
        : current);
    } catch (err) {
      setHistoryQuiz((current) => current?.quizId === quiz.quizId
        ? { ...current, loading: false, error: err.message || "Không thể tải lịch sử làm bài." }
        : current);
    }
  }

  async function handleRevoke(quiz) {
    if (!window.confirm("Thu hồi quiz sẽ xoá tiến độ làm bài của học sinh. Bạn có chắc chắn không?")) return;
    setActionBusy(true);
    try {
      const updated = await apiRevokeQuiz(token, quiz.quizId);
      setQuizzes((items) => items.map((item) => item.quizId === quiz.quizId ? { ...item, ...updated, status: "DRAFT", deadline: null } : item));
    } catch (err) {
      setPartialError(err.message || "Không thể thu hồi quiz.");
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bài tập</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Quiz được lưu theo bài giảng và giao trực tiếp cho học sinh của lớp.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm mới
          </Button>
          <Button as={Link} to={`${basePath}/exercises/add`} size="sm">
            <Plus size={14} /> Thêm bài tập
          </Button>
        </div>
      </div>

      {partialError && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400">
          {partialError}
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === id
                ? "border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            <Icon size={15} /> {label}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-xs dark:bg-slate-800">{countFor(id)}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonRows rows={3} />
      ) : error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : lessonCount === 0 ? (
        <Card className="py-12 text-center">
          <BookOpen size={32} className="mx-auto text-slate-300 dark:text-slate-600" />
          <h2 className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">Lớp chưa có bài giảng</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Mỗi bài tập cần thuộc một bài giảng. Chọn “Thêm bài tập” để tạo bài giảng đầu tiên và bắt đầu soạn quiz.
          </p>
          <Button as={Link} to={`${basePath}/exercises/add`} size="sm" className="mt-4"><Plus size={14} /> Thêm bài tập</Button>
        </Card>
      ) : visible.length === 0 ? (
        <Card className="py-12 text-center">
          <FileQuestion size={32} className="mx-auto text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">Chưa có bài tập trong mục này</p>
        </Card>
      ) : (
        <Card padded={false}>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visible.map((quiz) => {
              const status = QUIZ_STATUS_META[quiz.status] || { label: quiz.status, tone: "slate" };
              const href = `${basePath}/lessons/quiz/${quiz.lessonId}?quizId=${quiz.quizId}&from=exercises`;
              return (
                <div key={quiz.quizId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={href} className="text-sm font-semibold text-slate-900 hover:text-blue-600 hover:underline dark:text-white dark:hover:text-blue-400">{quiz.title}</Link>
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </div>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><BookOpen size={13} />{quiz.lessonTitle}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>{quiz.totalQuestions ?? 0} câu hỏi</span>
                      <span>{quiz.deadline ? `Hạn ${formatDeadlineLabel(quiz.deadline)}` : "Chưa đặt hạn"}</span>
                    </div>
                  </div>
                  <div className="relative self-end sm:self-center" data-quiz-menu={quiz.quizId}>
                    <button
                      type="button"
                      aria-label={`Mở thao tác cho ${quiz.title}`}
                      aria-expanded={openMenuQuizId === quiz.quizId}
                      aria-haspopup="menu"
                      onClick={() => setOpenMenuQuizId((current) => current === quiz.quizId ? null : quiz.quizId)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 active:scale-[0.98] dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <EllipsisVertical size={18} />
                    </button>
                    {openMenuQuizId === quiz.quizId && (
                      <div role="menu" className="absolute right-0 top-11 z-20 min-w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                        {quiz.status !== "DRAFT" && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuQuizId(null);
                              handleHistory(quiz);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <History size={15} /> Lịch sử làm bài
                          </button>
                        )}
                        <Link
                          role="menuitem"
                          to={`${basePath}/exercises/${quiz.quizId}/detail?lessonId=${quiz.lessonId}`}
                          onClick={() => setOpenMenuQuizId(null)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <FileQuestion size={15} /> Xem chi tiết
                        </Link>
                        <Link
                          role="menuitem"
                          to={href}
                          onClick={() => setOpenMenuQuizId(null)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Pencil size={15} /> {quiz.status === "DRAFT" ? "Tiếp tục soạn" : "Sửa"}
                        </Link>
                        {(quiz.status === "ASSIGNED" || quiz.status === "IN_PROGRESS") && (
                          <>
                            <button type="button" role="menuitem" onClick={() => { setOpenMenuQuizId(null); handleDeadline(quiz); }} disabled={actionBusy} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800">
                              <CalendarClock size={15} /> Đổi hạn
                            </button>
                            <button type="button" role="menuitem" onClick={() => { setOpenMenuQuizId(null); handleRevoke(quiz); }} disabled={actionBusy} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-950/40">
                              <X size={15} /> Thu hồi
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {historyQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label={`Lịch sử làm bài ${historyQuiz.title}`}>
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="sticky top-0 flex items-start justify-between gap-3 border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">Lịch sử làm bài của học sinh</p>
                <h2 className="mt-1 truncate text-lg font-semibold text-slate-900 dark:text-white">{historyQuiz.title}</h2>
              </div>
              <button type="button" onClick={() => setHistoryQuiz(null)} aria-label="Đóng lịch sử" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 p-5">
              {!historyQuiz.detail && !historyQuiz.detailLoading && !historyQuiz.error && historyQuiz.attempts.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">Học sinh chưa có lượt làm bài nào.</p>
              )}
              {!historyQuiz.loading && !historyQuiz.error && historyQuiz.attempts.map((attempt, index) => (
                <div key={attempt.id ?? index} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={attempt.status === "COMPLETED" ? "emerald" : attempt.status === "EXPIRED" ? "rose" : "amber"}>
                      {attempt.status === "COMPLETED" ? "Đã hoàn thành" : attempt.status === "EXPIRED" ? "Quá hạn" : "Đang làm"}
                    </Badge>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">Lượt {historyQuiz.attempts.length - index}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>Bắt đầu: {attempt.startedAt ? new Date(attempt.startedAt).toLocaleString("vi-VN") : "—"}</span>
                    <span>Kết thúc: {attempt.completedAt ? new Date(attempt.completedAt).toLocaleString("vi-VN") : "Chưa hoàn tất"}</span>
                    <span>Đúng: <strong className="font-mono text-slate-900 dark:text-white">{attempt.correctCount ?? 0}/{attempt.totalQuestions ?? 0}</strong></span>
                  </div>
                  <Button as={Link} to={`/tutor/classes/${classId}/exercises/${historyQuiz.quizId}/attempts/${attempt.id}`} variant="outline" size="sm" className="mt-3">
                    <FileQuestion size={14} /> Xem chi tiết
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
