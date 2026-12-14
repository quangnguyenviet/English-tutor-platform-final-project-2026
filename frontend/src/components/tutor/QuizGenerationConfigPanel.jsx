import { Sparkles } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { CEFR_LEVELS, DIFFICULTIES, validateGenerationConfig } from "../../lib/quizGenerationConfig";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/20";

export default function QuizGenerationConfigPanel({ config, busy, disabled, onChange, onGenerate, render = true }) {
  const error = validateGenerationConfig(config);
  const patch = (next) => onChange({ ...config, ...next });
  return (
    <div className={`h-full min-h-0 flex-col ${render ? "flex" : "hidden"}`}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-1 py-4">
        <Card className="!border-0 !px-2 !py-0 space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">1</span>
            <p className="text-sm font-semibold">Cấu hình sinh quiz</p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Mô tả nội dung bài quiz <span className="text-rose-500">*</span></span>
            <textarea className={inputClass} rows={3} value={config.description} onChange={(event) => patch({ description: event.target.value })} placeholder="VD: Ôn thì quá khứ đơn qua các tình huống đời sống hằng ngày" disabled={disabled} />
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
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Độ khó</span>
            <select className={inputClass} value={config.difficulty} onChange={(event) => patch({ difficulty: event.target.value })} disabled={disabled}>
              {DIFFICULTIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </Card>
      </div>
      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{config.count || "?"} câu · {config.cefr}</span>
          <span>AI tự xác định nội dung</span>
        </div>
        <Button className="w-full justify-center" onClick={onGenerate} disabled={disabled || busy || Boolean(error)}>
          <Sparkles size={14} /> {busy ? "Đang sinh..." : "Sinh"}
        </Button>
      </div>
    </div>
  );
}
