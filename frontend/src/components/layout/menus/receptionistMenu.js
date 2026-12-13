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

export function getReceptionistMenu({ pendingMatchCount, pendingComplaintCount, openTrialTaskCount, classRequestCounts }) {
  return [
    {
      to: "/receptionist/class-requests",
      label: "Quản lý lớp cần gia sư",
      icon: Megaphone,
      badge: pendingMatchCount,
      collapsible: true,
      children: classRequestChildren("/receptionist/class-requests", classRequestCounts),
    },
    { to: "/receptionist/payments", label: "Phí nhận lớp", icon: Banknote },
    { to: "/receptionist/contracts", label: "Hợp đồng", icon: FileSignature },
    { to: "/receptionist/chat", label: "Hội thoại", icon: MessageCircle },
    { to: "/receptionist/tutors", label: "Quản lý gia sư", icon: GraduationCap },
    { to: "/receptionist/students", label: "Quản lý học sinh", icon: Users },
    {
      to: "/receptionist/class-management",
      label: "Quản lý lớp học",
      icon: Users,
      badge: openTrialTaskCount || undefined,
      collapsible: true,
      children: classManagementChildren("/receptionist/class-management", openTrialTaskCount),
    },
    { to: "/receptionist/complaints", label: "Xử lý khiếu nại", icon: FileWarning, badge: pendingComplaintCount },
  ];
}
