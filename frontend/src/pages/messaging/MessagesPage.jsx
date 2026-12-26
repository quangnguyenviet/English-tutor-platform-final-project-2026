import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, NavLink, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, Loader2, MessageCircle, Search } from "lucide-react";
import clsx from "clsx";
import Avatar from "../../components/ui/Avatar";
import Badge from "../../components/ui/Badge";
import ConfirmModal from "../../components/ui/ConfirmModal";
import CountBadge from "../../components/notifications/CountBadge";
import ChatPolicyModal from "../../components/messaging/ChatPolicyModal";
import { classCode } from "../../components/messaging/ClassInfoModal";
import ChatRoom from "../../components/messaging/ChatRoom";
import ClassChatPanel from "../../components/chat/ClassChatPanel";
import { apiGetClassChats } from "../../lib/classChatApi";
import { refreshNotifications, useNotifications } from "../../components/notifications/useNotifications";
import { useAuth } from "../../context/AuthContext";
import { isChatPolicyDue, saveChatPolicyAck } from "../../lib/chatPolicy";
import { useToast } from "../../hooks/useToast";
import { apiGetRooms, apiHideRoom, initialsOf, subscribeChatEvents } from "../../lib/messagingApi";

const formatWhen = (iso) => {
  if (!iso) return "";
  const date = new Date(iso);
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
};

function RoomRow({ room, basePath, unreadChatRoomIds, nested }) {
  return (
    <NavLink to={`${basePath}/${room.id}`}
      className={({ isActive }) => clsx(
        "flex items-center gap-3 border-b border-border py-3.5 pr-4 transition-colors", nested ? "pl-8" : "pl-4",
        isActive ? "relative bg-blue-50/80 before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r-full before:bg-blue-600 dark:bg-blue-950/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50")}>
      <Avatar initials={initialsOf(room.counterpart.fullName)} src={room.counterpart.avatarUrl} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{room.counterpart.fullName}</p>
          <span className="shrink-0 font-mono text-[11px] text-slate-400">{formatWhen(room.lastMessageAt)}</span>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500 dark:text-slate-400">{room.classRequestId ? `Lớp ${classCode(room.classRequestId)}` : "Trực tiếp"}</span>
          {room.pendingContracts > 0 && <Badge tone="amber" size="xs" bordered>Có hợp đồng chờ xác nhận</Badge>}
          {room.disabled && <Badge tone="rose" size="xs" bordered>Đã bị vô hiệu</Badge>}
          {!room.disabled && !room.writable && <Badge tone="slate" size="xs" bordered>Đã khóa</Badge>}
        </div>
      </div>
      {room.unread > 0 ? (
        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-semibold text-white" aria-label={`${room.unread} tin chưa đọc`}>
          {room.unread}
        </span>
      ) : unreadChatRoomIds.has(room.id) && (
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" role="img" aria-label="Có tin chưa đọc" />
      )}
    </NavLink>
  );
}

/** Nhóm các đoạn chat cùng một tin đăng; bấm tiêu đề để thu gọn hoặc mở ra. */
function RoomGroup({ classRequestId, rooms, basePath, unreadChatRoomIds }) {
  const [open, setOpen] = useState(true);
  const unread = rooms.reduce((sum, room) => sum + (room.unread > 0 ? room.unread : unreadChatRoomIds.has(room.id) ? 1 : 0), 0);
  return (
    <li className="border-b border-border">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-2 bg-muted px-4 py-3 text-left">
        <ChevronDown size={15} className={clsx("shrink-0 text-slate-400 transition-transform", !open && "-rotate-90")} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">Lớp {classCode(classRequestId)}</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">{rooms.length} gia sư</span>
        </span>
        <CountBadge count={unread} />
      </button>
      {open && <ul>{rooms.map((room) => <li key={room.id}><RoomRow room={room} basePath={basePath} unreadChatRoomIds={unreadChatRoomIds} nested /></li>)}</ul>}
    </li>
  );
}

/**
 * Danh sách phòng chat + khung hội thoại cho phụ huynh và gia sư.
 * Một kết nối SSE duy nhất nhận sự kiện; mỗi lần mất kết nối rồi nối lại sẽ kéo lại bằng REST để bắt kịp.
 */
