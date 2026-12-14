import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Card from "../ui/Card";
import Button from "../ui/Button";
import { PaymentListSkeleton } from "./PaymentSkeleton";
import MoneyRow from "./MoneyRow";
import { apiGetPaymentTransfers } from "../../lib/paymentApi";
import { fetchAll } from "../../lib/paymentExport";
import { formatDateTime, formatVnd } from "../../lib/paymentModel";
import { groupByClass } from "../../lib/paymentGroups";

async function loadGroups(query) {
  const payments = await fetchAll(query);
  const ids = payments.map((p) => p.id);
  const transfers = [];
  for (let i = 0; i < ids.length; i += 100) {
    transfers.push(...((await apiGetPaymentTransfers(ids.slice(i, i + 100))) || []));
  }
  return groupByClass(payments, transfers);
}

function Stat({ label, value, alert = false }) {
  return (
    <span className="text-xs text-slate-500 dark:text-slate-400">
      {label}{" "}
      <span className={`font-mono font-semibold ${alert ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"}`}>
        {value}
      </span>
    </span>
  );
}

/** Kết quả tìm kiếm gộp theo lớp: số phải nộp, đã nhận và từng lần chuyển tiền. */
export default function ClassPaymentGroups({ query, onOpen, otherTab, otherCount, onSwitchTab }) {
  const [state, setState] = useState({ groups: null, error: "" });

  // query là object mới ở mỗi lần render nên so sánh theo nội dung.
  const queryKey = JSON.stringify(query);

  useEffect(() => {
    let alive = true;
    setState({ groups: null, error: "" });
    loadGroups(JSON.parse(queryKey))
      .then((groups) => alive && setState({ groups, error: "" }))
      .catch((err) => alive && setState({ groups: [], error: err.message || "Không tải được dữ liệu." }));
    return () => {
      alive = false;
    };
  }, [queryKey]);

  const { groups, error } = state;
  if (!groups) return <Card padded={false}><PaymentListSkeleton /></Card>;
  if (error || !groups.length) {
    return (
      <Card className="flex flex-col items-center gap-2 text-center">
        {error && <AlertTriangle size={20} className="text-rose-500" />}
        <p className="text-sm text-slate-500 dark:text-slate-400">{error || "Không có khoản phí nào trong mục này."}</p>
        {!error && otherCount > 0 && (
          <Button variant="outline" size="sm" onClick={onSwitchTab} className="cursor-pointer">
            Xem {otherCount} khoản ở tab "{otherTab.label}"
          </Button>
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <Card key={group.classId} padded={false}>
          <div className="space-y-1 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{group.className}</h2>
            <p className="flex flex-wrap gap-x-4 gap-y-1">
              <Stat label="Phải nộp" value={formatVnd(group.due)} />
              <Stat label="Đã nhận" value={formatVnd(group.received)} />
              {group.missing > 0 && <Stat label="Còn thiếu" value={formatVnd(group.missing)} alert />}
              {group.excess > 0 && <Stat label="Chuyển dư" value={formatVnd(group.excess)} alert />}
              <Stat label="Số lần chuyển" value={group.transferCount} />
            </p>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {group.payments.map(({ payment, transfers }) => (
              <div key={payment.id}>
                <MoneyRow
                  title={payment.payerType === "PARENT" ? "Học phí phụ huynh" : "Phí nhận lớp của gia sư"}
                  sub={payment.payerType === "PARENT"
                    ? `${payment.parentName} · ${payment.parentPhone}`
                    : `${payment.tutorName} · ${payment.tutorPhone}`}
                  amount={formatVnd(payment.amount)}
                  note={payment.status === "PAID" ? "Đã thu" : payment.status === "CANCELLED" ? "Đã huỷ" : "Chờ thanh toán"}
                  onClick={() => onOpen(payment)}
                />
                {transfers.length > 0 && (
                  <ol className="mx-4 mb-3 space-y-1 border-l-2 border-slate-200 pl-3 dark:border-slate-800">
                    {transfers.map((t, index) => (
                      <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          Lần {index + 1} · <span className="font-mono">{formatDateTime(t.receivedAt)}</span>
                        </span>
                        <span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-white">
                            {formatVnd(t.receivedAmount)}
                          </span>
                          <span className={t.alert ? "ml-2 text-rose-600 dark:text-rose-400" : "ml-2 text-slate-500 dark:text-slate-400"}>
                            {t.verdict}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
