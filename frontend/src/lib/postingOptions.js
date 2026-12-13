/** Lựa chọn dùng chung cho tin tìm gia sư: wizard phụ huynh và màn xử lý đơn của nhân viên hỗ trợ. */
export const GENDER_OPTIONS = [
  { value: "ANY", label: "Không yêu cầu" },
  { value: "FEMALE", label: "Gia sư Nữ" },
  { value: "MALE", label: "Gia sư Nam" },
];

export const TUTOR_OPTIONS = [
  { value: "ANY", label: "Không yêu cầu (Sinh viên / Giáo viên)" },
  { value: "STUDENT", label: "Sinh viên chuyên ngữ / IELTS cao" },
  { value: "TEACHER", label: "Giáo viên Tiếng Anh" },
];

export const DURATION_OPTIONS = [
  { value: "SHORT_TERM", label: "Lớp ngắn hạn (dưới 3 tháng)" },
  { value: "REGULAR", label: "Lớp thông thường (từ 3 tháng trở lên)" },
];

/** Khối lớp / đối tượng học — khớp với form đăng tin của phụ huynh. */
export const GRADE_OPTIONS = [
  { value: "Tiểu học (Lớp 1 - 5)", label: "Tiểu học (Lớp 1 - 5)" },
  { value: "THCS (Lớp 6 - 9)", label: "THCS (Lớp 6 - 9)" },
  { value: "THPT (Lớp 10 - 12)", label: "THPT (Lớp 10 - 12)" },
  { value: "Sinh viên / Người đi làm", label: "Sinh viên / Người đi làm" },
];

export const TEACHING_MODE_OPTIONS = [
  { value: "AT_HOME", label: "Học trực tiếp tại nhà" },
  { value: "ONLINE", label: "Học trực tuyến (Online)" },
];

/** "other" là thỏa thuận thêm (không chốt phút cụ thể). */
export const SESSION_DURATION_OPTIONS = [
  { value: "60", label: "60 phút (1 tiếng)" },
  { value: "90", label: "90 phút (1.5 tiếng)" },
  { value: "120", label: "120 phút (2 tiếng)" },
  { value: "other", label: "Thỏa thuận thêm" },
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
