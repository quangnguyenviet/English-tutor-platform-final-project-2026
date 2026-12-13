import clsx from "clsx";
import { Flag } from "lucide-react";
import Badge from "../ui/Badge";
import { flagLevel } from "../../lib/chatFlag";

/** Cờ vi phạm (chỉ hiển thị cho nhân viên hỗ trợ và Quản trị viên). */
export default function FlagBadge({ count }) {
  const level = flagLevel(count);
  if (!level) return null;
  return (
    <Badge tone={level.key === "notice" ? "amber" : "rose"}
      className={clsx(level.key === "critical" && "!bg-rose-600 !text-white")}>
      <Flag size={12} /> {count} lần vi phạm · {level.label}
    </Badge>
  );
}
