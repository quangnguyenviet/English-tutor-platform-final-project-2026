import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  FileWarning,
  History,
  MapPin,
  Percent,
  Phone,
  Users,
  Wallet,
} from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import StatCard from "../../components/ui/StatCard";
import Badge from "../../components/ui/Badge";
import PaymentStatusBadge from "../../components/payment/PaymentStatusBadge";
import PayosQrModal from "../../components/payment/PayosQrModal";
import { apiGetPayment, apiGetPaymentTransactions } from "../../lib/paymentApi";
import { TEACHING_MODE_LABELS } from "../../lib/classroomApi";
import {
  canPay,
  formatDateTime,
  formatVnd,
  PAYOS_PAYMENT_STATUS,
  PAYOS_PAYMENT_STATUS_META,
  TRANSACTION_STATUS_META,
} from "../../lib/paymentModel";

const PAGE_SIZE = 10;

function statusIcon(status) {
  if (status === PAYOS_PAYMENT_STATUS.PAID) return CheckCircle2;
  if (status === PAYOS_PAYMENT_STATUS.PENDING) return Clock;
  if (status === PAYOS_PAYMENT_STATUS.UNPAID) return Banknote;
  return FileWarning;
}

function transactionMeta(status) {
  return TRANSACTION_STATUS_META[status] || { label: status || "—", tone: "slate" };
}

