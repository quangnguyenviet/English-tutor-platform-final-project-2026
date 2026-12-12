import { useEffect, useState } from "react";
import { CircleCheck, Clock, Wallet, XCircle } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import AbnormalList from "../../components/complaint/AbnormalList";
import { StatRowSkeleton } from "../../components/payment/PaymentSkeleton";
import { apiGetAbnormalCounts } from "../../lib/complaintApi";

/** Xác minh đơn giao dịch bất thường do Lễ tân gửi, dùng chung cho Admin và Kế toán. */
export default function PaymentTransactions() {
  const [counts, setCounts] = useState(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    apiGetAbnormalCounts()
      .then((result) => alive && setCounts(result))
      .catch(() => alive && setCounts({}));
    return () => {
      alive = false;
    };
  }, [version]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader title="Giao dịch bất thường" />

      {counts ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={Clock} label="Chờ xác minh" value={counts.PENDING ?? 0} tone="amber" />
          <StatCard icon={Wallet} label="Chờ hoàn tiền" value={counts.AWAITING_REFUND ?? 0} tone="blue" />
          <StatCard icon={CircleCheck} label="Đã hoàn tiền" value={counts.REFUNDED ?? 0} tone="emerald" />
          <StatCard icon={XCircle} label="Đã từ chối" value={counts.REJECTED ?? 0} tone="rose" />
        </div>
      ) : (
        <StatRowSkeleton />
      )}

      <AbnormalList canVerify onChanged={() => setVersion((v) => v + 1)} />
    </div>
  );
}
