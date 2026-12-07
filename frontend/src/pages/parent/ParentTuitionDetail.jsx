import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import TuitionCard from "../../components/payment/TuitionCard";
import { apiCreateTuitionQr, apiGetMyTuition, apiSyncTuition } from "../../lib/paymentApi";

/** Chi tiết học phí tháng đầu của một lớp. */
export default function ParentTuitionDetail() {
  const { paymentId } = useParams();
  const [tuition, setTuition] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => apiGetMyTuition()
      .then((list) => {
        const found = (list || []).find((item) => String(item.paymentId) === paymentId);
        setTuition(found || null);
        setError(found ? "" : "Không tìm thấy khoản học phí này.");
      })
      .catch((e) => setError(e.message)),
    [paymentId],
  );

  useEffect(() => { load(); }, [load]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-3xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <div>
        <Link
          to="/parent/payments"
          className="mb-1 inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-slate-400 hover:text-blue-600 dark:text-slate-500 dark:hover:text-blue-400"
        >
          <ChevronLeft size={14} /> Học phí
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Chi tiết học phí</h1>
      </div>
      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {!tuition && !error && <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
      {tuition && <TuitionCard tuition={tuition} reload={load} createQr={() => apiCreateTuitionQr(tuition.paymentId)}
        sync={() => apiSyncTuition(tuition.paymentId)} />}
    </div>
  );
}
