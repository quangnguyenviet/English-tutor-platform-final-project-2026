/** Menu con dùng chung cho admin và lễ tân (mục có `collapsible`, xổ ra/thu lại ở sidebar). */

export const classRequestChildren = (base, pendingCount) => [
  { to: `${base}/open`, label: "Đã đăng" },
  { to: `${base}/new`, label: "Chờ xử lý", badge: pendingCount },
  { to: `${base}/trial`, label: "Đang dạy thử" },
  { to: `${base}/matched`, label: "Ghép thành công" },
  { to: `${base}/rematch`, label: "Đang ghép lại" },
  { to: `${base}/cancelled`, label: "Đã hủy" },
];

export const classManagementChildren = (base, failedCount) => [
  { to: `${base}/trial`, label: "Lớp đang dạy thử" },
  { to: `${base}/active`, label: "Lớp học chính thức" },
  { to: `${base}/failed`, label: "Dạy thử thất bại cần xử lý", badge: failedCount },
];
