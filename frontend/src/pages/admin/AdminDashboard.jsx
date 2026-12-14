import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, RefreshCw } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { apiGetClassRequests, apiGetInboxSummary } from "../../lib/staffClassRequestApi";
import { apiGetStaffClassCounts } from "../../lib/staffClassApi";
import { apiGetStaffStudents } from "../../lib/staffStudentApi";
import { apiGetTutorCounts, apiGetTutors } from "../../lib/tutorApi";
import { apiGetComplaintCounts, apiGetRefundCounts } from "../../lib/complaintApi";
import { apiGetPayouts, apiSearchPayments } from "../../lib/paymentApi";
import { formatVnd, PAYMENT_STATUS } from "../../lib/paymentModel";

const RECENT = 5;

/** Mỗi nguồn tải độc lập: nguồn lỗi trả về undefined để hiển thị "—" thay vì số 0 sai. */
async function loadDashboard(token) {
  const sources = {
    inbox: apiGetInboxSummary(token),
    requests: apiGetClassRequests({ view: "all", status: "NEW", size: RECENT, token }),
    tutorCounts: apiGetTutorCounts(token),
    pendingTutors: apiGetTutors({ status: "PENDING", size: RECENT }, token),
    students: apiGetStaffStudents({ size: 1 }, token),
    classes: apiGetStaffClassCounts(token),
    complaints: apiGetComplaintCounts(),
    refunds: apiGetRefundCounts(),
    submitted: apiSearchPayments({ status: PAYMENT_STATUS.SUBMITTED, size: 1 }),
    overdue: apiSearchPayments({ overdue: true, size: 1 }),
    payouts: apiGetPayouts("PENDING"),
  };
  const results = await Promise.allSettled(Object.values(sources));
  const data = {};
  Object.keys(sources).forEach((key, i) => {
    data[key] = results[i].status === "fulfilled" ? results[i].value : undefined;
  });
  return { data, failed: results.some((r) => r.status === "rejected") };
}

const num = (v) => (v === undefined || v === null ? "—" : Number(v).toLocaleString("vi-VN"));
const headingClass = "text-base font-semibold text-slate-900 dark:text-white";
const mutedClass = "text-xs text-slate-500 dark:text-slate-400";
const rowClass =
  "flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60";

function ListCard({ title, to, items, emptyText, renderItem }) {
  return (
    <Card padded={false} className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <h2 className={headingClass}>{title}</h2>
        <Link to={to} className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
          Xem tất cả
        </Link>
      </div>
      {!items?.length ? (
        <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {items ? emptyText : "Không tải được dữ liệu."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">{items.map(renderItem)}</ul>
      )}
    </Card>
  );
}

function Row({ to, title, subtitle }) {
  return (
    <li>
      <Link to={to} className={rowClass}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{title}</span>
          <span className={`block truncate ${mutedClass}`}>{subtitle}</span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-slate-400" />
      </Link>
    </li>
  );
}

export default function AdminDashboard() {
  const { token } = useAuth();
  const [state, setState] = useState({ data: null, failed: false });
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => loadDashboard(token).then((next) => {
    setState(next);
    setLoading(false);
  }), [token]);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = () => {
    setLoading(true);
    load();
  };

  const { data, failed } = state;

  if (!data) {
    return (
      <div className="space-y-6" aria-busy="true">
        <PageHeader title="Tổng quan" className="!mb-0" />
        <div className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-80 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  const payoutTotal = data.payouts?.reduce((sum, p) => sum + Number(p.payable || 0), 0);

  const overview = [
    { label: "Gia sư đang hoạt động", value: data.tutorCounts?.ACTIVE, to: "/admin/people" },
    { label: "Học sinh", value: data.students?.totalItems, to: "/admin/people?tab=student" },
    { label: "Lớp chính thức", value: data.classes?.ACTIVE, to: "/admin/class-management/active" },
    { label: "Lớp dạy thử", value: data.classes?.TRIAL, to: "/admin/class-management/trial" },
  ];

  const trialTasks = data.classes
    ? Number(data.classes.TRIAL_AWAITING || 0) + Number(data.classes.TRIAL_LATE || 0)
    : undefined;

  const todos = [
    { label: "Đơn lớp cần gia sư chờ xử lý", value: data.inbox?.counts?.["all:NEW"], to: "/admin/class-requests?view=all" },
    { label: "Gia sư chờ duyệt hồ sơ", value: data.tutorCounts?.PENDING, to: "/admin/people" },
    { label: "Lớp dạy thử chờ xác nhận hoặc báo cáo muộn", value: trialTasks, to: "/admin/class-management/trial" },
    { label: "Khiếu nại chờ xử lý", value: data.complaints && (data.complaints.PENDING || 0), to: "/admin/complaints" },
    { label: "Khoản phí chờ xác nhận", value: data.submitted?.totalItems, to: "/admin/payments" },
    { label: "Khoản phí quá hạn", value: data.overdue?.totalItems, to: "/admin/fees" },
    {
      label: "Khoản chờ chi cho gia sư",
      value: data.payouts?.length,
      note: payoutTotal > 0 ? formatVnd(payoutTotal) : undefined,
      to: "/admin/payouts",
    },
    { label: "Yêu cầu hoàn tiền chờ xử lý", value: data.refunds && (data.refunds.PENDING || 0), to: "/admin/refunds" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan"
        className="!mb-0"
        actions={
          <Button size="sm" variant="outline" className="cursor-pointer" onClick={refresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Tải lại
          </Button>
        }
      />

      {failed && (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          Một số số liệu không tải được, được đánh dấu "—".
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {overview.map((item) => (
          <Link key={item.label} to={item.to} className="cursor-pointer">
            <Card className="h-full transition-colors hover:border-blue-300 dark:hover:border-blue-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">{item.label}</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white">{num(item.value)}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card padded={false} className="overflow-hidden">
        <h2 className={`${headingClass} border-b border-slate-200 px-4 py-3 dark:border-slate-800`}>Việc cần xử lý</h2>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {todos.map((item) => (
            <li key={item.label}>
              <Link to={item.to} className={rowClass}>
                <span className="min-w-0 flex-1 text-sm text-slate-700 dark:text-slate-300">{item.label}</span>
                {item.note && <span className={`font-mono ${mutedClass}`}>{item.note}</span>}
                <span
                  className={`w-12 text-right font-mono text-sm font-semibold ${
                    item.value ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-slate-600"
                  }`}
                >
                  {num(item.value)}
                </span>
                <ChevronRight size={16} className="shrink-0 text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <ListCard
          title="Đơn lớp chờ xử lý"
          to="/admin/class-requests?view=all"
          items={data.requests?.items}
          emptyText="Không có đơn nào đang chờ."
          renderItem={(r) => (
            <Row
              key={r.id}
              to={`/admin/class-requests?requestId=${r.id}`}
              title={[r.requestCode, r.parentName].filter(Boolean).join(" · ")}
              subtitle={[r.studentName, r.grade, r.classRequirement].filter(Boolean).join(" · ")}
            />
          )}
        />
        <ListCard
          title="Gia sư chờ duyệt"
          to="/admin/people"
          items={data.pendingTutors?.items}
          emptyText="Không có hồ sơ nào đang chờ."
          renderItem={(t) => (
            <Row
              key={t.tutorId}
              to="/admin/people"
              title={t.fullName}
              subtitle={[t.university, t.email].filter(Boolean).join(" · ")}
            />
          )}
        />
      </div>
    </div>
  );
}
