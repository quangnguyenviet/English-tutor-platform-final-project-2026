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

/**
 * Các điều khoản chuẩn của hợp đồng (quyền/nghĩa vụ các bên, bảo vệ dữ liệu, chấm dứt hợp đồng, quyết toán khi
 * hủy lớp, khiếu nại, trách nhiệm, giao kết điện tử) — nội dung cố định theo mẫu hợp đồng của trung tâm, không
 * phụ thuộc vào dữ liệu riêng của từng hợp đồng (trừ Điều 10 khác nhau giữa lớp online và tại nhà).
 * Xem `Hop_Dong_Mau_Gia_Su.md` ở gốc dự án để đối chiếu đầy đủ (Điều 1, 3, 4 đã hiển thị qua thông tin hợp đồng
 * và chính sách phí dịch vụ/buổi học thử ở trên nên không lặp lại ở đây).
 */
export function standardContractTerms(classMode) {
  const settlement = classMode === "ONLINE"
    ? [
        { tone: "normal", text: "Phụ huynh hoặc gia sư yêu cầu hủy (do lỗi của phụ huynh): hoàn phụ huynh **70%** học phí các buổi chưa học; gia sư nhận tiền các buổi đã dạy sau khi trừ phí." },
        { tone: "normal", text: "Gia sư gặp bất khả kháng: hoàn phụ huynh **100%** học phí các buổi chưa học; gia sư nhận tiền các buổi đã dạy sau khi trừ phí." },
        { tone: "warning", text: "Gia sư tự ý bỏ dạy: hoàn phụ huynh 100% học phí đã nộp, khóa tài khoản gia sư." },
        { tone: "normal", text: "Khoản 30% học phí các buổi chưa học không hoàn (trường hợp đầu) do trung tâm giữ lại để bù đắp chi phí kết nối, quản lý lớp; gia sư không được hưởng khoản này." },
      ]
    : [
        { tone: "normal", text: "Phụ huynh hoặc gia sư yêu cầu hủy, hoặc gia sư gặp bất khả kháng: phụ huynh trả gia sư các buổi đã dạy; gia sư nộp phí dịch vụ theo số buổi đã dạy." },
        { tone: "warning", text: "Gia sư tự ý bỏ dạy: phí đã nộp không hoàn, khóa tài khoản gia sư." },
      ];

  return [
    {
      title: "Quyền và nghĩa vụ của trung tâm",
      segments: [
        { tone: "normal", text: "Kiểm tra hồ sơ, giấy tờ của gia sư trước khi cho nhận lớp; công khai quy định, mức phí; thu, chi đúng số tiền, đúng thời hạn." },
        { tone: "normal", text: "Cung cấp chức năng theo dõi lịch học, nhật ký buổi học, tài liệu và bài tập; tiếp nhận, xác minh, trả lời khiếu nại." },
        { tone: "normal", text: "Được tạm khóa hoặc khóa tài khoản vi phạm hợp đồng, sau khi thông báo lý do cho người vi phạm." },
      ],
    },
    {
      title: "Quyền và nghĩa vụ của phụ huynh",
      segments: [
        { tone: "normal", text: "Cung cấp đúng thông tin về con, lịch học, địa điểm; thanh toán đủ, đúng hạn." },
        { tone: "normal", text: "Được kiểm tra giấy tờ của gia sư; được theo dõi quá trình học của con; được yêu cầu đổi gia sư, hủy lớp, hoàn tiền theo điều khoản chấm dứt và quyết toán bên dưới." },
      ],
    },
    {
      title: "Quyền và nghĩa vụ của gia sư",
      segments: [
        { tone: "normal", text: "Dạy đúng lịch, đúng nội dung phù hợp mục tiêu học tập của học sinh; cập nhật nhật ký buổi học, tài liệu, bài tập trên nền tảng." },
        { tone: "normal", text: "Chịu trách nhiệm về tính trung thực của bằng cấp, chứng chỉ đã khai; tuân thủ quy định về dạy thêm, học thêm." },
        { tone: "normal", text: "Buổi học đầu tiên: đến đúng giờ, mang đầy đủ căn cước, thẻ sinh viên/giáo viên, bằng cấp, chứng chỉ đã khai để phụ huynh kiểm tra; đánh giá trình độ học sinh và xây dựng kế hoạch dạy." },
        { tone: "warning", text: "Ngay sau buổi dạy đầu tiên, phải báo trung tâm tình hình học tập và việc phụ huynh có đồng ý học tiếp hay không. Với lớp trực tuyến, gia sư không báo thì tự chịu rủi ro nếu sau đó phụ huynh không thanh toán." },
        { tone: "normal", text: "Khi gặp sự kiện bất khả kháng, phải thông báo và trao đổi với phụ huynh trước, đồng thời báo trung tâm để xác minh." },
        { tone: "normal", text: "Không có hành vi xâm phạm thân thể, danh dự, nhân phẩm của học sinh." },
      ],
    },
    {
      title: "Bảo vệ dữ liệu cá nhân và trẻ em",
      segments: [
        { tone: "normal", text: "Trung tâm chỉ xử lý dữ liệu của các bên và học sinh cho mục đích lập, thực hiện hợp đồng, quản lý lớp, thanh toán, giải quyết khiếu nại." },
        { tone: "normal", text: "Phụ huynh, với tư cách người đại diện theo pháp luật, đồng ý cho xử lý dữ liệu của con trong phạm vi trên; có quyền được biết, xem, chỉnh sửa, rút lại sự đồng ý, yêu cầu xóa theo quy định pháp luật." },
        { tone: "normal", text: "Gia sư chỉ dùng thông tin của phụ huynh và học sinh để giảng dạy, không chia sẻ cho người khác kể cả sau khi hợp đồng kết thúc. Phụ huynh chỉ dùng bản sao giấy tờ của gia sư để xác minh, quản lý việc học." },
      ],
    },
    {
      title: "Chấm dứt hợp đồng",
      segments: [
        { tone: "normal", text: "Hợp đồng chấm dứt khi: lớp kết thúc theo thời hạn hoặc các bên thỏa thuận; một bên từ chối học tiếp sau buổi dạy thử; một bên đơn phương chấm dứt theo hợp đồng này (phải báo trước các bên còn lại trong thời gian hợp lý)." },
        { tone: "normal", text: "Trong tháng đầu: phụ huynh được yêu cầu đổi gia sư hoặc hủy lớp; gia sư được yêu cầu hủy lớp hoặc đổi gia sư khi có lỗi của phụ huynh hoặc gặp bất khả kháng, sau khi trung tâm xác minh." },
        { tone: "normal", text: "Trường hợp đổi gia sư, đổi học phí, số buổi, hình thức: phải lập hợp đồng mới để thay thế." },
      ],
    },
    {
      title: classMode === "ONLINE" ? "Quyết toán khi hủy lớp trong tháng đầu (lớp online)" : "Quyết toán khi hủy lớp trong tháng đầu (lớp tại nhà)",
      segments: settlement,
    },
    {
      title: "Khiếu nại và giải quyết tranh chấp",
      segments: [
        { tone: "normal", text: "Khiếu nại được thực hiện qua điện thoại hoặc trực tiếp với trung tâm; các bên ưu tiên thương lượng, hòa giải." },
        { tone: "normal", text: "Không giải quyết được thì một bên có quyền yêu cầu cơ quan bảo vệ quyền lợi người tiêu dùng hỗ trợ hoặc khởi kiện tại Tòa án có thẩm quyền. Không điều khoản nào của hợp đồng này làm mất hoặc hạn chế quyền khiếu nại, khởi kiện của người tiêu dùng theo pháp luật." },
      ],
    },
    {
      title: "Trách nhiệm do vi phạm và giao kết điện tử",
      segments: [
        { tone: "normal", text: "Bên vi phạm gây thiệt hại phải bồi thường thiệt hại thực tế; trung tâm không được miễn trách nhiệm đối với lỗi của chính mình." },
        { tone: "normal", text: "Hợp đồng được lập dưới dạng thông điệp dữ liệu, giao kết bằng xác nhận điện tử trên nền tảng (đăng nhập tài khoản, đọc toàn văn và bấm xác nhận) thay cho chữ ký trên giấy. Nền tảng lưu người xác nhận, thời điểm, và nội dung đã xác nhận không được sửa." },
      ],
    },
  ];
}
