import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Check, Loader2, UserRoundPlus } from "lucide-react";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import { apiStaffAssignRoom, apiStaffGetSupportStaffs, initialsOf } from "../../lib/messagingApi";

/**
 * Admin gán đoạn chat (hoặc tin đăng, qua {@code onAssign}) cho nhân viên hỗ trợ: bấm nút để mở danh sách nhỏ, xếp từ nhân viên hỗ trợ giữ ít đoạn chat nhất đến nhiều nhất
 * (backend đã sắp xếp), bấm một người để gán ngay.
 */
export default function AssignStaffMenu({ room, token, onAssigned, onAssign = apiStaffAssignRoom }) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setOptions(null);
    setError("");
    apiStaffGetSupportStaffs(token)
      .then((list) => active && setOptions(list))
      .catch((err) => active && setError(err.message));
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onClick = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, token]);

  async function assign(option) {
    if (option.id === room.assignedStaffId) return;
    setBusyId(option.id);
    setError("");
    try {
      await onAssign(room.id, option.id, token);
      setOpen(false);
      onAssigned({ assignedStaffId: option.id, assignedStaffName: option.fullName });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div ref={box} className="relative">
      <Button size="sm" variant="outline" className="cursor-pointer" aria-expanded={open} aria-haspopup="listbox"
        onClick={() => setOpen((value) => !value)}>
        <UserRoundPlus size={14} /> {room.assignedStaffId ? "Đổi nhân viên hỗ trợ" : "Gán nhân viên hỗ trợ"}
      </Button>
      {open && (
        <div className="absolute right-0 z-50 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#0B1220]">
          <p className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Nhân viên hỗ trợ (ít đoạn chat nhất trước)
          </p>
          {!options && !error && <div className="m-1 h-12 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
          {error && <p role="alert" className="px-2 py-1.5 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
          {options?.length === 0 && <p className="px-2 py-3 text-xs text-slate-500 dark:text-slate-400">Chưa có nhân viên hỗ trợ nào đang hoạt động.</p>}
          <ul role="listbox" aria-label="Danh sách nhân viên hỗ trợ" className="max-h-64 overflow-y-auto overscroll-contain">
            {options?.map((option) => {
              const current = option.id === room.assignedStaffId;
              return (
                <li key={option.id}>
                  <button type="button" role="option" aria-selected={current} disabled={busyId !== null}
                    onClick={() => assign(option)}
                    className={clsx(
                      "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors disabled:cursor-not-allowed",
                      current ? "bg-blue-50 dark:bg-blue-950/40" : "hover:bg-slate-50 dark:hover:bg-slate-800")}>
                    <span className="relative">
                      <Avatar initials={initialsOf(option.fullName)} src={option.avatarUrl} size="sm" />
                      <span aria-hidden="true" className={clsx(
                        "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900",
                        option.online ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600")} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{option.fullName}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {option.assignedRooms} đoạn chat · {option.online ? "đang online" : "offline"}
                      </span>
                    </span>
                    {busyId === option.id && <Loader2 size={14} className="animate-spin text-slate-400" />}
                    {current && <Check size={14} className="text-blue-600 dark:text-blue-400" aria-label="Đang phụ trách" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
