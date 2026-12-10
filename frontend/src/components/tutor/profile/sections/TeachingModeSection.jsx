import { MonitorSmartphone, Home, CheckCircle2, Circle } from "lucide-react";
import clsx from "clsx";
import Card from "../../../ui/Card";

const MODES = [
  {
    value: "ONLINE",
    title: "Dạy online",
    description: "Qua Zoom / Google Meet — nhận học viên toàn quốc.",
    Icon: MonitorSmartphone,
  },
  {
    value: "AT_HOME",
    title: "Dạy tại nhà học viên",
    description: "Di chuyển đến địa chỉ của học viên trong khu vực đã chọn.",
    Icon: Home,
  },
];

/**
 * TeachingModeSection — Hình thức dạy (chế độ xem).
 * Hình thức đang bật = có ít nhất 1 dòng học phí (prices) với teachingMode đó.
 * @param {Object[]} prices - [{ teachingMode, ... }]
 */
export default function TeachingModeSection({ prices = [] }) {
  const activeModes = new Set(prices.map((p) => p.teachingMode));

  return (
    <Card className="col-span-1 lg:col-span-3 divide-y divide-slate-100 dark:divide-slate-800">
      <div className="flex items-center gap-2 pb-4">
        <MonitorSmartphone className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="font-semibold text-slate-900 dark:text-white">Hình thức dạy</h3>
      </div>
      {MODES.map(({ value, title, description, Icon }) => {
        const active = activeModes.has(value);
        return (
          <div key={value} className="flex items-center gap-3 py-3 first:pt-0">
            <Icon
              size={18}
              className={active ? "text-blue-600 dark:text-blue-400" : "text-slate-300 dark:text-slate-600"}
            />
            <div className="flex-1">
              <h5 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h5>
              <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
            </div>
            {active ? (
              <CheckCircle2 size={18} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Circle size={18} className="shrink-0 text-slate-300 dark:text-slate-600" />
            )}
          </div>
        );
      })}
    </Card>
  );
}

/**
 * TeachingModeSectionEdit — Hình thức dạy (chế độ sửa).
 * Bật/tắt một hình thức sẽ thêm/xóa dòng học phí tương ứng trong form.prices
 * (bật: thêm dòng mặc định nếu chưa có; tắt: xóa hết dòng của hình thức đó).
 */
export function TeachingModeSectionEdit({ form, onChange }) {
  const prices = form.prices || [];

  const toggleMode = (mode) => {
    const isOn = prices.some((p) => p.teachingMode === mode);
    if (isOn) {
      onChange("prices", prices.filter((p) => p.teachingMode !== mode));
    } else {
      onChange("prices", [...prices, { teachingMode: mode, pricePerSession: 200000, program: "" }]);
    }
  };

  return (
    <Card className="col-span-1 lg:col-span-3 divide-y divide-slate-100 dark:divide-slate-800">
      <div className="pb-3">
        <h3 className="font-semibold text-slate-900 dark:text-white">Hình thức dạy</h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Bật những hình thức bạn sẵn sàng nhận lớp — tự thêm/xóa dòng học phí tương ứng ở tab "Lịch dạy & học phí".
        </p>
      </div>
      {MODES.map(({ value, title, description }) => {
        const active = prices.some((p) => p.teachingMode === value);
        return (
          <div key={value} className="flex items-center gap-3 py-3">
            <div className="flex-1">
              <h5 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h5>
              <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={active}
              aria-label={title}
              onClick={() => toggleMode(value)}
              className={clsx(
                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors active:scale-[0.98]",
                active ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-700",
              )}
            >
              <span
                className={clsx(
                  "inline-block h-5 w-5 rounded-full bg-white shadow transition-transform",
                  active ? "translate-x-5" : "translate-x-0.5",
                )}
              />
            </button>
          </div>
        );
      })}
    </Card>
  );
}
