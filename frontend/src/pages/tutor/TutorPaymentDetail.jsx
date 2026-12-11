import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileWarning,
  History,
  Info,
  MapPin,
  Percent,
  Phone,
  ReceiptText,
  ShieldCheck,
  Users,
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
      .then((data) => !cancelled && setPayment(data))
      .catch((err) => !cancelled && setLoadError(err.message || "Không tải được khoản phí."));
    return () => { cancelled = true; };
  }, [id]);

  const loadTransactions = (pageNum = 0) => {
    setTxPage(pageNum);
    setTransactions((current) => ({ ...current, loading: true, error: "" }));
    apiGetPaymentTransactions(id, { page: pageNum, size: PAGE_SIZE })
      .then((result) => setTransactions({ items: result?.items || [], totalPages: result?.totalPages ?? 0, loading: false, error: "" }))
      .catch((err) => setTransactions((current) => ({ ...current, items: [], totalPages: 0, loading: false, error: err.message || "Không tải được lịch sử giao dịch." })));
  };

  useEffect(() => {
    if (payment?.id) loadTransactions(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment?.id]);

  if (loadError) {
    return (
      <PageFrame>
        <BackLink />
        <Card className="border-rose-200 dark:border-rose-900/60">
          <EmptyState icon={FileWarning} title="Không thể tải khoản phí" description={loadError}>
            <Link to="/tutor/payments"><Button variant="outline" size="sm">Về danh sách phí</Button></Link>
          </EmptyState>
        </Card>
      </PageFrame>
    );
  }

  if (!payment) {
    return (
      <PageFrame>
        <BackLink />
        <div className="space-y-6" aria-busy="true">
          <div className="h-28 animate-pulse rounded-2xl bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-700 dark:to-slate-800" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />)}
          </div>
          <div className="h-72 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </PageFrame>
    );
  }

  const percent = payment.feePercentage !== null && payment.feePercentage !== undefined ? `${Number(payment.feePercentage)}%` : "—";
  const slotsPerWeek = payment.slotsPerWeek ?? 0;
  const meta = PAYOS_PAYMENT_STATUS_META[payment.status] || { label: payment.status || "—", tone: "slate" };
  const paymentEnabled = canPay(payment);
  const StatusIcon = statusIcon(payment.status);
  const dueApplicable = Boolean(payment.dueDate) && payment.status !== PAYOS_PAYMENT_STATUS.PAID && payment.status !== PAYOS_PAYMENT_STATUS.CANCELLED;
  const dueOverdue = dueApplicable && String(payment.dueDate).slice(0, 10) < new Date().toISOString().slice(0, 10);
  const dueLabel = dueApplicable
    ? `${formatDateTime(payment.dueDate).split(" ")[0]}${dueOverdue ? " (quá hạn)" : ""}`
    : "—";

  const refreshPayment = () => apiGetPayment(id).then(setPayment).catch(() => {});
  const refreshAfterQr = () => { loadTransactions(txPage); refreshPayment(); };

  return (
    <PageFrame>
      <BackLink />

      <PageHeader
        className="mb-0"
        eyebrow="Tài chính / Chi tiết khoản phí"
        title={payment.className || `Lớp #${payment.classId}`}
        description={`Khoản phí #${payment.id} · Mã lớp #${payment.classId}`}
        actions={(
          <Button className="w-full cursor-pointer sm:w-auto" disabled={!paymentEnabled} onClick={() => setQrOpen(true)}>
            <CreditCard size={16} /> Thanh toán bằng QR
          </Button>
        )}
      />

      <section className="grid gap-4 lg:grid-cols-5" aria-label="Tổng quan khoản phí">
        <Card className="relative overflow-hidden border-blue-200 bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-900/10 dark:border-blue-500/30 dark:from-blue-700 dark:to-blue-900 lg:col-span-3">
          <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full border-[24px] border-white/10" />
          <div className="relative flex h-full flex-col justify-between gap-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-blue-100">Số tiền phải nộp</p>
                <p className="mt-3 font-mono text-3xl font-bold tracking-tight sm:text-4xl">{formatVnd(payment.amount)}</p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15"><Banknote size={22} /></span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-blue-100">
              <PaymentStatusBadge status={payment.status} />
              <span className="text-blue-200">Cập nhật {formatDateTime(payment.updatedAt || payment.createdAt)}</span>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-5 lg:col-span-2">
          <div>
            <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-emerald-600 dark:text-emerald-400" /><h2 className="text-sm font-semibold text-slate-900 dark:text-white">Thanh toán an toàn</h2></div>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">Quét mã QR bằng ứng dụng ngân hàng để thanh toán. Trạng thái sẽ tự động cập nhật khi thanh toán thành công.</p>
          </div>
          <Button className="w-full" disabled={!paymentEnabled} onClick={() => setQrOpen(true)}><CreditCard size={16} /> Mở mã QR thanh toán</Button>
          {!paymentEnabled && <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><Info size={14} /> Khoản phí này hiện không thể thanh toán.</p>}
        </Card>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Percent} label="Tỷ lệ phí" value={percent} hint={`${slotsPerWeek} buổi/tuần`} tone="slate" />
        <StatCard icon={CalendarDays} label="Học phí mỗi buổi" value={payment.pricePerSession ? formatVnd(payment.pricePerSession) : "—"} tone="blue" />
        <StatCard icon={StatusIcon} label="Trạng thái" value={<PaymentStatusBadge status={payment.status} />} tone={meta.tone} />
        <StatCard
          icon={CalendarDays}
          label="Hạn nộp"
          value={dueLabel}
          tone={dueOverdue ? "rose" : "amber"}
        />
      </div>

      <Card>
        <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Thông tin lớp học</p><h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">Chi tiết khoản phí</h2></div><span className="hidden rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400 sm:inline">#{payment.id}</span></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <InfoItem icon={Users} tone="blue" label="Học viên" value={payment.studentName || "—"} />
          <InfoItem icon={Phone} tone="emerald" label="Phụ huynh" value={payment.parentName || "—"} detail={payment.parentPhone} />
          <InfoItem icon={MapPin} tone="violet" label="Hình thức dạy" value={TEACHING_MODE_LABELS[payment.teachingMode] || payment.teachingMode || "—"} />
          <InfoItem icon={CalendarDays} tone="amber" label="Lịch học dự kiến" value={`${slotsPerWeek} buổi/tuần`} detail={payment.pricePerSession ? `${percent} · ${formatVnd(payment.amount)}` : undefined} />
          <InfoItem icon={ReceiptText} tone="slate" label="Ngày tạo" value={formatDateTime(payment.createdAt)} />
        </div>
      </Card>

      <Card padded={false}>
        <div className="flex items-start justify-between gap-4 p-5"><div><div className="flex items-center gap-2"><History size={18} className="text-blue-600 dark:text-blue-400" /><h2 className="text-base font-semibold text-slate-900 dark:text-white">Lịch sử giao dịch</h2></div><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Các lần tạo và xác nhận thanh toán của khoản phí này</p></div><Button variant="outline" size="sm" onClick={() => loadTransactions(txPage)}>Làm mới</Button></div>
        {transactions.loading ? <div className="space-y-3 border-t border-slate-200 p-5 dark:border-slate-800" aria-busy="true"><div className="h-16 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" /><div className="h-16 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" /></div> : transactions.error ? <div className="border-t border-slate-200 p-5 text-sm text-rose-600 dark:border-slate-800 dark:text-rose-400">{transactions.error}</div> : transactions.items.length === 0 ? <div className="border-t border-slate-200 dark:border-slate-800"><EmptyState icon={History} title="Chưa có giao dịch" description="Khoản phí này chưa phát sinh giao dịch thanh toán." /></div> : <div className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">{transactions.items.map((item) => { const txMeta = transactionMeta(item.status); return <TransactionRow key={item.id} item={item} meta={txMeta} />; })}</div>}
        {transactions.totalPages > 1 && <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm dark:border-slate-800"><span className="text-slate-500 dark:text-slate-400">Trang <span className="font-mono">{txPage + 1}</span>/<span className="font-mono">{transactions.totalPages}</span></span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={txPage === 0} onClick={() => loadTransactions(txPage - 1)}>Trước</Button><Button variant="outline" size="sm" disabled={txPage + 1 >= transactions.totalPages} onClick={() => loadTransactions(txPage + 1)}>Sau</Button></div></div>}
      </Card>

      {qrOpen && <PayosQrModal payment={payment} onClose={() => { setQrOpen(false); refreshAfterQr(); }} onChanged={refreshAfterQr} />}
    </PageFrame>
  );
}

