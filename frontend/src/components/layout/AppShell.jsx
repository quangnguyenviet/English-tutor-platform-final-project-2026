import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import clsx from "clsx";
import { useState, useEffect } from "react";
import { apiGetClassRequestCounts } from "../../lib/staffClassRequestApi";
import { apiGetComplaintCounts, apiGetRefundCounts } from "../../lib/complaintApi";
import {
  LayoutDashboard,
  Users,
  ListChecks,
  Video,
  CalendarDays,
  LogOut,
  BookOpenCheck,
  Settings,
  IdCard,
  Menu,
  X,
  UserCog,
  BarChart2,
  Activity,
  Search,
  MessageCircle,
  NotebookPen,
  LineChart,
  Lock,
  Banknote,
  Bell,
  FileWarning,
  Megaphone,
  ChevronsLeft,
  ChevronsRight,
  Wallet,
  RotateCcw,
  CreditCard,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { AiAssistantProvider, useAiAssistant } from "../../context/AiAssistantContext";
import { StudentMatchingProvider, useStudentMatching } from "../../context/StudentMatchingContext";
import Avatar from "../ui/Avatar";
import AiAssistantPanel from "../tutor/AiAssistantPanel";
import TopBar from "./TopBar";
import TutorClassSidebar from "./TutorClassSidebar";
import StudentClassSidebar from "./StudentClassSidebar";

const tutorLibraryNav = [
  { to: "/tutor/library/exercises", label: "Kho bài tập", icon: ListChecks },
  { to: "/tutor/library/materials", label: "Kho video & tài liệu", icon: Video },
];

const roleLabel = { admin: "Quản trị viên", tutor: "Gia sư", student: "Học sinh", parent: "Phụ huynh", receptionist: "Lễ tân", accountant: "Kế toán" };

export default function AppShell() {
  return (
    <StudentMatchingProvider>
      <AiAssistantProvider>
        <AppShellInner />
      </AiAssistantProvider>
    </StudentMatchingProvider>
  );
}

function AppShellInner() {
  const { session, token, logout, matchRequestList, notificationList } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { open: chatOpen } = useAiAssistant();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [classSidebarCollapsed, setClassSidebarCollapsed] = useState(
    () => localStorage.getItem("ep_classSidebarCollapsed") === "1"
  );
  useEffect(() => {
    localStorage.setItem("ep_classSidebarCollapsed", classSidebarCollapsed ? "1" : "0");
  }, [classSidebarCollapsed]);
  let studentMatching = null;
  try {
    studentMatching = useStudentMatching();
  } catch {
    studentMatching = null;
  }

  const isTutor = session?.role === "tutor";
  const isStudent = session?.role === "student";
  const isAdmin = session?.role === "admin";
  const isReceptionist = session?.role === "receptionist";
  const isAccountant = session?.role === "accountant";
  const showAssistant = isTutor;

  const currentToken = token || session?.token || localStorage.getItem("gsa_access_token");
  const [realPendingMatchCount, setRealPendingMatchCount] = useState(null);

  useEffect(() => {
    if (!isAdmin && !isReceptionist) return;
    let isMounted = true;

    async function loadCounts() {
      try {
        const counts = await apiGetClassRequestCounts(currentToken);
        if (isMounted && counts && counts.new !== undefined) {
          setRealPendingMatchCount(Number(counts.new));
        }
      } catch {
        // keep current count
      }
    }

    loadCounts();
    const interval = setInterval(loadCounts, 10000);

    const handleUpdate = (e) => {
      if (e?.detail?.new !== undefined) {
        setRealPendingMatchCount(Number(e.detail.new));
      } else {
        loadCounts();
      }
    };
    window.addEventListener("class-requests-updated", handleUpdate);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener("class-requests-updated", handleUpdate);
    };
  }, [isAdmin, isReceptionist, currentToken, location.pathname]);

  // Số khiếu nại chờ xử lý (Lễ tân, Admin) và yêu cầu hoàn tiền chờ Kế toán (Kế toán, Admin).
  const [pendingComplaintCount, setPendingComplaintCount] = useState(0);
  const [pendingRefundCount, setPendingRefundCount] = useState(0);

  useEffect(() => {
    const wantsComplaints = isAdmin || isReceptionist;
    const wantsRefunds = isAdmin || isAccountant;
    if (!wantsComplaints && !wantsRefunds) return undefined;
    let isMounted = true;

    async function loadCounts() {
      if (wantsComplaints) {
        apiGetComplaintCounts()
          .then((c) => isMounted && setPendingComplaintCount(Number(c?.PENDING || 0)))
          .catch(() => {});
      }
      if (wantsRefunds) {
        apiGetRefundCounts()
          .then((c) => isMounted && setPendingRefundCount(Number(c?.PENDING || 0)))
          .catch(() => {});
      }
    }

    loadCounts();
    const interval = setInterval(loadCounts, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isAdmin, isReceptionist, isAccountant, location.pathname]);

  const complaintBadge = () => (pendingComplaintCount > 0 ? pendingComplaintCount : null);
  const refundBadge = () => (pendingRefundCount > 0 ? pendingRefundCount : null);

  // Build dynamic nav items
  let items = [];
  if (isAdmin) {
    const pendingMatchCount = realPendingMatchCount !== null
      ? realPendingMatchCount
      : (matchRequestList?.filter((r) => r.status === "pending").length || 0);
    const unreadNotifCount = notificationList?.filter((n) => !n.read).length || 0;

    items = [
      { to: "/admin", label: "Tổng quan", icon: LayoutDashboard, end: true },
      {
        to: "/admin/class-requests",
        label: "Quản lý lớp cần gia sư",
        icon: Megaphone,
        badge: () => (pendingMatchCount > 0 ? pendingMatchCount : null),
      },
      {
        to: "/admin/payments",
        label: "Phí nhận lớp",
        icon: Banknote,
      },
      {
        to: "/admin/payment-transactions",
        label: "Giao dịch thanh toán",
        icon: CreditCard,
      },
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
      { to: "/admin/class-management", label: "Quản lý lớp học", icon: Users },
      { to: "/admin/staff", label: "Quản lý nhân sự", icon: IdCard },
      { to: "/admin/complaints", label: "Xử lý khiếu nại", icon: FileWarning, badge: complaintBadge },
      { to: "/admin/refunds", label: "Hoàn tiền", icon: Wallet, badge: refundBadge },
      { to: "/admin/analytics", label: "Báo cáo & Phân tích", icon: BarChart2 },
      {
        to: "/admin/notifications",
        label: "Thông báo",
        icon: Bell,
        badge: () => (unreadNotifCount > 0 ? unreadNotifCount : null),
      },
      { to: "/admin/logs", label: "Nhật ký hoạt động", icon: Activity },
      { to: "/admin/settings", label: "Cài đặt", icon: Settings },
    ];
  } else if (isReceptionist) {
    const pendingMatchCount = realPendingMatchCount !== null
      ? realPendingMatchCount
      : (matchRequestList?.filter((r) => r.status === "pending").length || 0);
    const unreadNotifCount = notificationList?.filter((n) => !n.read).length || 0;

    items = [
      { to: "/receptionist", label: "Tổng quan", icon: LayoutDashboard, end: true },
      {
        to: "/receptionist/class-requests",
        label: "Quản lý lớp cần gia sư",
        icon: Megaphone,
        badge: () => (pendingMatchCount > 0 ? pendingMatchCount : null),
      },
      {
        to: "/receptionist/payments",
        label: "Phí nhận lớp",
        icon: Banknote,
      },
      { to: "/receptionist/chat", label: "Hội thoại", icon: MessageCircle },
      { to: "/receptionist/tutors", label: "Quản lý gia sư", icon: UserCog },
      { to: "/receptionist/students", label: "Quản lý học sinh", icon: Users },
      { to: "/receptionist/lessons", label: "Theo dõi buổi học", icon: BookOpenCheck },
      { to: "/receptionist/class-management", label: "Quản lý lớp học", icon: Users },
      {
        to: "/receptionist/complaints",
        label: "Xử lý khiếu nại",
        icon: FileWarning,
        badge: complaintBadge,
      },
      {
        to: "/receptionist/notifications",
        label: "Thông báo",
        icon: Bell,
        badge: () => (unreadNotifCount > 0 ? unreadNotifCount : null),
      },
      { to: "/receptionist/settings", label: "Cài đặt", icon: Settings },
    ];
  } else if (isAccountant) {
    items = [
      { to: "/accountant", label: "Tổng quan", icon: LayoutDashboard, end: true },
      { to: "/accountant/payments", label: "Phí nhận lớp", icon: Banknote },
      { to: "/accountant/payment-transactions", label: "Giao dịch thanh toán", icon: CreditCard },
      { to: "/accountant/refunds", label: "Hoàn tiền", icon: Wallet, badge: refundBadge },
      { to: "/accountant/settings", label: "Cài đặt", icon: Settings },
    ];
  } else if (isTutor) {
    items = [
      { to: "/tutor", label: "Tổng quan", icon: LayoutDashboard, end: true },
      { to: "/tutor/messages", label: "Tin nhắn", icon: MessageCircle },
      { to: "/tutor/available-classes", label: "Lớp cần gia sư", icon: Search },
      { to: "/tutor/classes", label: "Lớp học của tôi", icon: Users },
      { to: "/tutor/schedule", label: "Lịch dạy", icon: CalendarDays },
      { to: "/tutor/payments", label: "Phí nhận lớp", icon: Banknote },
      { to: "/tutor/profile", label: "Hồ sơ", icon: IdCard },
      { to: "/tutor/settings", label: "Cài đặt", icon: Settings },
    ];
  } else if (isStudent) {
    const isMatched = studentMatching?.studentStatus === "MATCHED";

    items = [
      { to: "/student/marketplace", label: "Khám phá Gia sư", icon: Search },
      {
        to: "/student/chat",
        label: "Hộp thư",
        icon: MessageCircle,
        badge: () => (studentMatching?.studentStatus === "WAITING_APPROVAL" ? "1" : null),
      },
      { to: "/student", label: "Tổng quan LMS", icon: LayoutDashboard, end: true, locked: !isMatched },
      { to: "/student/classes", label: "Lớp học của tôi", icon: Users, locked: !isMatched },
      { to: "/student/schedule", label: "Lịch học", icon: CalendarDays, locked: !isMatched },
      { to: "/student/exercises", label: "Bài tập & kiểm tra", icon: NotebookPen, locked: !isMatched },
      { to: "/student/spaced-repetition", label: "Ôn tập ngắt quãng", icon: RotateCcw, locked: !isMatched },
      { to: "/student/progress", label: "Kết quả & tiến bộ", icon: LineChart, locked: !isMatched },
      { to: "/student/profile", label: "Trang cá nhân", icon: IdCard },
      { to: "/student/settings", label: "Cài đặt", icon: Settings },
    ];
  }

  // Detect workspace lớp học. Parse pathname vì useParams() ở layout route không thấy param của route con
  // (và /tutor/available-classes/:classId cũng có classId nên không được nhầm).
  const isTutorClassWorkspace = isTutor && /^\/tutor\/classes\/[^/]+/.test(location.pathname);
  const isStudentClassWorkspace = isStudent && /^\/student\/classes\/[^/]+/.test(location.pathname);
  const isClassWorkspace = isTutorClassWorkspace || isStudentClassWorkspace;
  const classSidebarCompact = isClassWorkspace && classSidebarCollapsed;

  // Các trang hội thoại dùng khung cố định; cuộn chỉ diễn ra trong danh sách.
  const isMessagesPage = location.pathname.startsWith("/tutor/messages");
  const isStaffChatPage = ["/admin/chat", "/receptionist/chat"].includes(location.pathname);
  const isFixedChatPage = isMessagesPage || isStaffChatPage;

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar — desktop: always visible; mobile: drawer from left */}
      <aside
        className={clsx(
          "flex h-full shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
          "w-64",
          classSidebarCompact && "lg:w-20",
          "fixed inset-y-0 left-0 z-50 lg:static",
          "transform transition-[transform,width] duration-200 ease-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Mobile header: logo + close button */}
        <div className="flex items-center justify-between px-5 py-5 lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg accent-bg text-white">
              <BookOpenCheck size={18} strokeWidth={1.75} />
            </div>
            <span className="font-semibold text-slate-900 dark:text-slate-50">EnglishPath</span>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Desktop logo + nút thu gọn khi ở workspace lớp học */}
        <div
          className={clsx(
            "hidden items-center gap-2 py-4 lg:flex",
            classSidebarCompact ? "flex-col px-2" : "px-5"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg accent-bg text-white">
            <BookOpenCheck size={18} strokeWidth={1.75} />
          </div>
          {!classSidebarCompact && (
            <span className="font-semibold text-slate-900 dark:text-slate-50">EnglishPath</span>
          )}
          {isClassWorkspace && (
            <button
              onClick={() => setClassSidebarCollapsed((v) => !v)}
              title={classSidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
              aria-label={classSidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
              className={clsx(
                "rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300",
                !classSidebarCompact && "ml-auto"
              )}
            >
              {classSidebarCollapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {isClassWorkspace ? (
            isTutorClassWorkspace ? (
              <TutorClassSidebar collapsed={classSidebarCollapsed} />
            ) : (
              <StudentClassSidebar collapsed={classSidebarCollapsed} />
            )
          ) : (
            <>
              {/* Section Header for Student */}
              {isStudent && (
                <p className="mb-1 px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Adaptive Matching
                </p>
              )}

              {/* Main nav */}
              {items.map((item) => {
                // Divider before LMS items for student
                const isLmsStart = isStudent && item.to === "/student";
                return (
                  <div key={item.to}>
                    {isLmsStart && (
                      <p className="mb-1 mt-4 px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center justify-between">
                        <span>LMS Cá nhân hóa</span>
                        {item.locked && <Lock size={12} className="text-amber-500" />}
                      </p>
                    )}
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                          isActive
                            ? "accent-bg-light accent-text-dark dark:accent-bg-dark dark:accent-text-dark"
                            : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                          item.locked && "opacity-60"
                        )
                      }
                    >
                      <item.icon size={18} strokeWidth={1.75} />
                      <span className="flex-1">{item.label}</span>
                      {item.locked ? (
                        <Lock size={13} className="text-amber-500" />
                      ) : (
                        item.badge?.() && (
                          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                            {item.badge()}
                          </span>
                        )
                      )}
                    </NavLink>
                    {item.children && (
                      <div className="ml-9 mt-1 space-y-0.5 border-l border-slate-200 pl-2 dark:border-slate-700">
                        {item.children.map((child) => {
                          const childType = new URLSearchParams(child.to.split("?")[1] || "").get("type") || "";
                          const activeType = new URLSearchParams(location.search).get("type") || "";
                          const isActive = childType === activeType && location.pathname === "/admin/chat";
                          return (
                            <NavLink
                              key={child.to}
                              to={child.to}
                              onClick={() => setMobileOpen(false)}
                              className={clsx(
                                "block rounded-md px-2 py-1.5 text-xs transition",
                                isActive
                                  ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                              )}
                            >
                              {child.label}
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Library section (tutor only) */}
              {isTutor && (
                <>
                  <p className="mb-1 mt-4 px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Thư viện
                  </p>
                  {tutorLibraryNav.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                          isActive
                            ? "accent-bg-light accent-text-dark dark:accent-bg-dark dark:accent-text-dark"
                            : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        )
                      }
                    >
                      <item.icon size={18} strokeWidth={1.75} />
                      {item.label}
                    </NavLink>
                  ))}
                </>
              )}
            </>
          )}
        </nav>

        {/* User footer */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <div
            className={clsx(
              "flex items-center gap-3 rounded-lg px-2 py-2",
              classSidebarCompact && "flex-col gap-2 px-1"
            )}
          >
            <Avatar initials={session?.initials} size="sm" />
            {!classSidebarCompact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-50">{session?.name}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{roleLabel[session?.role]}</p>
              </div>
            )}
            <button
              onClick={handleLogout}
              title="Đăng xuất"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile hamburger button — visible only on small screens */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed bottom-4 left-4 z-30 flex h-11 w-11 items-center justify-center rounded-full accent-bg text-white shadow-lg lg:hidden"
        aria-label="Mở menu"
      >
        <Menu size={22} />
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenuToggle={() => setMobileOpen(true)} />

        <div className="flex min-h-0 flex-1">
          <main className={clsx(
            "min-w-0 flex-1",
            isFixedChatPage ? "min-h-0 overflow-hidden" : "overflow-y-auto",
            isMessagesPage && "[container-type:size]"
          )}>
            <div className={clsx(
              "mx-auto w-full max-w-7xl",
              isFixedChatPage ? "flex h-full min-h-0 flex-col" : "px-3 py-3 sm:px-4 lg:px-5 lg:py-4"
            )}>
              <Outlet />
            </div>
          </main>

          {showAssistant && chatOpen && (
            <aside className="w-80 shrink-0 overflow-y-auto border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <AiAssistantPanel />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
