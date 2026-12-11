import { useState } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import ModalShell from "../payment/ModalShell";
import { useToast } from "../../hooks/useToast";
import { apiCreateComplaint, apiUpdateComplaint } from "../../lib/complaintApi";
import { REQUEST_OUTCOME, ROLE_LABEL, classEligibility } from "../../lib/complaintModel";
import ClassPicker from "./ClassPicker";
import { Field, Notice, inputClass } from "./fields";

const PHONE_PATTERN = /^(0|\+84)[0-9]{9,10}$/;

function initialForm(complaint) {
  return {
    complainantName: complaint?.complainantName || "",
    complainantPhone: complaint?.complainantPhone || "",
    complainantRole: complaint?.complainantRole || "PARENT",
    desiredOutcome: REQUEST_OUTCOME.CANCELLED,
    complaintContent: complaint?.complaintContent || "",
  };
}

/**
 * Tạo hoặc sửa đơn hủy lớp. Khi sửa, lớp bị khiếu nại giữ nguyên.
 */
export default function ComplaintFormModal({ open, complaint, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(complaint);
  const [form, setForm] = useState(() => initialForm(complaint));
  const [cls, setCls] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);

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
  function pickClass(item) {
    setCls(item);
    fillFrom(item, form.complainantRole);
  }
  function pickRole(role) {
    if (cls) fillFrom(cls, role);
    else setForm((f) => ({ ...f, complainantRole: role }));
  }

  function validate() {
    const next = {};
    if (!form.complainantName.trim()) next.complainantName = "Vui lòng nhập họ tên người khiếu nại.";
    if (!PHONE_PATTERN.test(form.complainantPhone.trim())) next.complainantPhone = "Số điện thoại không hợp lệ.";
    if (!form.complaintContent.trim()) next.complaintContent = "Vui lòng nhập lý do.";
    if (!editing) {
      const eligibility = classEligibility(cls);
      if (!eligibility.ok) next.cls = eligibility.reason;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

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
        : await apiCreateComplaint({ ...payload, classId: cls.classId });
      toast.success(editing ? "Đã lưu thay đổi đơn khiếu nại." : "Đã tạo đơn khiếu nại thành công.");
      onSaved?.(result);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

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
        title={editing ? `Sửa đơn KN-${complaint.id}` : "Tạo đơn hủy lớp"}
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
