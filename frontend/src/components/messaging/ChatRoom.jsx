import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowDown, Ban, CalendarCheck2, CalendarDays, ChevronUp, EyeOff, FileText, Loader2, Lock, MapPin, MessageCircleQuestion, SendHorizontal, ShieldCheck, Users, X } from "lucide-react";
import clsx from "clsx";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import Avatar from "../ui/Avatar";
import { useToast } from "../../hooks/useToast";
import ProposalChip from "./ProposalChip";
import ProposalDetailModal from "./ProposalDetailModal";
import ProposalForm from "./ProposalForm";
import ProposalListModal from "./ProposalListModal";
import ChatRoomHeader from "./ChatRoomHeader";
import AudiencePicker from "./AudiencePicker";
import { refreshNotifications } from "../notifications/useNotifications";
import {
  AUDIENCE,
  CHAT_ROOM_DISABLED,
  CHAT_ROOM_NOT_FOUND,
  CLASS_MODE_LABEL,
  apiGetParticipants,
  apiAcceptProposal,
  apiCheckMessage,
  apiGetMessages,
  apiGetRoom,
  apiMarkRoomRead,
  apiRejectProposal,
  apiSendMessage,
  apiTutorConfirmProposal,
  apiTutorDeclineProposal,
  apiWithdrawProposal,
  initialsOf,
} from "../../lib/messagingApi";

const PRESENCE_REFRESH_MS = 30_000;
const POLICY_NOTICE = "Tin này sẽ bị chặn theo chính sách bảo mật: không chia sẻ số điện thoại, email hoặc liên kết mạng xã hội.";
const POLICY_NOTICE_MS = 3000;

const ROLE_LABELS = { PARENT: "Phụ huynh", TUTOR: "Gia sư", STAFF: "Nhân viên hỗ trợ" };

/** Nhãn vai trò của người đang xem, dùng trong danh sách người tham gia. */
function viewerSelfRole(viewer) {
  return viewer === "TUTOR" ? "Gia sư (Bạn)" : viewer === "STAFF" ? "Nhân viên (Bạn)" : "Phụ huynh (Bạn)";
}

