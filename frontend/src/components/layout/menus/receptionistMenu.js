import {
  Banknote,
  Bell,
  BookOpenCheck,
  FileWarning,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Settings,
  UserCog,
  Users,
} from "lucide-react";
import { classManagementChildren, classRequestChildren } from "./subMenus";

export function getReceptionistMenu({ pendingMatchCount, pendingComplaintCount, unreadNotifCount, openTrialTaskCount }) {
  return [
    { to: "/receptionist", label: "Tổng quan", icon: LayoutDashboard, end: true },
    {
      to: "/receptionist/class-requests",
      label: "Quản lý lớp cần gia sư",
      icon: Megaphone,
      badge: pendingMatchCount,
      collapsible: true,
      children: classRequestChildren("/receptionist/class-requests", pendingMatchCount),
    },
    { to: "/receptionist/payments", label: "Phí nhận lớp", icon: Banknote },
    { to: "/receptionist/chat", label: "Hội thoại", icon: MessageCircle },
    { to: "/receptionist/tutors", label: "Quản lý gia sư", icon: UserCog },
    { to: "/receptionist/students", label: "Quản lý học sinh", icon: Users },
    { to: "/receptionist/lessons", label: "Theo dõi buổi học", icon: BookOpenCheck },
    {
      to: "/receptionist/class-management",
      label: "Quản lý lớp học",
      icon: Users,
      badge: openTrialTaskCount || undefined,
      collapsible: true,
      children: classManagementChildren("/receptionist/class-management", openTrialTaskCount),
    },
    { to: "/receptionist/complaints", label: "Xử lý khiếu nại", icon: FileWarning, badge: pendingComplaintCount },
    { to: "/receptionist/notifications", label: "Thông báo", icon: Bell, badge: unreadNotifCount },
    { to: "/receptionist/settings", label: "Cài đặt", icon: Settings },
  ];
}
