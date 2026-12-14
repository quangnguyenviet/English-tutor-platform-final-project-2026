import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Clock, GraduationCap, Send } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { apiGetContractStats } from "../../lib/contractStatsApi";
import { PERIOD_TYPES, customPeriod, periodOptions, todayIso } from "../../lib/periodRange";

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
/** "yyyy-MM-dd" thành dd/MM, "yyyy-MM" thành Tn/yyyy. */
const bucketLabel = (p) =>
  p.length === 10 ? `${p.slice(8)}/${p.slice(5, 7)}` : `T${Number(p.slice(5))}/${p.slice(0, 4)}`;

/** Lọc ngắn (tối đa khoảng 2 tháng) thì biểu đồ chia theo ngày, còn lại theo tháng. */
function groupByOf(type, from, to) {
  if (type === "day" || type === "week" || type === "month") return "DAY";
  if (type === "range" && from && to && (new Date(to) - new Date(from)) / 86400000 <= 62) return "DAY";
  return "MONTH";
}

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
  if (!data.total) return <Card><Empty>Chưa có hợp đồng nào trong khoảng thời gian này.</Empty></Card>;
  const periods = data.periods.map((p) => ({ ...p, label: bucketLabel(p.period) }));
  const unit = data.periods[0]?.period.length === 10 ? "ngày" : "tháng";

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Send} tone="blue" label="Tổng hợp đồng" value={data.total} hint={`${data.pending} đang chờ phản hồi`} />
        <StatCard icon={CheckCircle2} tone="emerald" label="Tỷ lệ chấp nhận" value={percent(data.acceptanceRate)}
          hint={`${data.accepted} được chấp nhận, không tính đang chờ và đã hủy`} />
        <StatCard icon={Clock} tone="amber" label="Phản hồi trung bình" value={hours(data.avgResponseHours)}
          hint="Từ lúc gửi đến khi chấp nhận hoặc từ chối" />
        <StatCard icon={GraduationCap} tone="violet" label="Đã tạo lớp" value={data.classesCreated}
          hint={`${data.officialClasses} lớp đã thành chính thức`} />
      </div>

      <Card className="space-y-4 [--chart-surface:#ffffff] dark:[--chart-surface:#0f172a]">
        <h2 className={headingClass}>Hợp đồng theo {unit}</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={periods} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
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
                  <th className={thClass}>{unit === "ngày" ? "Ngày" : "Tháng"}</th>
                  {STATUSES.map((s) => <th key={s.key} className={`${thClass} text-right`}>{s.label}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {periods.map((m) => (
                  <tr key={m.period}>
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
          <h2 className={`${headingClass} p-4`}>Gia sư gửi nhiều hợp đồng nhất</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thClass}>Gia sư</th>
                  {["Hợp đồng", "Chấp nhận", "Tỷ lệ", "Đã tạo lớp"].map((h) => (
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

export default function AdminContractStats() {
  const { token } = useAuth();
  const [filter, setFilter] = useState({ type: "all", value: "", day: todayIso(), from: "", to: "" });
  const change = (patch) => setFilter((f) => ({ ...f, ...patch }));
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });

  const { type, day, from: rangeFrom, to: rangeTo } = filter;
  const options = periodOptions(type);
  const period = options.find((o) => o.value === filter.value) ?? options[0] ?? customPeriod(type, day, rangeFrom, rangeTo);
  const from = period?.paidFrom ?? "";
  const to = period?.paidTo ?? "";
  const groupBy = groupByOf(type, from, to);
  const invalidRange = Boolean(from && to && from > to);
  const requestKey = `${from}|${to}|${groupBy}|${reload}`;
  const loading = !invalidRange && result.key !== requestKey;

  useEffect(() => {
    if (invalidRange) return undefined;
    let active = true;
    apiGetContractStats({ from, to, groupBy }, token)
      .then((data) => active && setResult({ key: requestKey, data, error: null }))
      .catch((err) => active && setResult({ key: requestKey, data: null, error: err.message }));
    return () => {
      active = false;
    };
  }, [from, to, groupBy, token, invalidRange, requestKey]);

  const { data, error } = result;

  return (
    <div className="space-y-6">
      <PageHeader
        className="!mb-0"
        title="Thống kê hợp đồng"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Lọc theo" className={`${inputClass} cursor-pointer`} value={type}
              onChange={(e) => change({ type: e.target.value, value: "" })}>
              {PERIOD_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
            {options.length > 0 && (
              <select aria-label="Chọn kỳ" className={`${inputClass} cursor-pointer`} value={period.value}
                onChange={(e) => change({ value: e.target.value })}>
                {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            )}
            {type === "day" && (
              <input type="date" aria-label="Ngày" className={inputClass} value={day}
                onChange={(e) => change({ day: e.target.value })} />
            )}
            {type === "range" && [["from", "Từ ngày"], ["to", "Đến ngày"]].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                {label}
                <input type="date" className={inputClass} value={filter[key]}
                  onChange={(e) => change({ [key]: e.target.value })} />
              </label>
            ))}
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
