import { CheckCircle2, FileCheck2, GraduationCap, Loader2, RefreshCw, UserRound } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import Card from "../ui/Card";
import BankTransferInfo from "./BankTransferInfo";
import { useTuitionQr } from "./useTuitionQr";
import { formatDateTime, formatVnd } from "../../lib/paymentModel";
import { buildWeeks, shortMoney, TUITION_WEEKS, tuitionStatus } from "../../lib/tuitionModel";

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
  const paid = tuition.status === "PAID";
  const cancelled = tuition.status === "CANCELLED";
  const status = tuitionStatus(tuition.status);
  const weeks = buildWeeks(tuition.scheduleSlots, tuition.sessionsPerWeek);

  const payable = !paid && !cancelled && tuition.amount != null;
  const { qr, loading, error, refresh } = useTuitionQr({ enabled: payable, amount: tuition.amount, createQr, sync, reload });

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

        {payable && qr && <BankTransferInfo qr={qr} />}
        {payable && !qr && loading && <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />}

        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {payable && (
          <Button onClick={refresh} disabled={loading} variant="outline" className="w-full cursor-pointer justify-center active:scale-[0.98]">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Làm mới mã QR
          </Button>
        )}
      </div>
    </Card>
  );
}
