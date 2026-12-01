import { CalendarDays, IdCard, LayoutDashboard, LineChart, Lock, NotebookPen, RotateCcw, Search, Settings, Users, MessageCircle } from "lucide-react";

export function getStudentMenu({ isMatched, hasPendingApproval }) {
  const locked = !isMatched;
  return [
    { to: "/student/marketplace", label: "Khám phá Gia sư", icon: Search },
    { to: "/student/chat", label: "Hộp thư", icon: MessageCircle, badge: hasPendingApproval ? "1" : null },
    { to: "/student", label: "Tổng quan LMS", icon: LayoutDashboard, end: true, locked },
    { to: "/student/classes", label: "Lớp học của tôi", icon: Users, locked },
    { to: "/student/schedule", label: "Lịch học", icon: CalendarDays, locked },
    { to: "/student/exercises", label: "Bài tập & kiểm tra", icon: NotebookPen, locked },
    { to: "/student/spaced-repetition", label: "Ôn tập ngắt quãng", icon: RotateCcw, locked },
    { to: "/student/progress", label: "Kết quả & tiến bộ", icon: LineChart, locked },
    { to: "/student/profile", label: "Trang cá nhân", icon: IdCard },
    { to: "/student/settings", label: "Cài đặt", icon: Settings },
  ];
}

export { Lock };
