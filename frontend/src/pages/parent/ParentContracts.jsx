import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, MessageCircle } from "lucide-react";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import ContractCard from "../../components/messaging/ContractCard";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import { apiAcceptContract, apiGetMyContracts, apiRejectContract } from "../../lib/messagingApi";

const TABS = [
  { key: "all", label: "Tất cả", match: () => true },
  { key: "pending", label: "Chờ xác nhận", match: (s) => s === "PENDING" },
  { key: "accepted", label: "Đã xác nhận", match: (s) => s === "ACCEPTED" },
  { key: "cancelled", label: "Đã hủy", match: (s) => s === "REJECTED" || s === "CANCELLED" },
  { key: "expired", label: "Hết hiệu lực", match: (s) => s === "EXPIRED" },
];

const noop = () => {};

/** Trang "Hợp đồng của tôi": toàn bộ hợp đồng gia sư gửi, ký/từ chối ngay tại đây, không cần vào từng cuộc trò chuyện. */
export default function ParentContracts() {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      setItems(await apiGetMyContracts(authToken));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => Object.fromEntries(
    TABS.map((t) => [t.key, items.filter((p) => t.match(p.status)).length]),
  ), [items]);

  const filtered = useMemo(() => {
    const tabDef = TABS.find((t) => t.key === tab);
    return items.filter((p) => tabDef.match(p.status));
  }, [items, tab]);

  async function handleAccept(contract) {
    try {
      const result = await apiAcceptContract(contract.id, authToken);
      toast.success(result.finalized
        ? "Đã tạo lớp dạy thử. Gia sư sẽ liên hệ để thực hiện buổi dạy thử."
        : "Đã ký hợp đồng, đang chờ gia sư xác nhận để tạo lớp dạy thử.");
      await load();
    } catch (e) {
      await load();
      setError(e.message);
      throw e;
    }
  }

  async function handleReject(contract, reason) {
    await apiRejectContract(contract.id, reason || null, authToken);
    await load();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Phụ huynh"
        title="Hợp đồng của tôi"
        description="Toàn bộ hợp đồng lớp học gia sư đã gửi, ở mọi cuộc trò chuyện. Ký hoặc từ chối ngay tại đây."
      />

      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {!loading && items.length > 0 && (
        <Card padded={false} className="flex items-center gap-1.5 overflow-x-auto !rounded-2xl !border-border !bg-card p-3">
          {TABS.map((t) => (
            <button key={t.key} type="button" onClick={() => setTab(t.key)}
              className={"flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-all " + (tab === t.key
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"
                : "font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800")}>
              <span>{t.label}</span>
              <span className={"rounded-full px-2 py-0.5 text-xs " + (tab === t.key ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300")}>
                {counts[t.key]}
              </span>
            </button>
          ))}
        </Card>
      )}

      {loading && <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Đang tải...</div>}

      {!loading && items.length === 0 && (
        <Card className="text-center text-sm text-slate-500 dark:text-slate-400">Bạn chưa có hợp đồng nào. Hợp đồng gia sư gửi trong các cuộc trò chuyện sẽ hiện ở đây.</Card>
      )}

      {!loading && items.length > 0 && filtered.length === 0 && (
        <Card className="text-center text-sm text-slate-500 dark:text-slate-400">Không có hợp đồng nào ở trạng thái này.</Card>
      )}

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((p) => (
            <div key={p.id} className="space-y-2">
              <ContractCard wide contract={p} viewer="PARENT" token={authToken} parentName={session?.name}
                onAccept={handleAccept} onReject={handleReject} onWithdraw={noop} />
              <Link to={`/parent/messages/${p.roomId}`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
                <MessageCircle size={14} /> Mở cuộc trò chuyện
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
