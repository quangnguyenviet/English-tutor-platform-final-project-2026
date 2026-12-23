import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import MoneyRow from "../../components/payment/MoneyRow";
import PaymentTabs from "../../components/payment/PaymentTabs";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import ModalShell from "../../components/payment/ModalShell";
import { apiGetPayouts, apiPayPayout } from "../../lib/paymentApi";
import { formatDateTime, formatVnd } from "../../lib/paymentModel";
import BankCombobox from "../../components/ui/BankCombobox";

// Hai tab: khoản chờ chuyển (PENDING) và đã chuyển (PAID).
const TABS = [{ key: "PENDING", label: "Chờ chuyển" }, { key: "PAID", label: "Đã chuyển" }];
// Ba trường thông tin nhận tiền kèm độ dài tối đa (khớp giới hạn cột trong DB); dùng để vẽ form và kiểm tra không để trống.
const FIELDS = [
  { key: "recipientName", label: "Tên người nhận", max: 100 },
  { key: "bankName", label: "Ngân hàng", max: 100 },
  { key: "bankAccountNumber", label: "Số tài khoản", max: 30 },
];
const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

// Đổi chuỗi ngày 'YYYY-MM-DD' của BE thành ngày kiểu Việt Nam (dd/MM/yyyy).
const viDate = (value) => new Date(`${value}T00:00:00`).toLocaleDateString("vi-VN");

/** Hộp thoại 'Xác nhận đã chuyển tiền': Kế toán xem lại hoặc sửa tài khoản nhận của gia sư (điền sẵn từ hồ sơ) và đính kèm biên lai chuyển khoản. Số tiền do BE tính, FE chỉ hiển thị. */
function PayModal({ payout, onClose, onPaid }) {
  const [form, setForm] = useState({
    recipientName: payout.recipientName || payout.tutorName,
    bankName: payout.bankName || "",
    bankAccountNumber: payout.bankAccountNumber || "",
    file: null,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Bắt buộc đủ ba trường và biên lai rồi gọi POST /payouts/{id}/pay (multipart); thành công thì onPaid làm mới danh sách, lỗi hiện trong form và mở lại nút.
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

/** Vì sao khoản đang chờ chưa chuyển được; null khi chuyển được ngay. */
function blockReason(p) {
  if (p.refundPending) return "Chờ chuyển khoản hoàn";
  if (!p.parentPaid) return "Chờ phụ huynh đóng học phí";
  if (!p.due) return `Đến hạn ${viDate(p.dueDate)}`;
  return null;
}

/** Hộp thoại xem chi tiết một khoản: số tiền, số đã thu, căn cứ tính (theo đơn khiếu nại hoặc theo tỷ lệ phí), hạn chuyển; khoản đã chuyển thì thêm tài khoản nhận và liên kết biên lai. */
function DetailModal({ payout: p, onClose, onPay }) {
  const paid = p.status === "PAID";
  // Các dòng nhãn - giá trị của hộp chi tiết; khoản PAID hiện thời điểm chuyển, khoản PENDING hiện hạn chuyển.
  const rows = [
    ["Gia sư", p.tutorName],
    ["Số tiền chi", formatVnd(p.payableAmount)],
    ["Đã thu", formatVnd(p.collectedAmount)],
    p.complaintId ? ["Theo đơn", `KN-${p.complaintId}, tính theo số buổi đã dạy`] : ["Tỷ lệ phí", `${Number(p.feePercentage)}%`],
    paid ? ["Đã chuyển lúc", formatDateTime(p.paidAt)] : ["Đến hạn", viDate(p.dueDate)],
    ...(paid ? [["Tài khoản nhận", `${p.bankName} ${p.bankAccountNumber}`]] : []),
  ];
  const reason = paid ? null : blockReason(p);
  return (
    <ModalShell
      open
      title="Chi tiết khoản chi"
      subtitle={p.className}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} className="cursor-pointer">Đóng</Button>
          {!paid && !reason && <Button onClick={onPay} className="cursor-pointer">Chuyển tiền</Button>}
        </>
      }
    >
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="text-slate-900 dark:text-white">{value}</dd>
          </div>
        ))}
      </dl>
      {reason && <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{reason}</p>}
      {paid && p.proofUrl && (
        <a href={p.proofUrl} target="_blank" rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400">
          <ExternalLink size={14} /> Xem biên lai
        </a>
      )}
    </ModalShell>
  );
}

/** Kế toán / Admin chuyển cho gia sư phần học phí tháng đầu của lớp Online. */
export default function TutorPayouts() {
  // tab đang xem; items = null nghĩa là đang tải; paying = khoản đang mở hộp chuyển tiền; viewing = khoản đang mở hộp chi tiết.
  const [tab, setTab] = useState("PENDING");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(null);
  const [viewing, setViewing] = useState(null);

  // Tải danh sách khoản theo tab (GET /payouts?status=...). Đặt items = null để hiện khung chờ khi đổi tab.
  const load = useCallback(() => {
    setItems(null);
    setError("");
    return apiGetPayouts(tab).then((list) => setItems(list || [])).catch((e) => setError(e.message));
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader title="Chi cho gia sư" />
      <PaymentTabs active={tab} onChange={setTab} tabs={TABS} />
      <Card padded={false}>
        {error ? <p role="alert" className="p-8 text-center text-sm text-rose-600 dark:text-rose-400">{error}</p>
          : items === null ? <div className="m-4 h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          : items.length === 0 ? <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Không có khoản chi nào trong mục này.</p>
          : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {items.map((p) => (
                <MoneyRow
                  key={p.id}
                  title={p.className}
                  sub={p.tutorName}
                  amount={formatVnd(p.payableAmount)}
                  note={p.status === "PAID" ? `Chuyển ${new Date(p.paidAt).toLocaleDateString("vi-VN")}` : blockReason(p) || "Cần chuyển"}
                  onClick={() => setViewing(p)}
                />
              ))}
            </div>
          )}
      </Card>
      {viewing && (
        <DetailModal payout={viewing} onClose={() => setViewing(null)}
          onPay={() => { setPaying(viewing); setViewing(null); }} />
      )}
      {paying && <PayModal payout={paying} onClose={() => setPaying(null)} onPaid={() => { setPaying(null); load(); }} />}
    </div>
  );
}
