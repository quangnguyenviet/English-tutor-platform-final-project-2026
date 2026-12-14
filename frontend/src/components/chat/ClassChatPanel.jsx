import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Send } from "lucide-react";
import Avatar from "../ui/Avatar";
import Card from "../ui/Card";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../notifications/useNotifications";
import { apiListClassMessages, apiSendClassMessage } from "../../lib/classChatApi";

const POLL_MS = 4000;

function initialsOf(name = "") {
  return name.trim().split(/\s+/).slice(-2).map((p) => p.charAt(0).toUpperCase()).join("") || "?";
}

function timeLabel(iso) {
  return new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Khung chat học sinh – gia sư của một lớp (lấy tin từ server, thăm dò định kỳ).
 * myRole: "STUDENT" | "TUTOR"; peerName/peerAvatar/peerLink mô tả người đối diện.
 */
export default function ClassChatPanel({ classId, myRole, peerName, peerRole, peerAvatar, peerLink, embedded = false }) {
  const { token } = useAuth();
  const { unreadCountOf, markTypeRead } = useNotifications();
  const unreadHere = unreadCountOf("CLASS_CHAT", classId);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const fresh = await apiListClassMessages(token, classId);
      if (Array.isArray(fresh)) {
        // Thay toàn bộ 50 tin mới nhất; chỉ cập nhật khi có thay đổi để khung không nhảy.
        setMessages((prev) => {
          const same = prev.length === fresh.length && prev[prev.length - 1]?.id === fresh[fresh.length - 1]?.id;
          return same ? prev : fresh;
        });
      }
      setError("");
    } catch (err) {
      setError(err.message || "Không tải được tin nhắn.");
    }
  }, [token, classId]);

  useEffect(() => {
    setMessages([]);
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  // Đang mở khung chat thì thông báo tin nhắn của lớp này coi như đã đọc.
  useEffect(() => {
    if (unreadHere > 0) markTypeRead("CLASS_CHAT", classId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unreadHere, classId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const sent = await apiSendClassMessage(token, classId, text);
      setMessages((prev) => (prev.some((p) => p.id === sent.id) ? prev : [...prev, sent]));
      setInput("");
      setError("");
    } catch (err) {
      setError(err.message || "Không gửi được tin nhắn.");
    } finally {
      setSending(false);
    }
  }

  const linkCls = "cursor-pointer rounded-full transition-shadow hover:ring-2 hover:ring-blue-400";
  const header = (
    <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
      {peerLink ? (
        <Link to={peerLink} title="Xem trang cá nhân" aria-label={`Xem trang cá nhân ${peerName}`} className={linkCls}>
          <Avatar src={peerAvatar} initials={initialsOf(peerName)} size="sm" />
        </Link>
      ) : (
        <Avatar src={peerAvatar} initials={initialsOf(peerName)} size="sm" />
      )}
      <div>
        {peerLink ? (
          <Link to={peerLink} className="text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400">{peerName}</Link>
        ) : (
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{peerName}</p>
        )}
        <p className="text-xs text-slate-500 dark:text-slate-400">{peerRole}</p>
      </div>
    </div>
  );

  return (
    <Card className={embedded ? "flex h-full min-h-0 flex-col overflow-hidden rounded-none border-0 p-0 shadow-none" : "flex h-[calc(100dvh-16rem)] min-h-[420px] flex-col overflow-hidden p-0"}>
      {header}

      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950">
        {messages.length === 0 && !error && (
          <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Chưa có tin nhắn. Hãy gửi lời chào.
          </p>
        )}
        {messages.map((msg) => {
          const mine = msg.senderRole === myRole;
          return (
            <div key={msg.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${
                  mine
                    ? "rounded-tr-sm bg-blue-600 text-white"
                    : "rounded-tl-sm border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {msg.content}
              </div>
              <span className="mt-0.5 px-1 font-mono text-[10px] text-slate-400">{timeLabel(msg.createdAt)}</span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {error && <p role="alert" className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-400">{error}</p>}

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          placeholder={`Nhắn cho ${peerName}...`}
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Gửi <Send size={14} />
        </button>
      </form>
    </Card>
  );
}
