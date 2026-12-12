import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Button from "../ui/Button";
import Pagination from "../ui/Pagination";
import { apiGetAbnormals } from "../../lib/complaintApi";
import { ABNORMAL_STATUS_META, ROLE_LABEL, formatReceived, formatVnd, metaOf } from "../../lib/complaintModel";
import { EmptyState, PagerRow, StatusBadge, TableSkeleton } from "../../pages/receptionist/people/shared";
import { selectClass } from "../../pages/receptionist/people/utils";
import AbnormalDetailModal from "./AbnormalDetailModal";

const PAGE_SIZE = 10;

/** Danh sách đơn giao dịch bất thường, dùng cho Lễ tân (theo dõi) và Kế toán (xác minh). */
export default function AbnormalList({ canVerify = false, canEdit = false, version = 0, onChanged }) {
  const [filter, setFilter] = useState(canVerify ? "PENDING" : "");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    apiGetAbnormals({ status: filter, page: page - 1, size: PAGE_SIZE })
      .then((result) => alive && setData(result))
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [filter, page, version, reloadKey]);

  const items = data?.items || [];
  const reload = () => setReloadKey((v) => v + 1);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-3 dark:border-slate-800">
        <select
          aria-label="Lọc theo trạng thái"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">Tất cả</option>
          {Object.entries(ABNORMAL_STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>{meta.label}</option>
          ))}
        </select>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
          <AlertTriangle size={20} className="text-rose-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">{error}</p>
          <Button variant="outline" size="sm" onClick={reload} className="cursor-pointer">Thử lại</Button>
        </div>
      ) : !items.length ? (
        <EmptyState text="Không có đơn phù hợp" />
      ) : (
        <div className={`divide-y divide-slate-200 dark:divide-slate-800 ${loading ? "opacity-60" : ""}`}>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setOpenId(item.id)}
              className="flex w-full cursor-pointer flex-col gap-2 p-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                  <span className="mr-2 font-mono text-xs text-slate-500 dark:text-slate-400">{item.code}</span>
                  {item.requesterName}
                  <span className="font-normal text-slate-500 dark:text-slate-400"> · {ROLE_LABEL[item.requesterRole]}</span>
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {item.className} · {formatReceived(item.createdAt)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{formatVnd(item.amount)}</span>
                <StatusBadge meta={metaOf(ABNORMAL_STATUS_META, item.status)} />
              </div>
            </button>
          ))}
        </div>
      )}

      <PagerRow page={page} size={PAGE_SIZE} total={data?.totalItems || 0}>
        <Pagination page={page} totalPages={data?.totalPages || 0} onChange={setPage} />
      </PagerRow>

      {openId && (
        <AbnormalDetailModal
          id={openId}
          canVerify={canVerify}
          canEdit={canEdit}
          onClose={() => setOpenId(null)}
          onChanged={() => {
            reload();
            onChanged?.();
          }}
        />
      )}
    </section>
  );
}
