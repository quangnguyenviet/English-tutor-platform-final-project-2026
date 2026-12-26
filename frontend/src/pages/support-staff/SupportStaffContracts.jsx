import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Button from "../../components/ui/Button";
import Pagination from "../../components/ui/Pagination";
import { useAuth } from "../../context/AuthContext";
import { usePaymentList } from "../../components/payment/usePaymentData";
import { CLASS_TYPE_LABEL, CONTRACT_STATUS, apiStaffGetContracts, formatVnd } from "../../lib/messagingApi";
import { EmptyState, PagerRow, SearchBox, StatusBadge, TableSkeleton } from "./people/shared";
import { initialsOf, useDebounced } from "./people/utils";
import ContractDrawer from "./ContractDrawer";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "PENDING", label: "Chờ xác nhận" },
  { value: "ACCEPTED", label: "Đã xác nhận" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "CANCELLED", label: "Đã rút" },
  { value: "EXPIRED", label: "Hết hiệu lực" },
];

const selectClass =
  "h-10 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:focus:ring-blue-950";
const activeSelect = "border-slate-900 dark:border-slate-300";

/** Trang "Hợp đồng" của nhân viên hỗ trợ: toàn bộ hợp đồng trong các đoạn chat mình phụ trách (Admin thấy tất cả). */
export default function SupportStaffContracts() {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const keyword = useDebounced(query);

  useEffect(() => setPage(1), [status, keyword]);

  const list = usePaymentList(
    () => apiStaffGetContracts(authToken, { status: status || undefined, search: keyword, page: page - 1, size: PAGE_SIZE }),
    [authToken, status, keyword, page],
  );

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Hợp đồng</h1>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
          <select aria-label="Lọc theo trạng thái" value={status} onChange={(e) => setStatus(e.target.value)}
            className={`${selectClass} ${status ? activeSelect : ""}`}>
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <SearchBox value={query} onChange={setQuery} placeholder="Tìm tên gia sư, phụ huynh, học sinh..." />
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
          <EmptyState text="Không có hợp đồng phù hợp" />
        ) : (
          <ContractTable items={list.items} loading={list.loading} openId={open?.id} onOpen={setOpen} />
        )}

        <PagerRow page={page} size={PAGE_SIZE} total={list.totalItems}>
          <Pagination page={page} totalPages={list.totalPages} onChange={setPage} />
        </PagerRow>
      </section>

      <ContractDrawer contract={open} token={authToken} onClose={() => setOpen(null)} />
    </div>
  );
}

function ContractTable({ items, loading, openId, onOpen }) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
              <th className="px-4 py-2.5">Học sinh</th>
              <th className="px-4 py-2.5">Gia sư</th>
              <th className="px-4 py-2.5">Phụ huynh</th>
              <th className="px-4 py-2.5">Loại lớp</th>
              <th className="px-4 py-2.5 text-right">Học phí/buổi</th>
              <th className="px-4 py-2.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className={loading ? "opacity-60" : ""}>
            {items.map((c) => (
              <tr key={c.id} onClick={() => onOpen(c)}
                className={`cursor-pointer border-b border-slate-200 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 ${
                  openId === c.id ? "bg-blue-50/60 dark:bg-blue-950/20" : ""
                }`}>
                <td className="max-w-[220px] px-4 py-3">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">{c.studentName || "Chưa rõ"}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    Hợp đồng #{c.version}{c.authoredByStaff && " · Nhân viên hỗ trợ tạo"}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <PlainAvatar name={c.tutorName} />
                    <span className="truncate font-medium text-slate-900 dark:text-white">{c.tutorName}</span>
                  </div>
                </td>
                <td className="truncate px-4 py-3 text-slate-700 dark:text-slate-300">{c.parentName}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{CLASS_TYPE_LABEL[c.classType] || c.classType}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                  {formatVnd(c.pricePerSession)}
                </td>
                <td className="px-4 py-3"><StatusBadge meta={CONTRACT_STATUS[c.status]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-200 lg:hidden dark:divide-slate-800">
        {items.map((c) => (
          <div key={c.id} onClick={() => onOpen(c)} className="grid cursor-pointer grid-cols-[minmax(0,1fr)] gap-2 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-white">{c.studentName || "Chưa rõ"} · #{c.version}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">GS {c.tutorName} · PH {c.parentName}</p>
              </div>
              <StatusBadge meta={CONTRACT_STATUS[c.status]} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">{CLASS_TYPE_LABEL[c.classType] || c.classType}</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatVnd(c.pricePerSession)}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function PlainAvatar({ name }) {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
      {initialsOf(name)}
    </div>
  );
}
