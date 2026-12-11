import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Loader2, Send, RotateCw, AlertCircle } from "lucide-react";
import clsx from "clsx";
import Button from "../ui/Button";
import { apiAiChatQuizStream } from "../../lib/quizApi";

/**
 * Panel trò chuyện với trợ lý AI soạn quiz (FR-13, UC-T06) — gọi backend thật.
 * Nhận xét + bộ câu đề xuất của AI được hiển thị ngay trong chat (thẻ câu hỏi đầy đủ) và đẩy lên cha qua
 * {@code onDrafts} để gộp vào form.
 *
 * Chat stateless phía client: mỗi lượt gửi kèm tối đa 10 tin gần nhất.
 * Timeout/ lỗi mạng → hiện nút "Thử lại" (UC-T06 bước 4a).
 *
 * Khi nhúng trong khung tab (cột phải của trang soạn quiz), nhận thêm:
 * - {@code render}: false → ẩn bằng display:none (VẪN mount, không unmount).
 *   Chuyển tab chat ⇄ hồ sơ kỹ năng không reset tin nhắn/draft và không gọi
 *   lại API; tab hiện là CSS toggle nên khung tab cao cố định, không xê dịch.
 * - {@code keepHeader}: ẩn header "Trợ lý AI" riêng (bỏ border dưới) vì tab
 *   bar của khung đã mang tiêu đề.
 * - {@code pendingQuestions}: trọn bộ câu hỏi đang có trên form gia sư — gửi
 *   kèm để AI nhìn thấy bài đang soạn (kể cả câu vừa gộp chưa lưu) và hiểu
 *   "câu số k" khi gia sư yêu cầu sửa. Không có trong DB nếu quiz chưa lưu.
 */
const MAX_RECENT = 10;

/** Gợi ý bắt đầu nhanh khi chat trống — click là gửi luôn. */
const QUICK_PROMPTS = [
  "Tạo 5 câu B1 thì quá khứ",
  "Đa dạng thêm kỹ năng",
  "Giảm độ khó các câu đang có",
];

