import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import ModalShell from "../../components/payment/ModalShell";
import { apiGetPayouts, apiPayPayout } from "../../lib/paymentApi";
import { formatDateTime, formatVnd } from "../../lib/paymentModel";
import BankCombobox from "../../components/ui/BankCombobox";

const TABS = [{ key: "PENDING", label: "Chờ chuyển" }, { key: "PAID", label: "Đã chuyển" }];
const FIELDS = [
  { key: "recipientName", label: "Tên người nhận", max: 100 },
  { key: "bankName", label: "Ngân hàng", max: 100 },
  { key: "bankAccountNumber", label: "Số tài khoản", max: 30 },
];
const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const viDate = (value) => new Date(`${value}T00:00:00`).toLocaleDateString("vi-VN");

function PayModal({ payout, onClose, onPaid }) {
  const [form, setForm] = useState({
    recipientName: payout.recipientName || payout.tutorName,
    bankName: payout.bankName || "",
    bankAccountNumber: payout.bankAccountNumber || "",
    file: null,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (FIELDS.some((f) => !form[f.key].trim()) || !form.file) {
      setError("Vui lòng nhập đủ thông tin nhận tiền và đính kèm biên lai.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiPayPayout(payout.id, form);
      onPaid();
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  }

  return (
    <ModalShell open title="Xác nhận đã chuyển tiền" subtitle={payout.className} onClose={onClose} busy={saving}>
      <form onSubmit={submit} className="space-y-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Chuyển khoản <strong className="font-mono">{formatVnd(payout.payableAmount)}</strong> cho gia sư {payout.tutorName}, rồi nộp biên lai.
        </p>
        {FIELDS.map((f) => (
          <label key={f.key} className="block text-sm font-medium text-slate-900 dark:text-white">{f.label}
            {f.key === "bankName" ? (
              <BankCombobox value={form.bankName} className={inputClass}
                onChange={(bankName) => setForm((c) => ({ ...c, bankName }))} />
            ) : (
              <input className={inputClass} maxLength={f.max} value={form[f.key]}
                onChange={(e) => setForm((c) => ({ ...c, [f.key]: e.target.value }))} />
            )}
          </label>
        ))}
        <label className="block text-sm font-medium text-slate-900 dark:text-white">Biên lai (ảnh hoặc PDF)
          <input type="file" accept="image/jpeg,image/png,application/pdf" className={inputClass}
            onChange={(e) => setForm((c) => ({ ...c, file: e.target.files?.[0] || null }))} />
        </label>
        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        <Button type="submit" disabled={saving} className="w-full cursor-pointer justify-center">
          {saving && <Loader2 size={16} className="animate-spin" />} Xác nhận đã chuyển
        </Button>
      </form>
    </ModalShell>
  );
}

/** Kế toán / Admin chuyển cho gia sư phần học phí tháng đầu của lớp Online. */
export default function TutorPayouts() {
  const [tab, setTab] = useState("PENDING");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(null);

  const load = useCallback(() => {
    setItems(null);
    setError("");
    return apiGetPayouts(tab).then((list) => setItems(list || [])).catch((e) => setError(e.message));
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Tài chính" title="Chi cho gia sư"
        description="Học phí tháng đầu của lớp Online sau khi trừ phí nhận lớp, chuyển khi hết tháng đầu. Khoản theo đơn hủy lớp chuyển ngay đúng số đã tính." />
      <div className="flex gap-1" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={"cursor-pointer rounded-xl px-3.5 py-2 text-sm font-medium active:scale-[0.98] " + (tab === t.key
              ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800")}>
            {t.label}
          </button>
        ))}
      </div>
      <Card padded={false}>
        {error ? <p role="alert" className="p-8 text-center text-sm text-rose-600 dark:text-rose-400">{error}</p>
          : items === null ? <div className="m-4 h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          : items.length === 0 ? <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Không có khoản chi nào trong mục này.</p>
          : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {items.map((p) => (
                <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                      {p.className}
                      {p.complaintId && <Badge tone="violet" size="xs">Theo đơn KN-{p.complaintId}</Badge>}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Gia sư: {p.tutorName} · Đã thu {formatVnd(p.collectedAmount)}
                      {p.complaintId ? " · Số tiền đã tính theo số buổi đã dạy" : ` · Phí ${Number(p.feePercentage)}%`}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.status === "PAID"
                        ? `Đã chuyển ${formatDateTime(p.paidAt)} · ${p.bankName} ${p.bankAccountNumber}`
                        : `Đến hạn ${viDate(p.dueDate)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-mono text-base font-semibold text-slate-900 dark:text-white">{formatVnd(p.payableAmount)}</p>
                    {p.status === "PAID" ? (
                      p.proofUrl && (
                        <Button as="a" href={p.proofUrl} target="_blank" rel="noreferrer" variant="outline" size="sm">
                          <ExternalLink size={14} /> Biên lai
                        </Button>
                      )
                    ) : p.refundPending ? <Badge tone="rose">Chờ chuyển khoản hoàn</Badge>
                      : !p.parentPaid ? <Badge tone="amber">Chờ phụ huynh đóng học phí</Badge>
                      : !p.due ? <Badge tone="amber">Chưa đến hạn</Badge>
                      : <Button size="sm" onClick={() => setPaying(p)} className="cursor-pointer">Chuyển tiền</Button>}
                  </div>
                </div>
              ))}
            </div>
          )}
      </Card>
      {paying && <PayModal payout={paying} onClose={() => setPaying(null)} onPaid={() => { setPaying(null); load(); }} />}
    </div>
  );
}
