import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  FlaskConical,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import StatCard from "../../components/ui/StatCard";
import TrialReportReview from "../../components/payment/TrialReportReview";
import { apiGetStaffClassCounts, apiGetStaffClasses } from "../../lib/staffClassApi";
import { TEACHING_MODE_LABELS } from "../../lib/classroomApi";

const PAGE_SIZE = 20;

const fmtDate = (value) => (value ? new Date(value).toLocaleDateString("vi-VN") : "—");
const fmtTime = (value) => (value ? String(value).slice(0, 5) : "");
const fmtMoney = (value) => (value == null ? "—" : `${Number(value).toLocaleString("vi-VN")} đ/buổi`);
const modeLabel = (mode) => TEACHING_MODE_LABELS[mode] || mode || "—";
const trialSlot = (item) =>
  item.trialDate
    ? `${fmtDate(item.trialDate)} · ${fmtTime(item.trialStartTime)}–${fmtTime(item.trialEndTime)}`
    : "Chưa đặt lịch";

/** Báo cáo thành công của lớp thu học phí đi qua: chờ phản hồi → chờ phụ huynh đóng → đã đóng. */
const needsReview = (item) => item.trialReportOutcome === "SUCCESS" && Boolean(item.tuitionStatus);

function reportState(item) {
  if (needsReview(item)) {
    if (item.tuitionStatus === "AWAITING_APPROVAL") return { label: "Chờ phản hồi", tone: "amber" };
    if (item.tuitionStatus === "PAID") return { label: "Phụ huynh đã đóng", tone: "emerald" };
    return { label: "Chờ phụ huynh đóng", tone: "blue" };
  }
  return item.hasTrialReport ? { label: "Đã báo cáo", tone: "emerald" } : { label: "Chưa báo cáo", tone: "slate" };
}

const MODES = {
  TRIAL: {
    statLabel: "Lớp đang dạy thử",
    emptyText: "Hiện chưa có lớp nào đang dạy thử.",
    columns: ["Lớp / học viên", "Gia sư", "Hình thức", "Ca dạy thử", "Báo cáo", ""],
  },
  ACTIVE: {
    statLabel: "Lớp học chính thức",
    emptyText: "Hiện chưa có lớp học chính thức nào.",
    columns: ["Lớp / học viên", "Gia sư", "Hình thức", "Lịch học hàng tuần", "Học phí", ""],
  },
};

function Row({ item, mode, onView }) {
  return (
    <tr className="hover:bg-muted/20">
      <td className="px-4 py-3">
        <p className="font-medium text-foreground">{item.className || "—"}</p>
        <p className="text-xs text-muted-foreground">{item.studentName || "—"}</p>
      </td>
      <td className="px-4 py-3 text-muted-foreground">{item.tutorName || "—"}</td>
      <td className="px-4 py-3">
        <Badge tone="slate">{modeLabel(item.teachingMode)}</Badge>
      </td>
      {mode === "TRIAL" ? (
        <>
          <td className="px-4 py-3 text-muted-foreground">{trialSlot(item)}</td>
          <td className="px-4 py-3">
            <Badge tone={reportState(item).tone}>{reportState(item).label}</Badge>
          </td>
        </>
      ) : (
        <>
          <td className="px-4 py-3 text-muted-foreground">{item.scheduleSummary || "Chưa có lịch"}</td>
          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{fmtMoney(item.pricePerSession)}</td>
        </>
      )}
      <td className="px-4 py-3 text-right">
        <Button size="sm" variant="outline" onClick={() => onView(item)}>
          <Eye size={15} /> {mode === "TRIAL" && needsReview(item) ? "Phản hồi" : "Xem"}
        </Button>
      </td>
    </tr>
  );
}

