import Card from "../ui/Card";
import { CLASS_MODE_LABEL } from "../../lib/messagingApi";
import { DURATION_OPTIONS, GENDER_OPTIONS, TUTOR_OPTIONS, labelOf } from "../../lib/postingOptions";

const money = (value) => (value ? `${Number(value).toLocaleString("vi-VN")}₫` : "");

/**
 * Thông tin lớp đã đăng, đúng các mục của form đăng tin, không có SĐT và địa chỉ chi tiết.
 * `info` là dữ liệu API; họ tên học sinh chỉ có trong API của gia sư.
 */
export default function ClassFormDetails({ info }) {
  const sections = [
    ["Thông tin con", [
      ...(info.studentName ? [["Họ tên học sinh", info.studentName]] : []),
      ["Khối lớp", info.gradeLevel],
      ["Mục đích học", info.learningGoal, true],
    ]],
    ["Yêu cầu gia sư", [
      ["Số buổi / tuần", info.sessionsPerWeek && `${info.sessionsPerWeek} buổi`],
      ["Giới tính gia sư", info.genderRequirement && labelOf(GENDER_OPTIONS, info.genderRequirement)],
      ["Yêu cầu gia sư", info.tutorRequirement && labelOf(TUTOR_OPTIONS, info.tutorRequirement), true],
    ]],
    ["Lớp học", [
      ["Hình thức học", info.teachingMode && labelOf(Object.entries(CLASS_MODE_LABEL).map(([value, label]) => ({ value, label })), info.teachingMode)],
      ["Loại lớp học", info.durationType && labelOf(DURATION_OPTIONS, info.durationType)],
      ["Học phí / buổi", money(info.pricePerSession)],
      ["Thời gian có thể học", info.preferredSchedule],
    ]],
    ["Địa điểm và mô tả", [
      ["Khu vực", info.generalLocation, true],
      ["Yêu cầu đặc biệt về gia sư", info.classRequirement, true],
    ]],
  ];

  return (
    <Card className="space-y-5">
      {sections.map(([title, fields]) => (
        <section key={title} className="space-y-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {fields.map(([label, value, wide]) => (
              <div key={label} className={wide ? "sm:col-span-2" : ""}>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
                <dd className="break-words text-sm font-medium text-slate-900 dark:text-white">{value || "Chưa có"}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </Card>
  );
}
