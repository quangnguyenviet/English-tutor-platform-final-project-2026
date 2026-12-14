/** Gộp khoản phí theo lớp và đánh giá từng lần chuyển tiền (đủ, thiếu, dư). Hàm thuần. */

const money = (value) => `${Math.round(value).toLocaleString("vi-VN")} ₫`;

/** Đánh giá lần lượt theo thời gian dựa trên số còn phải nộp trước mỗi lần chuyển. */
function judge(payment, transfers) {
  let remaining = Number(payment.amount || 0);
  return transfers.map((t) => {
    const amount = Number(t.receivedAmount || 0);
    if (t.status === "REFUNDED") return { ...t, verdict: "Đã hoàn lại", alert: false };
    const before = remaining;
    remaining = Math.max(0, remaining - amount);
    if (before === 0) return { ...t, verdict: "Chuyển dư: khoản đã đủ", alert: true };
    if (amount < before) return { ...t, verdict: `Thiếu ${money(before - amount)}`, alert: true };
    if (amount > before) return { ...t, verdict: `Dư ${money(amount - before)}`, alert: true };
    return { ...t, verdict: "Đủ", alert: false };
  });
}

export function groupByClass(payments, transfers) {
  const groups = new Map();
  payments.forEach((payment) => {
    const own = judge(payment, transfers.filter((t) => t.paymentId === payment.id));
    const cancelled = payment.status === "CANCELLED";
    // Khoản huỷ mà chưa từng nhận tiền thì không có gì để đối chiếu.
    if (cancelled && !own.length) return;
    const due = cancelled ? 0 : Number(payment.amount || 0);
    let received = own.filter((t) => t.status !== "REFUNDED").reduce((sum, t) => sum + Number(t.receivedAmount), 0);
    // Khoản đã thu nhưng không có bản ghi giao dịch: coi như đã nhận đủ.
    if (!own.length && payment.status === "PAID") received = due;

    const group = groups.get(payment.classId) || {
      classId: payment.classId,
      className: payment.className || `Lớp #${payment.classId}`,
      payments: [], due: 0, received: 0, missing: 0, excess: 0, transferCount: 0,
    };
    group.payments.push({ payment, transfers: own });
    group.due += due;
    group.received += received;
    // Tính thiếu/dư theo từng khoản để khoản dư không che mất khoản còn thiếu.
    group.missing += Math.max(0, due - received);
    group.excess += Math.max(0, received - due);
    group.transferCount += own.length;
    groups.set(payment.classId, group);
  });
  return [...groups.values()];
}
