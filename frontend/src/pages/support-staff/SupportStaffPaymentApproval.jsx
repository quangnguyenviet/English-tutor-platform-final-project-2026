import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Button from "../../components/ui/Button";
import Pagination from "../../components/ui/Pagination";
import { usePaymentList } from "../../components/payment/usePaymentData";
import { apiSearchPayments } from "../../lib/paymentApi";
import { formatVnd } from "../../lib/paymentModel";
import { EmptyState, PagerRow, SearchBox, StatusBadge, TableSkeleton } from "./people/shared";
import { selectClass, useDebounced } from "./people/utils";
import FeeDrawer from "./fees/FeeDrawer";
import {
  PAGE_SIZE,
  PAYER_OPTIONS,
  STATUS_OPTIONS,
  feeStatusMeta,
  formatDay,
  payerName,
  payerPhone,
  payerRole,
} from "./fees/feeUtils";
import PlainAvatar from "./fees/PlainAvatar";

const activeSelect = "border-slate-900 dark:border-slate-300";

/** Trang "Phí nhận lớp" của nhân viên hỗ trợ: lọc theo người thanh toán, trạng thái; mở ngăn chi tiết để thao tác. */
export default function SupportStaffPaymentApproval() {
  const [payer, setPayer] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const keyword = useDebounced(query);

  useEffect(() => setPage(1), [payer, status, keyword]);

  const list = usePaymentList(() => {
    const statusQuery = STATUS_OPTIONS.find((o) => o.value === status)?.query || {};
    return apiSearchPayments({ ...statusQuery, payerType: payer || undefined, keyword, page: page - 1, size: PAGE_SIZE });
  }, [payer, status, keyword, page]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Phí nhận lớp</h1>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
          <select aria-label="Lọc theo người thanh toán" value={payer} onChange={(e) => setPayer(e.target.value)}
            className={`${selectClass} ${payer ? activeSelect : ""}`}>
            {PAYER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select aria-label="Lọc theo trạng thái" value={status} onChange={(e) => setStatus(e.target.value)}
            className={`${selectClass} ${status ? activeSelect : ""}`}>
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <SearchBox value={query} onChange={setQuery} placeholder="Tìm mã lớp, tên gia sư, SĐT phụ huynh..." />
        </div>

        {list.loading && !list.items.length ? (
          <TableSkeleton rows={6} />
        ) : list.error ? (
          <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
            <AlertTriangle size={20} className="text-rose-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">{list.error}</p>
            <Button variant="outline" size="sm" onClick={list.reload} className="cursor-pointer">Thử lại</Button>
          </div>
        ) : !list.items.length ? (
          <EmptyState text="Không có khoản phí phù hợp" />
        ) : (
          <FeeTable items={list.items} loading={list.loading} openId={open?.id} onOpen={setOpen} />
        )}

        <PagerRow page={page} size={PAGE_SIZE} total={list.totalItems}>
          <Pagination page={page} totalPages={list.totalPages} onChange={setPage} />
        </PagerRow>
      </section>

      <FeeDrawer payment={open} onClose={() => setOpen(null)} onChanged={list.reload} />
    </div>
  );
}

function FeeTable({ items, loading, openId, onOpen }) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
              <th className="px-4 py-2.5">Lớp</th>
              <th className="px-4 py-2.5">Người thanh toán</th>
              <th className="px-4 py-2.5 text-right">Số tiền</th>
              <th className="px-4 py-2.5">Hạn nộp</th>
              <th className="px-4 py-2.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className={loading ? "opacity-60" : ""}>
            {items.map((p) => (
              <tr key={p.id} onClick={() => onOpen(p)}
                className={`cursor-pointer border-b border-slate-200 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 ${
                  openId === p.id ? "bg-blue-50/60 dark:bg-blue-950/20" : ""
                }`}>
                <td className="max-w-[280px] px-4 py-3">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">{p.className || `Lớp #${p.classId}`}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">#{p.classId}</span>{p.studentName && ` · HV ${p.studentName}`}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <PlainAvatar name={payerName(p)} />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-white">{payerName(p)}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {payerRole(p)}{payerPhone(p) && <> · <span className="font-mono">{payerPhone(p)}</span></>}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <p className="font-mono font-semibold text-slate-900 dark:text-white">{formatVnd(p.amount)}</p>
                  {p.feePercentage != null && <p className="text-xs text-slate-500 dark:text-slate-400">Tỷ lệ {Number(p.feePercentage)}%</p>}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{formatDay(p.dueDate)}</td>
                <td className="px-4 py-3"><StatusBadge meta={feeStatusMeta(p)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-200 lg:hidden dark:divide-slate-800">
        {items.map((p) => (
          <div key={p.id} onClick={() => onOpen(p)} className="grid cursor-pointer grid-cols-[minmax(0,1fr)] gap-2 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-white">{p.className || `Lớp #${p.classId}`}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{payerName(p)} · {payerRole(p)}</p>
              </div>
              <StatusBadge meta={feeStatusMeta(p)} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatVnd(p.amount)}</span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">Hạn {formatDay(p.dueDate)}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
