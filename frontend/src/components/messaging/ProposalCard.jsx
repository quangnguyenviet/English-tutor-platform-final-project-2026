import { useEffect, useState } from "react";
import { AlertTriangle, CalendarDays, Check, ChevronDown, Clock, FileSignature, KeyRound, Loader2, Undo2, X } from "lucide-react";
import clsx from "clsx";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import {
  CLASS_MODE_LABEL,
  CLASS_TYPE_LABEL,
  DAY_LABEL,
  PROPOSAL_STATUS,
  apiGetStudentAccount,
  formatSessionDate,
  formatTime,
  formatVnd,
} from "../../lib/messagingApi";

/**
 * Thẻ hợp đồng lớp học trong khung chat, trình bày theo phong cách văn bản hợp đồng (các điều khoản đánh số).
 * Dòng "Học sinh" nổi bật vì là điểm xác thực của phụ huynh trước khi bấm Ký hợp đồng.
 */
function PartyStatus({ label, name, self, confirmed, ended }) {
  return (
    <div className={clsx(
      "min-w-0 rounded-xl border p-2.5",
      confirmed
        ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/40 dark:bg-emerald-950/20"
        : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40"
    )}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 truncate text-sm font-medium text-slate-900 dark:text-white">
        {name}{self && <span className="font-normal text-slate-500 dark:text-slate-400"> (Bạn)</span>}
      </p>
      <p className={clsx(
        "mt-1 flex items-center gap-1 text-xs font-medium",
        confirmed ? "text-emerald-700 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400"
      )}>
        {confirmed ? <Check size={12} /> : ended ? <X size={12} /> : <Clock size={12} />}{" "}
        {confirmed ? "Đã xác nhận" : ended ? "Chưa xác nhận" : "Đang chờ"}
      </p>
    </div>
  );
}