function PageFrame({ children }) { return <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">{children}</div>; }

function BackLink() { return <Link to="/tutor/payments" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"><ArrowLeft size={16} /> Về danh sách phí nhận lớp</Link>; }

function InfoItem({ icon: Icon, tone, label, value, detail }) { const colors = { blue: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400", emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400", violet: "bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400", amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400", slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" }; return <div className="flex min-w-0 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${colors[tone]}`}><Icon size={17} /></span><div className="min-w-0"><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 truncate text-sm font-medium text-slate-900 dark:text-white">{value}</p>{detail && <p className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400">{detail}</p>}</div></div>; }

function TransactionRow({ item, meta }) { return <div className="flex gap-3 p-5"><span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${meta.tone === "emerald" ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400" : meta.tone === "amber" ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" : meta.tone === "rose" ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}><ArrowUpRight size={17} /></span><div className="min-w-0 flex-1"><div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-mono text-xs text-slate-500 dark:text-slate-400">Mã giao dịch {item.providerOrderCode}</p><p className="mt-1 text-sm text-slate-900 dark:text-white">Tạo {formatDateTime(item.createdAt)}{item.notifiedAt ? ` · Nhận thông báo ${formatDateTime(item.notifiedAt)}` : ""}</p>{item.anomalyNote && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{item.anomalyNote}</p>}</div><div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1"><Badge tone={meta.tone} size="xs">{meta.label}</Badge><p className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{formatVnd(item.receivedAmount || item.requestedAmount)}</p></div></div></div></div>; }

function EmptyState({ icon: Icon, title, description, children }) { return <div className="flex flex-col items-center gap-2 px-5 py-10 text-center"><Icon size={32} className="text-slate-300 dark:text-slate-600" /><p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{title}</p><p className="max-w-md text-xs text-slate-400 dark:text-slate-500">{description}</p>{children && <div className="mt-2">{children}</div>}</div>; }
