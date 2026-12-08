import { useOutletContext } from "react-router-dom";
import ManageTeachingLogs from "./ManageTeachingLogs";

/**
 * Route wrapper tab "Nhật ký dạy học": truyền outlet context
 * (token, classId, detail) từ TutorClassWorkspace vào ManageTeachingLogs.
 */
export default function ManageTeachingLogsRoute() {
  const { token, classId, detail } = useOutletContext();

  return <ManageTeachingLogs token={token} classId={classId} classDetail={detail} />;
}
