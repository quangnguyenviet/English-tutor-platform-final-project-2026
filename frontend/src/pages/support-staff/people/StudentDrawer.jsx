import { useEffect, useState } from "react";
import { Loader2, Pause, Play } from "lucide-react";
import Drawer from "../../../components/ui/Drawer";
import Avatar from "../../../components/ui/Avatar";
import Button from "../../../components/ui/Button";
import { apiGetStaffStudentDetail } from "../../../lib/staffStudentApi";
import { ClassList } from "./TutorDrawer";
import { InfoList, SectionTitle, StatusBadge } from "./shared";
import { STUDENT_STATUS, initialsOf } from "./utils";

const TABS = [
  { key: "info", label: "Thông tin" },
  { key: "classes", label: "Lớp học" },
];

/** Ngăn chi tiết học sinh. `student` là dòng trong danh sách (null = đóng). */
export default function StudentDrawer({ student, token, busy, onClose, onToggle }) {
  const [tab, setTab] = useState("info");
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState("");
  const studentId = student?.id;

  useEffect(() => {
    if (!studentId) return undefined;
    let alive = true;
    setTab("info");
    setClasses(null);
    setError("");
    apiGetStaffStudentDetail(studentId, token)
      .then((d) => alive && setClasses(d.classes || []))
      .catch((e) => alive && setError(e.message || "Không thể tải lớp học"));
    return () => {
      alive = false;
    };
  }, [studentId, token]);

  const s = student;
  const area = s ? [s.district, s.province].filter(Boolean).join(", ") : "";

  return (
    <Drawer
      open={!!s}
      onClose={onClose}
      title={s?.fullName || ""}
      subtitle={s && [s.grade, s.parentPhone].filter(Boolean).join(" · ")}
      avatar={<Avatar initials={initialsOf(s?.fullName)} size="lg" />}
      header={<StatusBadge meta={STUDENT_STATUS[s?.status]} />}
      tabs={TABS}
      activeTab={tab}
      onTabChange={setTab}
      footer={
        s &&
        (s.status === "ACTIVE" ? (
          <Button variant="outline" className="cursor-pointer" disabled={busy} onClick={() => onToggle(s)}>
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Pause size={15} />}
            Ngưng hoạt động
          </Button>
        ) : (
          <Button className="cursor-pointer" disabled={busy} onClick={() => onToggle(s)}>
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
            Kích hoạt lại
          </Button>
        ))
      }
    >
      {s && tab === "info" && (
        <>
          <section>
            <SectionTitle>Học sinh</SectionTitle>
            <InfoList
              rows={[
                ["Mã học sinh", `HS-${s.id}`, true],
                ["Lớp", s.grade],
                ["Trường", s.school],
                ["Mục tiêu", s.learningGoal],
              ]}
            />
          </section>
          <section>
            <SectionTitle>Phụ huynh</SectionTitle>
            <InfoList
              rows={[
                ["Họ tên", s.parentName],
                ["Số điện thoại", s.parentPhone, true],
                ["Khu vực", area],
              ]}
            />
          </section>
          <section>
            <SectionTitle>Gia sư phụ trách</SectionTitle>
            {s.tutorNames ? (
              <p className="text-sm font-medium text-slate-900 dark:text-white">{s.tutorNames}</p>
            ) : (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                Chưa có gia sư — lớp được ghép ở trang Lớp cần gia sư.
              </p>
            )}
          </section>
        </>
      )}
      {s && tab === "classes" && (
        <>
          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          {!error && !classes && <div className="h-16 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}
          <ClassList classes={classes} personKey="tutorName" personLabel="Gia sư" emptyText="Học sinh chưa được ghép lớp." />
        </>
      )}
    </Drawer>
  );
}
