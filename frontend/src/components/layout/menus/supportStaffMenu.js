import {
  Banknote,
  FileSignature,
  FileWarning,
  GraduationCap,
  Megaphone,
  MessageCircle,
  Users,
} from "lucide-react";
import { classManagementChildren, classRequestChildren } from "./subMenus";

export function getSupportStaffMenu({ pendingMatchCount, pendingComplaintCount, openTrialTaskCount, classRequestCounts }) {
  return [
    {
      to: "/support-staff/class-requests",
      label: "Quản lý lớp cần gia sư",
      icon: Megaphone,
      badge: pendingMatchCount,
      collapsible: true,
      children: classRequestChildren("/support-staff/class-requests", classRequestCounts),
    },
    { to: "/support-staff/payments", label: "Phí nhận lớp", icon: Banknote },
    { to: "/support-staff/contracts", label: "Hợp đồng", icon: FileSignature },
    { to: "/support-staff/chat", label: "Hội thoại", icon: MessageCircle },
    { to: "/support-staff/tutors", label: "Quản lý gia sư", icon: GraduationCap },
    { to: "/support-staff/students", label: "Quản lý học sinh", icon: Users },
    {
      to: "/support-staff/class-management",
      label: "Quản lý lớp học",
      icon: Users,
      badge: openTrialTaskCount || undefined,
      collapsible: true,
      children: classManagementChildren("/support-staff/class-management", openTrialTaskCount),
    },
    { to: "/support-staff/complaints", label: "Xử lý khiếu nại", icon: FileWarning, badge: pendingComplaintCount },
  ];
}
