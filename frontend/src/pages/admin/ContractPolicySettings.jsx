import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import { apiAdminGetContractPolicyHistory, apiAdminCreateContractPolicyVersion } from "../../lib/messagingApi";

const textareaClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:ring-blue-950";
const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:ring-blue-950";

function emptyClause() {
  return { titleOnline: "", titleAtHome: "", bodyOnline: "", bodyAtHome: "", variesByMode: false };
}

/** Chuyển nội dung đã lưu (contract_policy_versions.content) sang form editor. */
function toForm(content) {
  return {
    serviceFeeOnline: content.serviceFeeOnline || "",
    serviceFeeAtHome: content.serviceFeeAtHome || "",
    trialSession: content.trialSession || "",
    clauses: (content.clauses || []).map((c) => ({
      titleOnline: c.titleOnline || "",
      titleAtHome: c.titleAtHome || "",
      bodyOnline: c.bodyOnline || "",
      bodyAtHome: c.bodyAtHome || "",
      variesByMode: Boolean(c.titleAtHome || c.bodyAtHome),
    })),
  };
}

export default function ContractPolicySettings() {
  const { token } = useAuth();
  const toast = useToast();
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ serviceFeeOnline: "", serviceFeeAtHome: "", trialSession: "", clauses: [] });
  const [note, setNote] = useState("");

  useEffect(() => {
    let active = true;
    apiAdminGetContractPolicyHistory(token)
      .then((rows) => {
        if (!active) return;
        setHistory(rows);
        if (rows[0]) setForm(toForm(rows[0].content));
      })
      .catch((err) => active && setError(err.message || "Không tải được chính sách hợp đồng"))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token]);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setClause(index, patch) {
    setForm((f) => ({ ...f, clauses: f.clauses.map((c, i) => (i === index ? { ...c, ...patch } : c)) }));
  }

  function addClause() {
    setForm((f) => ({ ...f, clauses: [...f.clauses, emptyClause()] }));
  }

  function removeClause(index) {
    setForm((f) => ({ ...f, clauses: f.clauses.filter((_, i) => i !== index) }));
  }

  const valid =
    form.serviceFeeOnline.trim() &&
    form.serviceFeeAtHome.trim() &&
    form.trialSession.trim() &&
    form.clauses.length > 0 &&
    form.clauses.every((c) => c.titleOnline.trim() && c.bodyOnline.trim());

  async function save() {
    setSaving(true);
    setError("");
    try {
      const payload = {
        serviceFeeOnline: form.serviceFeeOnline.trim(),
        serviceFeeAtHome: form.serviceFeeAtHome.trim(),
        trialSession: form.trialSession.trim(),
        clauses: form.clauses.map((c) => ({
          titleOnline: c.titleOnline.trim(),
          titleAtHome: c.variesByMode ? c.titleAtHome.trim() || null : null,
          bodyOnline: c.bodyOnline.trim(),
          bodyAtHome: c.variesByMode ? c.bodyAtHome.trim() || null : null,
        })),
        note: note.trim() || null,
      };
      const created = await apiAdminCreateContractPolicyVersion(payload, token);
      const rows = await apiAdminGetContractPolicyHistory(token);
      setHistory(rows);
      setNote("");
      toast.success(`Đã lưu chính sách hợp đồng #${created.version}, có hiệu lực ngay cho hợp đồng tiếp theo.`);
    } catch (err) {
      setError(err.message || "Không lưu được chính sách hợp đồng");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Chính sách hợp đồng" />
        <Card className="flex items-center justify-center py-12 text-slate-400">
          <Loader2 className="animate-spin" />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Chính sách hợp đồng"
        actions={
          <Button onClick={save} disabled={!valid || saving} className="cursor-pointer">
            {saving && <Loader2 size={16} className="animate-spin" />}
            Lưu &amp; áp dụng ngay
          </Button>
        }
      />

      <Card className="bg-blue-50/60 text-xs text-slate-600 dark:bg-blue-950/20 dark:text-slate-300">
        Mỗi dòng trong một điều khoản là một đoạn riêng. Bắt đầu dòng bằng <code>!</code> để in cảnh báo (màu cam).
        Dùng <code>**chữ**</code> để in đậm. Trong "Phí dịch vụ", giữ nguyên <code>**{"{fee}"}%**</code> — chỗ này sẽ
        tự thay bằng tỷ lệ phí thật của từng hợp đồng.
      </Card>

      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-50">Phí dịch vụ</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
            Lớp online
            <textarea
              rows={5}
              value={form.serviceFeeOnline}
              onChange={(e) => setField("serviceFeeOnline", e.target.value)}
              className={`${textareaClass} mt-1`}
            />
          </label>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
            Lớp tại nhà
            <textarea
              rows={5}
              value={form.serviceFeeAtHome}
              onChange={(e) => setField("serviceFeeAtHome", e.target.value)}
              className={`${textareaClass} mt-1`}
            />
          </label>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-50">Chính sách buổi học thử</h2>
        <textarea
          rows={3}
          value={form.trialSession}
          onChange={(e) => setField("trialSession", e.target.value)}
          className={textareaClass}
        />
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Điều khoản chuẩn</h2>
          <Button variant="outline" size="sm" onClick={addClause} className="cursor-pointer">
            <Plus size={14} /> Thêm điều khoản
          </Button>
        </div>
        <div className="space-y-4">
          {form.clauses.map((clause, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between gap-2">
                <input
                  value={clause.titleOnline}
                  onChange={(e) => setClause(i, { titleOnline: e.target.value })}
                  placeholder="Tiêu đề điều khoản"
                  className={`${inputClass} font-medium`}
                />
                <button
                  type="button"
                  onClick={() => removeClause(i)}
                  className="shrink-0 cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                  aria-label="Xoá điều khoản"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <textarea
                rows={4}
                value={clause.bodyOnline}
                onChange={(e) => setClause(i, { bodyOnline: e.target.value })}
                placeholder="Nội dung (lớp online, hoặc chung cho cả 2 hình thức)"
                className={textareaClass}
              />
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={clause.variesByMode}
                  onChange={(e) => setClause(i, { variesByMode: e.target.checked })}
                />
                Nội dung khác nhau giữa lớp online và lớp tại nhà
              </label>
              {clause.variesByMode && (
                <div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/40">
                  <input
                    value={clause.titleAtHome}
                    onChange={(e) => setClause(i, { titleAtHome: e.target.value })}
                    placeholder="Tiêu đề riêng cho lớp tại nhà (bỏ trống nếu giữ nguyên tiêu đề trên)"
                    className={inputClass}
                  />
                  <textarea
                    rows={4}
                    value={clause.bodyAtHome}
                    onChange={(e) => setClause(i, { bodyAtHome: e.target.value })}
                    placeholder="Nội dung riêng cho lớp tại nhà"
                    className={textareaClass}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
          Ghi chú thay đổi (nội bộ, không hiển thị cho phụ huynh/gia sư)
          <input value={note} onChange={(e) => setNote(e.target.value)} className={`${inputClass} mt-1`} />
        </label>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-50">Lịch sử</h2>
        <div className="space-y-2">
          {(history || []).map((v) => (
            <div key={v.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
              <div className="min-w-0">
                <p className="font-medium text-slate-900 dark:text-slate-50">Version #{v.version}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{v.note || "—"}</p>
              </div>
              <p className="shrink-0 text-xs text-slate-400">{new Date(v.createdAt).toLocaleString("vi-VN")}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
