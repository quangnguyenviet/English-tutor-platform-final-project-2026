import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, Menu, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import ThemeSwitcher from "../ui/ThemeSwitcher";
import Avatar from "../ui/Avatar";
import NotificationBell from "../notifications/NotificationBell";

import { ROLE_LABELS } from "../../lib/authRoutes";

const roleLabel = ROLE_LABELS;

const routeMeta = {
  admin: {
    "/admin": { label: "Tổng quan" },
    "/admin/class-requests": { label: "Quản lý lớp cần gia sư" },
    "/admin/class-management": { label: "Quản lý lớp học" },
    "/admin/class-management/trial": { label: "Dạy thử" },
    "/admin/class-management/active": { label: "Chính thức" },
    "/admin/class-management/cancelled": { label: "Đã hủy" },
    "/admin/trial-report-tasks": { label: "Dạy thử thất bại cần xử lý" },
    "/admin/people": { label: "Gia sư & học sinh" },
    "/admin/fees": { label: "Phí nhận lớp" },
    "/admin/accounting": { label: "Tổng quan kế toán" },
    "/admin/contracts": { label: "Hợp đồng" },
    "/admin/contract-stats": { label: "Thống kê hợp đồng" },
    "/admin/staff": { label: "Quản lý nhân sự" },
    "/admin/notifications": { label: "Thông báo" },
    "/admin/settings": { label: "Cài đặt" },
  },
  "support-staff": {
    "/support-staff/class-requests": { label: "Quản lý lớp cần gia sư" },
    "/support-staff/class-management": { label: "Quản lý lớp học" },
    "/support-staff/class-management/trial": { label: "Dạy thử" },
    "/support-staff/class-management/active": { label: "Chính thức" },
    "/support-staff/class-management/cancelled": { label: "Đã hủy" },
    "/support-staff/trial-report-tasks": { label: "Dạy thử thất bại cần xử lý" },
  },
  tutor: {
    "/tutor": { label: "Tổng quan" },
    "/tutor/classes": { label: "Lớp học của tôi" },
    "/tutor/classes/:classId": { label: "Chi tiết lớp học" },
    "/tutor/schedule": { label: "Lịch dạy" },
    "/tutor/library/exercises": { label: "Kho bài tập" },
    "/tutor/library/materials": { label: "Kho video & tài liệu" },
    "/tutor/profile": { label: "Hồ sơ năng lực" },
    "/tutor/settings": { label: "Cài đặt" },
  },
  student: {
    "/student": { label: "Tổng quan" },
    "/student/marketplace": { label: "Marketplace Gia sư" },
    "/student/onboarding": { label: "Khai báo Hồ sơ" },
    "/student/chat": { label: "Tin nhắn" },
    "/student/schedule": { label: "Lịch học" },
    "/student/exercises": { label: "Bài tập & kiểm tra" },
    "/student/materials": { label: "Tài liệu & video" },
    "/student/progress": { label: "Kết quả & tiến bộ" },
    "/student/profile": { label: "Trang cá nhân" },
    "/student/settings": { label: "Cài đặt" },
  },
};

const classSubTabs = {
  overview: "Tổng quan",
  schedule: "Lịch dạy",
  path: "Lộ trình học",
  messages: "Tin nhắn",
  exercises: "Bài tập",
  materials: "Tài liệu & video",
  skills: "Quản lý skill",
};

