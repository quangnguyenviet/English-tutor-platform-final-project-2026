import {
  Activity,
  BarChart2,
  Bell,
  BookOpenCheck,
  ChartPie,
  IdCard,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import { getAccountantMenu } from "./accountantMenu";
import { getReceptionistMenu } from "./receptionistMenu";

/** Đổi đường dẫn của một mục menu (và menu con) sang khu vực admin. */
const toAdmin = (item, paths = {}) => ({
  ...item,
  to: paths[item.to] ?? item.to.replace(/^\/(receptionist|accountant)/, "/admin"),
  children: item.children?.map((child) => toAdmin(child, paths)),
});

/** Gắn tiêu đề nhóm vào mục đầu tiên của nhóm. */
const section = (title, [first, ...rest]) => [{ ...first, section: title }, ...rest];

export function getAdminMenu(context) {
  // Lấy nguyên menu lễ tân và kế toán; chỉ đổi đường dẫn để không trùng nhau.
  const receptionist = getReceptionistMenu(context).map((item) =>
    toAdmin(item, { "/receptionist/payments": "/admin/fees" })
  );
  const accountant = getAccountantMenu(context)
    .filter((item) => item.to !== "/accountant/settings")
    .map((item) => toAdmin(item, { "/accountant": "/admin/accounting" }))
    .map((item) => (item.to === "/admin/accounting" ? { ...item, label: "Tổng quan kế toán" } : item));

  return [
    { to: "/admin", label: "Tổng quan", icon: LayoutDashboard, end: true },
    ...section("Lễ tân", receptionist),
    ...section("Kế toán", accountant),
    ...section("Quản trị", [
      { to: "/admin/staff", label: "Quản lý nhân sự", icon: IdCard },
      { to: "/admin/proposals", label: "Thống kê đề xuất lớp học", icon: ChartPie },
      { to: "/admin/lessons", label: "Theo dõi buổi học", icon: BookOpenCheck },
      { to: "/admin/analytics", label: "Báo cáo & Phân tích", icon: BarChart2 },
      { to: "/admin/notifications", label: "Thông báo", icon: Bell, badge: context.unreadNotifCount },
      { to: "/admin/logs", label: "Nhật ký hoạt động", icon: Activity },
      { to: "/admin/settings", label: "Cài đặt", icon: Settings },
    ]),
  ];
}
