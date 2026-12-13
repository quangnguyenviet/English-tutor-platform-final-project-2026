import { useCallback, useEffect, useState } from "react";
import { Check, ChevronRight, Loader2, Pause } from "lucide-react";
import Avatar from "../../../components/ui/Avatar";
import Button from "../../../components/ui/Button";
import Pagination from "../../../components/ui/Pagination";
import { useToast } from "../../../components/ui/ToastProvider";
import { apiApproveTutor, apiGetTutors, apiRejectTutor, apiUpdateTutorStatus } from "../../../lib/tutorApi";
import RejectTutorModal from "./RejectTutorModal";
import TutorDrawer from "./TutorDrawer";
import { EDUCATION_LABEL, PAGE_SIZE, TUTOR_STATUS, initialsOf, reportResult, runEach, selectClass, useDebounced } from "./utils";
import { BulkBar, EmptyState, PagerRow, SearchBox, StatusBadge, TableSkeleton } from "./shared";

/** Bộ lọc trạng thái gia sư: "Tất cả" = mọi hồ sơ đã gửi (SUBMITTED), "Đã duyệt" = ACTIVE + INACTIVE. */
const STATUS_GROUPS = [
  { group: null, options: [["SUBMITTED", "Tất cả trạng thái"]] },
  { group: "Hồ sơ", options: [["PENDING", "Chờ duyệt"], ["APPROVED", "Đã duyệt"], ["REJECTED", "Từ chối"]] },
  { group: "Hoạt động (đã duyệt)", options: [["ACTIVE", "Đang hoạt động"], ["INACTIVE", "Ngưng hoạt động"]] },
];

