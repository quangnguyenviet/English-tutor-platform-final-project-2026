import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { AlertCircle, CheckCircle2, Plus, RefreshCw } from "lucide-react";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import {
  apiCreateClassSkill,
  apiGetClassSkills,
} from "../../../lib/quizApi";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-blue-950";

function SkillCard({ skill }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{skill.name}</h3>
        </div>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
        {skill.description || "Chưa có mô tả cho skill này."}
      </p>
    </div>
  );
}

function EmptyState({ children }) {
  return <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-xs text-slate-400 dark:border-slate-700">{children}</p>;
}

export default function ClassSkillManagement() {
  const { token, classId, detail } = useOutletContext();
  const [classSkills, setClassSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [skillForm, setSkillForm] = useState({ name: "", description: "" });

  const loadSkills = useCallback(async () => {
    if (!token || !classId) return;
    setLoading(true);
    setError("");
    try {
      const applied = await apiGetClassSkills(token, classId);
      setClassSkills(applied || []);
    } catch (err) {
      setError(err?.message || "Không thể tải danh sách skill của lớp.");
    } finally {
      setLoading(false);
    }
  }, [token, classId]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => (current === message ? "" : current)), 4000);
  }

  async function handleCreateSkill(event) {
    event.preventDefault();
    const name = skillForm.name.trim();
    if (!name || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await apiCreateClassSkill(token, classId, { name, description: skillForm.description.trim() });
      setSkillForm({ name: "", description: "" });
      await loadSkills();
      showNotice("Đã tạo skill cho lớp.");
    } catch (err) {
      setError(err?.message || "Không thể tạo skill cho lớp.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Quản lý skill</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tạo và quản lý skill thuộc {detail?.className || "lớp học này"}.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadSkills} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm mới
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.7fr)]">
        <Card>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Skill đang áp dụng</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Dùng khi soạn quiz và gắn kỹ năng cho câu hỏi.</p>
            </div>
            <span className="text-xs font-semibold text-slate-400">{classSkills.length} skill</span>
          </div>
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2"><div className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /><div className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /></div>
          ) : classSkills.length === 0 ? (
            <EmptyState>Lớp chưa có skill nào. Hãy tạo skill đầu tiên cho lớp.</EmptyState>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {classSkills.map((skill) => <SkillCard key={skill.classSkillId} skill={skill} />)}
            </div>
          )}
        </Card>

        <div>
          <Card>
            <div className="mb-4 flex items-center gap-2"><Plus size={17} className="text-violet-600 dark:text-violet-400" /><h2 className="text-sm font-semibold text-slate-900 dark:text-white">Tạo skill cho lớp</h2></div>
            <form className="space-y-3" onSubmit={handleCreateSkill}>
              <input className={inputClass} value={skillForm.name} onChange={(event) => setSkillForm((form) => ({ ...form, name: event.target.value }))} placeholder="Tên skill *" maxLength={100} required />
              <textarea className={`${inputClass} min-h-24 resize-y`} value={skillForm.description} onChange={(event) => setSkillForm((form) => ({ ...form, description: event.target.value }))} placeholder="Mô tả (tuỳ chọn)" />
              <Button type="submit" size="sm" disabled={!skillForm.name.trim() || submitting}><Plus size={14} /> Tạo skill</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
