import { useEffect, useState } from "react";
import Card from "../ui/Card";
import Badge from "../ui/Badge";
import { apiGetMyPayouts } from "../../lib/paymentApi";
import { formatVnd } from "../../lib/paymentModel";

/** Gia sư: tiền trung tâm sẽ chuyển từ học phí tháng đầu của lớp Online. Ẩn khi chưa có khoản nào. */
export default function MyPayouts() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiGetMyPayouts().then((list) => setItems(list || [])).catch((e) => setError(e.message));
  }, []);

  if (error) return <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>;
  if (items.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-slate-900 dark:text-white">Trung tâm chuyển cho bạn (lớp Online)</h2>
      <Card padded={false}>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {items.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.className}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Học phí tháng đầu {formatVnd(p.collectedAmount)}, đã trừ phí nhận lớp {Number(p.feePercentage)}%
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatVnd(p.payableAmount)}</span>
                <Badge tone={p.status === "PAID" ? "emerald" : "amber"}>
                  {p.status === "PAID" ? "Đã chuyển" : `Dự kiến ${new Date(`${p.dueDate}T00:00:00`).toLocaleDateString("vi-VN")}`}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
