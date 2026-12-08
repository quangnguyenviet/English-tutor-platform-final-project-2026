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
    bankName: BANKS[bin] || `Ngân hàng mã BIN ${bin}`,
    accountNumber,
    content: readFields(root["62"] || "")["08"] || "",
  };
}