export default function QuizAiAssistant({
  token,
  lessonId,
  quizId,
  pendingQuestions,
  generationConfig,
  onDrafts,
  onSkillProposal,
  render = true,
  keepHeader = false,
}) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  // Ref giữ bản `pendingQuestions` mới nhất — tránh re-render mỗi lần gia sư
  // gõ vào form, nhưng vẫn gửi được trạng thái form tại thời điểm bấm Gửi.
  const pendingRef = useRef(pendingQuestions);
  useEffect(() => {
    pendingRef.current = pendingQuestions;
  }, [pendingQuestions]);

  const recentMessages = useMemo(
    () =>
      messages
        .filter((m) => !m.error && m.text)
        .slice(-MAX_RECENT)
        .map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text })),
    [messages]
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  // Ô nhập tự giãn theo nội dung (tối đa qua max-h ở class), về lại 1 dòng
  // sau khi gửi (draft bị setDraft("") reset).
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  async function send(text, opts) {
    const hidden = !!(opts && opts.hidden);
    const trimmed = (text ?? "").trim();
    if (!trimmed || thinking) return;
    // hidden: tin nhắn hệ thống tự gửi tiếp (ví dụ sau khi gia sư xác nhận
    // skill) — vẫn gửi lên AI và tính vào lịch sử hội thoại như bình thường,
    // chỉ KHÔNG hiện bong bóng chat vì nó không phải lời gia sư tự gõ.
    const userMsg = { id: `u-${Date.now()}`, role: "user", text: trimmed, hidden };
    const streamId = `a-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: streamId, role: "assistant", text: "", streaming: true, statusText: "Đang kết nối..." },
    ]);
    setDraft("");
    setError("");
    setThinking(true);

    try {
      const pending = pendingRef.current;
      const res = await apiAiChatQuizStream(
        token,
        lessonId,
        {
          message: trimmed,
          ...(generationConfig?.cefr ? { cefrHint: generationConfig.cefr } : {}),
          ...(quizId ? { quizId } : {}),
          ...(recentMessages.length ? { recentMessages } : {}),
          // Gửi kèm bài đang soạn để AI hiểu "câu số k" và không sinh câu trùng.
          ...(pending?.length ? { pendingQuestions: pending } : {}),
        },
        {
          onStatus: (st) => {
            if (!st?.message) return;
            setMessages((prev) =>
              prev.map((m) => (m.id === streamId ? { ...m, statusText: st.message } : m))
            );
          },
          onReplyDelta: (delta) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamId ? { ...m, text: (m.text || "") + delta } : m
              )
            );
          },
        }
      );
      const hasDrafts = Array.isArray(res?.draftQuestions) && res.draftQuestions.length > 0;
      const deleteIndexes = Array.isArray(res?.deleteIndexes) ? res.deleteIndexes : [];
      const hasDeletes = deleteIndexes.length > 0;
      // Khi AI đề xuất skill MỚI: giữ câu hỏi đã soạn lại, chưa đẩy vào hàng
      // đợi duyệt — gia sư phải quyết định skill trước (giống coding agent xin
      // phép trước khi tạo resource mới), rồi mới thấy & duyệt câu hỏi.
      const isNewSkillProposal = res?.skillAction === "PROPOSE_NEW";
      const finalText =
        res?.reply ||
        (hasDrafts || hasDeletes
          ? "Đã tạo bản xem trước. Hãy kiểm tra diff và chọn đề xuất trước khi áp dụng."
          : "AI chưa đề xuất câu mới — hãy mô tả cụ thể hơn (chủ điểm, độ khó, số câu).");

      setMessages((prev) =>
        prev.map((m) =>
          m.id === streamId
            ? {
                ...m,
                text: finalText,
                streaming: false,
                statusText: "",
                questions: hasDrafts ? res.draftQuestions : [],
                skillProposal: res?.proposedSkill || null,
                skillAction: res?.skillAction || "NONE",
                skillDecision: isNewSkillProposal
                  ? "pending"
                  : res?.skillAction === "CONFIRM_NEW"
                    ? "created"
                    : undefined,
                pendingDrafts: isNewSkillProposal ? res.draftQuestions || [] : undefined,
                pendingDeleteIndexes: isNewSkillProposal ? deleteIndexes : undefined,
              }
            : m
        )
      );
      if (!isNewSkillProposal && (hasDrafts || hasDeletes)) {
        onDrafts?.(res.draftQuestions || [], deleteIndexes);
      }
      if (res?.skillAction === "CONFIRM_NEW") {
        onSkillProposal?.({ ...res.proposedSkill, confirmed: true });
      }
    } catch (err) {
      // Timeout / lỗi mạng / AI không khả dụng → cho phép thử lại (4a).
      const errText = err?.message || "Dịch vụ AI đang không khả dụng.";
      setError(errText);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === streamId
            ? {
                id: `e-${Date.now()}`,
                role: "assistant",
                text: "",
                error: err?.message || "Dịch vụ AI đang không khả dụng. Vui lòng thử lại sau ít phút.",
              }
            : m
        )
      );
    } finally {
      setThinking(false);
    }
  }

  function handleSend() {
    send(draft);
  }

  function retry() {
    // Nhắn lại tin user gần nhất.
    const lastUser = [...messages].reverse().find((m) => m.role === "user" && !m.error);
    if (lastUser) send(lastUser.text);
    else setError("");
  }

  function editSkillProposal(messageId, patch) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, skillProposal: { ...m.skillProposal, ...patch } } : m
      )
    );
  }

  async function decideSkillProposal(messageId, action, proposal) {
    const msg = messages.find((m) => m.id === messageId);
    const pendingDrafts = msg?.pendingDrafts || [];
    const pendingDeleteIndexes = msg?.pendingDeleteIndexes || [];
    // Câu hỏi đã soạn cùng lượt với đề xuất skill chỉ được đẩy vào hàng đợi
    // duyệt SAU KHI gia sư quyết định skill (xác nhận hoặc bỏ qua) — không
    // gọi lại AI, chỉ áp dụng dữ liệu đã có sẵn từ lượt soạn ban đầu.
    if (pendingDrafts.length || pendingDeleteIndexes.length) {
      onDrafts?.(pendingDrafts, pendingDeleteIndexes);
    }
    if (action === "skipped") {
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, skillDecision: "skipped" } : m)));
      return;
    }
    const ok = await onSkillProposal?.({ ...proposal, confirmed: true });
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, skillDecision: ok ? "created" : "pending" } : m))
    );
    // Skill vừa được TẠO THẬT trong lớp (ghi DB) — lúc đề xuất, AI chủ động
    // chưa soạn câu hỏi (prompt.py quy tắc 4) vì skill chưa tồn tại. Giờ mới
    // yêu cầu AI soạn, lúc này danh sách skill ACTIVE của lớp đã có skill
    // này nên AI gắn đúng class_skill_id thật, không phải đoán/để trống.
    // Chỉ gửi khi lượt đề xuất chưa có sẵn câu hỏi nào (phòng model lỡ vẫn
    // soạn kèm) để không tạo trùng. Gửi "hidden" vì đây là hành động hệ
    // thống tự tiếp nối sau khi gia sư bấm nút, KHÔNG phải lời gia sư gõ —
    // không hiện bong bóng chat giả danh gia sư.
    const name = (proposal?.name || "").trim();
    if (ok && pendingDrafts.length === 0 && pendingDeleteIndexes.length === 0) {
      send(
        "Đã tạo kỹ năng \"" + name + "\" xong. Hãy soạn câu hỏi theo đúng yêu cầu lúc trước, gắn vào kỹ năng này.",
        { hidden: true }
      );
    }
  }

  return (
    <div className={clsx("flex h-full min-h-0 flex-col", !render && "hidden")}>
      {/* Header */}
      {keepHeader ? null : (
        <div className="flex items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
            <Bot size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">Trợ lý AI</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              Soạn &amp; yêu cầu AI chỉnh sửa câu hỏi
            </p>
          </div>
        </div>
      )}

      {/* Message list */}
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="rounded-lg border border-dashed border-slate-300 p-4 text-xs text-slate-400 dark:border-slate-700">
              Mô tả yêu cầu để AI soạn câu hỏi. AI bám theo hồ sơ kỹ năng của học sinh.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => send(p)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:bg-blue-950 dark:hover:text-blue-300"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages
          .filter((m) => !m.hidden)
          .map((m) =>
            m.error ? (
              <div
                key={m.id}
                className="ml-auto max-w-[95%] rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm dark:border-rose-900/60 dark:bg-rose-950/40"
              >
                <div className="flex items-start gap-2 text-rose-700 dark:text-rose-300">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>{m.error}</span>
                </div>
              </div>
            ) : (
              <div key={m.id} className={m.role === "user" ? "ml-auto max-w-[92%]" : "max-w-[95%]"}>
                <div
                  className={
                    m.role === "user"
                      ? "ml-auto rounded-xl bg-blue-600 px-3 py-2 text-sm text-white"
                      : "rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }
                >
                  {m.text}
                  {m.streaming && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-400">
                      <Loader2 size={12} className="animate-spin" />
                      <span>{m.statusText || "AI đang soạn..."}</span>
                    </div>
                  )}
                  {m.skillProposal && (
                    <SkillProposalCard
                      proposal={m.skillProposal}
                      decision={m.skillDecision}
                      onEdit={(patch) => editSkillProposal(m.id, patch)}
                      onDecide={(action) => decideSkillProposal(m.id, action, m.skillProposal)}
                    />
                  )}
                </div>
              </div>
            )
          )}
        {error && !thinking && (
          <Button variant="secondary" size="sm" onClick={retry} className="mt-1">
            <RotateCw size={14} /> Thử lại
          </Button>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="flex items-end gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5 transition-all focus-within:border-blue-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100 dark:border-slate-800 dark:bg-slate-900/60 dark:focus-within:border-cyan-500 dark:focus-within:ring-cyan-500/20">
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ví dụ: Nâng câu 3 lên B2..."
            rows={1}
            aria-label="Nhập yêu cầu cho trợ lý AI"
            className="ai-chat-textarea max-h-28 w-full resize-none bg-transparent px-1.5 py-1.5 text-sm leading-5 text-slate-800 placeholder-slate-400 outline-none dark:text-slate-100 dark:placeholder-slate-500"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={thinking || !draft.trim()}
            title="Gửi yêu cầu"
            className={clsx(
              "flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all duration-200",
              thinking || !draft.trim()
                ? "cursor-not-allowed bg-slate-200/80 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                : "cursor-pointer bg-blue-600 text-white shadow-sm hover:bg-blue-700 active:scale-95"
            )}
          >
            <Send size={14} />
            <span>Gửi</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Thẻ xác nhận thêm kỹ năng mới vào lớp (FR-13). Gia sư duyệt bằng nút, không
 * phải gõ lại yêu cầu bằng lời — tránh phụ thuộc vào việc AI hiểu đúng ý câu
 * xác nhận ở lượt chat sau. Tên/mô tả có thể sửa trước khi xác nhận.
 */
function SkillProposalCard({ proposal, decision, onEdit, onDecide }) {
  const [submitting, setSubmitting] = useState(false);

  if (decision === "created") {
    return (
      <div className="mt-2 rounded-lg border border-emerald-300/70 bg-emerald-50/70 p-2 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
        Đã thêm kỹ năng “{proposal.name}” vào lớp và gắn vào bài.
      </div>
    );
  }
  if (decision === "skipped") {
    return (
      <div className="mt-2 rounded-lg border border-slate-300/70 bg-slate-50/70 p-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300">
        Đã tạm bỏ qua đề xuất kỹ năng “{proposal.name}”. Bạn có thể gắn kỹ năng cho câu hỏi trực tiếp trên form.
      </div>
    );
  }

  async function handleConfirm() {
    setSubmitting(true);
    await onDecide("confirm");
    setSubmitting(false);
  }

  return (
    <div className="mt-2 space-y-2 rounded-lg border border-amber-300/70 bg-amber-50/70 p-2.5 text-xs dark:border-amber-800 dark:bg-amber-950/30">
      <p className="font-semibold">Lớp chưa theo dõi kỹ năng này — thêm mới?</p>
      <p className="text-[11px] opacity-70">Câu hỏi đã soạn sẽ hiện ra để bạn duyệt ngay sau khi bạn quyết định ở đây.</p>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium opacity-70">Tên kỹ năng</span>
        <input
          value={proposal.name || ""}
          onChange={(e) => onEdit({ name: e.target.value })}
          className="w-full rounded-md border border-amber-300 bg-white px-2 py-1 text-xs text-slate-900 outline-none focus:border-amber-500 dark:border-amber-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium opacity-70">Mô tả ngắn (học sinh sẽ nhìn thấy)</span>
        <textarea
          value={proposal.description || ""}
          onChange={(e) => onEdit({ description: e.target.value })}
          rows={2}
          className="w-full resize-none rounded-md border border-amber-300 bg-white px-2 py-1 text-xs text-slate-900 outline-none focus:border-amber-500 dark:border-amber-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </label>
      <div className="flex justify-end gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => onDecide("skipped")}
          disabled={submitting}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition active:scale-[0.98] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          Để sau
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={submitting || !proposal.name?.trim()}
          className="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
        >
          {submitting ? "Đang tạo..." : "Thêm & gắn kỹ năng"}
        </button>
      </div>
    </div>
  );
}
