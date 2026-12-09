package com.mycompany.englishtutor.module.complaint.domain.enums;

/** Tình huống lễ tân xác minh; quyết định cách tính tiền khi hủy lớp hoặc ghép lại. */
public enum ComplaintCaseType {
    TRIAL,
    PARENT_REQUEST,
    TUTOR_PARENT_FAULT,
    TUTOR_FORCE_MAJEURE,
    TUTOR_ABANDONED
}
