import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Loader2, RefreshCw, Send } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import { apiGetClassTuition, apiRequestTuition, apiSyncClassTuition } from "../../lib/paymentApi";
import { formatVnd } from "../../lib/paymentModel";

/**
 * Học phí tháng đầu trong hộp thoại xác nhận ghép (lễ tân / admin).
 * onLoaded nhận null khi lớp không thu học phí phụ huynh.
 */
export default function TuitionRequestPanel({ classId, reportedSuccess, sessionsPerWeek, pricePerSession, onLoaded }) {
  const [tuition, setTuition] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const apply = useCallback((next) => {
    setTuition(next);
    onLoaded(next);
  }, [onLoaded]);

  const load = useCallback(
    () => apiGetClassTuition(classId).then((next) => { setError(""); apply(next); }).catch((e) => setError(e.message)),
    [classId, apply],
  );

  useEffect(() => { load(); }, [load]);

  async function requestPayment() {
    setBusy(true);
    setError("");
    try {
      apply(await apiRequestTuition(classId, { sessionsPerWeek, pricePerSession }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    const link = `${window.location.origin}/pay/${tuition.token}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setError(`Không sao chép được, hãy chép tay link: ${link}`);
    }
  }

  if (!tuition) {
    return error ? <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null;
  }

  const paid = tuition.status === "PAID";
  const requested = tuition.amount != null;

  return (
    <div className="space-y-2.5 rounded-2xl border border-blue-200 bg-blue-50 p-3.5 text-xs dark:border-blue-800/40 dark:bg-blue-950/40">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-blue-700 dark:text-blue-400">Học phí tháng đầu (lớp Online)</span>
        <Badge tone={paid ? "emerald" : "amber"}>{paid ? "Đã đóng" : requested ? "Chờ đóng" : reportedSuccess ? "Chờ duyệt" : "Chờ gia sư báo cáo"}</Badge>
      </div>
      <p className="text-blue-700/90 dark:text-blue-300/90">
        {paid
          ? <>Phụ huynh đã đóng <strong>{formatVnd(tuition.amount)}</strong>. Có thể xác nhận ghép.</>
          : requested
            ? <>Số tiền: <strong>{formatVnd(tuition.amount)}</strong>. Chỉ xác nhận ghép được sau khi phụ huynh đóng.</>
            : reportedSuccess
              ? <>Gia sư đã báo dạy thử thành công. Duyệt để phụ huynh đóng trước một tháng cho trung tâm.</>
              : <>Chờ gia sư báo cáo buổi dạy thử thành công, sau đó mới duyệt thu học phí.</>}
      </p>
      {error && <p role="alert" className="break-all text-rose-600 dark:text-rose-400">{error}</p>}
      {!paid && (
        <div className="flex flex-wrap gap-2">
          {tuition.status !== "PENDING" && (requested || reportedSuccess) && (
            <Button type="button" size="sm" onClick={requestPayment} disabled={busy} className="cursor-pointer">
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {requested ? "Tính lại số tiền" : "Duyệt và yêu cầu đóng học phí"}
            </Button>
          )}
          {tuition.token && (
            <Button type="button" size="sm" variant="outline" onClick={copyLink} className="cursor-pointer">
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Đã sao chép" : "Sao chép link thanh toán"}
            </Button>
          )}
          {requested && (
            <Button type="button" size="sm" variant="outline" onClick={() => apiSyncClassTuition(classId).catch(() => {}).then(load)} className="cursor-pointer">
              <RefreshCw size={14} /> Kiểm tra
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