function DetailModal({ item, mode, token, onClose, onChanged }) {
  const fields = [
    ["Học viên", item.studentName],
    ["Gia sư", item.tutorName],
    ["Hình thức học", modeLabel(item.teachingMode)],
    ["Học phí", fmtMoney(item.pricePerSession)],
    ["Ngày tạo lớp", fmtDate(item.createdAt)],
    mode === "TRIAL"
      ? ["Ca dạy thử", trialSlot(item)]
      : ["Bắt đầu chính thức", fmtDate(item.activeFrom)],
    mode === "TRIAL"
      ? ["Báo cáo dạy thử", item.trialReportOutcome === "SUCCESS" ? "Gia sư báo thành công" : "Chưa có báo cáo"]
      : ["Lịch học hàng tuần", item.scheduleSummary || "Chưa có lịch"],
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <Card className="max-h-[90dvh] w-full max-w-lg overflow-y-auto p-6" onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Mã lớp #{item.classId}
            </p>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{item.className}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>
        <dl className="space-y-3 text-sm">
          {fields.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
              <dd className="text-right font-medium text-slate-900 dark:text-white">{value || "—"}</dd>
            </div>
          ))}
        </dl>
        {mode === "TRIAL" && needsReview(item) && (
          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            <TrialReportReview item={item} token={token} onDone={onChanged} />
          </div>
        )}
      </Card>
    </div>
  );
}

/** Danh sách lớp cho admin/lễ tân; mode = "TRIAL" (đang dạy thử) hoặc "ACTIVE" (chính thức). */
export default function StaffClassList({ mode }) {
  const { token, session } = useAuth();
  const currentToken = token || session?.token;
  const meta = MODES[mode];
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(0);
      setSearch(keyword.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [keyword]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, counter] = await Promise.all([
        apiGetStaffClasses({ status: mode, q: search, page, size: PAGE_SIZE, token: currentToken }),
        apiGetStaffClassCounts(currentToken),
      ]);
      setItems(list?.items || []);
      setTotalPages(list?.totalPages || 0);
      setCounts(counter || {});
    } catch (err) {
      setError(err.message || "Không thể tải danh sách lớp học.");
    } finally {
      setLoading(false);
    }
  }, [currentToken, mode, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const statIcon = mode === "TRIAL" ? FlaskConical : CheckCircle2;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label={meta.statLabel}
          value={counts[mode] ?? 0}
          icon={statIcon}
          tone={mode === "TRIAL" ? "violet" : "emerald"}
        />
      </div>

      <Card className="p-4">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm theo tên lớp, học viên hoặc gia sư"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-400 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </Card>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                {meta.columns.map((col, index) => (
                  <th key={index} className="px-4 py-3">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index}>
                    <td colSpan={meta.columns.length} className="px-4 py-3">
                      <div className="h-9 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={meta.columns.length} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40">
                      {mode === "TRIAL" ? (
                        <CalendarClock size={18} className="text-blue-600 dark:text-blue-400" />
                      ) : (
                        <FileText size={18} className="text-blue-600 dark:text-blue-400" />
                      )}
                    </div>
                    {search ? "Không tìm thấy lớp phù hợp." : meta.emptyText}
                  </td>
                </tr>
              ) : (
                items.map((item) => <Row key={item.classId} item={item} mode={mode} onView={setSelected} />)
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-muted-foreground">
          <span>
            Trang {totalPages ? page + 1 : 0} / {totalPages || 0}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 0 || loading} onClick={() => setPage((v) => v - 1)}>
              <ChevronLeft size={15} />
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => setPage((v) => v + 1)}
            >
              <ChevronRight size={15} />
            </Button>
          </div>
        </div>
      </Card>

      {selected && (
        <DetailModal
          item={selected}
          mode={mode}
          token={currentToken}
          // Đóng hộp thoại thì tải lại, vì duyệt thu học phí đổi trạng thái của dòng.
          onClose={() => { setSelected(null); if (mode === "TRIAL") load(); }}
          onChanged={() => { setSelected(null); load(); }}
        />
      )}
    </div>
  );
}
