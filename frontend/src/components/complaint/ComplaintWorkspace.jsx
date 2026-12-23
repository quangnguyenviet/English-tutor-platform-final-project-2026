import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import clsx from "clsx";
import { AlertTriangle, ArrowLeftRight, Plus, XCircle } from "lucide-react";
import ModalShell from "../payment/ModalShell";
import AbnormalFormModal from "./AbnormalFormModal";
import AbnormalList from "./AbnormalList";
import Button from "../ui/Button";
import Pagination from "../ui/Pagination";
import { apiGetComplaintCounts, apiGetComplaints } from "../../lib/complaintApi";
import {
  COMPLAINT_FILTERS,
  COMPLAINT_STATUS,
  COMPLAINT_STATUS_META,
  ROLE_LABEL,
  filterCount,
  formatReceived,
  metaOf,
} from "../../lib/complaintModel";
import { EmptyState, PagerRow, SearchBox, StatusBadge, TableSkeleton } from "../../pages/support-staff/people/shared";
import { selectClass, useDebounced } from "../../pages/support-staff/people/utils";
import ComplaintDrawer from "./ComplaintDrawer";
import ComplaintFormModal from "./ComplaintFormModal";

const PAGE_SIZE = 10;

/** Dòng chữ đỏ nhỏ dưới trạng thái khi đơn cần chú ý. */
function Flag({ complaint }) {
  if (complaint.status !== COMPLAINT_STATUS.NEEDS_INFO || !complaint.latestRefundRejectReason) return null;
  return <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">Kế toán trả lại</p>;
}

