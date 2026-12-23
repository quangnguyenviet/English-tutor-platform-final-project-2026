package com.mycompany.englishtutor.module.messaging.seed;

import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Nội dung tin nhắn mẫu cho seed Rocket.Chat. Chỉ dùng bởi {@link DevSeedRocketChatProvisioner}
 * và chỉ hoạt động khi bật cấu hình development.
 */
public final class DevSeedChatContent {

    private DevSeedChatContent() {}

    public record Message(long senderId, String text, boolean staff) {}

    public record ChannelSeed(String name, boolean publicChannel, Set<Long> memberIds, List<Message> messages) {}

    private static Message m(long senderId, String text) {
        return new Message(senderId, text, false);
    }

    private static Message staff(long senderId, String text) {
        return new Message(senderId, text, true);
    }

    /** Tin nhắn của các phòng chat phụ huynh - gia sư theo chat_room.id. */
    public static Map<Long, List<Message>> appRoomMessages() {
        return Map.ofEntries(
            Map.entry(1L, List.of(
                m(4, "Chào chị Phương, tôi là Lan – gia sư IELTS của Khoa."),
                m(10, "Chào cô, Khoa nhà em đang ở mức 5.0, em muốn mục tiêu 6.5 ạ."),
                m(4, "Tôi sẽ tập trung Speaking và ngữ pháp nền. Buổi học tối thứ 2 và thứ 5 bắt đầu từ tuần này nhé."),
                m(10, "Dạ vâng, cảm ơn cô."),
                staff(2, "Trung tâm đã xác nhận lịch học. Chúc hai bên buổi học đầu suôn sẻ ạ."))),
            Map.entry(2L, List.of(
                m(11, "Chào anh Tuấn, tôi nhận lớp giao tiếp cho Khôi."),
                m(22, "Chào thầy, cháu hơi nhút, mong thầy kiên nhẫn ạ."),
                m(11, "Không sao ạ, tôi sẽ bắt đầu bằng các chủ đề gần gũi."))),
            Map.entry(3L, List.of(
                m(28, "Cô Lan ơi, buổi học thử tuần sau có cần chuẩn bị gì không ạ?"),
                m(4, "Bé chỉ cần mang vở và sách Tiếng Anh, mình sẽ kiểm tra trình độ nghe nói trước ạ."),
                staff(18, "Em đã cập nhật lịch học thử cho lớp trong hệ thống."))),
            Map.entry(8L, List.of(
                m(33, "Thầy ơi, tuần sau gia đình em xin học bù vào thứ Tư được không ạ?"),
                m(11, "Được nhé, tôi sẽ điều chỉnh lịch và gửi lại thông tin."))),
            Map.entry(9L, List.of(
                m(10, "Chào thầy, buổi học đầu tiên của Khoa tuần này vẫn giữ lịch cũ chứ ạ?"),
                m(11, "Vâng, lịch học giữ nguyên. Tôi sẽ gửi tài liệu trước buổi học."))),
            Map.entry(15L, List.of(
                m(4, "Chào anh Tuấn, tôi gửi đề xuất học thử cho Khôi, anh xem giúp tôi nhé."),
                m(22, "Cảm ơn thầy, để tôi xem lại lịch rồi phản hồi ạ."))),
            Map.entry(16L, List.of(
                m(7, "Chào chị Hùng, tôi gửi đề xuất lớp cuối tuần cho Quốc Bảo."),
                m(28, "Cảm ơn cô, nhưng cuối tuần gia đình em bận nên chưa sắp xếp được ạ."))),
            Map.entry(17L, List.of(
                m(11, "Chào chị Mai, tôi phải rút đề xuất vì có lịch đột xuất, xin lỗi chị."),
                m(26, "Không sao thầy, em sẽ chờ đề xuất mới."))),
            Map.entry(30L, List.of(
                m(4, "Chào chị Phương, tôi đã nhận được yêu cầu lớp luyện nền IELTS."),
                m(10, "Cảm ơn cô, em muốn Khoa được học thử trước."))),
            Map.entry(32L, List.of(
                m(7, "Chào anh Tuấn, tôi đã xem yêu cầu IELTS Writing của Nam."),
                m(24, "Cảm ơn cô, em mong con được luyện viết nhiều hơn ạ."))),
            Map.entry(33L, List.of(
                m(8, "Chào chị Mai, tôi nhận lớp giao tiếp cuối tuần cho Gia Bảo."),
                m(26, "Cảm ơn thầy, Gia Bảo khá nhút, mong thầy kiên nhẫn."))),
            Map.entry(34L, List.of(
                m(11, "Chào anh Hùng, tôi đã dạy thử cho Quốc Bảo, kết quả khá tốt."),
                m(28, "Cảm ơn thầy, gia đình em sẽ xem và xác nhận sớm ạ."))),
            Map.entry(37L, List.of(
                m(9, "Chào anh Dũng, tôi sẽ bắt đầu lớp TOEIC cho Thu Trang vào tuần này."),
                m(35, "Cảm ơn cô, em muốn con luyện thêm phần Listening."))),
            Map.entry(38L, List.of(
                m(8, "Chào anh Vắng, tôi gửi lịch học thử cho Hải Đăng."),
                m(31, "Cảm ơn thầy, em sẽ sắp xếp thời gian."))),
            Map.entry(39L, List.of(
                m(4, "Chào anh Hùng, tôi đã gửi đề xuất học thử cho Quốc Bảo. Anh xem và xác nhận giúp tôi."),
                m(28, "Vâng, tôi sẽ xem kỹ rồi phản hồi trong hôm nay."))),
            Map.entry(40L, List.of(
                m(7, "Chào anh Hùng, tôi cũng muốn ứng tuyển lớp IELTS cho Quốc Bảo."),
                m(28, "Cảm ơn cô, tôi đang xem đề xuất của gia sư khác trước ạ."))));
    }