export default function MessagesPage({ viewer, basePath }) {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const { roomId, classId } = useParams();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [classChats, setClassChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState({ roomId: null, count: 0 });
  const { unreadChatRoomIds } = useNotifications();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [listFilter, setListFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Chỉ tính một lần khi mở trang, để thông báo không bật lên giữa lúc đang nhắn tin.
  const [policyDue, setPolicyDue] = useState(() => viewer === "PARENT" && isChatPolicyDue(session?.userId));

  function acceptPolicy() {
    saveChatPolicyAck(session?.userId);
    setPolicyDue(false);
  }

  const loadRooms = useCallback(async () => {
    try {
      setRooms(await apiGetRooms(authToken));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  // Gia sư: thêm các đoạn chat với học sinh trong lớp vào cùng danh sách.
  useEffect(() => {
    if (viewer !== "TUTOR" || !authToken) return;
    apiGetClassChats(authToken)
      .then((list) => setClassChats(Array.isArray(list) ? list.filter((c) => c.peerRole === "STUDENT") : []))
      .catch(() => {});
  }, [viewer, authToken]);

  useEffect(() => {
    if (!authToken) return undefined;
    return subscribeChatEvents(authToken, {
      onEvent: (event) => {
        const changedRoom = event.data?.roomId ?? null;
        loadRooms();
        refreshNotifications();
        setTick((t) => ({ roomId: changedRoom, count: t.count + 1 }));
      },
      onReconnect: () => {
        loadRooms();
        setTick((t) => ({ roomId: null, count: t.count + 1 }));
      },
    });
  }, [authToken, loadRooms]);

  // Phụ huynh: đoạn chat trực tiếp hiện riêng lẻ, đoạn chat theo tin đăng gộp thành nhóm. Gia sư giữ danh sách phẳng.
  const { direct, groups, shown } = useMemo(() => {
    // Tìm không phân biệt hoa thường, dấu: theo tên đối phương hoặc mã lớp của tin đăng.
    const norm = (text) => (text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
    const q = norm(query.trim());
    const searched = q
      ? rooms.filter((room) => norm(room.counterpart.fullName).includes(q)
        || (room.classRequestId ? norm(classCode(room.classRequestId)).includes(q) || String(room.classRequestId) === q : norm("Trực tiếp").includes(q)))
      : rooms;
    const visible = listFilter === "unread"
      ? searched.filter((room) => room.unread > 0 || unreadChatRoomIds.has(room.id))
      : listFilter === "contract"
        ? searched.filter((room) => room.pendingContracts > 0)
        : searched;
    if (viewer !== "PARENT") return { direct: visible, groups: [], shown: visible.length };
    const byRequest = new Map();
    const noRequest = [];
    visible.forEach((room) => {
      if (!room.classRequestId) { noRequest.push(room); return; }
      if (!byRequest.has(room.classRequestId)) byRequest.set(room.classRequestId, []);
      byRequest.get(room.classRequestId).push(room);
    });
    return { direct: noRequest, groups: [...byRequest.entries()], shown: visible.length };
  }, [rooms, viewer, query, listFilter, unreadChatRoomIds]);

  async function deleteActiveRoom() {
    try {
      await apiHideRoom(roomId, authToken);
      setConfirmDelete(false);
      navigate(basePath);
      await loadRooms();
      toast.success("Đã xóa đoạn chat.");
    } catch (e) {
      setConfirmDelete(false);
      toast.error(e.message);
    }
  }

  const activeClassId = classId ? Number(classId) : null;
  const activeClassChat = classChats.find((c) => c.classId === activeClassId) || null;
  const shownClassChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? classChats.filter((c) => `${c.peerName} ${c.className || ""}`.toLowerCase().includes(q)) : classChats;
  }, [classChats, query]);
  const activeId = roomId ? Number(roomId) : null;
  const hasActive = Boolean(activeId || activeClassId);
  const refreshTick = tick.roomId === null || tick.roomId === activeId ? tick.count : 0;

  return (
    <div className="mx-auto flex w-full min-h-0 flex-1 flex-col gap-4 max-w-none">
      {/* Khung trang không cuộn nên khung chat lấp phần còn lại, ô nhập luôn nhìn thấy. Danh sách và chat luôn dùng cùng một bố cục dù chưa chọn hay đã chọn đoạn chat. */}
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-border bg-card shadow-[0_12px_40px_rgba(15,23,42,0.06)] lg:grid-cols-[340px_minmax(0,1fr)] dark:shadow-none">
        <aside className={clsx("min-h-0 overflow-y-auto overscroll-contain border-border lg:border-r", hasActive && "hidden lg:block")}>
          <div className="sticky top-0 z-10 border-b border-border bg-card px-4 pb-3.5 pt-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                {viewer === "PARENT" && (
                  <Link to="/parent" aria-label="Về trang chính" title="Về trang chính"
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-blue-50 text-blue-700 transition-colors hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70">
                    <ArrowLeft size={17} />
                  </Link>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Cuộc trò chuyện</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{rooms.length} cuộc trò chuyện</p>
                </div>
              </div>
              <MessageCircle size={18} className="shrink-0 text-blue-500" />
            </div>
            <label className="relative block">
              <span className="sr-only">Tìm đoạn chat</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder={viewer === "PARENT" ? "Tìm gia sư hoặc tin đăng" : "Tìm phụ huynh hoặc tin đăng"}
                className="w-full rounded-[10px] border border-border bg-background py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </label>
            {viewer === "PARENT" && (
              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                {[['all', 'Tất cả'], ['unread', 'Chưa đọc'], ['contract', 'Có hợp đồng']].map(([value, label]) => (
                  <button key={value} type="button" onClick={() => setListFilter(value)}
                    className={clsx("shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors active:scale-[0.98]",
                      listFilter === value
                        ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                        : "border-border bg-card text-slate-500 hover:border-blue-200 hover:text-blue-600 dark:text-slate-400")}>{label}</button>
                ))}
              </div>
            )}
          </div>
          {loading && <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Đang tải...</div>}
          {error && <p role="alert" className="p-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          {!loading && rooms.length === 0 && classChats.length === 0 && !error && (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              <MessageCircle className="mx-auto mb-2 text-slate-300" size={28} />
              {viewer === "PARENT" ? "Bạn chưa có cuộc trò chuyện nào. Hãy chọn một gia sư và bấm Nhắn tin." : "Chưa có phụ huynh nhắn tin cho bạn."}
            </div>
          )}
          {!loading && rooms.length > 0 && shown === 0 && (
            <p className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">Không tìm thấy đoạn chat phù hợp.</p>
          )}
          <ul className="min-h-[calc(100%+1px)]">
            {direct.map((room) => <li key={room.id}><RoomRow room={room} basePath={basePath} unreadChatRoomIds={unreadChatRoomIds} /></li>)}
            {shownClassChats.map((c) => (
              <li key={`class-${c.classId}`}>
                <NavLink to={`${basePath}/class/${c.classId}`}
                  className={({ isActive }) => clsx("flex items-center gap-3 border-b border-border py-3.5 pl-4 pr-4 transition-colors",
                    isActive ? "bg-blue-50 dark:bg-blue-950/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50")}>
                  <Avatar initials={initialsOf(c.peerName)} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{c.peerName}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs text-slate-500 dark:text-slate-400">{c.className || `Lớp #${c.classId}`}</span>
                      <Badge tone="blue" size="xs" bordered>Học sinh</Badge>
                    </div>
                  </div>
                </NavLink>
              </li>
            ))}
            {groups.map(([id, list]) => <RoomGroup key={id} classRequestId={id} rooms={list} basePath={basePath} unreadChatRoomIds={unreadChatRoomIds} />)}
          </ul>
        </aside>

        <section className={clsx("min-h-0", !hasActive && "hidden lg:flex lg:items-center lg:justify-center")}>
          {activeClassChat ? (
            <div className="flex h-full min-h-0 w-full flex-col">
              <button type="button" onClick={() => navigate(basePath)} className="flex cursor-pointer items-center gap-1.5 border-b border-slate-200 px-4 py-2 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300 lg:hidden">
                <ArrowLeft size={15} /> Danh sách trò chuyện
              </button>
              <div className="min-h-0 flex-1">
                <ClassChatPanel key={activeClassChat.classId} embedded classId={activeClassChat.classId} myRole="TUTOR"
                  peerName={activeClassChat.peerName} peerRole={`Học sinh · ${activeClassChat.className || `Lớp #${activeClassChat.classId}`}`} />
              </div>
            </div>
          ) : activeId && policyDue ? (
            // Chưa đồng ý thì chưa tải phòng chat (cũng chưa đánh dấu tin đã đọc).
            <ChatPolicyModal onAccept={acceptPolicy} onCancel={() => navigate(basePath)} />
          ) : activeId ? (
            <div className="flex h-full min-h-0 flex-col">
              <button type="button" onClick={() => navigate(basePath)} className="flex cursor-pointer items-center gap-1.5 border-b border-slate-200 px-4 py-2 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300 lg:hidden">
                <ArrowLeft size={15} /> Danh sách trò chuyện
              </button>
              <div className="min-h-0 flex-1">
                <ChatRoom key={activeId} roomId={activeId} viewer={viewer} token={authToken} refreshTick={refreshTick} onChanged={loadRooms} onDelete={viewer === "PARENT" ? () => setConfirmDelete(true) : undefined} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/40">
                <MessageCircle size={24} className="text-blue-500" />
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">Chọn một cuộc trò chuyện để bắt đầu</p>
              <p className="max-w-[260px] text-xs text-slate-500 dark:text-slate-400">
                {viewer === "PARENT" ? "Chọn một gia sư ở danh sách bên trái để xem và tiếp tục nhắn tin." : "Chọn một phụ huynh ở danh sách bên trái để xem và tiếp tục nhắn tin."}
              </p>
            </div>
          )}
        </section>
      </div>
      <ConfirmModal
        open={confirmDelete}
        title="Xóa đoạn chat này?"
        message="Đoạn chat sẽ biến mất khỏi danh sách của bạn. Gia sư và trung tâm vẫn giữ lịch sử, và đoạn chat hiện lại khi có tin nhắn mới."
        confirmLabel="Xóa đoạn chat"
        confirmTone="rose"
        onConfirm={deleteActiveRoom}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