/** Modal thông tin cuộc trò chuyện: người tham gia, kết nối 3 bên (nếu có nhân viên hỗ trợ) và trạng thái phòng. */
function ParticipantsPanel({ detail, participants, viewer, onClose }) {
  const room = detail?.room;
  const counterpart = room?.counterpart;
  const loadedPeople = Array.isArray(participants) ? participants.filter(Boolean) : [];
  const others = loadedPeople.length ? loadedPeople : counterpart ? [{ ...counterpart, online: false }] : [];
  const staff = others.find((p) => p.role === "STAFF");

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-label="Thông tin cuộc trò chuyện" onClick={onClose}>
      <div className="max-h-[min(640px,100%)] w-full max-w-[420px] overflow-y-auto rounded-2xl bg-card p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-1 flex items-start justify-between gap-3">
          <p className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <MessageCircleQuestion size={19} className="text-blue-700" /> Thông tin cuộc trò chuyện
          </p>
          <button type="button" onClick={onClose} aria-label="Đóng"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-slate-500 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:hover:bg-slate-800"><X size={16} /></button>
        </div>
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">Chi tiết đoạn chat và những người đang tham gia.</p>

        {staff && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 dark:border-blue-900/40 dark:bg-blue-950/30">
            <Users size={18} className="mt-0.5 shrink-0 text-blue-700 dark:text-blue-300" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Kết nối 3 bên</p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">Nhân viên trung tâm cùng đồng hành trong đoạn chat này để hỗ trợ khi cần.</p>
            </div>
          </div>
        )}

        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Người tham gia</p>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar initials="B" size="lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">Bạn</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{viewerSelfRole(viewer)}</p>
            </div>
          </div>
          {others.map((person) => (
            <div key={`${person.role}-${person.userId}`} className="flex items-center gap-3">
              <span className="relative shrink-0">
                <Avatar initials={initialsOf(person.fullName)} src={person.avatarUrl} size="lg" />
                {person.online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{person.fullName || "Chưa cập nhật tên"}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{ROLE_LABELS[person.role] || "Thành viên"}{person.online && " · Đang online"}</p>
                {person.role === "STAFF" && <p className="mt-0.5 text-[11px] text-slate-400">Hỗ trợ lịch học, học phí và xác nhận thông tin.</p>}
              </div>
            </div>
          ))}
        </div>

        <div className="my-4 border-t border-border" />
        <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
          <CalendarDays size={18} className="shrink-0 text-blue-700 dark:text-blue-300" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Hoạt động gần nhất</p>
            <p className="font-semibold text-slate-900 dark:text-white">{room?.lastMessageAt ? new Date(room.lastMessageAt).toLocaleString("vi-VN") : "Chưa có tin nhắn"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Thẻ giới thiệu ở đầu đoạn chat: trạng thái kết nối, người tham gia và gợi ý nội dung có thể trao đổi. */
function RoomIntroCard({ detail, viewer, participants }) {
  const room = detail.room;
  const counterpart = room.counterpart;
  const staff = participants?.find((p) => p.role === "STAFF");
  const status = room.disabled
    ? { label: "Đã bị vô hiệu", dot: "bg-rose-500" }
    : !room.writable
    ? { label: "Đã khóa", dot: "bg-slate-400" }
    : { label: "Đã kết nối", dot: "bg-emerald-500" };
  const modeLabel = detail.classInfo?.teachingMode ? CLASS_MODE_LABEL[detail.classInfo.teachingMode] : null;

  return (
    <div className="mx-auto mb-5 w-full max-w-[560px] rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
      <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
        <span className={clsx("h-2 w-2 rounded-full", status.dot)} /> {status.label}
      </span>
      <p className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
        {staff ? "Phòng trao đổi có nhân viên đồng hành" : `Bắt đầu trò chuyện với ${ROLE_LABELS[counterpart.role] === "Gia sư" ? "gia sư" : "phụ huynh"}`}
      </p>
      <div className="mb-4 flex flex-wrap items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-1.5">
          <Avatar initials="B" size="md" />
          <p className="text-xs font-semibold text-slate-900 dark:text-white">Bạn</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{viewerSelfRole(viewer).replace(" (Bạn)", "")}</p>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <Avatar initials={initialsOf(counterpart.fullName)} src={counterpart.avatarUrl} size="md" />
          <p className="max-w-[96px] truncate text-xs font-semibold text-slate-900 dark:text-white">{counterpart.fullName}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{ROLE_LABELS[counterpart.role] || "Thành viên"}</p>
        </div>
        {staff && (
          <div className="flex flex-col items-center gap-1.5">
            <Avatar initials={initialsOf(staff.fullName)} src={staff.avatarUrl} size="md" />
            <p className="max-w-[96px] truncate text-xs font-semibold text-slate-900 dark:text-white">{staff.fullName}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Nhân viên</p>
          </div>
        )}
      </div>
      <div className="mb-4 rounded-xl bg-blue-50/70 p-3.5 text-left dark:bg-blue-950/20">
        <p className="mb-2 text-xs text-slate-600 dark:text-slate-300">Bạn có thể dùng đoạn chat này để:</p>
        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
          <li className="flex items-center gap-2"><CalendarCheck2 size={15} className="shrink-0 text-blue-700 dark:text-blue-300" /> Trao đổi lịch học phù hợp</li>
          <li className="flex items-center gap-2"><FileText size={15} className="shrink-0 text-blue-700 dark:text-blue-300" /> Gửi và theo dõi hợp đồng lớp học</li>
          <li className="flex items-center gap-2"><ShieldCheck size={15} className="shrink-0 text-blue-700 dark:text-blue-300" /> Xác nhận thông tin trước khi bắt đầu</li>
        </ul>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <MapPin size={14} /> {modeLabel || (room.classRequestId ? "Theo tin đăng" : "Nhắn tin trực tiếp")}
      </span>
      {viewer === "PARENT" && (
        <p className="mt-4 flex items-start gap-1.5 text-left text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck size={13} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          Vì an toàn của gia đình, không chia sẻ số điện thoại hoặc địa chỉ nhà cho gia sư.
        </p>
      )}
    </div>
  );
}

/** "28/09" nếu khác năm hiện tại thì thêm năm; dùng làm vạch chia ngày giữa các nhóm tin. */
function dayKey(iso) {
  const d = new Date(iso);
  return d.toDateString();
}
function dayLabel(iso) {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: sameYear ? undefined : "numeric" });
}

