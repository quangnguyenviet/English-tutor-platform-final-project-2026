import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { ArrowLeft, BookOpen, FilePlus2, FileText, Info, MapPin, MoreVertical, Phone, Trash2, Users } from "lucide-react";
import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ClassInfoModal, { classCode } from "./ClassInfoModal";
import { initialsOf } from "../../lib/messagingApi";

// Giới hạn chiều cao (cuộn được) để phần đầu không lấn hết chỗ của tin nhắn và ô nhập, nhất là trên màn hình thấp.
const infoBoxClass = "mt-3 flex max-h-24 flex-wrap gap-x-5 gap-y-1.5 overflow-y-auto overscroll-contain rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800/50 dark:text-slate-200 [@media(max-height:820px)]:mt-2 [@media(max-height:820px)]:max-h-14 [@media(max-height:820px)]:py-2";

export function InfoItem({ icon: Icon, children }) {
  return (
    <p className="flex items-center gap-2">
      <Icon size={15} className="shrink-0 text-slate-400" /> {children}
    </p>
  );
}

/** Dấu 3 chấm: hiện mục xóa đoạn chat (chỉ phụ huynh), bấm ra ngoài hoặc Esc để đóng. */
function RoomMenu({ onDelete }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={rootRef} className="relative">
      <button type="button" aria-label="Tùy chọn đoạn chat" aria-expanded={open} onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
        <MoreVertical size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-1 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <button type="button" onClick={() => { setOpen(false); onDelete(); }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-slate-100 dark:text-rose-400 dark:hover:bg-slate-800">
            <Trash2 size={15} /> Xóa đoạn chat
          </button>
        </div>
      )}
    </div>
  );
}

/** Phần đầu phòng chat, luôn nằm trên cùng: đối phương, thông tin liên quan và các nút thao tác đề xuất. */
export default function ChatRoomHeader({ detail, viewer, participants, onCreateContract, onShowContracts, onDelete, onToggleParticipants, participantsOpen, hideParentInfo }) {
  const { room, parent, classInfo } = detail;
  const [showClass, setShowClass] = useState(false);
  const counterpart = room.counterpart;
  const profilePath = viewer === "PARENT" ? `/tutors/${counterpart.userId}` : null;
  const counterpartOnline = participants?.some((participant) => participant.userId === counterpart.userId && participant.online);

  const statusText = room.disabled
    ? "Đã bị vô hiệu"
    : !room.writable
    ? "Đã khóa"
    : room.pendingContracts > 0
    ? "Có hợp đồng chờ xác nhận"
    : counterpartOnline
    ? "Đang online"
    : "Cuộc trò chuyện đang diễn ra";

  const identity = (
    <>
      <span className="relative shrink-0">
        <Avatar initials={initialsOf(counterpart.fullName)} src={counterpart.avatarUrl} size="md" />
        <span className={clsx("absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900",
          counterpartOnline ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600")} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-base font-semibold text-blue-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
          {counterpart.fullName}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className={clsx("h-1.5 w-1.5 shrink-0 rounded-full", counterpartOnline ? "bg-emerald-500" : "bg-amber-400")} />
          {statusText}
          {room.classRequestId && ` · Lớp ${classCode(room.classRequestId)}`}
          {profilePath && " · Xem hồ sơ gia sư"}
        </p>
      </div>
    </>
  );

  return (
    <header className="shrink-0 border-b border-border bg-card px-4 py-3.5 shadow-[0_1px_0_rgba(15,23,42,0.02)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {viewer === "PARENT" && (
            <Link to="/parent" aria-label="Về trang chính" title="Về trang chính"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-blue-50 text-blue-700 transition-colors hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70 lg:hidden">
              <ArrowLeft size={17} />
            </Link>
          )}
          {profilePath
            ? <Link to={profilePath} className="group flex min-w-0 items-center gap-3">{identity}</Link>
            : <div className="flex min-w-0 items-center gap-3">{identity}</div>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {classInfo && (
            <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => setShowClass(true)}>
              <BookOpen size={15} /> Xem thông tin lớp
            </Button>
          )}
          <Button variant="outline" size="sm" className="cursor-pointer" onClick={onShowContracts}>
            <FileText size={15} /> Xem hợp đồng
            {room.pendingContracts > 0 && <Badge tone="amber" size="xs">{room.pendingContracts} chờ</Badge>}
          </Button>
          {room.writable && viewer === "TUTOR" && (
            <Button size="sm" className="cursor-pointer" onClick={onCreateContract}>
              <FilePlus2 size={15} /> Soạn hợp đồng
            </Button>
          )}
          {onToggleParticipants && (
            <button type="button" aria-label={participantsOpen ? "Ẩn thông tin cuộc trò chuyện" : "Xem thông tin cuộc trò chuyện"}
              aria-expanded={participantsOpen} onClick={onToggleParticipants}
              className={clsx("flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-colors active:scale-[0.98]",
                participantsOpen ? "border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                  : "border-slate-200 text-slate-500 hover:border-blue-200 hover:text-blue-600 dark:border-slate-700 dark:text-slate-400")}>
              <Info size={16} />
            </button>
          )}
          {viewer === "PARENT" && onDelete && <RoomMenu onDelete={onDelete} />}
        </div>
      </div>

      {parent && !hideParentInfo && (
        <div className={infoBoxClass}>
          <InfoItem icon={MapPin}>{[parent.ward, parent.province].filter(Boolean).join(", ") || "Chưa cập nhật khu vực"}</InfoItem>
          <InfoItem icon={Phone}>
            {parent.phoneUnlocked ? (
              <span><span className="font-mono">{parent.phone || "Chưa cập nhật số điện thoại"}</span> <span className="text-xs text-slate-500">· mở khóa ngày {new Date(parent.phoneUnlockedAt).toLocaleDateString("vi-VN")}</span></span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">Số điện thoại phụ huynh chỉ mở khi hợp đồng được ký, và khóa lại nếu trung tâm xác nhận dạy thử không thành công</span>
            )}
          </InfoItem>
          {parent.children.length > 0 && (
            <InfoItem icon={Users}>
              Con đã có hồ sơ: {parent.children.map((c) => `${c.fullName}${c.grade ? ` (${c.grade})` : ""}`).join(", ")}
            </InfoItem>
          )}
        </div>
      )}
      {showClass && <ClassInfoModal classRequestId={room.classRequestId} info={classInfo} onClose={() => setShowClass(false)} />}
    </header>
  );
}
