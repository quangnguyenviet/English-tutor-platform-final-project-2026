import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

const themePreviews = {
  dark: {
    name: "Tối",
    desc: "Speedtest — nền gradient xanh navy, glow cyan",
    colors: ["bg-cyan-500", "bg-cyan-400", "bg-cyan-200", "bg-cyan-100"],
  },
  light: {
    name: "Sáng",
    desc: "Trắng — nền trắng sáng, tông xanh dương",
    colors: ["bg-blue-600", "bg-blue-400", "bg-blue-200", "bg-blue-100"],
  },
};

const TAB_DEFS = {
  admin:   [{ id: "appearance", label: "Giao diện" }, { id: "account", label: "Tài khoản" }],
  tutor:   [{ id: "appearance", label: "Giao diện" }, { id: "account", label: "Tài khoản" }],
  // Học sinh sửa thông tin tài khoản ở Trang cá nhân; cài đặt ôn tập nằm trong trang Ôn tập ngắt quãng.
  student: [{ id: "appearance", label: "Giao diện" }],
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:focus:ring-blue-950";

function AccountTab() {
  const { session, changePassword } = useAuth();
  const [form, setForm] = useState({ oldPassword: "", newPassword: "", confirm: "" });
  const [status, setStatus] = useState({ saving: false, error: "", done: false });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirm) {
      setStatus({ saving: false, error: "Mật khẩu nhập lại không khớp.", done: false });
      return;
    }
    setStatus({ saving: true, error: "", done: false });
    try {
      await changePassword(form.oldPassword, form.newPassword);
      setForm({ oldPassword: "", newPassword: "", confirm: "" });
      setStatus({ saving: false, error: "", done: true });
    } catch (err) {
      setStatus({ saving: false, error: err.message, done: false });
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-50">Thông tin tài khoản</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {[["Tên hiển thị", session?.name], ["Email", session?.email]].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</dt>
              <dd className="mt-1 break-words text-sm text-slate-900 dark:text-slate-50">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-50">Đổi mật khẩu</h2>
        <form onSubmit={submit} className="max-w-sm space-y-4">
          {[
            ["oldPassword", "Mật khẩu hiện tại", "current-password"],
            ["newPassword", "Mật khẩu mới", "new-password"],
            ["confirm", "Nhập lại mật khẩu mới", "new-password"],
          ].map(([key, label, autoComplete]) => (
            <label key={key} className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              {label}
              <input type="password" required autoComplete={autoComplete} value={form[key]} onChange={set(key)}
                className={`${inputClass} mt-1 text-slate-900 dark:text-slate-100`} />
            </label>
          ))}
          {status.error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{status.error}</p>}
          {status.done && (
            <p className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={15} /> Đã đổi mật khẩu
            </p>
          )}
          <Button size="sm" type="submit" className="cursor-pointer" disabled={status.saving}>
            {status.saving && <Loader2 size={14} className="animate-spin" />} Đổi mật khẩu
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  const { theme, setTheme, themes } = useTheme();
  const { session } = useAuth();

  const tabs = TAB_DEFS[session?.role] ?? TAB_DEFS.student;
  const [activeTab, setActiveTab] = useState("appearance");

  return (
    <div>
      <PageHeader title="Cài đặt" />

      {tabs.length > 1 && (
        <div className="mb-6 flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeTab === t.id
                  ? "accent-bg text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {activeTab === "appearance" && (<>
      <Card>
        <h2 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-50">Giao diện</h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Chọn theme màu sắc yêu thích. Thay đổi được áp dụng ngay lập tức.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(themePreviews).map(([key, t]) => {
            const isActive = theme === key;
            return (
              <button
                key={key}
                onClick={() => setTheme(key)}
                className={`relative rounded-xl border-2 p-4 text-left transition ${
                  isActive
                    ? "border-slate-900 shadow-md dark:border-slate-50"
                    : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-600"
                }`}
              >
                {isActive && (
                  <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full accent-bg text-[11px] text-white">
                    ✓
                  </span>
                )}

                <div className="mb-3 flex gap-1">
                  {t.colors.map((c, i) => (
                    <div key={i} className={`h-6 w-6 rounded-full ${c}`} />
                  ))}
                </div>

                <p className="text-sm font-medium text-slate-900 dark:text-slate-50">{t.name}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.desc}</p>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="mt-4">
        <h2 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-50">Theme hiện tại</h2>
        <div className="flex items-center gap-3">
          <div className={`h-4 w-4 rounded-full ${themes?.[theme]?.dot ?? "bg-cyan-500"}`} />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Đang dùng: <span className="font-medium text-slate-900 dark:text-slate-50">{themes?.[theme]?.name ?? theme}</span>
          </p>
        </div>
      </Card>
      </>)}

      {activeTab === "account" && <AccountTab />}
    </div>
  );
}