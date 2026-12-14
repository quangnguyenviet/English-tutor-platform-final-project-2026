import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, AlertTriangle, Check, Copy, FileJson, Upload, X } from "lucide-react";
import clsx from "clsx";
import Button from "../ui/Button";
import {
  buildQuizPrompt,
  IMPORT_MAX_FILE_BYTES,
  IMPORT_SAMPLE,
  parseQuizImport,
} from "../../lib/quizImportModel";

const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/20";

const labelClass = "mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200";

/** Sao chép văn bản; trang không chạy trên https/localhost thì dùng cách cũ. */
async function copyText(text, fallbackElement) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  fallbackElement.select();
  if (!document.execCommand("copy")) throw new Error("copy failed");
}

/** Tab “Prompt mẫu”: điền chủ đề, số câu, trình độ rồi sao chép gửi cho AI bên ngoài. */
function PromptTab({ skills, defaultTopic }) {
  const [topic, setTopic] = useState(defaultTopic || "");
  const [count, setCount] = useState(10);
  const [level, setLevel] = useState("");
  const [copyState, setCopyState] = useState(""); // "" | "done" | "failed"
  const textRef = useRef(null);
  const prompt = useMemo(
    () => buildQuizPrompt({ topic, count, level, skills }),
    [topic, count, level, skills],
  );

  useEffect(() => setCopyState(""), [prompt]);

  async function handleCopy() {
    try {
      await copyText(prompt, textRef.current);
      setCopyState("done");
    } catch {
      textRef.current.select();
      setCopyState("failed");
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Sao chép prompt, dán vào công cụ AI bạn đang dùng (có thể gửi kèm tệp bài giảng), rồi dán kết quả vào tab “Nhập JSON”.
      </p>
      <div className="grid gap-3 sm:grid-cols-[1fr_6rem_8rem]">
        <div>
          <label htmlFor="prompt-topic" className={labelClass}>Chủ đề</label>
          <input id="prompt-topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="VD: Past Simple" className={inputClass} />
        </div>
        <div>
          <label htmlFor="prompt-count" className={labelClass}>Số câu</label>
          <input id="prompt-count" type="number" min="1" max="50" value={count} onChange={(e) => setCount(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="prompt-level" className={labelClass}>Trình độ</label>
          <select id="prompt-level" value={level} onChange={(e) => setLevel(e.target.value)} className={inputClass}>
            <option value="">Tự điền</option>
            {CEFR_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
      </div>
      <textarea
        ref={textRef}
        readOnly
        value={prompt}
        rows={12}
        aria-label="Nội dung prompt mẫu"
        className={clsx(inputClass, "resize-y font-mono text-xs leading-relaxed")}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" onClick={handleCopy} className="cursor-pointer">
          {copyState === "done" ? <Check size={14} /> : <Copy size={14} />}
          {copyState === "done" ? "Đã sao chép" : "Sao chép prompt"}
        </Button>
        {copyState === "failed" && (
          <p role="alert" className="text-xs text-amber-600 dark:text-amber-400">
            Không sao chép tự động được. Nội dung đã được bôi đen, hãy nhấn Ctrl+C.
          </p>
        )}
      </div>
    </div>
  );
}

function IssueList({ tone, icon: Icon, items }) {
  if (items.length === 0) return null;
  return (
    <ul
      className={clsx(
        "max-h-32 space-y-1 overflow-y-auto rounded-xl border p-3 text-xs",
        tone === "rose"
          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400"
          : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400",
      )}
    >
      {items.map((message, i) => (
        <li key={i} className="flex items-start gap-1.5">
          <Icon size={13} className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{message}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Nhập câu hỏi quiz từ JSON (dán hoặc chọn tệp) và lấy prompt mẫu cho AI bên ngoài.
 *
 * @param {Array<{skillCode, skillName}>} skills  danh mục kỹ năng
 * @param {string}   defaultTopic     gợi ý chủ đề cho prompt
 * @param {boolean}  hasQuestions     form đã có câu soạn dở → cho chọn thêm hay thay
 * @param {function} onImport         `({ title, questions, mode })`
 * @param {function} onClose
 */
export default function QuizImportModal({ skills, defaultTopic, hasQuestions, onImport, onClose }) {
  const [tab, setTab] = useState("json");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [mode, setMode] = useState("append");
  const fileRef = useRef(null);

  const parsed = useMemo(
    () => (text.trim() ? parseQuizImport(text, skills) : null),
    [text, skills],
  );
  const count = parsed?.questions.length ?? 0;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = ""; // cho phép chọn lại đúng tệp vừa sửa
    if (!file) return;
    setFileError("");
    if (!/\.(json|txt)$/i.test(file.name)) {
      setFileError("Chỉ nhận tệp .json hoặc .txt.");
      return;
    }
    if (file.size > IMPORT_MAX_FILE_BYTES) {
      setFileError("Tệp quá lớn, tối đa 1 MB.");
      return;
    }
    try {
      setText(await file.text());
      setFileName(file.name);
    } catch {
      setFileError("Không đọc được tệp. Vui lòng thử lại.");
    }
  }

  const tabButton = (id, label) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={clsx(
        "cursor-pointer border-b-2 px-3 py-2 text-sm font-medium transition-colors",
        tab === id
          ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
          : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200",
      )}
    >
      {label}
    </button>
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Nhập quiz từ JSON"
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0B1220] sm:rounded-2xl">
        <div className="flex items-center gap-3 px-5 pt-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
            <FileJson size={18} />
          </span>
          <h2 className="min-w-0 flex-1 text-base font-semibold text-slate-900 dark:text-white">Nhập quiz từ JSON</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>
        <div role="tablist" className="flex gap-1 border-b border-slate-200 px-5 dark:border-slate-800">
          {tabButton("json", "Nhập JSON")}
          {tabButton("prompt", "Prompt mẫu")}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {/* Hai tab cùng mount để không mất nội dung khi chuyển qua lại. */}
          <div className={clsx(tab !== "prompt" && "hidden")}>
            <PromptTab skills={skills} defaultTopic={defaultTopic} />
          </div>
          <div className={clsx("space-y-3", tab !== "json" && "hidden")}>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} className="cursor-pointer">
                <Upload size={14} /> Chọn tệp JSON
              </Button>
              <input ref={fileRef} type="file" accept=".json,.txt,application/json" onChange={handleFile} className="hidden" />
              <span className="min-w-0 truncate text-xs text-slate-500 dark:text-slate-400">
                {fileName || "hoặc dán nội dung vào ô bên dưới"}
              </span>
            </div>
            {fileError && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{fileError}</p>}
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setFileName("");
              }}
              rows={10}
              spellCheck={false}
              aria-label="Nội dung JSON"
              placeholder={JSON.stringify(IMPORT_SAMPLE, null, 2)}
              className={clsx(inputClass, "resize-y font-mono text-xs leading-relaxed")}
            />
            {parsed && (
              <>
                <IssueList tone="rose" icon={AlertCircle} items={parsed.errors} />
                <IssueList tone="amber" icon={AlertTriangle} items={parsed.warnings} />
              </>
            )}
            {count > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Xem trước: {count} câu hợp lệ
                  {parsed.title ? ` · ${parsed.title}` : ""}
                </p>
                <ol className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  {parsed.questions.map((q, i) => (
                    <li key={i} className="text-xs text-slate-700 dark:text-slate-300">
                      <p className="font-medium break-words">{i + 1}. {q.questionText}</p>
                      <p className="mt-0.5 break-words text-emerald-700 dark:text-emerald-400">
                        Đáp án {q.correctAnswer}: {q.options["ABCD".indexOf(q.correctAnswer)]}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>

        {tab === "json" && (
          <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            {hasQuestions ? (
              <div className="flex gap-4 text-xs text-slate-700 dark:text-slate-300">
                {[["append", "Thêm vào cuối"], ["replace", "Thay toàn bộ câu hiện có"]].map(([value, label]) => (
                  <label key={value} className="flex cursor-pointer items-center gap-1.5">
                    <input type="radio" name="import-mode" checked={mode === value} onChange={() => setMode(value)} />
                    {label}
                  </label>
                ))}
              </div>
            ) : (
              <span />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={onClose} className="cursor-pointer">Hủy</Button>
              <Button
                size="sm"
                disabled={count === 0}
                onClick={() => onImport({ title: parsed.title, questions: parsed.questions, mode: hasQuestions ? mode : "replace" })}
                className="cursor-pointer"
              >
                {count === 0
                  ? "Nhập câu hỏi"
                  : parsed.errors.length > 0
                    ? `Nhập ${count} câu, bỏ ${parsed.errors.length} câu lỗi`
                    : `Nhập ${count} câu`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
