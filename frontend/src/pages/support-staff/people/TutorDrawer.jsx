import { useEffect, useState } from "react";
import { BookOpen, Check, ExternalLink, FileText, Loader2, Pause, Play } from "lucide-react";
import Drawer from "../../../components/ui/Drawer";
import Avatar from "../../../components/ui/Avatar";
import Button from "../../../components/ui/Button";
import { CredentialImagePreview } from "../../../components/tutor/TutorDetailSections";
import { apiGetTutorClasses, apiGetTutorDetail } from "../../../lib/tutorApi";
import { EmptyState, InfoList, SectionTitle, StatusBadge } from "./shared";
import { CLASS_STATUS, EDUCATION_LABEL, TUTOR_STATUS, formatDate, initialsOf } from "./utils";

// Ba tab của ngăn chi tiết gia sư: hồ sơ, các lớp đang dạy, lịch sử mốc thời gian.
const TABS = [
  { key: "profile", label: "Hồ sơ" },
  { key: "classes", label: "Lớp đang dạy" },
  { key: "history", label: "Lịch sử" },
];

// Đoán một đường dẫn có phải ảnh không (theo đuôi tệp, bỏ qua query của link ký sẵn) để quyết định xem trước trong khung hay mở tab mới (PDF).
const isImage = (url) => /\.(png|jpe?g|webp|gif)(\?|$)/i.test(url || "");

/** Ngăn chi tiết gia sư. `tutor` là dòng tóm tắt trong danh sách (null = đóng). */
export default function TutorDrawer({ tutor, token, busy, onClose, onApprove, onReject, onToggle }) {
  // detail = hồ sơ đầy đủ; classes = các lớp của gia sư; preview = chứng chỉ đang phóng to; null nghĩa là đang tải.
  const [tab, setTab] = useState("profile");
  const [detail, setDetail] = useState(null);
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);
  const tutorId = tutor?.tutorId;

  // Mỗi khi mở một gia sư khác: về tab Hồ sơ, xóa dữ liệu cũ rồi tải song song hồ sơ chi tiết (GET /tutors/{id}) và danh sách lớp. Cờ alive bỏ qua kết quả của lần mở cũ.
  useEffect(() => {
    if (!tutorId) return undefined;
    let alive = true;
    setTab("profile");
    setDetail(null);
    setClasses(null);
    setError("");
    Promise.all([apiGetTutorDetail(tutorId, token), apiGetTutorClasses(tutorId, token)])
      .then(([d, c]) => {
        if (!alive) return;
        setDetail(d);
        setClasses(c || []);
      })
      .catch((e) => alive && setError(e.message || "Không thể tải hồ sơ gia sư"));
    return () => {
      alive = false;
    };
  }, [tutorId, token]);

  // Trạng thái lấy từ dòng danh sách để cập nhật ngay sau khi duyệt / ngưng.
  const status = tutor?.profileStatus;
  const name = tutor?.fullName || "";

  // Thanh nút dưới theo trạng thái: PENDING có Từ chối/Duyệt hồ sơ, ACTIVE có Ngưng hoạt động, INACTIVE có Kích hoạt lại. Các hàm onApprove/onReject/onToggle do TutorPanel truyền xuống.
  const footer = tutor && (
    <>
      {status === "PENDING" && (
        <>
          <Button variant="outline" className="cursor-pointer" disabled={busy} onClick={() => onReject(tutor)}>
            Từ chối
          </Button>
          <Button className="cursor-pointer" disabled={busy} onClick={() => onApprove(tutor)}>
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            Duyệt hồ sơ
          </Button>
        </>
      )}
      {status === "ACTIVE" && (
        <Button variant="outline" className="cursor-pointer" disabled={busy} onClick={() => onToggle(tutor)}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Pause size={15} />}
          Ngưng hoạt động
        </Button>
      )}
      {status === "INACTIVE" && (
        <Button className="cursor-pointer" disabled={busy} onClick={() => onToggle(tutor)}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
          Kích hoạt lại
        </Button>
      )}
    </>
  );

  return (
    <>
      <Drawer
        open={!!tutor}
        onClose={onClose}
        title={name}
        subtitle={<span className="font-mono">{tutor?.phone || tutor?.email}</span>}
        avatar={<Avatar src={tutor?.avatarUrl} initials={initialsOf(name)} size="lg" />}
        header={<StatusBadge meta={TUTOR_STATUS[status]} />}
        tabs={TABS}
        activeTab={tab}
        onTabChange={setTab}
        footer={status === "REJECTED" ? null : footer}
      >
        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        {!error && !detail && <DrawerSkeleton />}
        {detail && tab === "profile" && <ProfileTab detail={detail} onPreview={setPreview} />}
        {detail && tab === "classes" && <ClassesTab classes={classes} />}
        {detail && tab === "history" && <HistoryTab detail={detail} />}
      </Drawer>
      {preview && <CredentialImagePreview url={preview} onClose={() => setPreview(null)} />}
    </>
  );
}

// Khung chờ trong lúc tải chi tiết.
function DrawerSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

