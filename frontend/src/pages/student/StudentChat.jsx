import PageHeader from "../../components/ui/PageHeader";
import ClassChatInbox from "../../components/chat/ClassChatInbox";

export default function StudentChat() {
  return (
    <div className="space-y-4 pb-12">
      <PageHeader
        className="mb-0"
        title="Tin nhắn"
      />
      <ClassChatInbox role="STUDENT" />
    </div>
  );
}
