import { useEffect, useState } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import ModalShell from "../payment/ModalShell";
import { useToast } from "../../hooks/useToast";
import { apiCreateComplaint, apiEstimateComplaint, apiUpdateComplaint } from "../../lib/complaintApi";
import {
  CASE_META,
  OUTCOME_META,
  REQUEST_OUTCOME,
  ROLE_LABEL,
  classEligibility,
  estimateRows,
  outcomesForClass,
} from "../../lib/complaintModel";
import { InfoList } from "../../pages/support-staff/people/shared";
import ClassPicker from "./ClassPicker";
import { Field, Notice, inputClass } from "./fields";

const PHONE_PATTERN = /^(0|\+84)[0-9]{9,10}$/;

// Giá trị ban đầu của form: khi sửa thì lấy từ đơn đang có, khi tạo mới thì để trống, mặc định người khiếu nại là Phụ huynh và hướng xử lý là Hủy lớp.
function initialForm(complaint) {
  return {
    complainantName: complaint?.complainantName || "",
    complainantPhone: complaint?.complainantPhone || "",
    complainantRole: complaint?.complainantRole || "PARENT",
    desiredOutcome: complaint?.desiredOutcome || REQUEST_OUTCOME.CANCELLED,
    complaintContent: complaint?.complaintContent || "",
  };
}

/**
 * Tạo hoặc sửa đơn hủy lớp / ghép lại gia sư. Khi sửa, lớp bị khiếu nại giữ nguyên.
 */
