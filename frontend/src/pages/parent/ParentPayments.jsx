import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight } from "lucide-react";
import Badge from "../../components/ui/Badge";
import { apiGetMyTuition } from "../../lib/paymentApi";
import { formatVnd } from "../../lib/paymentModel";
import { matchesTuitionFilter, shortMoney, TUITION_WEEKS, tuitionStatus } from "../../lib/tuitionModel";

const FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "due", label: "Chờ đóng" },
  { value: "paid", label: "Đã đóng" },
];

function Stat({ label, value, count, tone }) {
  const styles = {
    due: "border-amber-200 bg-amber-50 dark:border-amber-800/40 dark:bg-amber-950/40",
    plain: "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
  };
  const text = { due: "text-amber-700 dark:text-amber-400", paid: "text-emerald-700 dark:text-emerald-400", plain: "text-slate-900 dark:text-white" };
  return (
    <div className={`rounded-2xl border px-4 py-3.5 ${styles[tone === "due" ? "due" : "plain"]}`}>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-0.5 font-mono text-xl font-bold ${text[tone]}`}>{formatVnd(value)}</p>
      <p className="text-xs text-slate-400 dark:text-slate-500">{count} lớp</p>
    </div>
  );
}

/** Tổng quan học phí tháng đầu của các lớp Online. Chi tiết từng lớp ở /parent/payments/:paymentId. */
export default function ParentPayments() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(
    () => apiGetMyTuition()
      .then((list) => { setItems(list || []); setError(""); })
      .catch((e) => setError(e.message)),
    [],
  );

  useEffect(() => { load(); }, [load]);

  const { due, paid, firstDue, visible } = useMemo(() => {
    const list = items || [];
    const dueList = list.filter((i) => matchesTuitionFilter(i, "due"));
    const paidList = list.filter((i) => matchesTuitionFilter(i, "paid"));
    return { due: dueList, paid: paidList, firstDue: dueList[0], visible: list.filter((i) => matchesTuitionFilter(i, filter)) };
  }, [items, filter]);
  const sum = (list) => list.reduce((acc, i) => acc + Number(i.amount || 0), 0);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-5xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">Khu vực phụ huynh</p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Học phí</h1>
      </div>

      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {items === null && !error && <div className="h-40 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
      {items?.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có khoản học phí nào cần đóng.</p>}

      {items?.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Cần đóng" value={sum(due)} count={due.length} tone="due" />
            <Stat label="Đã đóng" value={sum(paid)} count={paid.length} tone="paid" />
            <Stat label="Tổng học phí tháng đầu" value={sum(items)} count={items.length} tone="plain" />
          </div>

          {firstDue && (
            <Link
              to={`/parent/payments/${firstDue.paymentId}`}
              className="flex items-center gap-4 rounded-2xl bg-blue-600 px-5 py-4 text-white transition-colors hover:bg-blue-700 active:scale-[0.99]"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-blue-100">Cần đóng</p>
                <p className="truncate text-sm font-semibold">{firstDue.className} – {firstDue.studentName}</p>
              </div>
              <span className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-blue-600">
                Đóng học phí <ChevronRight size={16} />
              </span>
            </Link>
          )}

          <label className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
            Trạng thái
            <span className="relative">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3.5 pr-9 text-sm font-medium text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
              >
                {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </span>
          </label>

          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {visible.length === 0 && <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Không có khoản nào.</p>}
            {visible.map((item) => {
              const status = tuitionStatus(item.status);
              return (
                <Link
                  key={item.paymentId}
                  to={`/parent/payments/${item.paymentId}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-5 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_150px_96px_16px]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.className}</p>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      Lớp #{item.classId}{item.proposalVersion ? ` · Đề xuất #${item.proposalVersion}` : ""}
                    </p>
                  </div>
                  <div className="min-w-0 md:col-auto">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{item.tutorName}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">HV: {item.studentName}</p>
                  </div>
                  <div className="text-right max-md:col-start-2 max-md:row-start-1">
                    <p className="font-mono text-[15px] font-semibold text-slate-900 dark:text-white">{formatVnd(item.amount)}</p>
                    <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                      {shortMoney(item.pricePerSession)} × {item.sessionsPerWeek} × {TUITION_WEEKS}
                    </p>
                  </div>
                  <Badge tone={status.tone} bordered className="justify-self-start">{status.label}</Badge>
                  <ChevronRight size={16} className="hidden text-slate-400 md:block" />
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
