import { useEffect, useState } from "react";
import clsx from "clsx";
import { useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import ModalShell from "../payment/ModalShell";
import ProofPreview from "../payment/ProofPreview";
import { useToast } from "../../hooks/useToast";
import {
  apiConfirmAbnormal,
  apiGetAbnormal,
  apiRejectAbnormal,
  apiUpdateAbnormalTransfer,
} from "../../lib/complaintApi";
import {
  ABNORMAL_STATUS_META,
  ROLE_LABEL,
  formatDateTime,
  formatVnd,
  metaOf,
  validateBank,
} from "../../lib/complaintModel";
import { validateProofFile } from "../../lib/paymentModel";
import { BankFields, Field, InfoRow, Notice, Section, inputClass } from "./fields";
import { ProofPicker } from "./RefundProcessModal";

/**
 * Chi tiết đơn giao dịch bất thường. {@code canVerify}: Kế toán xác nhận hoặc từ chối khi đơn chờ xác minh.
 * {@code canEdit}: Nhân viên hỗ trợ sửa tài khoản nhận khi Kế toán trả lại khoản hoàn.
 */
export default function AbnormalDetailModal({ id, canVerify = false, canEdit = false, onClose, onChanged }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // item = đơn đang xem; file = ảnh xác minh Kế toán chọn; rejecting/reason cho nhánh từ chối; bank = tài khoản nhận để nhân viên sửa lại khi đơn NEEDS_INFO; confirm = hành động đang chờ xác nhận ('confirm' | 'reject' | 'resubmit').
  const [item, setItem] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [file, setFile] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [bank, setBank] = useState({ recipientName: "", bankName: "", bankAccountNumber: "" });
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    apiGetAbnormal(id)
      .then((result) => {
        if (!alive) return;
        setItem(result);
        setBank({
          recipientName: result.recipientName,
          bankName: result.bankName,
          bankAccountNumber: result.bankAccountNumber,
        });
      })
      .catch((err) => alive && setLoadError(err.message));
    return () => {
      alive = false;
    };
  }, [id]);

  // verifying: Kế toán đang xác minh đơn PENDING. editing: nhân viên đang sửa tài khoản nhận khi Kế toán đã trả khoản hoàn (NEEDS_INFO).
  const verifying = canVerify && item?.status === "PENDING";
  const editing = canEdit && item?.status === "NEEDS_INFO";
  const status = item ? metaOf(ABNORMAL_STATUS_META, item.status) : null;

  // Chọn ảnh xác minh: kiểm tra kiểu và dung lượng, sai thì báo lỗi và bỏ tệp.
  function pickProof(e) {
    const picked = e.target.files?.[0] || null;
    e.target.value = "";
    if (!picked) return;
    const problem = validateProofFile(picked);
    setError(problem || "");
    setFile(problem ? null : picked);
  }

  // Kiểm tra trước khi mở popup: xác nhận cần ảnh xác minh, từ chối cần lý do, gửi lại cần tài khoản nhận hợp lệ.
  function ask(action) {
    let problem = "";
    if (action === "confirm" && !file) problem = "Vui lòng đính kèm ảnh minh chứng trước khi xác nhận.";
    if (action === "reject" && !reason.trim()) problem = "Vui lòng nhập lý do từ chối.";
    if (action === "resubmit") problem = validateBank(bank) || "";
    setError(problem);
    if (!problem) setConfirm(action);
  }

  // Gọi API theo hành động đã xác nhận: confirm = POST /confirm (đơn sang AWAITING_REFUND), reject = POST /reject, resubmit = PUT /transfer-info. Sau 'confirm' tự chuyển Kế toán sang trang Hoàn tiền (đường dẫn lấy theo cổng /accountant hoặc /admin) để chuyển ngay.
  async function run() {
    const action = confirm;
    setConfirm(null);
    setBusy(true);
    setError("");
    try {
      if (action === "confirm") await apiConfirmAbnormal(id, file);
      else if (action === "reject") await apiRejectAbnormal(id, reason.trim());
      else await apiUpdateAbnormalTransfer(id, bank);
      toast.success(
        action === "confirm" ? "Đã xác nhận, đơn chuyển sang Hoàn tiền."
          : action === "reject" ? "Đã từ chối đơn."
            : "Đã gửi lại cho Kế toán."
      );
      onChanged?.();
      onClose?.();
      // Xác nhận xong thì chuyển sang trang Hoàn tiền của đúng cổng (/accountant hoặc /admin).
      if (action === "confirm") navigate(`/${pathname.split("/")[1]}/refunds`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const spinner = busy && <Loader2 size={16} className="animate-spin" />;
  let footer = null;
  if (verifying && !rejecting) {
    footer = (
      <>
        <Button variant="outline" onClick={() => { setRejecting(true); setError(""); }} disabled={busy} className="cursor-pointer">Từ chối</Button>
        <Button onClick={() => ask("confirm")} disabled={busy} className="cursor-pointer">{spinner}Xác nhận</Button>
      </>
    );
  } else if (verifying) {
    footer = (
      <>
        <Button variant="secondary" onClick={() => { setRejecting(false); setError(""); }} disabled={busy} className="cursor-pointer">Quay lại</Button>
        <Button variant="danger" onClick={() => ask("reject")} disabled={busy} className="cursor-pointer">{spinner}Xác nhận từ chối</Button>
      </>
    );
  } else if (editing) {
    footer = <Button onClick={() => ask("resubmit")} disabled={busy} className="cursor-pointer">{spinner}Gửi lại Kế toán</Button>;
  }

  // Nội dung popup xác nhận cho từng hành động.
  const messages = {
    confirm: "Xác nhận đây là giao dịch bất thường? Đơn sẽ chuyển sang Hoàn tiền.",
    reject: "Từ chối đơn này? Thao tác không thể hoàn tác.",
    resubmit: "Gửi lại thông tin tài khoản cho Kế toán hoàn tiền?",
  };

  return (
    <>
      <ModalShell
        open
        busy={busy}
        title={item ? `Đơn ${item.code}` : "Đơn giao dịch bất thường"}
        subtitle={item ? `${item.createdByName} tạo lúc ${formatDateTime(item.createdAt)}` : undefined}
        onClose={onClose}
        footer={footer}
      >
        {loadError ? (
          <Notice>{loadError}</Notice>
        ) : !item ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />
        ) : (
          <>
            <Badge tone={status.tone}>{status.label}</Badge>

            <Section title="Đơn yêu cầu">
              <InfoRow label="Người yêu cầu">{ROLE_LABEL[item.requesterRole]}</InfoRow>
              <InfoRow label="Họ tên">{item.requesterName}</InfoRow>
              <InfoRow label="Số điện thoại" mono>{item.requesterPhone}</InfoRow>
              <InfoRow label="Lớp">{item.className}</InfoRow>
              <InfoRow label="Học sinh">{item.studentName}</InfoRow>
              <InfoRow label="Số tiền" mono>{formatVnd(item.amount)}</InfoRow>
              <p className={clsx("mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-950 dark:text-slate-300")}>
                {item.reason}
              </p>
            </Section>

            {item.status === "NEEDS_INFO" && item.refundRejectReason && (
              <Notice tone="amber">Kế toán trả lại: {item.refundRejectReason}</Notice>
            )}

            {editing ? (
              <BankFields value={bank} onChange={setBank} />
            ) : (
              <Section title="Tài khoản nhận">
                <InfoRow label="Chủ tài khoản">{item.recipientName}</InfoRow>
                <InfoRow label="Ngân hàng">{item.bankName}</InfoRow>
                <InfoRow label="Số tài khoản" mono>{item.bankAccountNumber}</InfoRow>
              </Section>
            )}

            {item.status === "REJECTED" && (
              <Notice>{item.verifiedByName} từ chối lúc {formatDateTime(item.verifiedAt)}. Lý do: {item.rejectReason}</Notice>
            )}
            {item.status !== "REJECTED" && item.verifiedAt && (
              <Section title={`${item.verifiedByName} xác nhận lúc ${formatDateTime(item.verifiedAt)}`}>
                <ProofPreview url={item.verifyProofUrl} alt="Minh chứng giao dịch bất thường" />
              </Section>
            )}
            {item.status === "REFUNDED" && (
              <Section title={`Đã hoàn tiền lúc ${formatDateTime(item.refundedAt)}`}>
                <ProofPreview url={item.refundProofUrl} alt="Biên lai hoàn tiền" />
              </Section>
            )}

            {verifying && !rejecting && (
              <Field label="Ảnh minh chứng giao dịch bất thường" required>
                <ProofPicker file={file} onPick={pickProof} disabled={busy} />
              </Field>
            )}
            {verifying && rejecting && (
              <Field label="Lý do từ chối" required>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} disabled={busy} className={inputClass} />
              </Field>
            )}

            {error && <Notice>{error}</Notice>}
          </>
        )}
      </ModalShell>

      <ConfirmModal
        open={Boolean(confirm)}
        title="Xác nhận thao tác"
        message={messages[confirm] || ""}
        confirmTone={confirm === "reject" ? "rose" : "emerald"}
        onConfirm={run}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
