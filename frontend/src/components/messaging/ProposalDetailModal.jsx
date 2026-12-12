import { useEffect } from "react";
import { X } from "lucide-react";
import ProposalCard from "./ProposalCard";

/** Chi tiết một hợp đồng trong hộp thoại: xem đầy đủ và ký, từ chối hoặc rút ngay tại đây. */
export default function ProposalDetailModal({ proposal, viewer, token, tutorName, parentName, onAccept, onReject, onWithdraw, onTutorConfirm, onTutorDecline, onClose }) {
  useEffect(() => {
    const onKeyDown = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Chi tiết hợp đồng lớp học" onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-background">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="text-base font-semibold text-foreground">Hợp đồng lớp học</h2>
          <button type="button" onClick={onClose} aria-label="Đóng"
            className="cursor-pointer rounded-lg p-1.5 text-muted-foreground hover:bg-muted active:scale-[0.98]">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <div>
            <ProposalCard wide proposal={proposal} viewer={viewer} token={token} tutorName={tutorName} parentName={parentName}
              onAccept={onAccept} onReject={onReject} onWithdraw={onWithdraw}
              onTutorConfirm={onTutorConfirm} onTutorDecline={onTutorDecline} />
          </div>
        </div>
      </div>
    </div>
  );
}
