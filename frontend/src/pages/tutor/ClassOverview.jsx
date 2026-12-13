import { useOutletContext, Link } from "react-router-dom";
import {
  CalendarDays,
  CalendarPlus,
  ClipboardCheck,
  Clock,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Target,
  User,
  Video,
  Wallet,
  XCircle,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import {
  dayOfWeekLabel,
  formatSessionDate,
  isTrialUpcoming,
} from "../../lib/classroomApi";
import { CLASS_TYPE_LABEL } from "../../lib/messagingApi";

function formatFee(value) {
  return value ? `${Number(value).toLocaleString("vi-VN")} ₫/buổi` : "Thỏa thuận";
}

/** Nhãn khoảng hiệu lực của một ca dạy (hiển thị chế độ xem read-only). */
function scheduleValidityLabel(slot) {
  if (!slot.validFrom) return "";
  const text = `từ ${formatSessionDate(slot.validFrom)}`;
  return slot.validTo ? `${text} đến ${formatSessionDate(slot.validTo)}` : text;
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon size={14} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{value || "—"}</p>
      </div>
    </div>
  );
}

/** Tab Tổng quan của workspace lớp học (UC-T08/UC-T09) — nối API thật. */
export default function ClassOverview() {
  const {
    detail,
    classId,
    openTrialForm,
    openScheduleForm,
    openReportForm,
  } = useOutletContext();

  // Lớp còn học thử thì gia sư đổi được thời gian buổi thử bất cứ lúc nào.
  const canEditTrial = detail.status === "TRIAL" && Boolean(detail.trialSession);
  const showFixedSchedule = detail.status === "ACTIVE";
  // Lớp còn học thử vẫn có lịch tuần chép từ đề xuất: chỉ xem, sửa được khi lớp đã kích hoạt.
  const showAgreedSchedule = detail.status === "TRIAL" && detail.hasSchedules;
  const hasParentInfo = Boolean(
    detail.parentName || detail.parentPhone || detail.parentEmail || detail.parentAddress,
  );
  // Khu báo cáo kết quả dạy thử (V31): lớp TRIAL + ca thử đã thiết lập.
  const showTrialReport = detail.status === "TRIAL" && Boolean(detail.trialSession);
  // Card "Lịch dạy thử" hiện khi: chưa thiết lập ca thử, ca thử sắp diễn ra,
  // hoặc lớp vẫn TRIAL (để gia sư báo cáo kết quả).
  const showTrialCard =
    !detail.trialSession || isTrialUpcoming(detail.trialSession) || showTrialReport;

  const initialFromTrial = () =>
    detail.trialSession
      ? {
          sessionDate: detail.trialSession.sessionDate,
          startTime: detail.trialSession.startTime?.slice(0, 5) || "",
          endTime: detail.trialSession.endTime?.slice(0, 5) || "",
          teachingMode: detail.trialSession.teachingMode || detail.teachingMode || "ONLINE",
          meetingUrl: detail.trialSession.meetingUrl || "",
          location: detail.trialSession.location || "",
        }
      : null;

  return (
    <div className="space-y-6">
      {/* Thông tin chung lớp học */}
      <Card className="border-slate-200/80 dark:border-slate-800">
        <div className="mb-3 flex items-center gap-2">
          <GraduationCap size={16} className="text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Thông tin lớp học</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem icon={User} label="Họ tên học sinh" value={detail.studentName} />
          <InfoItem icon={Wallet} label="Học phí mỗi buổi" value={formatFee(detail.pricePerSession)} />
          <InfoItem
            icon={detail.teachingMode === "ONLINE" ? Video : MapPin}
            label="Hình thức học"
            value={detail.modeLabel}
          />
          <InfoItem icon={Target} label="Mục tiêu học tập" value={detail.learningGoal} />
          <InfoItem
            icon={CalendarDays}
            label="Ngày kích hoạt lớp"
            value={detail.activeFromLabel}
          />
          <InfoItem icon={GraduationCap} label="Trường" value={detail.school} />
          <InfoItem icon={Target} label="Cấp lớp" value={detail.grade} />
          <InfoItem icon={CalendarDays} label="Số buổi mỗi tuần" value={detail.sessionsPerWeek && `${detail.sessionsPerWeek} buổi`} />
          <InfoItem icon={Clock} label="Loại lớp học" value={CLASS_TYPE_LABEL[detail.classType] || detail.classType} />
          <InfoItem icon={CalendarDays} label="Ngày bắt đầu học" value={detail.startDateLabel} />
          {detail.learningAddress && <InfoItem icon={MapPin} label="Địa chỉ học" value={detail.learningAddress} />}
        </div>
        {[["Mô tả lớp", detail.classRequirement], ["Ghi chú trong hợp đồng", detail.contractNote]]
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="mt-4">
              <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">{label}</p>
              <p className="whitespace-pre-line break-words text-sm text-slate-800 dark:text-slate-200">{value}</p>
            </div>
          ))}
      </Card>

      {/* Thông tin phụ huynh — lấy từ students.parent_id → parents */}
      {hasParentInfo && (
        <Card className="border-slate-200/80 dark:border-slate-800">
          <div className="mb-3 flex items-center gap-2">
            <User size={16} className="text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Thông tin phụ huynh
            </h2>
          </div>
          {detail.contactLocked && (
            <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400">
              Trung tâm đã xác nhận dạy thử không thành công nên số điện thoại và địa chỉ phụ huynh đã được khóa.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoItem icon={User} label="Họ tên phụ huynh" value={detail.parentName} />
            <InfoItem
              icon={Phone}
              label="Số điện thoại"
              value={
                detail.parentPhone ? (
                  <a
                    href={`tel:${detail.parentPhone.replace(/\s/g, "")}`}
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {detail.parentPhone}
                  </a>
                ) : (
                  ""
                )
              }
            />
            <InfoItem
              icon={Mail}
              label="Email"
              value={
                detail.parentEmail ? (
                  <a
                    href={`mailto:${detail.parentEmail}`}
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {detail.parentEmail}
                  </a>
                ) : (
                  ""
                )
              }
            />
            {detail.parentAddress && <InfoItem icon={MapPin} label="Khu vực" value={detail.parentAddress} />}
          </div>
        </Card>
      )}

      {/* Lịch dạy thử — ẩn khi ca thử đã diễn ra, trừ khi lớp vẫn TRIAL (để báo cáo) */}
      {showTrialCard && (
      <Card className="border-slate-200/80 dark:border-slate-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Lịch dạy thử</h2>
            {detail.trialSession && (
              <Badge tone={detail.trialSession.statusTone}>{detail.trialSession.statusLabel}</Badge>
            )}
          </div>
          {canEditTrial && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => openTrialForm(initialFromTrial())}
              className="cursor-pointer text-xs font-semibold"
            >
              <Pencil size={13} /> Chỉnh sửa lịch dạy thử
            </Button>
          )}
        </div>

        {detail.trialSession ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-violet-200 bg-violet-50/70 p-4 dark:border-violet-900/60 dark:bg-violet-950/30">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-900/60 dark:text-violet-300">
                  <CalendarDays size={17} />
                </span>
                <div>
                  <p className="text-xs font-bold text-violet-800 dark:text-violet-300">
                    {detail.trialSession.dateLabel}
                  </p>
                  <p className="text-[11px] text-violet-600 dark:text-violet-400">Ngày dạy thử</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-900/60 dark:text-violet-300">
                  <Clock size={17} />
                </span>
                <div>
                  <p className="text-xs font-bold text-violet-800 dark:text-violet-300">
                    {detail.trialSession.timeLabel}
                  </p>
                  <p className="text-[11px] text-violet-600 dark:text-violet-400">Khung giờ</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-900/60 dark:text-violet-300">
                  {detail.trialSession.teachingMode === "ONLINE" ? <Video size={17} /> : <MapPin size={17} />}
                </span>
                <div>
                  <p className="text-xs font-bold text-violet-800 dark:text-violet-300">
                    {detail.trialSession.modeLabel}
                  </p>
                  <p className="text-[11px] text-violet-600 dark:text-violet-400">Hình thức</p>
                </div>
              </div>
            </div>

            {detail.trialSession.teachingMode === "ONLINE" && detail.trialSession.meetingUrl ? (
              <a
                href={detail.trialSession.meetingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70"
              >
                <Video size={14} /> Vào phòng học online <ExternalLink size={12} />
              </a>
            ) : (
              detail.trialSession.teachingMode === "AT_HOME" && (
                <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <MapPin size={14} className="mt-0.5 shrink-0 text-rose-500" />
                  <span className="text-slate-700 dark:text-slate-300">
                    {detail.trialSession.location ? "Địa chỉ học: " : "Học tại nhà phụ huynh: "}
                    <strong>{detail.trialSession.location || detail.learningAddress || detail.parentAddress || (detail.contactLocked ? "địa chỉ đã được khóa" : "liên hệ phụ huynh qua số điện thoại để biết địa chỉ")}</strong>
                  </span>
                </div>
              )
            )}

            {/* Khu báo cáo kết quả dạy thử (V31) — hiện khi lớp TRIAL đã có lịch dạy thử */}
            {showTrialReport && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                    <ClipboardCheck size={17} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Báo cáo kết quả dạy thử
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {detail.trialReport?.outcome === "SUCCESS"
                        ? "Đã báo dạy thử thành công. Chờ nhân viên hỗ trợ duyệt và phụ huynh đóng học phí tháng đầu."
                        : detail.trialReport?.outcome === "FAILED"
                        ? "Buổi dạy thử đã được báo không thành công. Bạn vẫn có thể báo cáo lại nếu tình hình thay đổi."
                        : "Sau buổi dạy thử, hãy báo cáo kết quả để trung tâm kích hoạt lớp hoặc xử lý tiếp."}
                    </p>
                  </div>
                </div>

                {detail.trialReport?.outcome === "FAILED" && detail.trialReport?.note && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                    <XCircle size={14} className="mt-0.5 shrink-0" />
                    <span>
                      <strong>Lý do đã báo:</strong> {detail.trialReport.note}
                    </span>
                  </div>
                )}

                {detail.trialReport?.outcome !== "SUCCESS" && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => openReportForm(null)}
                    className="cursor-pointer bg-blue-600 px-5 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    <ClipboardCheck size={14} /> Báo cáo kết quả dạy thử
                  </Button>
                )}
              </div>
            )}
          </div>
        ) : detail.status === "TRIAL" ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 py-10 text-center dark:border-slate-700 dark:bg-slate-900/40">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <CalendarPlus size={22} />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Lớp học đang ở giai đoạn dạy thử
              </p>
              <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
                Hãy trao đổi với phụ huynh rồi thiết lập ngày, khung giờ và hình thức cho buổi học
                thử duy nhất của lớp.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => openTrialForm(null)}
              className="cursor-pointer bg-blue-600 px-5 text-xs font-bold text-white hover:bg-blue-700"
            >
              <CalendarPlus size={14} /> Thiết lập lịch dạy thử
            </Button>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Lớp học này không ở trạng thái dạy thử nên không thể thiết lập lịch dạy thử.
          </p>
        )}
      </Card>
      )}

      {showAgreedSchedule && (
        <Card className="border-slate-200/80 dark:border-slate-800">
          <div className="mb-3 flex items-center gap-2">
            <CalendarDays size={16} className="text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Lịch học hằng tuần đã thỏa thuận</h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {detail.schedules.map((slot) => (
              <div
                key={`${slot.dayOfWeek}-${slot.startTime}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/30"
              >
                <p className="text-xs font-bold text-blue-800 dark:text-blue-300">{dayOfWeekLabel(slot.dayOfWeek)}</p>
                <Badge tone="blue">{slot.startTime} - {slot.endTime}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Lịch dạy (UC-T09) — chỉ lớp ACTIVE */}
      {showFixedSchedule && !detail.hasSchedules && (
        <Card className="border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 py-10 text-center dark:border-slate-700 dark:bg-slate-900/40">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <CalendarDays size={22} />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Lớp học đã được kích hoạt nhưng chưa có lịch dạy
              </p>
              <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
                Chọn các ca dạy trong tuần và khoảng hiệu lực của từng ca. Sau đó bạn có thể tạo
                từng buổi học theo lịch.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => openScheduleForm(null)}
              className="cursor-pointer bg-blue-600 px-5 text-xs font-bold text-white hover:bg-blue-700"
            >
              <CalendarPlus size={14} /> Thiết lập lịch dạy
            </Button>
          </div>
        </Card>
      )}

      {showFixedSchedule && detail.hasSchedules && (
        <Card className="border-slate-200/80 dark:border-slate-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays size={16} className="text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Các ca dạy trong tuần
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to={`/tutor/classes/${classId}/schedule`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ExternalLink size={13} /> Xem lịch đầy đủ
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openScheduleForm(detail.schedules)}
                className="cursor-pointer text-xs font-semibold"
              >
                <Pencil size={13} /> Chỉnh sửa lịch
              </Button>
            </div>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {detail.schedules.map((slot, index) => (
              <div
                key={`${slot.dayOfWeek}-${slot.startTime}-${index}`}
                className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-blue-800 dark:text-blue-300">
                    {dayOfWeekLabel(slot.dayOfWeek)}
                  </p>
                  <Badge tone="blue">{slot.startTime} - {slot.endTime}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-blue-600/80 dark:text-blue-400/80">
                  {scheduleValidityLabel(slot) || "Không có khoảng hiệu lực"}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
