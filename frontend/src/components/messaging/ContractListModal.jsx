import { useCallback, useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import ContractCard from "./ContractCard";
import { CONTRACT_STATUS, apiGetContracts } from "../../lib/messagingApi";

// Gia sư lọc theo từng trạng thái; phụ huynh chỉ cần 3 nhóm, "Đã hủy" gồm cả hợp đồng bị từ chối và bị rút.
const FILTERS = {
  TUTOR: [
    { value: "PENDING", label: CONTRACT_STATUS.PENDING.label, statuses: ["PENDING"] },
    { value: "ACCEPTED", label: CONTRACT_STATUS.ACCEPTED.label, statuses: ["ACCEPTED"] },
    { value: "REJECTED", label: CONTRACT_STATUS.REJECTED.label, statuses: ["REJECTED"] },
    { value: "CANCELLED", label: CONTRACT_STATUS.CANCELLED.label, statuses: ["CANCELLED"] },
    { value: "EXPIRED", label: CONTRACT_STATUS.EXPIRED.label, statuses: ["EXPIRED"] },
  ],
  PARENT: [
    { value: "ACCEPTED", label: "Đã xác nhận", statuses: ["ACCEPTED"] },
    { value: "CANCELLED", label: "Đã hủy", statuses: ["REJECTED", "CANCELLED"] },
    { value: "EXPIRED", label: "Hết hiệu lực", statuses: ["EXPIRED"] },
  ],
};

/** Danh sách hợp đồng đã lập trong phòng chat, lọc theo trạng thái; thao tác được ngay trên từng thẻ. */
export default function ContractListModal({ roomId, viewer, token, refreshTick, tutorName, parentName, onAccept, onReject, onWithdraw, onTutorConfirm, onTutorDecline, onClose }) {
  const [contracts, setContracts] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setContracts(await apiGetContracts(roomId, token));
    } catch (e) {
      setError(e.message);
      setContracts((previous) => previous || []);
    }
  }, [roomId, token]);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  useEffect(() => {
    const onKeyDown = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const withReload = (action) => async (...args) => {
    setError("");
    try {
      await action(...args);
    } catch (e) {
      setError(e.message);
    } finally {
      await load();
    }
  };

  const options = FILTERS[viewer] || FILTERS.TUTOR;
  const countOf = (option) => (contracts || []).filter((p) => option.statuses.includes(p.status)).length;
  const current = options.find((option) => option.value === filter);
  const visible = (contracts || []).filter((p) => !current || current.statuses.includes(p.status));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Hợp đồng trong cuộc trò chuyện" onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Hợp đồng trong cuộc trò chuyện</h2>
            <button type="button" onClick={onClose} aria-label="Đóng"
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800">
              <X size={18} />
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            Trạng thái
            <select value={filter} onChange={(e) => setFilter(e.target.value)}
              className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
              <option value="ALL">Tất cả ({contracts?.length || 0})</option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>{option.label} ({countOf(option)})</option>
              ))}
            </select>
          </label>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          {contracts === null && (
            <p className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Đang tải...</p>
          )}
          {contracts !== null && visible.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">Không có hợp đồng nào ở trạng thái này.</p>
          )}
          {visible.map((contract) => (
            <div key={contract.id}>
              <ContractCard wide contract={contract} viewer={viewer} token={token} tutorName={tutorName} parentName={parentName}
                onAccept={withReload(onAccept)} onReject={withReload(onReject)} onWithdraw={withReload(onWithdraw)}
                onTutorConfirm={onTutorConfirm && withReload(onTutorConfirm)} onTutorDecline={onTutorDecline && withReload(onTutorDecline)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
