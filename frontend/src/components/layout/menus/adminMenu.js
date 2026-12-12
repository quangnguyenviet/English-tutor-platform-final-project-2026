import {
  Activity,
  BarChart2,
  Banknote, HandCoins,
  Bell,
  BookOpenCheck,
  CreditCard,
  FileWarning,
  IdCard,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Settings,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { classManagementChildren, classRequestChildren } from "./subMenus";

export function getAdminMenu({ pendingMatchCount, pendingComplaintCount, pendingRefundCount, unreadNotifCount, classRequestCounts }) {
  return [
    { to: "/admin", label: "Tổng quan", icon: LayoutDashboard, end: true },
    {
      to: "/admin/class-requests",
      label: "Quản lý lớp cần gia sư",
      icon: Megaphone,
      badge: pendingMatchCount,
      collapsible: true,
      children: classRequestChildren("/admin/class-requests", classRequestCounts),
    },
    { to: "/admin/payments", label: "Khoản thu", icon: Banknote },
    { to: "/admin/payouts", label: "Chi cho gia sư", icon: HandCoins },
    { to: "/admin/payment-transactions", label: "Giao dịch thanh toán", icon: CreditCard },
    {
      to: "/admin/chat",
      label: "Hội thoại",
      icon: MessageCircle,
      children: [
        { to: "/admin/chat", label: "Tất cả hội thoại", end: true },
        { to: "/admin/chat?type=DIRECT", label: "Tin nhắn trực tiếp" },
        { to: "/admin/chat?type=APPLICATION", label: "Từ tin đăng" },
      ],
    },
    { to: "/admin/tutors", label: "Quản lý gia sư", icon: UserCog },
    { to: "/admin/students", label: "Quản lý học sinh", icon: Users },
    { to: "/admin/lessons", label: "Theo dõi buổi học", icon: BookOpenCheck },
    {
      to: "/admin/class-management",
      label: "Quản lý lớp học",
      icon: Users,
      collapsible: true,
      children: classManagementChildren("/admin/class-management"),
    },
    { to: "/admin/staff", label: "Quản lý nhân sự", icon: IdCard },
    { to: "/admin/complaints", label: "Xử lý khiếu nại", icon: FileWarning, badge: pendingComplaintCount },
    { to: "/admin/refunds", label: "Hoàn tiền", icon: Wallet, badge: pendingRefundCount },
    { to: "/admin/analytics", label: "Báo cáo & Phân tích", icon: BarChart2 },
    { to: "/admin/notifications", label: "Thông báo", icon: Bell, badge: unreadNotifCount },
    { to: "/admin/logs", label: "Nhật ký hoạt động", icon: Activity },
    { to: "/admin/settings", label: "Cài đặt", icon: Settings },
  ];
}