export default function ProposalCard({ proposal, viewer, token, tutorName, parentName, onAccept, onReject, onWithdraw, onTutorConfirm, onTutorDecline, defaultOpen = false, wide = false, preview = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const [account, setAccount] = useState(null);
  const [accountError, setAccountError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(null); // "reject" | "withdraw" | "decline"
  const [reason, setReason] = useState("");
  const status = preview ? { label: "Bản xem trước", tone: "neutral" } : (PROPOSAL_STATUS[proposal.status] || { label: proposal.status, tone: "neutral" });
  const student = proposal.student;
  const pending = proposal.status === "PENDING";
  // Hợp đồng đang chờ ký chỉ hiện buổi thử dự kiến khi buổi đó chưa diễn ra; quá giờ thì sẽ được tính lại lúc ký.
  const trialTime = `${formatSessionDate(proposal.trialDate)}, ${formatTime(proposal.trialTimeFrom)} – ${formatTime(proposal.trialTimeTo)}`;
  const upcoming = new Date(`${proposal.trialDate}T${formatTime(proposal.trialTimeFrom)}:00+07:00`) > new Date();
  let trialLabel = "Buổi đầu tiên trong lịch học";
  if (proposal.status === "ACCEPTED") trialLabel = trialTime;
  else if (pending && upcoming) trialLabel = `Dự kiến ${trialTime}`;

  // Mở chi tiết (kể cả mở sẵn trong hộp thoại): phụ huynh xem được tài khoản học sinh khi hợp đồng đã được ký.
  useEffect(() => {
    if (preview || !open || viewer !== "PARENT" || proposal.status !== "ACCEPTED" || account) return;
    let active = true;
    apiGetStudentAccount(proposal.id, token)
      .then((data) => active && setAccount(data))
      .catch((e) => active && setAccountError(e.message));
    return () => { active = false; };
  }, [preview, open, viewer, proposal.status, proposal.id, token, account]);

  const toggleDetails = () => setOpen((value) => !value);

  const feePercentPretty = proposal.feePercentage != null ? Number(proposal.feePercentage) : null;
  const feePercentText = feePercentPretty != null ? `${feePercentPretty}%` : "theo tỷ lệ phí hiện hành của trung tâm";
  const clauses = [
    {
      title: "Thông tin học sinh",
      body: (
        <>
          <p>Khối lớp: {student.grade || "Chưa cung cấp"}</p>
          <p className="mt-0.5">Mục tiêu học tập: {student.learningGoal || "Chưa cung cấp"}</p>
        </>
      ),
    },
    {
      title: "Học phí & loại lớp",
      body: (
        <p>
          <span className="font-mono text-base font-semibold text-slate-900 dark:text-white">{formatVnd(proposal.pricePerSession)}</span> mỗi buổi · {CLASS_TYPE_LABEL[proposal.classType]}
        </p>
      ),
    },
    {
      title: proposal.classMode === "ONLINE" ? "Phí dịch vụ trung tâm (lớp online)" : "Phí dịch vụ trung tâm (lớp tại nhà)",
      body: proposal.classMode === "ONLINE" ? (
        <div className="space-y-1.5">
          <p>
            Tháng đầu tiên, trung tâm đứng ra thu học phí; gia sư không tự nhận học phí từ phụ huynh trong tháng này.
          </p>
          <p>Dạy xong buổi đầu, gia sư có trách nhiệm báo lại cho trung tâm để trung tâm liên hệ thu học phí 1 tháng.</p>
          <p className="text-amber-700 dark:text-amber-400">
            Lưu ý: nếu gia sư không báo lại sau buổi đầu, gia sư chịu toàn bộ rủi ro nếu sau đó phụ huynh không thanh toán.
          </p>
          <p>
            Khi dạy đủ số buổi của 1 tháng (số buổi/tuần × 4 tuần), gia sư liên hệ trung tâm để nhận lương, đã trừ <span className="font-semibold text-slate-900 dark:text-white">{feePercentText}</span> phí dịch vụ.
          </p>
        </div>
      ) : (
        <p>
          Phụ huynh thanh toán học phí trực tiếp cho gia sư; gia sư đóng lại <span className="font-semibold text-slate-900 dark:text-white">{feePercentText}</span> học phí mỗi buổi dạy cho trung tâm làm phí dịch vụ.
        </p>
      ),
    },
    {
      title: "Lịch học cố định",
      body: (
        <div className="flex flex-wrap gap-1.5">
          {proposal.scheduleSlots.map((slot) => (
            <span key={slot.dayOfWeek} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 dark:bg-slate-800/50">
              <Badge tone="blue">{DAY_LABEL[slot.dayOfWeek]}</Badge>
              <span className="font-mono text-sm text-slate-700 dark:text-slate-200">
                {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
              </span>
            </span>
          ))}
        </div>
      ),
    },
    {
      title: "Buổi học thử & ngày bắt đầu",
      body: (
        <>
          <p>Bắt đầu học từ {formatSessionDate(proposal.startDate)}</p>
          <p className="mt-0.5 flex items-center gap-1.5">
            <CalendarDays size={14} className="shrink-0 text-slate-400" /> Buổi học thử: {trialLabel}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Buổi học thử miễn phí nếu học sinh không hiểu bài và không học tiếp. Nếu học sinh đồng ý học tiếp, buổi này vẫn được tính lương như bình thường.
          </p>
        </>
      ),
    },
    {
      title: "Hình thức dạy",
      body: (
        <>
          <p>{CLASS_MODE_LABEL[proposal.classMode]}</p>
          {proposal.classMode === "AT_HOME" && proposal.learningAddress && (
            <p className="mt-0.5">{viewer === "TUTOR" ? "Khu vực học" : "Địa chỉ học"}: {proposal.learningAddress}</p>
          )}
        </>
      ),
    },
    viewer === "TUTOR" && proposal.status === "ACCEPTED" && proposal.parentPhone && {
      title: "Liên hệ phụ huynh",
      body: <p className="font-mono font-medium text-emerald-700 dark:text-emerald-400">{proposal.parentPhone}</p>,
    },
    proposal.note && {
      title: "Ghi chú",
      body: <p>{proposal.note}</p>,
    },
  ].filter(Boolean);

  async function run(action, ...args) {
    setBusy(true);
    try {
      await action(...args);
      setMode(null);
      setReason("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={"w-full rounded-2xl border-2 border-dashed border-blue-200 bg-white p-4 shadow-sm dark:border-blue-800/50 dark:bg-slate-900 " + (wide ? "max-w-none" : "max-w-md")}>
      <div className="flex items-start justify-between gap-3 border-b border-dashed border-slate-200 pb-3 dark:border-slate-700">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            <FileSignature size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
              {preview ? "Hợp đồng lớp học" : `Hợp đồng lớp học · Số HĐ-${proposal.version}`}
            </p>
            <p className="mt-0.5 text-base font-semibold text-slate-900 dark:text-white">
              Học sinh: {student.name}
              {student.grade ? <span className="font-normal text-slate-500 dark:text-slate-400"> ({student.grade})</span> : null}
            </p>
            {student.isNew && <p className="text-xs text-slate-500 dark:text-slate-400">Học sinh mới, hồ sơ sẽ được tạo khi hợp đồng được ký</p>}
          </div>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      {!preview && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <PartyStatus label="Bên A · Gia sư" name={tutorName || "Gia sư"} self={viewer === "TUTOR"} confirmed={proposal.tutorConfirmed} ended={!pending} />
          <PartyStatus label="Bên B · Phụ huynh" name={parentName || "Phụ huynh"} self={viewer === "PARENT"} confirmed={proposal.parentConfirmed} ended={!pending} />
        </div>
      )}

      <div className="mt-3 space-y-3 text-sm">
        {clauses.map((clause, index) => (
          <div key={clause.title} className="flex gap-2.5">
            <span className="shrink-0 font-semibold text-slate-900 dark:text-white">{index + 1}.</span>
            <div className="min-w-0 flex-1 text-slate-700 dark:text-slate-200">
              <p className="font-medium text-slate-900 dark:text-white">{clause.title}</p>
              <div className="mt-0.5">{clause.body}</div>
            </div>
          </div>
        ))}
      </div>

      {!preview && (
      <button type="button" onClick={toggleDetails} aria-expanded={open}
        className="mt-3 flex cursor-pointer items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
        {open ? "Ẩn chi tiết hợp đồng" : "Xem chi tiết hợp đồng"} <ChevronDown size={14} className={open ? "rotate-180" : ""} />
      </button>
      )}
      {!preview && open && (
        <div className="mt-2 space-y-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
          <dl className="space-y-1.5">
            {[["Người lập hợp đồng", proposal.authoredByStaff ? (proposal.staffName || "Nhân viên hỗ trợ") : (tutorName || "Gia sư")],
              ["Lập hợp đồng lúc", new Date(proposal.createdAt).toLocaleString("vi-VN")],
              ["Hết hạn ký", new Date(proposal.expiresAt).toLocaleString("vi-VN")],
              ...(proposal.decidedAt ? [["Phản hồi lúc", new Date(proposal.decidedAt).toLocaleString("vi-VN")]] : [])].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">{k}</dt>
                <dd className="text-right font-medium text-slate-900 dark:text-white">{v || "Chưa cung cấp"}</dd>
              </div>
            ))}
          </dl>
          {viewer === "PARENT" && proposal.status === "ACCEPTED" && (
            <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <KeyRound size={14} /> Tài khoản đăng nhập của con
              </p>
              {accountError && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{accountError}</p>}
              {!account && !accountError && <p className="text-xs text-slate-500">Đang tải...</p>}
              {account && (
                <dl className="space-y-1">
                  <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Tên đăng nhập</dt><dd className="font-mono font-medium text-slate-900 dark:text-white">{account.username}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Mật khẩu ban đầu</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-white">{account.passwordChanged ? "Con đã đổi mật khẩu" : account.initialPassword}</dd></div>
                  {!account.passwordChanged && <p className="pt-1 text-xs text-slate-500 dark:text-slate-400">Con sẽ được yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên.</p>}
                </dl>
              )}
            </div>
          )}
        </div>
      )}

      {!preview && pending && proposal.studentConflict && viewer === "PARENT" && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          Khung giờ này trùng lịch học hiện có của con.
        </p>
      )}
      {!preview && proposal.status === "REJECTED" && proposal.rejectionReason && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Lý do từ chối: {proposal.rejectionReason}</p>
      )}
      {!preview && proposal.status === "CANCELLED" && proposal.rejectionReason && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Lý do rút: {proposal.rejectionReason}</p>
      )}
      {!preview && proposal.status === "ACCEPTED" && (
        <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">Lớp học thử đã được tạo theo hợp đồng này.</p>
      )}

      {!preview && pending && viewer === "PARENT" && mode === null && (
        proposal.authoredByStaff && proposal.parentConfirmed ? (
          <p className="mt-4 border-t border-dashed border-slate-200 pt-3.5 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Bạn đã ký, đang chờ gia sư xác nhận để tạo lớp dạy thử.
          </p>
        ) : (
          <div className="mt-4 flex gap-2 border-t border-dashed border-slate-200 pt-3.5 dark:border-slate-700">
            <Button className="flex-1 cursor-pointer" disabled={busy} onClick={() => run(onAccept, proposal)}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Ký hợp đồng
            </Button>
            <Button variant="outline" className="flex-1 cursor-pointer" disabled={busy} onClick={() => setMode("reject")}>
              <X size={16} /> Từ chối
            </Button>
          </div>
        )
      )}
      {!preview && pending && viewer === "TUTOR" && mode === null && (
        !proposal.authoredByStaff ? (
          <div className="mt-4 border-t border-dashed border-slate-200 pt-3.5 dark:border-slate-700">
            <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => setMode("withdraw")}>
              <Undo2 size={15} /> Rút hợp đồng
            </Button>
          </div>
        ) : proposal.tutorConfirmed ? (
          <p className="mt-4 border-t border-dashed border-slate-200 pt-3.5 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Bạn đã xác nhận, đang chờ phụ huynh ký.
          </p>
        ) : (
          <div className="mt-4 flex gap-2 border-t border-dashed border-slate-200 pt-3.5 dark:border-slate-700">
            <Button className="flex-1 cursor-pointer" disabled={busy} onClick={() => run(onTutorConfirm, proposal)}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Xác nhận
            </Button>
            <Button variant="outline" className="flex-1 cursor-pointer" disabled={busy} onClick={() => setMode("decline")}>
              <X size={16} /> Từ chối
            </Button>
          </div>
        )
      )}
      {!preview && mode && (
        <div className="mt-4 space-y-2">
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={mode === "withdraw" ? "Lý do rút hợp đồng (ít nhất 5 ký tự)" : "Lý do từ chối (không bắt buộc)"}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => setMode(null)} disabled={busy}>Hủy</Button>
            <Button
              variant="danger"
              size="sm"
              className="cursor-pointer"
              disabled={busy || (mode === "withdraw" && reason.trim().length < 5)}
              onClick={() => run(mode === "reject" ? onReject : mode === "decline" ? onTutorDecline : onWithdraw, proposal, reason.trim())}
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {mode === "withdraw" ? "Xác nhận rút" : "Xác nhận từ chối"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
