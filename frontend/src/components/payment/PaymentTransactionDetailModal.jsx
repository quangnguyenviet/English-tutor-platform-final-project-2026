import { useEffect, useState } from "react";
import clsx from "clsx";
import { AlertTriangle, CheckCircle2, History, Link as LinkIcon, Loader2, Search } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ModalShell from "./ModalShell";
import {
  apiGetTransactionTimeline,
  apiLinkTransaction,
  apiSearchPayments,
} from "../../lib/paymentApi";
import { useToast } from "../../hooks/useToast";
import {
  formatDateTime,
  formatVnd,
  PAYOS_PAYMENT_STATUS,
  TRANSACTION_EVENT_LABEL,
  TRANSACTION_STATUS,
  TRANSACTION_STATUS_META,
} from "../../lib/paymentModel";

function transactionMeta(status) {
  return TRANSACTION_STATUS_META[status] || { label: status || "—", tone: "slate" };
}

function timelineDotClass(event) {
  if (event.newStatus === TRANSACTION_STATUS.PAID) return "bg-emerald-500";
  if (event.newStatus === TRANSACTION_STATUS.ANOMALY || event.newStatus === TRANSACTION_STATUS.ORPHAN)
    return "bg-rose-500";
  if (event.newStatus === TRANSACTION_STATUS.PENDING) return "bg-amber-500";
  return "bg-slate-400";
}

/** Tìm khoản phí để gắn giao dịch (search + xác nhận lại số tiền). */
function FeePicker({ busy, onPick }) {
  const [keyword, setKeyword] = useState("");
  const [debounced, setDebounced] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(keyword.trim()), 350);
    return () => clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    if (!debounced) {
      setResults(null);
      return;
    }
    let alive = true;
    setSearching(true);
    setSearchError("");
    apiSearchPayments({ keyword: debounced, status: PAYOS_PAYMENT_STATUS.UNPAID, page: 0, size: 5 })
      .then((r) => {
        if (!alive) return;
        setResults(r?.items || []);
      })
      .catch((err) => {
        if (!alive) return;
        setSearchError(err.message || "Không tìm được khoản phí.");
      })
      .finally(() => alive && setSearching(false));
    return () => {
      alive = false;
    };
  }, [debounced]);

  const chosen = selected || results?.[0] || null;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          disabled={busy}
          placeholder="Mã lớp, tên gia sư hoặc SĐT phụ huynh"
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
        />
      </div>
      {searching && (
        <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 size={13} className="animate-spin" /> Đang tìm…
        </p>
      )}
      {searchError && <p className="text-xs text-rose-600 dark:text-rose-400">{searchError}</p>}
      {results?.length === 0 && !searchError && (
        <p className="text-xs text-slate-500 dark:text-slate-400">Không có khoản phí nào phù hợp.</p>
      )}
      {results && results.length > 0 && (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {results.map((payment) => (
            <button
              key={payment.id}
              type="button"
              onClick={() => setSelected(payment)}
              className={clsx(
                "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition",
                selected?.id === payment.id
                  ? "bg-blue-50 dark:bg-blue-950/40"
                  : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
              )}
            >
              <span className="min-w-0">
                <span className="block truncate text-sm text-slate-900 dark:text-white">
                  {payment.className || `Lớp #${payment.classId}`}
                </span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  Khoản phí #{payment.id}
                  {payment.studentName ? ` · HS ${payment.studentName}` : ""}
                </span>
              </span>
              <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
                {formatVnd(payment.amount)}
              </span>
            </button>
          ))}
        </div>
      )}
      {chosen && !selected && (
        <p className="text-xs text-slate-500 dark:text-slate-400">Bấm vào khoản phí cần gắn để chọn.</p>
      )}
      {chosen && (
        <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm dark:border-blue-800/40 dark:bg-blue-950/40">
          <span className="text-blue-700 dark:text-blue-300">
            Gắn vào <span className="font-medium">{chosen.className || `Khoản phí #${chosen.id}`}</span>
          </span>
          <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-300">
            {formatVnd(chosen.amount)}
          </span>
        </div>
      )}
      <Button
        variant="outline"
        size="sm"
        className="w-full cursor-pointer"
        disabled={!chosen || busy}
        onClick={() => chosen && onPick(chosen)}
      >
        {busy && <Loader2 size={15} className="animate-spin" />}
        <LinkIcon size={15} />
        Xác nhận gắn khoản phí
      </Button>
    </div>
  );
}

