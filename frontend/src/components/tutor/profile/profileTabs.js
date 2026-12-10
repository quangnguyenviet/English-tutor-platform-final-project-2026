import { User, BookOpen, Briefcase, Tag, MapPin } from "lucide-react";

/**
 * Metadata 5 tab dùng chung cho trang xem & trang sửa hồ sơ gia sư
 * (nhóm theo đúng phong cách prototype quản lý hồ sơ gia sư).
 */
export const PROFILE_TABS = [
  { id: "personal", label: "Thông tin cá nhân", icon: User },
  { id: "credentials", label: "Chuyên môn & chứng chỉ", icon: BookOpen },
  { id: "experience", label: "Kinh nghiệm", icon: Briefcase },
  { id: "pricing", label: "Lịch dạy & học phí", icon: Tag },
  { id: "methods", label: "Phương thức dạy", icon: MapPin },
];
