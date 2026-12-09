import { useEffect, useState } from "react";
import clsx from "clsx";
import { Clock, Loader2 } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import ModalShell from "../payment/ModalShell";
import { useToast } from "../../hooks/useToast";
import { apiPreviewComplaint, apiResolveComplaint } from "../../lib/complaintApi";
import {
  CASE_META,
  COMPLAINT_CASE,
  OUTCOME_META,
  REQUEST_OUTCOME,
  defaultCase,
  defaultSessions,
  formatVnd,
  resolveConfirmMessage,
  validateResolve,
  windowLabel,
} from "../../lib/complaintModel";
import { ClassSummary } from "./ClassPicker";
import EvidencePicker from "./EvidencePicker";
import { Field, InfoRow, Notice, Section, inputClass } from "./fields";

const OUTCOME_HINT = {
  [REQUEST_OUTCOME.CANCELLED]: "Lớp bị hủy, gia sư đang dạy được giải phóng.",
  [REQUEST_OUTCOME.REMATCH]: "Lớp hiện tại kết thúc, gia sư cũ bị loại, trung tâm tìm gia sư mới.",
};

/** Các khoản tiền hệ thống tính được, hiển thị cho Lễ tân đối chiếu trước khi xác nhận. */
function PreviewBox({ preview, loading, error }) {
  if (error) return <Notice>{error}</Notice>;
  if (!preview) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {loading ? "Đang tính tiền..." : "Chọn tình huống và nhập số buổi đã dạy để xem số tiền."}
      </p>
    );
  }
  const lines = [
    { label: "Hoàn cho phụ huynh", value: preview.parentRefund },
    { label: "Chi cho gia sư", value: preview.tutorPayout },
    { label: "Phí nhận lớp gia sư còn phải nộp", value: preview.tutorFeeDue },
    { label: "Hoàn phí nhận lớp cho gia sư", value: preview.tutorFeeRefund },
  ].filter((line) => Number(line.value) > 0);
  return (
    <div className={clsx("space-y-1", loading && "opacity-60")}>
      {lines.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-300">Không phát sinh khoản tiền nào.</p>
      ) : (
        lines.map((line) => (
          <InfoRow key={line.label} label={line.label} mono>
            {formatVnd(line.value)}
          </InfoRow>
        ))
      )}
      {preview.lockTutor && (
        <p className="pt-1 text-xs text-amber-700 dark:text-amber-400">
          Đơn Gia sư bỏ lớp: sau khi giải quyết, bạn có thể khóa tài khoản gia sư ở chi tiết đơn.
        </p>
      )}
    </div>
  );
}

