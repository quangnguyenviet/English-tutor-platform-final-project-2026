import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import ClassChatPanel from "../../components/chat/ClassChatPanel";
import { apiGetPublicTutor } from "../../lib/tutorApi";

export default function StudentClassMessages() {
  const { classId, detail } = useOutletContext();
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    let alive = true;
    if (!detail.tutorId) return undefined;
    apiGetPublicTutor(detail.tutorId)
      .then((t) => alive && setAvatarUrl(t?.avatarUrl || ""))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [detail.tutorId]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tin nhắn</h1>
      <ClassChatPanel
        classId={classId}
        myRole="STUDENT"
        peerName={detail.tutorName}
        peerRole="Gia sư của lớp"
        peerAvatar={avatarUrl}
        peerLink={`/student/tutors/${detail.tutorId}`}
      />
    </div>
  );
}