    /** Tin nhắn của chat lớp học (học sinh - gia sư) theo class.id. */
    public static Map<Long, List<Message>> classMessages() {
        return Map.ofEntries(
            Map.entry(1L, List.of(
                m(5, "Thầy ơi, tối nay em vào lớp muộn 10 phút được không ạ?"),
                m(4, "Được em, thầy sẽ chờ. Em tranh thủ làm phần Reading trước nhé."),
                m(5, "Dạ vâng ạ."),
                m(4, "Hôm nay mình chữa Unit 2, em nhớ mang vở bài tập."))),
            Map.entry(2L, List.of(
                m(23, "Cô ơi, bài tập về nhà là gì ạ?"),
                m(11, "Em viết 5 câu về gia đình bằng thì hiện tại đơn nhé."),
                m(23, "Dạ em cảm ơn cô."))),
            Map.entry(3L, List.of(
                m(7, "Chúng ta sẽ luyện Speaking Part 1 chủ đề Hometown hôm nay."),
                m(25, "Dạ cô, em chuẩn bị rồi ạ."))),
            Map.entry(4L, List.of(
                m(27, "Thầy ơi, em chưa hiểu phần Present Perfect."),
                m(8, "Để thầy gửi ví dụ và bài tập ngắn lên mục tài liệu nhé."))),
            Map.entry(7L, List.of(
                m(5, "Buổi cuối mình tổng kết các thì cơ bản phải không ạ?"),
                m(4, "Đúng rồi em, thầy sẽ gửi đề ôn tập trong tối nay."))),
            Map.entry(12L, List.of(
                m(30, "Thầy ơi, buổi học thử sắp tới mình học gì ạ?"),
                m(11, "Mình kiểm tra Speaking và nghe trước, sau đó thầy tư vấn lộ trình cho em."))),
            Map.entry(17L, List.of(
                m(34, "Cô ơi, tuần sau em nghỉ thứ Hai, mình học bù được không ạ?"),
                m(11, "Được nhé, cô sẽ xếp học bù vào thứ Tư. Em nhớ theo dõi lịch."))),
            Map.entry(18L, List.of(
                m(5, "Cảm ơn thầy vì những buổi học vừa rồi ạ."),
                m(11, "Cố gắng giữ thói quen ôn tập mỗi ngày em nhé."))),
            Map.entry(19L, List.of(
                m(7, "Chúng ta sẽ học bù buổi dạy thử vào chiều thứ Bảy nhé."),
                m(5, "Dạ vâng ạ."))));
    }

    /** Kênh/group của trung tâm trên Rocket.Chat (không gắn với chat_rooms). */
    public static List<ChannelSeed> channels() {
        return List.of(
            new ChannelSeed("englishpath-thong-bao", true,
                Set.of(1L, 2L, 3L, 4L, 6L, 7L, 8L, 9L, 11L, 12L, 18L, 20L), List.of(
                    m(1, "Chào mừng cả nhà đến với không gian làm việc của EnglishPath. Đây là kênh thông báo chung."),
                    m(1, "Lịch bảo trì hệ thống sẽ diễn ra từ 22:00 đến 23:00 Chủ nhật tuần này."),
                    m(2, "Nhắc các bạn cập nhật nhật ký buổi học trước 21:00 mỗi ngày nhé."),
                    m(4, "Đã rõ, cảm ơn trung tâm."))),
            new ChannelSeed("englishpath-hoc-thuat", true,
                Set.of(1L, 2L, 4L, 6L, 7L, 8L, 9L, 11L, 12L, 18L), List.of(
                    m(2, "Tuần này chúng ta rà soát lại giáo án cho các lớp IELTS và giao tiếp."),
                    m(4, "Tôi đã chuẩn bị thêm bộ câu hỏi Speaking Part 2 cho học sinh mục tiêu 6.5."),
                    m(7, "Bộ tài liệu Reading Unit 3 mình để trong thư viện lớp, mọi người tham khảo nhé."),
                    m(11, "Mình sẽ chia sẻ mẫu chữa Writing Task 2 vào chiều nay."))),
            new ChannelSeed("englishpath-van-hanh", false,
                Set.of(1L, 2L, 3L, 18L, 20L), List.of(
                    m(1, "Hôm nay còn 4 đơn tìm gia sư chưa được xử lý, nhờ bộ phận hỗ trợ ưu tiên."),
                    m(2, "Em đang xử lý hai đơn mới, hai đơn còn lại em chuyển cho Hoa."),
                    m(18, "Em nhận phần đơn tỉnh nhé."),
                    m(3, "Kế toán đã đối soát xong các khoản phí tháng này."))),
            new ChannelSeed("englishpath-ke-toan", false,
                Set.of(1L, 3L, 20L), List.of(
                    m(3, "Học phí tháng này đã đối soát xong, còn 2 khoản hoàn đang chờ biên lai."),
                    m(20, "Em kiểm tra lại giao dịch PayOS cuối tuần rồi ạ."),
                    m(1, "Cảm ơn mọi người, nhớ lưu chứng từ đầy đủ."))),
            new ChannelSeed("englishpath-gia-su-ielts", false,
                Set.of(1L, 2L, 4L, 6L, 7L, 11L), List.of(
                    m(4, "Mình chia sẻ bộ câu hỏi Speaking Part 2 về chủ đề Describe a place you visited."),
                    m(7, "Cảm ơn bạn, mình sẽ dùng cho lớp Writing có liên quan."),
                    m(6, "Mình thêm phần từ vựng Travel cho các bạn mới bắt đầu nhé."))));
    }
}
