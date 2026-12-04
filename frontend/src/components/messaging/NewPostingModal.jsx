import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, Send, X } from "lucide-react";
import Button from "../ui/Button";
import ParentAccessModal from "./ParentAccessModal";
import PurposeHints from "./PurposeHints";
import { useAuth } from "../../context/AuthContext";
import { provincesAndDistricts } from "../../data/vietnamLocations";
import { CLASS_MODE_LABEL, apiCreatePosting, apiGetMyChildren } from "../../lib/messagingApi";
import {
  DAYS, DURATION_OPTIONS, GENDER_OPTIONS, GRADE_OPTIONS, SHIFTS, TUTOR_OPTIONS, availableTimeText,
} from "../../lib/postingOptions";

const STEPS = ["Thông tin con", "Yêu cầu gia sư", "Lớp học", "Địa điểm"];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none " +
  "focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";
const labelClass = "block space-y-1.5 text-sm font-medium text-slate-900 dark:text-white";

const EMPTY_FORM = {
  studentId: "", studentName: "", studentGrade: "", purpose: "", sessionsPerWeek: "", genderRequirement: "", tutorRequirement: "",
  teachingMode: "", durationType: "", referencePrice: "", days: [], shift: "", province: "", ward: "", address: "", note: "",
};

/** Lỗi của bước hiện tại; chuỗi rỗng là được đi tiếp. */
function stepError(step, form) {
  if (step === 0) {
    if (form.studentName.trim().length < 2) return "Vui lòng nhập họ tên của con.";
    if (!form.studentGrade) return "Vui lòng chọn khối lớp.";
    if (!form.purpose.trim()) return "Vui lòng nhập mục đích học.";
  }
  if (step === 1 && !form.sessionsPerWeek) return "Vui lòng chọn số buổi mỗi tuần.";
  if (step === 2) {
    if (!form.teachingMode) return "Vui lòng chọn hình thức học.";
    if (Number(form.referencePrice) < 10000) return "Học phí mỗi buổi tối thiểu 10.000₫.";
  }
  if (step === 3) {
    if (!form.province) return "Vui lòng chọn tỉnh / thành phố.";
    if (!form.ward.trim()) return "Vui lòng nhập phường / xã.";
    if (form.teachingMode === "AT_HOME" && !form.address.trim()) return "Học tại nhà cần địa chỉ chi tiết.";
  }
  return "";
}