/** Nhãn cho tin riêng, theo người đang xem. */
function privateLabel(audience, viewer) {
  if (viewer !== "STAFF") return "Riêng tư · chỉ bạn và trung tâm thấy";
  return audience === AUDIENCE.PARENT ? "Riêng với phụ huynh" : "Riêng với gia sư";
}

const formatClock = (iso) => (iso ? new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "");

/** Cắt nội dung thành các đoạn thường/vi phạm để tô đỏ phần bị chặn. */
function highlight(text, violations) {
  const spans = [...violations].sort((a, b) => a.start - b.start);
  const parts = [];
  let cursor = 0;
  for (const v of spans) {
    if (v.start < cursor) continue;
    if (v.start > cursor) parts.push({ text: text.slice(cursor, v.start), bad: false });
    parts.push({ text: text.slice(v.start, v.end), bad: true });
    cursor = v.end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), bad: false });
  return parts;
}

/**
 * Phòng chat dùng chung cho phụ huynh, gia sư và nhân viên. Nơi dùng phải đặt `key={roomId}` để bản nháp và
 * người nhận không mang sang phòng khác. Nhân viên chỉ nhắn được khi `canPost`
 * (nhân viên hỗ trợ phụ trách hoặc Quản trị viên). `refreshTick` tăng mỗi khi backend báo có thay đổi trong phòng này.
 * `focusMessage` ({ messageId, nonce }, chỉ nhân viên): mở lại đúng tin đó, thường là tin bị chặn.
 */
