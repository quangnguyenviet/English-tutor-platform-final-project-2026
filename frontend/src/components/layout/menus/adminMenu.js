import {
  Bell,
  ChartPie,
  FileSignature,
  IdCard,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import { getAccountantMenu } from "./accountantMenu";
import { getSupportStaffMenu } from "./supportStaffMenu";

/** Đổi đường dẫn của một mục menu (và menu con) sang khu vực admin. */
const toAdmin = (item, paths = {}) => ({
  ...item,
  to: paths[item.to] ?? item.to.replace(/^\/(support-staff|accountant)/, "/admin"),
  children: item.children?.map((child) => toAdmin(child, paths)),
});

/** Gắn tiêu đề nhóm vào mục đầu tiên của nhóm. */
const section = (title, [first, ...rest]) => [{ ...first, section: title }, ...rest];

export function getAdminMenu(context) {
  // Lấy nguyên menu nhân viên hỗ trợ và kế toán; chỉ đổi đường dẫn để không trùng nhau.
  const supportStaff = getSupportStaffMenu(context).map((item) =>
    toAdmin(item, { "/support-staff/payments": "/admin/fees" })
  );
  const accountant = getAccountantMenu(context)
    .filter((item) => item.to !== "/accountant/settings")
    .map((item) => toAdmin(item, { "/accountant": "/admin/accounting" }))
    .map((item) => (item.to === "/admin/accounting" ? { ...item, label: "Tổng quan kế toán" } : item));

  return [
    { to: "/admin", label: "Tổng quan", icon: LayoutDashboard, end: true },
    ...section("Nhân viên hỗ trợ", supportStaff),
    ...section("Kế toán", accountant),
    ...section("Quản trị", [
      { to: "/admin/staff", label: "Quản lý nhân sự", icon: IdCard },
      { to: "/admin/contract-stats", label: "Thống kê hợp đồng", icon: ChartPie },
      { to: "/admin/contract-policy", label: "Chính sách hợp đồng", icon: FileSignature },
      { to: "/admin/notifications", label: "Thông báo", icon: Bell, badge: context.unreadNotifCount },
      { to: "/admin/settings", label: "Cài đặt", icon: Settings },
    ]),
  ];
}
