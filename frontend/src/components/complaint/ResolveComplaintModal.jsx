import { useEffect, useState } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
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
} from "../../lib/complaintModel";
import { Field, Notice, inputClass, BankFields } from "./fields";

// Lời giải thích hậu quả của từng hướng xử lý, hiện ngay dưới ô chọn để nhân viên biết trước khi xác nhận.
const OUTCOME_HINT = {
  [REQUEST_OUTCOME.CANCELLED]: "Lớp bị hủy, gia sư đang dạy được giải phóng.",
  [REQUEST_OUTCOME.REMATCH]: "Lớp hiện tại kết thúc, gia sư cũ bị loại, lớp chuyển sang Đang ghép lại để tìm gia sư mới.",
};

/** Các khoản tiền hệ thống tính được, hiển thị cho Nhân viên hỗ trợ đối chiếu trước khi xác nhận. */
function PreviewBox({ preview, loading, error }) {
  if (error) return <Notice>{error}</Notice>;
  if (!preview) {
    return loading ? <p className="text-sm text-slate-500 dark:text-slate-400">Đang tính tiền...</p> : null;
  }
  const lines = [
    { label: "Hoàn cho phụ huynh", value: preview.parentRefund },
    { label: "Chi cho gia sư", value: preview.tutorPayout },
    { label: "Hoàn phí nhận lớp cho gia sư", value: preview.tutorFeeRefund },
  ];
  return (
    <div className={clsx("divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800", loading && "opacity-60")}>
      {preview.feePercentage != null && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
          <span className="text-slate-600 dark:text-slate-300">Tỷ lệ phí nhận lớp</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-white">{Number(preview.feePercentage)}%</span>
        </div>
      )}
      {lines.map((line) => {
        const has = Number(line.value) > 0;
        return (
          <div key={line.label} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
            <span className="text-slate-600 dark:text-slate-300">{line.label}</span>
            <span className={has ? "font-mono font-semibold text-slate-900 dark:text-white" : "text-slate-400 dark:text-slate-500"}>
              {has ? formatVnd(line.value) : "Không có"}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Giải quyết đơn: chọn tình huống, nhập số buổi đã dạy, hệ thống tính tiền, Nhân viên hỗ trợ xác nhận. */
export default function ResolveComplaintModal({ open, detail, onClose, onResolved }) {
  const toast = useToast();
  const { complaint, target } = detail;
  const cases = target?.allowedCases || [];
  // Tình huống và số buổi mặc định lấy từ đơn (đã được BE ước tính khi tạo đơn); nhân viên có thể sửa sau khi xác nhận với phụ huynh/gia sư.
  const [caseType, setCaseType] = useState(() => (cases.includes(complaint.caseType) ? complaint.caseType : defaultCase(target)));
  const [sessions, setSessions] = useState(() => String(defaultSessions(complaint)));
  // Hướng xử lý mặc định theo mong muốn ghi trên đơn, nếu lớp còn cho phép.
  const outcomes = target?.allowedOutcomes || [];
  const [outcome, setOutcome] = useState(() =>
    outcomes.includes(complaint.desiredOutcome) ? complaint.desiredOutcome : outcomes[0] || ""
  );
  const rematch = outcome === REQUEST_OUTCOME.REMATCH;
  const [resolution, setResolution] = useState("");
  const [bank, setBank] = useState({ recipientName: complaint.complainantName || "", bankName: "", bankAccountNumber: "" });
  // Tài khoản gia sư lấy sẵn từ hồ sơ; chưa có thì Nhân viên hỗ trợ hỏi và nhập tay.
  const tutorAccountSaved = Boolean(target?.tutorAccountNumber);
  // Tài khoản nhận của gia sư: tự điền từ hồ sơ nếu gia sư đã lưu; chỉ gửi lên khi BE báo needsTutorAccount.
  const [tutorBank, setTutorBank] = useState({
    recipientName: target?.tutorAccountName || target?.tutorName || "",
    bankName: target?.tutorBankName || "",
    bankAccountNumber: target?.tutorAccountNumber || "",
  });
  // Danh sách tệp minh chứng gửi kèm. Giao diện hiện chưa có ô chọn tệp nên luôn rỗng (BE cho phép tối đa 5 tệp nhưng không bắt buộc - xem R10 trong Plan).
  const files = [];
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  // isTrial: tình huống dạy thử không phát sinh tiền nên số buổi luôn 0; sessionsOk: số buổi phải là số nguyên không âm thì mới gọi tính thử.
  const isTrial = caseType === COMPLAINT_CASE.TRIAL;
  const blocked = cases.length === 0;
  const sessionsValue = isTrial ? 0 : sessions === "" ? null : Number(sessions);
  const sessionsOk = sessionsValue !== null && Number.isInteger(sessionsValue) && sessionsValue >= 0;

  useEffect(() => {
    if (!caseType || !sessionsOk) {
      setPreview(null);
      setPreviewError("");
      return undefined;
    }
    // Gọi tính thử (chờ 300 ms sau lần gõ cuối) mỗi khi đổi tình huống hoặc số buổi; cờ alive bỏ qua kết quả của lần gọi đã cũ. Chưa đủ dữ liệu thì xóa kết quả cũ.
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


  // Bấm 'Xác nhận xử lý': kiểm tra phía FE (validateResolve) và bắt buộc đã có kết quả tính tiền; nếu hợp lệ thì mở popup xác nhận kèm số tiền, còn không thì hiện lỗi ngay trong form.
  function submit() {
    const problem = validateResolve({
      target, caseType, sessionsTaught: sessions, outcome, resolution, files, preview, bank, tutorBank,
    });
    const next = problem || (preview ? "" : previewError || "Chưa tính được số tiền, vui lòng kiểm tra lại.");
    setError(next);
    if (!next) setConfirming(true);
  }

  // Sau khi nhân viên xác nhận ở popup: gọi POST /complaints/{id}/resolve (multipart). Chỉ gửi tài khoản phụ huynh/gia sư khi BE yêu cầu (needsParentAccount/needsTutorAccount). Thành công thì báo đơn đã giải quyết, lỗi hiện trong form.
  async function resolve() {
    setConfirming(false);
    setBusy(true);
    try {
      const result = await apiResolveComplaint(
        complaint.id,
        {
          caseType,
          sessionsTaught: sessionsValue,
          outcome,
          resolution: resolution.trim(),
          ...(preview?.needsParentAccount ? bank : {}),
          ...(preview?.needsTutorAccount
            ? {
                tutorRecipientName: tutorBank.recipientName,
                tutorBankName: tutorBank.bankName,
                tutorBankAccountNumber: tutorBank.bankAccountNumber,
              }
            : {}),
          files,
        },
      );
      toast.success(rematch ? "Đã chuyển lớp sang ghép lại và giải quyết đơn." : "Đã hủy lớp và giải quyết đơn.");
      onResolved?.(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const bankTitle = "mb-2 text-xs font-medium text-slate-600 dark:text-slate-300";

  return (
    <>
      <ModalShell
        open={open}
        busy={busy}
        title={`Giải quyết đơn · KN-${complaint.id}`}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy} className="cursor-pointer">
              Hủy
            </Button>
            <Button onClick={submit} disabled={busy || blocked} className="cursor-pointer">
              {busy && <Loader2 size={16} className="animate-spin" />}
              {rematch ? "Xác nhận ghép lại" : "Xác nhận hủy lớp"}
            </Button>
          </>
        }
      >
        {blocked ? (
          <Notice>
            {target.windowExpired
              ? "Lớp đã quá một tháng đầu học chính thức, không thể hủy lớp hoặc ghép lại. Vui lòng từ chối đơn."
              : "Lớp không còn ở trạng thái có thể xử lý."}
          </Notice>
        ) : (
          <>
            <Field label="Hướng xử lý" required>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {outcomes.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setOutcome(key)}
                    className={clsx(
                      "cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition active:scale-[0.98]",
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

            {cases.length > 1 && (
            <Field label="Tình huống" required>
              <div className="grid gap-2">
                {cases.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCaseType(key)}
                    className={clsx(
                      "cursor-pointer rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition active:scale-[0.98]",
                      caseType === key
                        ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                        : "border-slate-200 text-slate-900 hover:bg-slate-50 dark:border-slate-800 dark:text-white dark:hover:bg-slate-800"
                    )}
                  >
                    {CASE_META[key].label}
                  </button>
                ))}
              </div>
            </Field>
            )}

            {!isTrial && (
              <Field label="Số buổi đã dạy" required hint={`Hệ thống đếm ${defaultSessions(complaint)} buổi theo lịch học. Sửa lại sau khi xác nhận với gia sư và phụ huynh.`}>
                <input
                  value={sessions}
                  onChange={(e) => setSessions(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  disabled={busy}
                  className={clsx(inputClass, "w-28 font-mono")}
                />
              </Field>
            )}

            {isTrial ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Lớp dạy thử, không phát sinh tiền.</p>
            ) : (
              caseType && (
                <div>
                  <p className={bankTitle}>Số tiền</p>
                  <PreviewBox preview={preview} loading={previewing} error={previewError} />
                </div>
              )
            )}

            {preview?.needsParentAccount && (
              <div>
                <p className={bankTitle}>Tài khoản nhận của phụ huynh</p>
                <BankFields value={bank} onChange={setBank} />
              </div>
            )}

            {preview?.needsTutorAccount && (
              <div>
                <p className={bankTitle}>Tài khoản nhận của gia sư{tutorAccountSaved ? "" : " (chưa có trong hồ sơ)"}</p>
                <BankFields value={tutorBank} onChange={setTutorBank} />
              </div>
            )}
          </>
        )}

        <Field label="Ghi chú">
          <textarea
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            rows={3}
            disabled={busy || blocked}
            className={inputClass}
          />
        </Field>

        {error && <Notice>{error}</Notice>}
      </ModalShell>

      <ConfirmModal
        open={confirming}
        title={rematch ? "Ghép lại gia sư" : "Hủy lớp"}
        message={resolveConfirmMessage(outcome, preview, formatVnd)}
        confirmTone={rematch ? "amber" : "rose"}
        onConfirm={resolve}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
