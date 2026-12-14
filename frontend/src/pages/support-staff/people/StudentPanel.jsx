import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Pause, Play } from "lucide-react";
import Avatar from "../../../components/ui/Avatar";
import Button from "../../../components/ui/Button";
import Pagination from "../../../components/ui/Pagination";
import { useToast } from "../../../components/ui/ToastProvider";
import { apiGetStaffStudents, apiUpdateStaffStudentStatus } from "../../../lib/staffStudentApi";
import StudentDrawer from "./StudentDrawer";
import { BulkBar, EmptyState, PagerRow, SearchBox, StatusBadge, TableSkeleton } from "./shared";
import { LEVEL_OPTIONS, PAGE_SIZE, STUDENT_STATUS, initialsOf, reportResult, runEach, selectClass, useDebounced } from "./utils";

const TUTOR_OPTIONS = [
  { value: "", label: "Tất cả học sinh" },
  { value: "true", label: "Đã có gia sư" },
  { value: "false", label: "Chưa có gia sư" },
];

const toHasTutor = (v) => (v === "" ? null : v === "true");

export default function StudentPanel({ token, filtersRef }) {
  const toast = useToast();
  const [level, setLevel] = useState("");
  const [tutorFilter, setTutorFilter] = useState("");
  const [query, setQuery] = useState("");
  const keyword = useDebounced(query);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(() => new Map());
  const [openStudent, setOpenStudent] = useState(null);
  const [busyIds, setBusyIds] = useState(() => new Set());

  useEffect(() => {
    if (filtersRef) filtersRef.current = { level, hasTutor: toHasTutor(tutorFilter), keyword };
  }, [filtersRef, level, tutorFilter, keyword]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGetStaffStudents(
        { keyword, level, hasTutor: toHasTutor(tutorFilter), page: page - 1, size: PAGE_SIZE },
        token
      );
      setData({ items: res.items || [], totalItems: res.totalItems || 0, totalPages: res.totalPages || 0 });
    } catch (e) {
      toast.error(e.message || "Tải danh sách học sinh thất bại");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, level, tutorFilter, page, token]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
    setSelected(new Map());
  }, [keyword, level, tutorFilter]);

  const setStatus = async (items, target) => {
    const ids = items.map((s) => s.id);
    setBusyIds((prev) => new Set([...prev, ...ids]));
    try {
      const res = await runEach(items, (s) => apiUpdateStaffStudentStatus(s.id, target, token));
      reportResult(toast, res, (n) => (target === "ACTIVE" ? `Đã kích hoạt lại ${n} học sinh` : `Đã ngưng hoạt động ${n} học sinh`));
      setSelected(new Map());
      if (openStudent && ids.includes(openStudent.id)) setOpenStudent((s) => ({ ...s, status: target }));
      await load();
    } finally {
      setBusyIds((prev) => new Set([...prev].filter((id) => !ids.includes(id))));
    }
  };

  const toggleSelect = (s) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(s.id)) next.delete(s.id);
      else next.set(s.id, s);
      return next;
    });
  const allSelected = data.items.length > 0 && data.items.every((s) => selected.has(s.id));
  const toggleAll = () => setSelected(allSelected ? new Map() : new Map(data.items.map((s) => [s.id, s])));
  const selectedItems = [...selected.values()];
  const activeSel = selectedItems.filter((s) => s.status === "ACTIVE");
  const inactiveSel = selectedItems.filter((s) => s.status === "INACTIVE");

  const tutorCell = (s) =>
    s.tutorNames ? (
      <span className="block max-w-[180px] truncate font-medium text-slate-900 dark:text-white">{s.tutorNames}</span>
    ) : (
      <StatusBadge meta={{ label: "Chưa có gia sư", tone: "slate" }} />
    );

  const detailBtn = (s) => (
    <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => setOpenStudent(s)}>
      Chi tiết <ChevronRight size={14} />
    </Button>
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <select aria-label="Lọc theo cấp học" value={level} onChange={(e) => setLevel(e.target.value)} className={selectClass}>
          {LEVEL_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select aria-label="Lọc theo gia sư" value={tutorFilter} onChange={(e) => setTutorFilter(e.target.value)} className={selectClass}>
          {TUTOR_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <SearchBox value={query} onChange={setQuery} placeholder="Tìm theo tên học sinh, phụ huynh, số điện thoại..." />
      </div>

      <BulkBar count={selected.size} onClear={() => setSelected(new Map())}>
        {activeSel.length > 0 && (
          <Button size="sm" variant="outline" className="cursor-pointer bg-white dark:bg-slate-900" onClick={() => setStatus(activeSel, "INACTIVE")}>
            <Pause size={14} /> Ngưng hoạt động {activeSel.length}
          </Button>
        )}
        {inactiveSel.length > 0 && (
          <Button size="sm" variant="outline" className="cursor-pointer bg-white dark:bg-slate-900" onClick={() => setStatus(inactiveSel, "ACTIVE")}>
            <Play size={14} /> Kích hoạt lại {inactiveSel.length}
          </Button>
        )}
      </BulkBar>

      {loading && !data.items.length ? (
        <TableSkeleton />
      ) : !data.items.length ? (
        <EmptyState />
      ) : (
        <>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                  <th className="w-10 px-3 py-2.5">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Chọn tất cả" className="h-4 w-4 cursor-pointer accent-blue-600" />
                  </th>
                  <th className="px-3 py-2.5">Học sinh</th>
                  <th className="px-3 py-2.5">Phụ huynh</th>
                  <th className="px-3 py-2.5">Khu vực</th>
                  <th className="px-3 py-2.5">Mục tiêu</th>
                  <th className="whitespace-nowrap px-3 py-2.5">Gia sư phụ trách</th>
                  <th className="px-3 py-2.5">Trạng thái</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className={loading ? "opacity-60" : ""}>
                {data.items.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setOpenStudent(s)}
                    className={`cursor-pointer border-b border-slate-200 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 ${
                      selected.has(s.id) ? "bg-blue-50/60 dark:bg-blue-950/20" : ""
                    }`}
                  >
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggleSelect(s)} aria-label={`Chọn ${s.fullName}`} className="h-4 w-4 cursor-pointer accent-blue-600" />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar initials={initialsOf(s.fullName)} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 dark:text-white">{s.fullName}</p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{s.grade || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="truncate font-medium text-slate-900 dark:text-white">{s.parentName || "—"}</p>
                      <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">{s.parentPhone}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-500 dark:text-slate-400">{s.district || s.province || "—"}</td>
                    <td className="max-w-[200px] px-3 py-3">
                      <p className="truncate text-slate-700 dark:text-slate-300" title={s.learningGoal || ""}>{s.learningGoal || "—"}</p>
                    </td>
                    <td className="px-3 py-3">{tutorCell(s)}</td>
                    <td className="px-3 py-3">
                      <StatusBadge meta={STUDENT_STATUS[s.status]} />
                    </td>
                    <td className="px-3 py-3 text-right" onClick={(e) => e.stopPropagation()}>{detailBtn(s)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 lg:hidden dark:divide-slate-800">
            {data.items.map((s) => (
              <div key={s.id} onClick={() => setOpenStudent(s)} className="grid cursor-pointer grid-cols-[minmax(0,1fr)] gap-2 p-3.5">
                <div className="flex items-center gap-2.5">
                  <Avatar initials={initialsOf(s.fullName)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{s.fullName}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {[s.grade, s.parentName && `PH: ${s.parentName}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <StatusBadge meta={STUDENT_STATUS[s.status]} />
                </div>
                {s.learningGoal && <p className="truncate text-xs text-slate-600 dark:text-slate-300">{s.learningGoal}</p>}
                <div>{tutorCell(s)}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <PagerRow page={page} size={PAGE_SIZE} total={data.totalItems}>
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
      </PagerRow>

      <StudentDrawer
        student={openStudent}
        token={token}
        busy={openStudent ? busyIds.has(openStudent.id) : false}
        onClose={() => setOpenStudent(null)}
        onToggle={(s) => setStatus([s], s.status === "ACTIVE" ? "INACTIVE" : "ACTIVE")}
      />
    </section>
  );
}
