package com.mycompany.englishtutor.module.complaint.domain.enums;

/** Tình huống nhân viên hỗ trợ xác minh; quyết định cách tính tiền khi hủy lớp hoặc ghép lại. */
public enum ComplaintCaseType {
    TRIAL,
    /** Hủy lớp trong tháng đầu, phụ huynh hoặc gia sư đều được; chỉ trả tiền các buổi đã dạy. */
    FIRST_MONTH_CANCEL,
    // Các giá trị dưới đây chỉ còn trong đơn cũ.
    PARENT_REQUEST,
    TUTOR_PARENT_FAULT,
    TUTOR_FORCE_MAJEURE,
    TUTOR_ABANDONED
}
