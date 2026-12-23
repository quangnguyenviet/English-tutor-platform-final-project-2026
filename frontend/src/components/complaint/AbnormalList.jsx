import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Button from "../ui/Button";
import Pagination from "../ui/Pagination";
import { apiGetAbnormals } from "../../lib/complaintApi";
import { ABNORMAL_STATUS_META, formatReceived, formatVnd, metaOf } from "../../lib/complaintModel";
import { EmptyState, PagerRow, TableSkeleton } from "../../pages/support-staff/people/shared";
import { selectClass } from "../../pages/support-staff/people/utils";
import AbnormalDetailModal from "./AbnormalDetailModal";
import MoneyRow from "../payment/MoneyRow";

const PAGE_SIZE = 10;

/** Bộ lọc của Kế toán: sau khi xác minh, việc theo dõi hoàn tiền nằm ở trang Hoàn tiền. */
const VERIFY_FILTERS = [
  { key: "PENDING", label: "Chờ xác minh", statuses: ["PENDING"] },
  { key: "NEEDS_INFO", label: "Cần bổ sung", statuses: ["NEEDS_INFO"] },
  { key: "HANDLED", label: "Đã xử lý", statuses: ["AWAITING_REFUND", "REFUNDED"] },
  { key: "REJECTED", label: "Đã từ chối", statuses: ["REJECTED"] },
];

/** Danh sách đơn giao dịch bất thường, dùng cho Nhân viên hỗ trợ (theo dõi) và Kế toán (xác minh). */
export default function AbnormalList({ canVerify = false, canEdit = false, version = 0, counts, onChanged }) {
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
    const status = canVerify ? VERIFY_FILTERS.find((f) => f.key === filter).statuses : filter;
    apiGetAbnormals({ status, page: page - 1, size: PAGE_SIZE })
      .then((result) => alive && setData(result))
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [canVerify, filter, page, version, reloadKey]);

  const items = data?.items || [];
  // Tăng reloadKey để useEffect tải lại danh sách (dùng sau khi một đơn được xử lý).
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
          {canVerify ? (
            VERIFY_FILTERS.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
                {counts ? ` (${f.statuses.reduce((sum, key) => sum + (counts[key] ?? 0), 0)})` : ""}
              </option>
            ))
          ) : (
            <>
              <option value="">Tất cả</option>
              {Object.entries(ABNORMAL_STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>{meta.label}</option>
              ))}
            </>
          )}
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
            <MoneyRow
              key={item.id}
              title={item.requesterName}
              sub={item.className}
              amount={formatVnd(item.amount)}
              // Khi bộ lọc đã xác định đúng một trạng thái thì không lặp lại trạng thái trên từng dòng.
              note={canVerify && filter !== "HANDLED" ? formatReceived(item.createdAt) : metaOf(ABNORMAL_STATUS_META, item.status).label}
              onClick={() => setOpenId(item.id)}
            />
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
