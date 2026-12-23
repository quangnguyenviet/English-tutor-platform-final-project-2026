import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import { FORCE_PASSWORD_PATHS } from "./lib/authRoutes";
import { AuthProvider, useAuth } from "./context/AuthContext";
import NotificationsProvider from "./components/notifications/NotificationsProvider";
import PresenceHeartbeat from "./components/messaging/PresenceHeartbeat";
import { LessonSessionProvider } from "./context/LessonSessionContext";
import { ThemeProvider } from "./context/ThemeContext";
import LandingPage from "./pages/LandingPage";
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentSchedule from "./pages/student/StudentSchedule";
import StudentClasses from "./pages/student/StudentClasses";
import StudentClassWorkspace from "./pages/student/StudentClassWorkspace";
import StudentClassOverview from "./pages/student/StudentClassOverview";
import StudentClassSchedule from "./pages/student/StudentClassSchedule";
import StudentClassMessages from "./pages/student/StudentClassMessages";
import StudentClassExercises from "./pages/student/StudentClassExercises";
import StudentClassMaterials from "./pages/student/StudentClassMaterials";
import AppShell from "./components/layout/AppShell";
import LoginPage from "./pages/LoginPage";
import GoogleOAuthCallbackPage from "./pages/GoogleOAuthCallbackPage";

import AdminDashboard from "./pages/admin/AdminDashboard";
import ClassRequestManagement from "./pages/admin/ClassRequests";
import AccountantPayments from "./pages/accountant/AccountantPayments";
import AccountantRefunds from "./pages/accountant/AccountantRefunds";
import TutorPayouts from "./pages/accountant/TutorPayouts";
import PaymentTransactions from "./pages/accountant/PaymentTransactions";
import TutorPayments from "./pages/tutor/TutorPayments";
import TutorPaymentDetail from "./pages/tutor/TutorPaymentDetail";
import StaffManagement from "./pages/admin/StaffManagement";
import AdminContractStats from "./pages/admin/AdminContractStats";
import ContractPolicySettings from "./pages/admin/ContractPolicySettings";
import ComplaintManagement from "./pages/admin/ComplaintManagement";
import TutorDashboard from "./pages/tutor/TutorDashboard";
import TutorClassMessages from "./pages/tutor/TutorClassMessages";
import TutorClassWorkspace from "./pages/tutor/TutorClassWorkspace";
import ClassOverview from "./pages/tutor/ClassOverview";
import ManageLearningPathRoute from "./pages/tutor/manage/ManageLearningPathRoute";
import ManageSessionsRoute from "./pages/tutor/manage/ManageSessionsRoute";
import QuizAuthoringRoute from "./pages/tutor/manage/QuizAuthoringRoute";
import ClassScheduleRoute from "./pages/tutor/manage/ClassScheduleRoute";
import ManageTeachingLogsRoute from "./pages/tutor/manage/ManageTeachingLogsRoute";
import ClassSkillManagement from "./pages/tutor/manage/ClassSkillManagement";
import ManageAssignmentsRoute from "./pages/tutor/manage/ManageAssignmentsRoute";
import AddAssignmentPage from "./pages/tutor/manage/AddAssignmentPage";
import ManageMaterialsRoute from "./pages/tutor/manage/ManageMaterialsRoute";
import TutorExerciseDetail from "./pages/tutor/TutorExerciseDetail";
import TutorQuizAttemptDetail from "./pages/tutor/TutorQuizAttemptDetail";
import TutorQuizDetail from "./pages/tutor/TutorQuizDetail";
import AvailableClasses from "./pages/tutor/AvailableClasses";
import AvailableClassDetail from "./pages/tutor/AvailableClassDetail";
import TutorClasses from "./pages/tutor/TutorClasses";
import LibraryExercises from "./pages/tutor/LibraryExercises";
import LibraryMaterials from "./pages/tutor/LibraryMaterials";
import TutorProfile from "./pages/tutor/TutorProfile";
import TutorSchedule from "./pages/tutor/TutorSchedule";
import ParentPayments from "./pages/parent/ParentPayments";
import ParentTuitionDetail from "./pages/parent/ParentTuitionDetail";
import PublicTuitionPage from "./pages/guest/PublicTuitionPage";
import ParentLearningProgress from "./pages/parent/ParentLearningProgress";
import MessagesPage from "./pages/messaging/MessagesPage";
import ParentPostings from "./pages/messaging/ParentPostings";
import StaffChatPage from "./pages/messaging/StaffChatPage";
import LessonOperations from "./pages/operations/LessonOperations";
import TrialReportTasks from "./pages/operations/TrialReportTasks";
import ClassManagement from "./pages/admin/ClassManagement";

