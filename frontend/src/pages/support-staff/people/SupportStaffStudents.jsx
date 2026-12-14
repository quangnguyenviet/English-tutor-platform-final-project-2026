import { useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import Button from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/ToastProvider";
import { apiGetStaffStudents } from "../../../lib/staffStudentApi";
import StudentPanel from "./StudentPanel";
import { STUDENT_STATUS, exportCsv } from "./utils";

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

/** Trang "Quản lý học sinh" của nhân viên hỗ trợ (UC-REC-11). */
export default function SupportStaffStudents() {
  const { token } = useAuth();
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const studentFilters = useRef({});

  const handleExport = async () => {
    setExporting(true);
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      const n = await exportCsv({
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

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Quản lý học sinh</h1>
        <Button variant="outline" className="cursor-pointer bg-white dark:bg-slate-900" onClick={handleExport} disabled={exporting}>
          {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          Xuất Excel
        </Button>
      </div>

      <StudentPanel token={token} filtersRef={studentFilters} />
    </div>
  );
}
