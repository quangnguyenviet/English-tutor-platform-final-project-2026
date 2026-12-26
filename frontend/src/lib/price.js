/** Học phí mỗi buổi phải là bội số của 1.000đ. Ô để trống được kiểm tra ở nơi khác. */
export const PRICE_THOUSAND_MESSAGE = "Học phí mỗi buổi phải là bội số của 1.000đ (ví dụ 200.000, 215.000).";

export const isThousandPrice = (value) => Number(value || 0) % 1000 === 0;
