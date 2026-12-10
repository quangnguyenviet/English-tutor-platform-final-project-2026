import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import SiteHeader from "../landing/site-header";
import SiteFooter from "../landing/site-footer";
import ParentContactModal from "../landing/parent-contact-modal";

export function GuestLayout() {
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const { session } = useAuth();

  // Trang tin nhắn không có footer để cuộn trang dừng lại ở khung chat.
  const isMessagesPage = useLocation().pathname.startsWith("/parent/messages");

  // Học sinh chỉ dùng khu vực /student, không vào các trang công khai (gia sư, lớp cần gia sư, hỏi đáp...).
  if (session?.role === "student") return <Navigate to="/student" replace />;

  const openContactModal = () => setIsContactModalOpen(true);
  const closeContactModal = () => setIsContactModalOpen(false);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground">
      <SiteHeader />
      
      <main className="flex-grow">
        {/* Child guest pages will render here via Outlet */}
        <Outlet context={{ openContactModal }} />
      </main>

      {!isMessagesPage && <SiteFooter />}

      {/* Parent Registration / Trial Modal */}
      <ParentContactModal isOpen={isContactModalOpen} onClose={closeContactModal} />
    </div>
  );
}

export default GuestLayout;
