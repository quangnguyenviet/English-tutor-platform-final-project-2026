import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, Home, LayoutList, MapPin, Wifi } from "lucide-react";

// Biểu tượng theo hình thức dạy: online = wifi, offline = nhà, còn lại = cả hai.
function ModeIcon({ mode }) {
  if (mode === "online") return <Wifi className="h-3.5 w-3.5 shrink-0" />;
  if (mode === "offline") return <Home className="h-3.5 w-3.5 shrink-0" />;
  return <LayoutList className="h-3.5 w-3.5 shrink-0" />;
}

// Kiểu chung cho các thẻ nhãn nhỏ (chip) trên thẻ gia sư.
const chip = "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold";

/** [A1] Thẻ gia sư trong danh sách khách: ảnh, tên, chuyên môn, khu vực, giá. Nút chính: 'Ghép đôi' (onConnect, do trang cha xử lý) nếu có truyền hàm, không thì liên kết 'Xem hồ sơ' tới trang chi tiết; nút 'Chi tiết' (onViewDetail) là tùy chọn. clickable = cả thẻ bấm được. */
export function TutorCard({ tutor, index = 0, onConnect, onViewDetail, detailBase = "/tutors", clickable = false }) {
  const navigate = useNavigate();
  const detailPath = `${detailBase}/${tutor.id}`;
  // Danh sách chuyên môn hiển thị kèm cấp lớp nếu có
  const specialtiesDisplay = (tutor.specialties && tutor.specialties.length > 0)
    ? tutor.specialties.map((s) => s.gradeLevel ? `${s.specialty} (${s.gradeLevel})` : s.specialty)
    : (tutor.subjects || tutor.specialization || []);
  // Chỉ lấy tối đa 2 điểm nổi bật (chứng chỉ) để thẻ gọn.
  const certificates = (tutor.highlights || []).slice(0, 2);

  return (
    <div
      className={`stagger-item flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-blue-300 dark:hover:border-blue-800 ${clickable ? "cursor-pointer" : ""}`}
      onClick={clickable ? () => navigate(detailPath) : undefined}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      <div className="flex items-start gap-3">
        <Link to={detailPath} aria-label={`Hồ sơ ${tutor.name}`}
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-blue-50 text-base font-bold text-primary dark:bg-blue-950/40">
          {tutor.avatarUrl
            ? <img src={tutor.avatarUrl} alt={`Ảnh đại diện ${tutor.name}`} className="h-full w-full object-cover" />
            : tutor.initials}
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={detailPath} className="block truncate text-base font-semibold leading-tight text-foreground transition-colors hover:text-primary">
            {tutor.name}
          </Link>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <GraduationCap className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{tutor.university}</span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {tutor.gender && <span className={`${chip} border-border bg-muted text-foreground`}>{tutor.gender}</span>}
        {tutor.educationStatusLabel && (
          <span className={`${chip} border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/40 dark:text-blue-400`}>{tutor.educationStatusLabel}</span>
        )}
      </div>

      {tutor.bio && <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">&ldquo;{tutor.bio}&rdquo;</p>}

      {(certificates.length > 0 || specialtiesDisplay.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {certificates.map((hl) => (
            <span key={hl} className={`${chip} max-w-[200px] border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/40 dark:text-blue-400`}>
              <span className="truncate">{hl}</span>
            </span>
          ))}
          {specialtiesDisplay.slice(0, 3).map((tag) => (
            <span key={tag} className={`${chip} border-border font-medium text-foreground`}>{tag}</span>
          ))}
          {specialtiesDisplay.length > 3 && (
            <span className="text-[11px] font-medium text-muted-foreground">+{specialtiesDisplay.length - 3} môn</span>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <ModeIcon mode={tutor.learningMode} />
          <span className="truncate">{tutor.learningModeLabel || tutor.location}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {tutor.district ? `${tutor.district}, ${tutor.province}` : tutor.location}
            {tutor.hometown && !tutor.district && ` (Quê quán: ${tutor.hometown})`}
          </span>
        </span>
      </div>

      {!clickable && (
      <div className="mt-auto flex items-center gap-2 pt-1">
        {onViewDetail && (
          <button type="button" onClick={() => onViewDetail(tutor)}
            className="flex-1 cursor-pointer rounded-[10px] border border-border bg-card px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.98]">
            Chi tiết
          </button>
        )}
        {onConnect ? (
          <button type="button" onClick={() => onConnect(tutor)}
            className="flex-1 cursor-pointer rounded-[10px] bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]">
            Ghép đôi
          </button>
        ) : (
          <Link to={detailPath}
            className="flex-1 cursor-pointer rounded-[10px] bg-primary px-3 py-2.5 text-center text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]">
            Xem hồ sơ
          </Link>
        )}
      </div>
      )}
    </div>
  );
}

export default TutorCard;
