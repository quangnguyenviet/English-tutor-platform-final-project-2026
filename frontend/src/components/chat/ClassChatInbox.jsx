import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquare } from "lucide-react";
import clsx from "clsx";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import { EmptyState, ErrorBox, SkeletonRows } from "../student/AsyncBlock";
import ClassChatPanel from "./ClassChatPanel";
import { useAuth } from "../../context/AuthContext";
import { apiGetClassChats } from "../../lib/classChatApi";
import { apiGetPublicTutor } from "../../lib/tutorApi";

const initialsOf = (name = "") =>
  name.trim().split(/\s+/).slice(-2).map((p) => p.charAt(0).toUpperCase()).join("") || "?";

/** Hộp tin nhắn tổng hợp các lớp: danh sách bên trái, khung chat bên phải. role: "STUDENT" | "TUTOR". */
export default function ClassChatInbox({ role }) {
  const { token } = useAuth();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [avatar, setAvatar] = useState("");

  useEffect(() => {
    let alive = true;
    if (!token) return undefined;
    apiGetClassChats(token)
      .then((list) => {
        if (!alive) return;
        const items = Array.isArray(list) ? list : [];
        setChats(items);
        setActiveId((prev) => prev ?? items[0]?.classId ?? null);
      })
      .catch((err) => alive && setError(err.message || "Không thể tải danh sách tin nhắn."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [token]);

  const active = chats.find((c) => c.classId === activeId) || null;

  useEffect(() => {
    let alive = true;
    setAvatar("");
    if (active?.peerRole === "TUTOR") {
      apiGetPublicTutor(active.peerId)
        .then((t) => alive && setAvatar(t?.avatarUrl || ""))
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [active?.peerId, active?.peerRole]);

  if (loading) return <SkeletonRows rows={3} />;
  if (error) return <ErrorBox message={error} onRetry={() => window.location.reload()} />;
  if (chats.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="Chưa có cuộc trò chuyện nào"
        description={role === "STUDENT" ? "Khi bạn tham gia lớp học cùng gia sư, cuộc trò chuyện sẽ xuất hiện tại đây." : "Khi có lớp học với học sinh, cuộc trò chuyện sẽ xuất hiện tại đây."}
        action={role === "STUDENT" ? <Button as={Link} to="/student/marketplace" size="sm">Khám phá Gia sư</Button> : null}
      />
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {chats.map((c) => (
          <button
            key={c.classId}
            type="button"
            onClick={() => setActiveId(c.classId)}
            className={clsx(
              "flex w-full cursor-pointer items-center gap-3 border-b border-slate-100 p-3.5 text-left transition-colors last:border-0 dark:border-slate-800",
              c.classId === activeId ? "bg-blue-50 dark:bg-blue-950/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/50",
            )}
          >
            <Avatar initials={initialsOf(c.peerName)} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{c.peerName}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{c.className || `Lớp #${c.classId}`}</p>
            </div>
          </button>
        ))}
      </div>
      {active && (
        <ClassChatPanel
          key={active.classId}
          classId={active.classId}
          myRole={role}
          peerName={active.peerName}
          peerRole={active.peerRole === "TUTOR" ? "Gia sư" : "Học sinh"}
          peerAvatar={avatar}
          peerLink={active.peerRole === "TUTOR" ? `/student/tutors/${active.peerId}` : undefined}
        />
      )}
    </div>
  );
}
