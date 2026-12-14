import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import Button from "../../../components/ui/Button";
import ModalShell from "../../../components/payment/ModalShell";
import BankTransferInfo from "../../../components/payment/BankTransferInfo";
import { useTuitionQr } from "../../../components/payment/useTuitionQr";
import { apiCreateClassTuitionQr, apiGetClassTuition, apiSyncClassTuition } from "../../../lib/paymentApi";
import { formatVnd } from "../../../lib/paymentModel";

/**
 * Mã QR PayOS học phí tháng đầu để phụ huynh quét tại quầy hoặc gửi qua Zalo.
 * Hook tự hỏi PayOS định kỳ; khi khoản phí chuyển PAID thì gọi onPaid.
 */
export default function ParentTuitionQrModal({ payment, onClose, onPaid }) {
  const classId = payment.classId;
  const [tuition, setTuition] = useState(null);
  const [error, setError] = useState("");
  const paidRef = useRef(onPaid);
  useEffect(() => {
    paidRef.current = onPaid;
  });

  const load = useCallback(
    () =>
      apiGetClassTuition(classId)
        .then((t) => {
          setError("");
          setTuition(t);
          if (t?.status === "PAID") paidRef.current?.();
        })
        .catch((e) => setError(e.message)),
    [classId],
  );

  useEffect(() => {
    load();
  }, [load]);

  const payable = tuition?.amount != null && !["PAID", "CANCELLED"].includes(tuition.status);
  const { qr, loading, error: qrError, refresh } = useTuitionQr({
    enabled: payable,
    amount: tuition?.amount,
    createQr: () => apiCreateClassTuitionQr(classId),
    sync: () => apiSyncClassTuition(classId),
    reload: load,
  });

  const shareLink = tuition?.token ? `${window.location.origin}/pay/${tuition.token}` : undefined;

  return (
    <ModalShell
      open
      wide
      title="Mã QR thanh toán học phí"
      subtitle={`${payment.className || `Lớp #${classId}`} · ${payment.parentName || "Phụ huynh"} · ${formatVnd(payment.amount)}`}
      onClose={onClose}
      footer={
        payable && (
          <Button variant="outline" className="cursor-pointer" disabled={loading} onClick={refresh}>
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Kiểm tra và làm mới mã
          </Button>
        )
      }
    >
      {(error || qrError) && (
        <p role="alert" className="break-words text-sm text-rose-600 dark:text-rose-400">{error || qrError}</p>
      )}
      {!tuition && !error && <div className="h-72 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
      {tuition && !payable && !error && (
        <p className="text-sm text-slate-600 dark:text-slate-300">Khoản học phí này hiện không cần thu.</p>
      )}
      {payable && !qr && loading && <div className="h-72 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
      {payable && qr && <BankTransferInfo qr={qr} shareLink={shareLink} onCancel={onClose} />}
    </ModalShell>
  );
}
