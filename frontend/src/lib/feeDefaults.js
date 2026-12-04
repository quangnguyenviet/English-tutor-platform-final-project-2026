/** Tỷ lệ phí nhận lớp mặc định theo loại lớp (platform_fee_policies); chưa chọn loại thì tính lớp thông thường. */
export const defaultFee = (rates, durationType) => rates?.[durationType || "REGULAR"];

/**
 * Giá trị điền sẵn vào form: mức lưu trên đơn nếu lễ tân đã chỉnh riêng, ngược lại theo chính sách.
 * 40 là mặc định của cột trong database nên coi như chưa ai chỉnh.
 */
export function initialFee(stored, rates, durationType) {
  const policy = defaultFee(rates, durationType);
  if (policy == null) return stored ?? 40;
  const untouched = stored == null || Number(stored) === 40 || Object.values(rates).some((r) => Number(r) === Number(stored));
  return untouched ? Number(policy) : Number(stored);
}
