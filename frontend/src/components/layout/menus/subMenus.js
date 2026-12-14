/** Menu con dùng chung cho admin và nhân viên hỗ trợ (mục có `collapsible`, xổ ra/thu lại ở sidebar). */

/** `todoCount`: số lớp dạy thử cần nhân viên hỗ trợ xử lý (chờ xác nhận + báo cáo muộn), hiện ở mục "Dạy thử". */
export const classManagementChildren = (base, todoCount) => [
  { to: `${base}/trial`, label: "Dạy thử", badge: todoCount || undefined },
  { to: `${base}/active`, label: "Chính thức" },
  { to: `${base}/cancelled`, label: "Đã hủy" },
];

export const classRequestChildren = (base, counts = {}) => [
  { to: `${base}?view=mine`, label: "Của tôi", badge: counts.mine },
  { to: `${base}?view=unassigned`, label: "Chưa gán", badge: counts.unassigned },
  { to: `${base}?view=all`, label: "Tất cả", badge: counts.all },
];
