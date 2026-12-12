import { useEffect, useState } from "react";
import { BookOpen, Loader2, MapPin, Send, SlidersHorizontal, X } from "lucide-react";
import clsx from "clsx";
import Button from "../ui/Button";
import ParentAccessModal from "./ParentAccessModal";
import { useAuth } from "../../context/AuthContext";
import { provincesAndDistricts } from "../../data/vietnamLocations";
import { apiCreatePosting } from "../../lib/messagingApi";

const inputClass =
  "w-full h-10 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all " +
  "dark:border-slate-700 dark:bg-slate-900 dark:text-white";
const selectClass = inputClass + " pr-9 text-slate-700 dark:text-white";
const labelClass = "block text-sm font-medium text-slate-700 mb-1.5 dark:text-slate-200";
const sectionTitleClass = "flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600";
const tagBtnClass =
  "rounded-full border px-3 py-1 text-xs font-medium transition-all active:scale-[0.98] cursor-pointer";
const tagBtnOn = "border-blue-600 bg-blue-600 text-white";
const tagBtnOff = "border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";

const GRADE_OPTIONS = [
  { value: "Tiểu học (Lớp 1 - 5)", label: "Tiểu học (Lớp 1 - 5)" },
  { value: "THCS (Lớp 6 - 9)", label: "THCS (Lớp 6 - 9)" },
  { value: "THPT (Lớp 10 - 12)", label: "THPT (Lớp 10 - 12)" },
  { value: "Sinh viên / Người đi làm", label: "Sinh viên / Người đi làm" },
];

const PURPOSE_TAGS = [
  "Củng cố kiến thức trên trường",
  "Luyện thi chứng chỉ (IELTS, TOEIC, VSTEP...)",
  "Tiếng Anh giao tiếp",
  "Ôn thi chuyển cấp / Đại học",
];

const SPECIAL_REQUIREMENT_TAGS = [
  "Phát âm chuẩn",
  "Có chứng chỉ IELTS 7.5+",
  "Nhiệt tình, kiên nhẫn",
  "Có kinh nghiệm dạy mất gốc",
];

const TEACHING_MODE_OPTIONS = [
  { value: "AT_HOME", label: "Học trực tiếp tại nhà" },
  { value: "ONLINE", label: "Học trực tuyến (Online)" },
];

const TUTOR_REQUIREMENT_OPTIONS = [
  { value: "ANY", label: "Không yêu cầu (Sinh viên / Giáo viên)" },
  { value: "STUDENT", label: "Sinh viên chuyên ngữ / IELTS cao" },
  { value: "TEACHER", label: "Giáo viên Tiếng Anh" },
];

const GENDER_REQUIREMENT_OPTIONS = [
  { value: "ANY", label: "Không yêu cầu" },
  { value: "FEMALE", label: "Gia sư Nữ" },
  { value: "MALE", label: "Gia sư Nam" },
];

const SESSION_DURATION_OPTIONS = [
  { value: "60", label: "60 phút (1 tiếng)" },
  { value: "90", label: "90 phút (1.5 tiếng)" },
  { value: "120", label: "120 phút (2 tiếng)" },
  { value: "other", label: "Thỏa thuận thêm" },
];

const EMPTY_FORM = {
  studentGrade: "", purpose: "", sessionsPerWeek: "2", sessionDurationMinutes: "90", referencePrice: "", teachingMode: "",
  tutorRequirement: "ANY", genderRequirement: "ANY", note: "", province: "", ward: "", address: "",
};

/** Lỗi của form; chuỗi rỗng là được gửi. */
function formError(form) {
  if (!form.studentGrade) return "Vui lòng chọn khối lớp.";
  if (!form.purpose.trim()) return "Vui lòng nhập mục tiêu học tập.";
  if (!form.sessionsPerWeek) return "Vui lòng chọn số buổi mỗi tuần.";
  if (!form.teachingMode) return "Vui lòng chọn hình thức học.";
  if (!form.province) return "Vui lòng chọn tỉnh / thành phố.";
  if (!form.ward.trim()) return "Vui lòng nhập phường / xã.";
  if (form.teachingMode === "AT_HOME" && !form.address.trim()) return "Học tại nhà cần địa chỉ chi tiết.";
  return "";
}

