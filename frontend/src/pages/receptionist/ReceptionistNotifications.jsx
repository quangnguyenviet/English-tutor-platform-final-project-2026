import { CheckCheck } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import NotificationList from "../../components/notifications/NotificationList";
import { useNotifications } from "../../components/notifications/useNotifications";

/** Trang thông báo của lễ tân (FR-36), cùng dữ liệu với chuông trên thanh đầu trang. */
export default function ReceptionistNotifications() {
  const { items, error, unread, openItem, markAll } = useNotifications();
  return (
    <div className="mx-auto min-h-[100dvh] max-w-3xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader className="!mb-0" eyebrow="Lễ tân" title="Thông báo" description="Bấm vào thông báo để mở đúng đơn cần xử lý." />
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
