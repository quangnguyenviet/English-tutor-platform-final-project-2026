import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, FileWarning } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import StatCard from "../../components/ui/StatCard";
import PaymentTransactionDetailModal from "../../components/payment/PaymentTransactionDetailModal";
import { PaymentListSkeleton, StatRowSkeleton } from "../../components/payment/PaymentSkeleton";
import {
  apiGetTransactionAnomalies,
  apiGetTransactionCounts,
} from "../../lib/paymentApi";
import { formatDateTime, formatVnd, TRANSACTION_STATUS_META } from "../../lib/paymentModel";

const PAGE_SIZE = 10;

function transactionMeta(status) {
  return TRANSACTION_STATUS_META[status] || { label: status || "—", tone: "slate" };
}

/** Giao dịch PayOS bất thường, dùng chung cho Admin và Kế toán. */
export default function PaymentTransactions() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [countsError, setCountsError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState(null);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    apiGetTransactionAnomalies({ page, size: PAGE_SIZE })
      .then((result) => alive && setData(result))
      .catch((err) => alive && setError(err.message || "Không tải được giao dịch bất thường."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [page, reloadKey]);

  useEffect(() => {
    let alive = true;
    setCountsError("");
    apiGetTransactionCounts()
      .then((result) => alive && setCounts(result))
      .catch((err) => alive && setCountsError(err.message || "Không tải được số liệu tổng quan."));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const items = data?.items || [];
  const totalPages = data?.totalPages || 0;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Tài chính"
        title="Giao dịch thanh toán"
        description="Theo dõi giao dịch PayOS bất thường và gắn thủ công sau khi đối chiếu đầy đủ."
      />

      {counts ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <StatCard icon={FileWarning} label="Giao dịch mồ côi" value={counts.ORPHAN ?? 0} tone="violet" />
          <StatCard icon={CircleAlert} label="Giao dịch bất thường" value={counts.ANOMALY ?? 0} tone="rose" />
          <StatCard icon={CircleCheck} label="Đã thanh toán, chờ đối soát" value={counts.PAID ?? 0} tone="emerald" />
        </div>
      ) : countsError ? (
        <Card><p className="text-sm text-rose-600 dark:text-rose-400">{countsError}</p></Card>
      ) : <StatRowSkeleton />}

      <Card padded={false}>
        {loading && !data ? <PaymentListSkeleton /> : error ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <AlertTriangle size={20} className="text-rose-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">{error}</p>
            <Button variant="outline" size="sm" onClick={reload}>Thử lại</Button>
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Không có giao dịch bất thường nào.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((transaction) => {
              const meta = transactionMeta(transaction.status);
              return (
                <button
                  key={transaction.id}
                  type="button"
                  onClick={() => setSelected(transaction)}
                  className="flex w-full cursor-pointer flex-col gap-3 p-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{transaction.providerOrderCode || "****"}</span>
                      <Badge tone={meta.tone} size="xs">{meta.label}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-900 dark:text-white">
                      Nhận lúc {formatDateTime(transaction.notifiedAt || transaction.createdAt)}
                    </p>
                    {transaction.anomalyNote && <p className="mt-0.5 truncate text-xs text-rose-600 dark:text-rose-400">{transaction.anomalyNote}</p>}
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                      {formatVnd(transaction.receivedAmount || transaction.requestedAmount)}
                    </span>
                    <span className="text-xs font-medium text-blue-600 dark:text-blue-400">Xem chi tiết</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Trang <span className="font-mono">{page + 1}</span>/<span className="font-mono">{totalPages}</span></span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={16} /></Button>
              <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((value) => value + 1)}><ChevronRight size={16} /></Button>
            </div>
          </div>
        )}
      </Card>

      {selected && (
        <PaymentTransactionDetailModal
          transaction={selected}
          onClose={() => setSelected(null)}
          onLinked={() => {
            setSelected(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