function buildBreadcrumbs(pathname, classId) {
  const crumbs = [];

  if (pathname.startsWith("/admin")) {
    crumbs.push({ label: "Quản trị", to: "/admin" });
  } else if (pathname.startsWith("/tutor")) {
    crumbs.push({ label: "Gia sư", to: "/tutor" });
  } else if (pathname.startsWith("/student")) {
    crumbs.push({ label: "Học sinh", to: "/student" });
  } else if (pathname.startsWith("/support-staff")) {
    crumbs.push({ label: "Nhân viên hỗ trợ", to: "/support-staff" });
  }

  if (classId && pathname.startsWith("/tutor/classes/")) {
    crumbs.push({ label: "Lớp học của tôi", to: "/tutor/classes" });
    crumbs.push({ label: "Chi tiết lớp học", to: `/tutor/classes/${classId}` });

    const segments = pathname.split("/").filter(Boolean);
    const subTabKey = segments[segments.length - 1];
    if (classSubTabs[subTabKey]) {
      crumbs.push({ label: classSubTabs[subTabKey] });
    } else if (classSubTabs[segments[segments.length - 2]]) {
      crumbs.push({ label: classSubTabs[segments[segments.length - 2]] });
    }
  } else {
    const role = pathname.startsWith("/admin") ? "admin" : pathname.startsWith("/tutor") ? "tutor" : pathname.startsWith("/support-staff") ? "support-staff" : "student";
    const meta = routeMeta[role];
    if (meta) {
      if (meta[pathname]) {
        crumbs.push({ label: meta[pathname].label });
      } else {
        const parent = pathname.substring(0, pathname.lastIndexOf("/")) || "/";
        if (meta[parent]) {
          crumbs.push({ label: meta[parent].label });
        }
      }
    }
  }

  return crumbs;
}

export default function TopBar({ onMenuToggle }) {
  const location = useLocation();
  // Parse pathname vì useParams() ở layout route không thấy param của route con
  const classIdMatch = location.pathname.match(/^\/tutor\/classes\/([^/]+)/);
  const classId = classIdMatch ? classIdMatch[1] : null;
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  const isTutor = session?.role === "tutor";
  const isStudent = session?.role === "student";
  const isAdmin = session?.role === "admin";

  const crumbs = buildBreadcrumbs(location.pathname, classId);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950 lg:px-6">
      {/* Mobile: hamburger button; Desktop: breadcrumb */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {onMenuToggle && (
          <button
            onClick={onMenuToggle}
            className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Mở menu"
          >
            <Menu size={20} />
          </button>
        )}

        {/* Breadcrumb — hidden on mobile, shown on lg+ */}
        <nav className="hidden min-w-0 items-center gap-1.5 text-sm lg:flex">
          {crumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-1.5 min-w-0">
              {i > 0 && <ChevronRight size={14} className="shrink-0 text-slate-400" />}
              {crumb.to ? (
                <a
                  href={crumb.to}
                  className="truncate text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition"
                >
                  {crumb.label}
                </a>
              ) : (
                <span className="truncate font-medium text-slate-900 dark:text-slate-50">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        {/* Mobile: show only current page label */}
        <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-50 lg:hidden">
          {crumbs[crumbs.length - 1]?.label ?? ""}
        </span>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1 sm:gap-2">
        {/* Học sinh: nút sáng/tối, chuông, avatar (xếp theo mẫu) */}
        {isStudent && <ThemeSwitcher variant="icon" />}

        {/* Notification bell — students only (UC-ST-17) */}
        {(isStudent || isTutor || session?.role === "support-staff" || session?.role === "admin") && <NotificationBell />}

        {/* Theme switcher */}
        {!isStudent && <ThemeSwitcher />}

        {/* Avatar học sinh → trang cá nhân */}
        {isStudent && session && (
          <Link
            to="/student/profile"
            title="Trang cá nhân"
            aria-label={`Trang cá nhân của ${session.name}`}
            className="cursor-pointer rounded-full transition-transform hover:scale-105 active:scale-[0.97]"
          >
            <Avatar
              initials={
                session.initials ||
                String(session.name || "?")
                  .trim()
                  .split(/\s+/)
                  .slice(-2)
                  .map((word) => word[0])
                  .join("")
                  .toUpperCase()
              }
              size="sm"
            />
          </Link>
        )}

        {/* Avatar + logout — tutor only */}
        {isTutor && session && (
          <div className="flex items-center gap-2 border-l border-slate-200 pl-2 dark:border-slate-800 sm:pl-3">
            <Avatar initials={session.initials} size="sm" />
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-50">{session.name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{roleLabel[session.role]}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Đăng xuất"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300 transition"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}