import { useMemo, useState } from "react";
import { Save, Send } from "lucide-react";
import PageHeader from "../../ui/PageHeader";
import Button from "../../ui/Button";
import Tabs from "../../ui/Tabs";
import ProfileStatusBanner, { ProfileStatusBadge } from "./ProfileStatusBanner";
import ProfileCompletionCard from "./ProfileCompletionCard";
import { PROFILE_TABS } from "./profileTabs";
import OpenToTeachingToggle from "../OpenToTeachingToggle";
import { PersonalSectionEdit } from "./sections/PersonalSection";
import { EducationSectionEdit } from "./sections/EducationSection";
import { ExperienceSectionEdit } from "./sections/ExperienceSection";
import { IntroSectionEdit } from "./sections/IntroSection";
import { ServiceAreasSectionEdit } from "./sections/ServiceAreasSection";
import { TeachingModeSectionEdit } from "./sections/TeachingModeSection";
import { SpecialtiesSectionEdit } from "./sections/SpecialtiesSection";
import { PricesSectionEdit } from "./sections/PricesSection";
import { AvailabilitySectionEdit } from "./sections/AvailabilitySection";
import { CredentialsSectionEdit } from "./sections/CredentialsSection";
import {
  PROFILE_STATUS,
  getCompletionChecklist,
  getEditMode,
  mapApiToForm,
  validate,
} from "../../../lib/tutorProfileModel";

/** Tab chứa trường lỗi tương ứng — dùng để tự chuyển tab khi validate thất bại. */
const FIELD_TAB_MAP = {
  fullName: "personal",
  dateOfBirth: "personal",
  gender: "personal",
  phone: "personal",
  hometown: "personal",
  address: "personal",
  bio: "personal",
  videoUrl: "personal",
  university: "experience",
  major: "experience",
  educationStatus: "experience",
};

/**
 * ProfileEditForm — Chế độ chỉnh sửa / tạo mới hồ sơ gia sư.
 * Bố cục dạng tab + thẻ % hoàn thiện hồ sơ (phong cách prototype quản lý hồ sơ gia sư).
 * - Tạo mới (profile = null): form rỗng, không hiện banner trạng thái.
 * - Full edit (INCOMPLETE / REJECTED): sửa tất cả trường, có nút "Gửi duyệt".
 * - Restricted edit (ACTIVE): trường khóa (fullName, dateOfBirth, gender,
 *   hometown, university) hiển thị read-only; Lưu trực tiếp không cần duyệt lại.
 *
 * @param {Object|null} profile - Dữ liệu hồ sơ từ backend; null = chưa có hồ sơ
 * @param {Object} [initialForm] - Form state khởi tạo (dùng cho chế độ tạo mới)
 * @param {function} onSave - ({ form, avatarFile }) => Promise — lưu hồ sơ
 * @param {function} onSubmitForReview - ({ form, avatarFile }) => Promise — gửi duyệt
 * @param {boolean} [openToTeaching] - Trạng thái "đang nhận học viên mới" (chỉ ACTIVE)
 * @param {boolean} [togglingOpen] - Đang gọi API đổi trạng thái nhận học viên
 * @param {function} [onToggleOpenToTeaching] - Bấm công tắc "đang nhận học viên mới"
 */
