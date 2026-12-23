import { useEffect, useState } from "react";
import clsx from "clsx";
import { Loader2, XCircle } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import ModalShell from "../payment/ModalShell";
import ProofPreview from "../payment/ProofPreview";
import { useToast } from "../../hooks/useToast";
import { apiGetComplaint, apiGetRefund, apiPayRefund, apiRejectRefund } from "../../lib/complaintApi";
import { apiPayPayout } from "../../lib/paymentApi";
import { validateProofFile } from "../../lib/paymentModel";
import {
  REFUND_STATUS,
  REFUND_STATUS_META,
  TRANSFER_TYPE_LABEL,
  formatDateTime,
  formatVnd,
  isRefundRequester,
  metaOf,
  validateBank,
} from "../../lib/complaintModel";
import { BankFields, Field, InfoRow, Notice, Section, inputClass } from "./fields";

/** Ô so sánh [A], [B], [A-B] của UC-ACC-04. */
function Reconcile({ refund }) {
  const cells = [
    { tag: "A", label: "Trung tâm đã thu", value: refund.receivedAmount },
    { tag: "B", label: "Đã hoàn trước đó", value: refund.refundedAmount },
    { tag: "A-B", label: "Còn có thể chuyển", value: refund.remainingAmount, strong: true },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {cells.map((c) => (
        <div
          key={c.tag}
          className={clsx(
            "rounded-xl border p-3",
            c.strong
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800/40 dark:bg-emerald-950/40"
              : "border-slate-200 dark:border-slate-800"
          )}
        >
          <p className="font-mono text-[11px] text-slate-400">[{c.tag}]</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{c.label}</p>
          <p
            className={clsx(
              "mt-1 font-mono text-sm font-semibold",
              c.strong ? "text-emerald-700 dark:text-emerald-400" : "text-slate-900 dark:text-white"
            )}
          >
            {formatVnd(c.value)}
          </p>
        </div>
      ))}
    </div>
  );
}

/** Ô chọn tệp biên lai (ảnh hoặc PDF). */
export function ProofPicker({ file, onPick, disabled }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 transition hover:border-blue-400 dark:border-slate-700 dark:text-slate-300">
      <span className="truncate">{file ? file.name : "Chọn ảnh JPG, PNG hoặc PDF, tối đa 5 MB"}</span>
      <span className="shrink-0 font-medium text-blue-600 dark:text-blue-400">{file ? "Đổi tệp" : "Chọn tệp"}</span>
      <input type="file" accept="image/jpeg,image/png,application/pdf" className="hidden" onChange={onPick} disabled={disabled} />
    </label>
  );
}

/**
 * Kế toán chuyển đúng số hệ thống đã tính kèm biên lai, hoặc trả lại Nhân viên hỗ trợ kèm lý do.
 * Nếu đơn còn khoản chi công cho gia sư thì hiện luôn trong form để chuyển một lượt.
 */
