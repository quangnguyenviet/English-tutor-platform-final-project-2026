import { useEffect, useState } from "react";
import { AlertTriangle, Search } from "lucide-react";
import PageHeader from "../ui/PageHeader";
import Card from "../ui/Card";
import Button from "../ui/Button";
import StatCard from "../ui/StatCard";
import ModalShell from "./ModalShell";
import PaymentRow from "./PaymentRow";
import PaymentTabs from "./PaymentTabs";
import { PaymentListSkeleton, StatRowSkeleton } from "./PaymentSkeleton";
import { usePaymentList, useStatusCounts } from "./usePaymentData";
import { apiGetPayment, apiSearchPayments } from "../../lib/paymentApi";
import {
  PAYOS_PAYMENT_STATUS,
  PAYOS_PAYMENT_TABS,
  PAYOS_TRACKED_STATUSES,
  formatDateTime,
  formatVnd,
} from "../../lib/paymentModel";

function useDebounced(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/**
 * Màn hình khoản phí dùng chung cho Kế toán và Admin: xem chỉ đọc.
 * Thanh toán diễn ra qua QR PayOS của gia sư; xử lý giao dịch bất thường
 * nằm ở trang "Giao dịch thanh toán".
 */
export default function PaymentReviewPage() {
  const [tab, setTab] = useState(PAYOS_PAYMENT_STATUS.UNPAID);
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebounced(keyword);
  const [version, setVersion] = useState(0);
  const [viewing, setViewing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState("");

  const list = usePaymentList(
    () => apiSearchPayments({ status: tab, keyword: debouncedKeyword, page: 0, size: 20 }),
    [tab, debouncedKeyword, version]
  );
  const counts = useStatusCounts(
    (status) => apiSearchPayments({ status, page: 0, size: 1 }),
    version,
    PAYOS_TRACKED_STATUSES
  );

  function openDetail(payment) {
    setDetail(null);
    setDetailError("");
    setViewing(payment);
    apiGetPayment(payment.id)
      .then(setDetail)
      .catch((err) => setDetailError(err.message || "Không tải được chi tiết khoản phí."));
  }

  const current = detail || viewing;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Tài chính"
        title="Đối chiếu phí nhận lớp"
        description="Xem các khoản phí và trạng thái thanh toán PayOS. Giao dịch bất thường được xử lý tại mục Giao dịch thanh toán."
      />

      {counts ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <StatCard icon={AlertTriangle} label="Chưa thanh toán" value={counts.UNPAID ?? 0} tone="blue" />
          <StatCard icon={AlertTriangle} label="Đang chờ" value={counts.PENDING ?? 0} tone="amber" />
          <StatCard icon={AlertTriangle} label="Đã đóng" value={counts.PAID ?? 0} tone="emerald" />
        </div>
      ) : (
        <StatRowSkeleton />
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <PaymentTabs active={tab} onChange={setTab} counts={counts || undefined} tabs={PAYOS_PAYMENT_TABS} />
        <div className="relative w-full lg:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setVersion((v) => v + 1);
            }}
            placeholder="Mã lớp, tên gia sư, SĐT phụ huynh"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      <Card padded={false}>
        {list.loading ? (
          <PaymentListSkeleton />
        ) : list.error ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <AlertTriangle size={20} className="text-rose-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">{list.error}</p>
            <Button variant="outline" size="sm" onClick={list.reload} className="cursor-pointer">
              Thử lại
            </Button>
          </div>
        ) : list.items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Không có khoản phí nào trong mục này.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {list.items.map((payment) => (
              <PaymentRow
                key={payment.id}
                payment={payment}
                onOpen={() => openDetail(payment)}
              />
            ))}
          </div>
        )}
      </Card>

      {viewing && (
        <ModalShell
          open
          title="Chi tiết khoản phí"
          subtitle={current?.className || `Lớp #${current?.classId}`}
          onClose={() => setViewing(null)}
          footer={
            <Button variant="outline" onClick={() => setViewing(null)} className="cursor-pointer">
              Đóng
            </Button>
          }
        >
          {detailError ? (
            <p className="text-sm text-rose-600 dark:text-rose-400">{detailError}</p>
          ) : !detail ? (
            <div className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Số tiền</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white">{formatVnd(detail.amount)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Trạng thái</dt>
                <dd className="text-slate-900 dark:text-white">
                  {(PAYOS_PAYMENT_TABS.find((t) => t.key === detail.status)?.label) || detail.status || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Học viên</dt>
                <dd className="text-slate-900 dark:text-white">{detail.studentName || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Phụ huynh</dt>
                <dd className="text-slate-900 dark:text-white">
                  {detail.parentName || "—"}
                  {detail.parentPhone ? (
                    <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">{detail.parentPhone}</span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Tạo lúc</dt>
                <dd className="font-mono text-slate-900 dark:text-white">{formatDateTime(detail.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Thời điểm thanh toán</dt>
                <dd className="font-mono text-slate-900 dark:text-white">{formatDateTime(detail.paidAt)}</dd>
              </div>
            </dl>
          )}
        </ModalShell>
      )}
    </div>
  );
}
