import { useSearchParams } from "react-router-dom";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import { PARENT_PROGRESS_MOCK } from "../../data/parentProgressMock";

/** Con đang xem, giữ trong địa chỉ (?con=) để chuyển giữa trang Tiến độ và Nhật ký không mất lựa chọn. */
export function useSelectedChild() {
  const [params, setParams] = useSearchParams();
  const children = PARENT_PROGRESS_MOCK;
  const child = children.find((c) => c.id === params.get("con")) || children[0];
  const select = (id) => setParams(id === children[0].id ? {} : { con: id }, { replace: true });
  return { children, child, select, query: child.id === children[0].id ? "" : `?con=${child.id}` };
}

/** Các pill chọn con; chỉ hiện khi có từ 2 con. */
export function ChildPills({ children, child, onSelect }) {
  if (children.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chọn con">
      {children.map((c) => (
        <button key={c.id} type="button" role="tab" aria-selected={c.id === child.id} onClick={() => onSelect(c.id)}
          className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors active:scale-[0.98] ${
            c.id === child.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}>
          {c.name}
        </button>
      ))}
    </div>
  );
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
      <div className="mt-1 text-sm leading-relaxed text-foreground">{children}</div>
    </div>
  );
}

export function TaskList({ tasks, empty = "Không có bài tập." }) {
  if (!tasks.length) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2">
      {tasks.map((task) => (
        <li key={task.text} className="flex items-start gap-3">
          <Badge tone={task.tone} size="xs" bordered className="mt-0.5 min-w-[96px] shrink-0 justify-center whitespace-nowrap">{task.label}</Badge>
          <span>{task.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Một buổi học trong nhật ký: bấm để mở nội dung đã học, lời nhắc của gia sư và bài tập. */
export function SessionItem({ session, open = false }) {
  return (
    <li>
      <details open={open} className="group overflow-hidden rounded-2xl border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <div className="w-[70px] shrink-0">
            <p className="text-sm font-semibold text-foreground">Buổi {session.number}</p>
            <p className="text-xs text-muted-foreground">{session.date}</p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{session.topic}</p>
            <p className="truncate text-xs text-muted-foreground">{session.time} · {session.tutor}</p>
          </div>
          <Badge tone={session.status.tone} bordered>{session.status.label}</Badge>
          <span aria-hidden="true" className="text-lg text-muted-foreground group-open:hidden">+</span>
          <span aria-hidden="true" className="hidden text-lg text-muted-foreground group-open:inline">–</span>
        </summary>
        <div className="px-5 pb-1">
          <Section label="Nội dung đã học">{session.learned || <span className="text-muted-foreground">Buổi này không có nội dung học.</span>}</Section>
          <Section label="Lời nhắc của gia sư">{session.reminder || <span className="text-muted-foreground">Chưa có lời nhắc.</span>}</Section>
          <Section label="Bài tập"><TaskList tasks={session.tasks} /></Section>
        </div>
      </details>
    </li>
  );
}
