import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Clock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/ToastProvider";
import Button from "../../components/ui/Button";
import Pagination from "../../components/ui/Pagination";
import { apiGetStaffClassCounts, apiGetStaffClasses } from "../../lib/staffClassApi";
import {
  EmptyState,
  PagerRow,
  SearchBox,
  StatusBadge,
  TableSkeleton,
} from "../support-staff/people/shared";
import { selectClass, useDebounced } from "../support-staff/people/utils";
import ClassDrawer from "./classes/ClassDrawer";
import TrialFailModal from "./classes/TrialFailModal";
import { PAGE_SIZE, SECTIONS, fmtDate, lateLabel, needsAction, scheduleLines, statusMeta } from "./classes/classMeta";

/** Dòng phụ dưới badge của lớp dạy thử: kết quả gia sư báo, hoặc thời gian trễ báo cáo. */
function TrialNote({ c }) {
  if (c.trialState === "LATE") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400">
        <Clock size={12} /> {lateLabel(c)}
      </span>
    );
  }
  if (c.trialState !== "AWAITING") return null;
  return c.trialReportOutcome === "FAILED" ? (
    <span className="text-xs font-medium text-rose-600 dark:text-rose-400">Gia sư báo thất bại</span>
  ) : (
    <span className="text-xs text-slate-500 dark:text-slate-400">Gia sư báo thành công</span>
  );
}

function ClassName({ c }) {
  return (
    <div className="min-w-0">
      <p className="truncate font-semibold text-slate-900 dark:text-white">{c.className || "—"}</p>
      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
        <span className="font-mono text-slate-400 dark:text-slate-500">#{c.classId}</span> · {c.studentName || "—"}
      </p>
    </div>
  );
}

function OpenButton({ c, onOpen }) {
  const act = needsAction(c);
  return (
    <Button size="sm" variant={act ? "primary" : "ghost"} className="cursor-pointer" onClick={() => onOpen(c)}>
      {!act ? "Xem" : c.trialState === "TUITION" ? "Chuyển chính thức" : "Xác nhận"}
    </Button>
  );
}

/** Các ô của một dòng theo submenu (khớp `SECTIONS[...].columns`). */
function cellsOf(section, c, onOpen) {
  const status = (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge meta={statusMeta(c)} />
      <TrialNote c={c} />
    </div>
  );
  const open = <OpenButton c={c} onOpen={onOpen} />;
  if (section === "trial") return [<ClassName c={c} />, c.tutorName || "—", status, open];
  if (section === "active") {
    const lines = scheduleLines(c);
    return [
      <ClassName c={c} />,
      c.tutorName || "—",
      lines.length ? lines.map((s) => <span key={s} className="block font-mono text-[13px]">{s}</span>) : <span className="text-slate-400">Chưa có lịch</span>,
      open,
    ];
  }
  return [
    <ClassName c={c} />,
    c.tutorName || "—",
    c.cancelStage === "ACTIVE" ? "Chính thức" : "Dạy thử",
    <span className="font-mono text-[13px] text-slate-500 dark:text-slate-400">{fmtDate(c.cancelledAt)}</span>,
    open,
  ];
}

/** Dòng phụ của thẻ trên mobile. */
function mobileLine(section, c) {
  if (section === "trial") return (
    <div className="flex flex-wrap items-center gap-2"><StatusBadge meta={statusMeta(c)} /><TrialNote c={c} /></div>
  );
  if (section === "active") return <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{scheduleLines(c).join(" · ") || "Chưa có lịch"}</span>;
  return <span className="text-xs text-slate-500 dark:text-slate-400">Hủy khi {c.cancelStage === "ACTIVE" ? "đang học" : "dạy thử"} · <span className="font-mono">{fmtDate(c.cancelledAt)}</span></span>;
}

