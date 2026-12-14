import { useParams } from "react-router-dom";
import ClassChatPanel from "../../components/chat/ClassChatPanel";

export default function TutorClassMessages() {
  const { classId } = useParams();
  return (
    <div className="space-y-5 p-4 lg:p-8">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tin nhắn</h1>
      <ClassChatPanel classId={classId} myRole="TUTOR" peerName="Học sinh của lớp" peerRole="Học sinh" />
    </div>
  );
}
