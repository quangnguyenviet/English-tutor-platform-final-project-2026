import { useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Button from "../ui/Button";
import { provincesAndDistricts } from "../../data/vietnamLocations";
import { apiSaveParentProfile } from "../../lib/messagingApi";

const PHONE_PATTERN = /^(0|\+84|84)(3|5|7|8|9)[0-9]{8}$/;

function Required() {
  return <span className="text-rose-500"> *</span>;
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 " +
  "focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

/**
 * Form hồ sơ phụ huynh: họ tên, SĐT, Tỉnh/Thành phố, Phường/Xã (bắt buộc); địa chỉ chi tiết (không bắt buộc).
 * {@code allowEmpty} (trang cá nhân): được xóa hết các trường trên rồi lưu; mặc định phải nhập đủ mới đi tiếp.
 */
export default function ParentWizard({ initial, token, onDone, onCancel, submitLabel = "Lưu và tiếp tục", cancelLabel = "Để sau", allowEmpty = false }) {
  const { session } = useAuth();
  const defaultName = initial?.fullName || session?.name || "";
  const [form, setForm] = useState({
    phone: initial?.phone || "",
    fullName: defaultName,
    province: initial?.province || "",
    ward: initial?.ward || "",
    address: initial?.address || "",
  });
  const [editingName, setEditingName] = useState(!defaultName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const phoneClean = form.phone.replace(/[\s.\-()]/g, "");
  const phoneValid = PHONE_PATTERN.test(phoneClean);
  // Địa chỉ chi tiết là tùy chọn, có nhập thì phải đủ độ dài tối thiểu.
  const optional = (value, minLength) => !value || value.length >= minLength;
  const allValid =
    (phoneClean ? phoneValid : allowEmpty) &&
    form.fullName.trim().length >= 2 &&
    (allowEmpty || form.province.trim().length > 0) &&
    (allowEmpty || form.ward.trim().length >= 2) &&
    optional(form.address.trim(), 5);

  async function finish(event) {
    event.preventDefault();
    if (!allValid) return;
    setSaving(true);
    setError("");
    try {
      const profile = await apiSaveParentProfile(
        { ...form, phone: phoneClean, fullName: form.fullName.trim(), ward: form.ward.trim(), address: form.address.trim() }, token);
      onDone(profile);
    } catch (e) {
      setError(e.message || "Không thể lưu thông tin");
    } finally {
      setSaving(false);
    }
  }

  const labelClass = "text-sm font-medium text-slate-900 dark:text-white";

  return (
    <form onSubmit={finish} className="space-y-4">
      <div className="space-y-1.5">
        <label className={labelClass} htmlFor="wz-name">Họ và tên phụ huynh</label>
        {editingName ? (
          <input id="wz-name" className={inputClass} value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })} autoFocus />
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800/50">
            <span className="min-w-0 truncate text-slate-900 dark:text-white">{form.fullName}</span>
            <button type="button" onClick={() => setEditingName(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
              <Pencil size={13} /> Sửa
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <label className={labelClass} htmlFor="wz-phone">Số điện thoại{!allowEmpty && <Required />}</label>
        <input id="wz-phone" className={inputClass} inputMode="tel" value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        {form.phone && !phoneValid && <p className="text-xs text-rose-600 dark:text-rose-400">Số điện thoại chưa đúng định dạng (10 số, đầu 03/05/07/08/09).</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className={labelClass} htmlFor="wz-province">Tỉnh / Thành phố{!allowEmpty && <Required />}</label>
          <select id="wz-province" className={inputClass} value={form.province}
            onChange={(e) => setForm({ ...form, province: e.target.value })}>
            <option value="">Chọn tỉnh / thành phố</option>
            {provincesAndDistricts.map((p) => <option key={p.province} value={p.province}>{p.province}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={labelClass} htmlFor="wz-ward">Phường / Xã{!allowEmpty && <Required />}</label>
          <input id="wz-ward" className={inputClass} maxLength={100} value={form.ward}
            onChange={(e) => setForm({ ...form, ward: e.target.value })} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={labelClass} htmlFor="wz-address">Địa chỉ chi tiết</label>
        <input id="wz-address" className={inputClass} maxLength={500} value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })} />
      </div>

      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving} className="cursor-pointer">{cancelLabel}</Button>
        <Button type="submit" disabled={!allValid || saving} className="cursor-pointer">
          {saving && <Loader2 size={16} className="animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
