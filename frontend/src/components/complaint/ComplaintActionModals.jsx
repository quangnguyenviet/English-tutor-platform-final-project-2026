import { useEffect, useState } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import ModalShell from "../payment/ModalShell";
import { useToast } from "../../hooks/useToast";
import {
  apiGetTutorClasses,
  apiLockTutor,
  apiRejectComplaint,
  apiUpdateTransferInfo,
} from "../../lib/complaintApi";
import { validateBank } from "../../lib/complaintModel";
import { Field, Notice, inputClass } from "./fields";

/** Từ chối đơn không đủ điều kiện, bắt buộc nhập lý do. */
export function RejectComplaintModal({ complaint, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  // reason = lý do từ chối bắt buộc; confirming bật popup xác nhận cuối; busy khóa nút khi đang gọi API.
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  // Kiểm tra phía FE: bắt buộc có lý do (BE cũng kiểm lại) rồi mới mở popup xác nhận.
  function submit() {
    if (!reason.trim()) {
      setError("Vui lòng nhập lý do từ chối.");
      return;
    }
    setError("");
    setConfirming(true);
  }

  // Sau khi xác nhận: POST /complaints/{id}/reject kèm lý do (đã trim); thành công thì đơn REJECTED và lớp giữ nguyên.
  async function reject() {
    setConfirming(false);
    setBusy(true);
    try {
      const result = await apiRejectComplaint(complaint.id, reason.trim());
      toast.success("Đã từ chối đơn, lớp giữ nguyên trạng thái.");
      onDone?.(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ModalShell
        open
        busy={busy}
        title={`Từ chối đơn KN-${complaint.id}`}
        subtitle="Dùng khi yêu cầu không đủ điều kiện hoặc ngoài quy định."
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy} className="cursor-pointer">
              Hủy
            </Button>
            <Button variant="danger" onClick={submit} disabled={busy} className="cursor-pointer">
              {busy && <Loader2 size={16} className="animate-spin" />}
              Từ chối đơn
            </Button>
          </>
        }
      >
        <Field label="Lý do từ chối" required>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            disabled={busy}
            className={inputClass}
            placeholder="Ví dụ: Lớp đã quá một tháng đầu học chính thức."
          />
        </Field>
        {error && <Notice>{error}</Notice>}
      </ModalShell>
      <ConfirmModal
        open={confirming}
        title="Từ chối đơn"
        message="Đơn sẽ chuyển sang Đã từ chối, lớp và gia sư giữ nguyên. Bạn có chắc không?"
        confirmTone="rose"
        onConfirm={reject}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}

/** Sửa thông tin nhận tiền khi Kế toán trả lại, rồi gửi lại. */
export function TransferInfoModal({ complaint, refund, onClose, onDone }) {
  const toast = useToast();
  const [form, setForm] = useState({
    recipientName: refund?.recipientName || complaint.complainantName || "",
    bankName: refund?.bankName || "",
    bankAccountNumber: refund?.bankAccountNumber || "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Tạo hàm xử lý onChange cho từng trường của form tài khoản nhận.
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // Nhân viên gửi lại thông tin nhận tiền sau khi Kế toán trả (đơn NEEDS_INFO): kiểm tra đủ tên chủ tài khoản, ngân hàng, số tài khoản rồi PUT /complaints/{id}/transfer-info; BE tạo khoản chuyển mới và đơn về PROCESSING.
  async function submit() {
    const problem = validateBank(form);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await apiUpdateTransferInfo(complaint.id, {
        recipientName: form.recipientName.trim(),
        bankName: form.bankName.trim(),
        bankAccountNumber: form.bankAccountNumber.trim(),
      });
      toast.success("Đã gửi lại cho Kế toán.");
      onDone?.(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell
      open
      busy={busy}
      title={`Bổ sung thông tin nhận tiền KN-${complaint.id}`}
      subtitle="Kế toán đã trả lại khoản chuyển. Sửa thông tin rồi gửi lại."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy} className="cursor-pointer">
            Hủy
          </Button>
          <Button onClick={submit} disabled={busy} className="cursor-pointer">
            {busy && <Loader2 size={16} className="animate-spin" />}
            Gửi lại Kế toán
          </Button>
        </>
      }
    >
      {refund?.rejectReason && <Notice tone="amber">Lý do Kế toán trả lại: {refund.rejectReason}</Notice>}
      <Field label="Tên chủ tài khoản" required>
        <input value={form.recipientName} onChange={set("recipientName")} maxLength={100} className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ngân hàng" required>
          <input value={form.bankName} onChange={set("bankName")} maxLength={100} className={inputClass} />
        </Field>
        <Field label="Số tài khoản" required>
          <input
            value={form.bankAccountNumber}
            onChange={set("bankAccountNumber")}
            maxLength={30}
            inputMode="numeric"
            className={clsx(inputClass, "font-mono")}
          />
        </Field>
      </div>
      {error && <Notice>{error}</Notice>}
    </ModalShell>
  );
}

/** Xác nhận khóa tài khoản gia sư bỏ lớp, liệt kê các lớp khác của gia sư sẽ bị ảnh hưởng. */
export function LockTutorConfirm({ complaint, tutorName, onClose, onDone }) {
  const toast = useToast();
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState("");

  // Tải các lớp khác của gia sư (GET /complaints/{id}/tutor-classes) để hiện trong cảnh báo trước khi khóa tài khoản.
  useEffect(() => {
    let alive = true;
    apiGetTutorClasses(complaint.id)
      .then((list) => alive && setClasses(list || []))
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, [complaint.id]);

  // Xác nhận khóa tài khoản gia sư (POST /complaints/{id}/lock-tutor); lỗi thì báo bằng toast và đóng hộp thoại.
  async function lock() {
    try {
      const result = await apiLockTutor(complaint.id);
      toast.success("Đã khóa tài khoản gia sư.");
      onDone?.(result);
    } catch (err) {
      toast.error(err.message);
      onClose();
    }
  }

  const message = (
    <div className="space-y-2 text-sm">
      <p>
        Tài khoản của gia sư {tutorName || ""} sẽ bị khóa, không đăng nhập và không nhận lớp mới được.
      </p>
      {error ? (
        <p className="text-rose-600 dark:text-rose-400">{error}</p>
      ) : classes === null ? (
        <p className="text-slate-500 dark:text-slate-400">Đang kiểm tra các lớp khác của gia sư...</p>
      ) : classes.length === 0 ? (
        <p>Gia sư không còn lớp nào khác đang dạy.</p>
      ) : (
        <>
          <p className="font-medium text-amber-700 dark:text-amber-400">
            Gia sư còn {classes.length} lớp khác đang dạy, cần xử lý riêng:
          </p>
          <ul className="list-disc space-y-0.5 pl-5">
            {classes.map((c) => (
              <li key={c.classId}>{c.className}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );

  return (
    <ConfirmModal
      open
      title="Khóa tài khoản gia sư"
      message={message}
      confirmLabel="Khóa tài khoản"
      confirmTone="rose"
      onConfirm={lock}
      onCancel={onClose}
    />
  );
}
