package com.mycompany.englishtutor.shared.util;

/**
 * Điều kiện SQL "lớp dạy thử thất bại đã được nhân viên hỗ trợ xác nhận": gia sư mất quyền xem SĐT và địa chỉ phụ huynh.
 * Xác nhận là ghép lại hoặc hủy đơn, hoặc đóng việc xử lý báo cáo (RESOLVED, dùng cho cả lớp không có đơn).
 * Gia sư mới tự báo thất bại thì chưa khóa. Lớp đã từng kích hoạt ({@code active_from}) không thuộc diện này.
 */
public final class TrialContactLock {

    private TrialContactLock() {}

    /** @param r bí danh của bảng {@code trial_reports}: đúng khi báo cáo chưa bị nhân viên hỗ trợ bác. */
    public static String notRejected(String r) {
        return " NOT EXISTS (SELECT 1 FROM trial_report_tasks rj WHERE rj.trial_report_id = " + r
                + ".id AND rj.resolution = 'REPORT_REJECTED') ";
    }

    /**
     * Đơn (class_requests) của lớp {@code c}, suy ra qua chuỗi quan hệ thật (classes.class_request_id đã
     * bỏ vì dư thừa): classes.contract_id -> contracts.room_id -> chat_rooms.class_application_id ->
     * class_applications.class_request_id.
     */
    private static String classRequestIdOf(String c) {
        return """
                (SELECT lca_.class_request_id FROM contracts lctr_
                 JOIN chat_rooms lcroom_ ON lcroom_.id = lctr_.room_id
                 JOIN class_applications lca_ ON lca_.id = lcroom_.class_application_id
                 WHERE lctr_.id = %1$s.contract_id)""".formatted(c);
    }

    /** @param c bí danh của bảng {@code classes} trong câu truy vấn; không có lớp thì trả FALSE. */
    public static String sql(String c) {
        String requestId = classRequestIdOf(c);
        return """
                COALESCE(%1$s.status IN ('TRIAL_FAIL', 'CANCELLED') AND %1$s.active_from IS NULL AND (
                    EXISTS (SELECT 1 FROM class_applications lk WHERE lk.class_request_id = %2$s
                            AND lk.tutor_id = %1$s.tutor_id AND lk.status = 'TERMINATED')
                    OR EXISTS (SELECT 1 FROM trial_reports lr_ JOIN trial_report_tasks lt ON lt.trial_report_id = lr_.id
                               WHERE lr_.class_id = %1$s.id AND lt.status = 'RESOLVED'
                                 AND lt.resolution IS DISTINCT FROM 'REPORT_REJECTED')
                    OR (%1$s.status = 'TRIAL_FAIL' AND EXISTS (SELECT 1 FROM class_requests lq
                               WHERE lq.id = %2$s AND lq.status IN ('REMATCH', 'OPEN', 'CANCELLED')))), FALSE)""".formatted(c, requestId);
    }
}
