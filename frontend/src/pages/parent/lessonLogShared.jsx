import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import Card from "../../components/ui/Card";
import { useAuth } from "../../context/AuthContext";
import { apiGetChildrenProgress } from "../../lib/messagingApi";
import { classOptions, filterByClass } from "../../lib/parentProgressModel";

export const formatDate = (iso) => iso.slice(0, 10).split("-").reverse().join("/");
export const formatTimeRange = (s) => `${s.startTime.slice(0, 5)} – ${s.endTime.slice(0, 5)}`;

/** Tiến độ các con; con và lớp đang lọc giữ trong địa chỉ (?con=&lop=) để chuyển trang không mất lựa chọn. */
export function useChildProgress() {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const [params, setParams] = useSearchParams();
  const [children, setChildren] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiGetChildrenProgress(authToken)
      .then((data) => { if (active) { setChildren(data || []); setError(""); } })
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [authToken]);

  const child = children?.find((c) => String(c.id) === params.get("con")) || children?.[0];
  const classes = child ? classOptions(child) : [];
  const classId = classes.some((c) => c.value === params.get("lop")) ? params.get("lop") : "";
  const setFilter = (key, value) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value) next.set(key, value); else next.delete(key);
    if (key === "con") next.delete("lop");
    return next;
  }, { replace: true });
  const query = params.toString() ? `?${params}` : "";

  return { children, error, child, classes, classId, setFilter, query, data: child && filterByClass(child, classId) };
}

function SelectFilter({ label, value, onChange, options }) {
  return (
    <label className="flex items-center gap-2.5 text-sm text-muted-foreground">
      {label}
      <span className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)}
          className="max-w-[60vw] cursor-pointer appearance-none truncate rounded-xl border border-border bg-card py-2 pl-3.5 pr-9 text-sm font-medium text-foreground">
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      </span>
    </label>
  );
}

export function ProgressFilters({ children, child, classes, classId, setFilter }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-3">
      <SelectFilter label="Con" value={String(child.id)} onChange={(v) => setFilter("con", v)}
        options={children.map((c) => ({ value: String(c.id), label: c.grade ? `${c.fullName} · ${c.grade}` : c.fullName }))} />
      <SelectFilter label="Lớp học" value={classId} onChange={(v) => setFilter("lop", v)}
        options={[{ value: "", label: "Tất cả lớp" }, ...classes]} />
    </div>
  );
}

/** Trạng thái đang tải, lỗi hoặc chưa có hồ sơ con; trả null khi đã có dữ liệu. */
export function ProgressState({ list, error }) {
  if (error) return <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>;
  if (list === null) return <div className="h-40 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />;
  if (!list.length) return <p className="text-sm text-muted-foreground">Chưa có hồ sơ học viên nào gắn với tài khoản của bạn.</p>;
  return null;
}

export function Stat({ label, value }) {
  return (
    <Card className="px-5 py-4">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-3xl font-semibold leading-tight text-foreground">{value}</p>
    </Card>
  );
}

function Section({ label, children }) {
  return (
    <div className="border-t border-border py-3.5 first:border-t-0 sm:pl-[86px]">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground">{children}</div>
    </div>
  );
}

/** Một buổi học trong nhật ký: bấm để mở nội dung đã học và bài tập về nhà. */
export function SessionItem({ session, open = false }) {
  return (
    <li>
      <details open={open} className="group overflow-hidden rounded-2xl border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <div className="w-[82px] shrink-0">
            <p className="text-sm font-semibold text-foreground">Buổi {session.number}</p>
            <p className="font-mono text-xs text-muted-foreground">{formatDate(session.date)}</p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{session.className || `Lớp #${session.classId}`}</p>
            <p className="truncate text-xs text-muted-foreground">{formatTimeRange(session)} · {session.tutorName}</p>
          </div>
          <span aria-hidden="true" className="text-lg text-muted-foreground group-open:hidden">+</span>
          <span aria-hidden="true" className="hidden text-lg text-muted-foreground group-open:inline">–</span>
        </summary>
        <div className="px-5 pb-1">
          <Section label="Nội dung đã học">{session.knowledge || <span className="text-muted-foreground">Gia sư chưa ghi nội dung.</span>}</Section>
          <Section label="Bài tập về nhà">{session.homework || <span className="text-muted-foreground">Không có bài tập.</span>}</Section>
        </div>
      </details>
    </li>
  );
}
