import { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, Loader2, Lock, Pencil, RotateCcw, XCircle } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import ModalShell from "../payment/ModalShell";
import ProofPreview from "../payment/ProofPreview";
import { useToast } from "../../hooks/useToast";
import { apiCancelComplaint, apiGetComplaint } from "../../lib/complaintApi";
import {
  CASE_META,
  COMPLAINT_STATUS_META,
  OUTCOME_META,
  REFUND_STATUS_META,
  ROLE_LABEL,
  TRANSFER_TYPE_LABEL,
  canFixTransfer,
  canLockTutor,
  canResolve,
  formatDateTime,
  formatVnd,
  isEditable,
  metaOf,
  windowLabel,
} from "../../lib/complaintModel";
import { ClassSummary } from "./ClassPicker";
import { LockTutorConfirm, RejectComplaintModal, TransferInfoModal } from "./ComplaintActionModals";
import ComplaintFormModal from "./ComplaintFormModal";
import ResolveComplaintModal from "./ResolveComplaintModal";
import { InfoRow, Notice, Section } from "./fields";

function DetailSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

/** Chi tiết khiếu nại (UC-REC-15) và các thao tác theo trạng thái. */
export default function ComplaintDetailModal({ complaintId, canManage = true, onClose, onChanged }) {
  const toast = useToast();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [sub, setSub] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setDetail(await apiGetComplaint(complaintId));
    } catch (err) {
      setError(err.message);
    }
  }, [complaintId]);

  useEffect(() => {
    load();
  }, [load]);

  function changed(next) {
    setSub(null);
    if (next) setDetail(next);
    else load();
    onChanged?.();
  }

  async function cancelComplaint() {
    setSub(null);
    setBusy(true);
    try {
      const next = await apiCancelComplaint(complaintId);
      toast.success("Đã rút đơn, lớp giữ nguyên trạng thái.");
      changed(next);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const complaint = detail?.complaint;
  const target = detail?.target;
  const refunds = detail?.refunds || [];
  const payouts = detail?.payouts || [];
  const latestRefund = refunds[0];
  const status = complaint ? metaOf(COMPLAINT_STATUS_META, complaint.status) : null;
  const window = windowLabel(target);
  const hasMoney = refunds.length > 0 || payouts.length > 0;
  // Chỉ lễ tân phụ trách lớp (hoặc Admin) mới chốt đơn: giải quyết hoặc từ chối.
  const notResponsible = target?.canHandle === false;
  const lockHint = notResponsible
    ? `Chỉ lễ tân phụ trách lớp${target.responsibleStaffName ? ` (${target.responsibleStaffName})` : ""} hoặc Quản trị viên được thực hiện.`
    : undefined;

  const footer = complaint && canManage ? (
    <>
      {isEditable(complaint) && (
        <>
          <Button variant="outline" onClick={() => setSub("cancel")} disabled={busy} className="cursor-pointer">
            <Ban size={16} />
            Rút đơn
          </Button>
          <Button variant="outline" onClick={() => setSub("reject")} disabled={busy || notResponsible} title={lockHint} className="cursor-pointer">
            <XCircle size={16} />
            Từ chối
          </Button>
          <Button variant="secondary" onClick={() => setSub("edit")} disabled={busy} className="cursor-pointer">
            <Pencil size={16} />
            Sửa
          </Button>
          {canResolve(complaint) && (
            <Button onClick={() => setSub("resolve")} disabled={busy || notResponsible} title={lockHint} className="cursor-pointer">
              <CheckCircle2 size={16} />
              Giải quyết
            </Button>
          )}
        </>
      )}
      {canFixTransfer(complaint) && (
        <Button onClick={() => setSub("transfer")} disabled={busy} className="cursor-pointer">
          <RotateCcw size={16} />
          Bổ sung thông tin nhận tiền
        </Button>
      )}
      {canLockTutor(complaint, target) && (
        <Button variant="danger" onClick={() => setSub("lock")} disabled={busy} className="cursor-pointer">
          <Lock size={16} />
          Khóa gia sư
        </Button>
      )}
    </>
  ) : null;

  return (
    <>
      <ModalShell
        open={!sub || sub === "cancel"}
        busy={busy}
        title={complaint ? `Đơn ${complaint.complaintCode}` : "Chi tiết đơn"}
        subtitle={complaint ? `Tiếp nhận ${formatDateTime(complaint.createdAt)} bởi ${complaint.receivedByName}` : undefined}
        onClose={onClose}
        footer={footer}
      >
        {error ? (
          <Notice>{error}</Notice>
        ) : !detail ? (
          <DetailSkeleton />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={status.tone}>{status.label}</Badge>
              {complaint.desiredOutcome && (
                <Badge tone={metaOf(OUTCOME_META, complaint.desiredOutcome).tone}>
                  Muốn: {metaOf(OUTCOME_META, complaint.desiredOutcome).label}
                </Badge>
              )}
              {complaint.caseType && (
                <Badge tone={metaOf(CASE_META, complaint.caseType).tone}>{metaOf(CASE_META, complaint.caseType).label}</Badge>
              )}
              {busy && <Loader2 size={16} className="animate-spin text-slate-400" />}
            </div>

            {!complaint.desiredOutcome && (
              <Notice tone="amber">Đơn tạo theo quy trình cũ, chỉ xem hoặc rút được.</Notice>
            )}

            <Section title="Người yêu cầu">
              <InfoRow label="Họ tên">{complaint.complainantName}</InfoRow>
              <InfoRow label="Vai trò">{ROLE_LABEL[complaint.complainantRole] || complaint.complainantRole}</InfoRow>
              <InfoRow label="Số điện thoại" mono>{complaint.complainantPhone}</InfoRow>
              <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                {complaint.complaintContent}
              </p>
            </Section>

            {target && (
              <Section
                title="Lớp bị khiếu nại"
                aside={window && isEditable(complaint) && (
                  <Badge tone={target.windowExpired ? "rose" : "amber"} size="xs">{window}</Badge>
                )}
              >
                <ClassSummary item={target} />
                {notResponsible && isEditable(complaint) && (
                  <div className="mt-2">
                    <Notice tone="amber">{lockHint} Bạn vẫn có thể sửa hoặc rút đơn.</Notice>
                  </div>
                )}
                <div className="mt-2">
                  <InfoRow label="Lễ tân phụ trách">{target.responsibleStaffName || "Chưa gán"}</InfoRow>
                  <InfoRow label="Số buổi mỗi tuần" mono>{target.sessionsPerWeek}</InfoRow>
                  <InfoRow label="Học phí mỗi buổi" mono>{target.pricePerSession ? formatVnd(target.pricePerSession) : null}</InfoRow>
                  <InfoRow label="Tỷ lệ phí nhận lớp" mono>{target.feePercentage ? `${Number(target.feePercentage)}%` : null}</InfoRow>
                  {target.tutorLocked && (
                    <div className="mt-2">
                      <Notice tone="amber">Tài khoản gia sư đã bị khóa.</Notice>
                    </div>
                  )}
                </div>
              </Section>
            )}

            {complaint.status === "REJECTED" && complaint.rejectReason && (
              <Notice>Đã từ chối: {complaint.rejectReason}</Notice>
            )}

            {hasMoney && (
              <Section title="Khoản tiền phát sinh">
                {complaint.sessionsTaught !== null && complaint.sessionsTaught !== undefined && (
                  <InfoRow label="Số buổi đã dạy" mono>{complaint.sessionsTaught}</InfoRow>
                )}
                {refunds.map((r) => (
                  <div key={r.id} className="mt-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {TRANSFER_TYPE_LABEL[r.transferType] || "Khoản chuyển"}
                      </span>
                      <Badge tone={metaOf(REFUND_STATUS_META, r.status).tone} size="xs">
                        {metaOf(REFUND_STATUS_META, r.status).label}
                      </Badge>
                    </div>
                    <InfoRow label="Số tiền" mono>{formatVnd(r.status === "PAID" ? r.approvedAmount : r.requestedAmount)}</InfoRow>
                    <InfoRow label="Tài khoản nhận">
                      {r.recipientName} · {r.bankName} · {r.bankAccountNumber}
                    </InfoRow>
                    {r.status === "REJECTED" && r.rejectReason && (
                      <div className="mt-2">
                        <Notice>Kế toán trả lại: {r.rejectReason}</Notice>
                      </div>
                    )}
                    {r.proofUrl && (
                      <div className="mt-2">
                        <ProofPreview
                          url={r.proofUrl}
                          alt={r.transferType === "TUTOR_FEE_REFUND" ? "Biên lai hoàn phí cho gia sư" : "Biên lai hoàn tiền cho phụ huynh"}
                        />
                      </div>
                    )}
                  </div>
                ))}
                {payouts.map((p) => (
                  <div key={p.id} className="mt-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-white">Chi cho gia sư</span>
                      <Badge tone={p.status === "PAID" ? "emerald" : "amber"} size="xs">
                        {p.status === "PAID" ? "Đã chuyển" : "Chờ Kế toán chuyển"}
                      </Badge>
                    </div>
                    <InfoRow label="Số tiền" mono>{formatVnd(p.amount)}</InfoRow>
                    {p.bankAccountNumber && (
                      <InfoRow label="Tài khoản nhận">
                        {p.recipientName} · {p.bankName} · {p.bankAccountNumber}
                      </InfoRow>
                    )}
                    {p.paidAt && <InfoRow label="Đã chuyển lúc">{formatDateTime(p.paidAt)}</InfoRow>}
                    {p.proofUrl && (
                      <div className="mt-2">
                        <ProofPreview url={p.proofUrl} alt="Biên lai chi công cho gia sư" />
                      </div>
                    )}
                  </div>
                ))}
              </Section>
            )}

            {(complaint.resolution || detail.attachments?.length > 0) && (
              <Section title="Kết quả xử lý">
                {complaint.resolution && (
                  <p className="whitespace-pre-line text-sm text-slate-700 dark:text-slate-300">{complaint.resolution}</p>
                )}
                {complaint.resolvedAt && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {complaint.resolvedByName} · {formatDateTime(complaint.resolvedAt)}
                  </p>
                )}
                {detail.attachments?.length > 0 && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {detail.attachments.map((a) => (
                      <ProofPreview key={a.id} url={a.fileUrl} alt={a.fileName || "Minh chứng"} />
                    ))}
                  </div>
                )}
              </Section>
            )}
          </>
        )}
      </ModalShell>

      {detail && sub === "edit" && (
        <ComplaintFormModal open complaint={complaint} onClose={() => setSub(null)} onSaved={changed} />
      )}
      {detail && sub === "resolve" && (
        <ResolveComplaintModal open detail={detail} onClose={() => setSub(null)} onResolved={changed} />
      )}
      {detail && sub === "reject" && (
        <RejectComplaintModal complaint={complaint} onClose={() => setSub(null)} onDone={changed} />
      )}
      {detail && sub === "transfer" && (
        <TransferInfoModal complaint={complaint} refund={latestRefund} onClose={() => setSub(null)} onDone={changed} />
      )}
      {detail && sub === "lock" && (
        <LockTutorConfirm
          complaint={complaint}
          tutorName={target?.tutorName}
          onClose={() => setSub(null)}
          onDone={changed}
        />
      )}
      <ConfirmModal
        open={sub === "cancel"}
        title="Rút đơn"
        message="Đơn sẽ chuyển sang Đã rút, lớp và gia sư giữ nguyên trạng thái. Bạn có chắc không?"
        confirmTone="rose"
        onConfirm={cancelComplaint}
        onCancel={() => setSub(null)}
      />
    </>
  );
}