export default function TutorPanel({ token, counts, refreshCounts, filtersRef }) {
  const toast = useToast();
  const [status, setStatus] = useState("SUBMITTED");
  const [query, setQuery] = useState("");
  const keyword = useDebounced(query);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(() => new Map());
  const [openTutor, setOpenTutor] = useState(null);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [rejectTargets, setRejectTargets] = useState(null);

  // Cho trang cha biết bộ lọc hiện tại để xuất CSV.
  useEffect(() => {
    if (filtersRef) filtersRef.current = { status, keyword };
  }, [filtersRef, status, keyword]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGetTutors({ status, keyword, page: page - 1, size: PAGE_SIZE }, token);
      setData({ items: res.items || [], totalItems: res.totalItems || 0, totalPages: res.totalPages || 0 });
    } catch (e) {
      toast.error(e.message || "Tải danh sách gia sư thất bại");
    } finally {
      setLoading(false);
    }
    // toast ổn định theo provider, không cần vào deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, keyword, page, token]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
    setSelected(new Map());
  }, [status, keyword]);

  const afterChange = async (changedIds, newStatus) => {
    setSelected(new Map());
    if (openTutor && changedIds.includes(openTutor.tutorId) && newStatus) {
      setOpenTutor((t) => ({ ...t, profileStatus: newStatus }));
    }
    await Promise.all([load(), refreshCounts()]);
  };

  const withBusy = async (items, work) => {
    const ids = items.map((t) => t.tutorId);
    setBusyIds((s) => new Set([...s, ...ids]));
    try {
      return await work();
    } finally {
      setBusyIds((s) => new Set([...s].filter((id) => !ids.includes(id))));
    }
  };

  const report = (res, doneText) => reportResult(toast, res, doneText);

  const approve = (items) =>
    withBusy(items, async () => {
      const res = await runEach(items, (t) => apiApproveTutor(t.tutorId, token));
      report(res, (n) => `Đã duyệt ${n} hồ sơ gia sư`);
      await afterChange(items.map((t) => t.tutorId), "ACTIVE");
    });

  const reject = async (reason) => {
    const items = rejectTargets;
    await withBusy(items, async () => {
      const res = await runEach(items, (t) => apiRejectTutor(t.tutorId, reason, token));
      report(res, (n) => `Đã từ chối ${n} hồ sơ và gửi lý do cho gia sư`);
      setRejectTargets(null);
      await afterChange(items.map((t) => t.tutorId), "REJECTED");
    });
  };

  const setActive = (items, target) =>
    withBusy(items, async () => {
      const res = await runEach(items, (t) =>
        apiUpdateTutorStatus(t.tutorId, { status: target, note: "Nhân viên hỗ trợ điều chỉnh" }, token)
      );
      report(res, (n) => (target === "ACTIVE" ? `Đã kích hoạt lại ${n} gia sư` : `Đã ngưng hoạt động ${n} gia sư`));
      await afterChange(items.map((t) => t.tutorId), target);
    });

  const toggle = (t) => setActive([t], t.profileStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE");

  const toggleSelect = (t) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(t.tutorId)) next.delete(t.tutorId);
      else next.set(t.tutorId, t);
      return next;
    });
  const allSelected = data.items.length > 0 && data.items.every((t) => selected.has(t.tutorId));
  const toggleAll = () =>
    setSelected(allSelected ? new Map() : new Map(data.items.map((t) => [t.tutorId, t])));

  const selectedItems = [...selected.values()];
  const pendingSel = selectedItems.filter((t) => t.profileStatus === "PENDING");
  const activeSel = selectedItems.filter((t) => t.profileStatus === "ACTIVE");
  const countOf = (key) => counts?.[key] ?? 0;

  const quickActions = (t) => {
    const busy = busyIds.has(t.tutorId);
    if (t.profileStatus === "PENDING") {
      return (
        <>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => approve([t])}
            className="cursor-pointer !border-emerald-200 !bg-emerald-50 !text-emerald-700 dark:!border-emerald-800/40 dark:!bg-emerald-950/40 dark:!text-emerald-400">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Duyệt
          </Button>
          <Button size="sm" variant="outline" disabled={busy} className="cursor-pointer" onClick={() => setRejectTargets([t])}>
            Từ chối
          </Button>
        </>
      );
    }
    return (
      <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => setOpenTutor(t)}>
        Chi tiết <ChevronRight size={14} />
      </Button>
    );
  };

  const specialtiesCell = (t) => {
    const list = t.specialties || [];
    if (!list.length) return <span className="text-slate-400">—</span>;
    return (
      <span className="flex items-center gap-1.5">
        <span className="whitespace-nowrap rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{list[0]}</span>
        {list.length > 1 && (
          <span title={list.slice(1).join(", ")} className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            +{list.length - 1}
          </span>
        )}
      </span>
    );
  };

  const eduLine = (t) =>
    [EDUCATION_LABEL[t.educationStatus] || t.educationStatus, t.experienceYears != null ? `${t.experienceYears} năm KN` : null]
      .filter(Boolean)
      .join(" · ");

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <select aria-label="Lọc theo trạng thái" value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
          {STATUS_GROUPS.map(({ group, options }) => {
            const opts = options.map(([v, l]) => (
              <option key={v} value={v}>
                {l} ({countOf(v)})
              </option>
            ));
            return group ? <optgroup key={group} label={group}>{opts}</optgroup> : opts;
          })}
        </select>
        <SearchBox value={query} onChange={setQuery} placeholder="Tìm theo tên, số điện thoại, trường..." />
      </div>

      <BulkBar count={selected.size} onClear={() => setSelected(new Map())}>
        {pendingSel.length > 0 && (
          <>
            <Button size="sm" className="cursor-pointer" onClick={() => approve(pendingSel)}>
              <Check size={14} /> Duyệt {pendingSel.length} hồ sơ
            </Button>
            <Button size="sm" variant="outline" className="cursor-pointer bg-white dark:bg-slate-900" onClick={() => setRejectTargets(pendingSel)}>
              Từ chối
            </Button>
          </>
        )}
        {activeSel.length > 0 && (
          <Button size="sm" variant="outline" className="cursor-pointer bg-white dark:bg-slate-900" onClick={() => setActive(activeSel, "INACTIVE")}>
            <Pause size={14} /> Ngưng hoạt động {activeSel.length}
          </Button>
        )}
      </BulkBar>

      {loading && !data.items.length ? (
        <TableSkeleton />
      ) : !data.items.length ? (
        <EmptyState />
      ) : (
        <>
          {/* Bảng — màn hình rộng */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                  <th className="w-10 px-3 py-2.5">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Chọn tất cả" className="h-4 w-4 cursor-pointer accent-blue-600" />
                  </th>
                  <th className="px-3 py-2.5">Gia sư</th>
                  <th className="px-3 py-2.5">Học vấn</th>
                  <th className="px-3 py-2.5">Chuyên môn</th>
                  <th className="whitespace-nowrap px-3 py-2.5">Lớp đang dạy</th>
                  <th className="px-3 py-2.5">Trạng thái</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className={loading ? "opacity-60" : ""}>
                {data.items.map((t) => (
                  <tr
                    key={t.tutorId}
                    onClick={() => setOpenTutor(t)}
                    className={`cursor-pointer border-b border-slate-200 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40 ${
                      selected.has(t.tutorId) ? "bg-blue-50/60 dark:bg-blue-950/20" : ""
                    }`}
                  >
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.has(t.tutorId)} onChange={() => toggleSelect(t)} aria-label={`Chọn ${t.fullName}`} className="h-4 w-4 cursor-pointer accent-blue-600" />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={t.avatarUrl} initials={initialsOf(t.fullName)} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 dark:text-white">{t.fullName}</p>
                          <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">{t.phone || t.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[220px] px-3 py-3">
                      <p className="truncate font-medium text-slate-900 dark:text-white">{t.university || "—"}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{eduLine(t)}</p>
                    </td>
                    <td className="px-3 py-3">{specialtiesCell(t)}</td>
                    <td className="px-3 py-3 font-mono text-slate-700 dark:text-slate-300">{t.activeClassCount || <span className="text-slate-400">—</span>}</td>
                    <td className="px-3 py-3">
                      <StatusBadge meta={TUTOR_STATUS[t.profileStatus]} />
                    </td>
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1.5 whitespace-nowrap">{quickActions(t)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Thẻ — màn hình hẹp */}
          <div className="divide-y divide-slate-200 lg:hidden dark:divide-slate-800">
            {data.items.map((t) => (
              <div key={t.tutorId} onClick={() => setOpenTutor(t)} className="grid cursor-pointer grid-cols-[minmax(0,1fr)] gap-2.5 p-3.5">
                <div className="flex items-center gap-2.5">
                  <Avatar src={t.avatarUrl} initials={initialsOf(t.fullName)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{t.fullName}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{[eduLine(t), t.university].filter(Boolean).join(" · ")}</p>
                  </div>
                  <StatusBadge meta={TUTOR_STATUS[t.profileStatus]} />
                </div>
                <div>{specialtiesCell(t)}</div>
                <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>{quickActions(t)}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <PagerRow page={page} size={PAGE_SIZE} total={data.totalItems}>
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
      </PagerRow>

      <TutorDrawer
        tutor={openTutor}
        token={token}
        busy={openTutor ? busyIds.has(openTutor.tutorId) : false}
        onClose={() => setOpenTutor(null)}
        onApprove={(t) => approve([t])}
        onReject={(t) => setRejectTargets([t])}
        onToggle={toggle}
      />
      <RejectTutorModal
        open={!!rejectTargets}
        names={(rejectTargets || []).map((t) => t.fullName)}
        onCancel={() => setRejectTargets(null)}
        onConfirm={reject}
      />
    </section>
  );
}
