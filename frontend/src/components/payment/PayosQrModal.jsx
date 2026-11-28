import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import QRCode from "qrcode";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import ModalShell from "./ModalShell";
import {
  apiCreatePayosQr,
  apiGetPaymentTransactions,
} from "../../lib/paymentApi";
import {
  formatDateTime,
  formatVnd,
  TRANSACTION_STATUS_META,
  TRANSACTION_STATUS,
} from "../../lib/paymentModel";

const POLL_MS = 15_000;

function transactionMeta(status) {
  return TRANSACTION_STATUS_META[status] || { label: status || "—", tone: "slate" };
}

function transactionForQr(page, qr) {
  const items = page?.items || [];
  return items.find((item) => item.id === qr.transactionId) || items[0] || null;
}

/** Modal tạo QR PayOS và theo dõi giao dịch bằng dữ liệu backend. */
export default function PayosQrModal({ payment, onClose, onChanged }) {
  const [qr, setQr] = useState(null);
  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [qrImage, setQrImage] = useState("");
  const [qrImageError, setQrImageError] = useState("");
  const createStartedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setQrImage("");
    setQrImageError("");

    if (!qr?.qrCode) return undefined;

    QRCode.toDataURL(qr.qrCode, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 320,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrImage(url);
      })
      .catch(() => {
        if (!cancelled) setQrImageError("Không thể tạo hình mã QR từ dữ liệu PayOS.");
      });

    return () => {
      cancelled = true;
    };
  }, [qr?.qrCode]);

  const createQr = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiCreatePayosQr(payment.id);
      setQr(result);
      onChanged?.();
    } catch (err) {
      setError(err.message || "Không thể tạo mã QR PayOS.");
    } finally {
      setLoading(false);
    }
  }, [payment.id, onChanged]);

  const refreshTransaction = useCallback(async () => {
    if (!qr?.transactionId) return;
    setRefreshing(true);
    try {
      const page = await apiGetPaymentTransactions(payment.id, { page: 0, size: 20 });
      const next = transactionForQr(page, qr);
      if (next) {
        setTransaction(next);
        if (next.status !== TRANSACTION_STATUS.PENDING) onChanged?.();
      }
    } catch (err) {
      setError(err.message || "Không thể cập nhật trạng thái giao dịch.");
    } finally {
      setRefreshing(false);
    }
  }, [payment.id, qr, onChanged]);

  useEffect(() => {
    if (createStartedRef.current) return;
    createStartedRef.current = true;
    createQr();
  }, [createQr]);

  useEffect(() => {
    if (!qr?.transactionId || transaction?.status !== TRANSACTION_STATUS.PENDING) return undefined;
    const timer = window.setInterval(refreshTransaction, POLL_MS);
    return () => window.clearInterval(timer);
  }, [qr, transaction, refreshTransaction]);

  const status = transaction?.status || TRANSACTION_STATUS.PENDING;
  const meta = transactionMeta(status);
  const finished = status !== TRANSACTION_STATUS.PENDING;

  return (
    <ModalShell
      open
      title={finished ? "Kết quả thanh toán" : "Thanh toán bằng QR PayOS"}
      subtitle={payment.className || `Lớp #${payment.classId}`}
      onClose={onClose}
      busy={loading || refreshing}
      footer={
        <>
          {!finished && (
            <Button variant="outline" onClick={refreshTransaction} disabled={loading || refreshing}>
              {refreshing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
              Làm mới
            </Button>
          )}
          <Button variant="outline" onClick={onClose} disabled={loading || refreshing}>Đóng</Button>
        </>
      }
    >
      {loading && !qr ? (
        <div className="space-y-3" aria-busy="true">
          <div className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      ) : error && !qr ? (
        <div className="space-y-3 text-center">
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <Button onClick={createQr} disabled={loading}>
            {loading && <Loader2 size={16} className="animate-spin" />} Thử lại
          </Button>
        </div>
      ) : qr ? (
        <>
          <div className="flex justify-center">
            <div className="flex max-w-full flex-col items-center rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-white">
              {qrImage ? (
                <img
                  src={qrImage}
                  alt="Mã QR thanh toán PayOS"
                  className="h-64 w-64 max-w-full object-contain"
                />
              ) : (
                <div className="flex h-64 w-64 max-w-full items-center justify-center rounded-lg bg-slate-100 p-4 text-center text-xs text-slate-500">
                  {qrImageError || "Đang tạo mã QR..."}
                </div>
              )}
              <p className="mt-2 text-center text-xs text-slate-500">Mở ứng dụng ngân hàng để quét mã</p>
            </div>
          </div>
          {qr.qrCode && (
            <details className="rounded-xl border border-slate-200 dark:border-slate-800">
              <summary className="cursor-pointer px-4 py-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                Xem dữ liệu mã QR
              </summary>
              <p className="break-all border-t border-slate-200 px-4 py-3 font-mono text-[11px] leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                {qr.qrCode}
              </p>
            </details>
          )}
          <div className="flex items-center justify-between gap-3">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            {qr.checkoutUrl && (
              <Button as="a" href={qr.checkoutUrl} target="_blank" rel="noreferrer" variant="outline" size="sm">
                <ExternalLink size={15} /> Mở trang thanh toán
              </Button>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-950">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Mã giao dịch</dt>
              <dd className="mt-1 break-all font-mono text-slate-900 dark:text-white">{qr.providerOrderCode || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Số tiền</dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900 dark:text-white">{formatVnd(qr.amount)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Hết hạn lúc</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-white">{formatDateTime(qr.expiresAt)}</dd>
            </div>
          </dl>
          {!finished && (
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              Hệ thống tự kiểm tra trạng thái mỗi 15 giây. Chỉ đóng khoản phí sau khi backend xác nhận thành công.
            </p>
          )}
          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        </>
      ) : null}
    </ModalShell>
  );
}
