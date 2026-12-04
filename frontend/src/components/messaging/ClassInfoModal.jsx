import { X } from "lucide-react";
import ClassFormDetails from "../classes/ClassFormDetails";

export const classCode = (id) => `LOP-ENG-${String(id).padStart(4, "0")}`;

/** Thông tin lớp đã ứng tuyển, mở ngay trong hội thoại. */
export default function ClassInfoModal({ classRequestId, info, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Thông tin lớp">
      <div className="max-h-[90dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Lớp <span className="font-mono">{classCode(classRequestId)}</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Đóng"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 active:scale-[0.98] dark:hover:bg-slate-800">
            <X size={18} />
          </button>
        </div>
        <ClassFormDetails info={info} />
      </div>
    </div>
  );
}