/** Giải quyết đơn: chọn tình huống, nhập số buổi đã dạy, hệ thống tính tiền, Lễ tân xác nhận. */
export default function ResolveComplaintModal({ open, detail, onClose, onResolved }) {
  const toast = useToast();
  const { complaint, target } = detail;
  const cases = target?.allowedCases || [];
  const [caseType, setCaseType] = useState(() => defaultCase(target));
  const [sessions, setSessions] = useState(() => String(defaultSessions(target)));
  const [outcome, setOutcome] = useState(() =>
    (target?.allowedOutcomes || []).includes(complaint.desiredOutcome) ? complaint.desiredOutcome : ""
  );
  const [resolution, setResolution] = useState("");
  const [bank, setBank] = useState({ recipientName: complaint.complainantName || "", bankName: "", bankAccountNumber: "" });
  const [files, setFiles] = useState([]);
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const isTrial = caseType === COMPLAINT_CASE.TRIAL;
  const blocked = cases.length === 0;
  const window = windowLabel(target);
  const sessionsValue = isTrial ? 0 : sessions === "" ? null : Number(sessions);
  const sessionsOk = sessionsValue !== null && Number.isInteger(sessionsValue)
    && sessionsValue >= 0 && sessionsValue <= Number(target?.firstMonthSessions ?? 0);

  useEffect(() => {
    if (!caseType || !sessionsOk) {
      setPreview(null);
      setPreviewError("");
      return undefined;
    }
    let alive = true;
    setPreviewing(true);
    const t = setTimeout(() => {
      apiPreviewComplaint(complaint.id, { caseType, sessionsTaught: sessionsValue })
        .then((result) => {
          if (!alive) return;
          setPreview(result);
          setPreviewError("");
        })
        .catch((err) => {
          if (!alive) return;
          setPreview(null);
          setPreviewError(err.message);
        })
        .finally(() => alive && setPreviewing(false));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [caseType, sessionsValue, sessionsOk, complaint.id]);

  const setBankField = (key) => (e) => setBank((b) => ({ ...b, [key]: e.target.value }));

  function submit() {
    const problem = validateResolve({
      target, caseType, sessionsTaught: sessions, outcome, resolution, files, preview, bank,
    });
    const next = problem || (preview ? "" : previewError || "Chưa tính được số tiền, vui lòng kiểm tra lại.");
    setError(next);
    if (!next) setConfirming(true);
  }

  async function resolve() {
    setConfirming(false);
    setBusy(true);
    setProgress(0);
    try {
      const result = await apiResolveComplaint(
        complaint.id,
        {
          caseType,
          sessionsTaught: sessionsValue,
          outcome,
          resolution: resolution.trim(),
          ...(preview?.needsBankAccount ? bank : {}),
          files,
        },
        setProgress
      );
      toast.success("Đã giải quyết đơn.");
      onResolved?.(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ModalShell
        open={open}
        busy={busy}
        title={`Giải quyết đơn KN-${complaint.id}`}
        subtitle="Liên hệ bên còn lại để xác nhận yêu cầu trước khi giải quyết."
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy} className="cursor-pointer">
              Hủy
            </Button>
            <Button onClick={submit} disabled={busy || blocked} className="cursor-pointer">
              {busy && <Loader2 size={16} className="animate-spin" />}
              {busy && files.length > 0 ? `Đang tải lên ${progress}%` : "Xác nhận"}
            </Button>
          </>
        }
      >
        <Section
          title="Lớp bị khiếu nại"
          aside={
            window && (
              <Badge tone={target.windowExpired ? "rose" : "amber"} size="xs">
                <Clock size={12} />
                {window}
              </Badge>
            )
          }
        >
          <ClassSummary item={target} />
        </Section>

        {blocked ? (
          <Notice>
            {target.windowExpired
              ? "Lớp đã quá một tháng đầu học chính thức, không thể hủy lớp hoặc ghép lại. Vui lòng từ chối đơn và giải thích với người yêu cầu."
              : "Lớp không còn ở trạng thái có thể xử lý. Vui lòng kiểm tra lại."}
          </Notice>
        ) : (
          <>
            <Field label="Tình huống" required>
              <div className="grid gap-2 sm:grid-cols-2">
                {cases.map((key) => {
                  const meta = CASE_META[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCaseType(key)}
                      className={clsx(
                        "cursor-pointer rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.98]",
                        caseType === key
                          ? "border-blue-500 bg-blue-50 dark:border-blue-700 dark:bg-blue-950/40"
                          : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                      )}
                    >
                      <span className="block text-sm font-medium text-slate-900 dark:text-white">{meta.label}</span>
                      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{meta.hint}</span>
                    </button>
                  );
                })}
              </div>
            </Field>

            {!isTrial && (
              <Field
                label="Số buổi đã dạy"
                required
                hint={`Tháng đầu có ${target.firstMonthSessions ?? "—"} buổi; nhật ký ghi ${target.loggedSessions ?? 0} buổi đã dạy.`}
              >
                <input
                  value={sessions}
                  onChange={(e) => setSessions(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  disabled={busy}
                  className={clsx(inputClass, "font-mono")}
                />
              </Field>
            )}

            <Field label="Kết quả với lớp" required>
              <div className="grid gap-2 sm:grid-cols-2">
                {(target.allowedOutcomes || []).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setOutcome(key)}
                    className={clsx(
                      "cursor-pointer rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.98]",
                      outcome === key
                        ? "border-blue-500 bg-blue-50 dark:border-blue-700 dark:bg-blue-950/40"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                    )}
                  >
                    <span className="block text-sm font-medium text-slate-900 dark:text-white">{OUTCOME_META[key].label}</span>
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{OUTCOME_HINT[key]}</span>
                  </button>
                ))}
              </div>
            </Field>

            <Section title="Số tiền hệ thống tính">
              <PreviewBox preview={preview} loading={previewing} error={previewError} />
            </Section>

            {preview?.needsBankAccount && (
              <Section
                title={preview.recipient === "TUTOR" ? "Tài khoản nhận (gia sư)" : "Tài khoản nhận (phụ huynh)"}
              >
                <div className="space-y-3">
                  <Field label="Tên chủ tài khoản" required>
                    <input value={bank.recipientName} onChange={setBankField("recipientName")} maxLength={100} className={inputClass} />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Ngân hàng" required>
                      <input value={bank.bankName} onChange={setBankField("bankName")} maxLength={100} className={inputClass} placeholder="Vietcombank" />
                    </Field>
                    <Field label="Số tài khoản" required>
                      <input
                        value={bank.bankAccountNumber}
                        onChange={setBankField("bankAccountNumber")}
                        maxLength={30}
                        inputMode="numeric"
                        className={clsx(inputClass, "font-mono")}
                      />
                    </Field>
                  </div>
                </div>
              </Section>
            )}
          </>
        )}

        <Field label="Kết quả xử lý & Ghi chú" required>
          <textarea
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            rows={3}
            disabled={busy || blocked}
            className={inputClass}
            placeholder="Ví dụ: Đã gọi phụ huynh xác nhận dừng lớp, hai bên đồng ý số buổi đã dạy."
          />
        </Field>

        <Field label="Đính kèm minh chứng">
          <EvidencePicker files={files} onChange={setFiles} disabled={busy || blocked} />
        </Field>

        {error && <Notice>{error}</Notice>}
      </ModalShell>

      <ConfirmModal
        open={confirming}
        title={outcome === REQUEST_OUTCOME.REMATCH ? "Ghép lại gia sư" : "Hủy lớp"}
        message={resolveConfirmMessage(outcome, preview, formatVnd)}
        confirmTone={outcome === REQUEST_OUTCOME.REMATCH ? "amber" : "rose"}
        onConfirm={resolve}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