/** Thêm/bỏ một đoạn trong chuỗi phân tách bởi dấu phẩy, giữ nguyên các đoạn người dùng tự gõ. */
function toggleCsvTag(value, tag) {
  const parts = value.split(",").map((s) => s.trim()).filter(Boolean);
  const next = parts.includes(tag) ? parts.filter((p) => p !== tag) : [...parts, tag];
  return next.join(", ");
}

function hasCsvTag(value, tag) {
  return value.split(",").map((s) => s.trim()).includes(tag);
}

function formatThousands(digits) {
  return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";
}

function Required() {
  return <span className="text-rose-500"> *</span>;
}

function Select({ label, required, value, onChange, options, placeholder }) {
  return (
    <div>
      <label className={labelClass}>{label}{required && <Required />}</label>
      <select className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function TagRow({ tags, value, onToggle }) {
  return (
    <div className="flex flex-wrap gap-2 mt-2.5">
      {tags.map((tag) => {
        const on = hasCsvTag(value, tag);
        return (
          <button key={tag} type="button" aria-pressed={on} onClick={() => onToggle(tag)}
            className={clsx(tagBtnClass, on ? tagBtnOn : tagBtnOff)}>
            {on ? "✓ " : "+ "}{tag}
          </button>
        );
      })}
    </div>
  );
}

/** Popup "Đăng tin mới": 1 form đầy đủ, chỉ cần tài khoản đã có số điện thoại. */
export default function NewPostingModal({ onClose, onCreated }) {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const [profile, setProfile] = useState(null);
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

  const provinces = provincesAndDistricts.map((p) => p.province);
  if (form.province && !provinces.includes(form.province)) provinces.unshift(form.province);

  async function submit(event) {
    event.preventDefault();
    const invalid = formError(form);
    setError(invalid);
    if (invalid) return;
    setSaving(true);
    try {
      await apiCreatePosting({
        studentId: null,
        studentName: null,
        studentGrade: form.studentGrade,
        purpose: form.purpose.trim(),
        sessionsPerWeek: Number(form.sessionsPerWeek),
        sessionDurationMinutes: form.sessionDurationMinutes === "other" ? null : form.sessionDurationMinutes,
        genderRequirement: form.genderRequirement || null,
        tutorRequirement: form.tutorRequirement || null,
        teachingMode: form.teachingMode,
        durationType: null,
        referencePrice: form.referencePrice ? Number(form.referencePrice) : null,
        availableTime: null,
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

  if (!profile) {
    return <ParentAccessModal isOpen title="Đăng tin mới" onReady={setProfile} onClose={onClose} />;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 backdrop-blur-sm sm:p-4" role="dialog" aria-modal="true" aria-label="Đăng tin mới">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">Đăng tin tìm gia sư Tiếng Anh</h1>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              Trung tâm duyệt tin nhanh trong vòng 24 giờ.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" disabled={saving} title="Đóng"
            className="cursor-pointer rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>

        <form id="tutorPostForm" onSubmit={submit} className="space-y-6 overflow-y-auto p-6">
          <div className="space-y-4">
            <div className={sectionTitleClass}><BookOpen size={16} /><span>1. Nội dung học tập</span></div>

            <Select label="Khối lớp / Đối tượng học" required value={form.studentGrade} onChange={set("studentGrade")}
              placeholder="Chọn khối lớp hoặc đối tượng" options={GRADE_OPTIONS} />

            <div>
              <label className={labelClass}>Mục tiêu học tập<Required /></label>
              <input className={inputClass} maxLength={255} value={form.purpose} onChange={(e) => set("purpose")(e.target.value)}
                placeholder="Nhập mục tiêu (VD: Lấy lại gốc ngữ pháp, luyện nói...) hoặc chọn nhanh bên dưới" />
              <TagRow tags={PURPOSE_TAGS} value={form.purpose} onToggle={(tag) => set("purpose")(toggleCsvTag(form.purpose, tag))} />
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="space-y-4">
            <div className={sectionTitleClass}><SlidersHorizontal size={16} /><span>2. Hình thức &amp; Yêu cầu gia sư</span></div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select label="Số buổi mỗi tuần" required value={form.sessionsPerWeek} onChange={set("sessionsPerWeek")}
                options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: `${n} buổi / tuần` })).concat({ value: "5", label: "5+ buổi / tuần" })} />

              <Select label="Thời lượng 1 buổi" required value={form.sessionDurationMinutes} onChange={set("sessionDurationMinutes")}
                options={SESSION_DURATION_OPTIONS} />

              <div>
                <label className={labelClass}>Học phí dự kiến / buổi</label>
                <div className="relative">
                  <input className={inputClass + " pr-14"} inputMode="numeric" placeholder="VD: 200.000" value={formatThousands(form.referencePrice)}
                    onChange={(e) => set("referencePrice")(e.target.value.replace(/\D/g, ""))} />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">VNĐ</span>
                </div>
              </div>

              <Select label="Hình thức học" required value={form.teachingMode} onChange={set("teachingMode")}
                placeholder="Chọn hình thức" options={TEACHING_MODE_OPTIONS} />

              <Select label="Yêu cầu gia sư" value={form.tutorRequirement} onChange={set("tutorRequirement")}
                options={TUTOR_REQUIREMENT_OPTIONS} />

              <div className="sm:col-span-2">
                <label className={labelClass}>Yêu cầu giới tính gia sư</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {GENDER_REQUIREMENT_OPTIONS.map((opt) => {
                    const on = form.genderRequirement === opt.value;
                    return (
                      <label key={opt.value} className="cursor-pointer">
                        <input type="radio" name="genderRequirement" value={opt.value} checked={on}
                          onChange={() => set("genderRequirement")(opt.value)} className="peer sr-only" />
                        <div className={clsx(
                          "flex h-10 items-center justify-center rounded-xl border text-sm font-medium transition-all",
                          on ? "border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-400"
                            : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300")}>
                          {opt.label}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className={labelClass + " mb-0"}>Yêu cầu đặc biệt về gia sư</label>
                  <span className="text-xs text-slate-400">Không bắt buộc</span>
                </div>
                <textarea rows={2} maxLength={1000} value={form.note} onChange={(e) => set("note")(e.target.value)}
                  placeholder="Mô tả thêm về tính cách, chứng chỉ hoặc kinh nghiệm mong muốn của gia sư..."
                  className={inputClass + " h-auto resize-none py-3"} />
                <TagRow tags={SPECIAL_REQUIREMENT_TAGS} value={form.note} onToggle={(tag) => set("note")(toggleCsvTag(form.note, tag))} />
              </div>
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="space-y-4">
            <div className={sectionTitleClass}><MapPin size={16} /><span>4. Địa điểm học</span></div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select label="Tỉnh / Thành phố" required value={form.province} placeholder="Chọn tỉnh / thành phố"
                onChange={(province) => setForm((c) => ({ ...c, province, ward: "" }))}
                options={provinces.map((p) => ({ value: p, label: p }))} />
              <div>
                <label className={labelClass}>Phường / Xã<Required /></label>
                <input className={inputClass} maxLength={100} placeholder="Nhập phường/xã..." value={form.ward}
                  onChange={(e) => set("ward")(e.target.value)} />
              </div>
            </div>

            <div>
              <label className={labelClass}>Địa chỉ chi tiết (Số nhà, tên đường){form.teachingMode === "AT_HOME" && <Required />}</label>
              <input className={inputClass} maxLength={255} placeholder="Ví dụ: Số 12, ngõ 45 đường Nguyễn Trãi..." value={form.address}
                onChange={(e) => set("address")(e.target.value)} />
            </div>
          </div>

          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        </form>

        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-slate-200/80 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
          <Button type="button" variant="ghost" className="cursor-pointer" disabled={saving} onClick={onClose}>Hủy bỏ</Button>
          <Button type="submit" form="tutorPostForm" className="cursor-pointer" disabled={saving}>
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            Gửi tin ngay
          </Button>
        </div>
      </div>
    </div>
  );
}
