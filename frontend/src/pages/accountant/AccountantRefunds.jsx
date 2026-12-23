import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { PaymentListSkeleton } from "../../components/payment/PaymentSkeleton";
import MoneyRow from "../../components/payment/MoneyRow";
import PaymentTabs from "../../components/payment/PaymentTabs";
import RefundProcessModal from "../../components/complaint/RefundProcessModal";
import { useAuth } from "../../context/AuthContext";
import { apiGetRefundCounts, apiGetRefunds } from "../../lib/complaintApi";
import {
  REFUND_STATUS,
  REFUND_TABS,
  TRANSFER_TYPE_LABEL,
  formatDateTime,
  formatVnd,
} from "../../lib/complaintModel";

const PAGE_SIZE = 10;

/** Xử lý yêu cầu hoàn tiền, dùng cho Kế toán (/accountant/refunds) và Admin (/admin/refunds). */
export default function AccountantRefunds() {
  const { session } = useAuth();
  const [tab, setTab] = useState(REFUND_STATUS.PENDING);
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [openId, setOpenId] = useState(null);

  // Tăng 'version' để useEffect tải lại danh sách và số đếm (gọi sau khi xử lý xong một khoản).
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  // Đổi tab thì về trang đầu (trang ở đây đánh số từ 0 như BE).
  useEffect(() => setPage(0), [tab]);

  useEffect(() => {
    // Tải danh sách theo tab + trang và số đếm các tab; cờ alive bỏ qua kết quả của lần gọi đã cũ. Số hiển thị: khoản đã chuyển thì dùng số duyệt (approvedAmount), chưa thì dùng số yêu cầu.
    let alive = true;
    setLoading(true);
    setError("");
    apiGetRefunds({ tab, page, size: PAGE_SIZE })
      .then((r) => alive && setData(r))
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    apiGetRefundCounts()
      .then((r) => alive && setCounts(r))
      .catch(() => alive && setCounts(null));
    return () => {
      alive = false;
    };
  }, [tab, page, version]);

  const items = data?.items || [];
  const totalPages = data?.totalPages || 0;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Hoàn tiền"
      />

      <PaymentTabs active={tab} onChange={setTab} counts={counts || undefined} tabs={REFUND_TABS} />

      <Card padded={false}>
        {loading && !data ? (
          <PaymentListSkeleton />
        ) : error ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <AlertTriangle size={20} className="text-rose-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">{error}</p>
            <Button variant="outline" size="sm" onClick={reload} className="cursor-pointer">
              Thử lại
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Không có khoản chuyển nào trong mục này.</p>
        ) : (
          <div className={clsx("divide-y divide-slate-200 dark:divide-slate-800", loading && "opacity-60")}>
            {items.map((r) => (
              <MoneyRow
                key={r.id}
                title={r.complainantName}
                sub={TRANSFER_TYPE_LABEL[r.transferType]}
                amount={formatVnd(r.status === REFUND_STATUS.PAID ? r.approvedAmount : r.requestedAmount)}
                note={formatDateTime(r.createdAt)}
                onClick={() => setOpenId(r.id)}
              />
            ))}
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              Trang <span className="font-mono">{page + 1}</span>/<span className="font-mono">{totalPages}</span>
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="cursor-pointer">
                <ChevronLeft size={16} />
              </Button>
              <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)} className="cursor-pointer">
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {openId && (
        <RefundProcessModal
          refundId={openId}
          currentUserId={session?.userId}
          onClose={() => setOpenId(null)}
          onDone={() => {
            setOpenId(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
