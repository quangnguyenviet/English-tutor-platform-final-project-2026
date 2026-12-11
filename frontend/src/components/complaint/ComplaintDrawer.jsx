import { useCallback, useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import { useToast } from "../../hooks/useToast";
import { apiCancelComplaint, apiGetComplaint } from "../../lib/complaintApi";
import {
  CASE_META,
  COMPLAINT_STATUS,
  COMPLAINT_STATUS_META,
  ROLE_LABEL,
  canFixTransfer,
  canLockTutor,
  canResolve,
  formatReceived,
  formatVnd,
  isEditable,
  metaOf,
} from "../../lib/complaintModel";
import { InfoList, SectionTitle, StatusBadge } from "../../pages/receptionist/people/shared";
import { LockTutorConfirm, RejectComplaintModal, TransferInfoModal } from "./ComplaintActionModals";
import ResolveComplaintModal from "./ResolveComplaintModal";
import { Notice } from "./fields";

const box = "whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300";

function viDate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function DetailSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

/** Ghi chú theo trạng thái: kế toán trả lại, lý do từ chối. */
function StatusNote({ complaint, latestRefund }) {
  if (complaint.status === COMPLAINT_STATUS.NEEDS_INFO && latestRefund?.rejectReason) {
    return (
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">Kế toán trả lại</h3>
        <p className={box}>{latestRefund.rejectReason}</p>
      </div>
    );
  }
  if (complaint.status === COMPLAINT_STATUS.REJECTED && complaint.rejectReason) {
    return (
      <div>
        <SectionTitle>Lý do từ chối</SectionTitle>
        <p className={box}>{complaint.rejectReason}</p>
      </div>
    );
  }
  return null;
}

/** Tổng hợp các khoản tiền của đơn đã giải quyết. */
function moneyRows(refunds, payouts) {
  const sum = (list) => list.reduce((s, r) => s + (Number(r.status === "PAID" ? r.approvedAmount ?? r.amount : r.requestedAmount ?? r.amount) || 0), 0);
  const parent = sum(refunds.filter((r) => r.transferType !== "TUTOR_FEE_REFUND"));
  const tutorFee = sum(refunds.filter((r) => r.transferType === "TUTOR_FEE_REFUND"));
  const payout = sum(payouts);
  return [
    parent > 0 && ["Hoàn phụ huynh", formatVnd(parent), true],
    tutorFee > 0 && ["Hoàn phí gia sư", formatVnd(tutorFee), true],
    payout > 0 && ["Chi cho gia sư", formatVnd(payout), true],
  ].filter(Boolean);
}

/** Ngăn chi tiết một đơn hủy lớp và các thao tác theo trạng thái. `complaintId` null = đóng. */
export default function ComplaintDrawer({ complaintId, canManage = true, onClose, onChanged }) {
  const toast = useToast();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [sub, setSub] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!complaintId) return;
    setError("");
    try {
      setDetail(await apiGetComplaint(complaintId));
    } catch (err) {
      setError(err.message);
    }
  }, [complaintId]);

  useEffect(() => {
    setDetail(null);
    setSub(null);
    load();
  }, [load]);

  function changed(next) {
    setSub(null);
    if (next?.complaint) setDetail(next);
    else load();
    onChanged?.();
  }

  async function withdraw() {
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
  // Chỉ lễ tân phụ trách lớp (hoặc Admin) mới chốt đơn: giải quyết hoặc từ chối.
  const notResponsible = target?.canHandle === false;
  const pending = complaint && isEditable(complaint);

  const footer = complaint && canManage ? (
    <>
      {pending && (
        <>
          <Button variant="ghost" onClick={() => setSub("cancel")} disabled={busy}
            className="mr-auto cursor-pointer text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40">
            Rút đơn
          </Button>
          <Button variant="outline" onClick={() => setSub("reject")} disabled={busy || notResponsible} className="cursor-pointer">
            Từ chối
          </Button>
          {canResolve(complaint) && (
            <Button onClick={() => setSub("resolve")} disabled={busy || notResponsible} className="cursor-pointer">
              {busy && <Loader2 size={16} className="animate-spin" />}
              Giải quyết
            </Button>
          )}
        </>
      )}
      {canFixTransfer(complaint) && (
        <Button onClick={() => setSub("transfer")} disabled={busy} className="cursor-pointer">
          Sửa tài khoản & gửi lại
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

  const hasFooter = Boolean(pending || canFixTransfer(complaint) || canLockTutor(complaint, target));

  const resultRows = complaint?.caseType
    ? [
        ["Tình huống", metaOf(CASE_META, complaint.caseType).label],
        complaint.caseType !== "TRIAL" && complaint.sessionsTaught != null
          ? ["Đã dạy", `${complaint.sessionsTaught} buổi`, true]
          : null,
        ...moneyRows(refunds, payouts),
      ].filter(Boolean)
    : [];

  const classRows = target
    ? [
        ["Lớp", `${target.className || target.requestCode}${target.classStatus === "TRIAL" ? " (dạy thử)" : ""}`],
        ["Học viên", target.studentName],
        ["Phụ huynh", [target.parentName, target.parentPhone].filter(Boolean).join(" · ")],
        ["Gia sư", target.tutorName],
        pending && target.windowEnd ? ["Hạn xử lý", viDate(target.windowEnd), true] : null,
      ].filter(Boolean)
    : [];

  return (
    <>
      <Drawer
        open={Boolean(complaintId)}
        onClose={() => !sub && onClose()}
        title={complaint?.complainantName || "Chi tiết đơn"}
        subtitle={complaint && (
          <>
            <span className="font-mono">{complaint.complaintCode}</span>
            {" · "}{ROLE_LABEL[complaint.complainantRole] || complaint.complainantRole}
            {" · "}{formatReceived(complaint.createdAt)}
          </>
        )}
        header={complaint && <StatusBadge meta={metaOf(COMPLAINT_STATUS_META, complaint.status)} />}
        footer={hasFooter ? footer : null}
      >
        {error ? (
          <Notice>{error}</Notice>
        ) : !detail ? (
          <DetailSkeleton />
        ) : (
          <>
            <StatusNote complaint={complaint} latestRefund={refunds[0]} />
            <div>
              <SectionTitle>Lý do</SectionTitle>
              <p className={box}>{complaint.complaintContent}</p>
            </div>
            {resultRows.length > 0 && (
              <div>
                <SectionTitle>Kết quả xử lý</SectionTitle>
                <InfoList rows={resultRows} />
              </div>
            )}
            {target && (
              <div>
                <SectionTitle>Lớp</SectionTitle>
                <InfoList rows={classRows} />
              </div>
            )}
            {notResponsible && pending && canManage && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chỉ lễ tân phụ trách lớp{target.responsibleStaffName ? ` (${target.responsibleStaffName})` : ""} hoặc Quản trị viên được giải quyết hay từ chối đơn này.
              </p>
            )}
          </>
        )}
      </Drawer>

      {detail && sub === "resolve" && (
        <ResolveComplaintModal open detail={detail} onClose={() => setSub(null)} onResolved={changed} />
      )}
      {detail && sub === "reject" && (
        <RejectComplaintModal complaint={complaint} onClose={() => setSub(null)} onDone={changed} />
      )}
      {detail && sub === "transfer" && (
        <TransferInfoModal complaint={complaint} refund={refunds[0]} onClose={() => setSub(null)} onDone={changed} />
      )}
      {detail && sub === "lock" && (
        <LockTutorConfirm complaint={complaint} tutorName={target?.tutorName} onClose={() => setSub(null)} onDone={changed} />
      )}
      <ConfirmModal
        open={sub === "cancel"}
        title="Rút đơn"
        message="Đơn chuyển sang Đã rút, lớp và gia sư giữ nguyên. Bạn có chắc không?"
        confirmTone="rose"
        onConfirm={withdraw}
        onCancel={() => setSub(null)}
      />
    </>
  );
}