export default function RefundProcessModal({ refundId, currentUserId, onClose, onDone }) {
  const toast = useToast();
  // refund = khoản cần xử lý; file = biên lai của khoản này; payout = khoản chi công gia sư cùng đơn (nếu còn PENDING) và payoutAccount/payoutFile là tài khoản + biên lai của khoản đó; rejecting/reason cho nhánh trả lại; progress là % tải biên lai lên.
  const [refund, setRefund] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [file, setFile] = useState(null);
  const [payout, setPayout] = useState(null);
  const [payoutAccount, setPayoutAccount] = useState({ recipientName: "", bankName: "", bankAccountNumber: "" });
  const [payoutFile, setPayoutFile] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  // Tải chi tiết khoản. Nếu khoản còn PENDING và thuộc một đơn khiếu nại thì tải thêm đơn để tìm khoản chi công gia sư (lớp Online) còn PENDING, cho Kế toán chuyển chung một lượt; lỗi phần này bị bỏ qua vì công gia sư vẫn chi được ở trang riêng.
  useEffect(() => {
    let alive = true;
    apiGetRefund(refundId)
      .then(async (r) => {
        if (!alive) return;
        setRefund(r);
        // Khoản chi công gia sư cùng đơn (lớp Online) chuyển chung một lượt.
        if (r.status !== REFUND_STATUS.PENDING || !r.complaintId) return;
        try {
          const detail = await apiGetComplaint(r.complaintId);
          const open = (detail.payouts || []).find((p) => p.status === "PENDING");
          if (alive && open) {
            setPayout(open);
            setPayoutAccount({
              recipientName: open.recipientName || detail.target?.tutorName || "",
              bankName: open.bankName || "",
              bankAccountNumber: open.bankAccountNumber || "",
            });
          }
        } catch {
          // Không lấy được khoản chi công thì vẫn xử lý khoản hoàn tiền; công gia sư chi ở trang riêng.
        }
      })
      .catch((err) => alive && setLoadError(err.message));
    return () => {
      alive = false;
    };
  }, [refundId]);

  // pending: chỉ khoản PENDING mới xử lý được. sameActor: người đang đăng nhập chính là người lập khoản thì không được tự xử lý (nguyên tắc bốn mắt, BR-22; BE cũng chặn).
  const pending = refund?.status === REFUND_STATUS.PENDING;
  const sameActor = refund && isRefundRequester(refund, currentUserId);

  // Chọn tệp biên lai: kiểm tra kiểu (JPG/PNG/PDF) và dung lượng, hợp lệ thì lưu vào state do setter chỉ định (dùng chung cho biên lai hoàn tiền và biên lai chi công); đặt lại value của input để chọn lại cùng một tệp vẫn kích hoạt onChange.
  const pickProof = (setter) => (e) => {
    const picked = e.target.files?.[0] || null;
    e.target.value = "";
    if (!picked) return;
    const problem = validateProofFile(picked);
    setError(problem || "");
    setter(problem ? null : picked);
  };

  // Bấm 'Xác nhận chuyển khoản': bắt buộc có biên lai; nếu còn khoản chi công cho gia sư thì cũng bắt buộc tài khoản nhận đầy đủ và biên lai thứ hai. Hợp lệ thì mở popup xác nhận.
  function submitPay() {
    let problem = "";
    if (!file) {
      problem = "Vui lòng đính kèm ảnh biên lai chuyển khoản trước khi xác nhận.";
    } else if (payout) {
      if (validateBank(payoutAccount)) problem = "Vui lòng nhập đủ tài khoản nhận của gia sư.";
      else if (!payoutFile) problem = "Vui lòng đính kèm biên lai chuyển khoản cho gia sư.";
    }
    setError(problem);
    if (!problem) setConfirm("pay");
  }

  // Bấm 'Trả lại': bắt buộc có lý do để nhân viên hỗ trợ biết cần bổ sung gì, rồi mở popup xác nhận.
  function submitReject() {
    if (!reason.trim()) {
      setError("Vui lòng nhập lý do trả lại để Nhân viên hỗ trợ bổ sung thông tin.");
      return;
    }
    setError("");
    setConfirm("reject");
  }

  // Thực hiện sau popup. Nhánh pay: PAY khoản hoàn (multipart, có tiến độ tải lên) rồi mới chi công gia sư; nếu chi công lỗi thì khoản hoàn đã ghi xong, chỉ báo để làm tiếp ở trang 'Chi cho gia sư'. Nhánh reject: gọi reject, đơn khiếu nại sang NEEDS_INFO.
  async function run(action) {
    setConfirm(null);
    setBusy(true);
    setProgress(0);
    try {
      if (action === "pay") {
        await apiPayRefund(refundId, file, setProgress);
        if (payout) {
          try {
            await apiPayPayout(payout.id, { ...payoutAccount, file: payoutFile });
          } catch (err) {
            // Khoản hoàn tiền đã ghi xong; chỉ còn công gia sư, làm tiếp ở trang Chi cho gia sư.
            toast.error(`Đã xác nhận khoản hoàn tiền nhưng chưa chi công cho gia sư: ${err.message}. Vui lòng hoàn tất ở trang Chi cho gia sư.`);
            onDone?.();
            return;
          }
        }
        toast.success(payout ? "Đã xác nhận chuyển khoản cho phụ huynh và gia sư." : "Đã xác nhận chuyển khoản.");
      } else {
        await apiRejectRefund(refundId, reason.trim());
        toast.success("Đã trả lại cho Nhân viên hỗ trợ, đơn chuyển sang Cần bổ sung.");
      }
      onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const status = refund ? metaOf(REFUND_STATUS_META, refund.status) : null;

  const footer = pending && !sameActor ? (
    rejecting ? (
      <>
        <Button variant="secondary" onClick={() => setRejecting(false)} disabled={busy} className="cursor-pointer">
          Quay lại
        </Button>
        <Button variant="danger" onClick={submitReject} disabled={busy} className="cursor-pointer">
          {busy && <Loader2 size={16} className="animate-spin" />}
          Xác nhận trả lại
        </Button>
      </>
    ) : (
      <>
        <Button variant="outline" onClick={() => setRejecting(true)} disabled={busy} className="cursor-pointer">
          <XCircle size={16} />
          Trả lại
        </Button>
        <Button onClick={submitPay} disabled={busy} className="cursor-pointer">
          {busy && <Loader2 size={16} className="animate-spin" />}
          {busy ? `Đang tải lên ${progress}%` : "Xác nhận đã chuyển"}
        </Button>
      </>
    )
  ) : null;

  return (
    <>
      <ModalShell
        open
        busy={busy}
        title={refund ? `Khoản chuyển ${refund.complaintCode}` : "Khoản chuyển"}
        subtitle={refund ? `Nhân viên hỗ trợ ${refund.requestedByName} gửi lúc ${formatDateTime(refund.createdAt)}` : undefined}
        onClose={onClose}
        footer={footer}
      >
        {loadError ? (
          <Notice>{loadError}</Notice>
        ) : !refund ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Badge tone={status.tone}>{status.label}</Badge>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{refund.requestCode}</span>
            </div>

            <Section title={refund.abnormalTransactionId ? "Đơn giao dịch bất thường" : "Đơn yêu cầu"}>
              <InfoRow label="Người yêu cầu">{refund.complainantName}</InfoRow>
              <InfoRow label="Học sinh">{refund.studentName}</InfoRow>
              <InfoRow label="Lớp">{refund.className}</InfoRow>
              <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                {refund.complaintContent}
              </p>
            </Section>

            <Section title={refund.paymentId ? `Đối soát khoản phí #${refund.paymentId}` : "Thông tin chuyển khoản"}>
              {refund.paymentId && <Reconcile refund={refund} />}
              <div className={refund.paymentId ? "mt-3" : undefined}>
                <InfoRow label="Loại khoản">{TRANSFER_TYPE_LABEL[refund.transferType] || "—"}</InfoRow>
                <InfoRow label="Số cần chuyển" mono>{formatVnd(refund.requestedAmount)}</InfoRow>
                <InfoRow label="Chủ tài khoản">{refund.recipientName}</InfoRow>
                <InfoRow label="Ngân hàng">{refund.bankName}</InfoRow>
                <InfoRow label="Số tài khoản" mono>{refund.bankAccountNumber}</InfoRow>
              </div>
            </Section>

            {refund.status === REFUND_STATUS.PAID && (
              <Section title="Đã chuyển">
                <InfoRow label="Số đã chuyển" mono>{formatVnd(refund.approvedAmount)}</InfoRow>
                <InfoRow label="Kế toán">{refund.processedByName}</InfoRow>
                <InfoRow label="Thời điểm">{formatDateTime(refund.processedAt)}</InfoRow>
                <div className="mt-2">
                  <ProofPreview url={refund.proofUrl} alt="Biên lai chuyển khoản" />
                </div>
              </Section>
            )}
            {refund.status === REFUND_STATUS.REJECTED && (
              <Notice>
                Đã trả lại bởi {refund.processedByName} lúc {formatDateTime(refund.processedAt)}. Lý do: {refund.rejectReason}
              </Notice>
            )}

            {pending && sameActor && (
              <Notice tone="amber">Bạn là người tạo khoản này nên không được tự xử lý. Vui lòng chuyển cho Kế toán khác.</Notice>
            )}

            {pending && !sameActor && !rejecting && (
              <>
                <Field label={`Biên lai chuyển khoản${payout ? " cho phụ huynh" : ""}`} required>
                  <ProofPicker file={file} onPick={pickProof(setFile)} disabled={busy} />
                </Field>

                {payout && (
                  <Section
                    title="Chi công cho gia sư (cùng đơn)"
                    aside={<span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{formatVnd(payout.amount)}</span>}
                  >
                    <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                      Tiền công các buổi đã dạy sau khi trừ phí. Tài khoản do Nhân viên hỗ trợ nhập, bạn có thể sửa nếu gia sư báo khác.
                    </p>
                    <BankFields value={payoutAccount} onChange={setPayoutAccount} />
                    <div className="mt-3">
                      <Field label="Biên lai chuyển khoản cho gia sư" required>
                        <ProofPicker file={payoutFile} onPick={pickProof(setPayoutFile)} disabled={busy} />
                      </Field>
                    </div>
                  </Section>
                )}
              </>
            )}

            {pending && !sameActor && rejecting && (
              <Field label="Lý do trả lại" required>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  disabled={busy}
                  className={inputClass}
                  placeholder="Ví dụ: Sai số tài khoản người nhận"
                />
              </Field>
            )}

            {error && <Notice>{error}</Notice>}
          </>
        )}
      </ModalShell>

      <ConfirmModal
        open={confirm === "pay"}
        title="Xác nhận đã chuyển khoản"
        message={refund ? `Xác nhận đã chuyển ${formatVnd(refund.requestedAmount)} cho ${refund.recipientName} (${refund.bankName} ${refund.bankAccountNumber})${payout ? ` và ${formatVnd(payout.amount)} cho gia sư ${payoutAccount.recipientName} (${payoutAccount.bankName} ${payoutAccount.bankAccountNumber})` : ""}?${refund.abnormalTransactionId ? "" : " Khi hết khoản chờ chuyển, đơn sẽ tự đóng."}` : ""}
        confirmTone="emerald"
        onConfirm={() => run("pay")}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmModal
        open={confirm === "reject"}
        title="Trả lại cho Nhân viên hỗ trợ"
        message="Khoản chuyển bị trả lại và đơn chuyển sang Cần bổ sung để Nhân viên hỗ trợ sửa thông tin. Bạn có chắc không?"
        confirmTone="rose"
        onConfirm={() => run("reject")}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
