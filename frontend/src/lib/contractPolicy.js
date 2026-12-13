/**
 * Bản dựng tạm các điều khoản chính sách (phí dịch vụ, buổi học thử) chỉ dùng cho bản xem trước trước khi gửi
 * hợp đồng — lúc đó hợp đồng chưa tồn tại nên chưa có `policySnapshot` chốt từ backend. Sau khi gửi, nội dung
 * hiển thị luôn lấy từ `proposal.policySnapshot` (đã lưu tại thời điểm tạo), không dùng hàm này nữa. Phải khớp
 * với `ContractPolicy.java` ở backend.
 */
export function localPolicySnapshot(classMode, feePercentage) {
  const feeText = feePercentage != null ? `${Number(feePercentage)}` : null;
  const feeClause = feeText != null ? `**${feeText}%**` : "**tỷ lệ phí hiện hành của trung tâm**";

  const serviceFee =
    classMode === "ONLINE"
      ? [
          { tone: "normal", text: "Tháng đầu tiên, trung tâm đứng ra thu học phí; gia sư không tự nhận học phí từ phụ huynh trong tháng này." },
          { tone: "normal", text: "Dạy xong buổi đầu, gia sư có trách nhiệm báo lại cho trung tâm để trung tâm liên hệ thu học phí 1 tháng." },
          { tone: "warning", text: "Lưu ý: nếu gia sư không báo lại sau buổi đầu, gia sư chịu toàn bộ rủi ro nếu sau đó phụ huynh không thanh toán." },
          { tone: "normal", text: `Khi dạy đủ số buổi của 1 tháng (số buổi/tuần × 4 tuần), gia sư liên hệ trung tâm để nhận lương, đã trừ ${feeClause} phí dịch vụ.` },
        ]
      : [
          { tone: "normal", text: `Phụ huynh thanh toán học phí trực tiếp cho gia sư; gia sư đóng lại ${feeClause} học phí mỗi buổi dạy cho trung tâm làm phí dịch vụ.` },
        ];

  const trialSession = [
    {
      tone: "normal",
      text: "Buổi học thử miễn phí nếu học sinh không hiểu bài và không học tiếp. Nếu học sinh đồng ý học tiếp, buổi này vẫn được tính lương như bình thường.",
    },
  ];

  return { serviceFee, trialSession };
}
