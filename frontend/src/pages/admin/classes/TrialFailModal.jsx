import { useState } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";
import {
  apiCancelTrialClass,
  apiRejectTrialReport as apiRejectFailedReport,
  apiRematchTrialReportTask,
} from "../../../lib/trialReportTaskApi";

const CHOICES = [
  {
    value: "rematch",
    label: "Ghép lại gia sư",
    hint: "Lớp quay về Quản lý lớp cần gia sư để tìm gia sư mới.",
  },
  {
    value: "cancel",
    label: "Hủy lớp",
    hint: "Lớp chuyển sang Đã hủy (lý do theo báo cáo của gia sư), thông báo cho học viên và gia sư.",
  },
];

/**
 * Nhân viên hỗ trợ xử lý báo cáo dạy thử thất bại của lớp (việc mở `item.openTaskId`).
 * mode = "confirm": xác nhận thất bại rồi chọn Ghép lại / Hủy lớp; mode = "reject": yêu cầu gia sư báo cáo lại.
 */
export default function TrialFailModal({ mode, item, token, onClose, onDone }) {
  const [choice, setChoice] = useState("rematch");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const open = Boolean(mode && item);

  const close = () => {
    if (busy) return;
    setChoice("rematch");
    setError("");
    onClose();
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const taskId = item.openTaskId;
      if (mode === "reject") {
        await apiRejectFailedReport(taskId, token);
        onDone("Đã yêu cầu gia sư báo cáo lại, lớp tiếp tục dạy thử");
      } else if (choice === "cancel") {
        await apiCancelTrialClass(taskId, token);
        onDone("Đã hủy lớp và thông báo cho học viên, gia sư");
      } else {
        await apiRematchTrialReportTask(taskId, token);
        onDone("Đã đưa lớp về Quản lý lớp cần gia sư");
      }
      setChoice("rematch");
    } catch (e) {
      setError(e.message || "Thao tác thất bại.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      maxWidth="max-w-md"
      title={mode === "reject" ? "Yêu cầu gia sư báo cáo lại" : "Xác nhận dạy thử thất bại"}
    >
      <div className="space-y-3">
        {mode === "reject" ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Báo cáo thất bại của gia sư <b className="text-slate-900 dark:text-white">{item?.tutorName}</b> sẽ không được
            chấp nhận. Lớp tiếp tục dạy thử và gia sư có thể báo cáo lại.
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-600 dark:text-slate-300">Chọn cách xử lý tiếp theo cho lớp:</p>
            <div className="grid gap-2">
              {CHOICES.map((c) => (
                <label
                  key={c.value}
                  className={clsx(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                    choice === c.value
                      ? "border-blue-500 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/40"
                      : "border-slate-200 hover:border-blue-300 dark:border-slate-800 dark:hover:border-blue-800",
                  )}
                >
                  <input
                    type="radio"
                    name="trial-fail-choice"
                    value={c.value}
                    checked={choice === c.value}
                    onChange={() => setChoice(c.value)}
                    className="mt-0.5 accent-blue-600"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900 dark:text-white">{c.label}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{c.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </>
        )}
        {error && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" className="cursor-pointer" onClick={close} disabled={busy}>
            Đóng
          </Button>
          <Button
            variant={mode !== "reject" && choice === "cancel" ? "danger" : "primary"}
            className="cursor-pointer"
            onClick={submit}
            disabled={busy}
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {mode === "reject" ? "Gửi yêu cầu" : choice === "cancel" ? "Hủy lớp" : "Ghép lại"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