import StudentMarketplace from "./pages/student/StudentMarketplace";
import StudentOnboarding from "./pages/student/StudentOnboarding";
import StudentMaterials from "./pages/student/StudentMaterials";
import StudentChat from "./pages/student/StudentChat";
import StudentExercises from "./pages/student/StudentExercises";
import ExerciseTaking from "./pages/student/ExerciseTaking";
import QuizIntro from "./pages/student/QuizIntro";
import StudentProgress from "./pages/student/StudentProgress";
import SpacedRepetitionSession from "./pages/student/SpacedRepetitionSession";
import SettingsPage from "./pages/SettingsPage";
import ParentProfile from "./pages/parent/ParentProfile";
import ParentContracts from "./pages/parent/ParentContracts";
import ParentOverview from "./pages/parent/ParentOverview";
import ParentLessonLog from "./pages/parent/ParentLessonLog";
import StudentProfile from "./pages/student/StudentProfile";

import GuestLayout from "./components/guest/GuestLayout";
import GuestTutorExplorePage from "./pages/guest/GuestTutorExplorePage";
import GuestTutorDetailPage from "./pages/guest/GuestTutorDetailPage";
import GuestClassesExplorePage from "./pages/guest/GuestClassesExplorePage";
import GuestClassDetailPage from "./pages/guest/GuestClassDetailPage";
import GuestPricingPage from "./pages/guest/GuestPricingPage";
import GuestFAQPage from "./pages/guest/GuestFAQPage";
import GuestHowItWorksPage from "./pages/guest/GuestHowItWorksPage";
import GuestContactPage from "./pages/guest/GuestContactPage";

import SupportStaffClassRequests from "./pages/support-staff/SupportStaffClassRequests";
import SupportStaffContracts from "./pages/support-staff/SupportStaffContracts";
import SupportStaffPaymentApproval from "./pages/support-staff/SupportStaffPaymentApproval";
import SupportStaffPeople from "./pages/support-staff/people/SupportStaffPeople";
import SupportStaffTutors from "./pages/support-staff/people/SupportStaffTutors";
import SupportStaffStudents from "./pages/support-staff/people/SupportStaffStudents";
import SupportStaffNotifications from "./pages/support-staff/SupportStaffNotifications";
import TutorNotifications from "./pages/tutor/TutorNotifications";
import SupportStaffComplaints from "./pages/support-staff/SupportStaffComplaints";

import AccountantDashboard from "./pages/accountant/AccountantDashboard";

import TutorRegisterPage from "./pages/tutor/TutorRegisterPage";

/**
 * Cổng bảo vệ route theo vai trò (chỉ chặn ở FE để chuyển trang; quyền thật do BE kiểm bằng @PreAuthorize).
 * - Đang kiểm tra token lúc khởi động (authLoading): hiện màn chờ.
 * - Chưa đăng nhập: chuyển tới /login kèm returnTo để quay lại trang cũ.
 * - Sai vai trò: đưa về trang chủ của vai trò hiện tại. role có thể là một chuỗi hoặc mảng.
 * - Tài khoản nhân sự/học sinh lần đầu phải đổi mật khẩu trước khi vào các trang khác.
 */
function RequireRole({ role, children }) {
  const { session, authLoading } = useAuth();
  const { pathname, search } = useLocation();
  // Đang kiểm tra token lúc khởi động — chưa biết có session hay không, đợi thêm
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <span className="text-sm">Đang tải...</span>
        </div>
      </div>
    );
  }
  if (!session) return <Navigate to={`/login?returnTo=${encodeURIComponent(pathname + search)}`} replace />;
  if (![].concat(role).includes(session.role)) return <Navigate to={`/${session.role}`} replace />;
  // Học sinh và nhân sự đăng nhập lần đầu phải đổi mật khẩu trước khi dùng các trang khác
  const forcePasswordPath = FORCE_PASSWORD_PATHS[session.role];
  if (forcePasswordPath && session.mustChangePassword && pathname !== forcePasswordPath) {
    return <Navigate to={forcePasswordPath} replace />;
  }
  return children;
}