export default function ComplaintFormModal({ open, complaint, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(complaint);
  // form = thông tin người khiếu nại + nội dung; cls = lớp được chọn (chỉ khi tạo mới); estimate = kết quả BE ước tính tình huống, số buổi, tiền; confirm = hộp thoại xác nhận khi sửa; busy khóa nút khi đang lưu.
  const [form, setForm] = useState(() => initialForm(complaint));
  const [cls, setCls] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const [estimateError, setEstimateError] = useState("");
  const [estimating, setEstimating] = useState(false);
  const [caseType, setCaseType] = useState("");
  const [sessions, setSessions] = useState("");
  const [sessionsEdited, setSessionsEdited] = useState(false);

  // Tạo đơn là bước xử lý: chọn lớp, vai trò, tình huống hoặc sửa số buổi thì tính lại ngay số buổi thực tế và các
  // khoản tiền để Nhân viên hỗ trợ đọc cho người gọi. Đơn lưu ở Chờ xử lý, Nhân viên hỗ trợ còn xác nhận với bên kia trước khi chuyển Kế toán.
  const classId = cls?.classId;
  const role = form.complainantRole;
  useEffect(() => {
    if (editing || !classId) {
      setEstimate(null);
      setEstimateError("");
      return undefined;
    }
    let alive = true;
    setEstimating(true);
    const timer = setTimeout(() => {
      apiEstimateComplaint(classId, role, {
        caseType: caseType || undefined,
        sessions: sessionsEdited && sessions !== "" ? Number(sessions) : undefined,
      })
        .then((result) => {
          if (!alive) return;
          setEstimate(result);
          setEstimateError("");
          setCaseType(result.caseType || "");
          if (!sessionsEdited) setSessions(String(result.sessionsTaught));
        })
        .catch((err) => {
          if (!alive) return;
          setEstimate(null);
          setEstimateError(err.message || "Không tính được số buổi và tiền của lớp này.");
        })
        .finally(() => alive && setEstimating(false));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [editing, classId, role, caseType, sessions, sessionsEdited]);

  // Tạo hàm xử lý onChange cho từng trường của form.
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // Chọn lớp hoặc đổi vai trò thì điền sẵn họ tên, SĐT của người yêu cầu từ lớp.
  function fillFrom(item, role) {
    if (!item) return;
    setForm((f) => ({
      ...f,
      complainantRole: role,
      complainantName: (role === "PARENT" ? item.parentName : item.tutorName) || "",
      complainantPhone: role === "PARENT" ? (item.parentPhone || "").replace(/\s/g, "") : "",
    }));
  }
  // Xóa kết quả ước tính, tình huống và số buổi (khi đổi lớp hoặc vai trò thì phải tính lại từ đầu).
  function resetEstimate() {
    setEstimate(null);
    setCaseType("");
    setSessions("");
    setSessionsEdited(false);
  }
  // Chọn lớp: tính lại từ đầu, điền sẵn tên và SĐT của người khiếu nại theo vai trò hiện tại, và nếu lớp không ghép lại được (tạo từ nhắn tin) thì ép hướng xử lý về Hủy lớp.
  function pickClass(item) {
    resetEstimate();
    setCls(item);
    fillFrom(item, form.complainantRole);
    // Lớp mới không ghép lại được thì quay về hủy lớp.
    if (!outcomesForClass(item).includes(form.desiredOutcome)) {
      setForm((f) => ({ ...f, desiredOutcome: REQUEST_OUTCOME.CANCELLED }));
    }
  }
  // Đổi vai trò người khiếu nại (Phụ huynh/Gia sư): tính lại ước tính và điền lại thông tin liên hệ từ lớp đã chọn.
  function pickRole(role) {
    resetEstimate();
    if (cls) fillFrom(cls, role);
    else setForm((f) => ({ ...f, complainantRole: role }));
  }

  // Kiểm tra phía FE trước khi gửi: có tên, SĐT hợp lệ, có lý do; khi tạo mới còn phải chọn được lớp hợp lệ, có tình huống và số buổi là số nguyên không âm (tình huống TRIAL không cần số buổi). BE vẫn kiểm lại tất cả.
  function validate() {
    const next = {};
    if (!form.complainantName.trim()) next.complainantName = "Vui lòng nhập họ tên người khiếu nại.";
    if (!PHONE_PATTERN.test(form.complainantPhone.trim())) next.complainantPhone = "Số điện thoại không hợp lệ.";
    if (!form.complaintContent.trim()) next.complaintContent = "Vui lòng nhập lý do.";
    if (!editing) {
      const eligibility = classEligibility(cls);
      if (!eligibility.ok) next.cls = eligibility.reason;
      else if (!caseType) next.caseType = "Lớp này không còn hủy được hoặc chưa chọn tình huống.";
      else if (caseType !== "TRIAL" && !/^\d+$/.test(String(sessions))) next.sessions = "Số buổi đã học phải là số nguyên không âm.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  // Gọi API: sửa thì PUT /complaints/{id} với payload thông tin; tạo mới thì POST kèm classId, caseType, sessionsTaught (TRIAL luôn là 0). Lỗi từ BE (ví dụ lớp đã có đơn mở) hiện trong form.
  async function save() {
    setConfirm(null);
    setBusy(true);
    setServerError("");
    try {
      const payload = {
        complainantName: form.complainantName.trim(),
        complainantPhone: form.complainantPhone.trim(),
        complainantRole: form.complainantRole,
        desiredOutcome: form.desiredOutcome,
        complaintContent: form.complaintContent.trim(),
      };
      const result = editing
        ? await apiUpdateComplaint(complaint.id, payload)
        : await apiCreateComplaint({
            ...payload,
            classId: cls.classId,
            caseType,
            sessionsTaught: caseType === "TRIAL" ? 0 : Number(sessions),
          });
      toast.success(editing ? "Đã lưu thay đổi đơn khiếu nại." : "Đã tạo đơn khiếu nại thành công.");
      onSaved?.(result);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Bấm Lưu/Tạo đơn: validate trước; sửa đơn thì hỏi xác nhận, tạo mới thì lưu ngay.
  function submit() {
    if (!validate()) return;
    if (editing) setConfirm("save");
    else save();
  }

  return (
    <>
      <ModalShell
        open={open}
        busy={busy}
        widthClass="max-w-2xl"
        title={editing ? `Sửa đơn KN-${complaint.id}` : "Tạo đơn hủy lớp / ghép lại"}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy} className="cursor-pointer">
              Hủy
            </Button>
            <Button onClick={submit} disabled={busy} className="cursor-pointer">
              {busy && <Loader2 size={16} className="animate-spin" />}
              {editing ? "Lưu" : "Tạo đơn"}
            </Button>
          </>
        }
      >
        {!editing && (
          <Field label="Lớp" required>
            <ClassPicker value={cls} onChange={pickClass} error={errors.cls} />
          </Field>
        )}

        <Field label="Người yêu cầu" required>
          <div className="flex gap-2">
            {["PARENT", "TUTOR"].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => pickRole(role)}
                className={clsx(
                  "flex-1 cursor-pointer rounded-xl border px-3 py-2 text-sm font-medium transition active:scale-[0.98]",
                  form.complainantRole === role
                    ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                {ROLE_LABEL[role]}
              </button>
            ))}
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ tên" required error={errors.complainantName}>
            <input value={form.complainantName} onChange={set("complainantName")} className={inputClass} maxLength={100} />
          </Field>
          <Field label="Số điện thoại" required error={errors.complainantPhone}>
            <input
              value={form.complainantPhone}
              onChange={set("complainantPhone")}
              inputMode="tel"
              className={clsx(inputClass, "font-mono")}
              maxLength={15}
            />
          </Field>
        </div>

        <Field
          label="Người yêu cầu muốn"
          required
          hint={
            !editing && cls && !outcomesForClass(cls).includes(REQUEST_OUTCOME.REMATCH)
              ? "Lớp tạo từ nhắn tin không có đơn Lớp cần gia sư nên chỉ hủy được."
              : undefined
          }
        >
          <div className="grid grid-cols-2 gap-2">
            {[REQUEST_OUTCOME.CANCELLED, REQUEST_OUTCOME.REMATCH].map((key) => {
              const disabled = !editing && cls && !outcomesForClass(cls).includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => setForm((f) => ({ ...f, desiredOutcome: key }))}
                  className={clsx(
                    "rounded-xl border px-3 py-2 text-left transition",
                    disabled
                      ? "cursor-not-allowed border-slate-200 opacity-50 dark:border-slate-800"
                      : "cursor-pointer active:scale-[0.98]",
                    !disabled &&
                      (form.desiredOutcome === key
                        ? "border-blue-500 bg-blue-50 dark:border-blue-700 dark:bg-blue-950/40"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800")
                  )}
                >
                  <span className="block text-sm font-medium text-slate-900 dark:text-white">{OUTCOME_META[key].label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{OUTCOME_META[key].hint}</span>
                </button>
              );
            })}
          </div>
        </Field>

        {!editing && cls && (
          <>
            <Field label="Tình huống" required error={errors.caseType}>
              {estimating && !estimate ? (
                <div className="h-10 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />
              ) : estimateError ? (
                <Notice>{estimateError}</Notice>
              ) : !estimate?.allowedCases?.length ? (
                <Notice>Lớp này không còn trong tháng đầu hoặc không ở trạng thái có thể hủy.</Notice>
              ) : estimate.allowedCases.length === 1 ? (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {CASE_META[estimate.allowedCases[0]]?.label}. {CASE_META[estimate.allowedCases[0]]?.hint}
                </p>
              ) : (
                <div className="grid gap-2">
                  {estimate.allowedCases.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCaseType(key)}
                      className={clsx(
                        "cursor-pointer rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition active:scale-[0.98]",
                        caseType === key
                          ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                          : "border-slate-200 text-slate-900 hover:bg-slate-50 dark:border-slate-800 dark:text-white dark:hover:bg-slate-800"
                      )}
                    >
                      {CASE_META[key]?.label}
                    </button>
                  ))}
                </div>
              )}
            </Field>

            {caseType && caseType !== "TRIAL" && (
              <Field
                label="Số buổi đã học"
                required
                error={errors.sessions}
                hint="Hệ thống đếm theo lịch học. Sửa lại nếu gia sư và phụ huynh xác nhận số khác."
              >
                <input
                  value={sessions}
                  onChange={(e) => {
                    setSessionsEdited(true);
                    setSessions(e.target.value.replace(/\D/g, ""));
                  }}
                  inputMode="numeric"
                  className={clsx(inputClass, "w-28 font-mono")}
                />
              </Field>
            )}

            {estimate?.warning && <Notice>{estimate.warning}</Notice>}

            {estimate && !estimate.warning && estimateRows(estimate, role).length > 0 && (
              <div className={clsx(estimating && "opacity-60")}>
                <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">Tiền ước tính</p>
                <InfoList rows={estimateRows(estimate, role)} />
              </div>
            )}
          </>
        )}

        <Field label="Lý do" required error={errors.complaintContent}>
          <textarea
            value={form.complaintContent}
            onChange={set("complaintContent")}
            rows={4}
            className={inputClass}
          />
        </Field>

        {serverError && <Notice>{serverError}</Notice>}
      </ModalShell>

      <ConfirmModal
        open={confirm === "save"}
        title="Lưu thay đổi"
        message="Bạn có chắc muốn lưu thay đổi đơn khiếu nại này?"
        onConfirm={save}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
