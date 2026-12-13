import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import clsx from "clsx";
import { useState, useEffect, useRef } from "react";
import { apiGetInboxSummary } from "../../lib/staffClassRequestApi";
import { apiGetStaffClassCounts } from "../../lib/staffClassApi";
import { apiGetUnreadCount } from "../../lib/notificationApi";
import { apiGetAbnormalCounts, apiGetComplaintCounts, apiGetRefundCounts } from "../../lib/complaintApi";
import {
  BookOpenCheck,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  LogOut,
  Lock,
  Menu,
  X,
} from "lucide-react";
import { buildNavItems, tutorLibraryMenu } from "./menus";
import { ROLE_LABELS } from "../../lib/authRoutes";
import { useAuth } from "../../context/AuthContext";
import { StudentMatchingProvider, useStudentMatching } from "../../context/StudentMatchingContext";
import Avatar from "../ui/Avatar";
import TopBar from "./TopBar";
import TutorClassSidebar from "./TutorClassSidebar";
import StudentClassSidebar from "./StudentClassSidebar";
import NotificationBell from "../notifications/NotificationBell";
import { useNotifications } from "../notifications/useNotifications";

/** Mục menu có menu con xổ ra/thu lại (item.collapsible). */
function NavGroup({ item, onNavigate }) {
  const { pathname, search } = useLocation();
  const inGroup = pathname.startsWith(item.to);
  const [open, setOpen] = useState(inGroup);
  const expanded = open;

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={expanded}
        className={clsx(
          "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
          inGroup
            ? "text-slate-900 dark:text-white"
            : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        )}
      >
        <item.icon size={18} strokeWidth={1.75} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
        {item.badge && (
          <span className="shrink-0 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-950 dark:text-rose-400">
            {item.badge}
          </span>
        )}
        <ChevronDown size={15} className={clsx("shrink-0 transition-transform", expanded && "rotate-180")} />
      </button>
      {expanded && (
        <div className="ml-5 mt-1 space-y-1 border-l border-slate-200 pl-3 dark:border-slate-800">
          {item.children.map((child) => {
            const childUrl = new URL(child.to, window.location.origin);
            const isActive = pathname === childUrl.pathname && search === childUrl.search;
            return (
              <NavLink
                key={child.to}
                to={child.to}
                onClick={onNavigate}
                className={clsx(
                  "flex items-center rounded-lg px-3 py-1.5 text-[13px] font-medium transition",
                  isActive
                    ? "accent-bg-light accent-text-dark dark:accent-bg-dark dark:accent-text-dark"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                <span className="flex-1">{child.label}</span>
                {child.badge > 0 && (
                  <span className="rounded-full bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                    {child.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AppShell() {
  return (
    <StudentMatchingProvider>
      <AppShellInner />
    </StudentMatchingProvider>
  );
}

function AppShellInner() {
  const { session, token, logout, matchRequestList, notificationList } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [classSidebarCollapsed, setClassSidebarCollapsed] = useState(
    () => localStorage.getItem("ep_classSidebarCollapsed") === "1"
  );
  useEffect(() => {
    localStorage.setItem("ep_classSidebarCollapsed", classSidebarCollapsed ? "1" : "0");
  }, [classSidebarCollapsed]);

  // Chiều rộng sidebar chính, kéo giãn được bằng tay cầm ở cạnh phải (desktop); nhớ lựa chọn của người dùng.
  const SIDEBAR_MIN = 200;
  const SIDEBAR_MAX = 420;
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = Number(localStorage.getItem("ep_sidebarWidth"));
    return saved >= SIDEBAR_MIN && saved <= SIDEBAR_MAX ? saved : 256;
  });
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const resizingRef = useRef(false);

  useEffect(() => {
    function clientXOf(e) {
      return e.touches ? e.touches[0].clientX : e.clientX;
    }
    function onMove(e) {
      if (!resizingRef.current) return;
      const next = Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, clientXOf(e)));
      setSidebarWidth(next);
    }
    function onUp() {
      if (!resizingRef.current) return;
      resizingRef.current = false;
      setIsResizingSidebar(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      setSidebarWidth((w) => {
        localStorage.setItem("ep_sidebarWidth", String(w));
        return w;
      });
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove);
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    };
  }, []);

  function startSidebarResize(e) {
    e.preventDefault();
    resizingRef.current = true;
    setIsResizingSidebar(true);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }

  let studentMatching = null;
  try {
    studentMatching = useStudentMatching();
  } catch {
    studentMatching = null;
  }

  const isTutor = session?.role === "tutor";
  const isStudent = session?.role === "student";
  const isAdmin = session?.role === "admin";
  const isSupportStaff = session?.role === "support-staff";
  const isAccountant = session?.role === "accountant";

  const currentToken = token || session?.token || localStorage.getItem("gsa_access_token");
  const [realPendingMatchCount, setRealPendingMatchCount] = useState(null);
  // Số lớp theo từng submenu "Quản lý lớp cần gia sư" (Của tôi / Chưa gán / Tất cả) ở sidebar.
  const [classRequestCounts, setClassRequestCounts] = useState({});

  useEffect(() => {
    if (!isAdmin && !isSupportStaff) return;
    let isMounted = true;

    async function loadCounts() {
      try {
        const summary = await apiGetInboxSummary(currentToken);
        // Nhân viên hỗ trợ thấy số đơn Chờ xử lý + Đang xử lý của mình; Quản trị viên thấy tổng đơn Chờ xử lý.
        const c = summary?.counts || {};
        const total = isSupportStaff
          ? (c["mine:NEW"] === undefined ? undefined : Number(c["mine:NEW"]) + Number(c["mine:WORKING"] || 0))
          : (c["all:NEW"] === undefined ? undefined : Number(c["all:NEW"]));
        if (isMounted && total !== undefined) setRealPendingMatchCount(total);
        if (isMounted) {
          setClassRequestCounts({
            mine: c["mine:ALL"] !== undefined ? Number(c["mine:ALL"]) : undefined,
            unassigned: c["unassigned:ALL"] !== undefined ? Number(c["unassigned:ALL"]) : undefined,
            all: c["all:ALL"] !== undefined ? Number(c["all:ALL"]) : undefined,
          });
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
  }, [isAdmin, isSupportStaff, currentToken, location.pathname]);

  // Số khiếu nại chờ xử lý (Nhân viên hỗ trợ, Admin) và yêu cầu hoàn tiền chờ Kế toán (Kế toán, Admin).
  const [pendingComplaintCount, setPendingComplaintCount] = useState(0);
  const [pendingRefundCount, setPendingRefundCount] = useState(0);
  const [pendingAbnormalCount, setPendingAbnormalCount] = useState(0);

  useEffect(() => {
    const wantsComplaints = isAdmin || isSupportStaff;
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
        apiGetAbnormalCounts()
          .then((c) => isMounted && setPendingAbnormalCount(Number(c?.PENDING || 0)))
          .catch(() => {});
      }
    }

    loadCounts();
    const interval = setInterval(loadCounts, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isAdmin, isSupportStaff, isAccountant, location.pathname]);

  // Nhân viên hỗ trợ và admin dùng thông báo thật; vai trò khác vẫn theo dữ liệu mẫu.
  const [supportStaffUnread, setSupportStaffUnread] = useState(0);
  useEffect(() => {
    if (!isSupportStaff && !isAdmin) return undefined;
    const load = () => apiGetUnreadCount(currentToken).then((n) => setSupportStaffUnread(Number(n) || 0)).catch(() => {});
    load();
    const interval = setInterval(load, 20000);
    window.addEventListener("notifications-changed", load);
    return () => {
      clearInterval(interval);
      window.removeEventListener("notifications-changed", load);
    };
  }, [isSupportStaff, isAdmin, currentToken]);

  // Lớp dạy thử cần nhân viên hỗ trợ xử lý: chờ xác nhận báo cáo + báo cáo muộn (badge menu "Quản lý lớp học").
  const [openTrialTaskCount, setOpenTrialTaskCount] = useState(0);
  useEffect(() => {
    if (!isSupportStaff && !isAdmin) return undefined;
    const load = () => apiGetStaffClassCounts(currentToken)
      .then((c) => setOpenTrialTaskCount(Number(c?.TRIAL_AWAITING || 0) + Number(c?.TRIAL_LATE || 0)))
      .catch(() => {});
    load();
    const interval = setInterval(load, 20000);
    window.addEventListener("trial-tasks-updated", load);
    return () => {
      clearInterval(interval);
      window.removeEventListener("trial-tasks-updated", load);
    };
  }, [isSupportStaff, isAdmin, currentToken, location.pathname]);

  // Build dynamic nav items
  const pendingMatchCount = realPendingMatchCount !== null
    ? realPendingMatchCount
    : (matchRequestList?.filter((r) => r.status === "pending").length || 0);
  const unreadNotifCount = isSupportStaff || isAdmin
    ? supportStaffUnread
    : notificationList?.filter((n) => !n.read).length || 0;
  const { unreadChatRooms, unreadCountOf, markTypeRead } = useNotifications();
  const studentBadges = {
    chat: unreadCountOf("CLASS_CHAT"),
    classes: unreadCountOf("CLASS"),
    schedule: unreadCountOf("CLASS_SCHEDULE"),
    exercises: unreadCountOf("QUIZ"),
    materials: unreadCountOf("CLASS_MATERIAL"),
  };

  // Học sinh mở đúng trang thì thông báo tương ứng được đánh dấu đã đọc (badge biến mất).
  const studentBadgeKey = Object.values(studentBadges).join("-");
  useEffect(() => {
    if (session?.role !== "student") return;
    const classMatch = location.pathname.match(/^\/student\/classes\/([^/]+)(?:\/([^/]+))?/);
    if (classMatch) {
      const [, id, tab] = classMatch;
      if (tab === "materials") markTypeRead("CLASS_MATERIAL", id);
      else if (tab === "schedule") markTypeRead("CLASS_SCHEDULE", id);
      else if (tab === "exercises") markTypeRead("QUIZ");
      else if (tab === "overview" || !tab) markTypeRead("CLASS", id);
    } else if (location.pathname === "/student/materials") markTypeRead("CLASS_MATERIAL");
    else if (location.pathname === "/student/schedule") markTypeRead("CLASS_SCHEDULE");
    else if (location.pathname === "/student/exercises") markTypeRead("QUIZ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, studentBadgeKey, session?.role]);
  const items = buildNavItems(session?.role, {
    unreadChatRooms,
    pendingMatchCount,
    pendingComplaintCount,
    pendingRefundCount,
    pendingAbnormalCount,
    unreadNotifCount,
    openTrialTaskCount,
    classRequestCounts,
    isMatched: studentMatching?.studentStatus === "MATCHED",
    hasPendingApproval: studentMatching?.studentStatus === "WAITING_APPROVAL",
    badges: studentBadges,
  });

  // Detect workspace lớp học. Parse pathname vì useParams() ở layout route không thấy param của route con
  // (và /tutor/available-classes/:classId cũng có classId nên không được nhầm).
  const isTutorClassWorkspace = isTutor && /^\/tutor\/classes\/[^/]+/.test(location.pathname);
  const isStudentClassWorkspace = isStudent && /^\/student\/classes\/[^/]+/.test(location.pathname);
  const isClassWorkspace = isTutorClassWorkspace || isStudentClassWorkspace;
  const classSidebarCompact = isClassWorkspace && classSidebarCollapsed;

  // Các trang hội thoại dùng khung cố định; cuộn chỉ diễn ra trong danh sách.
  const isMessagesPage = location.pathname.startsWith("/tutor/messages");
  const isStaffChatPage = ["/admin/chat", "/support-staff/chat"].some(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`)
  );
  const isFixedChatPage = isMessagesPage || isStaffChatPage;
  // Trang "Lớp cần gia sư" tự dựng khung toàn màn hình như prototype, không cần top bar/khoảng đệm trang.
  const isClassRequestsPage = ["/admin/class-requests", "/support-staff/class-requests"].includes(location.pathname);
  const isFixedPage = isFixedChatPage || isClassRequestsPage;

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
        style={{ "--sidebar-w": `${sidebarWidth}px` }}
        className={clsx(
          "relative flex h-full shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
          "w-64",
          classSidebarCompact ? "lg:w-20" : "lg:w-[var(--sidebar-w)]",
          "fixed inset-y-0 left-0 z-50 lg:static",
          "transform",
          isResizingSidebar ? "transition-none" : "transition-[transform,width] duration-200 ease-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Tay cầm kéo giãn chiều rộng sidebar (chỉ desktop, ẩn khi đang thu gọn workspace lớp học) */}
        {!classSidebarCompact && (
          <div
            onMouseDown={startSidebarResize}
            onTouchStart={startSidebarResize}
            className="group absolute inset-y-0 -right-1 z-10 hidden w-2 cursor-col-resize select-none items-center justify-center lg:flex"
            title="Kéo để chỉnh chiều rộng menu"
          >
            <div className="h-10 w-1 rounded-full bg-slate-300 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-slate-600" />
          </div>
        )}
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
                classSidebarCompact && "ml-auto"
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

              {isTutor && <NotificationBell variant="menu" />}

              {/* Main nav */}
              {items.map((item) => {
                // Divider before LMS items for student
                const isLmsStart = isStudent && item.to === "/student";
                return (
                  <div key={item.to}>
                    {item.section && (
                      <p className="mb-1 mt-4 px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        {item.section}
                      </p>
                    )}
                    {isLmsStart && (
                      <p className="mb-1 mt-4 px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center justify-between">
                        <span>LMS Cá nhân hóa</span>
                        {item.locked && <Lock size={12} className="text-amber-500" />}
                      </p>
                    )}
                    {item.collapsible ? (
                      <NavGroup item={item} onNavigate={() => setMobileOpen(false)} />
                    ) : (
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
                        item.badge && (
                          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                            {item.badge}
                          </span>
                        )
                      )}
                    </NavLink>
                    )}
                    {!item.collapsible && item.children && (
                      <div className="ml-9 mt-1 space-y-0.5 border-l border-slate-200 pl-2 dark:border-slate-700">
                        {item.children.map((child) => {
                          const childUrl = new URL(child.to, window.location.origin);
                          const isActive =
                            location.pathname === childUrl.pathname && location.search === childUrl.search;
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
                  {tutorLibraryMenu.map((item) => (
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
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{ROLE_LABELS[session?.role]}</p>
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
        {!isTutor && !isClassRequestsPage && <TopBar onMenuToggle={() => setMobileOpen(true)} />}

        <div className="flex min-h-0 flex-1">
          <main className={clsx(
            "min-w-0 flex-1",
            isFixedPage ? "min-h-0 overflow-hidden" : "overflow-y-auto",
            isMessagesPage && "[container-type:size]"
          )}>
            <div className={clsx(
              isFixedPage ? "flex h-full min-h-0 flex-col" : "mx-auto w-full max-w-7xl px-3 py-3 sm:px-4 lg:px-5 lg:py-4",
              isMessagesPage && "mx-auto w-full max-w-none"
            )}>
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
