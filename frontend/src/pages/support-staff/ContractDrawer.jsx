import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Loader2, MessageCircle } from "lucide-react";
import Drawer from "../../components/ui/Drawer";
import ContractCard from "../../components/messaging/ContractCard";
import { apiStaffGetContractDetail } from "../../lib/messagingApi";

/** Ngăn chi tiết một hợp đồng cho nhân viên hỗ trợ/admin, chỉ xem — ký/từ chối vẫn thực hiện trong cuộc trò chuyện. */
export default function ContractDrawer({ contract, token, onClose }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!contract) {
      setDetail(null);
      setError("");
      return;
    }
    let active = true;
    setDetail(null);
    setError("");
    apiStaffGetContractDetail(contract.id, token)
      .then((data) => active && setDetail(data))
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [contract, token]);

  return (
    <Drawer
      open={!!contract}
      onClose={onClose}
      title={contract ? `Hợp đồng #${contract.version}` : ""}
      subtitle={contract && contract.studentName}
      footer={contract && (
        <Link to={`/support-staff/chat/${contract.roomId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
          <MessageCircle size={14} /> Mở cuộc trò chuyện
        </Link>
      )}
    >
      {contract && !detail && !error && (
        <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Đang tải...</div>
      )}
      {error && (
        <div className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
          <AlertTriangle size={16} /> {error}
        </div>
      )}
      {contract && detail && (
        <ContractCard wide contract={detail} viewer="STAFF" tutorName={contract.tutorName} parentName={contract.parentName} />
      )}
    </Drawer>
  );
}
