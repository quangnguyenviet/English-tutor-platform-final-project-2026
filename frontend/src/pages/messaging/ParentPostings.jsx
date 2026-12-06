import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, MessageCircle, Plus, Trash2, Users, X } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import ParentAccessModal from "../../components/messaging/ParentAccessModal";
import NewPostingModal from "../../components/messaging/NewPostingModal";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import { DURATION_OPTIONS, GENDER_OPTIONS, TUTOR_OPTIONS, labelOf } from "../../lib/postingOptions";
import {
  CLASS_MODE_LABEL,
  apiCancelPosting,
  apiDeletePosting,
  apiGetMyPostings,
  apiGetPostingApplicants,
  apiOpenApplicationRoom,
  formatVnd,
  purposeLabel,
} from "../../lib/messagingApi";
import { useNotifications } from "../../components/notifications/useNotifications";

const STATUS = {
  NEW: { label: "Chờ duyệt", tone: "amber" },
  OPEN: { label: "Đang nhận ứng tuyển", tone: "blue" },
  MATCHED: { label: "Đã có lớp", tone: "emerald" },
  REMATCH: { label: "Đang ghép lại", tone: "amber" },
  CANCELLED: { label: "Đã hủy", tone: "rose" },
};

const APPLICANT_STATUS = {
  APPLIED: { label: "Đang ứng tuyển", tone: "blue" },
  SELECTED: { label: "Đã chọn", tone: "emerald" },
  REJECTED: { label: "Không được chọn", tone: "slate" },
  TERMINATED: { label: "Đã ngừng nhận lớp", tone: "rose" },
};

// Chỉ đơn còn chờ mới mở được phòng chat mới; đơn đã đóng chỉ vào lại phòng đã có.
const canChat = (applicant) => Boolean(applicant.roomId) || applicant.status === "APPLIED";

