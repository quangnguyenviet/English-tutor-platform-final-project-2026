import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, ChevronLeft, ChevronRight, FilePlus2, Flag, Inbox, RotateCcw, Search } from "lucide-react";
import clsx from "clsx";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Avatar from "../../components/ui/Avatar";

function RoomListSkeleton() {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800" aria-label="Đang tải danh sách hội thoại">
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="flex gap-3 p-4">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}
import ChatRoom from "../../components/messaging/ChatRoom";
import FlagBadge from "../../components/messaging/FlagBadge";
import FlagBanner from "../../components/messaging/FlagBanner";
import RoomStatusBar from "../../components/messaging/RoomStatusBar";
import StaffCreateContractModal from "../../components/messaging/StaffCreateContractModal";
import { useAuth } from "../../context/AuthContext";
import { apiStaffGetRooms, apiStaffGetTranscript, subscribeChatEvents } from "../../lib/messagingApi";

const dateTime = (iso) => (iso ? new Date(iso).toLocaleString("vi-VN", { hour12: false }) : "");

function RoomsTab({ token, session }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { roomId: roomIdParam } = useParams();
  // "chat" và "chat/:roomId" là 2 route song song (admin hoặc receptionist đứng trước); cắt phần /<id> nếu có.
  const basePath = location.pathname.replace(/\/\d+$/, "");
  const [searchParams, setSearchParams] = useSearchParams();
  const roomType = searchParams.get("type") || "";
  const [pendingOnly, setPendingOnly] = useState(false);
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [contractTarget, setContractTarget] = useState(null);
  // Tin bị chặn cần mở lại trong đoạn chat; nonce đổi để bấm lại cùng một tin vẫn cuộn tới.
  const [focus, setFocus] = useState(null);
  const [version, setVersion] = useState(0);
  const [tick, setTick] = useState({ roomId: null, count: 0 });
  const lastFilter = useRef("");

  useEffect(() => {
    let active = true;
    const filter = JSON.stringify([roomType, pendingOnly, flaggedOnly, search, page]);
    // Chỉ hiện khung chờ khi đổi bộ lọc; làm mới theo sự kiện realtime thì giữ nguyên danh sách.
    const refreshOnly = lastFilter.current === filter;
    if (!refreshOnly) setLoading(true);
    apiStaffGetRooms(token, { roomType, hasPending: pendingOnly, flagged: flaggedOnly, search, page })
      .then((result) => {
        if (!active) return;
        lastFilter.current = filter;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, roomType, pendingOnly, flaggedOnly, search, page, version]);

  useEffect(() => {
    if (!token) return undefined;
    const refresh = (roomId) => {
      setVersion((value) => value + 1);
      setTick((value) => ({ roomId, count: value.count + 1 }));
    };
    return subscribeChatEvents(token, {
      onEvent: (event) => refresh(event.data?.roomId ?? null),
      onReconnect: () => refresh(null),
    });
  }, [token]);

  const rooms = data?.rooms?.items || [];
  const pageInfo = data?.rooms || {};

  // Hội thoại đang chọn lấy từ route (/chat/:roomId); không có id trên URL thì chưa chọn hội thoại nào.
  useEffect(() => {
    if (!roomIdParam) {
      setSelected(null);
      return undefined;
    }
    const id = Number(roomIdParam);
    const found = rooms.find((room) => room.id === id);
    if (found) {
      setSelected(found);
      return undefined;
    }
    if (loading) return undefined;
    // Không có trong trang/bộ lọc hiện tại (link trực tiếp tới 1 hội thoại) - tải riêng hội thoại đó.
    let active = true;
    apiStaffGetTranscript(id, token)
      .then((result) => {
        if (active && result?.room) setSelected(result.room);
      })
      .catch(() => {
        if (active) setSelected(null);
      });
    return () => {
      active = false;
    };
  }, [roomIdParam, rooms, loading, token]);

  const currentUserId = token ? Number(session?.userId) : null;
  const isAdmin = session?.role === "admin";
  const canManage = Boolean(selected && (isAdmin || selected.assignedStaffId === currentUserId));
  const refreshTick = tick.roomId === null || tick.roomId === selected?.id ? tick.count : 0;
  const openRoom = (room) => navigate(`${basePath}/${room.id}`);
  // Phòng không còn truy cập được (vừa chuyển cho lễ tân khác): bỏ chọn và tải lại danh sách.
  const roomUnavailable = () => {
    navigate(basePath);
    setVersion((value) => value + 1);
  };
  const roomChanged = (patch) => {
    const roomId = selected?.id;
    if (patch) setSelected((previous) => (previous?.id === roomId ? { ...previous, ...patch } : previous));
    setVersion((value) => value + 1);
    setTick((value) => ({ roomId, count: value.count + 1 }));
  };

  const resetPage = () => setPage(0);
  const updateRoomType = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("type", value);
    else next.delete("type");
    setSearchParams(next);
    resetPage();
  };
  const hasFilters = Boolean(search || roomType || pendingOnly || flaggedOnly);
  const clearFilters = () => {
    setSearch("");
    updateRoomType("");
    setPendingOnly(false);
    setFlaggedOnly(false);
    resetPage();
  };

  return (
    <div className="h-full min-h-0 overflow-hidden border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70">
      <div className="grid h-full min-h-0 grid-rows-[minmax(220px,0.9fr)_minmax(320px,1.6fr)] lg:grid-rows-1 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.6fr)]">
        <section className="flex h-full min-h-0 flex-col overflow-hidden border-b border-slate-200 dark:border-slate-800 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Danh sách hội thoại</p>
              {!loading && !error && <span className="text-xs text-slate-500 dark:text-slate-400">{pageInfo.totalElements ?? rooms.length} kết quả</span>}
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950/50">
              <Search size={15} className="shrink-0 text-slate-400" />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  resetPage();
                }}
                placeholder="Tìm phụ huynh hoặc gia sư..."
                aria-label="Tìm kiếm hội thoại"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none dark:text-white"
              />
              {hasFilters && <button type="button" onClick={clearFilters} aria-label="Xóa bộ lọc" className="cursor-pointer text-slate-400 hover:text-blue-600"><RotateCcw size={14} /></button>}
            </div>
            <button type="button" aria-pressed={flaggedOnly}
              onClick={() => {
                setFlaggedOnly((value) => !value);
                resetPage();
              }}
              className={clsx(
                "mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all active:scale-[0.98]",
                flaggedOnly
                  ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800")}>
              <Flag size={12} /> Bị gắn cờ{data ? ` (${data.blockedCount})` : ""}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
          {loading && <RoomListSkeleton />}
          {error && (
            <div className="p-6 text-center" role="alert">
              <AlertCircle size={28} className="mx-auto mb-3 text-rose-500 dark:text-rose-400" />
              <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>
              <Button size="sm" variant="outline" className="mt-3 cursor-pointer" onClick={() => setVersion((value) => value + 1)}>Thử lại</Button>
            </div>
          )}
          {!loading && !error && rooms.length === 0 && (
            <div className="flex flex-col items-center justify-center p-10 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800/60">
                <Inbox size={22} className="text-slate-400 dark:text-slate-500" />
              </div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Chưa có hội thoại phù hợp</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {hasFilters || isAdmin ? "Đã thử lại bộ lọc nhưng không tìm được kết quả nào." : "Hiện chưa có đoạn chat nào được gán cho bạn."}
              </p>
              {hasFilters && <Button variant="ghost" size="sm" className="mt-3 cursor-pointer text-blue-600 dark:text-blue-400" onClick={clearFilters}>Xóa bộ lọc</Button>}
            </div>
          )}
          {!loading && !error && rooms.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {rooms.map((room) => (
                <li key={room.id}>
                  <button
                    type="button"
                    onClick={() => openRoom(room)}
                    className={clsx(
                      "w-full cursor-pointer p-4 text-left transition-colors",
                      selected?.id === room.id ? "bg-blue-50 dark:bg-blue-950/40" : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <Avatar initials={`${room.parentName?.[0] || "P"}${room.tutorName?.[0] || "G"}`} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{room.parentName} ↔ {room.tutorName}</p>
                          <span className="shrink-0 text-[11px] text-slate-400">{dateTime(room.lastMessageAt)}</span>
                        </div>
                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                      {room.roomType === "APPLICATION" ? `Từ tin #${room.classRequestId}` : "Trực tiếp"}
                    </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {room.pendingProposals > 0 && <Badge tone="amber">{room.pendingProposals} hợp đồng chờ ký</Badge>}
                          {room.acceptedProposals > 0 && <Badge tone="emerald">Đã có lớp</Badge>}
                          <FlagBadge count={room.piiBlockedCount} />
                          {room.disabledAt && <Badge tone="slate">Đã vô hiệu</Badge>}
                          {!room.assignedStaffId && <Badge tone="amber">Chưa gán lễ tân</Badge>}
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          </div>
          {pageInfo.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 p-3 dark:border-slate-800">
              <Button size="sm" variant="ghost" className="cursor-pointer" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>
                <ChevronLeft size={15} /> Trước
              </Button>
              <span className="text-xs text-slate-500">Trang {page + 1}/{pageInfo.totalPages}</span>
              <Button size="sm" variant="ghost" className="cursor-pointer" disabled={page + 1 >= pageInfo.totalPages} onClick={() => setPage((value) => value + 1)}>
                Sau <ChevronRight size={15} />
              </Button>
            </div>
          )}
        </section>

        <section className="flex h-full min-h-0 flex-col overflow-hidden">
          {selected ? (
            <>
              <RoomStatusBar key={`status-${selected.id}`} room={selected} token={token} isAdmin={isAdmin}
                canManage={canManage} onChanged={roomChanged}
                extra={canManage && selected.classApplicationId && (
                  <Button size="sm" className="cursor-pointer" onClick={() => setContractTarget(selected)}>
                    <FilePlus2 size={14} /> Tạo hợp đồng
                  </Button>
                )} />
              <FlagBanner key={`flag-${selected.id}`} roomId={selected.id} count={selected.piiBlockedCount}
                token={token} refreshTick={refreshTick}
                onFocusMessage={(messageId) => setFocus({ roomId: selected.id, messageId, nonce: Date.now() })} />
              <div className="min-h-0 flex-1">
                <ChatRoom key={selected.id} roomId={selected.id} viewer="STAFF" token={token} canPost={canManage}
                  refreshTick={refreshTick} onChanged={roomChanged} onUnavailable={roomUnavailable}
                  focusMessage={focus?.roomId === selected.id ? focus : null} />
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-sm text-slate-500 dark:text-slate-400">Chọn một hội thoại để xem transcript.</div>
          )}
        </section>
      </div>

      {contractTarget && (
        <StaffCreateContractModal
          requestId={contractTarget.classRequestId}
          applicationId={contractTarget.classApplicationId}
          tutorName={contractTarget.tutorName}
          token={token}
          onClose={() => setContractTarget(null)}
          onCreated={() => {
            setContractTarget(null);
            setVersion((value) => value + 1);
            setTick((value) => ({ roomId: selected?.id, count: value.count + 1 }));
          }}
        />
      )}
    </div>
  );
}

/** Màn quản trị hội thoại chỉ đọc cho Admin và Lễ tân. */
export default function StaffChatPage() {
  const { token, session } = useAuth();
  const authToken = token || session?.token;

  return (
    <div className="flex h-full min-h-0 flex-col px-3 py-3 lg:px-5 lg:py-4">
      <RoomsTab token={authToken} session={session} />
    </div>
  );
}
