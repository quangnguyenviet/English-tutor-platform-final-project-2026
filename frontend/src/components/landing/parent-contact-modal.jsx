import { useState } from "react";
import { CheckCircle2, Loader2, Send, X } from "lucide-react";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { apiSubmitConsultation } from "../../lib/messagingApi";

// Số điện thoại di động Việt Nam: bắt đầu bằng 0, +84 hoặc 84, tiếp theo đầu số 3/5/7/8/9 và 8 chữ số. BE kiểm lại bằng mẫu ^0[35789]\d{8}$ sau khi chuẩn hóa nên đây chỉ là kiểm tra sớm cho người dùng.
const PHONE_PATTERN = /^(0|\+84|84)(3|5|7|8|9)[0-9]{8}$/;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none " +
  "focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";
const labelClass = "block space-y-1.5 text-sm font-medium text-slate-900 dark:text-white";

/** [A2] Form nhận tư vấn: họ tên + số điện thoại. Phụ huynh đã đăng nhập được điền sẵn tên và gửi kèm token để đơn gắn đúng tài khoản; Khách thì gửi ẩn danh. */
function ConsultationForm({ onClose }) {
  const { session, token } = useAuth();
  const isParent = session?.role === "parent";
  const [fullName, setFullName] = useState(isParent ? session.name || "" : "");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  // Gửi form: kiểm tra phía trình duyệt (tên >= 2 ký tự, số điện thoại hợp lệ sau khi bỏ khoảng trắng, dấu chấm, gạch, ngoặc), rồi gọi API. Lỗi từ BE (ví dụ vượt 5 lần/giờ) hiện ngay dưới form; thành công thì chuyển sang màn 'Đã nhận yêu cầu'.
  async function submit(event) {
    event.preventDefault();
    const cleanPhone = phone.replace(/[\s.\-()]/g, "");
    if (fullName.trim().length < 2) return setError("Vui lòng nhập họ tên.");
    if (!PHONE_PATTERN.test(cleanPhone)) return setError("Số điện thoại chưa đúng định dạng.");
    setSaving(true);
    setError("");
    try {
      // Chỉ gửi kèm phiên của phụ huynh để đơn gắn vào đúng tài khoản.
      await apiSubmitConsultation({ fullName: fullName.trim(), phone: cleanPhone }, isParent ? token : null);
      setSent(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
    return undefined;
  }

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 size={36} className="mx-auto text-emerald-600 dark:text-emerald-400" />
        <p role="status" className="text-sm text-slate-600 dark:text-slate-300">Đã nhận yêu cầu. Trung tâm sẽ gọi lại cho bạn để tư vấn.</p>
        <Button className="w-full cursor-pointer" onClick={onClose}>Đóng</Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className={labelClass}>Họ và tên
        <input className={inputClass} maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} autoFocus />
      </label>
      <label className={labelClass}>Số điện thoại
        <input className={inputClass} inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      <Button type="submit" className="w-full cursor-pointer" disabled={saving}>
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Gửi yêu cầu tư vấn
      </Button>
    </form>
  );
}

/** "Nhận tư vấn tìm gia sư": chỉ họ tên và SĐT, không cần đăng nhập; nhân viên hỗ trợ gọi lại và điền tiếp. */
export function ParentContactModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <button type="button" onClick={onClose} aria-label="Đóng"
          className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X size={18} />
        </button>
        <h2 className="pr-8 text-lg font-semibold text-slate-900 dark:text-white">Nhận tư vấn tìm gia sư</h2>
        <p className="mb-5 mt-1 text-sm text-slate-500 dark:text-slate-400">Để lại thông tin, trung tâm sẽ gọi lại cho bạn.</p>
        <ConsultationForm onClose={onClose} />
      </div>
    </div>
  );
}

export default ParentContactModal;
