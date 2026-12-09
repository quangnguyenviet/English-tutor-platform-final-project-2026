/** Lựa chọn dùng chung cho tin tìm gia sư: wizard phụ huynh và màn xử lý đơn của lễ tân. */
export const GENDER_OPTIONS = [
  { value: "ANY", label: "Không yêu cầu" },
  { value: "FEMALE", label: "Nữ" },
  { value: "MALE", label: "Nam" },
];

export const TUTOR_OPTIONS = [
  { value: "ANY", label: "Không yêu cầu" },
  { value: "STUDENT", label: "Sinh viên" },
  { value: "TEACHER", label: "Giáo viên" },
];

export const DURATION_OPTIONS = [
  { value: "SHORT_TERM", label: "Lớp ngắn hạn (dưới 3 tháng)" },
  { value: "REGULAR", label: "Lớp thông thường (từ 3 tháng trở lên)" },
];

export const GRADE_OPTIONS = [
  ...Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`),
  "Đại học",
  "Người đi làm",
];

export const DAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
export const SHIFTS = ["Sáng", "Chiều", "Tối"];

/** Nhãn của một mã; giá trị tự nhập (không phải mã) được giữ nguyên. */
export const labelOf = (options, value) => options.find((o) => o.value === value)?.label ?? value;

export function availableTimeText(days, shift) {
  if (days.length === 0 && !shift) return null;
  const dayText = days.length ? days.join(", ").toLowerCase().replace("chủ nhật", "Chủ nhật") : "";
  return [shift, dayText].filter(Boolean).join(" ");
}

/** Đọc ngược chuỗi thời gian thành lựa chọn; chuỗi tự nhập thì chỉ nhận ra phần khớp. */
export function parseAvailableTime(text) {
  const value = (text || "").toLowerCase();
  return {
    days: DAYS.filter((day) => value.includes(day.toLowerCase())),
    shift: SHIFTS.find((shift) => value.startsWith(shift.toLowerCase())) || "",
  };
}
