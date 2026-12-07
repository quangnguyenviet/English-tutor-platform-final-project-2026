import { X, Sparkles } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { CEFR_LEVELS, DIFFICULTIES, validateGenerationConfig } from "../../lib/quizGenerationConfig";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/20";

export default function QuizGenerationConfigPanel({ config, skills, busy, disabled, onChange, onGenerate, onCreateSkill, render = true }) {
  const error = validateGenerationConfig(config);
  const patch = (next) => onChange({ ...config, ...next });
  const toggleSkill = (skillId) => {
    const value = String(skillId);
    const selected = config.skills.includes(value);
    patch({ skills: selected ? config.skills.filter((id) => id !== value) : [...config.skills, value] });
  };

  return (
    <div className={`h-full min-h-0 flex-col ${render ? "flex" : "hidden"}`}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-1 py-4">
        <Card className="!border-0 !px-2 !py-0 space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">1</span>
            <p className="text-sm font-semibold">Thông tin quiz</p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Tiêu đề</span>
            <input className={inputClass} value={config.title} onChange={(event) => patch({ title: event.target.value })} placeholder="VD: Quiz ôn tập thì quá khứ" disabled={disabled} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Mục tiêu kiểm tra</span>
            <textarea className={inputClass} rows={2} value={config.learningGoal} onChange={(event) => patch({ learningGoal: event.target.value })} placeholder="VD: Dùng đúng thì trong ngữ cảnh đời sống" disabled={disabled} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Số câu</span>
              <input type="number" min="1" max="20" className={inputClass} value={config.count} onChange={(event) => patch({ count: event.target.value })} disabled={disabled} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">CEFR</span>
              <select className={inputClass} value={config.cefr} onChange={(event) => patch({ cefr: event.target.value })} disabled={disabled}>
                {CEFR_LEVELS.map((level) => <option key={level}>{level}</option>)}
              </select>
            </label>
          </div>
        </Card>

        <div className="h-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />

        <Card className="!border-0 !px-2 !py-0 space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">2</span>
            <p className="text-sm font-semibold">Nội dung sinh</p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Chủ điểm <span className="text-rose-500">*</span></span>
            <input className={inputClass} value={config.topic} onChange={(event) => patch({ topic: event.target.value })} placeholder="VD: Past Simple, daily routines" disabled={disabled} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Độ khó</span>
            <select className={inputClass} value={config.difficulty} onChange={(event) => patch({ difficulty: event.target.value })} disabled={disabled}>
              {DIFFICULTIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Kỹ năng cần kiểm tra <span className="text-rose-500">*</span></p>
              <span className="text-[11px] text-slate-400">{config.skills.length} đã chọn</span>
            </div>
            <select className={`${inputClass} mb-2`} value="" onChange={(event) => {
      if (event.target.value === "__create__") onCreateSkill?.();
      else if (event.target.value) toggleSkill(event.target.value);
    }} disabled={disabled || skills.length === 0}>
              <option value="">+ Thêm kỹ năng</option>
              {skills.filter((skill) => !config.skills.includes(String(skill.classSkillId))).map((skill) => (
                <option key={skill.classSkillId} value={skill.classSkillId}>{skill.name}</option>
              ))}
              <option value="__create__">+ Tạo skill riêng cho lớp</option>
            </select>
            <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 p-2 dark:bg-slate-950/40">
              {config.skills.map((skillId) => {
                const skill = skills.find((item) => String(item.classSkillId) === String(skillId));
                return (
                  <button key={skillId} type="button" onClick={() => toggleSkill(skillId)} disabled={disabled} className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 transition hover:border-blue-400 disabled:opacity-50 dark:border-cyan-800 dark:bg-cyan-950/30 dark:text-cyan-300">
                    {skill?.name || skillId}<X size={12} />
                  </button>
                );
              })}
              {config.skills.length === 0 && <span className="text-xs text-slate-400">Chưa chọn kỹ năng</span>}
            </div>
            {skills.length === 0 && <p className="mt-1 text-xs text-slate-400">Chưa tải được danh mục kỹ năng.</p>}
          </div>
        </Card>
      </div>
      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{config.count || "?"} câu · {config.cefr}</span>
          <span>{config.skills.length} kỹ năng</span>
        </div>
        <Button className="w-full justify-center" onClick={onGenerate} disabled={disabled || busy || Boolean(error)}>
          <Sparkles size={14} /> {busy ? "Đang sinh..." : "Sinh"}
        </Button>
      </div>
    </div>
  );
}
