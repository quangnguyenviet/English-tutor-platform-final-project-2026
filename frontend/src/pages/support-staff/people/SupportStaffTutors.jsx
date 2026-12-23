import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import Button from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/ToastProvider";
import { apiGetTutorCounts, apiGetTutors } from "../../../lib/tutorApi";
import TutorPanel from "./TutorPanel";
import { EDUCATION_LABEL, TUTOR_STATUS, exportCsv } from "./utils";

// Các cột của tệp CSV khi bấm 'Xuất Excel': mỗi phần tử gồm tiêu đề cột và hàm lấy giá trị từ một gia sư.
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

/** Trang "Quản lý gia sư" của nhân viên hỗ trợ (UC-REC-08, UC-REC-09). */
export default function SupportStaffTutors() {
  const { token } = useAuth();
  const toast = useToast();
  const [counts, setCounts] = useState(null);
  const [exporting, setExporting] = useState(false);
  // Lưu bộ lọc hiện tại do TutorPanel báo lên (ref để không gây vẽ lại) và dùng khi xuất CSV để file đúng với danh sách đang xem.
  const tutorFilters = useRef({});

  // Lấy số hồ sơ theo trạng thái (GET /tutors/counts) cho các tab; lỗi thì bỏ qua vì chỉ là số hiển thị.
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

  // Xuất CSV: lấy lần lượt từng trang kết quả theo bộ lọc hiện tại cho tới khi hết rồi tạo tệp tải về (tên gia-su-YYYY-MM-DD.csv).
  const handleExport = async () => {
    setExporting(true);
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      const n = await exportCsv({
        fetchPage: (page, size) => apiGetTutors({ ...tutorFilters.current, page, size }, token),
        columns: TUTOR_COLUMNS,
        filename: `gia-su-${stamp}.csv`,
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
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Quản lý gia sư</h1>
        <Button variant="outline" className="cursor-pointer bg-white dark:bg-slate-900" onClick={handleExport} disabled={exporting}>
          {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          Xuất Excel
        </Button>
      </div>

      <TutorPanel token={token} counts={counts} refreshCounts={refreshCounts} filtersRef={tutorFilters} />
    </div>
  );
}
