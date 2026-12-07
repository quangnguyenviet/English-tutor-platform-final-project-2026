/** Menu con dùng chung cho admin và lễ tân (mục có `collapsible`, xổ ra/thu lại ở sidebar). */

export const classManagementChildren = (base, failedCount) => [
  { to: `${base}/trial`, label: "Lớp đang dạy thử" },
  { to: `${base}/active`, label: "Lớp học chính thức" },
  { to: `${base}/failed`, label: "Dạy thử thất bại cần xử lý", badge: failedCount },
];
