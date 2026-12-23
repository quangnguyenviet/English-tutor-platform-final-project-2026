import { useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import Button from "../ui/Button";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-medium text-slate-800 outline-none transition-all focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100";

/**
 * Biểu mẫu gia sư tự sửa mục tiêu học tập + khối lớp riêng của một lớp —
 * tách khỏi hồ sơ chung của học sinh vì một học sinh có thể học nhiều lớp
 * với mục tiêu/khối lớp khác nhau.
 */
export default function ClassProfileForm({ initial, submitting, serverError, onCancel, onSubmit }) {
  const [learningGoal, setLearningGoal] = useState(initial?.learningGoal || "");
  const [grade, setGrade] = useState(initial?.grade || "");

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({ learningGoal: learningGoal.trim(), grade: grade.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="class-profile-goal" className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
          Mục tiêu học tập
        </label>
        <textarea
          id="class-profile-goal"
          rows={3}
          maxLength={1000}
          placeholder="VD: Luyện Speaking cho IELTS 6.5..."
          value={learningGoal}
          onChange={(event) => setLearningGoal(event.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="class-profile-grade" className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
          Khối lớp
        </label>
        <input
          id="class-profile-grade"
          type="text"
          maxLength={20}
          placeholder="VD: Lớp 9"
          value={grade}
          onChange={(event) => setGrade(event.target.value)}
          className={inputClass}
        />
      </div>

      {serverError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
        Mục tiêu và khối lớp ở đây chỉ áp dụng cho lớp này, không ảnh hưởng hồ sơ chung của học sinh.
      </p>

      <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={onCancel}
          className="cursor-pointer text-xs font-semibold"
        >
          Hủy bỏ
        </Button>
        <Button
          variant="primary"
          size="sm"
          type="submit"
          disabled={submitting}
          className="cursor-pointer bg-blue-600 px-5 text-xs font-bold text-white hover:bg-blue-700"
        >
          {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
          {submitting ? "Đang lưu..." : "Lưu thông tin"}
        </Button>
      </div>
    </form>
  );
}
