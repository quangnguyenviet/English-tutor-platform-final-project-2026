import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import TuitionCard from "../../components/payment/TuitionCard";
import { apiCreatePublicTuitionQr, apiGetPublicTuition, apiSyncPublicTuition } from "../../lib/paymentApi";

/** Trang thanh toán mở từ link nhân viên hỗ trợ gửi qua Zalo, không cần đăng nhập. */
export default function PublicTuitionPage() {
  const { token } = useParams();
  const [tuition, setTuition] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => apiGetPublicTuition(token)
      .then((result) => { setTuition(result); setError(""); })
      .catch((e) => setError(e.message)),
    [token],
  );

  useEffect(() => { load(); }, [load]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-md space-y-4 px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Thanh toán học phí</h1>
      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {!tuition && !error && <div className="h-40 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
      {tuition && <TuitionCard tuition={tuition} reload={load} createQr={() => apiCreatePublicTuitionQr(token)}
        sync={() => apiSyncPublicTuition(token)} />}
    </div>
  );
}
