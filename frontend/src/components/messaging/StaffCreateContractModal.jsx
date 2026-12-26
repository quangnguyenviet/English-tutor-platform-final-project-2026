import { useEffect, useState } from "react";
import { PRICE_THOUSAND_MESSAGE, isThousandPrice } from "../../lib/price";
import { Loader2, UserCheck, X } from "lucide-react";
import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ScheduleFields from "./ScheduleFields";
import { isSlotValid, startDateError } from "./contractSchedule";
import { DURATION_OPTIONS } from "../../lib/postingOptions";
import { CLASS_MODE_LABEL, initialsOf } from "../../lib/messagingApi";
import { apiCreateStaffContract, apiGetClassRequestDetail } from "../../lib/staffClassRequestApi";

const inputClass =
  "w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";
const requiredMark = <span className="text-rose-500"> *</span>;

function formatTs(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return (
    d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) +
    " " +
    d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
  );
}

/** Cho nhân viên hỗ trợ biết học sinh đã có hồ sơ hay là học sinh mới (khớp theo họ tên, như lúc tạo tài khoản). */
function StudentRecordHint({ detail, name }) {
  const normalize = (value) => (value || "").trim().toLocaleLowerCase("vi");
  const children = detail?.accountChildNames || [];
  const typed = normalize(name);
  const existing = detail?.studentAccountCreated || children.some((child) => normalize(child) === typed);
  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
      {typed && <Badge tone={existing ? "emerald" : "blue"}>{existing ? "Hồ sơ cũ" : "Học sinh mới"}</Badge>}
      {children.length > 0 && <span>Con đã có hồ sơ: {children.join(", ")}</span>}
    </div>
  );
}

/**
 * Nhân viên hỗ trợ chốt hợp đồng với 1 gia sư đã ứng tuyển cho 1 tin cần gia sư. Dùng chung giữa trang quản lý tin đăng và
 * trang chat của nhân viên hỗ trợ. Hợp đồng gửi tới gia sư và phụ huynh để xác nhận; lớp dạy thử chỉ tạo khi cả hai bên đồng ý.
 */