/** Bảng danh sách đơn: màn lớn (>= lg) hiện dạng bảng, màn nhỏ hiện dạng thẻ; bấm một dòng thì gọi onOpen(id) để mở ngăn chi tiết (ComplaintDrawer). */
function ComplaintTable({ items, loading, openId, onOpen }) {
  const status = (c) => <StatusBadge meta={metaOf(COMPLAINT_STATUS_META, c.status)} />;
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
              <th className="px-4 py-2.5">Đơn</th>
              <th className="px-4 py-2.5">Người yêu cầu</th>
              <th className="px-4 py-2.5">Lớp</th>
              <th className="px-4 py-2.5">Tiếp nhận</th>
              <th className="px-4 py-2.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className={loading ? "opacity-60" : ""}>
            {items.map((c) => (
              <tr
                key={c.id}
                onClick={() => onOpen(c.id)}
                className={`cursor-pointer border-b border-slate-200 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 ${
                  openId === c.id ? "bg-blue-50/60 dark:bg-blue-950/20" : ""
                }`}
              >
                <td className="whitespace-nowrap px-4 py-3 font-mono font-medium text-slate-900 dark:text-white">{c.complaintCode}</td>
                <td className="max-w-[240px] px-4 py-3">
                  <p className="truncate font-medium text-slate-900 dark:text-white">{c.complainantName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ROLE_LABEL[c.complainantRole] || c.complainantRole}</p>
                </td>
                <td className="max-w-[280px] px-4 py-3">
                  <p className="truncate font-medium text-slate-900 dark:text-white">{c.className || c.requestCode || "—"}</p>
                  {c.studentName && <p className="truncate text-xs text-slate-500 dark:text-slate-400">HV {c.studentName}</p>}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">{formatReceived(c.createdAt)}</td>
                <td className="px-4 py-3">
                  {status(c)}
                  <Flag complaint={c} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-200 lg:hidden dark:divide-slate-800">
        {items.map((c) => (
          <div key={c.id} onClick={() => onOpen(c.id)} className="grid cursor-pointer grid-cols-[minmax(0,1fr)] gap-2 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-white">{c.complainantName}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{c.className || c.requestCode}</p>
              </div>
              {status(c)}
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                <span className="font-mono">{c.complaintCode}</span> · {formatReceived(c.createdAt)}
              </span>
              <Flag complaint={c} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// Hai tab của trang: đơn hủy lớp/ghép lại (khiếu nại) và đơn giao dịch bất thường. Tab nằm trên URL (?tab=abnormal) để tải lại trang vẫn giữ đúng tab.
const TABS = [
  { key: "cancel", label: "Đơn hủy lớp / ghép lại" },
  { key: "abnormal", label: "Giao dịch bất thường" },
];

// Hai loại đơn có thể tạo ở bước chọn loại: mỗi loại mở một form riêng (ComplaintFormModal hoặc AbnormalFormModal).
const CREATE_OPTIONS = [
  { key: "cancel", label: "Đơn hủy lớp / ghép lại", hint: "Hủy lớp hoặc đổi gia sư khi lớp đang dạy thử hoặc trong tháng đầu.", icon: XCircle },
  { key: "abnormal", label: "Đơn giao dịch bất thường", hint: "Gửi Kế toán xác minh và hoàn tiền.", icon: ArrowLeftRight },
];

/** Bước chọn loại đơn trước khi mở form. */
function CreateChooser({ onPick, onClose }) {
  return (
    <ModalShell open title="Tạo đơn" onClose={onClose}>
      {CREATE_OPTIONS.map(({ key, label, hint, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onPick(key)}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-blue-300 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:hover:border-blue-800 dark:hover:bg-slate-800/60"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
            <Icon size={18} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-slate-900 dark:text-white">{label}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
          </span>
        </button>
      ))}
    </ModalShell>
  );
}

/**
 * Trang xử lý đơn hủy lớp / ghép lại dùng chung cho Nhân viên hỗ trợ và Admin.
 * Tải lại khi quay lại tab trình duyệt để thấy trạng thái Kế toán vừa cập nhật.
 */
export default function ComplaintWorkspace({ canManage = true }) {
  const [filter, setFilter] = useState(COMPLAINT_FILTERS[0].key);
  const [query, setQuery] = useState("");
  const keyword = useDebounced(query);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [counts, setCounts] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const [openId, setOpenId] = useState(null);
  // null: đóng; "choose": chọn loại đơn; "cancel" | "abnormal": form tương ứng.
  const [creating, setCreating] = useState(null);
  const [params, setParams] = useSearchParams();
  // Tab hiện tại đọc từ query string; chỉ 'abnormal' là tab thứ hai, mọi giá trị khác về tab khiếu nại.
  const tab = params.get("tab") === "abnormal" ? "abnormal" : "cancel";
  const setTab = (key) => setParams(key === "abnormal" ? { tab: key } : {}, { replace: true });

  // Tăng 'version' để các useEffect bên dưới chạy lại và tải mới danh sách + số đếm (dùng sau khi tạo/sửa/xử lý một đơn).
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  // Đổi bộ lọc hoặc từ khóa thì về trang 1.
  useEffect(() => setPage(1), [filter, keyword]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    // Mỗi bộ lọc (Cần xử lý / Chờ kế toán / Đã xong / Tất cả) tương ứng một nhóm trạng thái gửi lên BE; API đánh số trang từ 0 nên gửi page - 1.
    const statuses = COMPLAINT_FILTERS.find((f) => f.key === filter).statuses;
    apiGetComplaints({ status: statuses, keyword, page: page - 1, size: PAGE_SIZE })
      .then((result) => alive && setData(result))
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [filter, keyword, page, version]);

  useEffect(() => {
    let alive = true;
    apiGetComplaintCounts()
      .then((result) => alive && setCounts(result))
      .catch(() => alive && setCounts(null));
    return () => {
      alive = false;
    };
  }, [version]);

  useEffect(() => {
    // Khi người dùng quay lại tab trình duyệt thì tải lại, để thấy ngay trạng thái Kế toán vừa cập nhật (ví dụ khoản đã chuyển hoặc bị trả lại).
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  const items = data?.items || [];

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Xử lý khiếu nại</h1>
        {canManage && (
          <Button onClick={() => setCreating("choose")} className="cursor-pointer">
            <Plus size={16} />
            Tạo đơn
          </Button>
        )}
      </div>

      <div className="flex gap-1 overflow-x-auto" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={clsx(
              "shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-sm font-medium transition active:scale-[0.98]",
              tab === t.key
                ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "abnormal" ? (
        <AbnormalList canEdit={canManage} version={version} />
      ) : (
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
          <select aria-label="Lọc theo trạng thái" value={filter} onChange={(e) => setFilter(e.target.value)} className={selectClass}>
            {COMPLAINT_FILTERS.map((f) => {
              const n = filterCount(f, counts);
              return (
                <option key={f.key} value={f.key}>
                  {f.label}{n !== null ? ` (${n})` : ""}
                </option>
              );
            })}
          </select>
          <SearchBox value={query} onChange={setQuery} placeholder="Tìm mã đơn, tên, số điện thoại, lớp..." />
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
          filter === "TODO" && !keyword
            ? <EmptyState text="Không còn đơn nào cần xử lý" hint="" />
            : <EmptyState text="Không có đơn phù hợp" />
        ) : (
          <ComplaintTable items={items} loading={loading} openId={openId} onOpen={setOpenId} />
        )}

        <PagerRow page={page} size={PAGE_SIZE} total={data?.totalItems || 0}>
          <Pagination page={page} totalPages={data?.totalPages || 0} onChange={setPage} />
        </PagerRow>
      </section>
      )}

      <ComplaintDrawer
        complaintId={openId}
        canManage={canManage}
        onClose={() => setOpenId(null)}
        onChanged={reload}
      />
      {creating === "choose" && <CreateChooser onPick={setCreating} onClose={() => setCreating(null)} />}
      {creating === "abnormal" && (
        <AbnormalFormModal
          onClose={() => setCreating(null)}
          onSaved={() => {
            setCreating(null);
            setTab("abnormal");
            reload();
          }}
        />
      )}
      {creating === "cancel" && (
        <ComplaintFormModal
          open
          onClose={() => setCreating(null)}
          onSaved={(result) => {
            setCreating(null);
            setTab("cancel");
            setFilter("TODO");
            reload();
            if (result?.complaint?.id) setOpenId(result.complaint.id);
          }}
        />
      )}
    </div>
  );
}
