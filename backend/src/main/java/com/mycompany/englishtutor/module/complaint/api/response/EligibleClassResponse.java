package com.mycompany.englishtutor.module.complaint.api.response;

import java.time.LocalDate;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Lớp có thể tạo đơn: đang dạy thử hoặc còn trong tháng đầu học chính thức. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class EligibleClassResponse {
    Long classId;
    String className;
    /** TRIAL hoặc ACTIVE. */
    String status;
    String teachingMode;
    String studentName;
    String parentName;
    String parentPhone;
    String tutorName;
    LocalDate activeFrom;
    /** Ngày cuối cùng nhận đơn; null khi lớp còn dạy thử. */
    LocalDate windowEnd;
    /** Lớp đang có đơn chưa đóng nên không tạo thêm được. */
    boolean hasOpenComplaint;
    /** Lớp có đơn "Lớp cần gia sư" nên ghép lại được; lớp tạo từ nhắn tin chỉ hủy được. */
    boolean rematchable;
}