export default function ChatRoom({ roomId, viewer, token, canPost = false, refreshTick = 0, onChanged, onUnavailable, onDelete, focusMessage = null }) {
  const toast = useToast();
  const [detail, setDetail] = useState(null);
  const [messages, setMessages] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [violations, setViolations] = useState([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [openProposalId, setOpenProposalId] = useState(null);
  const [showProposalList, setShowProposalList] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [showParticipants, setShowParticipants] = useState(false);
  const [audience, setAudience] = useState(AUDIENCE.ALL);
  const [disabledNotice, setDisabledNotice] = useState("");
  // Đang xem trang quanh một tin cũ (không phải tin mới nhất); khi đó không trộn tin realtime để khỏi hở giữa chừng.
  const [viewingOld, setViewingOld] = useState(false);
  const viewingOldRef = useRef(false);
  const [highlightId, setHighlightId] = useState(null);
  // Giữ callback trong ref: trang cha tạo hàm mới sau mỗi lần vẽ lại cũng không được làm phòng tải lại từ đầu.
  const onChangedRef = useRef(onChanged);
  useEffect(() => {
    onChangedRef.current = onChanged;
  });
  const notifyChanged = useCallback(() => onChangedRef.current?.(), []);
  const onUnavailableRef = useRef(onUnavailable);
  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
  });
  const listRef = useRef(null);
  const stickToBottom = useRef(true);

  const room = detail?.room;
  const readOnly = viewer === "STAFF";
  const writable = viewer === "STAFF" ? Boolean(room?.writable && canPost) : room?.writable;
  // Phụ huynh/gia sư chỉ thấy lựa chọn trả lời riêng khi đã có tin riêng trong đoạn chat.
  const showAudience = viewer === "STAFF" || audience !== AUDIENCE.ALL || messages.some((m) => m.audience);

  const mergeLatest = useCallback((items) => {
    setMessages((previous) => {
      const byId = new Map(previous.map((m) => [m.id, m]));
      items.forEach((m) => byId.set(m.id, m));
      return [...byId.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    });
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [roomDetail, page] = await Promise.all([apiGetRoom(roomId, token), apiGetMessages(roomId, { token })]);
      setDetail(roomDetail);
      const items = Array.isArray(page?.items) ? page.items : [];
      setMessages(items);
      setNextCursor(page?.nextCursor || null);
      viewingOldRef.current = false;
      setViewingOld(false);
      setError("");
      setDisabledNotice("");
      if (!readOnly) apiMarkRoomRead(roomId, token).then(() => { refreshNotifications(); notifyChanged(); }).catch(() => {});
    } catch (e) {
      if (e.code === CHAT_ROOM_DISABLED) {
        setDetail(null);
        setMessages([]);
        setDisabledNotice(e.message);
      } else {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  }, [roomId, token, readOnly, notifyChanged]);

  useEffect(() => {
    setLoading(true);
    setDetail(null);
    setMessages([]);
    setDisabledNotice("");
    loadAll();
  }, [loadAll]);

  // Trạng thái online của ba người: tải lại định kỳ và khi phòng có thay đổi (ví dụ vừa được gán nhân viên hỗ trợ).
  useEffect(() => {
    let active = true;
    const load = () => apiGetParticipants(roomId, token)
      .then((list) => active && setParticipants(Array.isArray(list) ? list : []))
      .catch(() => {});
    load();
    const timer = setInterval(load, PRESENCE_REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [roomId, token, refreshTick]);

  // Có sự kiện realtime hoặc vừa kết nối lại: kéo tin mới nhất bằng REST để bắt kịp.
  useEffect(() => {
    if (refreshTick === 0) return;
    // Phòng vừa được mở lại thì tải toàn bộ như lần đầu.
    if (disabledNotice) {
      loadAll();
      return;
    }
    Promise.all([apiGetRoom(roomId, token), apiGetMessages(roomId, { token })])
      .then(([roomDetail, page]) => {
        setDetail(roomDetail);
        if (!viewingOldRef.current) mergeLatest(Array.isArray(page?.items) ? page.items : []);
        if (!readOnly) apiMarkRoomRead(roomId, token).then(() => { refreshNotifications(); notifyChanged(); }).catch(() => {});
      })
      .catch((e) => {
        if (e.code === CHAT_ROOM_DISABLED) loadAll();
        // Nhân viên hỗ trợ vừa bị chuyển đoạn chat đi: báo cho trang cha đóng phòng này.
        if (e.code === CHAT_ROOM_NOT_FOUND) onUnavailableRef.current?.();
      });
    // Chỉ chạy khi có sự kiện mới; disabledNotice đổi thì không cần tải lại.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick, roomId, token, mergeLatest, readOnly, notifyChanged]);

  // Chỉ cuộn khung tin nhắn; scrollIntoView sẽ kéo theo cả trang làm trôi phần đầu phòng chat.
  useEffect(() => {
    const el = listRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  // Mở lại một tin cụ thể: có sẵn trong danh sách thì cuộn tới, chưa có thì tải trang quanh tin đó.
  useEffect(() => {
    if (!focusMessage?.messageId || loading || !detail) return undefined;
    let active = true;
    const target = focusMessage.messageId;
    const reveal = () => {
      stickToBottom.current = false;
      setHighlightId(target);
      requestAnimationFrame(() => document.getElementById(`msg-${target}`)?.scrollIntoView({ block: "center", behavior: "smooth" }));
    };
    if (messages.some((m) => m.id === target)) {
      reveal();
    } else {
      apiGetMessages(roomId, { around: target, token })
        .then((page) => {
          if (!active) return;
          setMessages(Array.isArray(page?.items) ? page.items : []);
          setNextCursor(page?.nextCursor || null);
          viewingOldRef.current = true;
          setViewingOld(true);
          reveal();
        })
        .catch((e) => active && setError(e.message));
    }
    const timer = setTimeout(() => active && setHighlightId(null), 4000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // Chỉ chạy khi người dùng chọn tin mới (nonce đổi) hoặc phòng vừa tải xong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMessage?.nonce, loading, Boolean(detail)]);

  function backToLatest() {
    stickToBottom.current = true;
    setHighlightId(null);
    loadAll();
  }

  // Chỉ nhân viên (tin vi phạm vẫn bị chặn) mới được tô đỏ khi đang gõ; phụ huynh và gia sư chỉ bị kiểm tra lúc bấm gửi.
  useEffect(() => {
    if (!writable || viewer !== "STAFF" || !draft.trim()) {
      setViolations([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      apiCheckMessage(roomId, draft, token)
        .then((result) => setViolations(result.violations || []))
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [draft, roomId, token, writable, viewer]);

  async function loadOlder() {
    if (!nextCursor) return;
    setLoadingOlder(true);
    stickToBottom.current = false;
    try {
      const page = await apiGetMessages(roomId, { before: nextCursor, token });
      mergeLatest(Array.isArray(page?.items) ? page.items : []);
      setNextCursor(page?.nextCursor || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function send(e) {
    e.preventDefault();
    // Tin chứa thông tin liên hệ vẫn gửi được: backend ẩn với bên kia (người gửi thấy "đã bị xóa") và báo nhân viên hỗ trợ.
    // Nhân viên nhắn tin vi phạm thì vẫn bị chặn (422).
    if (!draft.trim() || sending) return;
    setSending(true);
    setSendError("");
    try {
      const item = await apiSendMessage(roomId, draft.trim(), token, audience);
      stickToBottom.current = true;
      // Đang xem trang tin cũ thì tải lại từ tin mới nhất để tin vừa gửi không bị hở giữa chừng.
      if (viewingOldRef.current) await loadAll();
      else mergeLatest([item]);
      setDraft("");
      setViolations([]);
      if (item?.blocked) toast.warning(POLICY_NOTICE, { duration: POLICY_NOTICE_MS });
      notifyChanged();
    } catch (err) {
      if (err.status === 422 && Array.isArray(err.result)) {
        // Nhân viên gửi tin vi phạm: tô đỏ phần vi phạm và báo bằng popup ngắn.
        setViolations(err.result);
        toast.warning(POLICY_NOTICE, { duration: POLICY_NOTICE_MS });
      } else {
        setSendError(err.message);
      }
      if (err.code === CHAT_ROOM_DISABLED) await loadAll();
    } finally {
      setSending(false);
    }
  }

  async function handleAccept(proposal) {
    try {
      const result = await apiAcceptProposal(proposal.id, token);
      toast.success(result.finalized
        ? "Đã tạo lớp dạy thử. Gia sư sẽ liên hệ để thực hiện buổi dạy thử."
        : "Đã ký hợp đồng, đang chờ gia sư xác nhận để tạo lớp dạy thử.");
      await loadAll();
      notifyChanged();
    } catch (err) {
      // Tải lại trước rồi mới báo lỗi, vì tải lại thành công sẽ xóa thông báo lỗi đang hiện.
      await loadAll();
      setError(err.message);
      throw err;
    }
  }

  async function handleReject(proposal, reason) {
    await apiRejectProposal(proposal.id, reason || null, token);
    await loadAll();
  }

  async function handleWithdraw(proposal, reason) {
    await apiWithdrawProposal(proposal.id, reason, token);
    await loadAll();
  }

  async function handleTutorConfirm(proposal) {
    try {
      const result = await apiTutorConfirmProposal(proposal.id, token);
      toast.success(result.finalized
        ? "Đã tạo lớp dạy thử. Vui lòng liên hệ phụ huynh để sắp xếp buổi dạy thử."
        : "Đã xác nhận hợp đồng, đang chờ phụ huynh ký.");
      await loadAll();
      notifyChanged();
    } catch (err) {
      await loadAll();
      setError(err.message);
      throw err;
    }
  }

  async function handleTutorDecline(proposal, reason) {
    await apiTutorDeclineProposal(proposal.id, reason || null, token);
    await loadAll();
  }

  const parts = useMemo(() => highlight(draft, violations), [draft, violations]);
  const quickReplies = ["Em muốn hỏi thêm về lịch học", "Cảm ơn gia sư, em đã nắm được", "Gia sư có thể tư vấn giúp em không?"];

  if (loading) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-500"><Loader2 size={18} className="mr-2 animate-spin" /> Đang tải cuộc trò chuyện...</div>;
  }
  if (disabledNotice) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center" role="status">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-950/40">
          <Lock size={22} className="text-rose-600 dark:text-rose-400" />
        </div>
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{disabledNotice}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Bạn không thể xem hoặc gửi tin trong đoạn chat này.</p>
      </div>
    );
  }
  if (!detail) {
    return <div className="p-6 text-sm text-rose-600 dark:text-rose-400" role="alert">{error || "Không tìm thấy phòng chat."}</div>;
  }

  const parentInfo = detail.parent;
  const tutorName = participants.find((p) => p.role === "TUTOR")?.fullName
    || (viewer === "PARENT" ? room?.counterpart?.fullName : null);
  const parentName = participants.find((p) => p.role === "PARENT")?.fullName
    || (viewer !== "PARENT" ? parentInfo?.fullName : null);

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <ChatRoomHeader detail={detail} viewer={viewer} participants={participants}
        onCreateProposal={() => setShowProposalForm(true)} onShowProposals={() => setShowProposalList(true)} onDelete={onDelete}
        onToggleParticipants={() => setShowParticipants((open) => !open)} participantsOpen={showParticipants}
        hideParentInfo={viewer === "STAFF"} />

      {showParticipants && <ParticipantsPanel detail={detail} participants={participants} viewer={viewer} onClose={() => setShowParticipants(false)} />}

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50/70 px-5 py-5 dark:bg-slate-950/20"
        onScroll={(e) => {
          const el = e.currentTarget;
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}>
        {/* Luôn cao hơn khung 1px để overscroll-contain có tác dụng cả khi ít tin nhắn. */}
        <div className="min-h-[calc(100%+1px)]">
        {!nextCursor && <RoomIntroCard detail={detail} viewer={viewer} participants={participants} />}
        {nextCursor && (
          <div className="mb-3 flex justify-center">
            <Button variant="ghost" size="sm" className="cursor-pointer" onClick={loadOlder} disabled={loadingOlder}>
              {loadingOlder ? <Loader2 size={14} className="animate-spin" /> : <ChevronUp size={14} />} Xem tin cũ hơn
            </Button>
          </div>
        )}
        {messages.length === 0 && <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện.</p>}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const showDateDivider = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
          const divider = showDateDivider && (
            <div key={`div-${m.id}`} className="my-4 flex justify-center">
              <span className="rounded-full border border-border bg-card px-3 py-1.5 text-[11px] text-slate-500 dark:text-slate-400">{dayLabel(m.createdAt)}</span>
            </div>
          );

          if (m.type === "SYSTEM") {
            return (
              <div key={m.id}>
                {divider}
                <div className="my-2 flex justify-center">
                  <span className="max-w-[90%] rounded-full border border-border bg-card px-3.5 py-1.5 text-center text-xs text-slate-500 dark:text-slate-400">{m.text}</span>
                </div>
              </div>
            );
          }
          const fromTutor = m.senderRole === "TUTOR";
          const fromStaff = m.senderRole === "STAFF";
          // Phụ huynh và gia sư: tin của mình nằm bên phải (xanh), tin nhận được bên trái. Nhân viên giữ cách cũ: gia sư và nhân viên bên phải.
          const mine = viewer === "STAFF" ? false : m.senderRole === viewer;
          const alignRight = viewer === "STAFF" ? fromTutor || fromStaff : mine;
          const avatar = <Avatar initials={initialsOf(mine ? "Bạn" : m.senderName || "?")} size="sm" />;
          if (m.type === "PROPOSAL" && m.proposal) {
            return (
              <div key={m.id} className="mt-4">
                {divider}
                <div className={clsx("flex flex-col", alignRight ? "items-end" : "items-start")}>
                  <p className="mb-1.5 text-xs text-slate-500 dark:text-slate-400"><strong className="font-semibold text-slate-700 dark:text-slate-200">{mine ? "Bạn" : (m.senderName || "Thành viên")}</strong> · {ROLE_LABELS[m.senderRole] || "Thành viên"}</p>
                  <ProposalChip proposal={m.proposal} onOpen={setOpenProposalId} />
                </div>
              </div>
            );
          }
          return (
            <div key={m.id} className="mt-4">
              {divider}
              <div className={clsx("flex flex-col", alignRight ? "items-end" : "items-start")}>
                <p className="mb-1.5 text-xs text-slate-500 dark:text-slate-400"><strong className="font-semibold text-slate-700 dark:text-slate-200">{mine ? "Bạn" : (m.senderName || "Thành viên")}</strong> · {ROLE_LABELS[m.senderRole] || "Thành viên"}</p>
                <div id={`msg-${m.id}`} className={clsx("flex items-end gap-2.5 rounded-2xl transition-colors duration-700",
                  alignRight ? "flex-row-reverse" : "flex-row",
                  highlightId === m.id && "bg-amber-100/70 ring-2 ring-amber-300 dark:bg-amber-900/20 dark:ring-amber-700/60")}>
                  {avatar}
                  <div className={clsx("max-w-[min(75%,480px)] rounded-2xl px-3.5 py-2.5 text-sm",
                    m.blocked
                      ? "bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                      : mine
                      ? "rounded-br-[4px] bg-primary text-primary-foreground"
                      : fromStaff
                      ? "bg-emerald-50 text-slate-900 dark:bg-emerald-950/40 dark:text-slate-100"
                      : fromTutor && viewer === "STAFF"
                      ? "bg-blue-50 text-slate-900 dark:bg-blue-950/40 dark:text-slate-100"
                      : "border border-border bg-card text-card-foreground",
                    !mine && !m.blocked && !fromStaff && !(fromTutor && viewer === "STAFF") && "rounded-bl-[4px]",
                    m.audience > 0 && !m.blocked && "border border-dashed !border-violet-400 dark:!border-violet-600",
                    m.blocked && "border border-rose-300 dark:border-rose-800/60")}>
                    {m.blocked && viewer === "STAFF" && (
                      <p className="mb-1">
                        <Badge tone="rose" size="xs"><Ban size={11} /> Đã chặn · {m.senderRole === "PARENT" ? "gia sư" : "phụ huynh"} không thấy tin này</Badge>
                      </p>
                    )}
                    {m.audience > 0 && !m.blocked && (
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                        <Lock size={11} /> {privateLabel(m.audience, viewer)}
                      </p>
                    )}
                    {m.blocked && viewer !== "STAFF" ? (
                      <p className="flex items-center gap-1.5 italic text-rose-700 dark:text-rose-300"><EyeOff size={14} /> {m.text}</p>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">{m.text}</p>
                    )}
                    <p className={clsx("mt-1 text-right font-mono text-[10px]", mine ? "text-white/70" : "text-slate-400")}>{formatClock(m.createdAt)}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      </div>

      {viewingOld && (
        <div className="flex shrink-0 justify-center border-t border-slate-200 py-2 dark:border-slate-800">
          <Button variant="outline" size="sm" className="cursor-pointer" onClick={backToLatest}>
            <ArrowDown size={14} /> Về tin mới nhất
          </Button>
        </div>
      )}

      {error && <p role="alert" className="px-4 pb-2 text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {writable && (
        <form onSubmit={send} className="shrink-0 border-t border-border bg-card p-3.5">
          {viewer === "PARENT" && violations.length === 0 && !draft && messages.length === 0 && (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
              {quickReplies.map((reply) => (
                <button key={reply} type="button" onClick={() => setDraft(reply)}
                  className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-slate-500 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-400 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-300">{reply}</button>
              ))}
            </div>
          )}
          {violations.length > 0 && (
            <div className="mb-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-sm dark:border-rose-800/40 dark:bg-rose-950/40" role="alert">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400">
                <AlertTriangle size={13} /> {POLICY_NOTICE}
              </p>
              <p className="whitespace-pre-wrap break-words text-slate-800 dark:text-slate-200">
                {parts.map((part, i) => part.bad
                  ? <mark key={i} className="rounded bg-rose-200 px-0.5 text-rose-900 dark:bg-rose-900/60 dark:text-rose-100">{part.text}</mark>
                  : <span key={i}>{part.text}</span>)}
              </p>
            </div>
          )}
          {sendError && violations.length === 0 && <p className="mb-2 text-xs text-rose-600 dark:text-rose-400" role="alert">{sendError}</p>}
          {showAudience && <AudiencePicker viewer={viewer} value={audience} onChange={setAudience} />}
          <div className="flex items-end gap-2.5">
            <textarea
              rows={1}
              maxLength={2000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(e);
                }
              }}
              placeholder="Nhập tin nhắn…"
              className="h-11 min-h-[44px] flex-1 resize-none rounded-[10px] border border-border bg-background px-3.5 py-[11px] text-sm text-foreground placeholder:text-muted-foreground focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button type="submit" aria-label="Gửi tin nhắn" disabled={!draft.trim() || sending}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-blue-700 text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
              {sending ? <Loader2 size={17} className="animate-spin" /> : <SendHorizontal size={17} />}
            </button>
          </div>
        </form>
      )}

      {viewer === "STAFF" && !room.disabled && !canPost && (
        <p className="shrink-0 border-t border-slate-200 p-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {room.assignedStaffId
            ? "Chỉ nhân viên hỗ trợ phụ trách hoặc Quản trị viên được nhắn và xem tin riêng trong đoạn chat này."
            : "Đoạn chat chưa có nhân viên hỗ trợ phụ trách. Hệ thống sẽ tự gán trong vòng một phút."}
        </p>
      )}

      {openProposalId && (() => {
        const proposal = messages.find((m) => m.proposal?.id === openProposalId)?.proposal;
        return proposal ? (
          <ProposalDetailModal proposal={proposal} viewer={viewer} token={token} tutorName={tutorName} parentName={parentName}
            onAccept={handleAccept} onReject={handleReject} onWithdraw={handleWithdraw}
            onTutorConfirm={handleTutorConfirm} onTutorDecline={handleTutorDecline}
            onClose={() => setOpenProposalId(null)} />
        ) : null;
      })()}

      {showProposalList && (
        <ProposalListModal roomId={roomId} viewer={viewer} token={token} refreshTick={refreshTick} tutorName={tutorName} parentName={parentName}
          onAccept={handleAccept} onReject={handleReject} onWithdraw={handleWithdraw}
          onTutorConfirm={handleTutorConfirm} onTutorDecline={handleTutorDecline}
          onClose={() => setShowProposalList(false)} />
      )}

      {showProposalForm && (
        <ProposalForm
          roomId={roomId}
          token={token}
          childrenOfParent={parentInfo?.children || []}
          parentProvince={parentInfo?.province}
          parentWard={parentInfo?.ward}
          defaultClassType={detail.classInfo?.durationType}
          onClose={() => setShowProposalForm(false)}
          onCreated={() => {
            setShowProposalForm(false);
            loadAll();
            notifyChanged();
          }}
        />
      )}
    </div>
  );
}
