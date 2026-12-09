import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, Download, Eye, FileText, History, ListChecks, MessageSquareText, PlayCircle } from "lucide-react";
import MaterialViewer from "../../components/materials/MaterialViewer";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { EmptyState, ErrorBox, SkeletonRows } from "../../components/student/AsyncBlock";
import { useAuth } from "../../context/AuthContext";
import { useStudentData } from "../../hooks/useStudentData";
import { FILE_TYPE_LABELS, formatBytes } from "../../lib/classroomApi";
import { triggerDownload } from "../../lib/download";
import { apiGetMaterialAccess, apiGetQuizAttempts, apiGetQuizIntro } from "../../lib/studentApi";
import {
  QUIZ_WORK_STATE_META, eloChangeTone, formatDeadline, formatEloChange, isPastDeadline, quizWorkState,
} from "../../lib/studentModel";

const HEADING = "mb-3 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white";

/** Trang xem trước một bài tập: bài giảng, hạn nộp, lời dặn, lịch sử. Chỉ khi bấm nút mới vào làm bài. */
export default function QuizIntro() {
  const { exerciseId } = useParams();
  const { token } = useAuth();
  const intro = useStudentData((authToken) => apiGetQuizIntro(authToken, exerciseId), [exerciseId]);
  const history = useStudentData((authToken) => apiGetQuizAttempts(authToken, exerciseId), [exerciseId]);
  const [viewing, setViewing] = useState(null);
  const [notice, setNotice] = useState("");

  async function download(material) {
    setNotice("");
    try {
      const access = await apiGetMaterialAccess(token, material.materialId, "download");
      triggerDownload(access.url ?? access.accessUrl);
    } catch (e) {
      setNotice(e.message || "Không thể tải tài liệu.");
    }
  }

  const shell = "mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8";
  if (intro.loading) return <div className={shell}><SkeletonRows rows={3} className="h-28" /></div>;
  if (intro.error || !intro.data) {
    return <div className={shell}><ErrorBox message={intro.error || "Không tìm thấy bài tập."} onRetry={intro.retry} /></div>;
  }

  const { quiz, tutorNote, skills = [], materials = [] } = intro.data;
  const state = quizWorkState(quiz);
  const meta = QUIZ_WORK_STATE_META[state];
  const overdue = state !== "COMPLETED" && isPastDeadline(quiz.deadline);
  const attempts = Array.isArray(history.data) ? history.data : [];
  const take = `/student/exercises/${quiz.id}/take`;

  return (
    <div className={shell}>
      <div>
        <Link to="/student/exercises"
          className="mb-1 inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-slate-400 hover:text-blue-600 dark:text-slate-500 dark:hover:text-blue-400">
          <ChevronLeft size={14} /> Bài tập
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{quiz.title}</h1>
          <Badge tone={meta.tone}>{meta.label}</Badge>
          {overdue && <Badge tone="rose">Quá hạn</Badge>}
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {[quiz.className, quiz.tutorName && `Gia sư ${quiz.tutorName}`].filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {tutorNote && (
            <Card>
              <h2 className={HEADING}><MessageSquareText size={18} className="text-blue-600 dark:text-blue-400" /> Lời dặn của gia sư</h2>
              <p className="whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{tutorNote}</p>
            </Card>
          )}

          <Card>
            <h2 className={HEADING}>
              <FileText size={18} className="text-blue-600 dark:text-blue-400" />
              Bài giảng{quiz.sessionTitle ? `: ${quiz.sessionTitle}` : " liên quan"}
            </h2>
            {notice && <p role="alert" className="mb-2 text-sm text-rose-600 dark:text-rose-400">{notice}</p>}
            {materials.length === 0 ? (
              <EmptyState compact icon={FileText} title="Gia sư chưa đính kèm tài liệu" />
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {materials.map((item) => (
                  <li key={item.materialId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{item.fileName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {FILE_TYPE_LABELS[item.fileType] ?? item.fileType} · {formatBytes(item.fileSize)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => setViewing(item)}><Eye size={14} /> Xem</Button>
                      <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => download(item)}><Download size={14} /> Tải</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className={HEADING}><History size={18} className="text-blue-600 dark:text-blue-400" /> Lịch sử làm bài</h2>
            {history.loading ? <SkeletonRows rows={2} className="h-10" /> : history.error ? (
              <ErrorBox message={history.error} onRetry={history.retry} />
            ) : attempts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Bạn chưa làm bài này.</p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {attempts.map((attempt, index) => (
                  <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <span className="text-slate-900 dark:text-white">
                      Lần {attempts.length - index}
                      <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">{formatDeadline(attempt.startedAt)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      {attempt.completedAt ? (
                        <>
                          {isPastDeadline(quiz.deadline, attempt.completedAt) && <Badge tone="rose" size="xs">Nộp muộn</Badge>}
                          <span className="font-mono text-slate-600 dark:text-slate-300">{attempt.correctCount}/{attempt.totalQuestions}</span>
                          <Badge tone={eloChangeTone(attempt.eloChange)} size="xs">Elo {formatEloChange(attempt.eloChange)}</Badge>
                        </>
                      ) : <Badge tone="amber" size="xs">Đang làm</Badge>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="space-y-4">
          <h2 className={HEADING}><ListChecks size={18} className="text-blue-600 dark:text-blue-400" /> Thông tin bài</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">Số câu</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white">{quiz.totalQuestions ?? 0}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">Hạn nộp</dt>
              <dd className={`font-mono font-semibold ${overdue ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"}`}>
                {quiz.deadline ? formatDeadline(quiz.deadline) : "Không có"}
              </dd>
            </div>
          </dl>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => <Badge key={skill} tone="slate">{skill}</Badge>)}
            </div>
          )}
          <Button as={Link} to={take} className="w-full justify-center">
            <PlayCircle size={16} />
            {state === "IN_PROGRESS"
              ? `Làm tiếp (${quiz.answeredCount}/${quiz.totalQuestions})`
              : state === "COMPLETED" ? "Làm lại" : "Bắt đầu làm bài"}
          </Button>
          {state === "COMPLETED" && (
            <Button as={Link} to={`${take}?view=result`} variant="outline" className="w-full justify-center">
              Xem kết quả
            </Button>
          )}
        </Card>
      </div>

      {viewing && (
        <MaterialViewer material={viewing} getAccess={(mode) => apiGetMaterialAccess(token, viewing.materialId, mode)}
          onClose={() => setViewing(null)} />
      )}
    </div>
  );
}
