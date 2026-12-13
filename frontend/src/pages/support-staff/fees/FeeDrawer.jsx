import { useEffect, useState } from "react";
import { Bell, Loader2, Phone, QrCode } from "lucide-react";
import Drawer from "../../../components/ui/Drawer";
import Button from "../../../components/ui/Button";
import { useToast } from "../../../hooks/useToast";
import { apiRemindPayment } from "../../../lib/paymentApi";
import { formatDateTime, formatVnd } from "../../../lib/paymentModel";
import { InfoList, SectionTitle, StatusBadge } from "../people/shared";
import PlainAvatar from "./PlainAvatar";
import ParentTuitionQrModal from "./ParentTuitionQrModal";
import { daysLate, feeStatusMeta, formatDay, isOverdue, isParentPayer, payerName, payerRole } from "./feeUtils";

const TABS = [
  { key: "info", label: "Thông tin" },
  { key: "history", label: "Lịch sử" },
];

function PersonRow({ role, name, phone, extra }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3 dark:border-slate-800">
      <div className="flex min-w-0 items-center gap-2.5">
        <PlainAvatar name={name} />
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900 dark:text-white">{name || "—"}</p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {role}{phone && <> · <span className="font-mono">{phone}</span></>}{extra && ` · ${extra}`}
          </p>
        </div>
      </div>
      {phone && (
        <a href={`tel:${phone.replace(/\s/g, "")}`} aria-label={`Gọi ${name}`}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-blue-300 hover:text-slate-900 active:scale-[0.98] dark:border-slate-700 dark:text-slate-400 dark:hover:text-white">
          <Phone size={14} />
        </a>
      )}
    </div>
  );
}

function History({ p }) {
  const events = [
    p.createdAt && { at: formatDateTime(p.createdAt), text: "Tạo khoản phí", dot: "bg-blue-500" },
    p.status === "PAID" && { at: formatDateTime(p.paidAt), text: "Đã thanh toán qua PayOS", dot: "bg-emerald-500" },
    p.status === "CANCELLED" && { at: "", text: "Khoản phí đã hủy", dot: "bg-slate-400" },
    isOverdue(p) && { at: `Hạn nộp ${formatDay(p.dueDate)}`, text: `Quá hạn ${daysLate(p)} ngày`, dot: "bg-rose-500" },
  ].filter(Boolean);
  return (
    <ul className="ml-1.5 space-y-3.5 border-l-2 border-slate-200 pl-4 dark:border-slate-800">
      {events.map((e) => (
        <li key={e.text} className="relative text-sm">
          <span className={`absolute -left-[23px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${e.dot}`} />
          <p className="font-medium text-slate-900 dark:text-white">{e.text}</p>
          {e.at && <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{e.at}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Ngăn chi tiết một khoản phí. `payment` là dòng trong danh sách (null = đóng). */
export default function FeeDrawer({ payment, onClose, onChanged }) {
  const toast = useToast();
  const [tab, setTab] = useState("info");
  const [reminding, setReminding] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const p = payment;

  useEffect(() => {
    setTab("info");
    setQrOpen(false);
  }, [p?.id]);

  async function remind() {
    setReminding(true);
    try {
      await apiRemindPayment(p.id);
      toast.success(`Đã gửi nhắc thanh toán cho ${payerName(p)}`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setReminding(false);
    }
  }

  const unpaid = p?.status === "UNPAID";
  const footer = unpaid && (
    <>
      <Button variant="outline" className="cursor-pointer" disabled={reminding} onClick={remind}>
        {reminding ? <Loader2 size={15} className="animate-spin" /> : <Bell size={15} />}
        Nhắc thanh toán
      </Button>
      {isParentPayer(p) && (
        <Button className="cursor-pointer" onClick={() => setQrOpen(true)}>
          <QrCode size={15} /> Mã QR thanh toán
        </Button>
      )}
    </>
  );

  return (
    <>
      <Drawer
        open={!!p}
        onClose={onClose}
        title={p?.className || (p ? `Lớp #${p.classId}` : "")}
        subtitle={p && `#${p.classId} · ${payerName(p)} (${payerRole(p)})`}
        header={p && <StatusBadge meta={feeStatusMeta(p)} />}
        tabs={TABS}
        activeTab={tab}
        onTabChange={setTab}
        footer={footer}
      >
        {p && tab === "history" && <History p={p} />}
        {p && tab === "info" && (
          <>
            <div className="flex items-end justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Số tiền cần thu</p>
                <p className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 dark:text-white">{formatVnd(p.amount)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400">Hạn nộp</p>
                <p className="mt-1 font-mono text-sm text-slate-900 dark:text-white">{formatDay(p.dueDate)}</p>
              </div>
            </div>

            {isOverdue(p) && (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
                Đã quá hạn <b>{daysLate(p)} ngày</b>. Nên liên hệ {isParentPayer(p) ? "phụ huynh" : "gia sư"} để nhắc thanh toán.
              </p>
            )}
            {unpaid && !isParentPayer(p) && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gia sư tự tạo mã QR PayOS ở trang Phí nhận lớp của mình; khoản phí tự chuyển "Đã thanh toán" khi nhận được tiền.
              </p>
            )}

            <div>
              <SectionTitle>Khoản phí</SectionTitle>
              <InfoList rows={[
                ["Mã khoản phí", `#${p.id}`, true],
                ["Loại", isParentPayer(p) ? "Học phí tháng đầu (phụ huynh đóng)" : "Phí nhận lớp (gia sư đóng)"],
                ["Học phí/buổi", p.pricePerSession != null ? formatVnd(p.pricePerSession) : "", true],
                ["Số buổi/tuần", p.slotsPerWeek != null ? `${p.slotsPerWeek} buổi` : ""],
                ["Tỷ lệ phí", p.feePercentage != null ? `${Number(p.feePercentage)}%` : "", true],
                ["Ngày bắt đầu", p.activeFrom ? formatDay(p.activeFrom) : "", true],
                ...(p.status === "PAID" ? [["Thanh toán lúc", formatDateTime(p.paidAt), true]] : []),
              ]} />
            </div>

            <div className="space-y-2">
              <SectionTitle>Người liên quan</SectionTitle>
              <PersonRow role="Gia sư" name={p.tutorName} phone={p.tutorPhone} />
              <PersonRow role="Phụ huynh" name={p.parentName} phone={p.parentPhone} extra={p.studentName && `HV ${p.studentName}`} />
            </div>
          </>
        )}
      </Drawer>

      {qrOpen && p && (
        <ParentTuitionQrModal
          payment={p}
          onClose={() => setQrOpen(false)}
          onPaid={() => {
            toast.success("Phụ huynh đã thanh toán học phí");
            setQrOpen(false);
            onChanged();
            onClose();
          }}
        />
      )}
    </>
  );
}
