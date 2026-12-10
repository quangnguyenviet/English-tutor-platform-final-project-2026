import { Banknote, CalendarDays, IdCard, LayoutDashboard, MessageCircle, Search, Settings, Users } from "lucide-react";
import { ListChecks, Video } from "lucide-react";

export const tutorLibraryMenu = [
  { to: "/tutor/library/exercises", label: "Kho bài tập", icon: ListChecks },
  { to: "/tutor/library/materials", label: "Kho video & tài liệu", icon: Video },
];

export function getTutorMenu({ unreadChatRooms } = {}) {
  return [
    { to: "/tutor", label: "Tổng quan", icon: LayoutDashboard, end: true },
    { to: "/tutor/messages", label: "Tin nhắn", icon: MessageCircle, badge: unreadChatRooms > 9 ? "9+" : unreadChatRooms || undefined },
    {
      to: "/tutor/available-classes",
      label: "Lớp cần gia sư",
      icon: Search,
      collapsible: true,
      children: [
        { to: "/tutor/available-classes", label: "Bảng tin lớp cần gia sư" },
        { to: "/tutor/available-classes?tab=applications", label: "Đơn ứng tuyển của tôi" },
      ],
    },
    {
      to: "/tutor/classes",
      label: "Lớp học của tôi",
      icon: Users,
      collapsible: true,
      children: [
        { to: "/tutor/classes", label: "Tất cả" },
        { to: "/tutor/classes?status=TRIAL", label: "Đang dạy thử" },
        { to: "/tutor/classes?status=ACTIVE", label: "Đang hoạt động" },
        { to: "/tutor/classes?status=COMPLETED", label: "Đã kết thúc" },
        { to: "/tutor/classes?status=CANCELLED", label: "Đã hủy" },
      ],
    },
    { to: "/tutor/schedule", label: "Lịch dạy", icon: CalendarDays },
    { to: "/tutor/payments", label: "Phí nhận lớp", icon: Banknote },
    { to: "/tutor/profile", label: "Hồ sơ", icon: IdCard },
    { to: "/tutor/settings", label: "Cài đặt", icon: Settings },
  ];
}
