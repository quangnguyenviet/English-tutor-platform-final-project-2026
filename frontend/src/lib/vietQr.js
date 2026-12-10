// Đọc thông tin chuyển khoản từ chuỗi VietQR (chuẩn EMVCo) mà PayOS trả về.

// Mã BIN NAPAS của các ngân hàng phổ biến.
const BANKS = {
  970403: "Sacombank", 970405: "Agribank", 970407: "Techcombank", 970409: "Bac A Bank",
  970412: "PVcomBank", 970415: "VietinBank", 970416: "ACB", 970418: "BIDV",
  970419: "NCB", 970422: "MB Bank", 970423: "TPBank", 970424: "Shinhan Bank",
  970425: "ABBANK", 970426: "MSB", 970427: "VietABank", 970428: "Nam A Bank",
  970429: "SCB", 970431: "Eximbank", 970432: "VPBank", 970436: "Vietcombank",
  970437: "HDBank", 970438: "BaoViet Bank", 970440: "SeABank", 970441: "VIB",
  970443: "SHB", 970448: "OCB", 970449: "LPBank", 970452: "KienlongBank",
  970454: "BVBank", 970457: "Woori Bank",
};

// Tên đầy đủ để hiển thị trên trang chuyển khoản; ngân hàng không có ở đây dùng tên ngắn.
const BANK_FULL_NAMES = {
  970403: "Ngân hàng TMCP Sài Gòn Thương Tín", 970405: "Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam",
  970407: "Ngân hàng TMCP Kỹ thương Việt Nam", 970415: "Ngân hàng TMCP Công thương Việt Nam",
  970416: "Ngân hàng TMCP Á Châu", 970418: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam",
  970422: "Ngân hàng TMCP Quân đội", 970423: "Ngân hàng TMCP Tiên Phong",
  970426: "Ngân hàng TMCP Hàng Hải Việt Nam", 970431: "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam",
  970432: "Ngân hàng TMCP Việt Nam Thịnh Vượng", 970436: "Ngân hàng TMCP Ngoại thương Việt Nam",
  970437: "Ngân hàng TMCP Phát triển TP. Hồ Chí Minh", 970440: "Ngân hàng TMCP Đông Nam Á",
  970441: "Ngân hàng TMCP Quốc tế Việt Nam", 970443: "Ngân hàng TMCP Sài Gòn – Hà Nội",
  970448: "Ngân hàng TMCP Phương Đông", 970449: "Ngân hàng TMCP Lộc Phát Việt Nam",
};

/** Tách chuỗi dạng [mã 2 số][độ dài 2 số][giá trị]. */
function readFields(text) {
  const fields = {};
  let i = 0;
  while (i + 4 <= text.length) {
    const length = Number(text.slice(i + 2, i + 4));
    if (!Number.isInteger(length)) break;
    fields[text.slice(i, i + 2)] = text.slice(i + 4, i + 4 + length);
    i += 4 + length;
  }
  return fields;
}

/** Trả về null khi chuỗi không có tài khoản nhận. */
export function parseVietQr(qrCode) {
  const root = readFields(qrCode || "");
  const receiver = readFields(readFields(root["38"] || "")["01"] || "");
  const bin = receiver["00"];
  const accountNumber = receiver["01"];
  if (!bin || !accountNumber) return null;
  return {
    bin,
    bankName: BANKS[bin] || `Ngân hàng mã BIN ${bin}`,
    bankFullName: BANK_FULL_NAMES[bin] || BANKS[bin] || `Ngân hàng mã BIN ${bin}`,
    accountNumber,
    content: readFields(root["62"] || "")["08"] || "",
  };
}
