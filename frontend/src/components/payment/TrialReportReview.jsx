import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import Button from "../ui/Button";
import TuitionRequestPanel from "./TuitionRequestPanel";
import { apiRejectTrialReport } from "../../lib/staffClassApi";
import { apiCompleteClassRequest } from "../../lib/staffClassRequestApi";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 " +
  "focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

/**
 * Phản hồi báo cáo dạy thử thành công của lớp đang chờ học phí: đồng ý (yêu cầu phụ huynh đóng),
 * hoặc hủy báo cáo kèm lý do. onDone gọi khi lớp đổi trạng thái để tải lại danh sách.
 */
export default function TrialReportReview({ item, token, onDone }) {
  const [tuition, setTuition] = useState(null);
  const [sessions, setSessions] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const requested = tuition?.amount != null;
  const paid = tuition?.status === "PAID";

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
      onDone();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {!item.sessionsPerWeek && !requested && (
        <label className="block text-xs font-semibold text-slate-900 dark:text-white">Số buổi / tuần
          <input type="number" min={1} max={7} className={`${inputClass} mt-1`} value={sessions}
            onChange={(e) => setSessions(e.target.value)} />
        </label>
      )}
      <TuitionRequestPanel classId={item.classId} reportedSuccess sessionsPerWeek={sessions} onLoaded={setTuition} />

      {paid && item.classRequestId && (
        <Button type="button" disabled={busy} className="w-full cursor-pointer justify-center"
          onClick={() => run(() => apiCompleteClassRequest(item.classRequestId, token))}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Chuyển lớp sang chính thức
        </Button>
      )}

      {tuition && !requested && (rejecting ? (
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-900 dark:text-white">Lý do hủy báo cáo (gửi cho gia sư)
            <textarea rows={3} maxLength={500} className={`${inputClass} mt-1`} value={reason}
              onChange={(e) => setReason(e.target.value)} />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" disabled={busy} className="cursor-pointer"
              onClick={() => setRejecting(false)}>Quay lại</Button>
            <Button type="button" size="sm" variant="danger" disabled={busy || !reason.trim()} className="cursor-pointer"
              onClick={() => run(() => apiRejectTrialReport(item.classId, reason.trim(), token))}>
              {busy && <Loader2 size={14} className="animate-spin" />} Xác nhận hủy báo cáo
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setRejecting(true)}>
          <X size={14} /> Hủy báo cáo
        </Button>
      ))}

      {error && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}
