import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, Eye, EyeOff, KeyRound, Mail, MapPin, Pencil, Phone, User, Users } from "lucide-react";
import Avatar from "../../components/ui/Avatar";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import ParentWizard from "../../components/messaging/ParentWizard";
import { useAuth } from "../../context/AuthContext";
import { apiGetChildAccount, apiGetParentProfile, initialsOf } from "../../lib/messagingApi";

function Field({ icon: Icon, label, value, className }) {
  return (
    <div className={className}>
      <dt className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><Icon size={14} /> {label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-900 dark:text-white">{value || "Chưa cập nhật"}</dd>
    </div>
  );
}

/** Một con: chỉ hiện tên, bấm mở để xem tài khoản đăng nhập. */
function ChildRow({ child, token }) {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !account) {
      try {
        setAccount(await apiGetChildAccount(child.studentId, token));
        setError("");
      } catch (e) {
        setError(e.message);
      }
    }
  }

  return (
    <li className="py-1">
      <button type="button" onClick={toggle} aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-1 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
        <User size={15} className="text-slate-400" />
        <span className="flex-1 font-medium text-slate-900 dark:text-white">{child.fullName}</span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mb-2 ml-7 space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          {!account && !error && <div className="h-16 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
          {account && (
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field icon={User} label="Tên đăng nhập" value={account.username} />
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><KeyRound size={14} /> Mật khẩu</dt>
                <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
                  {account.passwordChanged ? (
                    <span className="font-normal text-slate-500 dark:text-slate-400">Con đã đổi mật khẩu, không thể xem lại.</span>
                  ) : (
                    <>
                      <span className="font-mono">{showPassword ? account.initialPassword : "••••••"}</span>
                      <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </>
                  )}
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}
    </li>
  );
}

/** Trang cá nhân của phụ huynh: xem và chỉnh sửa hồ sơ, xem danh sách con. */
export default function ParentProfile() {
  const { token, session, updateSessionProfile } = useAuth();
  const authToken = token || session?.token;
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setProfile(await apiGetParentProfile(authToken));
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [authToken]);

  useEffect(() => {
    load();
  }, [load]);

  function handleSaved(result) {
    setProfile(result);
    setEditing(false);
    setSaved(true);
    updateSessionProfile({ name: result.fullName });
  }

  return (
    <div className="mx-auto min-h-[60dvh] max-w-5xl 2xl:max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader className="!mb-0" eyebrow="Tài khoản" title="Hồ sơ cá nhân" description="Xem và chỉnh sửa thông tin của bạn." />
      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {saved && !editing && (
        <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400"><CheckCircle2 size={15} /> Đã lưu thông tin.</p>
      )}
      {!profile && !error && <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />}

      {profile && editing && (
        <Card>
          <ParentWizard initial={profile} token={authToken} submitLabel="Lưu thay đổi" cancelLabel="Hủy" allowEmpty
            onCancel={() => setEditing(false)} onDone={handleSaved} />
        </Card>
      )}

      {profile && !editing && (
        <>
          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar initials={initialsOf(profile.fullName)} src={session?.avatarUrl} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900 dark:text-white">{profile.fullName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Phụ huynh</p>
                </div>
              </div>
              <Button size="sm" variant="outline" className="cursor-pointer" onClick={() => { setSaved(false); setEditing(true); }}>
                <Pencil size={15} /> Chỉnh sửa
              </Button>
            </div>
            <dl className="grid gap-4 border-t border-slate-200 pt-4 dark:border-slate-800 sm:grid-cols-2">
              <Field icon={Mail} label="Email đăng nhập Google" value={session?.email} />
              <Field icon={Phone} label="Số điện thoại" value={profile.phone} />
              <Field icon={MapPin} label="Khu vực" value={[profile.ward, profile.province].filter(Boolean).join(", ")} />
              <Field icon={MapPin} label="Địa chỉ chi tiết (gia sư không nhìn thấy)" value={profile.address} className="sm:col-span-2" />
            </dl>
          </Card>

          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white"><Users size={16} /> Con của bạn</h2>
            {profile.children.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có hồ sơ học sinh. Hồ sơ được tạo khi bạn đồng ý một đề xuất lớp học.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {profile.children.map((child) => <ChildRow key={child.studentId} child={child} token={authToken} />)}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
