package com.mycompany.englishtutor.module.messaging.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Sinh nội dung các điều khoản chính sách (phí dịch vụ, buổi học thử) để chốt lại (snapshot) vào
 * {@code contracts.policy_snapshot} ngay lúc tạo hợp đồng — nội dung đã lưu không đổi theo hợp đồng cũ dù sau này
 * sửa câu chữ ở đây. {@code CURRENT_VERSION} chỉ là nhãn phục vụ debug/thống kê, việc hiển thị luôn dùng snapshot.
 *
 * <p>Mỗi đoạn trong một điều khoản là một segment {@code tone} ("normal" | "warning") + {@code text}; trong
 * {@code text}, cặp {@code **...**} đánh dấu phần in đậm, do frontend tự tách khi render.
 */
public final class ContractPolicy {

    public static final int CURRENT_VERSION = 1;

    private ContractPolicy() {
    }

    /** {@code classMode}: ONLINE | AT_HOME. {@code feePercentage}: % phí dịch vụ đã chốt cho hợp đồng này. */
    public static Map<String, Object> snapshot(String classMode, BigDecimal feePercentage) {
        String feeText = formatPercent(feePercentage);
        List<Map<String, String>> serviceFee = "ONLINE".equals(classMode)
                ? List.of(
                        segment("normal", "Tháng đầu tiên, trung tâm đứng ra thu học phí; gia sư không tự nhận học phí từ phụ huynh trong tháng này."),
                        segment("normal", "Dạy xong buổi đầu, gia sư có trách nhiệm báo lại cho trung tâm để trung tâm liên hệ thu học phí 1 tháng."),
                        segment("warning", "Lưu ý: nếu gia sư không báo lại sau buổi đầu, gia sư chịu toàn bộ rủi ro nếu sau đó phụ huynh không thanh toán."),
                        segment("normal", "Khi dạy đủ số buổi của 1 tháng (số buổi/tuần × 4 tuần), gia sư liên hệ trung tâm để nhận lương, đã trừ **"
                                + feeText + "%** phí dịch vụ."))
                : List.of(
                        segment("normal", "Phụ huynh thanh toán học phí trực tiếp cho gia sư; gia sư đóng lại **" + feeText
                                + "%** học phí mỗi buổi dạy cho trung tâm làm phí dịch vụ."));

        List<Map<String, String>> trialSession = List.of(
                segment("normal", "Buổi học thử miễn phí nếu học sinh không hiểu bài và không học tiếp. Nếu học sinh đồng ý học tiếp, "
                        + "buổi này vẫn được tính lương như bình thường."));

        return Map.of("serviceFee", serviceFee, "trialSession", trialSession);
    }

    private static Map<String, String> segment(String tone, String text) {
        return Map.of("tone", tone, "text", text);
    }

    private static String formatPercent(BigDecimal value) {
        BigDecimal stripped = value.stripTrailingZeros();
        return stripped.scale() < 0 ? stripped.setScale(0).toPlainString() : stripped.toPlainString();
    }
}
