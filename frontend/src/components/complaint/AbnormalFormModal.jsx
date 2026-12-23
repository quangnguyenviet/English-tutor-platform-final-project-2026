import { useEffect, useState } from "react";
import clsx from "clsx";
import { Loader2, Search, X } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ModalShell from "../payment/ModalShell";
import { useToast } from "../../hooks/useToast";
import { apiCreateAbnormal, apiFindAbnormalClasses } from "../../lib/complaintApi";
import { CLASS_STATUS_META, ROLE_LABEL, metaOf, validateBank } from "../../lib/complaintModel";
import { formatVnd, parseMoneyInput } from "../../lib/paymentModel";
import { BankFields, Field, Notice, inputClass } from "./fields";

// Số điện thoại Việt Nam dạng 0xxxxxxxxx hoặc +84xxxxxxxxx (9-10 chữ số sau tiền tố); chỉ kiểm sơ bộ ở FE.
const PHONE_PATTERN = /^(0|\+84)[0-9]{9,10}$/;
// Tài khoản nhận trống, dùng làm giá trị ban đầu và khi người yêu cầu chưa có tài khoản đã biết.
const EMPTY_BANK = { recipientName: "", bankName: "", bankAccountNumber: "" };
// Kiểu hai nút chọn vai trò (Phụ huynh/Gia sư): nút đang chọn tô xanh.
const choiceClass = (active) =>
  clsx(
    "cursor-pointer rounded-xl border px-3 py-2 text-sm font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
    active
      ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
  );

// Một dòng tóm tắt lớp trong danh sách tìm: tên lớp, trạng thái lớp, phụ huynh, gia sư.
function ClassLine({ item }) {
  const status = metaOf(CLASS_STATUS_META, item.status);
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="truncate text-sm font-medium text-slate-900 dark:text-white">{item.className}</span>
        <Badge tone={status.tone} size="xs">{status.label}</Badge>
      </div>
      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
        HS {item.studentName || "—"}
        {item.parent ? ` · PH ${item.parent.name} ${item.parent.phone || ""}` : ""}
      </p>
      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
        {item.tutor ? `Gia sư: ${item.tutor.name} ${item.tutor.phone || ""}` : "Chưa có gia sư"}
      </p>
    </div>
  );
}

