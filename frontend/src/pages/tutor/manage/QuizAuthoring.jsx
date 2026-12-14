import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  FileJson,
  ListChecks,
  Plus,
  Save,
  Send,
  Trash2,
  Undo2,
  Wand2,
  X,
} from "lucide-react";
import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import clsx from "clsx";
import { useToast } from "../../../hooks/useToast";
import QuizAiAssistant from "../../../components/tutor/QuizAiAssistant";
import QuizGenerationConfigPanel from "../../../components/tutor/QuizGenerationConfigPanel";
import QuizImportModal from "../../../components/tutor/QuizImportModal";
import CreateSkillModal from "../../../components/tutor/CreateSkillModal";
import SkillProfilePanel from "../../../components/tutor/SkillProfilePanel";
import {
  applyProposals,
  buildPendingQuestions,
  buildProposals,
} from "../../../lib/quizMergeModel";
import { mergeImported } from "../../../lib/quizImportModel";
import {
  apiAiChatQuizStream,
  apiAssignQuiz,
  apiCreateLessonQuiz,
  apiGetQuiz,
  apiGetSkillProfile,
  apiGetClassSkills,
  apiCreateClassSkill,
  apiUpdateQuiz,
  QUIZ_STATUS_META,
} from "../../../lib/quizApi";
import {
  buildGenerationMessage,
  createDefaultGenerationConfig,
  normalizeGenerationConfig,
  validateGenerationConfig,
} from "../../../lib/quizGenerationConfig";

/** Câu hỏi trắc nghiệm A–D trong form (UI): 4 lựa chọn + radio đáp án đúng. */
function blankQuestion() {
  return {
    questionText: "",
    options: ["", "", "", ""],
    correctAnswer: "A",
    explanation: "",
    cefrLevel: "",
    classSkillId: null,
  };
}

const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const ANSWER_LETTERS = ["A", "B", "C", "D"];
const TITLE_REQUIRED = "Vui lòng nhập tiêu đề quiz.";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/20";

/** Chuyển "YYYY-MM-DDTHH:mm" (datetime-local) sang ISO UTC để gửi backend. */
function toIso(value) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

/** Câu đã "đủ": có nội dung câu hỏi + cả 4 lựa chọn A–D + mức CEFR (vì validate bắt buộc). */
function isQuestionComplete(q) {
  return Boolean(q.questionText?.trim()) && q.options.every((o) => o?.trim()) && Boolean(q.cefrLevel);
}

