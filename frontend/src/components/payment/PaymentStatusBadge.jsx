import Badge from "../ui/Badge";
import { PAYOS_PAYMENT_STATUS_META, STATUS_META } from "../../lib/paymentModel";

export default function PaymentStatusBadge({ status }) {
  const meta = PAYOS_PAYMENT_STATUS_META[status] || STATUS_META[status] || { label: status || "—", tone: "slate" };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
