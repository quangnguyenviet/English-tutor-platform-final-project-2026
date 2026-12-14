import { Navigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import StaffClassList from "./StaffClassList";
import { SECTIONS } from "./classes/classMeta";

/**
 * Menu "Quản lý lớp học" với 3 menu con (điều hướng ở sidebar):
 * - /class-management/trial     — Lớp đang dạy thử (chưa báo cáo, báo cáo muộn, chờ xác nhận, chờ đóng học phí).
 * - /class-management/active    — Lớp học chính thức.
 * - /class-management/cancelled — Lớp đã hủy (khi dạy thử hoặc khi đang học).
 * Link cũ /class-management/failed chuyển về "trial": báo cáo thất bại giờ nằm trong trạng thái "Chờ xác nhận".
 */
export default function ClassManagement() {
  const { tab } = useParams();
  const section = SECTIONS[tab];
  if (!section) return <Navigate to="../trial" replace relative="path" />;

  return (
    <div className="space-y-6">
      <PageHeader title={section.title} className="mb-0" />
      <StaffClassList key={tab} section={tab} />
    </div>
  );
}
