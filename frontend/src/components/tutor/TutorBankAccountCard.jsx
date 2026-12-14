import { useEffect, useState } from "react";
import { Landmark, Loader2, Pencil } from "lucide-react";
import Card from "../ui/Card";
import Button from "../ui/Button";
import { BankFields, InfoRow, Notice } from "../complaint/fields";
import { useToast } from "../../hooks/useToast";
import { apiGetMyBankAccount, apiSaveMyBankAccount } from "../../lib/paymentApi";

const EMPTY = { recipientName: "", bankName: "", bankAccountNumber: "" };

/** Gia sư nhập tài khoản nhận tiền một lần để trung tâm chuyển công và hoàn phí, không phải hỏi lại. */
export default function TutorBankAccountCard() {
  const toast = useToast();
  const [account, setAccount] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiGetMyBankAccount().then(setAccount).catch((e) => setLoadError(e.message));
  }, []);

  const hasAccount = Boolean(account?.accountNumber);

  function startEdit() {
    setForm({
      recipientName: account?.accountName || "",
      bankName: account?.bankName || "",
      bankAccountNumber: account?.accountNumber || "",
    });
    setError("");
    setEditing(true);
  }

  async function save() {
    if (!form.recipientName.trim() || !form.bankName.trim() || !form.bankAccountNumber.trim()) {
      setError("Vui lòng nhập đủ tên chủ tài khoản, ngân hàng và số tài khoản.");
      return;
    }
    if (!/^\d{6,20}$/.test(form.bankAccountNumber.trim())) {
      setError("Số tài khoản gồm 6 đến 20 chữ số, không có khoảng trắng.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const saved = await apiSaveMyBankAccount({
        accountName: form.recipientName.trim(),
        bankName: form.bankName.trim(),
        accountNumber: form.bankAccountNumber.trim(),
      });
      setAccount(saved);
      setEditing(false);
      toast.success("Đã lưu tài khoản nhận tiền.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <Notice>{loadError}</Notice>;
  if (!account) {
    return <div className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />;
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40">
            <Landmark size={18} className="text-blue-600 dark:text-blue-400" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Tài khoản nhận tiền</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Trung tâm dùng tài khoản này để chuyển công buổi đã dạy và hoàn phí nhận lớp. Chỉ bạn và nhân viên xử lý khoản chuyển xem được.
            </p>
          </div>
        </div>
        {!editing && (
          <Button variant="outline" size="sm" onClick={startEdit} className="cursor-pointer shrink-0">
            <Pencil size={14} />
            {hasAccount ? "Sửa" : "Nhập"}
          </Button>
        )}
      </div>

      <div className="mt-4">
        {editing ? (
          <div className="space-y-3">
            <BankFields value={form} onChange={setForm} />
            {error && <Notice>{error}</Notice>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(false)} disabled={saving} className="cursor-pointer">
                Hủy
              </Button>
              <Button onClick={save} disabled={saving} className="cursor-pointer">
                {saving && <Loader2 size={16} className="animate-spin" />}
                Lưu
              </Button>
            </div>
          </div>
        ) : hasAccount ? (
          <>
            <InfoRow label="Chủ tài khoản">{account.accountName}</InfoRow>
            <InfoRow label="Ngân hàng">{account.bankName}</InfoRow>
            <InfoRow label="Số tài khoản" mono>{account.accountNumber}</InfoRow>
          </>
        ) : (
          <Notice tone="amber">
            Bạn chưa nhập tài khoản nhận tiền. Nhập một lần để trung tâm chuyển tiền cho bạn mà không phải liên hệ hỏi lại.
          </Notice>
        )}
      </div>
    </Card>
  );
}
