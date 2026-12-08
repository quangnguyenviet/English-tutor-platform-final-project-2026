import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, FileCheck2, GraduationCap, Loader2, QrCode, RefreshCw, UserRound } from "lucide-react";
import QRCode from "qrcode";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import Card from "../ui/Card";
import { formatDateTime, formatVnd } from "../../lib/paymentModel";
import { buildWeeks, shortMoney, TUITION_WEEKS, tuitionStatus } from "../../lib/tuitionModel";

const POLL_MS = 10_000;

function OriginNode({ icon: Icon, label, value, hint }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40">
        <Icon size={18} className="text-blue-600 dark:text-blue-400" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{value}</p>
        {hint && <p className="text-[11px] text-emerald-600 dark:text-emerald-400">{hint}</p>}
      </div>
    </div>
  );
}

function FormulaTerm({ label, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
      <p className="font-mono text-sm font-medium text-slate-900 dark:text-white">{children}</p>
    </div>
  );
}

/**
 * Chi tiết học phí tháng đầu của một lớp: nguồn gốc (gia sư, đề xuất, học viên),
 * cách tính và mã QR PayOS.
 * createQr trả về mã QR; sync hỏi PayOS; reload tải lại khoản phí để biết đã nhận tiền chưa.
 */
export default function TuitionCard({ tuition, createQr, sync, reload }) {
  const [qr, setQr] = useState(null);
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const paid = tuition.status === "PAID";
  const cancelled = tuition.status === "CANCELLED";
  const status = tuitionStatus(tuition.status);
  const weeks = buildWeeks(tuition.scheduleSlots, tuition.sessionsPerWeek);

  async function showQr() {
    setLoading(true);
    setError("");
    try {
      const next = await createQr();
      setImage(next.qrCode ? await QRCode.toDataURL(next.qrCode, { margin: 2, width: 320 }) : "");
      setQr(next);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // Hỏi PayOS lỗi thì vẫn tải lại: webhook có thể đã ghi nhận rồi.
  const check = useRef(null);
  check.current = () => sync().catch(() => {}).then(reload);

  // PENDING: đã có mã, kể cả khi phụ huynh vừa quay về từ trang PayOS.
  const waiting = tuition.status === "PENDING" || (Boolean(qr) && !paid && !cancelled);
  useEffect(() => {
    if (!waiting) return undefined;
    check.current();
    const timer = window.setInterval(() => check.current(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [waiting]);

  return (
    <Card padded={false} className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-900 dark:text-white">{tuition.className}</h2>
          {tuition.classId && <p className="font-mono text-xs text-slate-500 dark:text-slate-400">Mã lớp #{tuition.classId}</p>}
        </div>
        <Badge tone={status.tone} bordered>{status.label}</Badge>
      </div>

      <div className="grid gap-4 px-5 py-4 sm:grid-cols-3">
        {tuition.tutorName && <OriginNode icon={GraduationCap} label="Gia sư" value={tuition.tutorName} />}
        {tuition.proposalVersion && (
          <OriginNode
            icon={FileCheck2}
            label={`Đề xuất lớp học #${tuition.proposalVersion}`}
            value={`${formatVnd(tuition.pricePerSession)} / buổi`}
            hint={tuition.proposalAcceptedAt ? `Đã chấp nhận ${new Date(tuition.proposalAcceptedAt).toLocaleDateString("vi-VN")}` : undefined}
          />
        )}
        <OriginNode icon={UserRound} label="Học viên" value={tuition.studentName} />
      </div>

      <section className="mx-5 rounded-xl bg-slate-100 p-4 dark:bg-slate-800/50">
        <p className="mb-3 text-xs font-medium text-slate-500 dark:text-slate-400">
          Học phí tháng đầu = {TUITION_WEEKS} tuần × {tuition.sessionsPerWeek} buổi/tuần
        </p>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {weeks.map((w) => (
            <div key={w.week} className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <p className="mb-2 text-[11px] text-slate-400 dark:text-slate-500">Tuần {w.week}</p>
              <div className="space-y-1.5">
                {w.lessons.map((lesson) => (
                  <div key={lesson} className="flex items-center justify-between gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1.5 text-xs text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/40 dark:text-blue-400">
                    <span>{lesson}</span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{shortMoney(tuition.pricePerSession)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <FormulaTerm label="Giá mỗi buổi">{formatVnd(tuition.pricePerSession)}</FormulaTerm>
          <span className="font-semibold text-slate-400">×</span>
          <FormulaTerm label="Buổi mỗi tuần">{tuition.sessionsPerWeek}</FormulaTerm>
          <span className="font-semibold text-slate-400">×</span>
          <FormulaTerm label="Số tuần">{TUITION_WEEKS}</FormulaTerm>
          <span className="font-semibold text-slate-400">=</span>
          <div className="w-full text-left sm:ml-auto sm:w-auto sm:text-right">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Tổng</p>
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white">{formatVnd(tuition.amount)}</p>
          </div>
        </div>
      </section>

      <div className="space-y-3.5 px-5 pb-5 pt-4">
        {paid && (
          <p className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={16} />
            {tuition.paidAt ? `Đã nhận tiền lúc ${formatDateTime(tuition.paidAt)}` : "Đã nhận tiền"}
          </p>
        )}

        {!paid && !cancelled && qr && (
          <div className="grid items-center gap-4 rounded-xl bg-slate-100 p-3.5 dark:bg-slate-800/50 sm:grid-cols-[160px_1fr]">
            {image && <img src={image} alt="Mã QR thanh toán PayOS" className="mx-auto h-40 w-40 rounded-xl bg-white" />}
            <div className="space-y-2">
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
                <li>Mở ứng dụng ngân hàng, chọn quét mã QR</li>
                <li>Kiểm tra số tiền {formatVnd(tuition.amount)}</li>
                <li>Xác nhận. Trang tự cập nhật khi nhận tiền</li>
              </ol>
              <p className="font-mono text-xs text-amber-700 dark:text-amber-400">Mã hết hạn lúc {formatDateTime(qr.expiresAt)}</p>
              {qr.checkoutUrl && (
                <Button as="a" href={qr.checkoutUrl} target="_blank" rel="noreferrer" variant="outline" size="sm">
                  <ExternalLink size={15} /> Mở trang thanh toán
                </Button>
              )}
            </div>
          </div>
        )}

        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {!paid && !cancelled && (
          <Button onClick={showQr} disabled={loading} className="w-full cursor-pointer justify-center active:scale-[0.98]">
            {loading ? <Loader2 size={16} className="animate-spin" /> : qr ? <RefreshCw size={16} /> : <QrCode size={16} />}
            {qr ? "Làm mới mã QR" : "Đóng học phí bằng QR"}
          </Button>
        )}
      </div>
    </Card>
  );
}
