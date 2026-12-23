import { useCallback, useEffect, useState } from "react";
import { Copy, Download, Loader2, Lock } from "lucide-react";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import ConfirmModal from "../ui/ConfirmModal";
import { useToast } from "../../hooks/useToast";
import { apiCancelComplaint, apiGetComplaint } from "../../lib/complaintApi";
import {
  CASE_META,
  COMPLAINT_STATUS,
  COMPLAINT_STATUS_META,
  OUTCOME_META,
  ROLE_LABEL,
  canFixTransfer,
  canLockTutor,
  canResolve,
  formatReceived,
  formatVnd,
  isEditable,
  metaOf,
} from "../../lib/complaintModel";
import { InfoList, SectionTitle, StatusBadge } from "../../pages/support-staff/people/shared";
import { LockTutorConfirm, RejectComplaintModal, TransferInfoModal } from "./ComplaintActionModals";
import ResolveComplaintModal from "./ResolveComplaintModal";
import { Notice } from "./fields";
import ProofPreview from "../payment/ProofPreview";

// Kiểu chung cho khối văn bản nhiều dòng (lý do, nội dung đơn); whitespace-pre-line giữ nguyên xuống dòng người nhập.
const box = "whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300";

// Huy hiệu hướng xử lý (Hủy lớp / Ghép lại) theo bảng OUTCOME_META.
function outcomeBadge(key) {
  const meta = metaOf(OUTCOME_META, key);
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

// Đổi 'YYYY-MM-DD' thành 'DD/MM/YYYY' bằng cách tách chuỗi (không qua Date nên không lệch múi giờ); rỗng thì trả null.
function viDate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

// Khung chờ (skeleton) hiện trong lúc tải chi tiết đơn.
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

/** Tải biên lai về máy; trình duyệt chặn tải chéo nguồn thì mở ở tab mới để lưu tay. */
async function downloadProof(url, name) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("download failed");
    const blob = await response.blob();
    const ext = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = `${name}.${ext}`;
    link.click();
    URL.revokeObjectURL(href);
  } catch {
    window.open(url, "_blank", "noopener");
  }
}

/** Biên lai Kế toán đã nộp cho từng khoản chuyển của đơn, để Nhân viên hỗ trợ xem và gửi lại cho người yêu cầu. */
function proofItems(refunds, payouts) {
  return [
    ...refunds.map((r) => ({
      key: `refund-${r.id}`,
      label: r.transferType === "TUTOR_FEE_REFUND" ? "Hoàn phí nhận lớp cho gia sư" : "Hoàn tiền cho phụ huynh",
      amount: r.approvedAmount ?? r.requestedAmount,
      status: r.status,
      url: r.proofUrl,
    })),
    ...payouts.map((p) => ({ key: `payout-${p.id}`, label: "Chi công cho gia sư", amount: p.amount, status: p.status, url: p.proofUrl })),
  ].filter((item) => item.status === "PAID" && item.url);
}

/** Ngăn chi tiết một đơn hủy lớp và các thao tác theo trạng thái. `complaintId` null = đóng. */
export default function ComplaintDrawer({ complaintId, canManage = true, onClose, onChanged }) {
  const toast = useToast();
  // detail = { complaint, target, attachments, refunds, payouts } từ API; sub = hộp thoại con đang mở ('resolve' | 'reject' | 'transfer' | 'lock' | 'cancel' hoặc null); busy khóa nút khi đang gọi API.
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [sub, setSub] = useState(null);
  const [busy, setBusy] = useState(false);

  // Sao chép đường dẫn biên lai (link ký sẵn của MinIO, chỉ có hiệu lực 15 phút) để nhân viên gửi cho phụ huynh/gia sư.
  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Đã sao chép link biên lai. Link có hiệu lực 15 phút.");
    } catch {
      toast.error("Không sao chép được, vui lòng tải ảnh về.");
    }
  }

  // Tải chi tiết đơn (GET /complaints/{id}); không có complaintId (drawer đóng) thì bỏ qua.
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

  // Gọi sau mỗi thao tác thành công: đóng hộp thoại con; nếu API trả sẵn chi tiết mới thì dùng luôn, không thì tải lại; rồi báo danh sách bên ngoài làm mới (onChanged).
  function changed(next) {
    setSub(null);
    if (next?.complaint) setDetail(next);
    else load();
    onChanged?.();
  }

  // Rút đơn (PENDING -> CANCELLED) sau khi người dùng xác nhận ở ConfirmModal; lớp và gia sư giữ nguyên.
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
  // Chỉ nhân viên hỗ trợ phụ trách lớp (hoặc Admin) mới chốt đơn: giải quyết hoặc từ chối.
  const notResponsible = target?.canHandle === false;
  const pending = complaint && isEditable(complaint);

  // Thanh nút dưới ngăn chi tiết theo trạng thái: PENDING có Rút đơn / Từ chối / Xác nhận xử lý; NEEDS_INFO có nút sửa thông tin nhận tiền; chỉ hiện khi canManage (Admin và nhân viên, không phải Kế toán).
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
              Xác nhận xử lý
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
        complaint.requestOutcome ? ["Hướng xử lý", outcomeBadge(complaint.requestOutcome)] : null,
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
        complaint?.desiredOutcome ? ["Mong muốn", outcomeBadge(complaint.desiredOutcome)] : null,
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
            {proofItems(refunds, payouts).length > 0 && (
              <div className="space-y-3">
                <SectionTitle>Biên lai chuyển khoản</SectionTitle>
                {proofItems(refunds, payouts).map((item) => (
                  <div key={item.key} className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {item.label} · <span className="font-mono">{formatVnd(item.amount)}</span>
                    </p>
                    <ProofPreview url={item.url} alt={`Biên lai ${item.label.toLowerCase()}`} />
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => downloadProof(item.url, `bien-lai-${item.key}`)}>
                        <Download size={14} /> Tải về
                      </Button>
                      <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => copyLink(item.url)}>
                        <Copy size={14} /> Sao chép link
                      </Button>
                    </div>
                  </div>
                ))}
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
                Chỉ nhân viên hỗ trợ phụ trách lớp{target.responsibleStaffName ? ` (${target.responsibleStaffName})` : ""} hoặc Quản trị viên được giải quyết hay từ chối đơn này.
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
