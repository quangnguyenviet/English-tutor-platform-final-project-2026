import { CheckCheck } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import NotificationList from "../../components/notifications/NotificationList";
import { useNotifications } from "../../components/notifications/useNotifications";

/** Trang thông báo của gia sư, cùng dữ liệu với mục Thông báo trong menu. */
export default function TutorNotifications() {
  const { items, error, unread, openItem, markAll } = useNotifications();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader className="!mb-0" eyebrow="Gia sư" title="Thông báo" description="Bấm vào thông báo để mở đúng nội dung liên quan." />
      {unread > 0 && (
        <div className="flex justify-end">
          <Button size="sm" variant="outline" className="cursor-pointer" onClick={markAll}>
            <CheckCheck size={15} /> Đánh dấu đã đọc tất cả
          </Button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      <Card className="overflow-hidden !p-0">
        <NotificationList items={items} onOpen={openItem} />
      </Card>
    </div>
  );
}
