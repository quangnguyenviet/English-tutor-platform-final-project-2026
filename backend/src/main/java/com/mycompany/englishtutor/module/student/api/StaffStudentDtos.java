package com.mycompany.englishtutor.module.student.api;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** DTO cho trang "Quản lý học sinh" của nhân viên hỗ trợ / admin. */
public final class StaffStudentDtos {

    private StaffStudentDtos() {}

    /** Một dòng trong danh sách học sinh. {@code tutorNames}: gia sư các lớp TRIAL/ACTIVE, null nếu chưa có. */
    public record StudentListItem(
            Long id,
            String fullName,
            String grade,
            String level,
            String school,
            String learningGoal,
            String parentName,
            String parentPhone,
            String province,
            String district,
            String tutorNames,
            String status,
            OffsetDateTime createdAt) {}

    public record StudentClassItem(
            Long classId,
            String className,
            Long tutorId,
            String tutorName,
            String status,
            LocalDate startDate) {}

    public record StudentDetail(StudentListItem student, List<StudentClassItem> classes) {}

    public record StudentStatusRequest(
            @NotBlank @Pattern(regexp = "ACTIVE|INACTIVE", message = "Trạng thái chỉ nhận ACTIVE hoặc INACTIVE")
            String status) {}
}