function ApplicantsModal({ posting, token, onClose }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [pendingChat, setPendingChat] = useState(null);

  useEffect(() => {
    apiGetPostingApplicants(posting.id, token).then(setData).catch((e) => setError(e.message));
  }, [posting.id, token]);

  async function chat(applicant) {
    setBusyId(applicant.applicationId);
    try {
      const roomId = applicant.roomId || (await apiOpenApplicationRoom(applicant.applicationId, token)).roomId;
      navigate(`/parent/messages/${roomId}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="relative max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <button type="button" onClick={onClose} aria-label="Đóng" className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button>
        <h2 className="pr-8 text-lg font-semibold text-slate-900 dark:text-white">Gia sư ứng tuyển</h2>
        {!data && !error && <div className="flex items-center gap-2 py-6 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Đang tải...</div>}
        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        {data?.applicants.length === 0 && <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có gia sư nào ứng tuyển. Chúng tôi sẽ báo cho bạn khi có ứng viên.</p>}
        <ul className="space-y-3">
          {data?.applicants.map((a) => (
            <li key={a.applicationId} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white">{a.tutorName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {[a.university, a.experienceYears != null ? `${a.experienceYears} năm kinh nghiệm` : null].filter(Boolean).join(" · ")}
                  </p>
                  {a.bio && <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">{a.bio}</p>}
                  {a.message && <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">“{a.message}”</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {APPLICANT_STATUS[a.status] && <Badge tone={APPLICANT_STATUS[a.status].tone}>{APPLICANT_STATUS[a.status].label}</Badge>}
                  {canChat(a) && (
                    <Button size="sm" className="cursor-pointer" onClick={() => (a.roomId ? chat(a) : setPendingChat(a))} disabled={busyId === a.applicationId}>
                      {busyId === a.applicationId ? <Loader2 size={15} className="animate-spin" /> : <MessageCircle size={15} />} Nhắn tin
                    </Button>
                  )}
                  <Link to={`/tutors/${a.tutorId}${canChat(a) ? `?applicationId=${a.applicationId}` : ""}`} className="text-xs text-blue-600 hover:underline dark:text-blue-400">Xem hồ sơ</Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <ParentAccessModal isOpen={pendingChat !== null} title="Nhắn tin với gia sư" onClose={() => setPendingChat(null)}
        onReady={() => { const applicant = pendingChat; setPendingChat(null); chat(applicant); }} />
    </div>
  );
}

/** Trang "Tin của tôi": các tin đăng tìm gia sư, ứng viên và nút nhắn tin theo từng ứng viên. */
export default function ParentPostings() {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applicantsOf, setApplicantsOf] = useState(null);
  const [closingId, setClosingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const load = useCallback(async () => {
    try {
      setItems(await apiGetMyPostings(authToken));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    load();
  }, [load]);

  const { unreadPostingIds, markPostingRead } = useNotifications();
  const toast = useToast();

  function toggleDetail(posting) {
    if (expandedId !== posting.id) markPostingRead(posting.id);
    setExpandedId(expandedId === posting.id ? null : posting.id);
  }

  function openApplicants(posting) {
    markPostingRead(posting.id);
    setApplicantsOf(posting);
  }

  const [showForm, setShowForm] = useState(false);
  const openNewPosting = () => setShowForm(true);

  // Mở từ thông báo (?postingId=): bung chi tiết tin và danh sách ứng viên.
  const targetId = Number(params.get("postingId")) || null;
  useEffect(() => {
    const posting = items.find((item) => item.id === targetId);
    if (!posting) return;
    markPostingRead(posting.id);
    setExpandedId(posting.id);
    if (["OPEN", "REMATCH", "MATCHED"].includes(posting.status)) setApplicantsOf(posting);
    setParams({}, { replace: true });
  }, [targetId, items, setParams, markPostingRead]);

  async function remove(posting) {
    const note = posting.status === "NEW" ? " Tin đang chờ duyệt sẽ được hủy." : "";
    if (!window.confirm("Xóa tin này khỏi danh sách của bạn?" + note)) return;
    setClosingId(posting.id);
    try {
      await apiDeletePosting(posting.id, authToken);
      // Tin đã xóa không còn chỗ để xem nên bỏ luôn dấu chưa đọc.
      markPostingRead(posting.id);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setClosingId(null);
    }
  }

  async function close(posting) {
    if (!window.confirm("Đóng tin này? Các gia sư đang ứng tuyển sẽ được thông báo.")) return;
    setClosingId(posting.id);
    try {
      await apiCancelPosting(posting.id, null, authToken);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setClosingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Phụ huynh"
        title="Tin tìm gia sư"
        description="Theo dõi tin đã đăng, xem gia sư ứng tuyển và nhắn tin với từng ứng viên."
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button className="cursor-pointer" onClick={openNewPosting}><Plus size={16} /> Đăng tin mới</Button>
          </div>
        )}
      />
      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {loading && <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Đang tải...</div>}
      {!loading && items.length === 0 && (
        <Card className="text-center text-sm text-slate-500 dark:text-slate-400">Bạn chưa đăng tin nào. Bấm “Đăng tin mới” để bắt đầu.</Card>
      )}
      {items.length > 0 && (
        <Card padded={false} className="overflow-hidden !rounded-2xl !border-border !bg-card">
          <ul className="divide-y divide-border">
            {items.map((p) => {
              const status = STATUS[p.status] || { label: p.status, tone: "neutral" };
              const canSeeApplicants = ["OPEN", "REMATCH", "MATCHED"].includes(p.status);
              const meta = [
                p.teachingMode ? CLASS_MODE_LABEL[p.teachingMode] : null,
                p.sessionsPerWeek ? `${p.sessionsPerWeek} buổi/tuần` : null,
                p.referencePrice ? `${formatVnd(p.referencePrice)}/buổi` : null,
                [p.ward, p.province].filter(Boolean).join(", ") || null,
              ].filter(Boolean).join(" · ");
              return (
                <li key={p.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="flex items-center gap-1.5 break-words text-sm font-semibold text-slate-900 dark:text-white">
                        <span className="line-clamp-2">{purposeLabel(p.purpose)}</span>
                        {unreadPostingIds.has(p.id) && <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" role="img" aria-label="Có thông báo mới" />}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Tin #{p.id}{meta ? ` · ${meta}` : ""}</p>
                    </div>
                    <Badge tone={status.tone} bordered>{status.label}</Badge>
                    <span className="w-24 text-sm text-slate-500 dark:text-slate-400 sm:text-right">
                      {canSeeApplicants ? `${p.applicantCount ?? 0} ứng viên` : "–"}
                    </span>
                    {canSeeApplicants ? (
                      <Button size="sm" variant="outline" className="cursor-pointer !rounded-[10px] !border-border !bg-card !font-semibold !text-foreground hover:!bg-muted" onClick={() => openApplicants(p)}>
                        <Users size={15} /> Xem ứng viên
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" className="cursor-pointer !rounded-[10px] !border-border !bg-card !font-semibold !text-foreground hover:!bg-muted" onClick={() => toggleDetail(p)}>
                        {expandedId === p.id ? "Thu gọn" : "Chi tiết"}
                      </Button>
                    )}
                  </div>

                  {p.status === "CANCELLED" && p.cancelReason && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">Lý do hủy: {p.cancelReason}</p>}
                  {p.status === "MATCHED" && <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">Lớp dạy thử đã được tạo từ tin này, tin đã đóng.</p>}

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
                    {canSeeApplicants && (
                      <button type="button" className="cursor-pointer hover:text-foreground" onClick={() => toggleDetail(p)}>
                        {expandedId === p.id ? "Thu gọn" : "Chi tiết"}
                      </button>
                    )}
                    {(p.status === "NEW" || p.status === "OPEN") && (
                      <button type="button" className="cursor-pointer hover:text-foreground disabled:opacity-40" onClick={() => close(p)} disabled={closingId === p.id}>
                        {p.status === "NEW" ? "Hủy tin" : "Đóng tin"}
                      </button>
                    )}
                    {p.status === "CANCELLED" && <button type="button" className="cursor-pointer hover:text-foreground" onClick={openNewPosting}>Tạo tin mới</button>}
                    {(p.status === "NEW" || p.status === "CANCELLED") && (
                      <button type="button" className="inline-flex cursor-pointer items-center gap-1 hover:text-rose-600 disabled:opacity-40" onClick={() => remove(p)} disabled={closingId === p.id}>
                        <Trash2 size={13} /> Xóa tin
                      </button>
                    )}
                  </div>

                  {expandedId === p.id && (
                    <dl className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
                      {[["Học sinh", [p.studentName, p.studentGrade].filter(Boolean).join(" · ")],
                        ["Thời lượng", p.durationType ? labelOf(DURATION_OPTIONS, p.durationType) : ""],
                        ["Địa chỉ học", p.address],
                        ["Yêu cầu giới tính", labelOf(GENDER_OPTIONS, p.genderRequirement)],
                        ["Yêu cầu gia sư", labelOf(TUTOR_OPTIONS, p.tutorRequirement)],
                        ["Thời gian có thể học", p.availableTime],
                        ["Ghi chú", p.note]].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-3">
                          <dt className="shrink-0 text-slate-500 dark:text-slate-400">{k}</dt>
                          <dd className="min-w-0 break-words text-right font-medium text-slate-900 dark:text-white">{v || "Chưa cung cấp"}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {showForm && <NewPostingModal onClose={() => setShowForm(false)} onCreated={() => { setShowForm(false); load(); toast.success("Đã gửi tin đăng, đang chờ trung tâm duyệt."); }} />}
      {applicantsOf && <ApplicantsModal posting={applicantsOf} token={authToken} onClose={() => { setApplicantsOf(null); load(); }} />}
    </div>
  );
}
