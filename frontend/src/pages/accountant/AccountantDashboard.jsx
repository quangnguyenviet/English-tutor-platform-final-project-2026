import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import MoneyRow from "../../components/payment/MoneyRow";
import { apiGetPaymentTotal, apiGetPayouts, apiSearchPayments } from "../../lib/paymentApi";
import { apiGetAbnormalCounts, apiGetRefundCounts } from "../../lib/complaintApi";
import { PAYOS_PAYMENT_STATUS, formatVnd } from "../../lib/paymentModel";
import { periodOptions } from "../../lib/periodRange";

const RECENT_SIZE = 5;

/** Tải từng phần độc lập: một API lỗi thì chỉ ô đó hiện "—". */
function useData(fetcher) {
  const [data, setData] = useState(undefined);
  useEffect(() => {
    let alive = true;
    fetcher()
      .then((result) => alive && setData(result))
      .catch(() => alive && setData(null));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return data;
}

function Figure({ to, label, value, hint }) {
  return (
    <Link to={to} className="block rounded-xl">
      <Card className="h-full transition-colors hover:border-blue-300 dark:hover:border-blue-800">
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white">
          {value === undefined ? (
            <span className="inline-block h-7 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          ) : (
            value
          )}
        </p>
        {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      </Card>
    </Link>
  );
}

/** undefined = đang tải, null = lỗi. */
const show = (data, format) => (data === undefined ? undefined : data === null ? "—" : format(data));

export default function AccountantDashboard() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [month] = useState(() => periodOptions("month")[0]);
  const { paidFrom, paidTo } = month;

  const revenue = useData(() => apiGetPaymentTotal({ status: PAYOS_PAYMENT_STATUS.PAID, paidFrom, paidTo }));
  const waiting = useData(() => apiGetPaymentTotal({ status: PAYOS_PAYMENT_STATUS.UNPAID }));
  const payouts = useData(() => apiGetPayouts("PENDING").then((list) => list || []));
  const refunds = useData(apiGetRefundCounts);
  const abnormals = useData(apiGetAbnormalCounts);
  const recent = useData(() =>
    apiSearchPayments({ status: PAYOS_PAYMENT_STATUS.PAID, size: RECENT_SIZE }).then((page) => page?.items || [])
  );

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader title={`Xin chào, ${session?.name || "Kế toán"}`} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Figure to="/accountant/payments" label={`Đã thu · ${month.label}`} value={show(revenue, formatVnd)} />
        <Figure to="/accountant/payments" label="Đang chờ thanh toán" value={show(waiting, formatVnd)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Figure
          to="/accountant/payouts"
          label="Chờ chi cho gia sư"
          value={show(payouts, (list) => list.length)}
          hint={show(payouts, (list) => formatVnd(list.reduce((sum, p) => sum + Number(p.payableAmount || 0), 0)))}
        />
        <Figure to="/accountant/refunds" label="Chờ hoàn tiền" value={show(refunds, (c) => c.PENDING ?? 0)} />
        <Figure
          to="/accountant/payment-transactions"
          label="Giao dịch chờ xác minh"
          value={show(abnormals, (c) => c.PENDING ?? 0)}
        />
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Khoản thu gần đây</h2>
        <Card padded={false}>
          {recent === undefined ? (
            <div className="m-4 h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />
          ) : !recent?.length ? (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {recent === null ? "Không tải được dữ liệu." : "Chưa có khoản thu nào."}
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {recent.map((p) => (
                <MoneyRow
                  key={p.id}
                  title={p.className || `Lớp #${p.classId}`}
                  sub={p.payerType === "PARENT" ? p.parentName : p.tutorName}
                  amount={formatVnd(p.amount)}
                  note={p.paidAt ? new Date(p.paidAt).toLocaleDateString("vi-VN") : null}
                  onClick={() => navigate("/accountant/payments")}
                />
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
