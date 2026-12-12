import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Clock, GraduationCap, Send } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { apiGetProposalStats } from "../../lib/proposalStatsApi";

/** Thứ tự xếp chồng cố định; màu đã kiểm tra phân biệt được trên cả hai theme. */
const STATUSES = [
  { key: "accepted", label: "Chấp nhận", color: "#059669" },
  { key: "pending", label: "Đang chờ", color: "#2563eb" },
  { key: "rejected", label: "Từ chối", color: "#e11d48" },
  { key: "expired", label: "Hết hạn", color: "#d97706" },
  { key: "cancelled", label: "Đã hủy", color: "#8b5cf6" },
];

const inputClass =
  "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-950";
const headingClass = "text-base font-semibold text-slate-900 dark:text-white";
const thClass = "px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400";
const tdClass = "px-4 py-2 text-sm text-slate-700 dark:text-slate-300";
const numClass = `${tdClass} text-right font-mono`;

const percent = (v) => (v === null || v === undefined ? "—" : `${v.toLocaleString("vi-VN")}%`);
const hours = (v) => (v === null || v === undefined ? "—" : `${v.toLocaleString("vi-VN")} giờ`);
const monthLabel = (m) => `T${Number(m.slice(5))}/${m.slice(0, 4)}`;

function Empty({ children }) {
  return <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{children}</p>;
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
      <p className="mb-1 font-semibold text-slate-900 dark:text-white">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />
          {p.name}
          <span className="ml-auto pl-4 font-mono">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

function Stats({ data }) {
  if (!data.total) return <Card><Empty>Chưa có đề xuất lớp học nào trong khoảng thời gian này.</Empty></Card>;
  const monthly = data.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }));

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Send} tone="blue" label="Tổng đề xuất" value={data.total} hint={`${data.pending} đang chờ phản hồi`} />
        <StatCard icon={CheckCircle2} tone="emerald" label="Tỷ lệ chấp nhận" value={percent(data.acceptanceRate)}
          hint={`${data.accepted} được chấp nhận, không tính đang chờ và đã hủy`} />
        <StatCard icon={Clock} tone="amber" label="Phản hồi trung bình" value={hours(data.avgResponseHours)}
          hint="Từ lúc gửi đến khi chấp nhận hoặc từ chối" />
        <StatCard icon={GraduationCap} tone="violet" label="Đã tạo lớp" value={data.classesCreated}
          hint={`${data.officialClasses} lớp đã thành chính thức`} />
      </div>

      <Card className="space-y-4 [--chart-surface:#ffffff] dark:[--chart-surface:#0f172a]">
        <h2 className={headingClass}>Đề xuất theo tháng</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} className="stroke-slate-200 dark:stroke-slate-800" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#94a3b8" }} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "#94a3b8", fillOpacity: 0.12 }} />
              <Legend iconType="square" iconSize={8}
                formatter={(value) => <span className="text-xs text-slate-600 dark:text-slate-300">{value}</span>} />
              {STATUSES.map((s) => (
                <Bar key={s.key} dataKey={s.key} name={s.label} stackId="status" fill={s.color}
                  stroke="var(--chart-surface)" strokeWidth={2} maxBarSize={40} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <details>
          <summary className="cursor-pointer text-xs text-slate-500 dark:text-slate-400">Xem dạng bảng</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thClass}>Tháng</th>
                  {STATUSES.map((s) => <th key={s.key} className={`${thClass} text-right`}>{s.label}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthly.map((m) => (
                  <tr key={m.month}>
                    <td className={tdClass}>{m.label}</td>
                    {STATUSES.map((s) => <td key={s.key} className={numClass}>{m[s.key]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card padded={false} className="overflow-hidden lg:col-span-2">
          <h2 className={`${headingClass} p-4`}>Gia sư gửi nhiều đề xuất nhất</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thClass}>Gia sư</th>
                  {["Đề xuất", "Chấp nhận", "Tỷ lệ", "Đã tạo lớp"].map((h) => (
                    <th key={h} className={`${thClass} text-right`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.tutors.map((t) => (
                  <tr key={t.tutorId}>
                    <td className={tdClass}>{t.tutorName}</td>
                    <td className={numClass}>{t.total}</td>
                    <td className={numClass}>{t.accepted}</td>
                    <td className={numClass}>{percent(t.acceptanceRate)}</td>
                    <td className={numClass}>{t.classesCreated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className={headingClass}>Lý do từ chối</h2>
          {data.rejectionReasons.length === 0 ? (
            <Empty>Chưa có lý do từ chối.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.rejectionReasons.map((r) => (
                <li key={r.reason} className="flex items-start justify-between gap-3 py-2 text-sm text-slate-700 dark:text-slate-300">
                  <span className="min-w-0 break-words">{r.reason}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">{r.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function AdminProposalStats() {
  const { token } = useAuth();
  const [range, setRange] = useState({ from: "", to: "" });
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });

  const invalidRange = Boolean(range.from && range.to && range.from > range.to);
  const requestKey = `${range.from}|${range.to}|${reload}`;
  const loading = !invalidRange && result.key !== requestKey;

  useEffect(() => {
    if (invalidRange) return undefined;
    let active = true;
    apiGetProposalStats(range, token)
      .then((data) => active && setResult({ key: requestKey, data, error: null }))
      .catch((err) => active && setResult({ key: requestKey, data: null, error: err.message }));
    return () => {
      active = false;
    };
  }, [range, token, invalidRange, requestKey]);

  const { data, error } = result;

  return (
    <div className="space-y-6">
      <PageHeader
        className="!mb-0"
        title="Thống kê đề xuất lớp học"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              Từ ngày
              <input type="date" className={inputClass} value={range.from} max={range.to || undefined}
                onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              Đến ngày
              <input type="date" className={inputClass} value={range.to} min={range.from || undefined}
                onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
            </label>
            {(range.from || range.to) && (
              <Button size="sm" variant="ghost" className="cursor-pointer" onClick={() => setRange({ from: "", to: "" })}>
                Xóa lọc
              </Button>
            )}
          </div>
        }
      />

      {invalidRange ? (
        <Card><Empty>Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</Empty></Card>
      ) : loading ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      ) : error ? (
        <Card className="space-y-3 text-center">
          <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <Button size="sm" variant="outline" className="cursor-pointer" onClick={() => setReload((n) => n + 1)}>
            Thử lại
          </Button>
        </Card>
      ) : (
        <Stats data={data} />
      )}
    </div>
  );
}