export default function ProfileEditForm({
  profile,
  initialForm,
  onSave,
  onSubmitForReview,
  openToTeaching,
  togglingOpen,
  onToggleOpenToTeaching,
}) {
  const status = profile?.profileStatus || PROFILE_STATUS.INCOMPLETE;
  const editMode = getEditMode(status);
  const isFullEdit = editMode === "full";
  const isCreate = !profile;

  const [form, setForm] = useState(
    () => initialForm || mapApiToForm(profile),
  );
  const [avatarFile, setAvatarFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("personal");

  // Danh sách tiêu chí hoàn thiện hồ sơ (để thẻ tiến độ hiện mục còn thiếu); tính lại khi form hoặc ảnh đổi.
  const checklist = useMemo(
    () => getCompletionChecklist(form, avatarFile),
    [form, avatarFile],
  );

  // Cập nhật một trường của form và xóa lỗi đang hiện của chính trường đó.
  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Xóa lỗi của trường vừa sửa
    setErrors((prev) => (prev[field] ? { ...prev, [field]: null } : prev));
  };

  /** Validate, chuyển sang tab chứa lỗi rồi cuộn tới trường lỗi đầu tiên. Trả true nếu hợp lệ. */
  const runValidation = () => {
    const errs = validate(form, status);
    setErrors(errs);
    const firstError = Object.keys(errs).find((key) => errs[key]);
    if (firstError) {
      const tab = FIELD_TAB_MAP[firstError];
      if (tab) setActiveTab(tab);
      requestAnimationFrame(() => {
        const el = document.getElementById(`field-${firstError}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus?.({ preventScroll: true });
      });
    }
    return !firstError;
  };

  // Trả nguyên form (gồm File object trong credentials) — parent chịu trách nhiệm
  // upload file mới rồi loại bỏ trước khi build payload gửi backend.
  const handleSave = async () => {
    if (!runValidation()) return;
    setSaving(true);
    try {
      await onSave?.({ form, avatarFile });
    } finally {
      setSaving(false);
    }
  };

  // Nút 'Gửi duyệt': validate đầy đủ rồi gọi onSubmitForReview (trang cha lưu hồ sơ và gọi API gửi duyệt, hồ sơ sang PENDING).
  const handleSubmitForReview = async () => {
    if (!runValidation()) return;
    setSaving(true);
    try {
      await onSubmitForReview?.({ form, avatarFile });
    } finally {
      setSaving(false);
    }
  };

  // Giữ cả 5 panel trong DOM (chỉ ẩn bằng class "hidden") để scroll-to-error
  // và trạng thái cuộn trang của từng panel không bị mất khi đổi tab.
  const panel = (id, children) => (
    <div className={activeTab === id ? "space-y-6" : "hidden"}>{children}</div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hồ sơ gia sư"
        actions={
          <div className="flex items-center gap-2 self-center">
            {!isCreate && <ProfileStatusBadge profileStatus={status} />}
            {isFullEdit && (
              <Button variant="secondary" onClick={handleSubmitForReview} disabled={saving}>
                <Send size={16} />
                {status === PROFILE_STATUS.REJECTED ? "Gửi duyệt lại" : "Gửi duyệt"}
              </Button>
            )}
            <Button onClick={handleSave} disabled={saving}>
              <Save size={16} /> Lưu hồ sơ
            </Button>
          </div>
        }
      />

      {!isCreate && (
        <ProfileStatusBanner profileStatus={status} rejectionReason={profile?.rejectionReason} />
      )}

      <ProfileCompletionCard checklist={checklist} />

      <div>
        <Tabs
          tabs={PROFILE_TABS}
          active={activeTab}
          onChange={setActiveTab}
          className="mb-5"
        />

        {panel(
          "personal",
          <>
            <PersonalSectionEdit
              form={form}
              onChange={handleChange}
              errors={errors}
              profileStatus={status}
              avatarFile={avatarFile}
              onAvatarChange={setAvatarFile}
            />
            <IntroSectionEdit form={form} onChange={handleChange} errors={errors} />
          </>,
        )}

        {panel(
          "credentials",
          <>
            <SpecialtiesSectionEdit form={form} onChange={handleChange} />
            <CredentialsSectionEdit form={form} onChange={handleChange} />
          </>,
        )}

        {panel(
          "experience",
          <>
            <ExperienceSectionEdit form={form} onChange={handleChange} />
            <EducationSectionEdit
              form={form}
              onChange={handleChange}
              errors={errors}
              profileStatus={status}
            />
          </>,
        )}

        {panel(
          "pricing",
          <>
            <PricesSectionEdit form={form} onChange={handleChange} />
            <AvailabilitySectionEdit form={form} onChange={handleChange} />
          </>,
        )}

        {panel(
          "methods",
          <>
            <TeachingModeSectionEdit form={form} onChange={handleChange} />
            <ServiceAreasSectionEdit form={form} onChange={handleChange} />
            {status === PROFILE_STATUS.ACTIVE && onToggleOpenToTeaching && (
              <OpenToTeachingToggle
                open={openToTeaching !== false}
                busy={togglingOpen}
                onToggle={onToggleOpenToTeaching}
              />
            )}
          </>,
        )}
      </div>
    </div>
  );
}
