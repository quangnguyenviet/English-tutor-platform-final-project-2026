import { Check, Undo2 } from "lucide-react";
import Drawer from "../../../components/ui/Drawer";
import Button from "../../../components/ui/Button";
import TrialReportReview from "../../../components/payment/TrialReportReview";
import { InfoList, SectionTitle, StatusBadge } from "../../support-staff/people/shared";
import ClassProgress from "./ClassProgress";
import { fmtMoney, modeLabel, scheduleLines, statusMeta, trialSlot } from "./classMeta";

function Box({ title, children }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
        {children}
      </div>
    </section>
  );
}

const withPhone = (name, phone) => [name, phone].filter(Boolean).join(" · ");

/**
 * Ngăn chi tiết một lớp. Lớp báo dạy thử thành công xử lý ngay trong ngăn (duyệt học phí / hủy báo cáo /
 * chuyển chính thức); lớp báo thất bại xử lý qua `onFailAction("confirm" | "reject")`.
 */
export default function ClassDrawer({ item, token, onClose, onChanged, onFailAction }) {
  const c = item;
  const failedOpen = c?.status === "TRIAL_FAIL" && c.openTaskId;
  const reviewSuccess = c && c.status === "TRIAL" && c.trialReportOutcome === "SUCCESS" && c.tuitionStatus;

  const keyBox = !c ? null
    : c.status === "CANCELLED" ? c.cancelReason && <Box title="Lý do hủy">{c.cancelReason}</Box>
    : c.trialReportOutcome === "FAILED" ? <Box title="Lý do dạy thử thất bại">{c.trialReportNote || "Gia sư không ghi lý do."}</Box>
    : null;

  const schedule = c ? scheduleLines(c) : [];

  return (
    <Drawer
      open={!!c}
      onClose={onClose}
      title={c?.className || ""}
      subtitle={c && `#${c.classId} · ${c.studentName || ""}`}
      header={c && <StatusBadge meta={statusMeta(c)} />}
      footer={
        <>
          <Button variant="ghost" className="cursor-pointer" onClick={onClose}>Đóng</Button>
          <span className="flex-1" />
          {failedOpen && (
            <>
              <Button variant="outline" className="cursor-pointer" onClick={() => onFailAction("reject")}>
                <Undo2 size={15} /> Yêu cầu báo lại
              </Button>
              <Button className="cursor-pointer" onClick={() => onFailAction("confirm")}>
                <Check size={15} /> Xác nhận
              </Button>
            </>
          )}
        </>
      }
    >
      {c && (
        <div className="space-y-5">
          <section>
            <SectionTitle>Tiến trình</SectionTitle>
            <ClassProgress item={c} />
          </section>

          {keyBox}

          {reviewSuccess && (
            <section>
              <SectionTitle>Xác nhận & học phí</SectionTitle>
              <TrialReportReview item={c} token={token} onDone={onChanged} />
            </section>
          )}

          <section>
            <SectionTitle>Thông tin lớp</SectionTitle>
            <InfoList
              rows={[
                ["Học viên", withPhone(c.studentName, c.studentPhone)],
                ...(c.parentName ? [["Phụ huynh", withPhone(c.parentName, c.parentPhone)]] : []),
                ["Gia sư", withPhone(c.tutorName, c.tutorPhone)],
                ...(c.trialDate ? [["Ca dạy thử", trialSlot(c)]] : []),
                ...(schedule.length
                  ? [["Lịch học", <span className="block font-mono">{schedule.map((s) => <span key={s} className="block">{s}</span>)}</span>]]
                  : []),
                ["Hình thức", modeLabel(c.teachingMode)],
                ...(c.address ? [["Địa chỉ", c.address]] : []),
                ["Học phí", fmtMoney(c.pricePerSession)],
              ]}
            />
          </section>
        </div>
      )}
    </Drawer>
  );
}
