import { Link } from "react-router-dom";
import { GraduationCap, Home, Wifi } from "lucide-react";

function ModeChip({ mode }) {
  const isOnline = mode === "Online";
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/40 dark:text-blue-400">
      {isOnline ? <Wifi className="h-3 w-3" /> : <Home className="h-3 w-3" />}
      {isOnline ? "Online" : "Tại nhà"}
    </span>
  );
}

export function ClassRequestCard({ listing, index = 0, onViewDetail }) {
  const formattedFee = listing.feePerSession
    ? `${new Intl.NumberFormat("vi-VN").format(listing.feePerSession)} đ/buổi`
    : "Thỏa thuận";

  const rows = [
    ["Hình thức", <ModeChip key="mode" mode={listing.teachingMode} />],
    ["Địa chỉ", listing.address],
    ["Học phí", <b key="fee" className="text-primary">{formattedFee}</b>],
    ["Yêu cầu gia sư", listing.teacherRequirement],
  ];

  return (
    <div
      className="stagger-item flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-blue-300 dark:hover:border-blue-800"
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      <div className="flex items-center justify-between border-b border-border pb-3 text-xs text-muted-foreground">
        <span>Mã lớp: <b className="text-primary">{listing.code}</b></span>
        <span>{listing.postedDate}</span>
      </div>

      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary dark:bg-blue-950/40">
          <GraduationCap size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Yêu cầu môn</p>
          <p className="text-[15px] font-semibold leading-snug text-foreground">{listing.subject}</p>
        </div>
      </div>

      <dl className="space-y-2.5 text-[13px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="min-w-0 text-right text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      <Link to={`/classes/${listing.id}`} onClick={onViewDetail}
        className="mt-auto flex w-full cursor-pointer items-center justify-center rounded-[10px] border border-border bg-card px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.98]">
        Xem chi tiết
      </Link>
    </div>
  );
}

export default ClassRequestCard;
