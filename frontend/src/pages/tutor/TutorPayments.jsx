import { useState } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { AlertTriangle, CheckCircle, ChevronLeft, ChevronRight, CreditCard } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import StatCard from "../../components/ui/StatCard";
import MyPayouts from "../../components/payment/MyPayouts";
import TutorBankAccountCard from "../../components/tutor/TutorBankAccountCard";
import PaymentRow from "../../components/payment/PaymentRow";
import PayosQrModal from "../../components/payment/PayosQrModal";
import { PaymentListSkeleton, StatRowSkeleton } from "../../components/payment/PaymentSkeleton";
import { usePaymentList, usePayosStatusCounts } from "../../components/payment/usePaymentData";
import { apiGetTutorPayments } from "../../lib/paymentApi";
import {
  canPay,
  formatDateTime,
  PAYOS_PAYMENT_STATUS,
} from "../../lib/paymentModel";

const PAGE_SIZE = 10;

export default function TutorPayments() {
  const navigate = useNavigate();
  const [tab, setTab] = useState(PAYOS_PAYMENT_STATUS.UNPAID);
  const [page, setPage] = useState(0);
  const tutorTabs = [
    { key: PAYOS_PAYMENT_STATUS.UNPAID, label: "Chưa thanh toán" },
    { key: PAYOS_PAYMENT_STATUS.PAID, label: "Đã đóng" },
  ];
  const [qrPayment, setQrPayment] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const list = usePaymentList(
    () => apiGetTutorPayments({ status: tab, page, size: PAGE_SIZE }),
    [tab, page, reloadKey]
  );
  const counts = usePayosStatusCounts(
    (status) => apiGetTutorPayments({ status, page: 0, size: 1 }),
    reloadKey
  );

  const reload = () => setReloadKey((value) => value + 1);
  const selectTab = (status) => {
    setTab(status);
    setPage(0);
  };

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Tài chính"
        title="Phí nhận lớp"
        description="Theo dõi khoản phí nhận lớp và thanh toán an toàn bằng QR PayOS."
      />

      {counts ? (
        <div className="grid grid-cols-2 gap-4">
          <StatCard icon={CreditCard} label="Chưa thanh toán" value={counts.UNPAID ?? 0} tone="blue" />
          <StatCard icon={CheckCircle} label="Đã đóng" value={counts.PAID ?? 0} tone="emerald" />
        </div>
      ) : <StatRowSkeleton />}

      <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist">
        {tutorTabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => selectTab(item.key)}
            className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition active:scale-[0.98] ${
              tab === item.key
                ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {item.label}
            {counts?.[item.key] !== undefined && (
              <span className={clsx(
                "rounded-full px-1.5 font-mono text-xs",
                tab === item.key ? "bg-white/20" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
              )}>{counts[item.key]}</span>
            )}
          </button>
        ))}
      </div>

      <Card padded={false}>
        {list.loading ? <PaymentListSkeleton /> : list.error ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <AlertTriangle size={20} className="text-rose-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">{list.error}</p>
            <Button variant="outline" size="sm" onClick={list.reload}>Thử lại</Button>
          </div>
        ) : list.items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Không có khoản phí nào trong mục này.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {list.items.map((payment) => (
              <PaymentRow
                key={payment.id}
                payment={payment}
                showTutor={false}
                onOpen={() => navigate(`/tutor/payments/${payment.id}`)}
                actions={
                  <div className="flex items-center gap-2">
                    <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:inline">{formatDateTime(payment.paidAt || payment.createdAt)}</span>
                    <Button size="sm" disabled={!canPay(payment)} onClick={(event) => { event.stopPropagation(); setQrPayment(payment); }}>
                      <CreditCard size={15} /> Thanh toán
                    </Button>
                  </div>
                }
              />
            ))}
          </div>
        )}
        {list.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Trang <span className="font-mono">{page + 1}</span>/<span className="font-mono">{list.totalPages}</span></span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={16} /></Button>
              <Button variant="outline" size="sm" disabled={page + 1 >= list.totalPages} onClick={() => setPage((value) => value + 1)}><ChevronRight size={16} /></Button>
            </div>
          </div>
        )}
      </Card>

      <TutorBankAccountCard />
      <MyPayouts />

      {qrPayment && <PayosQrModal payment={qrPayment} onClose={() => setQrPayment(null)} onChanged={reload} />}
    </div>
  );
}
