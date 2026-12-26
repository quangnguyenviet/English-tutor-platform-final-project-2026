import { useState } from "react";
import clsx from "clsx";
import { Ban, Loader2, Lock, RotateCcw } from "lucide-react";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import AssignStaffMenu from "./AssignStaffMenu";
import { apiStaffDisableRoom, apiStaffEnableRoom } from "../../lib/messagingApi";

const dateTime = (iso) => new Date(iso).toLocaleString("vi-VN", { hour12: false });

/**
 * Thanh phụ trách của một đoạn chat: người phụ trách, trạng thái vô hiệu và nút vô hiệu / mở lại.
 * Nhân viên hỗ trợ phụ trách và Quản trị viên được thao tác; phòng do Quản trị viên vô hiệu chỉ Quản trị viên mở lại.
 */
export default function RoomStatusBar({ room, token, isAdmin, canManage, onChanged, extra, variant = "bar" }) {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const disabled = Boolean(room.disabledAt);
  const adminLocked = disabled && room.disabledByAdmin && !isAdmin;

  async function run(action, patch) {
    setBusy(true);
    setError("");
    try {
      await action();
      setConfirming(false);
      setReason("");
      onChanged(patch);
    } catch (err) {
      setError(err.message);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  const disable = () => {
    if (!reason.trim()) {
      setError("Vui lòng nhập lý do vô hiệu.");
      return;
    }
    run(() => apiStaffDisableRoom(room.id, reason.trim(), token),
      { disabledAt: new Date().toISOString(), disabledByName: null, disabledByAdmin: isAdmin, disabledReason: reason.trim() });
  };
  const enable = () => run(() => apiStaffEnableRoom(room.id, token),
    { disabledAt: null, disabledByName: null, disabledByAdmin: false, disabledReason: null });

  return (
    <div className={clsx(
      "text-xs",
      variant === "bar" ? "shrink-0 border-b border-slate-200 px-4 py-2 dark:border-slate-800" : "text-sm"
    )}>
      <div className={clsx("flex flex-wrap items-center gap-2", variant === "bar" ? "justify-between" : "justify-start")}>
        <span className="text-slate-500 dark:text-slate-400">Phụ trách: {room.assignedStaffName || "Chưa phân công"}</span>
        <div className="flex flex-wrap items-center gap-2">
        {extra}
        {isAdmin && <AssignStaffMenu room={room} token={token} onAssigned={onChanged} />}
        {canManage && !disabled && (
          <Button size="sm" variant="outline" className="cursor-pointer !text-rose-600 dark:!text-rose-400" disabled={busy}
            onClick={() => setConfirming(true)}>
            <Ban size={14} /> Vô hiệu đoạn chat
          </Button>
        )}
        {canManage && disabled && !adminLocked && (
          <Button size="sm" className="cursor-pointer" disabled={busy} onClick={enable}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />} Mở lại đoạn chat
          </Button>
        )}
        </div>
      </div>

      {disabled && (
        <p className="mt-1.5 flex items-start gap-1.5 text-rose-700 dark:text-rose-400">
          <Lock size={13} className="mt-0.5 shrink-0" />
          <span>
            Đã vô hiệu{room.disabledByName ? ` bởi ${room.disabledByName}` : ""} lúc {dateTime(room.disabledAt)}. Lý do: {room.disabledReason}
            {adminLocked && <span className="block font-medium">Chỉ Quản trị viên được mở lại.</span>}
          </span>
        </p>
      )}
      {error && !confirming && <p role="alert" className="mt-1.5 text-rose-600 dark:text-rose-400">{error}</p>}

      <ConfirmModal
        open={confirming}
        title="Vô hiệu đoạn chat này?"
        confirmLabel={busy ? "Đang xử lý..." : "Vô hiệu"}
        confirmTone="rose"
        icon={Ban}
        onConfirm={() => !busy && disable()}
        onCancel={() => {
          setConfirming(false);
          setError("");
        }}
        message={(
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p>Phụ huynh và gia sư sẽ không mở được đoạn chat này. Các hợp đồng đang chờ xác nhận sẽ hết hiệu lực.</p>
            <label className="block">
              <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Lý do</span>
              <textarea rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)}
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
            </label>
            {error && <p role="alert" className="text-rose-600 dark:text-rose-400">{error}</p>}
          </div>
        )}
      />
    </div>
  );
}