// Vào /tutor/classes/:classId thì tự chuyển sang tab Tổng quan của lớp.
function ClassWorkspaceDefaultTab() {
  const { classId } = useParams();
  return <Navigate to={`/tutor/classes/${classId}/overview`} replace />;
}

/** Khai báo toàn bộ route, chia nhóm theo vai trò: khách (GuestLayout, không cần đăng nhập), phụ huynh, gia sư, nhân viên hỗ trợ, kế toán, admin; mỗi nhóm bọc bằng RequireRole. Các Provider ngoài cùng cấp theme, đăng nhập, thông báo và buổi học cho mọi trang. */
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PresenceHeartbeat />
        <NotificationsProvider>
        <LessonSessionProvider>
        <Routes>
          {/* Landing Page & Guest Portal Routes (Không cần đăng nhập) */}
          <Route path="/" element={<LandingPage />} />
          <Route element={<GuestLayout />}>
            <Route path="/tutors" element={<GuestTutorExplorePage />} />
            <Route path="/tutors/:tutorId" element={<GuestTutorDetailPage />} />
            <Route path="/classes" element={<GuestClassesExplorePage />} />
            <Route path="/classes/:classId" element={<GuestClassDetailPage />} />
            <Route path="/pricing" element={<GuestPricingPage />} />
            <Route path="/faq" element={<GuestFAQPage />} />
            <Route path="/how-it-works" element={<GuestHowItWorksPage />} />
            <Route path="/contact" element={<GuestContactPage />} />
            <Route path="/pay/:token" element={<PublicTuitionPage />} />
            {/* Khu vực phụ huynh (đăng nhập Google): dùng chung header với các trang khách để điều hướng liền mạch */}
            <Route element={<RequireRole role="parent"><Outlet /></RequireRole>}>
              <Route path="/parent" element={<ParentOverview />} />
              <Route path="/parent/profile" element={<ParentProfile />} />
              <Route path="/parent/messages/:roomId?" element={<MessagesPage viewer="PARENT" basePath="/parent/messages" />} />
              <Route path="/parent/postings" element={<ParentPostings />} />
              <Route path="/parent/contracts" element={<ParentContracts />} />
              <Route path="/parent/progress" element={<ParentLearningProgress />} />
              <Route path="/parent/payments" element={<ParentPayments />} />
              <Route path="/parent/payments/:paymentId" element={<ParentTuitionDetail />} />
              <Route path="/parent/progress/log" element={<ParentLessonLog />} />
            </Route>
            {/* UC-P05: Tra cứu tiến độ (Tạm ẩn, phát triển sau)
            <Route path="/parent-view" element={<ParentProgressViewPage />} />
            */}
          </Route>


          {/* Student Dashboard App (Yêu cầu đăng nhập học sinh) */}
          <Route
            path="/dashboard"
            element={<Navigate to="/student" replace />}
          />

          {/* Trang Đăng nhập */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/google/callback" element={<GoogleOAuthCallbackPage />} />

          {/* Tutor Registration Route (Public - onboarding flow) */}
          <Route path="/tutor/register" element={<TutorRegisterPage />} />

          <Route
            path="/parent/change-password"
            element={
              <RequireRole role="parent">
                <ChangePasswordPage />
              </RequireRole>
            }
          />

          {/* Phụ huynh cũ vào /parent/* được chuyển sang các trang trong khung khách */}
          <Route path="/parent/explore" element={<Navigate to="/tutors" replace />} />

          {/* Admin Routes */}

          <Route
            path="/admin"
            element={
              <RequireRole role="admin">
                <AppShell />
              </RequireRole>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="tutors" element={<Navigate to="/admin/people" replace />} />
            <Route path="students" element={<Navigate to="/admin/people?tab=student" replace />} />
            <Route path="people" element={<SupportStaffPeople />} />
            <Route path="fees" element={<SupportStaffPaymentApproval />} />
            <Route path="accounting" element={<AccountantDashboard />} />
            <Route path="match-requests" element={<Navigate to="../class-requests" replace />} />
            <Route path="class-requests" element={<ClassRequestManagement />} />
            <Route path="class-requests/:tab" element={<Navigate to="/admin/class-requests" replace />} />
            <Route path="chat" element={<StaffChatPage />} />
            <Route path="chat/:roomId" element={<StaffChatPage />} />
            <Route path="contracts" element={<SupportStaffContracts />} />
            <Route path="payments" element={<AccountantPayments />} />
            <Route path="payment-transactions" element={<PaymentTransactions />} />
            <Route path="staff" element={<StaffManagement />} />
            <Route path="contract-stats" element={<AdminContractStats />} />
            <Route path="contract-policy" element={<ContractPolicySettings />} />
            {/* Giữ đường dẫn cũ để không vỡ link đã lưu */}
            <Route path="support-staff" element={<StaffManagement />} />
            <Route path="complaints" element={<ComplaintManagement />} />
            <Route path="refunds" element={<AccountantRefunds />} />
            <Route path="payouts" element={<TutorPayouts />} />
            <Route path="class-management" element={<Navigate to="trial" replace />} />
            <Route path="class-management/:tab" element={<ClassManagement />} />
            <Route path="trial-report-tasks" element={<TrialReportTasks />} />
            <Route path="notifications" element={<SupportStaffNotifications />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Tutor Routes */}
          <Route
            path="/tutor"
            element={
              <RequireRole role="tutor">
                <AppShell />
              </RequireRole>
            }
          >
            <Route index element={<TutorDashboard />} />
            <Route path="notifications" element={<TutorNotifications />} />
            <Route path="messages/:roomId?" element={<MessagesPage viewer="TUTOR" basePath="/tutor/messages" />} />
            <Route path="messages/class/:classId" element={<MessagesPage viewer="TUTOR" basePath="/tutor/messages" />} />
            <Route path="schedule" element={<TutorSchedule />} />
            <Route path="payments" element={<TutorPayments />} />
            <Route path="payments/:id" element={<TutorPaymentDetail />} />
            <Route path="available-classes" element={<AvailableClasses />} />
            <Route path="available-classes/:classId" element={<AvailableClassDetail />} />
            <Route path="classes" element={<TutorClasses />} />
            <Route path="classes/:classId" element={<ClassWorkspaceDefaultTab />} />
            <Route path="classes/:classId/exercises/:quizId/attempts/:attemptId" element={<TutorQuizAttemptDetail />} />
            <Route path="classes/:classId/exercises/:quizId/detail" element={<TutorQuizDetail />} />
            <Route path="classes/:classId/exercises/:exerciseId" element={<TutorExerciseDetail />} />
            <Route path="classes/:classId/overview" element={<TutorClassWorkspace />}>
              <Route index element={<ClassOverview />} />
            </Route>
            <Route path="classes/:classId/path" element={<TutorClassWorkspace />}>
              <Route index element={<ManageLearningPathRoute />} />
            </Route>
            <Route path="classes/:classId/lessons" element={<TutorClassWorkspace />}>
              <Route index element={<ManageSessionsRoute />} />
              <Route path="quiz/:lessonId" element={<QuizAuthoringRoute />} />
            </Route>
            <Route path="classes/:classId/schedule" element={<TutorClassWorkspace />}>
              <Route index element={<ClassScheduleRoute />} />
            </Route>
            <Route path="classes/:classId/teaching-logs" element={<TutorClassWorkspace />}>
              <Route index element={<ManageTeachingLogsRoute />} />
            </Route>
            <Route path="classes/:classId/messages" element={<TutorClassWorkspace />}>
              <Route index element={<TutorClassMessages />} />
            </Route>
            <Route path="classes/:classId/skills" element={<TutorClassWorkspace />}>
              <Route index element={<ClassSkillManagement />} />
            </Route>
            <Route path="classes/:classId/exercises" element={<TutorClassWorkspace />}>
              <Route index element={<ManageAssignmentsRoute />} />
              <Route path="add" element={<AddAssignmentPage />} />
            </Route>
            <Route path="classes/:classId/materials" element={<TutorClassWorkspace />}>
              <Route index element={<ManageMaterialsRoute />} />
            </Route>
            <Route path="library/exercises" element={<LibraryExercises />} />
            <Route path="library/materials" element={<LibraryMaterials />} />
            <Route path="profile" element={<TutorProfile />} />
            <Route path="profile/edit" element={<Navigate to="/tutor/profile" replace />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Student Routes */}
          <Route
            path="/student/change-password"
            element={
              <RequireRole role="student">
                <ChangePasswordPage />
              </RequireRole>
            }
          />
          <Route
            path="/student"
            element={
              <RequireRole role="student">
                <AppShell />
              </RequireRole>
            }
          >
            <Route index element={<StudentDashboard />} />
            <Route path="marketplace" element={<StudentMarketplace />} />
            <Route path="onboarding" element={<StudentOnboarding />} />
            <Route path="chat" element={<StudentChat />} />
            <Route path="classes" element={<StudentClasses />} />
            <Route path="classes/:classId" element={<StudentClassWorkspace />}>
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<StudentClassOverview />} />
              <Route path="schedule" element={<StudentClassSchedule />} />
              <Route path="exercises" element={<StudentClassExercises />} />
              <Route path="materials" element={<StudentClassMaterials />} />
              <Route path="messages" element={<StudentClassMessages />} />
            </Route>
            <Route path="materials" element={<StudentMaterials />} />
            <Route path="tutors/:tutorId" element={<GuestTutorDetailPage studentView />} />
            <Route path="schedule" element={<StudentSchedule />} />
            <Route path="exercises" element={<StudentExercises />} />
            <Route path="exercises/:exerciseId" element={<QuizIntro />} />
            <Route path="exercises/:exerciseId/take" element={<ExerciseTaking />} />
            <Route path="exercises/review" element={<SpacedRepetitionSession />} />
            <Route path="spaced-repetition" element={<Navigate to="/student/exercises/review" replace />} />
            <Route path="progress" element={<StudentProgress />} />
            <Route path="profile" element={<StudentProfile />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Đổi mật khẩu lần đầu của nhân sự (Nhân viên hỗ trợ, Kế toán) */}
          <Route
            path="/change-password"
            element={
              <RequireRole role={["support-staff", "accountant"]}>
                <ChangePasswordPage />
              </RequireRole>
            }
          />

          {/* SupportStaff Routes */}
          <Route
            path="/support-staff"
            element={
              <RequireRole role="support-staff">
                <AppShell />
              </RequireRole>
            }
          >
            <Route index element={<Navigate to="class-requests" replace />} />
            <Route path="match-requests" element={<Navigate to="../class-requests" replace />} />
            <Route path="class-requests" element={<SupportStaffClassRequests />} />
            <Route path="class-requests/:tab" element={<Navigate to="/support-staff/class-requests" replace />} />
            <Route path="chat" element={<StaffChatPage />} />
            <Route path="chat/:roomId" element={<StaffChatPage />} />
            <Route path="contracts" element={<SupportStaffContracts />} />
            <Route path="payments" element={<SupportStaffPaymentApproval />} />
            <Route path="people" element={<Navigate to="/support-staff/tutors" replace />} />
            <Route path="tutors" element={<SupportStaffTutors />} />
            <Route path="students" element={<SupportStaffStudents />} />
            <Route path="lessons" element={<LessonOperations />} />
            <Route path="class-management" element={<Navigate to="trial" replace />} />
            <Route path="class-management/:tab" element={<ClassManagement />} />
            <Route path="trial-report-tasks" element={<TrialReportTasks />} />
            <Route path="complaints" element={<SupportStaffComplaints />} />
            <Route path="notifications" element={<SupportStaffNotifications />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Accountant Routes */}
          <Route
            path="/accountant"
            element={
              <RequireRole role="accountant">
                <AppShell />
              </RequireRole>
            }
          >
            <Route index element={<AccountantDashboard />} />
            <Route path="payments" element={<AccountantPayments />} />
            <Route path="payment-transactions" element={<PaymentTransactions />} />
            <Route path="refunds" element={<AccountantRefunds />} />
            <Route path="payouts" element={<TutorPayouts />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Catch-all Wildcard Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </LessonSessionProvider>
        </NotificationsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