export default function TutorPaymentDetail() {
  const { id } = useParams();
  const [payment, setPayment] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [qrOpen, setQrOpen] = useState(false);
  const [transactions, setTransactions] = useState({ items: [], totalPages: 0, loading: true, error: "" });
  const [txPage, setTxPage] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadError("");
    setPayment(null);
    apiGetPayment(id)
      .then((d) => !cancelled && setPayment(d))
      .catch((err) => !cancelled && setLoadError(err.message || "Không tải được khoản phí."));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const loadTransactions = (pageNum = 0) => {
    setTxPage(pageNum);
    setTransactions((t) => ({ ...t, loading: true, error: "" }));
    apiGetPaymentTransactions(id, { page: pageNum, size: PAGE_SIZE })
      .then((result) =>
        setTransactions({ items: result?.items || [], totalPages: result?.totalPages ?? 0, loading: false, error: "" })
      )
      .catch((err) =>
        setTransactions((t) => ({ ...t, items: [], totalPages: 0, loading: false, error: err.message || "Không tải được lịch sử giao dịch." }))
      );
  };

  useEffect(() => {
    if (payment?.id) loadTransactions(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment?.id]);

  if (loadError) {
    return (
      <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
        <BackLink />
        <Card>
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <FileWarning size={20} className="text-rose-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">{loadError}</p>
            <Link to="/tutor/payments">
              <Button variant="outline" size="sm" className="cursor-pointer">Về danh sách</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
        <BackLink />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  const percent =
    payment.feePercentage !== null && payment.feePercentage !== undefined
      ? `${Number(payment.feePercentage)}%`
      : "—";
  const slotsPerWeek = payment.slotsPerWeek ?? 0;
  const meta = PAYOS_PAYMENT_STATUS_META[payment.status] || { label: payment.status || "—", tone: "slate" };
  const pendingTransaction = transactions.items.find((item) => item.status === "PENDING");
  const pendingExpired = pendingTransaction?.expiresAt && new Date(pendingTransaction.expiresAt).getTime() <= Date.now();
  const paymentEnabled = canPay(payment);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <BackLink />

      <PageHeader
        eyebrow="Tài chính"
        title={payment.className || `Lớp #${payment.classId}`}
        description={`Khoản phí nhận lớp · Mã lớp #${payment.classId} · Tạo ${formatDateTime(payment.createdAt)}`}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Banknote} label="Số tiền phải nộp" value={formatVnd(payment.amount)} tone="blue" />
        <StatCard
          icon={Percent}
          label="Tỷ lệ phí"
          value={percent}
          hint={`${slotsPerWeek} buổi/tuần`}
          tone="slate"
        />
        <StatCard
          icon={Wallet}
          label="Đã thanh toán"
          value={payment.paidAt ? formatDateTime(payment.paidAt) : "Chưa"}
          tone="emerald"
        />
        <StatCard
          icon={statusIcon(payment.status)}
          label="Trạng thái"
          value={<PaymentStatusBadge status={payment.status} />}
          tone={meta.tone}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Thông tin lớp</h2>
          <div className="mt-4 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40">
                <Users size={18} className="text-blue-600 dark:text-blue-400" />
              </span>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Học viên</p>
                <p className="text-slate-900 dark:text-white">{payment.studentName || "—"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
                <Phone size={18} className="text-emerald-600 dark:text-emerald-400" />
              </span>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Phụ huynh</p>
                <p className="text-slate-900 dark:text-white">
                  {payment.parentName || "—"}
                  {payment.parentPhone ? (
                    <span className="ml-2 font-mono text-slate-500 dark:text-slate-400">{payment.parentPhone}</span>
                  ) : null}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/40">
                <MapPin size={18} className="text-violet-600 dark:text-violet-400" />
              </span>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Hình thức dạy</p>
                <p className="text-slate-900 dark:text-white">
                  {TEACHING_MODE_LABELS[payment.teachingMode] || payment.teachingMode || "—"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40">
                <CalendarDays size={18} className="text-amber-600 dark:text-amber-400" />
              </span>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Số buổi/tuần</p>
                <p className="text-slate-900 dark:text-white">{slotsPerWeek} buổi/tuần</p>
                {payment.pricePerSession ? (
                  <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                    Học phí {formatVnd(payment.pricePerSession)}/buổi · {percent} = {formatVnd(payment.amount)}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Thanh toán</h2>
            <Badge tone={meta.tone} size="xs">{meta.label}</Badge>
          </div>
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
            Thanh toán bằng QR PayOS. Khi giao dịch thành công, hệ thống tự động xác nhận khoản phí.
          </p>
          <Button
            className="mt-5 w-full cursor-pointer"
            disabled={!paymentEnabled}
            onClick={() => setQrOpen(true)}
          >
            <CreditCard size={16} />
            {payment.status === PAYOS_PAYMENT_STATUS.PENDING
              ? (pendingExpired ? "Lấy mã mới" : "Mở mã thanh toán")
              : "Thanh toán ngay"}
          </Button>
          {payment.status === PAYOS_PAYMENT_STATUS.PENDING && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {pendingExpired
                ? "Mã QR cũ đã hết hạn. Bạn có thể lấy mã mới."
                : "Có giao dịch QR đang chờ xử lý, vui lòng tiếp tục thanh toán bằng mã hiện tại."}
            </p>
          )}
        </Card>
      </div>

      <Card padded={false}>
        <div className="flex items-center justify-between p-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <History size={18} className="text-blue-600 dark:text-blue-400" />
            Lịch sử giao dịch
          </h2>
          <Button variant="outline" size="sm" onClick={() => loadTransactions(txPage)}>Làm mới</Button>
        </div>
        {transactions.loading ? (
          <div className="space-y-3 p-4" aria-busy="true">
            <div className="h-12 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        ) : transactions.error ? (
          <div className="p-4 text-sm text-slate-500 dark:text-slate-400">{transactions.error}</div>
        ) : transactions.items.length === 0 ? (
          <p className="p-4 text-sm text-slate-500 dark:text-slate-400">Chưa có giao dịch nào cho khoản phí này.</p>
        ) : (
          <div className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {transactions.items.map((item) => {
              const txMeta = transactionMeta(item.status);
              return (
                <div key={item.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">Mã giao dịch {item.providerOrderCode}</p>
                    <p className="mt-0.5 text-sm text-slate-900 dark:text-white">
                      Tạo {formatDateTime(item.createdAt)}
                      {item.notifiedAt ? ` · Nhận thông báo ${formatDateTime(item.notifiedAt)}` : ""}
                    </p>
                    {item.anomalyNote && <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-400">{item.anomalyNote}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                    <Badge tone={txMeta.tone} size="xs">{txMeta.label}</Badge>
                    <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                      {formatVnd(item.receivedAmount || item.requestedAmount)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {transactions.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              Trang <span className="font-mono">{txPage + 1}</span>/<span className="font-mono">{transactions.totalPages}</span>
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={txPage === 0} onClick={() => loadTransactions(txPage - 1)}>Trước</Button>
              <Button variant="outline" size="sm" disabled={txPage + 1 >= transactions.totalPages} onClick={() => loadTransactions(txPage + 1)}>Sau</Button>
            </div>
          </div>
        )}
      </Card>

      {qrOpen && (
        <PayosQrModal
          payment={payment}
          onClose={() => {
            setQrOpen(false);
            loadTransactions(txPage);
            apiGetPayment(id).then((d) => setPayment(d)).catch(() => {});
          }}
          onChanged={() => {
            loadTransactions(txPage);
            apiGetPayment(id).then((d) => setPayment(d)).catch(() => {});
          }}
        />
      )}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/tutor/payments"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
    >
      <ArrowLeft size={16} />
      Về danh sách phí nhận lớp
    </Link>
  );
}
