import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, Plus, Search } from "lucide-react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmModal from "../../components/ui/ConfirmModal";
import PageHeader from "../../components/ui/PageHeader";
import NewPostingModal from "../../components/messaging/NewPostingModal";
import ApplicantsModal from "../../components/messaging/ApplicantsModal";
import PostingCard from "../../components/messaging/PostingCard";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import { apiCancelPosting, apiDeletePosting, apiGetMyPostings, purposeLabel } from "../../lib/messagingApi";
import { useNotifications } from "../../components/notifications/useNotifications";

const STATUS_TABS = [
  { key: "all", label: "Tất cả", match: () => true },
  { key: "active", label: "Đang tìm gia sư", match: (s) => s === "OPEN" || s === "REMATCH" },
  { key: "pending", label: "Chờ duyệt", match: (s) => s === "NEW" },
  { key: "closed", label: "Đã đóng / Nhận lớp", match: (s) => s === "MATCHED" || s === "CANCELLED" },
];

/** Trang "Tin của tôi": tin đăng tìm gia sư theo tab trạng thái, xem ứng viên và nhắn tin với từng ứng viên. */
export default function ParentPostings() {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applicantsOf, setApplicantsOf] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [confirmAction, setConfirmAction] = useState(null); // { type: "close" | "delete", posting }
  const [showForm, setShowForm] = useState(false);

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

  const counts = useMemo(() => Object.fromEntries(
    STATUS_TABS.map((t) => [t.key, items.filter((p) => t.match(p.status)).length]),
  ), [items]);

  const filtered = useMemo(() => {
    const tabDef = STATUS_TABS.find((t) => t.key === tab);
    const keyword = search.trim().toLowerCase();
    return items.filter((p) => {
      if (!tabDef.match(p.status)) return false;
      if (!keyword) return true;
      return String(p.id).includes(keyword)
        || (p.purpose || "").toLowerCase().includes(keyword)
        || (p.studentGrade || "").toLowerCase().includes(keyword);
    });
  }, [items, tab, search]);

  function toggleDetail(posting) {
    if (expandedId !== posting.id) markPostingRead(posting.id);
    setExpandedId(expandedId === posting.id ? null : posting.id);
  }

  function openApplicants(posting) {
    markPostingRead(posting.id);
    setApplicantsOf(posting);
  }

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

  async function runConfirmedAction() {
    const { type, posting } = confirmAction;
    setConfirmAction(null);
    setBusyId(posting.id);
    try {
      if (type === "close") {
        await apiCancelPosting(posting.id, null, authToken);
        toast.success(posting.status === "NEW" ? "Đã hủy tin đăng." : "Đã đóng tin đăng.");
      } else {
        await apiDeletePosting(posting.id, authToken);
        markPostingRead(posting.id);
        toast.success("Đã xóa tin đăng.");
      }
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Phụ huynh"
        title="Tin tìm gia sư"
        description="Theo dõi trạng thái duyệt tin, xem gia sư ứng tuyển và nhắn tin với từng ứng viên."
        actions={(
          <Button className="cursor-pointer" onClick={openNewPosting}><Plus size={16} /> Đăng tin mới</Button>
        )}
      />

      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {!loading && items.length > 0 && (
        <Card padded={false} className="flex flex-col gap-3 !rounded-2xl !border-border !bg-card p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {STATUS_TABS.map((t) => (
              <button key={t.key} type="button" onClick={() => setTab(t.key)}
                className={"flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-all " + (tab === t.key
                  ? "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"
                  : "font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800")}>
                <span>{t.label}</span>
                <span className={"rounded-full px-2 py-0.5 text-xs " + (tab === t.key ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300")}>
                  {counts[t.key]}
                </span>
              </button>
            ))}
          </div>
          <div className="relative w-full shrink-0 sm:w-64">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo mã tin, mục tiêu..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900" />
          </div>
        </Card>
      )}

      {loading && <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Đang tải...</div>}

      {!loading && items.length === 0 && (
        <Card className="text-center text-sm text-slate-500 dark:text-slate-400">Bạn chưa đăng tin nào. Bấm “Đăng tin mới” để bắt đầu.</Card>
      )}

      {!loading && items.length > 0 && filtered.length === 0 && (
        <Card className="text-center text-sm text-slate-500 dark:text-slate-400">Không tìm thấy tin đăng nào phù hợp với bộ lọc hiện tại.</Card>
      )}

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((p) => {
            const canSeeApplicants = ["OPEN", "REMATCH", "MATCHED"].includes(p.status);
            return (
              <PostingCard key={p.id} posting={p} unread={unreadPostingIds.has(p.id)}
                expanded={expandedId === p.id} canSeeApplicants={canSeeApplicants} closing={busyId === p.id}
                onToggleDetail={() => toggleDetail(p)}
                onOpenApplicants={() => openApplicants(p)}
                onRequestClose={() => setConfirmAction({ type: "close", posting: p })}
                onRequestDelete={() => setConfirmAction({ type: "delete", posting: p })}
                onCreateNew={openNewPosting} />
            );
          })}
        </div>
      )}

      {showForm && <NewPostingModal onClose={() => setShowForm(false)} onCreated={() => { setShowForm(false); load(); toast.success("Đã gửi tin đăng, đang chờ trung tâm duyệt."); }} />}
      {applicantsOf && <ApplicantsModal posting={applicantsOf} token={authToken} onClose={() => { setApplicantsOf(null); load(); }} />}

      <ConfirmModal
        open={confirmAction !== null}
        title={confirmAction?.type === "delete" ? "Xóa vĩnh viễn tin đăng?" : (confirmAction?.posting.status === "NEW" ? "Hủy tin đang chờ duyệt?" : "Đóng tin tìm gia sư này?")}
        message={confirmAction?.type === "delete"
          ? "Hành động này không thể hoàn tác. Dữ liệu tin đăng sẽ bị xóa khỏi danh sách của bạn."
          : `Tin "${confirmAction ? purposeLabel(confirmAction.posting.purpose) : ""}" sẽ ngừng tiếp nhận hồ sơ ứng tuyển từ gia sư mới.`}
        confirmLabel={confirmAction?.type === "delete" ? "Xóa tin" : "Xác nhận"}
        confirmTone={confirmAction?.type === "delete" ? "rose" : "amber"}
        onConfirm={runConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
