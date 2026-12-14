import { useState } from "react";
import { Briefcase, Trash2 } from "lucide-react";
import Card from "../../../ui/Card";
import { INPUT_CLASS } from "./EditFields";
import Button from "../../../ui/Button";

/**
 * ExperienceSection — Kinh nghiệm giảng dạy (chế độ xem).
 * @param {Object[]} experiences - [{ role, organization, period }]
 */
export default function ExperienceSection({ experiences = [] }) {
  return (
    <Card className="col-span-1 lg:col-span-3">
      <div className="flex items-center gap-2 mb-4">
        <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="font-semibold text-slate-900 dark:text-white">
          Kinh nghiệm giảng dạy
        </h3>
      </div>

      {experiences.length > 0 ? (
        <div className="space-y-2">
          {experiences.map((exp, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50"
            >
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  {exp.role}
                </div>
                {exp.organization && (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {exp.organization}
                  </div>
                )}
              </div>
              {exp.period && (
                <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
                  {exp.period}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400 dark:text-slate-500 italic">
          Chưa có kinh nghiệm giảng dạy.
        </p>
      )}
    </Card>
  );
}

/**
 * ExperienceSectionEdit — Kinh nghiệm giảng dạy (chế độ sửa).
 * Danh sách chỉ xem (xoá được) + hàng nhập liệu luôn hiện sẵn để thêm dòng mới,
 * giống prototype: không cần bấm nút mới hiện form thêm.
 */
export function ExperienceSectionEdit({ form, onChange }) {
  const experiences = form.experiences || [];
  const [draft, setDraft] = useState({ role: "", organization: "", period: "" });

  const removeExperience = (idx) =>
    onChange("experiences", experiences.filter((_, i) => i !== idx));

  const addExperience = () => {
    const role = draft.role.trim();
    if (!role) return;
    onChange("experiences", [
      { role, organization: draft.organization.trim(), period: draft.period.trim() },
      ...experiences,
    ]);
    setDraft({ role: "", organization: "", period: "" });
  };

  return (
    <Card className="col-span-1 lg:col-span-3">
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="font-semibold text-slate-900 dark:text-white">Kinh nghiệm giảng dạy</h3>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Liệt kê các vị trí bạn đã từng dạy, gần nhất ở trên cùng.
        </p>
      </div>

      <div className="space-y-2">
        {experiences.length > 0 && (
          experiences.map((exp, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50"
            >
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  {exp.role}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {[exp.organization, exp.period].filter(Boolean).join(" · ") || "–"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeExperience(idx)}
                title="Xoá"
                className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          placeholder="Vị trí (VD: Gia sư IELTS)"
          value={draft.role}
          onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))}
          onKeyDown={(e) => e.key === "Enter" && addExperience()}
          className={`${INPUT_CLASS} sm:flex-1`}
          maxLength={150}
        />
        <input
          type="text"
          placeholder="Đơn vị / Trung tâm"
          value={draft.organization}
          onChange={(e) => setDraft((d) => ({ ...d, organization: e.target.value }))}
          onKeyDown={(e) => e.key === "Enter" && addExperience()}
          className={`${INPUT_CLASS} sm:flex-1`}
          maxLength={150}
        />
        <input
          type="text"
          placeholder="2021 - nay"
          value={draft.period}
          onChange={(e) => setDraft((d) => ({ ...d, period: e.target.value }))}
          onKeyDown={(e) => e.key === "Enter" && addExperience()}
          className={`${INPUT_CLASS} sm:w-36`}
          maxLength={100}
        />
        <Button type="button" size="sm" onClick={addExperience} disabled={!draft.role.trim()}>
          + Thêm
        </Button>
      </div>
    </Card>
  );
}