/** Tab Hồ sơ: lý do từ chối (nếu có), giới thiệu, chuyên môn, khu vực dạy, học vấn, kinh nghiệm, chứng chỉ (bấm để xem ảnh/PDF). */
function ProfileTab({ detail, onPreview }) {
  // Chuyên môn gộp trùng (Set) vì một chuyên môn có thể xuất hiện nhiều dòng theo cấp học.
  const specialties = [...new Set((detail.specialties || []).map((s) => s.specialty))];
  // Mỗi khu vực ghép thành 'Quận/Huyện, Tỉnh/Thành' và bỏ phần thiếu.
  const areas = (detail.serviceAreas || []).map((a) => [a.district, a.province].filter(Boolean).join(", "));
  return (
    <>
      {detail.rejectionReason && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400">
          <b>Lý do từ chối:</b> {detail.rejectionReason}
        </div>
      )}
      <section>
        <SectionTitle>Thông tin liên hệ</SectionTitle>
        <InfoList
          rows={[
            ["Mã gia sư", `GS-${detail.tutorId}`, true],
            ["Số điện thoại", detail.phone, true],
            ["Email", detail.email],
            ["Địa chỉ", detail.address],
            ["Khu vực dạy", areas.join(" · ")],
          ]}
        />
      </section>
      <section>
        <SectionTitle>Chuyên môn</SectionTitle>
        <InfoList
          rows={[
            ["Trường", detail.university],
            ["Học vấn", EDUCATION_LABEL[detail.educationStatus] || detail.educationStatus],
            ["Kinh nghiệm", detail.experienceYears != null ? `${detail.experienceYears} năm` : null],
            [
              "Môn dạy",
              specialties.length ? (
                <span key="specialties" className="flex flex-wrap gap-1.5">
                  {specialties.map((s) => (
                    <span key={s} className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {s}
                    </span>
                  ))}
                </span>
              ) : null,
            ],
          ]}
        />
      </section>
      {detail.bio && (
        <section>
          <SectionTitle>Giới thiệu</SectionTitle>
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
            {detail.bio}
          </p>
        </section>
      )}
      <section>
        <SectionTitle>Chứng chỉ</SectionTitle>
        {detail.credentials?.length ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {detail.credentials.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => (isImage(c.fileUrl) ? onPreview(c.fileUrl) : window.open(c.fileUrl, "_blank", "noopener"))}
                className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2 text-center text-xs text-slate-600 transition hover:border-blue-300 hover:text-blue-700 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:border-blue-800 dark:hover:text-blue-400"
              >
                <FileText size={20} />
                <span className="line-clamp-2">{c.title || c.type}</span>
                {c.score && <span className="font-mono text-[11px] text-slate-400">{c.score}</span>}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">Chưa tải chứng chỉ.</p>
        )}
      </section>
      <section>
        <SectionTitle>Video giới thiệu</SectionTitle>
        {detail.videoUrl ? (
          <a
            href={detail.videoUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 transition hover:border-blue-300 dark:border-slate-800 dark:hover:border-blue-800"
          >
            <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400">
              <Play size={16} className="fill-current" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">Video giới thiệu</span>
              <span className="block truncate font-mono text-xs text-slate-500 dark:text-slate-400">{detail.videoUrl}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
              Mở <ExternalLink size={12} />
            </span>
          </a>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">Gia sư chưa gửi video giới thiệu.</p>
        )}
      </section>
    </>
  );
}

/** Danh sách lớp (dùng chung cho gia sư và học sinh): mỗi dòng gồm tên lớp, tên người đối diện (personKey) và trạng thái dạy thử/đang học. */
export function ClassList({ classes, personKey, personLabel, emptyText }) {
  if (!classes) return null;
  if (!classes.length) return <EmptyState text={emptyText} hint="" />;
  return (
    <div className="space-y-2">
      {classes.map((c) => (
        <div key={c.classId} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <BookOpen size={16} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{c.className || `Lớp #${c.classId}`}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {personLabel}: {c[personKey]} · Bắt đầu {formatDate(c.startDate)}
              </p>
            </div>
          </div>
          <StatusBadge meta={CLASS_STATUS[c.status]} />
        </div>
      ))}
    </div>
  );
}

// Tab các lớp gia sư đang dạy.
function ClassesTab({ classes }) {
  return <ClassList classes={classes} personKey="studentName" personLabel="Học sinh" emptyText="Gia sư chưa nhận lớp nào." />;
}

// Tab lịch sử: ghép các mốc (gửi hồ sơ, được duyệt/từ chối, ngưng hoạt động) từ các trường thời gian của hồ sơ, hiển thị theo thứ tự đó (không có bảng lịch sử riêng).
function HistoryTab({ detail }) {
  const events = [];
  if (detail.submittedAt) events.push([detail.submittedAt, "Gửi hồ sơ duyệt"]);
  if (detail.reviewedAt) {
    events.push([
      detail.reviewedAt,
      detail.profileStatus === "REJECTED" ? "Hồ sơ bị từ chối" : "Hồ sơ được duyệt",
    ]);
  }
  if (detail.profileStatus === "INACTIVE") events.push([detail.updatedAt, "Chuyển sang ngưng hoạt động"]);
  if (!events.length) return <EmptyState text="Chưa có lịch sử." hint="" />;
  return (
    <ol className="ml-1.5 space-y-4 border-l-2 border-slate-200 pl-4 dark:border-slate-800">
      {events.map(([at, text]) => (
        <li key={text} className="relative text-sm">
          <span className="absolute -left-[23px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600 dark:border-slate-900" />
          <p className="font-medium text-slate-900 dark:text-white">{text}</p>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{new Date(at).toLocaleString("vi-VN")}</p>
        </li>
      ))}
    </ol>
  );
}
