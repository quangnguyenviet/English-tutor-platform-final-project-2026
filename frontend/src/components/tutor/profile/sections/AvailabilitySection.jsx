import { Fragment } from "react";
import { Calendar } from "lucide-react";
import Badge from "../../../ui/Badge";
import Card from "../../../ui/Card";
import { SectionCard } from "./EditFields";

const DAY_LABEL = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ nhật",
};
const SLOT_LABEL = { MORNING: "Sáng", AFTERNOON: "Chiều", EVENING: "Tối" };
const TIME_SLOTS = ["MORNING", "AFTERNOON", "EVENING"];
const SHORT_DAY_LABEL = { 1: "T2", 2: "T3", 3: "T4", 4: "T5", 5: "T6", 6: "T7", 7: "CN" };
const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 7];

/**
 * AvailabilitySection — Lịch rảnh (chế độ xem).
 * @param {Object[]} availabilities - [{ dayOfWeek 1-7, timeSlot }]
 */
export default function AvailabilitySection({ availabilities = [] }) {
  return (
    <Card className="col-span-1 lg:col-span-3">
      <div className="flex items-center gap-2 mb-4">
        <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="font-semibold text-slate-900 dark:text-white">
          Lịch rảnh
        </h3>
      </div>

      {availabilities.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th
                  className="px-2 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase"
                >
                  Thứ / Ca
                </th>
                <th
                  className="px-2 py-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase"
                >
                  Sáng
                </th>
                <th
                  className="px-2 py-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase"
                >
                  Chiều
                </th>
                <th
                  className="px-2 py-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase"
                >
                  Tối
                </th>
              </tr>
            </thead>
            <tbody className="text-slate-600 dark:text-slate-300">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <tr key={day} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <td className="px-2 py-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {DAY_LABEL[day]}
                  </td>
                  {TIME_SLOTS.map((slot) => (
                    <td
                      key={slot}
                      className="px-2 py-2 text-center text-xs"
                    >
                      {availabilities.some(
                        (a) => a.dayOfWeek === day && a.timeSlot === slot
                      ) ? (
                        <Badge tone="emerald" size="xs" className="w-full">
                          {SLOT_LABEL[slot]}
                        </Badge>
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600">
                          –
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-slate-400 dark:text-slate-500 italic">
          Chưa có lịch rảnh.
        </p>
      )}
    </Card>
  );
}

/**
 * AvailabilitySectionEdit — Lịch rảnh (chế độ sửa).
 * Lưới nút bấm 7 ngày × 3 ca; bấm để chọn/bỏ khung giờ có thể dạy
 * (phong cách lưới khung giờ của prototype quản lý hồ sơ gia sư).
 */
export function AvailabilitySectionEdit({ form, onChange }) {
  const availabilities = form.availabilities || [];

  const isOn = (day, slot) =>
    availabilities.some((a) => a.dayOfWeek === day && a.timeSlot === slot);

  const toggleSlot = (dayOfWeek, timeSlot) => {
    const exists = isOn(dayOfWeek, timeSlot);
    onChange(
      "availabilities",
      exists
        ? availabilities.filter(
            (a) => !(a.dayOfWeek === dayOfWeek && a.timeSlot === timeSlot),
          )
        : [...availabilities, { dayOfWeek, timeSlot }],
    );
  };

  return (
    <SectionCard
      icon={Calendar}
      iconClass="text-blue-600 dark:text-blue-400"
      title="Lịch rảnh"
      hint="Nhấn vào ô để chọn khung giờ bạn có thể sắp xếp dạy."
    >
      <div className="overflow-x-auto pb-1">
        <div
          className="grid min-w-[520px] gap-1.5"
          style={{ gridTemplateColumns: "64px repeat(7, 1fr)" }}
        >
          <div />
          {WEEK_DAYS.map((day) => (
            <div
              key={day}
              className="text-center text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 pb-1"
            >
              {SHORT_DAY_LABEL[day]}
            </div>
          ))}

          {TIME_SLOTS.map((slot) => (
            <Fragment key={slot}>
              <div className="flex items-center text-xs font-semibold text-slate-600 dark:text-slate-400 pr-1">
                {SLOT_LABEL[slot]}
              </div>
              {WEEK_DAYS.map((day) => {
                const active = isOn(day, slot);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleSlot(day, slot)}
                    aria-pressed={active}
                    className={
                      "rounded-lg border py-2 text-[11px] font-semibold cursor-pointer transition-colors active:scale-[0.97] " +
                      (active
                        ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                        : "border-slate-200 bg-white text-slate-400 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500 dark:hover:border-blue-700 dark:hover:bg-blue-950/30")
                    }
                  >
                    {active ? "Rảnh" : "—"}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>

      {availabilities.length === 0 && (
        <p className="mt-3 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-lg p-3">
          Chưa chọn khung giờ rảnh nào. Nên chọn ít nhất 1 khung giờ để nhân viên hỗ trợ dễ ghép lớp.
        </p>
      )}
    </SectionCard>
  );
}