export default function StaffCreateContractModal({
  requestId, applicationId, tutorName, tutorAvatarUrl, appliedAt, token, onClose, onCreated,
}) {
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({
    studentName: "", studentGrade: "", studentLearningGoal: "", classType: "", pricePerSession: "",
    scheduleSlots: [], startDate: "", classMode: "",
  });
  const [choice, setChoice] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiGetClassRequestDetail(requestId, token)
      .then((result) => {
        if (!active) return;
        setDetail(result);
        setForm((f) => ({
          ...f,
          studentName: result.studentName || f.studentName,
          studentGrade: result.grade || f.studentGrade,
          studentLearningGoal: result.learningGoal || f.studentLearningGoal,
          classType: result.durationType || f.classType,
          pricePerSession: result.pricePerSession || f.pricePerSession,
          classMode: result.teachingMode || f.classMode,
        }));
      })
      .catch(() => {
        // Không tải được chi tiết vẫn cho điền tay.
      });
    return () => {
      active = false;
    };
  }, [requestId, token]);

  const kids = detail?.accountChildNames || [];
  const pickChoice = (() => {
    const same = (a, b) => (a || "").trim().toLocaleLowerCase("vi") === (b || "").trim().toLocaleLowerCase("vi");
    const matched = kids.find((k) => same(k, form.studentName));
    return choice ?? matched ?? "__new";
  })();
  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.studentName.trim()) {
      setError("Vui lòng nhập họ tên học sinh.");
      return;
    }
    if (Number(form.pricePerSession) < 10000) {
      setError("Học phí mỗi buổi tối thiểu 10.000 VNĐ.");
      return;
    }
    if (!isThousandPrice(form.pricePerSession)) {
      setError(PRICE_THOUSAND_MESSAGE);
      return;
    }
    if (form.scheduleSlots.length === 0 || !form.scheduleSlots.every(isSlotValid)) {
      setError("Vui lòng chọn lịch học (thứ và giờ cụ thể).");
      return;
    }
    const scheduleError = startDateError(form.startDate);
    if (!form.startDate || scheduleError) {
      setError(scheduleError || "Vui lòng chọn ngày bắt đầu học.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        studentName: form.studentName.trim(),
        studentGrade: form.studentGrade.trim() || null,
        studentLearningGoal: form.studentLearningGoal.trim() || null,
        classType: form.classType || "REGULAR",
        pricePerSession: Number(form.pricePerSession),
        startDate: form.startDate,
        scheduleSlots: form.scheduleSlots,
        classMode: form.classMode || "ONLINE",
      };
      await apiCreateStaffContract(requestId, applicationId, payload, token);
      onCreated();
    } catch (err) {
      setError(err.message || "Tạo hợp đồng thất bại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-5 text-card-foreground">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          aria-label="Đóng"
        >
          <X size={18} />
        </button>

        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <UserCheck className="text-emerald-500 w-5 h-5" />
            <span>Tạo hợp đồng</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Chốt thông tin hợp đồng với gia sư đã chọn. Hợp đồng sẽ gửi tới gia sư và phụ huynh để xác nhận; lớp dạy thử chỉ được tạo khi cả hai bên cùng xác nhận.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-muted/30 p-3">
          <Avatar src={tutorAvatarUrl} initials={initialsOf(tutorName)} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-foreground">{tutorName}</div>
            {appliedAt && <div className="text-[11px] text-muted-foreground">Gia sư ứng tuyển lúc {formatTs(appliedAt)}</div>}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            {kids.length > 0 && (
              <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                <span>Học sinh</span>
                <select
                  value={pickChoice}
                  onChange={(e) => {
                    const v = e.target.value;
                    setChoice(v);
                    setField("studentName", v === "__new" ? "" : v);
                  }}
                  className={inputClass}
                >
                  {kids.map((k) => <option key={k} value={k}>{k} (đã có tài khoản)</option>)}
                  <option value="__new">Học sinh mới (chưa có tài khoản)</option>
                </select>
              </label>
            )}
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">
              <span>Họ tên học sinh{requiredMark}</span>
              <input
                type="text"
                maxLength={100}
                readOnly={pickChoice !== "__new" && kids.length > 0}
                value={form.studentName}
                onChange={(e) => setField("studentName", e.target.value)}
                className={inputClass}
              />
            </label>
            <StudentRecordHint detail={detail} name={form.studentName} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">
              <span>Khối lớp</span>
              <input
                type="text" maxLength={20}
                value={form.studentGrade}
                onChange={(e) => setField("studentGrade", e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">
              <span>Loại lớp học{requiredMark}</span>
              <select
                value={form.classType}
                onChange={(e) => setField("classType", e.target.value)}
                className={inputClass}
              >
                <option value="">Chọn</option>
                {DURATION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Mục tiêu học tập</span>
            <textarea
              rows={2} maxLength={1000}
              placeholder="VD: Cải thiện điểm trên lớp, luyện thi IELTS..."
              value={form.studentLearningGoal}
              onChange={(e) => setField("studentLearningGoal", e.target.value)}
              className={inputClass}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">
              <span>Học phí / buổi (VNĐ){requiredMark}</span>
              <input
                type="number" min={10000} step={1000}
                value={form.pricePerSession}
                onChange={(e) => setField("pricePerSession", e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">
              <span>Hình thức dạy{requiredMark}</span>
              <select
                value={form.classMode}
                onChange={(e) => setField("classMode", e.target.value)}
                className={inputClass}
              >
                <option value="">Chọn</option>
                {Object.entries(CLASS_MODE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>

          <div className="space-y-2">
            {detail?.preferredSchedule && (
              <p className="text-xs text-muted-foreground">Lịch dự kiến ban đầu: {detail.preferredSchedule}</p>
            )}
            {form.classMode === "AT_HOME" && (
              <p className="text-xs text-muted-foreground">Địa chỉ học tại nhà lấy theo tin đăng của phụ huynh.</p>
            )}
            <ScheduleFields
              slots={form.scheduleSlots}
              startDate={form.startDate}
              inputClass={inputClass}
              onSlotsChange={(scheduleSlots) => setField("scheduleSlots", scheduleSlots)}
              onStartDateChange={(startDate) => setField("startDate", startDate)}
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting} className="cursor-pointer">
              Hủy thao tác
            </Button>
            <Button type="submit" disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
              {submitting ? <Loader2 size={15} className="animate-spin mr-1.5" /> : null}
              <span>Tạo hợp đồng</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
