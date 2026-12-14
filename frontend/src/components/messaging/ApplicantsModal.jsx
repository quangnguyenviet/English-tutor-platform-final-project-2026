import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, MessageCircle, UserSearch, X } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ParentAccessModal from "./ParentAccessModal";
import { apiGetPostingApplicants, apiOpenApplicationRoom, initialsOf, purposeLabel } from "../../lib/messagingApi";

const APPLICANT_STATUS = {
  APPLIED: { label: "Đang ứng tuyển", tone: "blue" },
  SELECTED: { label: "Đã chọn", tone: "emerald" },
  REJECTED: { label: "Không được chọn", tone: "slate" },
  TERMINATED: { label: "Đã ngừng nhận lớp", tone: "rose" },
};

// Chỉ đơn còn chờ mới mở được phòng chat mới; đơn đã đóng chỉ vào lại phòng đã có.
const canChat = (applicant) => Boolean(applicant.roomId) || applicant.status === "APPLIED";

/** Popup "Gia sư ứng tuyển": danh sách hồ sơ gửi vào một tin đăng, bấm "Nhắn tin" để mở phòng chat với ứng viên. */
export default function ApplicantsModal({ posting, token, onClose }) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4" role="dialog" aria-modal="true" aria-label="Gia sư ứng tuyển">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-600 dark:bg-blue-950 dark:text-blue-400">#{posting.id}</span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Gia sư ứng tuyển</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
              {[posting.studentGrade, purposeLabel(posting.purpose)].filter(Boolean).join(" • ")}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng"
            className="cursor-pointer rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-6">
          {!data && !error && <div className="flex items-center gap-2 py-6 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Đang tải...</div>}
          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          {data?.applicants.length === 0 && (
            <div className="py-8 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                <UserSearch size={22} />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Chưa có gia sư nào ứng tuyển</p>
              <p className="mt-1 text-xs text-slate-400">Tin của bạn đang hiển thị, gia sư phù hợp sẽ sớm gửi hồ sơ.</p>
            </div>
          )}
          <ul className="space-y-3">
            {data?.applicants.map((a) => (
              <li key={a.applicationId} className="space-y-3 rounded-2xl border border-slate-200/90 p-4 transition-all hover:border-blue-300 dark:border-slate-800 dark:hover:border-blue-800">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                    {a.avatarUrl ? <img src={a.avatarUrl} alt="" className="h-full w-full object-cover" /> : initialsOf(a.tutorName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">{a.tutorName}</h4>
                      {APPLICANT_STATUS[a.status] && <Badge tone={APPLICANT_STATUS[a.status].tone}>{APPLICANT_STATUS[a.status].label}</Badge>}
                    </div>
                    {a.university && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{a.university}</p>}
                  </div>
                </div>

                {a.bio && <p className="line-clamp-3 text-sm text-slate-600 dark:text-slate-300">{a.bio}</p>}
                {a.message && <p className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs italic text-slate-600 sm:text-sm dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">“{a.message}”</p>}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Link to={`/tutors/${a.tutorId}${canChat(a) ? `?applicationId=${a.applicationId}` : ""}`}
                    className="text-xs text-blue-600 hover:underline dark:text-blue-400">Xem hồ sơ</Link>
                  {canChat(a) && (
                    <Button size="sm" className="cursor-pointer" onClick={() => (a.roomId ? chat(a) : setPendingChat(a))} disabled={busyId === a.applicationId}>
                      {busyId === a.applicationId ? <Loader2 size={15} className="animate-spin" /> : <MessageCircle size={15} />} Nhắn tin
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <span className="text-xs text-slate-500 dark:text-slate-400">Trung tâm đã xác minh bằng cấp &amp; chứng chỉ của các ứng viên.</span>
          <Button variant="outline" size="sm" className="cursor-pointer shrink-0" onClick={onClose}>Đóng</Button>
        </div>
      </div>

      <ParentAccessModal isOpen={pendingChat !== null} title="Nhắn tin với gia sư" onClose={() => setPendingChat(null)}
        onReady={() => { const applicant = pendingChat; setPendingChat(null); chat(applicant); }} />
    </div>
  );
}
