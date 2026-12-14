import { Loader2 } from "lucide-react";
import clsx from "clsx";
import Card from "../ui/Card";

/**
 * Thẻ bật/tắt "Đang mở nhận lớp" (tutors.is_open_to_teaching).
 * Tắt: gia sư không thấy lớp đang tuyển và không ứng tuyển được; lớp đang dạy giữ nguyên.
 *
 * @param {boolean}  open      Trạng thái hiện tại
 * @param {boolean}  busy      Đang gọi API
 * @param {function} onToggle  Bấm công tắc
 */
export default function OpenToTeachingToggle({ open, busy = false, onToggle }) {
  return (
    <Card>
      <div className="pb-3">
        <h3 className="font-semibold text-slate-900 dark:text-white">Chế độ nhận lớp</h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Tạm ẩn hồ sơ khi bạn không nhận thêm học viên.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <h5 className="text-sm font-semibold text-slate-900 dark:text-white">
            {open ? "Đang nhận học viên mới" : "Đã tạm ngưng nhận học viên mới"}
          </h5>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {open
              ? "Hồ sơ của bạn sẽ hiển thị trong kết quả tìm kiếm."
              : "Hồ sơ của bạn sẽ bị ẩn khỏi kết quả tìm kiếm."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={open}
          aria-label="Đang mở nhận lớp"
          onClick={onToggle}
          disabled={busy}
          className={clsx(
            "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
            open ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-700",
          )}
        >
          <span
            className={clsx(
              "inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow transition-transform",
              open ? "translate-x-5" : "translate-x-0.5",
            )}
          >
            {busy && <Loader2 size={12} className="animate-spin text-slate-500" />}
          </span>
        </button>
      </div>
    </Card>
  );
}