/**
 * Chi tiết giao dịch bất thường: timeline sự kiện bất biến + gắn thủ công vào khoản phí.
 * Không có thao tác sửa/xoá trạng thái trực tiếp.
 */
export default function PaymentTransactionDetailModal({ transaction, onClose, onLinked }) {
  const toast = useToast();
  const [timeline, setTimeline] = useState(null);
  const [timelineError, setTimelineError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [linked, setLinked] = useState(false);

  useEffect(() => {
    let alive = true;
    setTimeline(null);
    setTimelineError("");
    apiGetTransactionTimeline(transaction.id)
      .then((events) => alive && setTimeline(events || []))
      .catch((err) => alive && setTimelineError(err.message || "Không tải được lịch sử giao dịch."));
    return () => {
      alive = false;
    };
  }, [transaction.id]);

  const linkable = !linked && [TRANSACTION_STATUS.ORPHAN, TRANSACTION_STATUS.ANOMALY].includes(transaction.status);
  const meta = transactionMeta(linked ? TRANSACTION_STATUS.PAID : transaction.status);

  async function handleLink(payment) {
    setLinkBusy(true);
    setLinkError("");
    try {
      await apiLinkTransaction(transaction.id, payment.id);
      setLinked(true);
      toast.success(`Đã gắn giao dịch vào khoản phí ${payment.className || `#${payment.id}`}.`);
      onLinked?.();
    } catch (err) {
      setLinkError(err.message || "Không gắn được giao dịch. Vui lòng thử lại.");
    } finally {
      setLinkBusy(false);
    }
  }

  return (
    <ModalShell
      open
      busy={linkBusy}
      title="Chi tiết giao dịch"
      subtitle={
        <>
          <span className="font-mono">{transaction.providerOrderCode || "—"}</span> · {formatDateTime(transaction.createdAt)}
        </>
      }
      onClose={onClose}
      footer={
        <>
          {linkable && !pickerOpen && (
            <Button variant="secondary" onClick={() => setPickerOpen(true)} disabled={linkBusy}>
              <LinkIcon size={16} /> Gắn vào khoản phí
            </Button>
          )}
          <Button variant="outline" onClick={onClose} disabled={linkBusy}>
            Đóng
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={meta.tone}>{meta.label}</Badge>
        <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
          {formatVnd(transaction.receivedAmount || transaction.requestedAmount)}
        </span>
        {transaction.receivedAmount !== transaction.requestedAmount && (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            (yêu cầu {formatVnd(transaction.requestedAmount)})
          </span>
        )}
      </div>

      {transaction.anomalyNote && (
        <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          {transaction.anomalyNote}
        </p>
      )}

      {pickerOpen && linkable && (
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <LinkIcon size={15} className="text-blue-600 dark:text-blue-400" /> Gắn giao dịch vào khoản phí
          </h3>
          <FeePicker busy={linkBusy} onPick={handleLink} />
          {linkError && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{linkError}</p>}
        </div>
      )}

      {linked && (
        <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-400">
          <CheckCircle2 size={15} className="shrink-0" />
          Giao dịch đã được gắn vào khoản phí, trạng thái cập nhật thành Đã thanh toán.
        </p>
      )}

      <div>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <History size={15} className="text-slate-400" /> Lịch sử sự kiện
        </h3>
        {timelineError ? (
          <p className="text-sm text-rose-600 dark:text-rose-400">{timelineError}</p>
        ) : timeline === null ? (
          <div className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />
        ) : timeline.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có sự kiện nào được ghi nhận.</p>
        ) : (
          <ol className="space-y-4 border-l border-slate-200 pl-4 dark:border-slate-800">
            {timeline.map((event) => (
              <li key={event.id} className="relative">
                <span
                  className={clsx(
                    "absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900",
                    timelineDotClass(event)
                  )}
                />
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {TRANSACTION_EVENT_LABEL[event.eventType] || event.eventType}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {formatDateTime(event.createdAt)}
                  {event.previousStatus ? (
                    <> · {event.previousStatus} → {event.newStatus}</>
                  ) : (
                    <> · {event.newStatus}</>
                  )}
                </p>
                {event.actorId ? <p className="text-xs text-slate-400 dark:text-slate-500">Người thao tác: {event.actorId}</p> : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </ModalShell>
  );
}
