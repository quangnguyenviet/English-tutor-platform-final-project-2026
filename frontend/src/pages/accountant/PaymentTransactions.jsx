import { useEffect, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import AbnormalList from "../../components/complaint/AbnormalList";
import { apiGetAbnormalCounts } from "../../lib/complaintApi";

/** Xác minh đơn giao dịch bất thường do Nhân viên hỗ trợ gửi, dùng chung cho Admin và Kế toán. */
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

      <AbnormalList canVerify counts={counts} onChanged={() => setVersion((v) => v + 1)} />
    </div>
  );
}
