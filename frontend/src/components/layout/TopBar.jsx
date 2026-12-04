import { useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, SlidersHorizontal, Menu, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useStudentMatching } from "../../context/StudentMatchingContext";
import ThemeSwitcher from "../ui/ThemeSwitcher";
import Avatar from "../ui/Avatar";
import StudentNotificationBell from "../student/StudentNotificationBell";
import NotificationBell from "../notifications/NotificationBell";

import { ROLE_LABELS } from "../../lib/authRoutes";

const roleLabel = ROLE_LABELS;

const routeMeta = {
  admin: {
    "/admin": { label: "Tổng quan" },
    "/admin/class-requests": { label: "Quản lý lớp cần gia sư" },
    "/admin/class-requests/open": { label: "Đã đăng" },
    "/admin/class-requests/new": { label: "Chờ xử lý" },
    "/admin/class-requests/trial": { label: "Đang dạy thử" },
    "/admin/class-requests/matched": { label: "Ghép thành công" },
    "/admin/class-requests/rematch": { label: "Đang ghép lại" },
    "/admin/class-requests/cancelled": { label: "Đã hủy" },
    "/admin/class-management": { label: "Quản lý lớp học" },
    "/admin/class-management/trial": { label: "Lớp đang dạy thử" },
    "/admin/class-management/active": { label: "Lớp học chính thức" },
    "/admin/class-management/failed": { label: "Dạy thử thất bại cần xử lý" },
    "/admin/trial-report-tasks": { label: "Dạy thử thất bại cần xử lý" },
    "/admin/tutors": { label: "Quản lý gia sư" },
    "/admin/settings": { label: "Cài đặt" },
  },
  receptionist: {
    "/receptionist": { label: "Tổng quan" },
    "/receptionist/class-requests": { label: "Quản lý lớp cần gia sư" },
    "/receptionist/class-requests/open": { label: "Đã đăng" },
    "/receptionist/class-requests/new": { label: "Chờ xử lý" },
    "/receptionist/class-requests/trial": { label: "Đang dạy thử" },
    "/receptionist/class-requests/matched": { label: "Ghép thành công" },
    "/receptionist/class-requests/rematch": { label: "Đang ghép lại" },
    "/receptionist/class-requests/cancelled": { label: "Đã hủy" },
    "/receptionist/class-management": { label: "Quản lý lớp học" },
    "/receptionist/class-management/trial": { label: "Lớp đang dạy thử" },
    "/receptionist/class-management/active": { label: "Lớp học chính thức" },
    "/receptionist/class-management/failed": { label: "Dạy thử thất bại cần xử lý" },
    "/receptionist/trial-report-tasks": { label: "Dạy thử thất bại cần xử lý" },
  },
  tutor: {
    "/tutor": { label: "Tổng quan" },
    "/tutor/classes": { label: "Lớp học của tôi" },
    "/tutor/classes/:classId": { label: "Chi tiết lớp học" },
    "/tutor/schedule": { label: "Lịch dạy" },
    "/tutor/library/exercises": { label: "Kho bài tập" },
    "/tutor/library/materials": { label: "Kho video & tài liệu" },
    "/tutor/profile": { label: "Hồ sơ năng lực" },
    "/tutor/profile/edit": { label: "Chỉnh sửa hồ sơ" },
    "/tutor/settings": { label: "Cài đặt" },
  },
  student: {
    "/student": { label: "Tổng quan" },
    "/student/marketplace": { label: "Marketplace Gia sư" },
    "/student/onboarding": { label: "Khai báo Hồ sơ" },
    "/student/chat": { label: "Hộp thư & Bài Test" },
    "/student/schedule": { label: "Lịch học" },
    "/student/exercises": { label: "Bài tập & kiểm tra" },
    "/student/progress": { label: "Kết quả & tiến bộ" },
    "/student/profile": { label: "Trang cá nhân" },
    "/student/settings": { label: "Cài đặt" },
  },
};

const classSubTabs = {
  overview: "Tổng quan",
  schedule: "Lịch dạy",
  path: "Lộ trình học",
  lessons: "Bài giảng",
  exercises: "Bài tập",
  materials: "Tài liệu & video",
};

function buildBreadcrumbs(pathname, classId) {
  const crumbs = [];

  if (pathname.startsWith("/admin")) {
    crumbs.push({ label: "Quản trị", to: "/admin" });
  } else if (pathname.startsWith("/tutor")) {
    crumbs.push({ label: "Gia sư", to: "/tutor" });
  } else if (pathname.startsWith("/student")) {
    crumbs.push({ label: "Học sinh", to: "/student" });
  } else if (pathname.startsWith("/receptionist")) {
    crumbs.push({ label: "Lễ tân", to: "/receptionist" });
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
    const role = pathname.startsWith("/admin") ? "admin" : pathname.startsWith("/tutor") ? "tutor" : pathname.startsWith("/receptionist") ? "receptionist" : "student";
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
  
  // Safe student matching context consumption
  let studentMatching = null;
  try {
    studentMatching = useStudentMatching();
  } catch {
    studentMatching = null;
  }

  const isTutor = session?.role === "tutor";
  const isStudent = session?.role === "student";
  const isAdmin = session?.role === "admin";

  const crumbs = buildBreadcrumbs(location.pathname, classId);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function handleDemoStatusChange(e) {
    const newStatus = e.target.value;
    if (studentMatching) {
      studentMatching.setStudentStatus(newStatus);
      if (newStatus === "SEARCHING") navigate("/student/marketplace");
      else if (newStatus === "ONBOARDING") navigate("/student/onboarding");
      else if (newStatus === "CHAT_&_QUIZ" || newStatus === "WAITING_APPROVAL") navigate("/student/chat");
      else if (newStatus === "MATCHED") navigate("/student");
    }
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
        {/* Demo Status Switcher for Student Prototype */}
        {isStudent && studentMatching && (
          <div className="hidden items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs border border-indigo-200 dark:bg-indigo-950/60 dark:border-indigo-900 lg:flex">
            <SlidersHorizontal size={13} className="text-indigo-600 dark:text-indigo-400" />
            <span className="font-medium text-indigo-900 dark:text-indigo-200">Trạng thái Demo:</span>
            <select
              value={studentMatching.studentStatus}
              onChange={handleDemoStatusChange}
              className="bg-transparent font-bold text-indigo-700 outline-none dark:text-indigo-300 cursor-pointer"
            >
              <option value="SEARCHING">1. SEARCHING</option>
              <option value="ONBOARDING">2. ONBOARDING</option>
              <option value="CHAT_&_QUIZ">3. CHAT_&_QUIZ</option>
              <option value="WAITING_APPROVAL">4. WAITING_APPROVAL</option>
              <option value="MATCHED">5. MATCHED</option>
            </select>
          </div>
        )}

        {/* Notification bell — students only (UC-ST-17) */}
        {isStudent && <StudentNotificationBell />}
        {(isTutor || session?.role === "receptionist") && <NotificationBell />}

        {/* Theme switcher */}
        <ThemeSwitcher />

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