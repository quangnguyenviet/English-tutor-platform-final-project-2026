import { Banknote, CreditCard, LayoutDashboard, Settings, Wallet } from "lucide-react";

export function getAccountantMenu({ pendingRefundCount }) {
  return [
    { to: "/accountant", label: "Tổng quan", icon: LayoutDashboard, end: true },
    { to: "/accountant/payments", label: "Phí nhận lớp", icon: Banknote },
    { to: "/accountant/payment-transactions", label: "Giao dịch thanh toán", icon: CreditCard },
    { to: "/accountant/refunds", label: "Hoàn tiền", icon: Wallet, badge: pendingRefundCount },
    { to: "/accountant/settings", label: "Cài đặt", icon: Settings },
  ];
}