function Select({ label, value, onChange, options, placeholder = "Chọn" }) {
  return (
    <label className={labelClass}>{label}
      <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Popup "Đăng tin mới": nhập theo 4 bước, chỉ cần tài khoản đã có số điện thoại. */
export default function NewPostingModal({ onClose, onCreated }) {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const [children, setChildren] = useState([]);
  const [profile, setProfile] = useState(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));

  // Điền sẵn khu vực và địa chỉ theo hồ sơ khi đã qua cổng kiểm tra SĐT.
  useEffect(() => {
    if (!profile) return;
    setForm((current) => ({
      ...current,
      province: current.province || profile.province || "",
      ward: current.ward || profile.ward || "",
      address: current.address || (profile.address || "").slice(0, 255),
    }));
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    apiGetMyChildren(authToken).then((list) => setChildren(list || [])).catch((e) => setError(e.message));
  }, [profile, authToken]);

  const selectedChild = children.find((c) => String(c.id) === form.studentId);

  // Chọn con đã có hồ sơ thì lấy tên, khối lớp theo hồ sơ; "học sinh mới" thì nhập tay.
  function chooseChild(studentId) {
    const child = children.find((c) => String(c.id) === studentId);
    setForm((c) => ({ ...c, studentId, studentName: child?.fullName || "", studentGrade: child?.grade || "" }));
  }

  const grades = [...new Set([...GRADE_OPTIONS, form.studentGrade].filter(Boolean))];

  const provinces = provincesAndDistricts.map((p) => p.province);
  if (form.province && !provinces.includes(form.province)) provinces.unshift(form.province);

  async function submit() {
    setSaving(true);
    setError("");
    try {
      await apiCreatePosting({
        studentId: form.studentId ? Number(form.studentId) : null,
        studentName: form.studentName.trim(),
        studentGrade: form.studentGrade,
        purpose: form.purpose.trim(),
        sessionsPerWeek: Number(form.sessionsPerWeek),
        genderRequirement: form.genderRequirement || null,
        tutorRequirement: form.tutorRequirement || null,
        teachingMode: form.teachingMode,
        durationType: form.durationType || null,
        referencePrice: Number(form.referencePrice),
        availableTime: availableTimeText(form.days, form.shift),
        province: form.province,
        ward: form.ward.trim(),
        address: form.address.trim() || null,
        note: form.note.trim() || null,
      }, authToken);
      onCreated();
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  }

  function next(event) {
    event.preventDefault();
    const invalid = stepError(step, form);
    setError(invalid);
    if (invalid) return;
    if (step < STEPS.length - 1) setStep(step + 1);
    else submit();
  }

  if (!profile) {
    return <ParentAccessModal isOpen title="Đăng tin mới" onReady={setProfile} onClose={onClose} />;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Đăng tin mới">
      <div className="max-h-[90dvh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Đăng tin mới</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Trung tâm duyệt tin trong 24 giờ.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" disabled={saving}
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 active:scale-[0.98] dark:hover:bg-slate-800">
            <X size={18} />
          </button>
        </div>

      <ol className="grid grid-cols-4 gap-2" aria-label="Tiến trình">
        {STEPS.map((name, i) => (
          <li key={name} aria-current={i === step ? "step" : undefined} className="space-y-1.5">
            <div className={"h-1.5 rounded-full " + (i <= step ? "bg-blue-600" : "bg-slate-200 dark:bg-slate-800")} />
            <p className={"flex items-center gap-1 text-xs " + (i === step ? "font-semibold text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400")}>
              {i < step && <Check size={12} className="shrink-0" />}
              <span className="truncate">{i + 1}. {name}</span>
            </p>
          </li>
        ))}
      </ol>

        <form onSubmit={next} className="space-y-4">
          {step === 0 && (
            <>
              {children.length > 0 && (
                <label className={labelClass}>Học sinh
                  <select className={inputClass} value={form.studentId} onChange={(e) => chooseChild(e.target.value)}>
                    <option value="">Học sinh mới</option>
                    {children.map((c) => <option key={c.id} value={c.id}>{[c.fullName, c.grade].filter(Boolean).join(" · ")}</option>)}
                  </select>
                </label>
              )}
              {!selectedChild && (
                <label className={labelClass}>Họ tên của con
                  <input className={inputClass} maxLength={100} value={form.studentName} onChange={(e) => set("studentName")(e.target.value)} />
                </label>
              )}
              {!selectedChild?.grade && (
                <Select label="Khối lớp" value={form.studentGrade} onChange={set("studentGrade")}
                  options={grades.map((g) => ({ value: g, label: g }))} />
              )}
              <div className="space-y-1.5">
                <label className={labelClass}>Mục đích học
                  <input className={inputClass} maxLength={255} value={form.purpose} onChange={(e) => set("purpose")(e.target.value)} />
                </label>
                <PurposeHints value={form.purpose} onSelect={set("purpose")} />
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <Select label="Số buổi mỗi tuần" value={form.sessionsPerWeek} onChange={set("sessionsPerWeek")}
                options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} buổi` }))} />
              <Select label="Yêu cầu giới tính gia sư (tùy chọn)" value={form.genderRequirement}
                onChange={set("genderRequirement")} options={GENDER_OPTIONS} />
              <Select label="Yêu cầu gia sư (tùy chọn)" value={form.tutorRequirement}
                onChange={set("tutorRequirement")} options={TUTOR_OPTIONS} />
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select label="Hình thức học" value={form.teachingMode} onChange={set("teachingMode")}
                  options={Object.entries(CLASS_MODE_LABEL).map(([value, label]) => ({ value, label }))} />
                <Select label="Loại lớp học (tùy chọn)" value={form.durationType} onChange={set("durationType")} options={DURATION_OPTIONS} />
              </div>
              <label className={labelClass}>Học phí mỗi buổi (VNĐ)
                <input className={inputClass} inputMode="numeric" value={form.referencePrice}
                  onChange={(e) => set("referencePrice")(e.target.value.replace(/\D/g, ""))} />
              </label>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-slate-900 dark:text-white">Thời gian có thể học (tùy chọn)</legend>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((d) => {
                    const on = form.days.includes(d);
                    return (
                      <button key={d} type="button" aria-pressed={on}
                        onClick={() => set("days")(on ? form.days.filter((x) => x !== d) : DAYS.filter((x) => x === d || form.days.includes(x)))}
                        className={"cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors active:scale-[0.98] " + (on
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:text-slate-300")}>
                        {d}
                      </button>
                    );
                  })}
                </div>
                <select className={inputClass} value={form.shift} onChange={(e) => set("shift")(e.target.value)} aria-label="Buổi trong ngày">
                  <option value="">Buổi trong ngày</option>
                  {SHIFTS.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </fieldset>
            </>
          )}

          {step === 3 && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select label="Tỉnh / Thành phố" value={form.province} placeholder="Chọn tỉnh / thành phố"
                  onChange={(province) => setForm((c) => ({ ...c, province, ward: "" }))}
                  options={provinces.map((p) => ({ value: p, label: p }))} />
                <label className={labelClass}>Phường / Xã
                  <input className={inputClass} maxLength={100} value={form.ward} onChange={(e) => set("ward")(e.target.value)} />
                </label>
              </div>
              <label className={labelClass}>Địa chỉ chi tiết
                <input className={inputClass} maxLength={255} value={form.address} onChange={(e) => set("address")(e.target.value)} />
              </label>
              <label className={labelClass}>Mô tả (tùy chọn)
                <textarea rows={4} maxLength={1000} className={inputClass} value={form.note} onChange={(e) => set("note")(e.target.value)} />
              </label>
            </>
          )}

          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex items-center justify-between gap-3">
            {step === 0 ? (
              <Button type="button" variant="ghost" className="cursor-pointer" onClick={onClose}>Hủy</Button>
            ) : (
              <Button type="button" variant="ghost" className="cursor-pointer" disabled={saving}
                onClick={() => { setError(""); setStep(step - 1); }}>
                <ArrowLeft size={16} /> Quay lại
              </Button>
            )}
            <Button type="submit" className="cursor-pointer" disabled={saving || !profile}>
              {saving && <Loader2 size={16} className="animate-spin" />}
              {step < STEPS.length - 1 ? <>Tiếp tục <ArrowRight size={16} /></> : <><Send size={16} /> Gửi tin</>}
            </Button>
          </div>
        </form>

      </div>
    </div>
  );
}
