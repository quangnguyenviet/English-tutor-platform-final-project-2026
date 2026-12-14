import { FileSignature } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import { DAY_LABEL, CONTRACT_STATUS, formatTime, formatVnd } from "../../lib/messagingApi";

/** Tóm tắt một dòng của hợp đồng để hiện trong khung chat. */
export function contractSummary(contract) {
  const slots = contract.scheduleSlots || [];
  const days = slots.map((s) => DAY_LABEL[s.dayOfWeek]).filter(Boolean).join(", ");
  const first = slots[0];
  return [
    slots.length ? `${slots.length} buổi/tuần` : null,
    days || null,
    first ? `${formatTime(first.startTime)}–${formatTime(first.endTime)}` : null,
    `${formatVnd(contract.pricePerSession)}/buổi`,
  ].filter(Boolean).join(" · ");
}

/** Thẻ gọn của hợp đồng trong đoạn chat; bấm "Xem hợp đồng" để mở chi tiết và thao tác. */
export default function ContractChip({ contract, onOpen }) {
  const status = CONTRACT_STATUS[contract.status] || { label: contract.status, tone: "neutral" };
  return (
    <div className="flex max-w-[90%] flex-wrap items-center gap-3 rounded-2xl border-2 border-dashed border-primary bg-card px-3.5 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary dark:bg-blue-950/40">
        <FileSignature size={17} />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-card-foreground">
          Hợp đồng lớp học
          <Badge tone={status.tone} size="xs" bordered>{status.label}</Badge>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{contractSummary(contract)}</p>
      </div>
      <Button size="sm" className="cursor-pointer !rounded-[10px] font-semibold" onClick={() => onOpen(contract.id)}>
        Xem hợp đồng
      </Button>
    </div>
  );
}
