import { useMemo, useState } from "react";
import { PRICE_THOUSAND_MESSAGE, isThousandPrice } from "../../lib/price";
import { Loader2, X } from "lucide-react";
import clsx from "clsx";
import Button from "../ui/Button";
import { CLASS_MODE_LABEL, CLASS_TYPE_LABEL, apiCreateContract } from "../../lib/messagingApi";
import ContractCard from "./ContractCard";
import ScheduleFields from "./ScheduleFields";
import { firstSession, isSlotValid, startDateError } from "./contractSchedule";

const noop = () => {};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none " +
  "focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

/** Form soạn hợp đồng của gia sư: học sinh (có sẵn hoặc mới), loại lớp, giá và lịch học (buổi đầu tiên từ ngày bắt đầu là buổi học thử). */
export default function ContractForm({ roomId, childrenOfParent = [], parentProvince, parentWard, defaultClassType, token, onClose, onCreated }) {
  const [studentMode, setStudentMode] = useState(childrenOfParent.length > 0 ? "existing" : "new");
  const [form, setForm] = useState({
    studentId: childrenOfParent[0]?.studentId ?? "",
    studentName: "",
    studentGrade: "",
    studentLearningGoal: "",
    classType: defaultClassType || "REGULAR",
    pricePerSession: "",
    scheduleSlots: [],
    startDate: "",
    classMode: "ONLINE",
    learningWard: parentWard || "",
    learningProvince: parentProvince || "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [previewing, setPreviewing] = useState(false);

  const studentValid =
    studentMode === "existing"
      ? Boolean(form.studentId)
      : form.studentName.trim().length >= 2 && form.studentLearningGoal.trim().length > 0;
  const valid = useMemo(
    () =>
      studentValid &&
      Number(form.pricePerSession) >= 10000 &&
      isThousandPrice(form.pricePerSession) &&
      form.scheduleSlots.length > 0 &&
      form.scheduleSlots.every(isSlotValid) &&
      Boolean(form.startDate) &&
      !startDateError(form.startDate),
    [studentValid, form]
  );

  const draftContract = useMemo(() => {
    const existing = childrenOfParent.find((c) => String(c.studentId) === String(form.studentId));
    const trial = firstSession(form.startDate, form.scheduleSlots);
    return {
      id: 0,
      version: "—",
      student: {
        name: studentMode === "existing" ? existing?.fullName ?? "" : form.studentName.trim(),
        grade: studentMode === "existing" ? existing?.grade ?? null : form.studentGrade.trim() || null,
        school: null,
        learningGoal: studentMode === "new" ? form.studentLearningGoal.trim() : null,
        isNew: studentMode === "new",
      },
      classType: form.classType,
      classMode: form.classMode,
      pricePerSession: Number(form.pricePerSession) || 0,
      scheduleSlots: form.scheduleSlots,
      startDate: form.startDate,
      learningAddress:
        form.classMode === "AT_HOME"
          ? [form.learningWard.trim(), form.learningProvince.trim()].filter(Boolean).join(", ") || null
          : null,
      status: "PENDING",
      feePercentage: null,
      trialDate: trial?.date ?? form.startDate,
      trialTimeFrom: trial?.startTime ?? "00:00",
      trialTimeTo: trial?.endTime ?? "00:00",
      createdAt: new Date().toISOString(),
      expiresAt: new Date().toISOString(),
      parentPhone: null,
      rejectionReason: null,
      studentConflict: false,
    };
  }, [childrenOfParent, studentMode, form]);

  async function createContract() {
    if (!previewing || !valid || saving) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        studentId: studentMode === "existing" ? Number(form.studentId) : null,
        studentName: studentMode === "new" ? form.studentName.trim() : null,
        studentGrade: studentMode === "new" ? form.studentGrade.trim() || null : null,
        studentLearningGoal: studentMode === "new" ? form.studentLearningGoal.trim() : null,
        classType: form.classType,
        pricePerSession: Number(form.pricePerSession),
        scheduleSlots: form.scheduleSlots,
        startDate: form.startDate,
        classMode: form.classMode,
        learningAddress:
          form.classMode === "AT_HOME"
            ? [form.learningWard.trim(), form.learningProvince.trim()].filter(Boolean).join(", ") || null
            : null,
      };
      const created = await apiCreateContract(roomId, payload, token);
      onCreated(created);
    } catch (err) {
      setError(err.message || "Không thể gửi hợp đồng");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <form onSubmit={(e) => e.preventDefault()} className="relative max-h-[92vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <button type="button" onClick={onClose} aria-label="Đóng" className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X size={18} />
        </button>
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{previewing ? "Xem trước hợp đồng" : "Soạn hợp đồng lớp học"}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {previewing ? "Đây là nội dung phụ huynh sẽ thấy sau khi bạn gửi hợp đồng." : "Phụ huynh ký thì lớp dạy thử được tạo ngay."}
          </p>
        </div>

        {previewing && <ContractCard preview wide contract={draftContract} viewer="TUTOR" token={token} onAccept={noop} onReject={noop} onWithdraw={noop} />}

        {!previewing && (
        <>
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Học sinh</h3>
          <div className="flex gap-2">
            {childrenOfParent.length > 0 && (
              <Button type="button" size="sm" variant={studentMode === "existing" ? "primary" : "outline"} className="cursor-pointer" onClick={() => setStudentMode("existing")}>Con đã có hồ sơ</Button>
            )}
            <Button type="button" size="sm" variant={studentMode === "new" ? "primary" : "outline"} className="cursor-pointer" onClick={() => setStudentMode("new")}>Học sinh mới</Button>
          </div>
          {studentMode === "existing" ? (
            <select className={inputClass} value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
              {childrenOfParent.map((c) => (
                <option key={c.studentId} value={c.studentId}>{c.fullName}{c.grade ? ` (${c.grade})` : ""}</option>
              ))}
            </select>
          ) : (
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-900 dark:text-white">
                  Họ tên học sinh <span className="text-rose-500">*</span>
                  <input className={inputClass} value={form.studentName} maxLength={50} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-900 dark:text-white">
                  Khối lớp
                  <input className={inputClass} value={form.studentGrade} maxLength={20} onChange={(e) => setForm({ ...form, studentGrade: e.target.value })} />
                </label>
              </div>
              <label className="block space-y-1.5 text-sm font-medium text-slate-900 dark:text-white">
                Mục tiêu học tập <span className="text-rose-500">*</span>
                <textarea rows={2} maxLength={1000} className={inputClass} placeholder="VD: Cải thiện điểm trên lớp, luyện thi IELTS..." value={form.studentLearningGoal}
                  onChange={(e) => setForm({ ...form, studentLearningGoal: e.target.value })} />
              </label>
            </div>
          )}
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-slate-900 dark:text-white">
            Loại lớp <span className="text-rose-500">*</span>
            <select className={inputClass} value={form.classType} onChange={(e) => setForm({ ...form, classType: e.target.value })}>
              {Object.entries(CLASS_TYPE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-900 dark:text-white">
            Học phí mỗi buổi (đ) <span className="text-rose-500">*</span>
            <input className={clsx(inputClass, "font-mono")} inputMode="numeric" placeholder="VD: 300000" value={form.pricePerSession}
              onChange={(e) => setForm({ ...form, pricePerSession: e.target.value.replace(/\D/g, "") })} />
            {!isThousandPrice(form.pricePerSession) && (
              <span className="block text-xs text-rose-600 dark:text-rose-400">{PRICE_THOUSAND_MESSAGE}</span>
            )}
          </label>
        </section>

        <ScheduleFields
          slots={form.scheduleSlots}
          startDate={form.startDate}
          inputClass={inputClass}
          onSlotsChange={(scheduleSlots) => setForm((f) => ({ ...f, scheduleSlots }))}
          onStartDateChange={(startDate) => setForm((f) => ({ ...f, startDate }))}
        />

        <section className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-slate-900 dark:text-white">
            Hình thức dạy <span className="text-rose-500">*</span>
            <select className={inputClass} value={form.classMode} onChange={(e) => setForm({ ...form, classMode: e.target.value })}>
              {Object.entries(CLASS_MODE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </section>

        {form.classMode === "AT_HOME" && (
          <section className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium text-slate-900 dark:text-white">
              Phường/xã
              <input className={inputClass} maxLength={100} value={form.learningWard}
                onChange={(e) => setForm({ ...form, learningWard: e.target.value })} />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-900 dark:text-white">
              Tỉnh/thành
              <input className={inputClass} maxLength={100} value={form.learningProvince}
                onChange={(e) => setForm({ ...form, learningProvince: e.target.value })} />
            </label>
          </section>
        )}
        </>
        )}

        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" className="cursor-pointer" onClick={() => (previewing ? setPreviewing(false) : onClose())} disabled={saving}>
            {previewing ? "Chỉnh sửa" : "Hủy"}
          </Button>
          {previewing ? (
            <Button type="button" className="cursor-pointer" disabled={saving} onClick={createContract}>
              {saving && <Loader2 size={16} className="animate-spin" />} Xác nhận gửi hợp đồng
            </Button>
          ) : (
            <Button type="button" className="cursor-pointer" disabled={!valid} onClick={() => setPreviewing(true)}>
              Xem trước hợp đồng
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
