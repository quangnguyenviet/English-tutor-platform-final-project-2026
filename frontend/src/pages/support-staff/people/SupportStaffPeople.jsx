import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, GraduationCap, Loader2, Users } from "lucide-react";
import clsx from "clsx";
import { useAuth } from "../../../context/AuthContext";
import Button from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/ToastProvider";
import { apiGetTutorCounts, apiGetTutors } from "../../../lib/tutorApi";
import { apiGetStaffStudents } from "../../../lib/staffStudentApi";
import TutorPanel from "./TutorPanel";
import StudentPanel from "./StudentPanel";

import { EDUCATION_LABEL, STUDENT_STATUS, TUTOR_STATUS, exportCsv } from "./utils";

const TUTOR_COLUMNS = [
  { label: "Mã", value: (t) => `GS-${t.tutorId}` },
  { label: "Họ tên", value: (t) => t.fullName },
  { label: "Số điện thoại", value: (t) => t.phone },
  { label: "Email", value: (t) => t.email },
  { label: "Trường", value: (t) => t.university },
  { label: "Học vấn", value: (t) => EDUCATION_LABEL[t.educationStatus] || t.educationStatus },
  { label: "Kinh nghiệm (năm)", value: (t) => t.experienceYears },
  { label: "Chuyên môn", value: (t) => (t.specialties || []).join("; ") },
  { label: "Lớp đang dạy", value: (t) => t.activeClassCount },
  { label: "Trạng thái", value: (t) => TUTOR_STATUS[t.profileStatus]?.label || t.profileStatus },
];

const STUDENT_COLUMNS = [
  { label: "Mã", value: (s) => `HS-${s.id}` },
  { label: "Họ tên", value: (s) => s.fullName },
  { label: "Lớp", value: (s) => s.grade },
  { label: "Trường", value: (s) => s.school },
  { label: "Mục tiêu", value: (s) => s.learningGoal },
  { label: "Phụ huynh", value: (s) => s.parentName },
  { label: "SĐT phụ huynh", value: (s) => s.parentPhone },
  { label: "Khu vực", value: (s) => [s.district, s.province].filter(Boolean).join(", ") },
  { label: "Gia sư phụ trách", value: (s) => s.tutorNames },
  { label: "Trạng thái", value: (s) => STUDENT_STATUS[s.status]?.label || s.status },
];

/** Trang "Quản lý gia sư & học sinh" của nhân viên hỗ trợ (UC-REC-08, UC-REC-09, UC-REC-11). */
export default function SupportStaffPeople() {
  const { token } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const view = params.get("tab") === "student" ? "student" : "tutor";
  const [counts, setCounts] = useState(null);
  const [exporting, setExporting] = useState(false);
  const tutorFilters = useRef({});
  const studentFilters = useRef({});

  const refreshCounts = useCallback(async () => {
    try {
      setCounts(await apiGetTutorCounts(token));
    } catch {
      // Số lượng chỉ để hiển thị, lỗi thì bỏ qua.
    }
  }, [token]);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  const switchTab = (next) => setParams(next === "tutor" ? {} : { tab: next }, { replace: true });

  const handleExport = async () => {
    setExporting(true);
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      const n =
        view === "tutor"
          ? await exportCsv({
              fetchPage: (page, size) => apiGetTutors({ ...tutorFilters.current, page, size }, token),
              columns: TUTOR_COLUMNS,
              filename: `gia-su-${stamp}.csv`,
            })
          : await exportCsv({
              fetchPage: (page, size) => apiGetStaffStudents({ ...studentFilters.current, page, size }, token),
              columns: STUDENT_COLUMNS,
              filename: `hoc-sinh-${stamp}.csv`,
            });
      toast.success(`Đã xuất ${n} dòng`);
    } catch (e) {
      toast.error(e.message || "Xuất file thất bại");
    } finally {
      setExporting(false);
    }
  };

  const tabs = [
    { key: "tutor", label: "Gia sư", icon: GraduationCap, total: counts?.SUBMITTED, dot: (counts?.PENDING || 0) > 0 },
    { key: "student", label: "Học sinh", icon: Users },
  ];

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {view === "tutor" ? "Quản lý gia sư" : "Quản lý học sinh"}
        </h1>
        <Button variant="outline" className="cursor-pointer bg-white dark:bg-slate-900" onClick={handleExport} disabled={exporting}>
          {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          Xuất Excel
        </Button>
      </div>

      <div role="tablist" className="inline-flex gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {tabs.map(({ key, label, icon: Icon, total, dot }) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchTab(key)}
              className={clsx(
                "flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition active:scale-[0.98]",
                active ? "bg-blue-600 text-white" : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              )}
            >
              <Icon size={16} />
              {label}
              {total != null && (
                <span className={clsx("rounded-full px-1.5 font-mono text-xs", active ? "bg-white/20" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300")}>
                  {total}
                </span>
              )}
              {dot && <span title="Có hồ sơ chờ duyệt" className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
            </button>
          );
        })}
      </div>

      {view === "tutor" ? (
        <TutorPanel token={token} counts={counts} refreshCounts={refreshCounts} filtersRef={tutorFilters} />
      ) : (
        <StudentPanel token={token} filtersRef={studentFilters} />
      )}
    </div>
  );
}
