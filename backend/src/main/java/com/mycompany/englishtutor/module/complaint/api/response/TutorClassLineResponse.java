package com.mycompany.englishtutor.module.complaint.api.response;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.experimental.FieldDefaults;

/** Lớp khác của gia sư sắp bị khóa tài khoản, để Lễ tân biết trước hệ quả. */
@Getter
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TutorClassLineResponse {
    Long classId;
    String className;
    String status;
}
