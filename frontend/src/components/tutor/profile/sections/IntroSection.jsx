import { Video } from "lucide-react";
import Card from "../../../ui/Card";
import { SectionCard, TextField } from "./EditFields";

/**
 * IntroSection — Video giới thiệu (chế độ xem).
 * Giới thiệu bản thân (bio) hiển thị trong PersonalSection cùng thông tin cơ bản.
 * @param {Object} data
 */
export default function IntroSection({ videoUrl }) {
  return (
    <Card>
      <div className="flex items-center gap-2 mb-3">
        <Video className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="font-semibold text-slate-900 dark:text-white">
          Video giới thiệu
        </h3>
      </div>

      {videoUrl ? (
        <a
          href={videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          <Video size={16} className="shrink-0" /> Xem video
        </a>
      ) : (
        <p className="text-sm text-slate-400 dark:text-slate-500 italic">
          Chưa có video giới thiệu.
        </p>
      )}
    </Card>
  );
}

/**
 * IntroSectionEdit — Video giới thiệu (chế độ sửa).
 * Giới thiệu bản thân (bio) được sửa trong PersonalSectionEdit cùng thông tin cơ bản.
 */
export function IntroSectionEdit({ form, onChange, errors = {} }) {
  return (
    <SectionCard
      icon={Video}
      iconClass="text-blue-600 dark:text-blue-400"
      title="Video giới thiệu"
      hint="Một video ngắn 60–90 giây giúp học viên tin tưởng bạn hơn rất nhiều."
    >
      <TextField
        fieldId="videoUrl"
        type="url"
        label="Link video (YouTube / Drive)"
        maxLength={500}
        error={errors.videoUrl}
        value={form.videoUrl}
        onChange={(e) => onChange("videoUrl", e.target.value)}
        placeholder="https://youtube.com/watch?v=..."
        hint="Đặt chế độ công khai hoặc “ai có link đều xem được”."
      />
    </SectionCard>
  );
}