function ProposalDiff({ proposal, onDecision, skills = [], totalQuestions = 0 }) {
  if (proposal.kind === "delete") {
    const toDelete = proposal.original;
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-900/50 dark:bg-rose-950/20">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
            AI đề xuất XÓA câu này
          </p>
          <Badge tone="amber" size="xs">Chờ quyết định</Badge>
        </div>
        <div className="rounded-lg bg-white p-2 text-xs leading-5 dark:bg-slate-900">
          <p className="text-rose-800 line-through dark:text-rose-200">{toDelete?.questionText}</p>
          <div className="mt-2 space-y-1 text-rose-700 dark:text-rose-300">
            {(toDelete?.options || []).map((option, index) => (
              <p key={ANSWER_LETTERS[index]} className="line-through">{ANSWER_LETTERS[index]}. {option}</p>
            ))}
          </div>
        </div>
        <div className="mt-3 flex justify-end gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => onDecision("REJECTED")}>Giữ lại</Button>
          <Button size="sm" onClick={() => onDecision("ACCEPTED")} className="bg-rose-600 hover:bg-rose-700 focus-visible:outline-rose-600">Đồng ý xóa</Button>
        </div>
      </div>
    );
  }

  const oldQuestion = proposal.original;
  const nextQuestion = proposal.draft;
  const isNew = !oldQuestion;
  const positionLabel = isNew
    ? (!Number.isInteger(proposal.insertAt) || proposal.insertAt >= totalQuestions
        ? " — chèn vào cuối bài"
        : proposal.insertAt === 0
          ? " — chèn lên đầu bài"
          : ` — chèn ngay trước câu ${proposal.insertAt + 1}`)
    : "";

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-900/50 dark:bg-blue-950/20">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
          {isNew ? `Câu hỏi mới do AI đề xuất${positionLabel}` : "So sánh thay đổi"}
        </p>
        <Badge tone="amber" size="xs">Chờ quyết định</Badge>
      </div>
      <div className={clsx("grid gap-3", isNew ? "grid-cols-1" : "md:grid-cols-2")}>
        <div className={isNew ? "max-w-3xl" : undefined}>
          <p className="mb-1 text-[10px] font-bold uppercase text-emerald-600">{isNew ? "Nội dung câu hỏi" : "Đề xuất mới"}</p>
          <div className="rounded-lg bg-white p-2 text-xs leading-5 dark:bg-slate-900">
            <p className="font-medium text-emerald-800 dark:text-emerald-200">{nextQuestion.questionText}</p>
            <div className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
              {nextQuestion.options.map((option, index) => (
                <p key={ANSWER_LETTERS[index]} className={nextQuestion.correctAnswer === ANSWER_LETTERS[index] ? "font-semibold text-emerald-700 dark:text-emerald-300" : ""}>
                  {ANSWER_LETTERS[index]}. {option}{nextQuestion.correctAnswer === ANSWER_LETTERS[index] ? " · Đáp án đúng" : ""}
                </p>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Giải thích: {nextQuestion.explanation || "Chưa có"} · Level: {nextQuestion.cefrLevel || "Chưa gắn"} · Skill: {skills.find((skill) => String(skill.classSkillId) === String(nextQuestion.classSkillId))?.name || "Chưa gắn"}
            </p>
          </div>
        </div>
        {!isNew && (
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase text-rose-600">Nội dung hiện tại</p>
            <div className="rounded-lg bg-white p-2 text-xs leading-5 dark:bg-slate-900">
              <p className="text-rose-800 line-through dark:text-rose-200">{oldQuestion.questionText}</p>
              <div className="mt-2 space-y-1 text-rose-700 dark:text-rose-300">
                {oldQuestion.options.map((option, index) => <p key={ANSWER_LETTERS[index]} className="line-through">{ANSWER_LETTERS[index]}. {option}</p>)}
              </div>
              <p className="mt-2 text-[11px]">Giải thích: {oldQuestion.explanation || "Chưa có"} · Level: {oldQuestion.cefrLevel || "Chưa gắn"} · Skill: {skills.find((skill) => String(skill.classSkillId) === String(oldQuestion.classSkillId))?.name || "Chưa gắn"}</p>
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 flex justify-end gap-1.5">
        <Button variant="secondary" size="sm" onClick={() => onDecision("REJECTED")}>Từ chối</Button>
        <Button size="sm" onClick={() => onDecision("ACCEPTED")}>Đồng ý</Button>
      </div>
    </div>
  );
}

export default function QuizAuthoring({ token, classId, basePath, detail, hideAssistant = false }) {
  const { lessonId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const quizIdParam = searchParams.get("quizId");
  const returnTo = searchParams.get("from") === "exercises"
    ? `${basePath}/exercises`
    : `${basePath}/lessons`;
  const isEditing = Boolean(quizIdParam);

  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState([blankQuestion()]);
  const [skills, setSkills] = useState([]);
  const [existing, setExisting] = useState(null);
  // Id quiz vừa tạo trong lần mở này: tạo xong mà giao lỗi thì lần bấm sau phải cập nhật, không tạo thêm bản nháp.
  const [createdId, setCreatedId] = useState(null);
  const savedId = quizIdParam ?? createdId;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  // Lỗi validate ở cấp câu (map index → thông điệp), hiện hint inline trong thẻ câu hỏi.
  const [questionErrors, setQuestionErrors] = useState({});

  // Modal tạo kỹ năng mới từ dropdown "Gắn kỹ năng" của câu hỏi (null = đang đóng).
  const [creatingSkillForIndex, setCreatingSkillForIndex] = useState(null);

  const [showAssign, setShowAssign] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [deadline, setDeadline] = useState(""); // giá trị ô datetime-local, giờ máy của gia sư
  const [tutorNote, setTutorNote] = useState("");
  // Nút "Nhảy tới câu": popover danh sách chip, nằm trong dock nổi.
  const [navOpen, setNavOpen] = useState(false);
  const [navPos, setNavPos] = useState(null);
  const navFabRef = useRef(null);
  const navPopRef = useRef(null);
  const navFabBtnRef = useRef(null);
  // Thanh duyệt đề xuất AI (floating): gấp gọn thành 1 pill tóm tắt, bấm
  // "Xem" mới mở rộng ra đủ nút — để không chồng cao với dock thao tác.
  const [proposalBarExpanded, setProposalBarExpanded] = useState(false);

  // Trợ lý AI: hồ sơ kỹ năng (SKP) và các đề xuất preview-diff.
  const [skillProfile, setSkillProfile] = useState([]);
  const [aiProposals, setAiProposals] = useState([]);
  const [skillProfileLoading, setSkillProfileLoading] = useState(true);
  // Tab hiện trong cột điều khiển phải: cấu hình, chat AI hoặc hồ sơ kỹ năng.
  // Các panel vẫn mount (ẩn bằng CSS) để không mất trạng thái khi chuyển tab.
  const [skillTab, setSkillTab] = useState("assistant");
  // Cờ "quiz này có câu do AI sinh" → ghi quizzes.source = AI_DIRECT lúc tạo mới.
  const [hasAiContent, setHasAiContent] = useState(false);
  // Nắp undo cho thao tác gộp câu AI (mỗi bước = snapshot câu hỏi trước khi gộp).
  const [undoStack, setUndoStack] = useState([]);
  const [showImport, setShowImport] = useState(false);

  // Cấu hình sinh quiz (form có cấu trúc). Chỉ là state của phiên soạn —
  // không ghi xuống DB; lưu quiz vẫn dùng luồng create/update hiện có.
  const [generationConfig, setGenerationConfig] = useState(() => createDefaultGenerationConfig(detail));
  const [generating, setGenerating] = useState(false);
  // Gia sư đã tự chỉnh cấu hình → không tự đồng bộ lại khi catalog kỹ năng tải xong.
  const configTouchedRef = useRef(false);

  // Đồng bộ `questions` để handler onDrafts đọc được giá trị mới nhất (tránh closure).
  const questionsRef = useRef(questions);
  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  const pendingQuestions = useMemo(() => buildPendingQuestions(questions), [questions]);

  // Danh sách kỹ năng chung (ô chọn cho từng câu).
  useEffect(() => {
    if (!token) return;
    apiGetClassSkills(token, classId)
      .then((items) => {
        const list = items || [];
        setSkills(list);
        if (!configTouchedRef.current) {
          setGenerationConfig((current) => ({
            ...current,
            skills: [],
            description: current.description || detail?.title || "",
          }));
        }
      })
      .catch(() => setSkills([]));
  }, [token, classId]);

  // --- Split-pane: chiều cao khả dụng cho vùng nội dung ---
  // Trên desktop, trang soạn quiz dùng mô hình 2 cột độc lập: cột trái tự
  // cuộn, cột phải (panel chat AI) đứng yên. Để trang KHÔNG còn cuộn được
  // (kể cả ở đầu/cuối), chiều cao trang phải khớp chính xác chiều cao vùng
  // cuộn. Tính bằng: clientHeight(vùng cuộn) - vị trí đầu trang - padding
  // đáy của lớp bọc. Nếu dư/chênh, vùng cuộn sẽ cuộn được và mọi khối bên
  // trong trôi theo ở hai đầu — đây là lý do phải đo chứ không hardcode theo vh.
  const pageRef = useRef(null);
  const [pageHeight, setPageHeight] = useState(null);

  useLayoutEffect(() => {
    const el = pageRef.current;
    if (!el) return;

    const measure = () => {
      // Chỉ áp dụng split-pane ở desktop; mobile dùng luồng cuộn của trang.
      if (window.innerWidth < 1024) {
        setPageHeight(null);
        return;
      }
      // Vùng cuộn thật là <main> của AppShell (không phải window).
      const scroller = el.closest("main");
      if (!scroller) {
        setPageHeight(null);
        return;
      }
      const scrollerRect = scroller.getBoundingClientRect();

      // Lớp bọc có padding của AppShell (px-4 py-6 lg:py-8) — cần trừ
      // padding đáy vì nó nằm SAU trang trong luồng, nếu quên thì vùng cuộn
      // dư đúng bằng padding và trang cuộn được.
      let padBottom = 0;
      for (let n = el.parentElement; n && n !== scroller; n = n.parentElement) {
        const pb = parseFloat(getComputedStyle(n).paddingBottom) || 0;
        if (pb > 0) {
          padBottom = pb;
          break;
        }
      }

      // Vị trí đầu trang tính từ mép trên nội dung của vùng cuộn (cộng lại
      // scrollTop để không phụ thuộc vị trí cuộn hiện tại).
      const offsetTop = el.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop;
      const h = scroller.clientHeight - offsetTop - padBottom;
      setPageHeight(h > 320 ? Math.floor(h) : null);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const scroller = el.closest("main");
    if (scroller) ro.observe(scroller);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [loading, loadError]);

  // Sửa quiz có sẵn (mở bản nháp / bản đã giao để xem & sửa khi còn DRAFT).
  useEffect(() => {
    if (!token || !quizIdParam) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError("");
    apiGetQuiz(token, quizIdParam)
      .then((q) => {
        setExisting(q);
        setTitle(q.title || "");
        setQuestions(
          (q.questions || []).map((it) => ({
            questionId: it.questionId ?? null,
            questionText: it.questionText || "",
            options: [it.optionA || "", it.optionB || "", it.optionC || "", it.optionD || ""],
            correctAnswer: it.correctAnswer || "A",
            explanation: it.explanation || "",
            cefrLevel: it.cefrLevel || "",
            classSkillId: it.classSkillId ?? null,
          }))
        );
      })
      .catch((err) => setLoadError(err.message || "Không thể tải quiz."))
      .finally(() => setLoading(false));
  }, [token, quizIdParam]);

  // Hồ sơ kỹ năng học sinh (drawer SKP, FR-13). Rỗng nếu chưa có dữ liệu.
  useEffect(() => {
    if (!token || !classId) {
      setSkillProfileLoading(false);
      return;
    }
    setSkillProfileLoading(true);
    apiGetSkillProfile(token, classId)
      .then((items) => setSkillProfile(items || []))
      .catch(() => setSkillProfile([]))
      .finally(() => setSkillProfileLoading(false));
  }, [token, classId]);

  const isDraft = !existing || existing.status === "DRAFT";
  const isAssignedQuiz = existing?.status === "ASSIGNED";
  const shouldHideAssistant = hideAssistant || (isEditing && existing != null && !isDraft);
  const canEditQuestions = isDraft || isAssignedQuiz;

  /** AI trả về đề xuất (thêm/sửa/xóa) → chỉ tạo preview-diff, chưa thay đổi form. */
  function handleAiDrafts(drafts, deleteIndexes = []) {
    const hasDrafts = Array.isArray(drafts) && drafts.length > 0;
    const hasDeletes = Array.isArray(deleteIndexes) && deleteIndexes.length > 0;
    if (!hasDrafts && !hasDeletes) return;
    const result = buildProposals(questionsRef.current, hasDrafts ? drafts : [], deleteIndexes);
    result.warnings.forEach((w) => toast.warning(w));
    if (result.proposals.length === 0) return;
    setAiProposals((prev) => [...prev, ...result.proposals]);
    toast.info(`${result.proposals.length} đề xuất AI đang chờ duyệt.`);
  }

  async function generateFromConfig() {
    const config = normalizeGenerationConfig(generationConfig);
    const validation = validateGenerationConfig(config);
    if (validation) {
      toast.warning(validation);
      return;
    }
    setGenerating(true);
    try {
      const result = await apiAiChatQuizStream(token, lessonId, {
        message: buildGenerationMessage(config, skills),
        cefrHint: config.cefr,
        ...(isEditing ? { quizId: Number(quizIdParam) } : {}),
        ...(pendingQuestions.length ? { pendingQuestions } : {}),
      });
      handleAiDrafts(result?.draftQuestions || [], result?.deleteIndexes || []);
      setSkillTab("assistant");
      if (!result?.draftQuestions?.length && !result?.deleteIndexes?.length) {
        toast.info(result?.reply || "AI chưa tạo được câu hỏi theo cấu hình.");
      }
    } catch (err) {
      toast.error(err?.message || "Không thể sinh quiz. Vui lòng thử lại.");
    } finally {
      setGenerating(false);
    }
  }

  function updateGenerationConfig(next) {
    configTouchedRef.current = true;
    setGenerationConfig(next);
  }

  function applyProposalsWithStatus(proposals) {
    const accepted = proposals.filter((p) => p.status === "ACCEPTED");
    if (accepted.length === 0) return;
    const before = questionsRef.current;
    const result = applyProposals(before, accepted);
    setUndoStack((prev) => [...prev.slice(-9), before]);
    questionsRef.current = result.questions;
    setQuestions(result.questions);
    setHasAiContent(true);
  }

  function updateProposal(id, status) {
    const next = aiProposals.map((p) => (p.id === id ? { ...p, status } : p));
    applyProposalsWithStatus(next.filter((p) => p.id === id));
    setAiProposals((prev) => prev.filter((p) => p.id !== id));
    toast.success(status === "ACCEPTED" ? "Đã đồng ý đề xuất AI." : "Đã từ chối đề xuất AI.");
  }

  function decideAllProposals(status) {
    const next = aiProposals.map((p) => ({ ...p, status }));
    applyProposalsWithStatus(next);
    setAiProposals([]);
    toast.success(status === "ACCEPTED" ? "Đã đồng ý tất cả đề xuất AI." : "Đã từ chối tất cả đề xuất AI.");
  }

  async function handleSkillProposal(proposal) {
    if (!proposal?.name?.trim()) return false;
    try {
      const created = await apiCreateClassSkill(token, classId, {
        name: proposal.name.trim(),
        description: proposal.description || "",
      });
      setSkills((prev) => [...prev.filter((skill) => skill.classSkillId !== created.classSkillId), created]);
      const indexes = Array.isArray(proposal.questionIndexes) ? proposal.questionIndexes : [];
      if (indexes.length > 0) {
        setQuestions((prev) => prev.map((question, index) => (
          indexes.includes(index + 1) && !question.classSkillId
            ? { ...question, classSkillId: created.classSkillId }
            : question
        )));
        toast.success(`Đã thêm kỹ năng "${created.name}" vào lớp và gắn vào bài.`);
      } else {
        toast.success(`Đã thêm kỹ năng "${created.name}" vào lớp. Hãy gắn kỹ năng cho câu hỏi trên form.`);
      }
      return true;
    } catch (err) {
      toast.error(err?.message || "Không thể tạo kỹ năng. Vui lòng thử lại.");
      return false;
    }
  }

  /** Tạo kỹ năng mới từ dropdown "Gắn kỹ năng" và gắn luôn vào câu hỏi đang mở modal. */
  async function handleCreateSkill({ name, description }) {
    try {
      const created = await apiCreateClassSkill(token, classId, { name, description });
      setSkills((prev) => [...prev.filter((skill) => skill.classSkillId !== created.classSkillId), created]);
      if (creatingSkillForIndex != null) {
        updateQuestion(creatingSkillForIndex, { classSkillId: created.classSkillId });
      }
      setCreatingSkillForIndex(null);
      toast.success(`Đã tạo kỹ năng "${created.name}".`);
      return true;
    } catch (err) {
      toast.error(err?.message || "Không thể tạo kỹ năng. Vui lòng thử lại.");
      return false;
    }
  }

  /** Đưa câu hỏi nhập từ JSON vào form (hoàn tác được như câu AI gộp). */
  function handleImport({ title: importedTitle, questions: imported, mode }) {
    const before = questionsRef.current;
    const next = mergeImported(before, imported, mode);
    setUndoStack((prev) => [...prev.slice(-9), before]);
    questionsRef.current = next;
    setQuestions(next);
    // Chỉ điền tiêu đề khi gia sư chưa đặt, tránh ghi đè.
    if (importedTitle && !title.trim()) setTitle(importedTitle);
    setFormError("");
    setQuestionErrors({});
    setShowImport(false);
    toast.success(`Đã nhập ${imported.length} câu hỏi. Hãy kiểm tra lại trước khi lưu.`);
  }

  /** Hoàn tác thao tác gộp câu AI / nhập JSON gần nhất. */
  function handleUndo() {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    questionsRef.current = last;
    setQuestions(last);
    setUndoStack((prev) => prev.slice(0, -1));
    toast.info("Đã hoàn tác thay đổi gần nhất.");
  }

  function discardProposalsForQuestion(idx) {
    setAiProposals((prev) => prev.filter((proposal) => proposal.targetIndex !== idx));
  }

  function updateQuestion(idx, patch) {
    // Gia sư tự sửa câu → preview liên quan trở nên stale, không được ghi đè.
    discardProposalsForQuestion(idx);
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch, aiFromAi: false } : q))
    );
  }

  function updateOption(qIdx, optIdx, value) {
    discardProposalsForQuestion(qIdx);
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const options = [...q.options];
        options[optIdx] = value;
        return { ...q, options, aiFromAi: false };
      })
    );
  }

  function addQuestion() {
    setQuestions((prev) => [...prev, blankQuestion()]);
  }

  function removeQuestion(idx) {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  }

  /** Tổng hợp form → payload chuẩn API (trim + null cho trường rỗng).
   *  Khi có câu do AI gộp, ghi source = AI_DIRECT (chỉ ảnh hưởng khi TẠO mới;
   *  sửa quiz có sẵn giữ nguyên source đã lưu). */
  function buildPayload() {
    return {
      title: title.trim(),
      ...(hasAiContent ? { source: "AI_DIRECT" } : {}),
      questions: questions.map((q) => ({
        ...(q.questionId != null ? { questionId: q.questionId } : {}),
        questionText: q.questionText.trim(),
        optionA: q.options[0].trim(),
        optionB: q.options[1].trim(),
        optionC: q.options[2].trim(),
        optionD: q.options[3].trim(),
        correctAnswer: q.correctAnswer,
        explanation: q.explanation?.trim() || null,
        cefrLevel: q.cefrLevel || null,
        classSkillId: q.classSkillId ?? null,
      })),
    };
  }

  /** Validation phía client (mềm) trước khi gọi API.
   *  Trả về "" (đủ) hoặc { message, index, questionErrors } (thiếu):
   *  index -1 = lỗi cấp tiêu đề; index >= 0 = câu lỗi, kèm map hint inline
   *  cho mỗi câu chưa đủ để "Nhảy tới câu" + tô chip đỏ. */
  function clientValidate() {
    if (!title.trim()) return { message: TITLE_REQUIRED, index: -1, questionErrors: {} };
    if (questions.length === 0)
      return { message: "Quiz cần ít nhất một câu hỏi.", index: -1, questionErrors: {} };
    const perQuestion = {};
    let firstBad = -1;
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        perQuestion[i] = "Nội dung câu hỏi đang trống.";
        if (firstBad === -1) firstBad = i;
      }
      if (q.options.some((o) => !o.trim())) {
        perQuestion[i] = perQuestion[i] || "Lựa chọn A–D chưa đủ.";
        if (firstBad === -1) firstBad = i;
      }
      if (!q.cefrLevel) {
        perQuestion[i] = perQuestion[i] || "Chưa chọn mức CEFR.";
        if (firstBad === -1) firstBad = i;
      }
    }
    if (firstBad !== -1) {
      return {
        message: `Câu ${firstBad + 1}: ${perQuestion[firstBad]}`,
        index: firstBad,
        questionErrors: perQuestion,
      };
    }
    return "";
  }

  function scrollToQuestion(index) {
    document.getElementById(`q-${index}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Vị trí các đề xuất AI đang chờ duyệt, theo thứ tự xuất hiện trong bài:
  // số câu (targetIndex: sửa/xóa câu hiện có, hoặc insertAt: chèn câu mới;
  // insertAt == null nghĩa là chưa gắn vị trí cụ thể, mặc định thêm vào cuối
  // bài nên được quy về `questions.length`).
  const proposalPositions = useMemo(() => {
    if (aiProposals.length === 0) return [];
    return [...new Set(
      aiProposals.map((p) => {
        if (p.targetIndex != null) return p.targetIndex;
        return Number.isInteger(p.insertAt) ? p.insertAt : questions.length;
      })
    )].sort((a, b) => a - b);
  }, [aiProposals, questions.length]);
  const [proposalCursor, setProposalCursor] = useState(0);
  useEffect(() => {
    setProposalCursor(0);
  }, [proposalPositions.length]);

  function scrollToProposalPos(pos) {
    if (pos >= questions.length) {
      // Đề xuất chèn câu mới vào cuối bài: không có câu `q-${pos}` thật
      // (chỉ số 0..length-1) nên trỏ vào anchor riêng của khối này.
      document.getElementById("ai-proposals-end")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      scrollToQuestion(pos);
    }
  }

  /** Nhảy tới đề xuất AI kế tiếp/trước đó (vòng lặp qua toàn bộ vị trí). */
  function jumpToProposal(dir) {
    if (proposalPositions.length === 0) return;
    const next = (proposalCursor + dir + proposalPositions.length) % proposalPositions.length;
    setProposalCursor(next);
    scrollToProposalPos(proposalPositions[next]);
  }

  /** Hiện lỗi nhập liệu và đưa người dùng tới đúng chỗ còn thiếu. */
  function showValidation(validation) {
    setFormError(validation.message);
    setQuestionErrors(validation.questionErrors);
    if (validation.index >= 0) scrollToQuestion(validation.index);
    else if (!title.trim()) document.getElementById("quiz-title")?.focus();
  }

  /** Nút "Giao bài": chỉ mở hộp chọn thời hạn khi quiz đã đủ tiêu đề và câu hỏi. */
  function openAssign() {
    const validation = clientValidate();
    if (validation) {
      showValidation(validation);
      return;
    }
    setFormError("");
    setQuestionErrors({});
    setShowAssign(true);
  }

  /** Lưu (tạo DRAFT mới hoặc sửa). Trả về id quiz (mới hoặc hiện tại). */
  async function persist(forAssign) {
    const payload = buildPayload();
    const validation = clientValidate();
    if (validation) {
      showValidation(validation);
      return null;
    }
    setQuestionErrors({});
    setSaving(true);
    setFormError("");
    try {
      let id = savedId;
      if (id) {
        await apiUpdateQuiz(token, id, payload);
      } else {
        const created = await apiCreateLessonQuiz(token, lessonId, payload);
        id = created.quizId;
        setCreatedId(id);
        setExisting({ ...created, status: "DRAFT" });
      }
      if (forAssign) return id;

      toast.success(isEditing ? "Đã lưu chỉnh sửa quiz." : "Đã lưu quiz nháp.");
      navigate(returnTo);
      return id;
    } catch (err) {
      setFormError(err.message || "Không thể lưu quiz. Vui lòng kiểm tra lại nội dung.");
      setSaving(false);
      return null;
    }
    // finally không dùng: case forAssign trả id về cho handleConfirmAssign tự tắt `saving`.
  }

  const handleSave = () => persist(false);

  /** Lưu nội dung đang có trên form rồi giao bài. */
  const handleConfirmAssign = async () => {
    if (deadline && new Date(deadline) <= new Date()) {
      setFormError("Hạn nộp phải sau thời điểm hiện tại.");
      return;
    }
    setAssigning(true);
    setFormError("");
    try {
      // persist tự bật `saving` sau khi dữ liệu hợp lệ; bật sớm ở đây sẽ làm nút bị khóa khi thiếu dữ liệu.
      const id = await persist(true);
      if (!id) {
        setAssigning(false);
        return;
      }
      await apiAssignQuiz(token, id, {
        deadline: deadline ? new Date(deadline).toISOString() : null,
        tutorNote: tutorNote.trim(),
      });
      setShowAssign(false);
      toast.success("Đã giao quiz cho học sinh.");
      navigate(returnTo);
    } catch (err) {
      setFormError(err.message || "Không thể giao quiz. Vui lòng thử lại.");
      setAssigning(false);
      setSaving(false);
    }
  };

  const previewMeta = useMemo(() => {
    const status = existing?.status;
    return status ? QUIZ_STATUS_META[status] : null;
  }, [existing]);

  const backTo = returnTo;

  // Popover "Nhảy tới câu": đo vị trí nút để đặt popover ngay phía trên,
  // luôn nằm trong khung nhìn (đẩy sát mép khi sát cạnh).
  useLayoutEffect(() => {
    if (!navOpen) {
      setNavPos(null);
      return;
    }
    const place = () => {
      const btn = navFabBtnRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const width = 256; // w-64 của popover
      const margin = 8;
      let left = r.left;
      if (left + width > window.innerWidth - margin) {
        left = window.innerWidth - width - margin;
      }
      if (left < margin) left = margin;
      setNavPos({
        left: `${Math.round(left)}px`,
        bottom: `${Math.round(window.innerHeight - r.top + margin)}px`,
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [navOpen]);

  // Popover "Nhảy tới câu": đóng bằng Esc + click ra ngoài (đúng pattern
  // modal giao bài ở trên).
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  useEffect(() => {
    if (!navOpen) return;
    const onDown = (e) => {
      if (navPopRef.current?.contains(e.target)) return;
      if (navFabRef.current?.contains(e.target)) return;
      setNavOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [navOpen]);

  // Thanh duyệt đề xuất AI: về trạng thái gấp gọn khi hết đề xuất, để lần
  // đề xuất kế tiếp luôn bắt đầu từ pill tóm tắt (không giữ trạng thái mở).
  useEffect(() => {
    if (aiProposals.length === 0) setProposalBarExpanded(false);
  }, [aiProposals.length]);

  // Nhiều hơn 1 câu mới có ý nghĩa điều hướng → tự đóng khi về ≤ 1.
  useEffect(() => {
    if (questions.length <= 1) setNavOpen(false);
  }, [questions.length]);

  /** Nút "Xem danh sách câu hỏi" (icon-only, kèm badge đếm câu lỗi) — mở
      popover lưới chip. Nằm trong dock nổi nên bo tròn hết (pill-in-pill). */
  function renderNavWidget(innerRef, btnRef, { withLabel = false } = {}) {
    const count = questions.length;
    if (count <= 1) return null;
    const errCount = Object.keys(questionErrors).length;
    return (
      <div ref={innerRef} className="relative">
        <button
          ref={btnRef}
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          aria-expanded={navOpen}
          aria-haspopup="true"
          title={`Nhảy tới câu hỏi (${count} câu${errCount ? `, ${errCount} câu lỗi` : ""})`}
          aria-label={`Nhảy tới câu hỏi (${count} câu${errCount ? `, ${errCount} câu lỗi` : ""})`}
          className={clsx(
            "relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border transition active:scale-[0.98]",
            withLabel
              ? "h-9 px-2.5 text-xs font-medium"
              : "h-9 w-9",
            navOpen
              ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          )}
        >
          <ListChecks size={16} />
          {withLabel && "Nhảy tới câu"}
          {errCount > 0 && (
            <span
              className={clsx(
                "flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white",
                withLabel ? "" : "absolute -right-1.5 -top-1.5"
              )}
            >
              {errCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  /** Popover lưới chip số câu (render 1 lần ở cấp trang, qua portal). */
  function renderNavPopover() {
    const count = questions.length;
    if (!navOpen || !navPos || count <= 1) return null;
    const errCount = Object.keys(questionErrors).length;
    return createPortal(
      <div
        ref={navPopRef}
        role="dialog"
        aria-label="Đi tới câu hỏi"
        style={{ bottom: navPos.bottom, left: navPos.left }}
        className="fixed z-[60] w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Câu hỏi ({count})
          </p>
          <button
            type="button"
            onClick={() => setNavOpen(false)}
            aria-label="Đóng (Esc)"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={12} />
          </button>
        </div>
        <div className="grid max-h-56 grid-cols-6 gap-1.5 overflow-y-auto">
          {questions.map((q, i) => {
            const hasErr = Boolean(questionErrors[i]);
            const complete = isQuestionComplete(q);
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  scrollToQuestion(i);
                  setNavOpen(false);
                }}
                title={`Câu ${i + 1}`}
                aria-label={`Câu ${i + 1}${hasErr ? " (chưa đủ)" : complete ? " (đã đủ)" : ""}`}
                className={clsx(
                  "flex h-7 items-center justify-center gap-1 rounded-full text-xs font-semibold transition active:scale-[0.96]",
                  hasErr
                    ? "bg-rose-100 text-rose-700 ring-1 ring-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800"
                    : complete
                      ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/70"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                )}
              >
                {hasErr ? <AlertCircle size={12} /> : complete ? <Check size={12} /> : i + 1}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
          {errCount > 0
            ? "Xanh lá = đã đủ · đỏ = chưa đủ (lỗi validate)"
            : "Xanh lá = đã đủ · xám = chưa đủ"}
        </p>
      </div>,
      document.body
    );
  }

  function renderActions(compact = false) {
    const btnWidth = compact ? "" : "w-full sm:w-auto";
    return (
      <>
        {undoStack.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleUndo}
            title="Hoàn tác thay đổi vừa áp dụng"
            aria-label="Hoàn tác thay đổi vừa áp dụng"
            className={clsx(btnWidth, compact && "rounded-full")}
          >
            <Undo2 size={14} />
          </Button>
        )}
        {isEditing && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSave}
            disabled={saving || assigning}
            className={clsx(btnWidth, compact && "rounded-full")}
          >
            {saving ? "Đang lưu..." : (
              <>
                <Save size={14} /> Lưu thay đổi
              </>
            )}
          </Button>
        )}
        {!isEditing && isDraft && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSave}
            disabled={saving || assigning}
            className={clsx(btnWidth, compact && "rounded-full")}
          >
            {saving ? "Đang lưu..." : (
              <>
                <Save size={14} /> Lưu nháp
              </>
            )}
          </Button>
        )}
        <Button
          size="sm"
          onClick={openAssign}
          disabled={!isDraft || assigning || saving}
          title={!isDraft ? "Chỉ bản nháp mới có thể giao bài" : "Giao quiz cho học sinh"}
          className={clsx(btnWidth, compact && "rounded-full")}
        >
          <Send size={14} /> Giao bài
        </Button>
      </>
    );
  }

  /** Dock nổi kiểu pill (Figma/Notion-style): gộp "xem danh sách câu hỏi",
      hoàn tác, lưu và giao bài vào 1 thanh bo tròn, kính mờ, lơ lửng ngay
      dưới danh sách câu hỏi — không chiếm thêm chiều cao cố định của trang. */
  function renderDock() {
    return (
      <div className="mx-auto flex max-w-full items-center gap-1 rounded-full border border-slate-200/80 bg-white/90 p-1.5 shadow-lg shadow-slate-900/10 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-900/90 dark:shadow-black/40">
        {renderNavWidget(navFabRef, navFabBtnRef)}
        {questions.length > 1 && (
          <div className="h-6 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />
        )}
        {renderActions(true)}
      </div>
    );
  }

  // Modal giao bài: đóng bằng phím Escape khi mở.
  useEffect(() => {
    if (!showAssign) return;
    const onKey = (e) => {
      if (e.key === "Escape") setShowAssign(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showAssign]);


  return (
    <div
      ref={pageRef}
      className={clsx(
        // Desktop: chiều cao cố định = khung nhìn → 2 khối flex (dải meta
        // slim / vùng nội dung cuộn nội bộ). Nút hành động nằm trong footer
        // khung tab phải (cột đứng yên). Mobile: luồng cuộn bình thường.
        pageHeight ? "flex flex-col gap-4" : "space-y-5"
      )}
      style={pageHeight ? { height: pageHeight } : undefined}
    >
      {formError && (
        <div
          role="alert"
          className="flex shrink-0 items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0 text-rose-500" />
          <div className="flex-1">
            {formError}
            {Object.keys(questionErrors).length > 0 && (
              <button
                type="button"
                onClick={() => scrollToQuestion(Math.min(...Object.keys(questionErrors).map(Number)))}
                className="ml-2 font-semibold underline decoration-rose-300 underline-offset-2 hover:text-rose-800 dark:hover:text-rose-200"
              >
                Nhảy tới câu
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setFormError("");
              setQuestionErrors({});
            }}
            className="text-rose-400 hover:text-rose-600"
            aria-label="Đóng thông báo lỗi"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {loading ? (
        <Card className="space-y-3">
          <div className="h-6 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-9 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        </Card>
      ) : loadError ? (
        <Card className="p-6 text-center">
          <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{loadError}</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => navigate(backTo)}>
            Quay lại
          </Button>
        </Card>
      ) : (
        <div
          className={clsx(
            "grid gap-5",
            !shouldHideAssistant && "lg:grid-cols-5",
            pageHeight && "min-h-0 flex-1 grid-rows-1"
          )}
        >
          {/* Cột trái (3/5): form. Khi split-pane bật (desktop), cột này cuộn
              nội bộ theo chiều cao đã đo; trang ngoài không cuộn ở desktop. */}
          <div
            className={clsx(
              "space-y-4",
              !shouldHideAssistant && "lg:col-span-3",
              pageHeight && "min-h-0 lg:overflow-y-auto lg:pr-2"
            )}
          >
            {/* Dải meta slim (thay cho header cũ): link quay lại + tiêu đề +
                badge trạng thái ở dòng 1; ngữ cảnh (tên bài giảng / hạn làm)
                ở dòng 2 chỉ khi có; cảnh báo "chỉ xem" ở dòng 3 khi quiz
                không còn nháp. Tất cả giữ nguyên nội dung header cũ, chỉ nén
                chiều cao. */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <Link
                  to={backTo}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <ArrowLeft size={14} /> Quay lại
                </Link>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  {isEditing ? "Sửa quiz" : "Soạn quiz"}
                </span>
                {previewMeta ? (
                  <Badge tone={previewMeta.tone}>{previewMeta.label}</Badge>
                ) : (
                  <Badge tone="amber">Nháp</Badge>
                )}
              </div>
              {detail?.title && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Bài giảng: {detail.title}
                </p>
              )}
              {!isDraft && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Quiz đã {previewMeta?.label?.toLowerCase() || "được xử lý"} — có thể sửa nội dung các câu hiện có, không thêm/xóa câu và không giao lại.
                </p>
              )}
            </div>

            <Card className="space-y-3 p-5">
              <div>
                <label
                  htmlFor="quiz-title"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Tiêu đề quiz <span className="text-rose-500">*</span>
                </label>
                <input
                  id="quiz-title"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError === TITLE_REQUIRED && e.target.value.trim()) setFormError("");
                  }}
                  placeholder="VD: Quiz ôn tập Past Simple"
                  disabled={!canEditQuestions}
                  aria-invalid={formError === TITLE_REQUIRED}
                  aria-describedby={formError === TITLE_REQUIRED ? "quiz-title-error" : undefined}
                  className={clsx(inputClass, formError === TITLE_REQUIRED && "border-rose-500!")}
                />
                {formError === TITLE_REQUIRED && (
                  <p id="quiz-title-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {TITLE_REQUIRED}
                  </p>
                )}
              </div>
            </Card>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {questions.length} câu hỏi
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowImport(true)}
                    disabled={!isDraft}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950"
                  >
                    <FileJson size={14} /> Nhập từ JSON
                  </button>
                  <button
                    type="button"
                    onClick={addQuestion}
                    disabled={!isDraft}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950"
                  >
                    <Plus size={14} /> Thêm câu
                  </button>
                </div>
              </div>

              {questions.map((q, i) => (
                <Card
                  key={i}
                  id={`q-${i}`}
                  className={clsx(
                    "space-y-3 scroll-mt-24 p-4",
                    // Viền violet nhạt cho câu do AI vừa gộp — gia sư nhận ra
                    // câu nào mới đến từ AI để kiểm tra kỹ hơn.
                    q.aiFromAi &&
                      "border-violet-300 bg-violet-50/40 dark:border-violet-800 dark:bg-violet-950/20"
                  )}
                >
                  {aiProposals
                    .filter((p) => p.targetIndex === i || p.insertAt === i)
                    .map((proposal) => (
                      <ProposalDiff
                        key={proposal.id}
                        proposal={proposal}
                        skills={skills}
                        totalQuestions={questions.length}
                        onDecision={(status) => updateProposal(proposal.id, status)}
                      />
                    ))}

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                        {i + 1}
                      </span>
                      <ListChecks size={15} className="text-slate-400" />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeQuestion(i)}
                      disabled={!isDraft}
                      title="Xóa câu"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={q.questionText}
                    onChange={(e) => updateQuestion(i, { questionText: e.target.value })}
                    disabled={!canEditQuestions}
                    placeholder="Nhập nội dung câu hỏi..."
                    aria-label={`Nội dung câu hỏi ${i + 1}`}
                    className={inputClass}
                  />

                  {/* 4 lựa chọn + radio đáp án đúng */}
                  <div className="space-y-2">
                    {ANSWER_LETTERS.map((letter, optIdx) => (
                      <div key={letter} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`answer-${i}`}
                          checked={q.correctAnswer === letter}
                          onChange={() => updateQuestion(i, { correctAnswer: letter })}
                          disabled={!canEditQuestions}
                          className="shrink-0 accent-blue-600 dark:accent-cyan-400"
                          aria-label={`Đáp án đúng là ${letter}`}
                        />
                        <input
                          value={q.options[optIdx]}
                          onChange={(e) => updateOption(i, optIdx, e.target.value)}
                          disabled={!canEditQuestions}
                          placeholder={`Lựa chọn ${letter}`}
                          aria-label={`Lựa chọn ${letter} — câu ${i + 1}`}
                          className={inputClass}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Lỗi validate của câu (hiện khi lưu thất bại) */}
                  {questionErrors[i] && (
                    <p role="alert" className="rounded-md bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                      {questionErrors[i]}
                    </p>
                  )}

                  {/* Giải thích + CEFR + kỹ năng */}
                  <div>
                    <label
                      htmlFor={`q-${i}-explanation`}
                      className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
                    >
                      Giải thích (tuỳ chọn)
                    </label>
                    <textarea
                      id={`q-${i}-explanation`}
                      rows={3}
                      value={q.explanation}
                      onChange={(e) => updateQuestion(i, { explanation: e.target.value })}
                      disabled={!canEditQuestions}
                      placeholder="Lý do đáp án đúng..."
                      className={clsx(inputClass, "resize-y")}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`q-${i}-cefr`}
                        className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
                      >
                        Mức CEFR <span className="text-rose-500">*</span>
                      </label>
                      <select
                        id={`q-${i}-cefr`}
                        value={q.cefrLevel}
                        onChange={(e) => updateQuestion(i, { cefrLevel: e.target.value })}
                        disabled={!canEditQuestions}
                        aria-invalid={!q.cefrLevel}
                        className={clsx(inputClass, !q.cefrLevel && "border-rose-500!")}
                      >
                        <option value="">-- Chọn mức CEFR --</option>
                        {CEFR_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor={`q-${i}-skill`}
                          className="block text-xs font-medium text-slate-500 dark:text-slate-400"
                        >
                          Gắn kỹ năng (tuỳ chọn)
                        </label>
                        {canEditQuestions && (
                          <button
                            type="button"
                            onClick={() => setCreatingSkillForIndex(i)}
                            className="flex shrink-0 cursor-pointer items-center gap-0.5 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                          >
                            <Plus size={12} /> Tạo skill mới
                          </button>
                        )}
                      </div>
                      <select
                        id={`q-${i}-skill`}
                        value={q.classSkillId ?? ""}
                        onChange={(e) => updateQuestion(i, { classSkillId: e.target.value ? Number(e.target.value) : null })}
                        disabled={!canEditQuestions}
                        className={inputClass}
                      >
                        <option value="">Chưa gắn skill</option>
                        {skills.map((sk) => (
                          <option key={sk.classSkillId} value={sk.classSkillId}>
                            {sk.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </Card>
              ))}

              {aiProposals.some((p) => p.targetIndex == null && (!Number.isInteger(p.insertAt) || p.insertAt >= questions.length)) && (
                <div id="ai-proposals-end" className="scroll-mt-24 space-y-3">
                  {aiProposals
                    .filter((p) => p.targetIndex == null && (!Number.isInteger(p.insertAt) || p.insertAt >= questions.length))
                    .map((proposal) => (
                      <ProposalDiff
                        key={proposal.id}
                        proposal={proposal}
                        skills={skills}
                        totalQuestions={questions.length}
                        onDecision={(status) => updateProposal(proposal.id, status)}
                      />
                    ))}
                </div>
              )}

              {questions.length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400 dark:border-slate-700">
                  Chưa có câu hỏi nào.
                </p>
              )}
            </div>

            {/* Dock nổi (floating glass dock): "xem danh sách câu hỏi",
                hoàn tác, lưu và giao bài gộp vào 1 pill bo tròn, kính mờ,
                lơ lửng ngay dưới danh sách câu hỏi — không chiếm thêm
                chiều cao cố định của trang. Khi có đề xuất AI chờ duyệt,
                1 pill tóm tắt xếp ngay trên; bấm vào mới mở rộng ra đủ
                nút, để không chồng cao với dock thao tác chính. */}
            <div className="sticky bottom-3 z-30 mt-2 flex flex-col items-center gap-2 pt-2">
              {aiProposals.length > 0 && (
                proposalBarExpanded ? (
                  <div className="mx-auto flex w-full max-w-2xl flex-col gap-2.5 rounded-2xl border border-blue-200/90 bg-white/95 px-4 py-2.5 shadow-lg shadow-slate-900/10 backdrop-blur-md dark:border-blue-800/70 dark:bg-slate-900/95 dark:shadow-black/40 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Badge tone="amber" size="xs" className="shrink-0">
                        {aiProposals.length} chờ duyệt
                      </Badge>
                      <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                        Đề xuất AI đang chờ quyết định
                      </p>
                      {proposalPositions.length > 1 && (
                        <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-blue-200 bg-white px-1 dark:border-blue-800 dark:bg-slate-900">
                          <button
                            type="button"
                            onClick={() => jumpToProposal(-1)}
                            title="Đề xuất trước"
                            aria-label="Đề xuất trước"
                            className="rounded p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950"
                          >
                            <ChevronUp size={14} />
                          </button>
                          <span className="min-w-[2.5rem] text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {proposalCursor + 1}/{proposalPositions.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => jumpToProposal(1)}
                            title="Đề xuất kế tiếp"
                            aria-label="Đề xuất kế tiếp"
                            className="rounded p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950"
                          >
                            <ChevronDown size={14} />
                          </button>
                        </div>
                      )}
                      {proposalPositions.length === 1 && (
                        <button
                          type="button"
                          onClick={() => jumpToProposal(0)}
                          className="shrink-0 rounded-lg border border-blue-200 bg-white px-2 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-blue-950"
                        >
                          Xem đề xuất
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setProposalBarExpanded(false)}
                        title="Thu gọn"
                        aria-label="Thu gọn thanh duyệt đề xuất"
                        className="ml-auto shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <ChevronDown size={14} />
                      </button>
                    </div>
                    <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:items-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => decideAllProposals("REJECTED")}
                        className="justify-center border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/70 dark:text-rose-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                      >
                        <X size={14} />
                        Từ chối tất cả
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => decideAllProposals("ACCEPTED")}
                        className="justify-center bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                      >
                        <Check size={14} />
                        Đồng ý tất cả ({aiProposals.length})
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setProposalBarExpanded(true)}
                    className="mx-auto flex items-center gap-2 rounded-full border border-blue-200/90 bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-lg shadow-slate-900/10 backdrop-blur-md transition active:scale-[0.98] dark:border-blue-800/70 dark:bg-slate-900/95 dark:text-slate-200 dark:shadow-black/40"
                  >
                    <Badge tone="amber" size="xs">{aiProposals.length} chờ duyệt</Badge>
                    Đề xuất AI
                    <ChevronUp size={13} className="text-slate-400" />
                  </button>
                )
              )}
              {renderDock()}
            </div>
          </div>

          {/* Cột phải (2/5): "bảng điều khiển" cao bằng cột trái.
              - Split-pane bật: cột cao đúng chiều cao vùng nội dung, KHÔNG
                sticky → đứng yên hoàn toàn, không di chuyển khi cuộn.
              - flex-col + flex-1 cho chat → chat chiếm phần dư, tự cuộn nội bộ.
              - Ngoài split-pane (mobile): theo luồng trang, chat cao cố định. */}
          {!shouldHideAssistant && (
            <div
              className={clsx(
                "flex flex-col gap-4 lg:col-span-2",
                pageHeight && "min-h-0 lg:h-full"
              )}
            >
            {/* Khung tab duy nhất của cột phải: "Trợ lý AI" | "Hồ sơ kỹ năng".
                Cả hai panel cùng nằm trong MỘT khung cao cố định, chuyển tab
                bằng CSS toggle → không có gì xê dịch, chat không bị reset. */}
            <div className="flex h-[520px] min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:h-auto lg:min-h-0 lg:flex-1">
              {/* Tab bar — cao cố định, không đổi theo tab đang chọn. */}
              <div
                role="tablist"
                aria-label="Cột điều khiển phải"
                className="flex shrink-0 items-center gap-1 border-b border-slate-200 px-2 pt-2 dark:border-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={skillTab === "config"}
                  onClick={() => setSkillTab("config")}
                  className={clsx(
                    "flex items-center gap-2 rounded-t-lg border-b-2 px-3 py-2 text-sm font-medium transition",
                    "cursor-pointer active:scale-[0.98]",
                    skillTab === "config"
                      ? "border-blue-600 text-blue-700 dark:border-cyan-400 dark:text-cyan-300"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  )}
                >
                  <Wand2 size={15} /> Cấu hình
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={skillTab === "assistant"}
                  onClick={() => setSkillTab("assistant")}
                  className={clsx(
                    "flex items-center gap-2 rounded-t-lg border-b-2 px-3 py-2 text-sm font-medium transition",
                    "cursor-pointer active:scale-[0.98]",
                    skillTab === "assistant"
                      ? "border-blue-600 text-blue-700 dark:border-cyan-400 dark:text-cyan-300"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  )}
                >
                  <Bot size={15} />
                  Trợ lý AI
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={skillTab === "skills"}
                  onClick={() => setSkillTab("skills")}
                  className={clsx(
                    "flex items-center gap-2 rounded-t-lg border-b-2 px-3 py-2 text-sm font-medium transition",
                    "cursor-pointer active:scale-[0.98]",
                    skillTab === "skills"
                      ? "border-violet-600 text-violet-700 dark:border-violet-400 dark:text-violet-300"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  )}
                >
                  <BarChart3 size={15} />
                  Hồ sơ kỹ năng
                  {skillProfileLoading ? (
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-400" />
                  ) : skillProfile.length > 0 ? (
                    <Badge tone="violet" size="xs">{skillProfile.length}</Badge>
                  ) : null}
                </button>
              </div>

              {/* Thân tab: các panel luôn mount, ẩn/hiện bằng CSS. */}
              <div className="min-h-0 flex-1">
                <QuizGenerationConfigPanel
                  config={generationConfig}
                  skills={skills}
                  busy={generating}
                  disabled={!isDraft}
                  onChange={updateGenerationConfig}
                  onGenerate={generateFromConfig}
                  render={skillTab === "config"}
                />
                <QuizAiAssistant
                  token={token}
                  lessonId={lessonId}
                  quizId={isEditing ? Number(quizIdParam) : undefined}
                  pendingQuestions={pendingQuestions}
                  onDrafts={handleAiDrafts}
                  onSkillProposal={handleSkillProposal}
                  render={skillTab === "assistant"}
                  keepHeader
                />
                <div className={clsx("h-full", skillTab === "skills" ? "block" : "hidden")}>
                  <SkillProfilePanel items={skillProfile} loading={skillProfileLoading} />
                </div>
              </div>

            </div>
          </div>
          )}
        </div>
      )}

      {/* Popover "Nhảy tới câu" — render 1 lần ở cấp trang (portal). */}
      {renderNavPopover()}

      {/* Modal xác nhận giao bài */}
      {showAssign && (        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-50">Giao quiz</h4>
                <p className="text-[11px] text-slate-400">Học sinh nhận thông báo khi giao bài.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAssign(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Đóng (Esc)"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300">
              Học sinh sẽ nhận được thông báo. Quá hạn vẫn làm được nhưng bị ghi là nộp muộn.
            </p>

            <label className="block text-xs font-semibold text-slate-900 dark:text-white">
              Hạn nộp (không bắt buộc)
              <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:[color-scheme:dark]" />
            </label>
            <label className="block text-xs font-semibold text-slate-900 dark:text-white">
              Lời dặn cho học sinh (không bắt buộc)
              <textarea rows={3} maxLength={500} value={tutorNote} onChange={(e) => setTutorNote(e.target.value)}
                placeholder="Ví dụ: Xem lại slide trang 3–5 trước khi làm."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
            </label>

            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={() => setShowAssign(false)} type="button">
                Hủy
              </Button>
              <Button size="sm" onClick={handleConfirmAssign} disabled={assigning} type="button">
                {assigning ? "Đang giao..." : (
                  <>
                    <Check size={14} /> Xác nhận giao
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showImport && (
        <QuizImportModal
          skills={skills}
          defaultTopic={detail?.title}
          hasQuestions={pendingQuestions.length > 0}
          onImport={handleImport}
          onClose={() => setShowImport(false)}
        />
      )}

      {creatingSkillForIndex != null && (
        <CreateSkillModal
          onCreate={handleCreateSkill}
          onClose={() => setCreatingSkillForIndex(null)}
        />
      )}
    </div>
  );
}
