import { ParentContactModal } from "../../components/landing/parent-contact-modal";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

/** [A2] Trang /contact: chỉ mở modal 'Nhận tư vấn tìm gia sư' ngay khi vào; đóng modal thì quay về trang chủ. Modal cũng được mở từ LandingPage và GuestLayout. */
export function GuestContactPage() {
  const [isOpen, setIsOpen] = useState(true);
  const navigate = useNavigate();

  // Đóng modal rồi điều hướng về trang chủ (trang /contact không có nội dung nào khác).
  const handleClose = () => {
    setIsOpen(false);
    navigate("/");
  };

  // Giữ modal luôn mở khi đang ở trang này (nếu isOpen bị tắt trước khi navigate xong thì bật lại).
  useEffect(() => {
    if (!isOpen) {
      setIsOpen(true);
    }
  }, [isOpen]);

  return (
    <div className="flex-grow flex items-center justify-center min-h-[70vh] bg-muted/30">
      <ParentContactModal isOpen={isOpen} onClose={handleClose} />
      {/* Fallback layout if modal covers screen or we just render modal immediately */}
    </div>
  );
}

export default GuestContactPage;
