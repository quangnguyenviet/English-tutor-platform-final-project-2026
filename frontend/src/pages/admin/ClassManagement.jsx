import { Navigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import StaffClassList from "./StaffClassList";
import TrialReportTasks from "../operations/TrialReportTasks";

/**
 * Menu "Quản lý lớp học" (quản lý `classes`) với 3 menu con (điều hướng ở sidebar):
 * - /class-management/trial  — Lớp đang dạy thử (danh sách lớp).
 * - /class-management/active — Lớp học chính thức (danh sách lớp).
 * - /class-management/failed — Dạy thử thất bại cần xử lý (hàng đợi report V32).
 */
const SECTIONS = {
  trial: {
    title: "Lớp đang dạy thử",
    description: "Các lớp đang trong giai đoạn dạy thử cùng ca dạy thử và tình trạng báo cáo.",
    mode: "TRIAL",
  },
  active: {
    title: "Lớp học chính thức",
    description: "Các lớp đã kích hoạt chính thức cùng lịch học hàng tuần.",
    mode: "ACTIVE",
  },
  failed: {
    title: "Dạy thử thất bại cần xử lý",
    description: "Theo dõi và xử lý các báo cáo dạy thử không thành công.",
  },
};

export default function ClassManagement() {
  const { tab } = useParams();
  const section = SECTIONS[tab];
  if (!section) return <Navigate to="../failed" replace relative="path" />;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Quản lý lớp học" title={section.title} description={section.description} />

      {section.mode ? <StaffClassList key={section.mode} mode={section.mode} /> : <TrialReportTasks embedded />}
    </div>
  );
}
