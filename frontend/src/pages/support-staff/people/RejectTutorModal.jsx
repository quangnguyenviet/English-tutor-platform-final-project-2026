import { useState } from "react";
import { Loader2 } from "lucide-react";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";

// Các lý do thường gặp; bấm một lý do là điền sẵn vào ô nhập để nhân viên sửa thêm.
const QUICK_REASONS = [
  "Ảnh chứng chỉ không rõ",
  "Thiếu bằng cấp / chứng chỉ",
  "Video giới thiệu chưa đạt",
  "Thông tin cá nhân chưa khớp",
];

/** Hộp thoại từ chối hồ sơ gia sư — bắt buộc nhập lý do. `names`: tên các gia sư bị từ chối. */
export default function RejectTutorModal({ open, names = [], onCancel, onConfirm }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Đóng hộp thoại và xóa nội dung; không cho đóng khi đang gửi.
  const close = () => {
    if (busy) return;
    setReason("");
    setError("");
    onCancel();
  };

  // Bắt buộc có lý do rồi gọi onConfirm(reason) do TutorPanel truyền vào (gọi API từ chối); busy khóa nút trong lúc chờ.
  const submit = async () => {
    if (!reason.trim()) {
      setError("Vui lòng nhập lý do từ chối.");
      return;
    }
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      setReason("");
      setError("");
    } finally {
      setBusy(false);
    }
  };

  const title = names.length > 1 ? `Từ chối ${names.length} hồ sơ gia sư` : `Từ chối hồ sơ ${names[0] || ""}`;

  return (
    <Modal open={open} title={title} onClose={close} maxWidth="max-w-md">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setReason(r);
                setError("");
              }}
              className="cursor-pointer rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs text-slate-600 transition hover:border-blue-300 hover:text-blue-700 active:scale-[0.98] dark:border-slate-700 dark:text-slate-400 dark:hover:border-blue-800 dark:hover:text-blue-400"
            >
              {r}
            </button>
          ))}
        </div>
        <textarea
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError("");
          }}
          rows={4}
          maxLength={1000}
          placeholder="Nhập lý do cụ thể để gửi cho gia sư..."
          className={`w-full resize-y rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 dark:bg-slate-900 dark:text-white ${
            error
              ? "border-rose-400 focus:ring-rose-100 dark:border-rose-700 dark:focus:ring-rose-950"
              : "border-slate-200 focus:border-blue-500 focus:ring-blue-100 dark:border-slate-800 dark:focus:ring-blue-950"
          }`}
        />
        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" className="cursor-pointer" onClick={close} disabled={busy}>
            Hủy
          </Button>
          <Button variant="danger" className="cursor-pointer" onClick={submit} disabled={busy}>
            {busy && <Loader2 size={15} className="animate-spin" />}
            Từ chối hồ sơ
          </Button>
        </div>
      </div>
    </Modal>
  );
}