/** Danh sách lớp cho nhân viên hỗ trợ / admin theo submenu: "trial" | "active" | "cancelled". */
export default function StaffClassList({ section }) {
  const { token, session } = useAuth();
  const currentToken = token || session?.token;
  const toast = useToast();
  const meta = SECTIONS[section];

  const [filter, setFilter] = useState("");
  const [keyword, setKeyword] = useState("");
  const q = useDebounced(keyword.trim());
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [failMode, setFailMode] = useState(null);

  useEffect(() => setPage(1), [filter, q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, counter] = await Promise.all([
        apiGetStaffClasses({ status: meta.status, state: filter, q, page: page - 1, size: PAGE_SIZE, token: currentToken }),
        apiGetStaffClassCounts(currentToken),
      ]);
      setData({ items: list?.items || [], totalPages: list?.totalPages || 0, totalItems: list?.totalItems || 0 });
      setCounts(counter || {});
      return list?.items || [];
    } catch (err) {
      setError(err.message || "Không thể tải danh sách lớp học.");
      return [];
    } finally {
      setLoading(false);
    }
  }, [currentToken, meta.status, filter, q, page]);

  useEffect(() => {
    load();
  }, [load]);

  /** Sau một thao tác: tải lại, cập nhật badge menu và làm mới lớp đang mở (nếu còn trong trang). */
  const refresh = useCallback(async (message) => {
    if (message) toast.success(message);
    window.dispatchEvent(new Event("trial-tasks-updated"));
    const items = await load();
    setSelected((cur) => (cur ? items.find((i) => i.classId === cur.classId) || null : null));
  }, [load, toast]);

  const onFailDone = (message) => {
    setFailMode(null);
    refresh(message);
  };

  const n = meta.columns.length;

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
          {meta.filters && (
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label={meta.filterLabel}
              className={selectClass}
            >
              <option value="">{meta.filterLabel} ({counts[meta.totalKey] ?? 0})</option>
              {meta.filters.map((f) => (
                <option key={f.value} value={f.value}>{f.label} ({counts[f.countKey] ?? 0})</option>
              ))}
            </select>
          )}
          <SearchBox value={keyword} onChange={setKeyword} placeholder="Tìm tên lớp, học viên, gia sư" />
        </div>

        {error && (
          <div className="flex items-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {loading && !data.items.length ? (
          <TableSkeleton />
        ) : !data.items.length ? (
          <EmptyState
            text={q || filter ? "Không có lớp phù hợp" : meta.empty}
            hint={q || filter ? "Thử đổi từ khóa hoặc trạng thái." : ""}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                  <tr>
                    {meta.columns.map((col, i) => (
                      <th key={i} className={`whitespace-nowrap px-4 py-2.5 ${i === n - 1 ? "text-right" : ""}`}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {data.items.map((c) => (
                    <tr
                      key={c.classId}
                      onClick={() => setSelected(c)}
                      className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      {cellsOf(section, c, setSelected).map((cell, i) => (
                        <td
                          key={i}
                          onClick={i === n - 1 ? (e) => e.stopPropagation() : undefined}
                          className={`px-4 py-3 align-middle text-slate-700 dark:text-slate-300 ${i === n - 1 ? "text-right" : ""} ${i === 0 ? "max-w-[320px]" : ""}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-200 lg:hidden dark:divide-slate-800">
              {data.items.map((c) => (
                <button
                  key={c.classId}
                  type="button"
                  onClick={() => setSelected(c)}
                  className="block w-full cursor-pointer space-y-1.5 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:scale-[0.99] dark:hover:bg-slate-800/40"
                >
                  <ClassName c={c} />
                  <p className="text-xs text-slate-500 dark:text-slate-400">Gia sư: {c.tutorName || "—"}</p>
                  {mobileLine(section, c)}
                </button>
              ))}
            </div>
          </>
        )}

        <PagerRow page={page} size={PAGE_SIZE} total={data.totalItems}>
          <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
        </PagerRow>
      </section>

      <ClassDrawer
        item={selected}
        token={currentToken}
        onClose={() => setSelected(null)}
        onChanged={() => refresh("Đã cập nhật lớp học")}
        onFailAction={setFailMode}
      />
      <TrialFailModal
        mode={failMode}
        item={selected}
        token={currentToken}
        onClose={() => setFailMode(null)}
        onDone={onFailDone}
      />
    </div>
  );
}
