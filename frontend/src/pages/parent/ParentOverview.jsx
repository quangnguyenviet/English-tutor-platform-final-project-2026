import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, ChevronRight, Megaphone, MessageCircle, Plus } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import CountBadge from "../../components/notifications/CountBadge";
import { classCode } from "../../components/messaging/ClassInfoModal";
import { useNotifications } from "../../components/notifications/useNotifications";
import { useAuth } from "../../context/AuthContext";
import { apiGetMyPostings, apiGetRooms, initialsOf, purposeLabel } from "../../lib/messagingApi";
import Avatar from "../../components/ui/Avatar";

const POSTING_STATUS = {
  NEW: { label: "Chờ duyệt", tone: "amber" },
  OPEN: { label: "Đang nhận ứng tuyển", tone: "blue" },
  MATCHED: { label: "Đã có lớp", tone: "emerald" },
  REMATCH: { label: "Đang ghép lại", tone: "amber" },
  CANCELLED: { label: "Đã hủy", tone: "rose" },
};

const formatTime = (iso) =>
  new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

function Stat({ icon: Icon, label, value, to }) {
  const Wrapper = to ? Link : "div";
  return (
    <Wrapper to={to} className="block rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-800">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
        <Icon size={18} />
      </span>
      <p className="mt-3 font-mono text-2xl font-bold leading-none text-slate-900 dark:text-white">{value}</p>
      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </Wrapper>
  );
}

/** Trang đầu khu vực phụ huynh: số liệu nhanh, việc cần xử lý và tin đăng gần đây. */
export default function ParentOverview() {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const { unread, unreadChatRooms } = useNotifications();
  const [postings, setPostings] = useState(null);
  const [rooms, setRooms] = useState(null);

  useEffect(() => {
    let active = true;
    apiGetMyPostings(authToken).then((data) => active && setPostings(data)).catch(() => active && setPostings([]));
    return () => { active = false; };
  }, [authToken]);

  useEffect(() => {
    let active = true;
    apiGetRooms(authToken).then((data) => active && setRooms(data)).catch(() => active && setRooms([]));
    return () => { active = false; };
  }, [authToken]);

  const openPostings = (postings || []).filter((p) => ["NEW", "OPEN", "REMATCH"].includes(p.status));
  const recent = (postings || []).slice(0, 3);
  const recentRooms = [...(rooms || [])]
    .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0))
    .slice(0, 4);

  return (
    <div className="mx-auto min-h-[60dvh] max-w-7xl 2xl:max-w-[1440px] space-y-6 px-4 py-6 lg:px-8 2xl:px-12 lg:py-8">
      <PageHeader
        eyebrow="Phụ huynh"
        title={`Xin chào${session?.name ? `, ${session.name}` : ""}`}
        description="Tóm tắt những việc cần chú ý hôm nay."
        className="!mb-0"
        actions={<Button as={Link} to="/parent/postings" className="cursor-pointer"><Plus size={16} /> Đăng tin mới</Button>}
      />

      <div className="grid grid-cols-3 gap-3">
        <Stat icon={Megaphone} label="Tin đang mở" value={postings ? openPostings.length : "–"} to="/parent/postings" />
        <Stat icon={MessageCircle} label="Cuộc chat có tin mới" value={unreadChatRooms} to="/parent/messages" />
        <Stat icon={Bell} label="Thông báo chưa xem" value={unread} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Trò chuyện gần đây</h2>
            <Link to="/parent/messages" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">Xem tất cả</Link>
          </div>
          {rooms === null ? (
            <div className="mt-3 h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ) : recentRooms.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Bạn chưa có cuộc trò chuyện nào. Hãy chọn một gia sư và bấm Nhắn tin.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {recentRooms.map((room) => (
                <li key={room.id}>
                  <Link to={`/parent/messages/${room.id}`} className="flex items-center gap-3 py-3">
                    <Avatar initials={initialsOf(room.counterpart.fullName)} src={room.counterpart.avatarUrl} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{room.counterpart.fullName}</span>
                      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{room.classRequestId ? `Lớp ${classCode(room.classRequestId)}` : "Trực tiếp"}</span>
                    </span>
                    {room.lastMessageAt && <span className="shrink-0 font-mono text-[11px] text-slate-400">{formatTime(room.lastMessageAt)}</span>}
                    {room.unread > 0 && <CountBadge count={room.unread} />}
                    <ChevronRight size={15} className="shrink-0 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Tin đăng gần đây</h2>
            <Link to="/parent/postings" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">Xem tất cả</Link>
          </div>
          {postings === null ? (
            <div className="mt-3 h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ) : recent.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Bạn chưa đăng tin nào.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((p) => {
                const status = POSTING_STATUS[p.status] || { label: p.status, tone: "neutral" };
                return (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{purposeLabel(p.purpose)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.applicantCount ?? 0} ứng viên</p>
                    </div>
                    <Badge tone={status.tone} size="xs">{status.label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
