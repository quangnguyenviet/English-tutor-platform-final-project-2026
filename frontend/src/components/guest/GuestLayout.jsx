import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import SiteHeader from "../landing/site-header";
import SiteFooter from "../landing/site-footer";
import ParentContactModal from "../landing/parent-contact-modal";

export function GuestLayout() {
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const { session } = useAuth();

  // Trang tin nhắn không có footer, và thay thanh menu chính bằng 1 nút quay lại, để dồn chỗ cho khung chat.
  const isMessagesPage = useLocation().pathname.startsWith("/parent/messages");

  // Học sinh chỉ dùng khu vực /student, không vào các trang công khai (gia sư, lớp cần gia sư, hỏi đáp...).
  if (session?.role === "student") return <Navigate to="/student" replace />;

  const openContactModal = () => setIsContactModalOpen(true);
  const closeContactModal = () => setIsContactModalOpen(false);

  return (
    <div className={`${isMessagesPage ? "h-dvh min-h-0" : "min-h-screen"} bg-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground`}>
      {!isMessagesPage && <SiteHeader />}

      <main className={isMessagesPage ? "flex min-h-0 flex-1 flex-col" : "flex-grow"}>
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
