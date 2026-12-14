import { GraduationCap, Building2 } from "lucide-react";
import Card from "../../../ui/Card";
import { SectionCard, Field, TextField, SelectField, LockedField } from "./EditFields";
import { universitiesList } from "../../../../data/vietnamLocations";
import { isFieldLocked } from "../../../../lib/tutorProfileModel";

const EDU_LABEL = {
  STUDENT: "Đang học",
  GRADUATED: "Đã tốt nghiệp",
  LECTURER: "Giảng viên",
};

/**
 * EducationSection — Học vấn (chế độ xem).
 * @param {Object} data
 */
export default function EducationSection({ university, major, educationStatus }) {
  return (
    <Card className="col-span-1 lg:col-span-3">
      <div className="flex items-center gap-2 mb-4">
        <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="font-semibold text-slate-900 dark:text-white">
          Học vấn
        </h3>
      </div>

      <div className="space-y-3">
        <DetailRow
          icon={Building2}
          label="Trường / cơ sở"
          value={university || "–"}
        />
        <DetailRow
          icon={GraduationCap}
          label="Chuyên ngành"
          value={major || "–"}
        />
        <DetailRow
          icon={GraduationCap}
          label="Trạng thái học vấn"
          value={EDU_LABEL[educationStatus] || educationStatus || "–"}
        />
      </div>
    </Card>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="shrink-0 w-5 h-5 text-slate-400">
        <Icon size={16} />
      </div>
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        {label}
      </span>
      <span className="text-sm text-slate-600 dark:text-slate-300">{value}</span>
    </div>
  );
}

/**
 * EducationSectionEdit — Học vấn (chế độ sửa).
 * Khi hồ sơ ACTIVE: university, major hiển thị khóa.
 */
export function EducationSectionEdit({ form, onChange, errors = {}, profileStatus }) {
  const locked = (field) => isFieldLocked(field, profileStatus);

  return (
    <SectionCard
      icon={Building2}
      iconClass="text-blue-600 dark:text-blue-400"
      title="Học vấn"
    >
      <div className="space-y-4">
        {locked("university") ? (
          <LockedField label="Trường / cơ sở" value={form.university} />
        ) : (
          <SelectField
            fieldId="university"
            label="Trường đang học / Đã tốt nghiệp"
            required
            error={errors.university}
            value={form.university}
            onChange={(e) => onChange("university", e.target.value)}
          >
            <option value="">— Chọn trường —</option>
            {universitiesList.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </SelectField>
        )}

        {locked("major") ? (
          <LockedField label="Chuyên ngành" value={form.major} />
        ) : (
          <TextField
            fieldId="major"
            label="Chuyên ngành"
            maxLength={200}
            placeholder="VD: Ngôn ngữ Anh"
            value={form.major}
            onChange={(e) => onChange("major", e.target.value)}
            error={errors.major}
          />
        )}

        <Field
          fieldId="educationStatus"
          label="Trạng thái học vấn"
          required
          error={errors.educationStatus}
        >
          <div className="flex flex-wrap items-center gap-5 pt-1.5">
            {Object.entries(EDU_LABEL).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="educationStatus"
                  value={value}
                  checked={form.educationStatus === value}
                  onChange={() => onChange("educationStatus", value)}
                  className="text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span className="text-slate-700 dark:text-slate-300">{label}</span>
              </label>
            ))}
          </div>
        </Field>
      </div>
    </SectionCard>
  );
}
