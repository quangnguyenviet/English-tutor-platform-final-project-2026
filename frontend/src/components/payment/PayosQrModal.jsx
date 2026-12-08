import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Loader2, RefreshCw } from "lucide-react";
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

const BANK_NAMES_BY_BIN = {
  970436: "Vietcombank",
  970415: "VietinBank",
  970418: "BIDV",
  970405: "Agribank",
  970407: "Techcombank",
  970422: "MB Bank",
  970416: "ACB",
  970432: "VPBank",
  970423: "TPBank",
  970403: "Sacombank",
  970437: "HDBank",
  970441: "VIB",
  970443: "SHB",
  970448: "OCB",
  970429: "SCB",
  970431: "Eximbank",
  970426: "MSB",
  970440: "SeABank",
  970449: "LPBank",
  970454: "BVBank",
};

function transactionMeta(status) {
  return TRANSACTION_STATUS_META[status] || { label: status || "—", tone: "slate" };
}

function bankLabel(bin) {
  if (!bin) return "";
  const name = BANK_NAMES_BY_BIN[bin];
  return name ? `${name} (${bin})` : bin;
}

/** Nút copy nhỏ cho một giá trị, để hỗ trợ chuyển khoản tay khi không quét được QR. */
function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Trình duyệt không hỗ trợ clipboard thì bỏ qua, người dùng vẫn đọc và chép tay được.
    }
  };
  return (
    <div>
      <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 flex items-center gap-2">
        <span className="break-all font-mono font-semibold text-slate-900 dark:text-white">{value}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
          aria-label={`Chép ${label}`}
        >
          {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
        </button>
      </dd>
    </div>
  );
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
          {!finished && (qr.bankAccountNumber || qr.transferContent) && (
            <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Máy không quét được mã? Chuyển khoản tay với thông tin dưới đây:
              </p>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {qr.bankBin && (
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Ngân hàng</dt>
                    <dd className="mt-1 font-semibold text-slate-900 dark:text-white">{bankLabel(qr.bankBin)}</dd>
                  </div>
                )}
                <CopyField label="Số tài khoản" value={qr.bankAccountNumber} />
                {qr.bankAccountName && (
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Tên chủ tài khoản</dt>
                    <dd className="mt-1 font-semibold text-slate-900 dark:text-white">{qr.bankAccountName}</dd>
                  </div>
                )}
                <CopyField label="Số tiền" value={String(qr.amount ?? "")} />
                <div className="col-span-full">
                  <CopyField label="Nội dung chuyển khoản" value={qr.transferContent} />
                </div>
              </dl>
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Nhập đúng nội dung chuyển khoản để hệ thống tự động ghi nhận khoản thanh toán.
              </p>
            </div>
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
              Trạng thái sẽ tự động cập nhật ngay khi thanh toán được xác nhận.
            </p>
          )}
          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        </>
      ) : null}
    </ModalShell>
  );
}
