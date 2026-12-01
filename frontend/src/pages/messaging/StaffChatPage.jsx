import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, RotateCcw, Search } from "lucide-react";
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
import { useAuth } from "../../context/AuthContext";
import { apiStaffAssignRoom, apiStaffGetRooms } from "../../lib/messagingApi";

const dateTime = (iso) => (iso ? new Date(iso).toLocaleString("vi-VN", { hour12: false }) : "");

function RoomsTab({ token, session }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const roomType = searchParams.get("type") || "";
  const [pendingOnly, setPendingOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiStaffGetRooms(token, { roomType, hasPending: pendingOnly, search, page })
      .then((result) => {
        if (!active) return;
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
  }, [token, roomType, pendingOnly, search, page]);

  const rooms = data?.rooms?.items || [];
  const pageInfo = data?.rooms || {};
  const selected = rooms.find((room) => room.id === selectedId) || rooms[0];
  const currentUserId = token ? Number(session?.userId) : null;
  const assignSelected = async () => {
    if (!selected) return;
    await apiStaffAssignRoom(selected.id, token);
    setData((previous) => previous ? { ...previous, rooms: { ...previous.rooms, items: previous.rooms.items.map((room) => room.id === selected.id ? { ...room, assignedStaffId: currentUserId, assignedStaffName: session?.name } : room) } } : previous);
  };

  useEffect(() => {
    if (selected && selected.id !== selectedId) setSelectedId(selected.id);
  }, [selected, selectedId]);

  const resetPage = () => setPage(0);
  const updateRoomType = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("type", value);
    else next.delete("type");
    setSearchParams(next);
    resetPage();
  };
  const hasFilters = Boolean(search || roomType || pendingOnly);
  const clearFilters = () => {
    setSearch("");
    updateRoomType("");
    setPendingOnly(false);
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
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
          {loading && <RoomListSkeleton />}
          {error && (
            <div className="p-6 text-center" role="alert">
              <AlertCircle size={28} className="mx-auto mb-3 text-rose-500 dark:text-rose-400" />
              <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>
              <Button size="sm" variant="outline" className="mt-3 cursor-pointer" onClick={() => setPage((value) => value)}>Thử lại</Button>
            </div>
          )}
          {!loading && !error && rooms.length === 0 && (
            <div className="flex flex-col items-center justify-center p-10 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800/60">
                <Inbox size={22} className="text-slate-400 dark:text-slate-500" />
              </div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Chưa có hội thoại phù hợp</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Đã thử lại bộ lọc nhưng không tìm được kết quả nào.</p>
              {hasFilters && <Button variant="ghost" size="sm" className="mt-3 cursor-pointer text-blue-600 dark:text-blue-400" onClick={clearFilters}>Xóa bộ lọc</Button>}
            </div>
          )}
          {!loading && !error && rooms.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {rooms.map((room) => (
                <li key={room.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(room.id)}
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
                          {room.pendingProposals > 0 && <Badge tone="amber">{room.pendingProposals} đề xuất</Badge>}
                          {room.acceptedProposals > 0 && <Badge tone="emerald">Đã có lớp</Badge>}
                          {room.piiBlockedCount > 0 && <Badge tone="rose">{room.piiBlockedCount} PII</Badge>}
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
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 text-xs dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Phụ trách: {selected.assignedStaffName || "Chưa phân công"}</span>
                {selected.assignedStaffId !== currentUserId && <Button size="sm" className="cursor-pointer" onClick={assignSelected}>Nhận xử lý</Button>}
              </div>
              <ChatRoom roomId={selected.id} viewer="STAFF" token={token} currentUserId={currentUserId} />
            </>
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-sm text-slate-500 dark:text-slate-400">Chọn một hội thoại để xem transcript.</div>
          )}
        </section>
      </div>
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
