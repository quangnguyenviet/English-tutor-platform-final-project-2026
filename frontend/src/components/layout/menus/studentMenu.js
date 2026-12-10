import { CalendarDays, FolderOpen, LayoutDashboard, LineChart, Lock, NotebookPen, Search, Users, MessageCircle } from "lucide-react";

const fmt = (n) => (n > 9 ? "9+" : n ? String(n) : undefined);

export function getStudentMenu({ isMatched, badges = {} }) {
  const locked = !isMatched;
  return [
    { to: "/student/marketplace", label: "Khám phá Gia sư", icon: Search },
    { to: "/student/chat", label: "Tin nhắn", icon: MessageCircle, badge: fmt(badges.chat) },
    { to: "/student", label: "Tổng quan LMS", icon: LayoutDashboard, end: true, locked },
    { to: "/student/classes", label: "Lớp học của tôi", icon: Users, locked, badge: fmt(badges.classes) },
    { to: "/student/schedule", label: "Lịch học", icon: CalendarDays, locked, badge: fmt(badges.schedule) },
    { to: "/student/exercises", label: "Bài tập & kiểm tra", icon: NotebookPen, locked, badge: fmt(badges.exercises) },
    { to: "/student/materials", label: "Tài liệu & video", icon: FolderOpen, locked, badge: fmt(badges.materials) },
    { to: "/student/progress", label: "Kết quả & tiến bộ", icon: LineChart, locked },
  ];
}

export { Lock };
