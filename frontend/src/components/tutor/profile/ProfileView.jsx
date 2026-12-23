import { useState } from "react";
import PageHeader from "../../ui/PageHeader";
import Card from "../../ui/Card";
import Tabs from "../../ui/Tabs";
import { ProfileStatusBadge } from "./ProfileStatusBanner";
import ProfileCompletionCard from "./ProfileCompletionCard";
import { PROFILE_TABS } from "./profileTabs";
import PersonalSection from "./sections/PersonalSection";
import EducationSection from "./sections/EducationSection";
import ExperienceSection from "./sections/ExperienceSection";
import IntroSection from "./sections/IntroSection";
import ServiceAreasSection from "./sections/ServiceAreasSection";
import TeachingModeSection from "./sections/TeachingModeSection";
import SpecialtiesSection from "./sections/SpecialtiesSection";
import PricesSection from "./sections/PricesSection";
import AvailabilitySection from "./sections/AvailabilitySection";
import CredentialsSection from "./sections/CredentialsSection";
import {
  PROFILE_STATUS,
  getCompletionChecklist,
  mapApiToForm,
} from "../../../lib/tutorProfileModel";

/**
 * ProfileView — Chế độ xem hồ sơ gia sư đầy đủ (chỉ đọc), bố cục dạng tab +
 * thẻ % hoàn thiện hồ sơ. Dùng khi hồ sơ đang PENDING / INACTIVE — không
 * được sửa; các trạng thái còn lại sửa trực tiếp qua ProfileEditForm.
 *
 * @param {Object} profile - Dữ liệu hồ sơ từ backend (TutorProfileResponse)
 */
export default function ProfileView({ profile }) {
  const [activeTab, setActiveTab] = useState("personal");

  if (!profile) return null;

  const p = profile;
  const status = p.profileStatus || PROFILE_STATUS.INCOMPLETE;
  const checklist = getCompletionChecklist(mapApiToForm(p));

  // Mỗi tab là một panel; tab không được chọn chỉ bị ẩn bằng CSS (class hidden) chứ không bỏ khỏi DOM, nên dữ liệu các tab giữ nguyên khi chuyển qua lại.
  const panel = (id, children) => (
    <div className={activeTab === id ? "space-y-6" : "hidden"}>{children}</div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hồ sơ gia sư"
        actions={
          <div className="self-center">
            <ProfileStatusBadge profileStatus={status} />
          </div>
        }
      />

      {/* Thẻ % hoàn thiện hồ sơ */}
      <ProfileCompletionCard checklist={checklist} />

      {/* Tab + panel nội dung hồ sơ */}
      <Card padded={false}>
        <Tabs
          tabs={PROFILE_TABS}
          active={activeTab}
          onChange={setActiveTab}
          className="px-4"
        />
        <div className="p-5">
          {panel(
            "personal",
            <>
              <PersonalSection
                fullName={p.fullName}
                email={p.email}
                phone={p.phone}
                dateOfBirth={p.dateOfBirth}
                gender={p.gender}
                hometown={p.hometown}
                address={p.address}
                avatarUrl={p.avatarUrl}
                bio={p.bio}
              />
              <IntroSection videoUrl={p.videoUrl} />
            </>,
          )}

          {panel(
            "credentials",
            <>
              <SpecialtiesSection specialties={p.specialties} />
              <CredentialsSection credentials={p.credentials} />
            </>,
          )}

          {panel(
            "experience",
            <>
              <ExperienceSection experiences={p.experiences} />
              <EducationSection
                university={p.university}
                major={p.major}
                educationStatus={p.educationStatus}
              />
            </>,
          )}

          {panel(
            "pricing",
            <>
              <PricesSection prices={p.prices} />
              <AvailabilitySection availabilities={p.availabilities} />
            </>,
          )}

          {panel(
            "methods",
            <>
              <TeachingModeSection prices={p.prices} />
              <ServiceAreasSection serviceAreas={p.serviceAreas} />
            </>,
          )}
        </div>
      </Card>
    </div>
  );
}
