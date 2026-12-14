import { Banknote, CreditCard, HandCoins, LayoutDashboard, Settings, Wallet } from "lucide-react";

export function getAccountantMenu({ pendingRefundCount, pendingAbnormalCount }) {
  return [
    { to: "/accountant", label: "Tổng quan", icon: LayoutDashboard, end: true },
    { to: "/accountant/payments", label: "Khoản thu", icon: Banknote },
    { to: "/accountant/payouts", label: "Chi cho gia sư", icon: HandCoins },
    { to: "/accountant/payment-transactions", label: "Giao dịch bất thường", icon: CreditCard, badge: pendingAbnormalCount },
    { to: "/accountant/refunds", label: "Hoàn tiền", icon: Wallet, badge: pendingRefundCount },
    { to: "/accountant/settings", label: "Cài đặt", icon: Settings },
  ];
}