/** Tìm lớp theo số điện thoại phụ huynh hoặc gia sư. */
function PhoneClassPicker({ value, onChange, error }) {
  const [phone, setPhone] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const digits = phone.replace(/\D/g, "");
  const searching = digits.length >= 4;

  useEffect(() => {
    setItems([]);
    setLoadError("");
    if (value || !searching) {
      setLoading(false);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    const timer = setTimeout(() => {
      apiFindAbnormalClasses(digits)
        .then((list) => alive && setItems(list || []))
        .catch((err) => alive && setLoadError(err.message))
        .finally(() => alive && setLoading(false));
    }, 350);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [digits, searching, value]);

  if (value) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-800/40 dark:bg-blue-950/20">
        <div className="min-w-0 flex-1">
          <ClassLine item={value} />
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Chọn lớp khác"
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-600 dark:hover:bg-slate-800"
        >
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="Nhập số điện thoại phụ huynh hoặc gia sư"
          className={clsx(inputClass, "pl-9 font-mono")}
        />
        {loading && <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />}
      </div>
      {searching && (
        <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
          {loadError ? (
            <p className="p-3 text-sm text-rose-600 dark:text-rose-400">{loadError}</p>
          ) : items.length === 0 ? (
            <p className="p-3 text-sm text-slate-500 dark:text-slate-400">{loading ? "Đang tìm..." : "Không tìm thấy lớp phù hợp."}</p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {items.map((item) => (
                <li key={item.classId}>
                  <button
                    type="button"
                    onClick={() => onChange(item)}
                    className="w-full cursor-pointer p-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <ClassLine item={item} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

/** Nhân viên hỗ trợ tạo đơn giao dịch bất thường gửi Kế toán xác minh. */
export default function AbnormalFormModal({ onClose, onSaved }) {
  const toast = useToast();
  // cls = lớp được chọn; role = đơn do Phụ huynh hay Gia sư yêu cầu; name/phone = người yêu cầu; amount = số tiền cần hoàn; reason = lý do; bank = tài khoản nhận hoàn tiền.
  const [cls, setCls] = useState(null);
  const [role, setRole] = useState("PARENT");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [bank, setBank] = useState(EMPTY_BANK);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  // Lấy thông tin phụ huynh hoặc gia sư của lớp theo vai trò.
  const party = (item, forRole) => (forRole === "PARENT" ? item?.parent : item?.tutor);
  const accounts = party(cls, role)?.accounts || [];
  const amountValue = parseMoneyInput(amount);

  // Chọn lớp hoặc đổi người yêu cầu thì điền sẵn họ tên, SĐT và tài khoản đã biết.
  function fill(item, nextRole) {
    const target = party(item, nextRole);
    setRole(nextRole);
    setName(target?.name || "");
    setPhone((target?.phone || "").replace(/\s/g, ""));
    const account = target?.accounts?.[0];
    setBank(account ? { ...account, recipientName: account.recipientName || "" } : EMPTY_BANK);
  }

  // Chọn lớp: nếu vai trò hiện tại không có trong lớp thì tự đổi sang vai trò còn lại, rồi điền sẵn thông tin.
  function pickClass(item) {
    setCls(item);
    fill(item, item && !party(item, role) ? (item.parent ? "PARENT" : "TUTOR") : role);
  }

  // Kiểm tra phía FE: đã chọn lớp có đúng vai trò, có họ tên, SĐT hợp lệ, số tiền > 0, có lý do và tài khoản nhận đầy đủ.
  function validate() {
    const next = {};
    if (!cls) next.cls = "Vui lòng chọn lớp.";
    else if (!party(cls, role)) next.role = "Lớp không có người yêu cầu này.";
    if (!name.trim()) next.name = "Vui lòng nhập họ tên.";
    if (!PHONE_PATTERN.test(phone.trim())) next.phone = "Số điện thoại không hợp lệ.";
    if (!amountValue) next.amount = "Vui lòng nhập số tiền lớn hơn 0.";
    if (!reason.trim()) next.reason = "Vui lòng nhập lý do.";
    const bankProblem = validateBank(bank);
    if (bankProblem) next.bank = bankProblem;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  // POST /abnormal-transactions: gửi đơn cho Kế toán xác minh (PENDING). Lỗi từ BE hiện trong form.
  async function submit() {
    if (!validate()) return;
    setBusy(true);
    setServerError("");
    try {
      const result = await apiCreateAbnormal({
        classId: cls.classId,
        requesterRole: role,
        requesterName: name.trim(),
        requesterPhone: phone.trim(),
        amount: amountValue,
        reason: reason.trim(),
        ...bank,
      });
      toast.success("Đã gửi đơn giao dịch bất thường cho Kế toán.");
      onSaved?.(result);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell
      open
      busy={busy}
      widthClass="max-w-2xl"
      title="Tạo đơn giao dịch bất thường"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy} className="cursor-pointer">Hủy</Button>
          <Button onClick={submit} disabled={busy} className="cursor-pointer">
            {busy && <Loader2 size={16} className="animate-spin" />}
            Tạo đơn
          </Button>
        </>
      }
    >
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Lớp<span className="ml-0.5 text-rose-500">*</span>
        </p>
        <PhoneClassPicker value={cls} onChange={pickClass} error={errors.cls} />
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Người yêu cầu</p>
        <div className="grid grid-cols-2 gap-2">
          {["PARENT", "TUTOR"].map((key) => (
            <button
              key={key}
              type="button"
              disabled={Boolean(cls) && !party(cls, key)}
              onClick={() => fill(cls, key)}
              className={choiceClass(role === key)}
            >
              {ROLE_LABEL[key]}
            </button>
          ))}
        </div>
        {errors.role && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.role}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Họ tên" required error={errors.name}>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className={inputClass} />
        </Field>
        <Field label="Số điện thoại" required error={errors.phone}>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={15} inputMode="tel" className={clsx(inputClass, "font-mono")} />
        </Field>
      </div>

      <Field label="Số tiền" required error={errors.amount} hint={amountValue ? formatVnd(amountValue) : undefined}>
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" className={clsx(inputClass, "font-mono")} />
      </Field>

      <Field label="Lý do" required error={errors.reason}>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className={inputClass} />
      </Field>

      {accounts.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Tài khoản đã lưu</p>
          <div className="grid gap-2">
            {accounts.map((account) => (
              <button
                key={`${account.bankName}-${account.bankAccountNumber}`}
                type="button"
                onClick={() => setBank({ ...account, recipientName: account.recipientName || "" })}
                className={clsx(choiceClass(bank.bankAccountNumber === account.bankAccountNumber && bank.bankName === account.bankName), "text-left")}
              >
                {account.bankName} · <span className="font-mono">{account.bankAccountNumber}</span>
                {account.recipientName ? ` · ${account.recipientName}` : ""}
              </button>
            ))}
          </div>
        </div>
      )}

      <BankFields value={bank} onChange={setBank} />
      {errors.bank && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.bank}</p>}
      {serverError && <Notice>{serverError}</Notice>}
    </ModalShell>
  );
}
