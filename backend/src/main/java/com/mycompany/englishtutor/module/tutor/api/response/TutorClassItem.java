package com.mycompany.englishtutor.module.tutor.api.response;

import java.time.LocalDate;

/** Một lớp đang dạy thử / dạy chính thức của gia sư, dùng ở ngăn chi tiết trang nhân viên hỗ trợ. */
public record TutorClassItem(
        Long classId,
        String className,
        Long studentId,
        String studentName,
        String status,
        LocalDate startDate) {}
