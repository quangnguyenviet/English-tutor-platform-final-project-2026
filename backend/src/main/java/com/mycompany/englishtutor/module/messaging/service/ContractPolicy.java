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

    public static final int CURRENT_VERSION = 2;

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

        return Map.of("serviceFee", serviceFee, "trialSession", trialSession, "standardTerms", standardTerms(classMode));
    }

    /**
     * Các điều khoản chuẩn của hợp đồng (quyền/nghĩa vụ các bên, bảo vệ dữ liệu, chấm dứt hợp đồng, quyết toán khi
     * hủy lớp, khiếu nại, trách nhiệm, giao kết điện tử) — nội dung cố định theo mẫu hợp đồng của trung tâm, không
     * phụ thuộc vào dữ liệu riêng của từng hợp đồng (trừ quyết toán khi hủy lớp khác nhau giữa lớp online và tại
     * nhà). Xem {@code Hop_Dong_Mau_Gia_Su.md} ở gốc dự án để đối chiếu đầy đủ; phải khớp với
     * {@code contractPolicy.js} (hàm {@code standardContractTerms}) ở frontend.
     */
    private static List<Map<String, Object>> standardTerms(String classMode) {
        List<Map<String, String>> settlement = "ONLINE".equals(classMode)
                ? List.of(
                        segment("normal", "Phụ huynh hoặc gia sư yêu cầu hủy (do lỗi của phụ huynh): hoàn phụ huynh **70%** học phí các buổi chưa học; gia sư nhận tiền các buổi đã dạy sau khi trừ phí."),
                        segment("normal", "Gia sư gặp bất khả kháng: hoàn phụ huynh **100%** học phí các buổi chưa học; gia sư nhận tiền các buổi đã dạy sau khi trừ phí."),
                        segment("warning", "Gia sư tự ý bỏ dạy: hoàn phụ huynh 100% học phí đã nộp, khóa tài khoản gia sư."),
                        segment("normal", "Khoản 30% học phí các buổi chưa học không hoàn (trường hợp đầu) do trung tâm giữ lại để bù đắp chi phí kết nối, quản lý lớp; gia sư không được hưởng khoản này."))
                : List.of(
                        segment("normal", "Phụ huynh hoặc gia sư yêu cầu hủy, hoặc gia sư gặp bất khả kháng: phụ huynh trả gia sư các buổi đã dạy; gia sư nộp phí dịch vụ theo số buổi đã dạy."),
                        segment("warning", "Gia sư tự ý bỏ dạy: phí đã nộp không hoàn, khóa tài khoản gia sư."));

        return List.of(
                clause("Quyền và nghĩa vụ của trung tâm", List.of(
                        segment("normal", "Kiểm tra hồ sơ, giấy tờ của gia sư trước khi cho nhận lớp; công khai quy định, mức phí; thu, chi đúng số tiền, đúng thời hạn."),
                        segment("normal", "Cung cấp chức năng theo dõi lịch học, nhật ký buổi học, tài liệu và bài tập; tiếp nhận, xác minh, trả lời khiếu nại."),
                        segment("normal", "Được tạm khóa hoặc khóa tài khoản vi phạm hợp đồng, sau khi thông báo lý do cho người vi phạm."))),
                clause("Quyền và nghĩa vụ của phụ huynh", List.of(
                        segment("normal", "Cung cấp đúng thông tin về con, lịch học, địa điểm; thanh toán đủ, đúng hạn."),
                        segment("normal", "Được kiểm tra giấy tờ của gia sư; được theo dõi quá trình học của con; được yêu cầu đổi gia sư, hủy lớp, hoàn tiền theo điều khoản chấm dứt và quyết toán bên dưới."))),
                clause("Quyền và nghĩa vụ của gia sư", List.of(
                        segment("normal", "Dạy đúng lịch, đúng nội dung phù hợp mục tiêu học tập của học sinh; cập nhật nhật ký buổi học, tài liệu, bài tập trên nền tảng."),
                        segment("normal", "Chịu trách nhiệm về tính trung thực của bằng cấp, chứng chỉ đã khai; tuân thủ quy định về dạy thêm, học thêm."),
                        segment("normal", "Buổi học đầu tiên: đến đúng giờ, mang đầy đủ căn cước, thẻ sinh viên/giáo viên, bằng cấp, chứng chỉ đã khai để phụ huynh kiểm tra; đánh giá trình độ học sinh và xây dựng kế hoạch dạy."),
                        segment("warning", "Ngay sau buổi dạy đầu tiên, phải báo trung tâm tình hình học tập và việc phụ huynh có đồng ý học tiếp hay không. Với lớp trực tuyến, gia sư không báo thì tự chịu rủi ro nếu sau đó phụ huynh không thanh toán."),
                        segment("normal", "Khi gặp sự kiện bất khả kháng, phải thông báo và trao đổi với phụ huynh trước, đồng thời báo trung tâm để xác minh."),
                        segment("normal", "Không có hành vi xâm phạm thân thể, danh dự, nhân phẩm của học sinh."))),
                clause("Bảo vệ dữ liệu cá nhân và trẻ em", List.of(
                        segment("normal", "Trung tâm chỉ xử lý dữ liệu của các bên và học sinh cho mục đích lập, thực hiện hợp đồng, quản lý lớp, thanh toán, giải quyết khiếu nại."),
                        segment("normal", "Phụ huynh, với tư cách người đại diện theo pháp luật, đồng ý cho xử lý dữ liệu của con trong phạm vi trên; có quyền được biết, xem, chỉnh sửa, rút lại sự đồng ý, yêu cầu xóa theo quy định pháp luật."),
                        segment("normal", "Gia sư chỉ dùng thông tin của phụ huynh và học sinh để giảng dạy, không chia sẻ cho người khác kể cả sau khi hợp đồng kết thúc. Phụ huynh chỉ dùng bản sao giấy tờ của gia sư để xác minh, quản lý việc học."))),
                clause("Chấm dứt hợp đồng", List.of(
                        segment("normal", "Hợp đồng chấm dứt khi: lớp kết thúc theo thời hạn hoặc các bên thỏa thuận; một bên từ chối học tiếp sau buổi dạy thử; một bên đơn phương chấm dứt theo hợp đồng này (phải báo trước các bên còn lại trong thời gian hợp lý)."),
                        segment("normal", "Trong tháng đầu: phụ huynh được yêu cầu đổi gia sư hoặc hủy lớp; gia sư được yêu cầu hủy lớp hoặc đổi gia sư khi có lỗi của phụ huynh hoặc gặp bất khả kháng, sau khi trung tâm xác minh."),
                        segment("normal", "Trường hợp đổi gia sư, đổi học phí, số buổi, hình thức: phải lập hợp đồng mới để thay thế."))),
                clause("ONLINE".equals(classMode) ? "Quyết toán khi hủy lớp trong tháng đầu (lớp online)" : "Quyết toán khi hủy lớp trong tháng đầu (lớp tại nhà)",
                        settlement),
                clause("Khiếu nại và giải quyết tranh chấp", List.of(
                        segment("normal", "Khiếu nại được thực hiện qua điện thoại hoặc trực tiếp với trung tâm; các bên ưu tiên thương lượng, hòa giải."),
                        segment("normal", "Không giải quyết được thì một bên có quyền yêu cầu cơ quan bảo vệ quyền lợi người tiêu dùng hỗ trợ hoặc khởi kiện tại Tòa án có thẩm quyền. Không điều khoản nào của hợp đồng này làm mất hoặc hạn chế quyền khiếu nại, khởi kiện của người tiêu dùng theo pháp luật."))),
                clause("Trách nhiệm do vi phạm và giao kết điện tử", List.of(
                        segment("normal", "Bên vi phạm gây thiệt hại phải bồi thường thiệt hại thực tế; trung tâm không được miễn trách nhiệm đối với lỗi của chính mình."),
                        segment("normal", "Hợp đồng được lập dưới dạng thông điệp dữ liệu, giao kết bằng xác nhận điện tử trên nền tảng (đăng nhập tài khoản, đọc toàn văn và bấm xác nhận) thay cho chữ ký trên giấy. Nền tảng lưu người xác nhận, thời điểm, và nội dung đã xác nhận không được sửa."))));
    }

    private static Map<String, Object> clause(String title, List<Map<String, String>> segments) {
        return Map.of("title", title, "segments", segments);
    }

    private static Map<String, String> segment(String tone, String text) {
        return Map.of("tone", tone, "text", text);
    }

    private static String formatPercent(BigDecimal value) {
        BigDecimal stripped = value.stripTrailingZeros();
        return stripped.scale() < 0 ? stripped.setScale(0).toPlainString() : stripped.toPlainString();
    }
}
