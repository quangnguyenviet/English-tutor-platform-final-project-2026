import { Fragment, useState, useEffect, useCallback, useRef } from "react";
import {
  ClipboardList,
  Check,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Megaphone,
  Eye,
  PlusCircle,
  X,
  Loader2,
  Percent,
  UserCheck,
  Pencil,
  Info,
  RefreshCcw,
  UserX,
  Hourglass,
  Hand,
  Lock,
  ChevronDown,
  ArrowLeft,
  PanelRightOpen,
  Save,
  Undo2,
  Copy,
  PhoneCall,
  Banknote,
  CalendarClock,
  MonitorSmartphone,
  BookOpen,
  SlidersHorizontal,
  MapPin,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { provincesAndDistricts } from "../../data/vietnamLocations";
import PurposeHints from "../../components/messaging/PurposeHints";
import { CLASS_MODE_LABEL, DAY_LABEL, apiStaffAssignPosting, formatSessionDate, initialsOf } from "../../lib/messagingApi";
import AssignStaffMenu from "../../components/messaging/AssignStaffMenu";
import ScheduleFields from "../../components/messaging/ScheduleFields";
import { firstSession, isSlotValid, startDateError } from "../../components/messaging/proposalSchedule";
import {
  DAYS, DURATION_OPTIONS, GENDER_OPTIONS, GRADE_OPTIONS, SESSION_DURATION_OPTIONS, SHIFTS, TEACHING_MODE_OPTIONS,
  TUTOR_OPTIONS, availableTimeText, parseAvailableTime,
} from "../../lib/postingOptions";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Avatar from "../../components/ui/Avatar";
import {
  CredentialImagePreview,
  TutorDetailSections,
} from "../../components/tutor/TutorDetailSections";
import { apiGetTutorDetail } from "../../lib/tutorApi";
import {
  apiGetClassRequests,
  apiGetInboxSummary,
  apiClaimClassRequest,
  apiReleaseClassRequest,
  apiStartClassRequest,
  apiGetClassRequestDetail,
  apiCreateClassRequest,
  apiUpdateClassRequest,
  apiPublishClassRequest,
  apiUnpublishClassRequest,
  apiSelectTutor,
  apiCompleteClassRequest,
  apiRematchClassRequest,
  apiCancelClassRequest,
  apiCheckParent,
  apiGetFeeRates,
} from "../../lib/staffClassRequestApi";
import { defaultFee, initialFee } from "../../lib/feeDefaults";
import TuitionRequestPanel from "../../components/payment/TuitionRequestPanel";

const statusMeta = {
  NEW: { label: "Chờ xử lý", tone: "amber", icon: Clock },
  WORKING: { label: "Đang xử lý", tone: "blue", icon: Pencil },
  OPEN: { label: "Đã đăng", tone: "blue", icon: Megaphone },
  // Lớp đang dạy thử vẫn là đơn "Ghép thành công" trong hộp thư; việc dạy thử xử lý ở Quản lý lớp học.
  TRIAL: { label: "Ghép thành công", tone: "emerald", icon: CheckCircle2 },
  MATCHED: { label: "Ghép thành công", tone: "emerald", icon: CheckCircle2 },
  REMATCH: { label: "Đang ghép lại", tone: "violet", icon: RefreshCcw },
  CANCELLED: { label: "Đã hủy", tone: "slate", icon: XCircle },
};

const VIEW_TABS = [
  { key: "mine", label: "Của tôi" },
  { key: "unassigned", label: "Chưa gán" },
  { key: "all", label: "Tất cả" },
];
// Ô lọc trạng thái; mặc định "Tất cả".
const STATUS_FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "NEW", label: "Chờ xử lý" },
  { key: "WORKING", label: "Đang xử lý" },
  { key: "OPEN", label: "Đã đăng" },
  { key: "REMATCH", label: "Đang ghép lại" },
  { key: "MATCHED", label: "Ghép thành công" },
  { key: "CANCELLED", label: "Đã hủy" },
];
const EVENT_LABEL = {
  AUTO_ASSIGN: "Hệ thống tự gán",
  CLAIM: "Nhận xử lý",
  RELEASE: "Trả về Chưa gán",
  START: "Bắt đầu xử lý",
  TRANSFER: "Quản trị viên đổi người phụ trách",
};

// Lớp đang nhận ứng tuyển: đã đăng hoặc đang ghép lại.
const isRecruiting = (req) => req.status === "OPEN" || req.status === "REMATCH";

/** Badge trạng thái lượt ứng tuyển trong modal / chi tiết. */
function ApplicationStatusBadge({ status }) {
  if (status === "SELECTED") return <Badge tone="emerald">Đã chọn</Badge>;
  if (status === "REJECTED") return <Badge tone="slate">Không chọn</Badge>;
  if (status === "TERMINATED") return <Badge tone="rose">Đã loại sau dạy thử</Badge>;
  return <Badge tone="blue">Đã ứng tuyển</Badge>;
}

/** Lớp đã ghép thành công (học chính thức) không hủy ở trang này, chỉ hủy hoặc ghép lại qua đơn yêu cầu. */
function CancelCountdown({ req }) {
  if (req.status !== "MATCHED") return null;
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400">
      <Hourglass size={13} className="shrink-0" />
      <span>Lớp đã học chính thức: muốn hủy hoặc ghép lại, hãy tạo đơn ở trang Hủy lớp / ghép lại gia sư (trong tháng đầu).</span>
    </div>
  );
}


const fmtVND = (n) => (n ? Number(n).toLocaleString("vi-VN") + "₫" : "0₫");

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = String(value).split("-");
  return `${day}/${month}/${year}`;
}

function formatTs(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return (
    d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) +
    " " +
    d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
  );
}

const INITIAL_FORM = {
  parentName: "",
  phone: "",
  parentEmail: "",
  parentAddress: "",
  grade: "Lớp 10",
  learningGoal: "",
  classRequirement: "",
  sessionsPerWeek: 2,
  sessionDurationMinutes: "",
  teachingMode: "ONLINE",
  pricePerSession: 300000,
  feePercentage: 35,
  preferredSchedule: "",
  tutorRequirement: "",
  genderRequirement: "",
  durationType: "",
  province: "",
  ward: "",
  address: "",
};

const ACCOUNT_STATUS = {
  HAS_ACCOUNT: { label: "Đã có tài khoản", tone: "emerald" },
  NO_ACCOUNT: { label: "Có hồ sơ, chưa có tài khoản", tone: "amber" },
  NEW: { label: "Số điện thoại mới", tone: "blue" },
};

/** Cho lễ tân biết phụ huynh đã từng dùng dịch vụ chưa để xác nhận khi gọi lại. */
function ParentAccountNotice({ detail }) {
  const meta = ACCOUNT_STATUS[detail.accountStatus];
  if (!meta) return null;
  const name = detail.accountParentName;
  return (
    <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <Badge tone={meta.tone}>{meta.label}</Badge>
      {detail.accountStatus !== "NEW" && (
        <p>
          Số này thuộc phụ huynh <strong>{name}</strong>
          {detail.accountChildCount > 0 ? `, đã có ${detail.accountChildCount} học sinh` : ""}. Hãy xác nhận lại phụ huynh
          đã từng sử dụng dịch vụ của trung tâm.
        </p>
      )}
      {detail.parentInitialPassword && (
        <p>
          Đăng nhập bằng SĐT <strong className="font-mono">{detail.parentPhone}</strong>, mật khẩu mặc định{" "}
          <strong className="font-mono">{detail.parentInitialPassword}</strong>.
        </p>
      )}
    </div>
  );
}

const WAITING_TOAST =
  "Đơn đang ở trạng thái Chờ xử lý. Hãy bấm Chuyển trạng thái, chọn Bắt đầu xử lý rồi mới chỉnh sửa.";

const inputClass =
  "w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

const PHONE_PATTERN = /^(0|\+84|84)(3|5|7|8|9)\d{8}$/;
const cleanPhone = (phone) => phone.replace(/[\s.\-()]/g, "");

// ── Giao diện modal "Tạo mới lớp": dựng theo đúng bố cục form đăng tin của phụ huynh (NewPostingModal) ──
const postingInputClass =
  "w-full h-10 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all disabled:opacity-60 " +
  "dark:border-slate-700 dark:bg-slate-900 dark:text-white";
const postingSelectClass = postingInputClass + " pr-9 text-slate-700 dark:text-white";
const postingLabelClass = "block text-sm font-medium text-slate-700 mb-1.5 dark:text-slate-200";
const postingSectionTitleClass = "flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600";

function PostingRequired() {
  return <span className="text-rose-500"> *</span>;
}

function PostingSelect({ label, required, value, onChange, options, placeholder }) {
  return (
    <div>
      <label className={postingLabelClass}>{label}{required && <PostingRequired />}</label>
      <select className={postingSelectClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

/** Lịch học cụ thể (thứ + giờ từng buổi) + ngày bắt đầu, dồn vào chuỗi preferredSchedule để lưu. */
function buildScheduleText(slots, startDate) {
  if (!slots.length) return "";
  const text = [...slots]
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
    .map((s) => `${DAY_LABEL[s.dayOfWeek]} ${s.startTime}-${s.endTime}`)
    .join(", ");
  return startDate ? `${text} (bắt đầu từ ${formatSessionDate(startDate)})` : text;
}

/** Cho lễ tân biết học sinh đã có hồ sơ hay là học sinh mới (khớp theo họ tên, như lúc tạo tài khoản). */
function StudentRecordHint({ detail, name }) {
  const normalize = (value) => (value || "").trim().toLocaleLowerCase("vi");
  const children = detail.accountChildNames || [];
  const typed = normalize(name);
  const existing = detail.studentAccountCreated || children.some((child) => normalize(child) === typed);
  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
      {typed && <Badge tone={existing ? "emerald" : "blue"}>{existing ? "Hồ sơ cũ" : "Học sinh mới"}</Badge>}
      {children.length > 0 && <span>Con đã có hồ sơ: {children.join(", ")}</span>}
    </div>
  );
}

function FormSection({ title, step, icon: Icon, cols = 2, aside, children }) {
  return (
    <fieldset className="space-y-4 rounded-2xl border border-slate-200/90 bg-card p-5 shadow-sm dark:border-slate-800">
      <legend className="flex w-full items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
          {Icon && (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon size={14} />
            </span>
          )}
          <span>{step ? `${step}. ${title}` : title}</span>
        </span>
        {aside}
      </legend>
      <div className={`grid grid-cols-1 gap-4 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>{children}</div>
    </fieldset>
  );
}

/** Thẻ tóm tắt học phí / phí nhận lớp / tần suất / hình thức; khi `editable` thì chỉnh trực tiếp trên thẻ. */
function QuickSummaryStrip({ fee, feePercentage, sessionsPerWeek, sessionDurationMinutes, teachingMode, editable, onChange }) {
  const sessions = Number(sessionsPerWeek) || 0;
  const percent = Number(feePercentage) || 0;
  const price = Number(fee) || 0;
  const durationLabel = sessionDurationMinutes ? `${sessionDurationMinutes}p` : "—";
  const modeLabel = teachingMode === "ONLINE" ? "Online" : teachingMode === "AT_HOME" ? "Tại nhà" : "—";
  const cardInputClass =
    "mt-1 w-full border-0 border-b border-slate-200 bg-transparent p-0 text-sm font-bold text-slate-900 " +
    "focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white";
  const cards = [
    {
      label: "Học phí / buổi", icon: Banknote, tone: "text-emerald-600 dark:text-emerald-400",
      value: price ? fmtVND(price) : "—",
      input: <input type="number" min={10000} step={10000} value={fee} onChange={(e) => onChange.fee(e.target.value)} className={cardInputClass} />,
    },
    {
      label: "Phần trăm phí nhận lớp", icon: Percent, tone: "text-blue-600 dark:text-blue-400",
      value: feePercentage !== "" && feePercentage != null ? `${percent}%` : "—",
      input: <input type="number" min={0} max={50} step={0.5} value={feePercentage} onChange={(e) => onChange.feePercentage(e.target.value)} className={cardInputClass} />,
    },
    {
      label: "Tần suất học", icon: CalendarClock, tone: "text-amber-600 dark:text-amber-400",
      value: sessions ? `${sessions} buổi · ${durationLabel}` : "—",
      input: (
        <div className="mt-1 flex gap-1.5">
          <select value={String(sessionsPerWeek || "")} onChange={(e) => onChange.sessionsPerWeek(e.target.value)}
            className={cardInputClass + " w-auto cursor-pointer"}>
            <option value="">Số buổi</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} buổi</option>)}
          </select>
          <select value={sessionDurationMinutes || ""} onChange={(e) => onChange.sessionDurationMinutes(e.target.value)}
            className={cardInputClass + " w-auto cursor-pointer"}>
            <option value="">Thời lượng</option>
            {SESSION_DURATION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      ),
    },
    {
      label: "Hình thức", icon: MonitorSmartphone, tone: "text-indigo-600 dark:text-indigo-400",
      value: modeLabel,
      input: (
        <select value={teachingMode || ""} onChange={(e) => onChange.teachingMode(e.target.value)} className={cardInputClass + " cursor-pointer"}>
          <option value="">Chưa chọn</option>
          {TEACHING_MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ),
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            <c.icon size={13} className={c.tone} />
            <span className="truncate">{c.label}</span>
          </div>
          {editable ? c.input : <div className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">{c.value}</div>}
        </div>
      ))}
    </div>
  );
}

/** Nút sao chép nhanh số điện thoại / email vào clipboard. */
function CopyButton({ value, message, onCopy }) {
  return (
    <button
      type="button"
      title="Sao chép"
      onClick={async (e) => {
        e.preventDefault();
        try {
          await navigator.clipboard.writeText(value || "");
          onCopy?.(message);
        } catch {
          // Trình duyệt không hỗ trợ clipboard thì bỏ qua, không chặn luồng chính.
        }
      }}
      className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40"
    >
      <Copy size={14} />
    </button>
  );
}

function SideSection({ title, aside, children }) {
  return (
    <section className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
      <h4 className="mb-2.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        <span>{title}</span>
        {aside !== undefined && <span className="font-mono normal-case">{aside}</span>}
      </h4>
      {children}
    </section>
  );
}

export function ClassRequestManagement() {
  const { token, session } = useAuth();
  const currentToken = token || session?.token;
  const isAdminRole = session?.role === "admin";

  const [requests, setRequests] = useState([]);
  const [view, setView] = useState("mine");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [summary, setSummary] = useState({ counts: {}, myLoad: 0, limit: 10 });
  // Đơn đang mở ở cột giữa (chi tiết đầy đủ) và trạng thái tải.
  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [isSelectedLoading, setIsSelectedLoading] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  // Bật/tắt chỉnh sửa chi tiết đơn (chỉ áp dụng khi xem inline ở cột giữa, để tránh sửa nhầm khi chỉ xem).
  const [isEditMode, setIsEditMode] = useState(false);
  const [openGroups, setOpenGroups] = useState(() => new Set());
  // Cột phải là drawer trượt (đóng mặc định) trên màn hình < 2xl; từ 2xl trở lên luôn ghim cố định.
  const [showSide, setShowSide] = useState(false);
  const toggleSide = () => setShowSide((v) => !v);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const sort = "newest";
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const selectedIdRef = useRef(null);

  // Form lớp: mode "create" (modal) | "edit" (đang xử lý) | "rematch" (đang ghép lại); edit/rematch hiện ngay cột giữa (inline).
  const [formModal, setFormModal] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  // Tên phụ huynh đang giữ SĐT vừa nhập, khi khác họ tên trong form
  const [phoneOwner, setPhoneOwner] = useState(null);

  // Modal hủy lớp
  const [cancelModalItem, setCancelModalItem] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");

  // Modal kết quả dạy thử không thành công
  const [rematchModalItem, setRematchModalItem] = useState(null);
  const [rematchChoice, setRematchChoice] = useState("rematch");
  const [rematchReason, setRematchReason] = useState("");
  const [rematchError, setRematchError] = useState("");

  // Modal xác nhận ghép thành công + bổ sung dữ liệu tính phí
  const [activateReq, setActivateReq] = useState(null);
  // null: lớp không thu học phí phụ huynh (hoặc chưa tải xong).
  const [activateTuition, setActivateTuition] = useState(null);
  const [activateDetail, setActivateDetail] = useState(null);
  const [activateForm, setActivateForm] = useState({ sessionsPerWeek: "", pricePerSession: "", feePercentage: 35 });
  const [activateError, setActivateError] = useState("");

  // Modal "Tạo lớp": gắn sẵn với 1 gia sư đã ứng tuyển, chốt tên học sinh + rà soát lại thông tin dự kiến.
  const [createClassTarget, setCreateClassTarget] = useState(null); // { req, application }
  const [createClassDetail, setCreateClassDetail] = useState(null);
  const [createClassForm, setCreateClassForm] = useState({
    studentName: "", pricePerSession: "", sessionsPerWeek: "", scheduleSlots: [], startDate: "",
    teachingMode: "", durationType: "", province: "", ward: "", address: "",
  });
  const [createClassChoice, setCreateClassChoice] = useState(null);
  const [createClassError, setCreateClassError] = useState("");

  const [confirmModal, setConfirmModal] = useState({ open: false });
  const [toastMessage, setToastMessage] = useState(null);
  const [successPopup, setSuccessPopup] = useState(null);
  const [previewTutor, setPreviewTutor] = useState(null);
  const [previewLoadingId, setPreviewLoadingId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const appToast = useToast();
  const showToast = (msg, isError = false) => {
    setToastMessage({ text: msg, isError });
    setTimeout(() => setToastMessage(null), 3500);
  };
  const closeConfirmModal = () => setConfirmModal((prev) => ({ ...prev, open: false, onConfirm: null }));

  // Chờ ngừng gõ rồi mới kiểm tra, kết quả cũ bị bỏ khi người dùng đã nhập tiếp.
  useEffect(() => {
    const phone = cleanPhone(formData.phone);
    const parentName = formData.parentName.trim();
    if (formModal?.mode !== "create" || !PHONE_PATTERN.test(phone)) {
      setPhoneOwner(null);
      return undefined;
    }
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const result = await apiCheckParent(phone, parentName, currentToken);
        if (active) {
          setPhoneOwner(result.exists && !result.nameMatches ? result.parentName : null);
        }
      } catch {
        // Không kiểm tra được thì không chặn, backend vẫn kiểm tra khi lưu.
        if (active) {
          setPhoneOwner(null);
        }
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [formModal?.mode, formData.phone, formData.parentName, currentToken]);

  // Đổi tab hoặc bộ lọc thì quay về trang đầu.
  useEffect(() => {
    setPage(0);
  }, [view, statusFilter, searchQuery]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [listRes, summaryRes] = await Promise.all([
        apiGetClassRequests({
          view, status: statusFilter === "ALL" ? "" : statusFilter, keyword: searchQuery, sort, page, size: 20, token: currentToken,
        }),
        apiGetInboxSummary(currentToken).catch(() => null),
      ]);
      setRequests(listRes.items || []);
      setTotalPages(listRes.totalPages || 1);
      if (summaryRes) {
        setSummary(summaryRes);
        const c = summaryRes.counts || {};
        const pending = isAdminRole
          ? c["all:NEW"]
          : c["mine:NEW"] === undefined ? undefined : Number(c["mine:NEW"]) + Number(c["mine:WORKING"] || 0);
        if (pending !== undefined) window.dispatchEvent(new CustomEvent("class-requests-updated", { detail: { new: pending } }));
      }
    } catch (err) {
      showToast(err.message || "Không thể tải danh sách lớp cần gia sư.", true);
    } finally {
      setIsLoading(false);
    }
  }, [currentToken, view, statusFilter, searchQuery, sort, page, isAdminRole]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Tạo mới / sửa thông tin lớp ───────────────────────────────────────────
  const [feeRates, setFeeRates] = useState({});
  useEffect(() => {
    apiGetFeeRates(currentToken).then((rates) => setFeeRates(rates || {})).catch(() => {});
  }, [currentToken]);

  const handleOpenCreate = () => {
    setFormData({ ...INITIAL_FORM, feePercentage: initialFee(null, feeRates, "") });
    setFormError("");
    setFormModal({ mode: "create" });
  };

  /**
   * Nạp form sửa lớp. {@code next}: "publish" khi lưu xong có thể đăng lớp luôn.
   * {@code inline}: form nằm ở cột giữa (đã có chi tiết sẵn nên không tải lại), {@code readOnly}: chỉ xem.
   */
  const handleOpenEdit = async (req, next = null, { inline = false, readOnly = false } = {}) => {
    setFormError("");
    let item = req;
    if (!inline) {
      try {
        item = (await apiGetClassRequestDetail(req.id, currentToken)) || req;
      } catch {
        // Không tải được chi tiết vẫn cho nhập với dữ liệu sẵn có trên hàng.
      }
    }
    setFormData({
      ...INITIAL_FORM,
      parentName: item.parentName || "",
      phone: item.parentPhone || "",
      parentEmail: item.parentEmail || "",
      parentAddress: item.parentAddress || "",
      grade: item.grade || "",
      learningGoal: item.learningGoal || "",
      classRequirement: item.classRequirement || "",
      sessionsPerWeek: item.sessionsPerWeek || "",
      sessionDurationMinutes: item.sessionDurationMinutes ? String(item.sessionDurationMinutes) : "",
      teachingMode: item.teachingMode || "",
      pricePerSession: item.pricePerSession || "",
      // Chỉ đơn đang xử lý mới lấy mức mặc định; lớp đã đăng giữ nguyên phí đã chốt.
      feePercentage: item.status === "WORKING" ? initialFee(item.feePercentage, feeRates, item.durationType) : item.feePercentage ?? 35,
      preferredSchedule: item.preferredSchedule || "",
      tutorRequirement: item.tutorRequirement || "",
      genderRequirement: item.genderRequirement || "",
      durationType: item.durationType || "",
      province: item.province || "",
      ward: item.ward || "",
      address: item.address || "",
    });
    setFormModal({ mode: item.status === "REMATCH" ? "rematch" : "edit", item, next, inline, readOnly });
  };

  const validateForm = (mode, next = null) => {
    const draft = mode === "edit" && next !== "publish";
    if (!draft && !formData.pricePerSession) return "Vui lòng nhập học phí mỗi buổi.";
    if (formData.pricePerSession && Number(formData.pricePerSession) < 10000) return "Học phí mỗi buổi phải lớn hơn 10.000₫.";
    if (mode === "rematch") return "";
    if (!formData.parentName.trim()) return "Vui lòng nhập họ tên phụ huynh.";
    if (mode === "edit" && formData.phone !== formModal.item.parentPhone && !PHONE_PATTERN.test(cleanPhone(formData.phone)))
      return "Số điện thoại chưa đúng định dạng.";
    if (formData.parentEmail.trim() && !/^\S+@\S+\.\S+$/.test(formData.parentEmail.trim()))
      return "Email phụ huynh không hợp lệ.";
    if (next === "publish") {
      if (!formData.teachingMode) return "Vui lòng chọn hình thức học trước khi đăng lớp.";
    }
    if (mode === "create") {
      if (!PHONE_PATTERN.test(cleanPhone(formData.phone)))
        return "Vui lòng nhập đúng số điện thoại (10 chữ số nhà mạng Việt Nam).";
      if (!formData.grade) return "Vui lòng chọn khối lớp / đối tượng học.";
      if (!formData.learningGoal.trim()) return "Vui lòng nhập mục tiêu học tập.";
      if (!formData.sessionsPerWeek) return "Vui lòng chọn số buổi mỗi tuần.";
      if (!formData.teachingMode) return "Vui lòng chọn hình thức học.";
      if (!formData.province) return "Vui lòng chọn tỉnh / thành phố.";
      if (!formData.ward.trim()) return "Vui lòng nhập phường / xã.";
      if (formData.teachingMode === "AT_HOME" && !formData.address.trim()) return "Học tại nhà cần địa chỉ chi tiết.";
    }
    return "";
  };

  /** Chỉ gửi các trường có giá trị để không ghi đè dữ liệu cũ bằng chuỗi rỗng. */
  const buildPayload = (keys) => {
    const payload = {};
    keys.forEach((key) => {
      const value = formData[key];
      const text = typeof value === "string" ? value.trim() : value;
      if (text !== "" && text !== null && text !== undefined) payload[key] = text;
    });
    return payload;
  };

  /** Bước tiếp theo sau khi lưu form bổ sung: đăng lớp lên trang gia sư. */
  const nextActionOf = (mode, saveOnly) => {
    if (mode !== "edit" || saveOnly || !formModal?.next) return null;
    return "publish";
  };

  const handleFormSubmit = (e, saveOnly = false) => {
    e?.preventDefault();
    const mode = formModal?.mode;
    const next = nextActionOf(mode, saveOnly);
    const err = validateForm(mode, next);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError("");

    const isCreate = mode === "create";
    setConfirmModal({
      open: true,
      title: isCreate
        ? "Xác nhận tạo lớp"
        : next === "publish"
          ? "Lưu và đăng lớp"
          : next === "confirm"
            ? "Lưu và chuyển dạy thử"
            : "Xác nhận cập nhật lớp",
      message: isCreate
        ? "Bạn xác nhận tạo lớp này chứ? Lớp sẽ ở trạng thái Chờ xử lý để Lễ tân tiếp tục trao đổi."
        : next === "publish"
          ? `Lưu thông tin và đăng lớp ${formModal.item.requestCode} lên trang gia sư chứ?`
          : next === "confirm"
            ? `Lưu thông tin và xác nhận gia sư chỉ định cùng phụ huynh ${formData.parentName} đã đồng ý, chuyển lớp sang "Đang dạy thử" chứ?`
            : `Bạn xác nhận cập nhật thông tin lớp ${formModal.item.requestCode} chứ?`,
      confirmLabel: "Đồng ý",
      confirmTone: next === "confirm" ? "emerald" : "blue",
      onConfirm: async () => {
        closeConfirmModal();
        setIsSubmitting(true);
        try {
          if (isCreate) {
            await apiCreateClassRequest(
              {
                ...buildPayload([
                  "parentName", "grade", "learningGoal", "classRequirement",
                  "teachingMode", "preferredSchedule", "tutorRequirement", "genderRequirement",
                  "province", "ward", "address",
                ]),
                phone: cleanPhone(formData.phone),
                sessionsPerWeek: Number(formData.sessionsPerWeek) || null,
                pricePerSession: Number(formData.pricePerSession),
                feePercentage: Number(formData.feePercentage) || defaultFee(feeRates, "") || 35,
              },
              currentToken
            );
            setSuccessPopup(`Đã tạo lớp cho phụ huynh ${formData.parentName}. Lớp đang ở mục "Chờ xử lý".`);
          } else if (mode === "rematch") {
            const payload = buildPayload(["classRequirement", "learningGoal", "tutorRequirement", "teachingMode"]);
            if (formData.pricePerSession) payload.pricePerSession = Number(formData.pricePerSession);
            if (formData.sessionsPerWeek) payload.sessionsPerWeek = Number(formData.sessionsPerWeek);
            if (["60", "90", "120"].includes(formData.sessionDurationMinutes)) {
              payload.sessionDurationMinutes = formData.sessionDurationMinutes;
            }
            if (formData.feePercentage !== "") payload.feePercentage = Number(formData.feePercentage);
            await apiUpdateClassRequest(formModal.item.id, payload, currentToken);
            showToast("Đã cập nhật thông tin lớp, gia sư đang ứng tuyển sẽ nhận được thông báo.");
          } else {
            const payload = buildPayload([
              "parentName", "parentEmail", "parentAddress", "grade", "learningGoal",
              "classRequirement", "teachingMode", "preferredSchedule", "tutorRequirement",
              "genderRequirement", "durationType", "province", "ward", "address",
            ]);
            const { item } = formModal;
            if (formData.phone && cleanPhone(formData.phone) !== item.parentPhone) {
              payload.contactPhone = cleanPhone(formData.phone);
            }
            if (next === "publish" && !payload.classRequirement) {
              payload.classRequirement = `Tìm gia sư tiếng Anh 1 kèm 1 - ${payload.learningGoal || formData.parentName}`;
            }
            if (formData.pricePerSession) payload.pricePerSession = Number(formData.pricePerSession);
            if (formData.sessionsPerWeek) payload.sessionsPerWeek = Number(formData.sessionsPerWeek);
            if (["60", "90", "120"].includes(formData.sessionDurationMinutes)) {
              payload.sessionDurationMinutes = formData.sessionDurationMinutes;
            }
            if (formData.feePercentage !== "") payload.feePercentage = Number(formData.feePercentage);
            await apiUpdateClassRequest(formModal.item.id, payload, currentToken);
            if (next === "publish") {
              const published = await apiPublishClassRequest(formModal.item.id, currentToken);
              if (formModal.item.source === "CONSULT" && !formModal.item.parentId && published?.parentInitialPassword) {
                setSuccessPopup(
                  `Đã đăng lớp. Tài khoản phụ huynh: đăng nhập bằng số điện thoại "${published.parentPhone}", mật khẩu mặc định "${published.parentInitialPassword}". Vui lòng báo cho phụ huynh, lần đăng nhập đầu tiên sẽ phải đổi mật khẩu.`
                );
              } else {
                showToast("Đã lưu thông tin và đăng lớp lên trang gia sư.");
              }
            } else {
              showToast("Đã lưu thông tin lớp.");
            }
          }
          setFormModal(null);
          setIsEditMode(false);
          refreshAll();
        } catch (err2) {
          setFormError(err2.message || "Thao tác thất bại.");
        } finally {
          setIsSubmitting(false);
        }
      },
    });
  };

  const accountNote = (result) =>
    result?.initialPassword
      ? ` Tài khoản học sinh: tên đăng nhập "${result.studentUsername}", mật khẩu mặc định "${result.initialPassword}". Vui lòng bàn giao cho gia đình, học sinh sẽ phải đổi mật khẩu ở lần đăng nhập đầu tiên.`
      : result?.studentUsername
        ? ` Học sinh đăng nhập bằng tài khoản hiện có: "${result.studentUsername}".`
        : "";

  // ── Xác nhận lớp có gia sư chỉ định → Đang dạy thử: bổ sung thông tin rồi xác nhận ──

  // ── Gia sư ứng tuyển: xem hồ sơ + Chọn gia sư (UC-REC-03) ─────────────────
  const handlePreviewTutor = async (application) => {
    setPreviewLoadingId(application.applicationId);
    try {
      setPreviewTutor(await apiGetTutorDetail(application.tutorId, currentToken));
    } catch (err) {
      showToast(err.message || "Không thể tải hồ sơ gia sư.", true);
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const openCreateClassModal = async (req, application) => {
    setCreateClassTarget({ req, application });
    setCreateClassDetail(null);
    setCreateClassError("");
    setCreateClassChoice(null);
    setCreateClassForm({
      studentName: req.studentName || "",
      pricePerSession: req.pricePerSession || "",
      sessionsPerWeek: req.sessionsPerWeek || "",
      scheduleSlots: [],
      startDate: "",
      teachingMode: req.teachingMode || "",
      durationType: req.durationType || "",
      province: req.province || "",
      ward: req.ward || "",
      address: req.address || "",
    });
    try {
      const detail = await apiGetClassRequestDetail(req.id, currentToken);
      setCreateClassDetail(detail);
      setCreateClassForm((f) => ({
        ...f,
        studentName: detail.studentName || f.studentName,
        pricePerSession: detail.pricePerSession || f.pricePerSession,
        sessionsPerWeek: detail.sessionsPerWeek || f.sessionsPerWeek,
        teachingMode: detail.teachingMode || f.teachingMode,
        durationType: detail.durationType || f.durationType,
        province: detail.province || f.province,
        ward: detail.ward || f.ward,
        address: detail.address || f.address,
      }));
    } catch {
      // Không tải được chi tiết vẫn mở modal với dữ liệu sẵn có trên dòng danh sách.
    }
  };

  const createClassKids = createClassDetail?.accountChildNames || createClassTarget?.req?.accountChildNames || [];
  const createClassPickChoice = (() => {
    const same = (a, b) => (a || "").trim().toLocaleLowerCase("vi") === (b || "").trim().toLocaleLowerCase("vi");
    const matched = createClassKids.find((k) => same(k, createClassForm.studentName));
    return createClassChoice ?? matched ?? "__new";
  })();
  const setCCField = (key, value) => setCreateClassForm((f) => ({ ...f, [key]: value }));

  const handleSelectTutorSubmit = async (e) => {
    e.preventDefault();
    if (!createClassTarget) return;
    if (!createClassForm.studentName.trim()) {
      setCreateClassError("Vui lòng nhập họ tên học sinh.");
      return;
    }
    if (createClassForm.scheduleSlots.length === 0 || !createClassForm.scheduleSlots.every(isSlotValid)) {
      setCreateClassError("Vui lòng chọn lịch học (thứ và giờ cụ thể).");
      return;
    }
    const scheduleError = startDateError(createClassForm.startDate);
    if (!createClassForm.startDate || scheduleError) {
      setCreateClassError(scheduleError || "Vui lòng chọn ngày bắt đầu học.");
      return;
    }
    setCreateClassError("");
    setIsSubmitting(true);
    const { req, application } = createClassTarget;
    try {
      const finalizedInfo = { studentName: createClassForm.studentName.trim() };
      if (createClassForm.pricePerSession) finalizedInfo.pricePerSession = Number(createClassForm.pricePerSession);
      if (createClassForm.sessionsPerWeek) finalizedInfo.sessionsPerWeek = Number(createClassForm.sessionsPerWeek);
      finalizedInfo.preferredSchedule = buildScheduleText(createClassForm.scheduleSlots, createClassForm.startDate);
      if (createClassForm.teachingMode) finalizedInfo.teachingMode = createClassForm.teachingMode;
      if (createClassForm.durationType) finalizedInfo.durationType = createClassForm.durationType;
      if (createClassForm.teachingMode === "AT_HOME") {
        if (createClassForm.province) finalizedInfo.province = createClassForm.province;
        if (createClassForm.ward) finalizedInfo.ward = createClassForm.ward;
        if (createClassForm.address) finalizedInfo.address = createClassForm.address;
      }
      // Buổi dạy thử lấy đúng buổi đầu tiên trong lịch dạy vừa chốt, tính từ ngày bắt đầu học.
      const trial = firstSession(createClassForm.startDate, createClassForm.scheduleSlots);
      if (trial) {
        finalizedInfo.trialDate = trial.date;
        finalizedInfo.trialStartTime = trial.startTime;
        finalizedInfo.trialEndTime = trial.endTime;
      }
      // Đơn đang ở trạng thái Đã đăng/Đang ghép lại nên không dùng được PUT class-requests (chỉ cho sửa khi Chờ xử lý/Đang ghép lại);
      // dồn toàn bộ thông tin chốt (kể cả lịch dạy thử) vào thẳng select-tutor để nó tạo lớp (classes) luôn,
      // vì PUT /classes/{id}/trial chỉ gia sư sở hữu lớp mới được gọi, lễ tân gọi sẽ bị từ chối.
      const selected = await apiSelectTutor(req.id, application.applicationId, finalizedInfo, currentToken);

      setCreateClassTarget(null);
      setSuccessPopup(
        `Đã chọn gia sư ${application.tutorName}! Đơn đã chuyển sang "Ghép thành công", lớp bắt đầu dạy thử${
          trial ? ` vào ${formatSessionDate(trial.date)}, ${trial.startTime}–${trial.endTime}` : ""
        } và đã gửi thông báo tới gia sư.${accountNote(selected)}`
      );
      refreshAll();
    } catch (err) {
      setCreateClassError(err.message || "Tạo lớp thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openActivateModal = async (req) => {
    setActivateReq(req);
    setActivateDetail(null);
    setActivateTuition(null);
    setActivateError("");
    setActivateForm({ sessionsPerWeek: "", pricePerSession: "", feePercentage: req.feePercentage ?? 35 });
    try {
      const detail = await apiGetClassRequestDetail(req.id, currentToken);
      setActivateDetail(detail);
      if (detail.classSessionsPerWeek || detail.sessionsPerWeek) {
        setActivateForm((f) => ({ ...f, sessionsPerWeek: String(detail.classSessionsPerWeek || detail.sessionsPerWeek) }));
      }
      if (detail.classPricePerSession) {
        setActivateForm((f) => ({ ...f, pricePerSession: String(detail.classPricePerSession) }));
      }
      if (detail.feePercentage != null) {
        setActivateForm((f) => ({ ...f, feePercentage: detail.feePercentage }));
      }
    } catch {
      // Không tải được chi tiết vẫn mở modal với dữ liệu sẵn có trên hàng.
    }
  };

    const activateFee = (() => {
    if (!activateDetail) return null;
    const sessions = Number(activateForm.sessionsPerWeek || activateDetail.classSessionsPerWeek) || 0;
    const price = Number(activateForm.pricePerSession || activateDetail.classPricePerSession || activateDetail.pricePerSession) || 0;
    const fee = Number(activateForm.feePercentage) || 0;
    if (!sessions || !price) return null;
    const raw = price * sessions * 4 * (fee / 100);
    return Math.round(raw / 1000) * 1000;
  })();

  const handleActivateSubmit = async (e) => {
    e.preventDefault();
    if (!activateReq) return;
    setActivateError("");
    setIsSubmitting(true);
    try {
      const body = {};
      if (activateForm.sessionsPerWeek.trim()) body.sessionsPerWeek = Number(activateForm.sessionsPerWeek);
      if (activateForm.pricePerSession.trim()) body.pricePerSession = Number(activateForm.pricePerSession);
      if (activateForm.feePercentage != null && activateForm.feePercentage !== "") {
        body.feePercentage = Number(activateForm.feePercentage);
      }
      await apiCompleteClassRequest(activateReq.id, currentToken, Object.keys(body).length ? body : undefined);
      setActivateReq(null);
      setSuccessPopup(
        `Lớp của học sinh ${activateReq.studentName || activateReq.parentName} đã hoàn tất dạy thử và chuyển sang trạng thái "Ghép thành công". Lớp học chính thức (ACTIVE) đã được kích hoạt, ${activateTuition ? "học phí tháng đầu đã thu" : "khoản phí nhận lớp đã được tạo"} và thông báo đã gửi tới gia sư ${activateReq.tutorName} cùng học sinh.`
      );
      refreshAll();
    } catch (err) {
      setActivateError(err.message || "Xác nhận ghép thành công thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenRematchModal = (req) => {
    setRematchModalItem(req);
    setRematchChoice("rematch");
    setRematchReason("");
    setRematchError("");
  };

  const handleRematchSubmit = (e) => {
    e.preventDefault();
    const item = rematchModalItem;
    const reason = rematchReason.trim();
    if (!reason) {
      setRematchError("Vui lòng nhập lý do dạy thử không thành công.");
      return;
    }

    // "Không tìm nữa" chuyển sang luồng hủy lớp, điền sẵn lý do.
    if (rematchChoice === "cancel") {
      setRematchModalItem(null);
      setCancelModalItem(item);
      setCancelReason(reason);
      setCancelError("");
      return;
    }

    setConfirmModal({
      open: true,
      title: "Xác nhận ghép lại",
      message: `Lớp sẽ chuyển sang "Đang ghép lại". Buổi dạy thử của gia sư ${item.tutorName || "hiện tại"} kết thúc và gia sư này không thể ứng tuyển lại lớp. Bạn xác nhận chứ?`,
      confirmLabel: "Đồng ý",
      confirmTone: "blue",
      onConfirm: async () => {
        closeConfirmModal();
        setIsSubmitting(true);
        try {
          await apiRematchClassRequest(item.id, reason, currentToken);
          setRematchModalItem(null);
          setPage(0);
          setSuccessPopup(
            `Lớp của học sinh ${item.studentName || item.parentName} đã chuyển sang "Đang ghép lại" và mở lại cho gia sư khác ứng tuyển.`
          );
          refreshAll();
        } catch (err) {
          setRematchError(err.message || "Ghép lại thất bại.");
        } finally {
          setIsSubmitting(false);
        }
      },
    });
  };

  // ── Hủy lớp ───────────────────────────────────────────────────────────────
  const handleOpenCancel = (req) => {
    setCancelModalItem(req);
    setCancelReason("");
    setCancelError("");
  };

  const handleCancelSubmit = (e) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      setCancelError("Vui lòng nhập lý do hủy lớp.");
      return;
    }
    setConfirmModal({
      open: true,
      title: "Hủy lớp",
      message: "Bạn chắc chắn muốn hủy lớp này chứ? Lớp học liên quan (nếu có) sẽ bị hủy và hệ thống thông báo tới các bên.",
      confirmLabel: "Đồng ý hủy",
      confirmTone: "rose",
      onConfirm: async () => {
        closeConfirmModal();
        setIsSubmitting(true);
        try {
          await apiCancelClassRequest(cancelModalItem.id, cancelReason.trim(), currentToken);
          setCancelModalItem(null);
          showToast("Đã hủy lớp cần gia sư.");
          refreshAll();
        } catch (err) {
          setCancelError(err.message || "Hủy lớp thất bại.");
        } finally {
          setIsSubmitting(false);
        }
      },
    });
  };

  // ── Xem chi tiết ──────────────────────────────────────────────────────────
  const setField = (key, value) => setFormData((current) => ({ ...current, [key]: value }));
  const requiredMark = <span className="text-rose-500"> *</span>;
  // Xem inline chi tiết đơn (không phải tạo mới/ghép lại): chỉ sửa được khi đã bấm "Chỉnh sửa".
  const isInlineDetailEdit = formModal?.mode === "edit" && formModal?.inline && !formModal?.readOnly;
  // Đơn của người khác, hoặc chưa ở Đang xử lý: chỉ xem. Xem inline thì còn phải bật "Chỉnh sửa" mới nhập được.
  const formReadOnly = !!formModal?.readOnly || (isInlineDetailEdit && !isEditMode);

  const textField = (key, label, { required, ...props } = {}) => (
    <label className="block space-y-1.5 text-xs font-semibold text-foreground">
      <span>{label}{required && requiredMark}</span>
      <input type="text" {...props} disabled={formReadOnly} value={formData[key]} onChange={(e) => setField(key, e.target.value)} className={inputClass} />
    </label>
  );
  // Giá trị cũ không nằm trong danh sách vẫn được giữ làm một lựa chọn.
  const selectField = (key, label, options, onPick, required) => {
    const current = String(formData[key] ?? "");
    const all = !current || options.some((o) => o.value === current) ? options : [...options, { value: current, label: current }];
    return (
      <label className="block space-y-1.5 text-xs font-semibold text-foreground">
        <span>{label}{required && requiredMark}</span>
        <select value={current} disabled={formReadOnly} onChange={(e) => { setField(key, e.target.value); onPick?.(e.target.value); }} className={inputClass}>
          <option value="">Chưa chọn</option>
          {all.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    );
  };

  // ── Mở đơn ở cột giữa ─────────────────────────────────────────────────────
  const openSelected = async (id) => {
    selectedIdRef.current = id;
    setSelectedId(id);
    setIsSelectedLoading(true);
    setStatusMenuOpen(false);
    try {
      const detail = await apiGetClassRequestDetail(id, currentToken);
      if (selectedIdRef.current !== id) return;
      setSelected(detail);
      // Chỉ sửa được khi đơn của mình và đang xử lý (đang ghép lại: chỉ vài trường, backend khóa phần còn lại).
      const editable = detail.canOperate && detail.status === "WORKING";
      const rematchEditable = detail.canOperate && detail.status === "REMATCH";
      await handleOpenEdit(detail, editable ? "publish" : null, { inline: true, readOnly: !(editable || rematchEditable) });
    } catch (err) {
      showToast(err.message || "Không thể tải chi tiết đơn.", true);
    } finally {
      if (selectedIdRef.current === id) setIsSelectedLoading(false);
    }
  };

  /** Tải lại danh sách và đơn đang mở sau một thao tác. */
  const refreshAll = () => {
    loadData();
    if (selectedIdRef.current) openSelected(selectedIdRef.current);
  };

  const closeSelected = () => {
    selectedIdRef.current = null;
    setSelectedId(null);
    setSelected(null);
    setFormModal(null);
  };

  /** Đóng modal tạo mới rồi trả cột giữa về đơn đang mở. */
  const closeCreateModal = () => {
    setFormModal(null);
    if (selectedIdRef.current) openSelected(selectedIdRef.current);
  };

  const [searchParams, setSearchParams] = useSearchParams();
  const requestId = Number(searchParams.get("requestId")) || null;
  useEffect(() => {
    if (!requestId || requestId === selectedIdRef.current) return;
    // Mở từ thông báo hoặc tải lại trang: chỉ hiện đơn ở cột giữa, không đụng tới bộ lọc/tab đang xem.
    openSelected(requestId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  // Giữ đơn đang mở trên URL (?requestId=...) để tải lại trang vẫn mở đúng đơn đó.
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (selectedId) next.set("requestId", String(selectedId));
        else next.delete("requestId");
        return next;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Chuyển qua xem đơn khác thì tắt chế độ chỉnh sửa, tránh lẫn sang đơn mới.
  useEffect(() => {
    setIsEditMode(false);
  }, [selectedId]);

  // Tab "Của tôi / Chưa gán / Tất cả" nay là submenu ở sidebar, điều hướng bằng ?view=...
  const viewParam = searchParams.get("view");
  useEffect(() => {
    if (viewParam && VIEW_TABS.some((t) => t.key === viewParam)) setView(viewParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewParam]);

  const runAction = async (task, okMessage) => {
    setIsSubmitting(true);
    try {
      await task();
      showToast(okMessage);
    } catch (err) {
      showToast(err.message || "Thao tác thất bại.", true);
    } finally {
      setIsSubmitting(false);
      // Tải lại cả khi lỗi: đơn có thể vừa bị người khác nhận hoặc đổi trạng thái.
      refreshAll();
    }
  };

  const handleClaim = (req) => runAction(() => apiClaimClassRequest(req.id, currentToken), "Đã nhận xử lý đơn.");
  const handleStart = (req) => runAction(() => apiStartClassRequest(req.id, currentToken), "Đơn đã chuyển sang Đang xử lý.");
  const handleRelease = (req) => {
    setConfirmModal({
      open: true,
      title: "Trả đơn về Chưa gán",
      message: `Bạn trả đơn ${req.requestCode} về mục Chưa gán để lễ tân khác nhận chứ? Đơn sẽ về Chờ xử lý.`,
      confirmLabel: "Đồng ý",
      confirmTone: "blue",
      onConfirm: () => {
        closeConfirmModal();
        runAction(() => apiReleaseClassRequest(req.id, currentToken), "Đã trả đơn về mục Chưa gán.");
      },
    });
  };

  const handleUnpublish = (req, targetStatus) => {
    const toWorking = targetStatus === "WORKING";
    setConfirmModal({
      open: true,
      title: "Gỡ đăng tuyển",
      message: `Bạn gỡ đăng tuyển đơn ${req.requestCode} để sửa lại thông tin chứ? Gia sư đang ứng tuyển sẽ nhận được thông báo và không còn thấy tin đăng cho đến khi bạn đăng lại. Đơn sẽ chuyển về ${
        toWorking ? "Đang xử lý" : "Chờ xử lý"
      }.`,
      confirmLabel: "Đồng ý",
      confirmTone: "blue",
      onConfirm: () => {
        closeConfirmModal();
        runAction(
          () => apiUnpublishClassRequest(req.id, currentToken, targetStatus),
          `Đã gỡ đăng tuyển, lớp chuyển về ${toWorking ? "Đang xử lý" : "Chờ xử lý"}.`
        );
      },
    });
  };

  const requestStatusMeta = (req) => statusMeta[req.status] || { label: req.status, tone: "slate", icon: Info };

  /** Các bước chuyển trạng thái hợp lệ trong menu; Đã đăng / Ghép thành công tự nhảy khi Đăng lớp / Chọn gia sư. */
  const statusMenuItems = (req) => {
    if (!req.canOperate) return [];
    const items = [];
    if (req.status === "NEW") items.push({ key: "start", label: "Bắt đầu xử lý", icon: Pencil, run: () => handleStart(req) });
    if (req.status === "WORKING" && formModal?.mode === "edit" && formModal.next === "publish") {
      items.push({ key: "publish", label: "Duyệt & Đăng tin lớp", icon: Megaphone, run: () => handleFormSubmit(undefined, false) });
    }
    if (req.status === "OPEN") {
      items.push({ key: "unpublish-working", label: "Chuyển về Đang xử lý", icon: Undo2, run: () => handleUnpublish(req, "WORKING") });
      items.push({ key: "unpublish-new", label: "Chuyển về Chờ xử lý", icon: Undo2, run: () => handleUnpublish(req, "NEW") });
    }
    if (req.status === "TRIAL") {
      items.push({ key: "activate", label: "Xác nhận ghép thành công", icon: CheckCircle2, run: () => openActivateModal(req) });
      items.push({ key: "rematch", label: "Ghép lại", icon: RefreshCcw, run: () => handleOpenRematchModal(req) });
    }
    if (req.status !== "CANCELLED") {
      const cancelExpired = req.status === "MATCHED";
      items.push({ key: "cancel", label: "Hủy đơn", icon: XCircle, danger: true, disabled: cancelExpired, run: () => handleOpenCancel(req) });
    }
    return items;
  };

  const FLOW = ["NEW", "WORKING", "OPEN", "MATCHED"];
  const flowIndex = (status) => FLOW.indexOf(status === "REMATCH" ? "OPEN" : status === "TRIAL" ? "MATCHED" : status);

  /** Cột phải: người phụ trách, gia sư ứng tuyển, nguồn đơn, lịch sử. Dùng chung cho cột phải (lg) và cuối cột giữa (mobile). */
  const renderSidePanel = (req) => {
    const recruiting = isRecruiting(req);
    const pendingApps = (req.applications || []).filter((a) => a.status !== "TERMINATED");
    return (
      <div className="space-y-4 p-4">
        <SideSection title="Người phụ trách">
          {req.assignedStaffId ? (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {initialsOf(req.assignedStaffName)}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{req.assignedStaffName}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Lễ tân</div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
                <UserX size={16} />
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Chưa có người phụ trách</div>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {!isAdminRole && !req.canOperate && ["NEW", "WORKING"].includes(req.status) && (
              <Button size="sm" onClick={() => handleClaim(req)} disabled={isSubmitting} className="cursor-pointer active:scale-[0.98]">
                <Hand size={14} />
                <span>Nhận xử lý</span>
              </Button>
            )}
            {req.assignedStaffId && req.canOperate && !isAdminRole && (req.status === "NEW" || req.status === "WORKING") && (
              <Button size="sm" variant="outline" onClick={() => handleRelease(req)} disabled={isSubmitting} className="cursor-pointer active:scale-[0.98]">
                <Undo2 size={14} />
                <span>Trả về Chưa gán</span>
              </Button>
            )}
            {isAdminRole && (
              <AssignStaffMenu room={req} token={currentToken} onAssign={apiStaffAssignPosting} onAssigned={() => refreshAll()} />
            )}
          </div>
          {req.assignedStaffId && !req.canOperate && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Muốn đổi người phụ trách, nhờ Quản trị viên.</p>
          )}
        </SideSection>

        {(recruiting || pendingApps.length > 0) && (
          <SideSection title="Gia sư ứng tuyển" aside={pendingApps.length}>
            {pendingApps.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">Chưa có gia sư nào ứng tuyển.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {pendingApps.map((app) => (
                  <div key={app.applicationId} className="space-y-2 py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={app.tutorAvatarUrl} initials={initialsOf(app.tutorName)} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{app.tutorName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{formatTs(app.appliedAt)}</div>
                      </div>
                      {app.status !== "APPLIED" && <ApplicationStatusBadge status={app.status} />}
                    </div>
                    {app.message && <p className="text-xs italic text-slate-500 dark:text-slate-400">“{app.message}”</p>}
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => handlePreviewTutor(app)} disabled={previewLoadingId === app.applicationId} className="cursor-pointer">
                        {previewLoadingId === app.applicationId ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />}
                        <span>Xem hồ sơ</span>
                      </Button>
                      {req.canOperate && app.status === "APPLIED" && (
                        <Button size="sm" onClick={() => openCreateClassModal(req, app)} disabled={isSubmitting} className="cursor-pointer active:scale-[0.98]">
                          Tạo lớp
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {recruiting && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Bấm Tạo lớp, đơn tự chuyển sang Ghép thành công.</p>
            )}
          </SideSection>
        )}

        <SideSection title="Nguồn đơn">
          <Badge tone={req.source === "CONSULT" ? "violet" : "blue"}>
            {req.source === "CONSULT" ? "Phụ huynh gửi đơn nhận tư vấn" : req.source === "POSTING" ? "Phụ huynh đăng tin tìm gia sư" : "Lễ tân tạo hộ phụ huynh"}
          </Badge>
        </SideSection>

        <SideSection title="Lịch sử">
          <ol className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
            <li className="relative pl-3.5 before:absolute before:left-0 before:top-1.5 before:h-1.5 before:w-1.5 before:rounded-full before:bg-blue-500">
              <span className="font-medium text-slate-900 dark:text-white">Đơn được gửi</span>
              <br />
              {formatTs(req.createdAt)}
            </li>
            {(req.events || []).map((ev, i) => (
              <li key={i} className="relative pl-3.5 before:absolute before:left-0 before:top-1.5 before:h-1.5 before:w-1.5 before:rounded-full before:bg-blue-500">
                <span className="font-medium text-slate-900 dark:text-white">
                  {EVENT_LABEL[ev.action] || ev.action}
                  {(ev.action === "AUTO_ASSIGN" || ev.action === "TRANSFER") && ev.targetStaffName ? `: ${ev.targetStaffName}` : ""}
                </span>
                <br />
                {ev.actorName && ev.action !== "AUTO_ASSIGN" ? `${ev.actorName} · ` : ""}
                {formatTs(ev.createdAt)}
              </li>
            ))}
          </ol>
        </SideSection>
      </div>
    );
  };

  // Tab Tất cả: gom đơn theo lễ tân phụ trách; đơn chưa gán đứng riêng ở dưới, không gom.
  const groupedRequests = (() => {
    const unassigned = requests.filter((r) => !r.assignedStaffName);
    const byStaff = new Map();
    requests.filter((r) => r.assignedStaffName).forEach((r) => {
      if (!byStaff.has(r.assignedStaffName)) byStaff.set(r.assignedStaffName, []);
      byStaff.get(r.assignedStaffName).push(r);
    });
    const groups = [...byStaff.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], "vi"))
      .map(([name, items]) => ({ name, items }));
    return unassigned.length ? [...groups, { name: null, items: unassigned }] : groups;
  })();

  // Chọn một đơn (vd. mở từ thông báo) thì mở nhóm chứa đơn đó; sau đó người dùng vẫn đóng lại được.
  useEffect(() => {
    if (!selected) return;
    const key = selected.assignedStaffName || "__unassigned";
    setOpenGroups((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderRow = (req) => {
    const meta = requestStatusMeta(req);
    const active = req.id === selectedId;
    return (
      <button
        key={req.id}
        type="button"
        onClick={() => openSelected(req.id)}
        className={`flex w-full cursor-pointer items-center gap-3 border-b border-l-[3px] border-b-slate-200 px-4 py-2.5 text-left transition-colors dark:border-b-slate-800 ${
          active
            ? "border-l-blue-600 bg-blue-50 dark:border-l-blue-400 dark:bg-blue-950/30"
            : "border-l-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50"
        }`}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {initialsOf(req.parentName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">{req.parentName}</span>
            <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">{formatTs(req.createdAt)}</span>
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            <span className="shrink-0 truncate font-mono text-[11px] text-slate-400 dark:text-slate-500">{req.requestCode}</span>
          </div>
        </div>
      </button>
    );
  };

  /** Thông tin thêm theo trạng thái: tài khoản học sinh, gia sư phụ trách, hạn hủy, lý do hủy. */
  const renderExtras = (req) => (
    <>
      {req.classId && (
        <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          {req.classId && (
            <div className="font-semibold text-blue-600 dark:text-blue-400">
              Lớp học đã tạo: Mã #{req.classId} (Trạng thái: {req.classStatus})
            </div>
          )}
        </div>
      )}
      {["TRIAL", "MATCHED", "REMATCH"].includes(req.status) && (
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <UserCheck size={13} className="text-blue-600 dark:text-blue-400" /> Gia sư phụ trách
          </div>
          <div className="grid grid-cols-1 gap-2 text-slate-500 dark:text-slate-400 sm:grid-cols-2">
            <div>
              Gia sư:{" "}
              <strong className="text-slate-900 dark:text-white">
                {req.tutorName || ((req.status === "TRIAL" || req.status === "MATCHED") && req.lastTutorName) || "Không"}
              </strong>
            </div>
            {req.tutorId && <div>Mã gia sư: <strong className="font-mono text-slate-900 dark:text-white">#{req.tutorId}</strong></div>}
            {req.tutorEmail && <div>Email: <span className="text-slate-900 dark:text-white">{req.tutorEmail}</span></div>}
            {req.tutorPhone && <div>SĐT: <span className="font-mono text-slate-900 dark:text-white">{req.tutorPhone}</span></div>}
            {req.status === "REMATCH" && req.lastTutorName && (
              <div className="sm:col-span-2">Gia sư cũ (đã loại): <span className="text-slate-900 dark:text-white">{req.lastTutorName}</span></div>
            )}
          </div>
        </div>
      )}
      <CancelCountdown req={req} />
      {req.status === "CANCELLED" && req.cancelReason && (
        <div className="space-y-1 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/40 dark:text-rose-400">
          <div className="flex items-center gap-1.5 font-semibold">
            <XCircle size={14} /> Lý do hủy
          </div>
          <p className="leading-relaxed">{req.cancelReason}</p>
        </div>
      )}
    </>
  );

  const renderRequestForm = () => (
    <form onSubmit={handleFormSubmit} className="space-y-5">
      {formModal.mode !== "rematch" && (
        <FormSection
          title="Thông tin liên hệ Phụ huynh"
          step={1}
          icon={UserCheck}
          cols={3}
          aside={
            isInlineDetailEdit && isEditMode ? (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-400">
                Đang ở chế độ chỉnh sửa
              </span>
            ) : null
          }
        >
          {textField("parentName", "Họ tên phụ huynh", { required: true, maxLength: 100 })}
          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Số điện thoại<span className="text-rose-500"> *</span></span>
            <div className="relative flex items-center">
              <input type="tel" disabled={formReadOnly} value={formData.phone} onChange={(e) => setField("phone", e.target.value)}
                className={inputClass + " pr-16"} />
              <div className="absolute right-1.5 flex items-center gap-0.5">
                <CopyButton value={formData.phone} message="Đã sao chép số điện thoại!" onCopy={showToast} />
                {formData.phone && (
                  <a href={`tel:${cleanPhone(formData.phone)}`} title="Gọi điện ngay"
                    className="rounded-lg p-1.5 text-emerald-600 transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40">
                    <PhoneCall size={14} />
                  </a>
                )}
              </div>
            </div>
          </label>
          {formModal.mode === "edit" && formModal.item.parentId && formData.phone !== formModal.item.parentPhone && (
            <p className="text-[11px] text-amber-700 dark:text-amber-400 sm:col-span-2">
              Số này cũng là số đăng nhập của phụ huynh. Lưu xong, phụ huynh đăng nhập bằng số mới.
            </p>
          )}
          {formModal.mode === "edit" && !(formModal.item.source === "CONSULT" && !formModal.item.parentId) && (
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">
              <span>Email phụ huynh</span>
              <div className="relative flex items-center">
                <input type="email" disabled={formReadOnly} value={formData.parentEmail} onChange={(e) => setField("parentEmail", e.target.value)}
                  className={inputClass + " pr-9"} />
                <div className="absolute right-1.5">
                  <CopyButton value={formData.parentEmail} message="Đã sao chép Email!" onCopy={showToast} />
                </div>
              </div>
            </label>
          )}
          {formModal.mode === "edit" && formModal.item.source === "CONSULT" && (
            <div className="sm:col-span-2"><ParentAccountNotice detail={formModal.item} /></div>
          )}
        </FormSection>
      )}

      {phoneOwner && (
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 text-xs text-amber-700 dark:text-amber-400 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span>
              Số điện thoại này thuộc về phụ huynh <strong>{phoneOwner}</strong>. Hãy xác nhận lại với phụ
              huynh: nhầm số thì đổi số điện thoại, cùng gia đình thì dùng phụ huynh này.
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setFormData({ ...formData, parentName: phoneOwner });
              setPhoneOwner(null);
            }}
            className="cursor-pointer active:scale-[0.98]"
          >
            <UserCheck size={15} />
            <span>Dùng phụ huynh {phoneOwner}</span>
          </Button>
        </div>
      )}

      <FormSection title="Nội dung học tập" step={2} icon={BookOpen} cols={3}>
        {formModal.mode !== "rematch" &&
          selectField("grade", "Khối lớp / Đối tượng học", GRADE_OPTIONS)}
        <div className="space-y-1.5 sm:col-span-2">
          {textField("learningGoal", "Mục tiêu học tập", { maxLength: 255 })}
          {!formReadOnly && <PurposeHints value={formData.learningGoal} onSelect={(v) => setField("learningGoal", v)} />}
        </div>
      </FormSection>

      <FormSection title="Yêu cầu gia sư & Lịch học" step={3} icon={SlidersHorizontal} cols={3}>
        {selectField("tutorRequirement", "Yêu cầu gia sư", TUTOR_OPTIONS)}
        {formModal.mode === "edit" && selectField("genderRequirement", "Giới tính gia sư", GENDER_OPTIONS)}
        {formModal.mode === "edit" && selectField("durationType", "Loại lớp học", DURATION_OPTIONS, (value) => {
          const rate = defaultFee(feeRates, value);
          if (rate != null) setField("feePercentage", Number(rate));
        })}
        {formModal.mode !== "rematch" && (
          <div className="space-y-2 pt-1 sm:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-foreground">Khung thời gian có thể học</label>
              <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                {(() => {
                  const { days, shift } = parseAvailableTime(formData.preferredSchedule);
                  return `${days.length ? days.join(", ") : "Chưa chọn thứ"}${shift ? " · " + shift : ""}`;
                })()}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/40">
              <div className="flex flex-wrap items-center gap-1.5">
                {DAYS.map((day) => {
                  const { days, shift } = parseAvailableTime(formData.preferredSchedule);
                  const on = days.includes(day);
                  const next = DAYS.filter((d) => (d === day ? !on : days.includes(d)));
                  return (
                    <button key={day} type="button" aria-pressed={on} disabled={formReadOnly}
                      onClick={() => setField("preferredSchedule", availableTimeText(next, shift) || "")}
                      className={"cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] " + (on
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-500 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400")}>
                      {day}
                    </button>
                  );
                })}
              </div>
              <select aria-label="Buổi trong ngày" disabled={formReadOnly} className="!w-auto min-w-[140px] rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground outline-none disabled:opacity-60"
                value={parseAvailableTime(formData.preferredSchedule).shift}
                onChange={(e) => setField("preferredSchedule",
                  availableTimeText(parseAvailableTime(formData.preferredSchedule).days, e.target.value) || "")}>
                <option value="">Buổi trong ngày</option>
                {SHIFTS.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </div>
          </div>
        )}
      </FormSection>

      <FormSection title={formModal.mode === "edit" ? "Địa điểm và mô tả" : "Mô tả"} step={4} icon={MapPin}>
        {formModal.mode === "edit" && formData.teachingMode === "AT_HOME" && (
          <>
            {selectField("province", "Tỉnh / Thành phố", provincesAndDistricts.map((x) => ({ value: x.province, label: x.province })))}
            {textField("ward", "Phường / Xã", { maxLength: 100 })}
            <div className="sm:col-span-2">{textField("address", "Địa chỉ chi tiết", { maxLength: 255 })}</div>
          </>
        )}
        <label className="block space-y-1.5 text-xs font-semibold text-foreground sm:col-span-2">
          <span>
            {formModal.mode !== "create" && formModal.item?.source === "POSTING" ? "Yêu cầu đặc biệt về gia sư" : "Mô tả"}
            {formModal.mode === "create" && <span className="text-rose-500">*</span>}
          </span>
          <textarea rows={3} value={formData.classRequirement}
            disabled={formReadOnly} onChange={(e) => setField("classRequirement", e.target.value)} className={inputClass} />
        </label>
      </FormSection>

      {formError && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
          {formError}
        </p>
      )}

      {!formReadOnly && !isInlineDetailEdit && (
        <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-border">
          {formModal.mode === "edit" && (
            <Button type="button" variant="outline" disabled={isSubmitting}
              onClick={() => handleOpenCancel(formModal.item)}
              className="mr-auto cursor-pointer text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40 active:scale-[0.98]">
              <XCircle size={15} />
              <span>Hủy đơn</span>
            </Button>
          )}
          {!formModal.inline && (
            <Button type="button" variant="outline" onClick={closeCreateModal} disabled={isSubmitting} className="cursor-pointer">
              Đóng
            </Button>
          )}
          {nextActionOf(formModal.mode, false) && (
            <Button
              type="button"
              variant="secondary"
              onClick={(e) => handleFormSubmit(e, true)}
              disabled={isSubmitting}
              className="cursor-pointer active:scale-[0.98]"
            >
              <Save size={15} />
              <span>Lưu</span>
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting || !!phoneOwner} className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed">
            {isSubmitting ? <Loader2 size={15} className="animate-spin mr-1.5" /> : null}
            {nextActionOf(formModal.mode, false) === "publish" && <Megaphone size={15} />}
            <span>
              {formModal.mode === "create"
                ? "Tạo lớp"
                : nextActionOf(formModal.mode, false) === "publish"
                  ? "Đăng lớp"
                  : "Lưu thay đổi"}
            </span>
          </Button>
        </div>
      )}
    </form>
  );

  /** Form "Tạo mới lớp": theo đúng bố cục của form đăng tin phụ huynh (NewPostingModal), có thêm phần thông tin phụ huynh. */
  const renderCreateForm = () => (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className={postingSectionTitleClass}><UserCheck size={16} /><span>Thông tin phụ huynh</span></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={postingLabelClass}>Họ tên phụ huynh<PostingRequired /></label>
            <input className={postingInputClass} maxLength={100} value={formData.parentName}
              onChange={(e) => setField("parentName", e.target.value)} />
          </div>
          <div>
            <label className={postingLabelClass}>Số điện thoại<PostingRequired /></label>
            <div className="relative flex items-center">
              <input type="tel" className={postingInputClass + " pr-16"} value={formData.phone}
                onChange={(e) => setField("phone", e.target.value)} />
              <div className="absolute right-1.5 flex items-center gap-0.5">
                <CopyButton value={formData.phone} message="Đã sao chép số điện thoại!" onCopy={showToast} />
                {formData.phone && (
                  <a href={`tel:${cleanPhone(formData.phone)}`} title="Gọi điện ngay"
                    className="rounded-lg p-1.5 text-emerald-600 transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40">
                    <PhoneCall size={14} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
        {phoneOwner && (
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 text-xs text-amber-700 dark:text-amber-400 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>
                Số điện thoại này thuộc về phụ huynh <strong>{phoneOwner}</strong>. Hãy xác nhận lại với phụ
                huynh: nhầm số thì đổi số điện thoại, cùng gia đình thì dùng phụ huynh này.
              </span>
            </div>
            <Button type="button" size="sm" variant="outline"
              onClick={() => { setFormData({ ...formData, parentName: phoneOwner }); setPhoneOwner(null); }}
              className="cursor-pointer active:scale-[0.98]">
              <UserCheck size={15} />
              <span>Dùng phụ huynh {phoneOwner}</span>
            </Button>
          </div>
        )}
      </div>

      <hr className="border-slate-100 dark:border-slate-800" />

      <div className="space-y-4">
        <div className={postingSectionTitleClass}><BookOpen size={16} /><span>1. Nội dung học tập</span></div>
        <PostingSelect label="Khối lớp / Đối tượng học" required value={formData.grade}
          onChange={(v) => setField("grade", v)} placeholder="Chọn khối lớp hoặc đối tượng" options={GRADE_OPTIONS} />
        <div>
          <label className={postingLabelClass}>Mục tiêu học tập<PostingRequired /></label>
          <input className={postingInputClass} maxLength={255} value={formData.learningGoal}
            onChange={(e) => setField("learningGoal", e.target.value)}
            placeholder="VD: Lấy lại gốc ngữ pháp, luyện nói... hoặc chọn nhanh bên dưới" />
          <PurposeHints value={formData.learningGoal} onSelect={(v) => setField("learningGoal", v)} />
        </div>
      </div>

      <hr className="border-slate-100 dark:border-slate-800" />

      <div className="space-y-4">
        <div className={postingSectionTitleClass}><SlidersHorizontal size={16} /><span>2. Hình thức &amp; Yêu cầu gia sư</span></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PostingSelect label="Số buổi mỗi tuần" required value={String(formData.sessionsPerWeek || "")}
            onChange={(v) => setField("sessionsPerWeek", v)}
            options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: `${n} buổi / tuần` })).concat({ value: "5", label: "5+ buổi / tuần" })} />
          <PostingSelect label="Thời lượng 1 buổi" value={formData.sessionDurationMinutes}
            onChange={(v) => setField("sessionDurationMinutes", v)} placeholder="Chọn thời lượng" options={SESSION_DURATION_OPTIONS} />
          <div>
            <label className={postingLabelClass}>Học phí / buổi<PostingRequired /></label>
            <div className="relative">
              <input type="number" min={10000} step={10000} className={postingInputClass + " pr-14"}
                value={formData.pricePerSession} onChange={(e) => setField("pricePerSession", e.target.value)} />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">VNĐ</span>
            </div>
          </div>
          <PostingSelect label="Hình thức học" required value={formData.teachingMode}
            onChange={(v) => setField("teachingMode", v)} placeholder="Chọn hình thức" options={TEACHING_MODE_OPTIONS} />
          <PostingSelect label="Yêu cầu gia sư" value={formData.tutorRequirement}
            onChange={(v) => setField("tutorRequirement", v)} options={TUTOR_OPTIONS} />
          <div>
            <label className={postingLabelClass}>Tỷ lệ phí nhận lớp (%)</label>
            <input type="number" min={0} max={50} step={0.5} className={postingInputClass}
              value={formData.feePercentage} onChange={(e) => setField("feePercentage", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={postingLabelClass}>Yêu cầu giới tính gia sư</label>
            <div className="grid grid-cols-3 gap-2.5">
              {GENDER_OPTIONS.map((opt) => {
                const on = (formData.genderRequirement || "ANY") === opt.value;
                return (
                  <label key={opt.value} className="cursor-pointer">
                    <input type="radio" name="createGenderRequirement" value={opt.value} checked={on}
                      onChange={() => setField("genderRequirement", opt.value)} className="peer sr-only" />
                    <div className={"flex h-10 items-center justify-center rounded-xl border text-sm font-medium transition-all " + (on
                      ? "border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-400"
                      : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300")}>
                      {opt.label}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className={postingLabelClass + " mb-0"}>Khung thời gian có thể học</label>
            <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              {(() => {
                const { days, shift } = parseAvailableTime(formData.preferredSchedule);
                return `${days.length ? days.join(", ") : "Chưa chọn thứ"}${shift ? " · " + shift : ""}`;
              })()}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="flex flex-wrap items-center gap-1.5">
              {DAYS.map((day) => {
                const { days, shift } = parseAvailableTime(formData.preferredSchedule);
                const on = days.includes(day);
                const next = DAYS.filter((d) => (d === day ? !on : days.includes(d)));
                return (
                  <button key={day} type="button" aria-pressed={on}
                    onClick={() => setField("preferredSchedule", availableTimeText(next, shift) || "")}
                    className={"cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] " + (on
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-white text-slate-500 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400")}>
                    {day}
                  </button>
                );
              })}
            </div>
            <select aria-label="Buổi trong ngày" className="!w-auto min-w-[140px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              value={parseAvailableTime(formData.preferredSchedule).shift}
              onChange={(e) => setField("preferredSchedule",
                availableTimeText(parseAvailableTime(formData.preferredSchedule).days, e.target.value) || "")}>
              <option value="">Buổi trong ngày</option>
              {SHIFTS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>
        </div>
      </div>

      <hr className="border-slate-100 dark:border-slate-800" />

      <div className="space-y-4">
        <div className={postingSectionTitleClass}><MapPin size={16} /><span>3. Địa điểm học</span></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PostingSelect label="Tỉnh / Thành phố" required value={formData.province} placeholder="Chọn tỉnh / thành phố"
            onChange={(v) => setFormData((c) => ({ ...c, province: v, ward: "" }))}
            options={provincesAndDistricts.map((p) => ({ value: p.province, label: p.province }))} />
          <div>
            <label className={postingLabelClass}>Phường / Xã<PostingRequired /></label>
            <input className={postingInputClass} maxLength={100} placeholder="Nhập phường/xã..." value={formData.ward}
              onChange={(e) => setField("ward", e.target.value)} />
          </div>
        </div>
        <div>
          <label className={postingLabelClass}>
            Địa chỉ chi tiết (Số nhà, tên đường){formData.teachingMode === "AT_HOME" && <PostingRequired />}
          </label>
          <input className={postingInputClass} maxLength={255} placeholder="Ví dụ: Số 12, ngõ 45 đường Nguyễn Trãi..." value={formData.address}
            onChange={(e) => setField("address", e.target.value)} />
        </div>
      </div>

      <hr className="border-slate-100 dark:border-slate-800" />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className={postingSectionTitleClass}><Info size={16} /><span>4. Yêu cầu đặc biệt về gia sư</span></div>
          <span className="text-xs text-slate-400">Không bắt buộc</span>
        </div>
        <textarea rows={3} maxLength={1000} value={formData.classRequirement}
          onChange={(e) => setField("classRequirement", e.target.value)}
          placeholder="Mô tả yêu cầu lớp học, tính cách, chứng chỉ hoặc kinh nghiệm mong muốn của gia sư..."
          className={postingInputClass + " h-auto resize-none py-3"} />
      </div>

      {formError && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{formError}</p>}

      <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-border">
        <Button type="button" variant="outline" onClick={closeCreateModal} disabled={isSubmitting} className="cursor-pointer">
          Hủy bỏ
        </Button>
        <Button type="submit" disabled={isSubmitting || !!phoneOwner} className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed">
          {isSubmitting ? <Loader2 size={15} className="animate-spin mr-1.5" /> : null}
          <span>Tạo lớp</span>
        </Button>
      </div>
    </form>
  );

  return (
    <div className="flex h-full flex-col">
      {toastMessage && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm text-white shadow-xl animate-fade-in ${
            toastMessage.isError
              ? "bg-rose-600"
              : "border border-blue-200 bg-slate-900 dark:border-blue-900"
          }`}
        >
          {toastMessage.isError ? (
            <AlertCircle size={18} className="shrink-0" />
          ) : (
            <CheckCircle2 size={18} className="text-blue-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
          {toastMessage.isError && (
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="ml-1 cursor-pointer opacity-70 transition-opacity hover:opacity-100"
              aria-label="Đóng thông báo"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      <ConfirmModal
        open={!!successPopup}
        title="Thao tác thành công"
        message={successPopup || ""}
        confirmLabel="Đã hiểu"
        cancelLabel=""
        confirmTone="emerald"
        icon={CheckCircle2}
        onConfirm={() => setSuccessPopup(null)}
        onCancel={() => setSuccessPopup(null)}
      />

      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        confirmTone={confirmModal.confirmTone}
        onConfirm={confirmModal.onConfirm}
        onCancel={closeConfirmModal}
      />

      <div className="relative grid min-h-0 flex-1 overflow-hidden bg-white dark:bg-slate-900 lg:grid-cols-[340px_minmax(0,1fr)] 2xl:grid-cols-[340px_minmax(0,1fr)_320px]">
        {/* ── Cột trái: danh sách ── */}
        <section className={`${selectedId ? "hidden lg:flex" : "flex"} min-h-0 flex-col border-slate-200 dark:border-slate-800 lg:border-r`}>
          <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">Lớp cần gia sư</h1>
            <Button size="sm" onClick={handleOpenCreate} className="shrink-0 cursor-pointer active:scale-[0.98]">
              <PlusCircle size={15} />
              <span>Tạo mới lớp</span>
            </Button>
          </div>
          <div className="space-y-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã, phụ huynh, số điện thoại..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Lọc theo trạng thái"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            >
              {STATUS_FILTERS.map((f) => {
                const n = summary.counts?.[`${view}:${f.key}`];
                return <option key={f.key} value={f.key}>{n === undefined ? f.label : `${f.label} (${n})`}</option>;
              })}
            </select>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="space-y-px">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex animate-pulse gap-3 px-4 py-3">
                    <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                    </div>
                  </div>
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <ClipboardList className="mx-auto h-10 w-10 stroke-1 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">Không có yêu cầu nào</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {searchQuery ? "Không có đơn khớp từ khóa." : "Chưa có đơn nào trong mục này."}
                </p>
              </div>
            ) : (
              <>
                {view === "all"
                  ? groupedRequests.map((g) => {
                      const key = g.name || "__unassigned";
                      const open = openGroups.has(key);
                      return (
                        <div key={key}>
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => setOpenGroups((prev) => {
                              const next = new Set(prev);
                              if (next.has(key)) next.delete(key); else next.add(key);
                              return next;
                            })}
                            className="flex w-full cursor-pointer items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 text-left text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800/60"
                          >
                            <ChevronDown size={15} className={`shrink-0 transition-transform ${open ? "" : "-rotate-90"}`} />
                            {g.name
                              ? <UserCheck size={14} className="shrink-0 text-blue-600 dark:text-blue-400" />
                              : <UserX size={14} className="shrink-0 text-rose-600 dark:text-rose-400" />}
                            <span className="min-w-0 flex-1 truncate">{g.name || "Chưa gán"}</span>
                            <span className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-medium ${g.name
                              ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"}`}>{g.items.length}</span>
                          </button>
                          {open && (
                            <div className={`ml-4 border-l-2 ${g.name ? "border-blue-200 dark:border-blue-900/60" : "border-rose-200 dark:border-rose-900/60"}`}>
                              {g.items.map(renderRow)}
                            </div>
                          )}
                        </div>
                      );
                    })
                  : requests.map(renderRow)}
              </>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-xs dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Trang {page + 1} / {totalPages}</span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" disabled={page <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="cursor-pointer">
                  Trước
                </Button>
                <Button size="sm" variant="outline" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)} className="cursor-pointer">
                  Sau
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* ── Cột giữa: chi tiết và form ── */}
        <section className={`${selectedId ? "flex" : "hidden lg:flex"} min-h-0 min-w-0 flex-col border-slate-200 dark:border-slate-800 2xl:border-r`}>
          {!selectedId || (!selected && !isSelectedLoading) ? (
            <div className="m-auto px-6 py-16 text-center">
              <ClipboardList className="mx-auto h-10 w-10 stroke-1 text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">Chọn một yêu cầu để xem chi tiết</p>
            </div>
          ) : !selected ? (
            <div className="space-y-4 p-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
              ))}
            </div>
          ) : (
            <>
              <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeSelected}
                  className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
                  aria-label="Quay lại danh sách"
                >
                  <ArrowLeft size={18} />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-semibold text-slate-900 dark:text-white">{selected.parentName}</h2>
                    <Badge tone={requestStatusMeta(selected).tone}>{requestStatusMeta(selected).label}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{selected.requestCode}</span>
                    {" · "}
                    {selected.source === "CONSULT" ? "Yêu cầu tư vấn" : "Tin đăng tìm gia sư"}
                    {" · "}
                    {formatTs(selected.createdAt)}
                  </p>
                </div>
                {!isAdminRole && !selected.canOperate && ["NEW", "WORKING"].includes(selected.status) && (
                  <Button size="sm" onClick={() => handleClaim(selected)} disabled={isSubmitting} className="cursor-pointer active:scale-[0.98]">
                    <Hand size={15} />
                    <span>Nhận xử lý</span>
                  </Button>
                )}
                {isInlineDetailEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditMode) {
                        setIsEditMode(false);
                        openSelected(selected.id);
                      } else {
                        setIsEditMode(true);
                      }
                    }}
                    disabled={isSubmitting}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
                      isEditMode
                        ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-400"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {isEditMode ? <X size={14} /> : <Pencil size={14} className="text-slate-500" />}
                    <span>{isEditMode ? "Thoát sửa" : "Chỉnh sửa"}</span>
                  </button>
                )}
                {selected.assignedStaffId && !selected.canOperate && (
                  <Badge tone="slate">
                    <Lock size={12} className="mr-1 inline" />
                    Chỉ xem · do {selected.assignedStaffName} phụ trách
                  </Badge>
                )}
                {statusMenuItems(selected).length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setStatusMenuOpen((o) => !o)}
                      disabled={isSubmitting}
                      className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-xs shadow-blue-600/20 transition-all hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span>Trạng thái</span>
                      <ChevronDown size={15} />
                    </button>
                    {statusMenuOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setStatusMenuOpen(false)} />
                        <div className="absolute right-0 top-10 z-20 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                          <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Cập nhật tiến độ đơn</p>
                          {statusMenuItems(selected).map((item) => {
                            const dotTone = item.danger
                              ? "bg-rose-500"
                              : item.key === "activate"
                                ? "bg-emerald-500"
                                : item.key === "rematch"
                                  ? "bg-violet-500"
                                  : item.key === "start"
                                    ? "bg-amber-500"
                                    : item.key === "publish"
                                      ? "bg-indigo-500"
                                      : "bg-blue-500";
                            return (
                              <button
                                key={item.key}
                                type="button"
                                disabled={item.disabled}
                                onClick={() => { setStatusMenuOpen(false); item.run(); }}
                                className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 ${
                                  item.danger ? "text-rose-700 dark:text-rose-400" : "text-slate-700 dark:text-slate-200"
                                }`}
                              >
                                <span className={`h-2 w-2 shrink-0 rounded-full ${dotTone}`} />
                                <span>{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={toggleSide}
                  title="Mở bảng Phụ trách, Ghi chú & Ứng tuyển"
                  className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 2xl:hidden"
                >
                  <PanelRightOpen size={16} className="text-blue-600 dark:text-blue-400" />
                  <span>Xử lý & Ghi chú</span>
                  {(() => {
                    const pendingApps = (selected.applications || []).filter((a) => a.status !== "TERMINATED").length;
                    return pendingApps > 0 ? (
                      <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[10px] font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                        {pendingApps}
                      </span>
                    ) : null;
                  })()}
                </button>
              </header>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50 p-5 dark:bg-slate-950/40">
                {selected.status !== "CANCELLED" && (
                  <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between gap-1 overflow-x-auto">
                      {FLOW.map((k, i) => {
                        const cur = flowIndex(selected.status);
                        return (
                          <Fragment key={k}>
                            {i < cur ? (
                              <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                                  <Check size={12} />
                                </span>
                                <span>{statusMeta[k].label}</span>
                              </div>
                            ) : i === cur ? (
                              <div className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                                <span>
                                  {i + 1}. {statusMeta[k].label}
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-400 dark:text-slate-500">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] dark:bg-slate-800">
                                  {i + 1}
                                </span>
                                <span>{statusMeta[k].label}</span>
                              </div>
                            )}
                            {i < FLOW.length - 1 && (
                              <div className={`h-px min-w-[16px] flex-1 ${i < cur ? "bg-emerald-300 dark:bg-emerald-800" : "bg-slate-200 dark:bg-slate-700"}`} />
                            )}
                          </Fragment>
                        );
                      })}
                    </div>
                  </div>
                )}
                {formModal?.inline && formModal.item?.id === selected.id && (
                  <QuickSummaryStrip
                    fee={formData.pricePerSession}
                    feePercentage={formData.feePercentage}
                    sessionsPerWeek={formData.sessionsPerWeek}
                    sessionDurationMinutes={formData.sessionDurationMinutes}
                    teachingMode={formData.teachingMode}
                    editable={!formReadOnly}
                    onChange={{
                      fee: (v) => setField("pricePerSession", v),
                      feePercentage: (v) => setField("feePercentage", v),
                      sessionsPerWeek: (v) => setField("sessionsPerWeek", v),
                      sessionDurationMinutes: (v) => setField("sessionDurationMinutes", v),
                      teachingMode: (v) => setField("teachingMode", v),
                    }}
                  />
                )}
                {renderExtras(selected)}
                {formModal?.inline && formModal.item?.id === selected.id ? (
                  <div className="relative">
                    {renderRequestForm()}
                    {formModal.readOnly && formModal.item.status === "NEW" && formModal.item.canOperate && (
                      // Form đang khóa vì đơn còn Chờ xử lý: bấm vào đâu cũng nhắc lễ tân đổi trạng thái trước.
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label="Đơn đang chờ xử lý, cần bắt đầu xử lý trước khi chỉnh sửa"
                        className="absolute inset-0 z-[5] cursor-not-allowed rounded-2xl"
                        onClick={() => appToast.warning(WAITING_TOAST)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            appToast.warning(WAITING_TOAST);
                          }
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <div className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
                )}
              </div>

              {/* Thanh hành động chỉnh sửa: chỉ hiện khi đang bật "Chỉnh sửa", ghim dưới cùng ngoài vùng cuộn */}
              {isInlineDetailEdit && isEditMode && (
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                  <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Info size={16} className="text-blue-500" />
                    Bạn đang chỉnh sửa thông tin lớp{" "}
                    <strong className="text-slate-800 dark:text-slate-200">{selected.requestCode}</strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" disabled={isSubmitting}
                      onClick={() => handleOpenCancel(formModal.item)}
                      className="cursor-pointer text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40 active:scale-[0.98]">
                      <XCircle size={15} />
                      <span>Hủy đơn</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSubmitting}
                      onClick={() => { setIsEditMode(false); openSelected(selected.id); }}
                      className="cursor-pointer active:scale-[0.98]"
                    >
                      Hủy bỏ
                    </Button>
                    {nextActionOf(formModal.mode, false) && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={(e) => handleFormSubmit(e, true)}
                        disabled={isSubmitting}
                        className="cursor-pointer active:scale-[0.98]"
                      >
                        <Save size={15} />
                        <span>Lưu</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      disabled={isSubmitting || !!phoneOwner}
                      onClick={(e) => handleFormSubmit(e, false)}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : nextActionOf(formModal.mode, false) === "publish" ? <Megaphone size={15} /> : <Save size={15} />}
                      <span>{nextActionOf(formModal.mode, false) === "publish" ? "Đăng lớp" : "Lưu thay đổi"}</span>
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* ── Cột phải: phân công, ghi chú, ứng tuyển, lịch sử — drawer trượt < 2xl, ghim cố định từ 2xl ── */}
        <div
          onClick={toggleSide}
          className={`fixed inset-0 z-[55] bg-slate-900/30 backdrop-blur-[1px] 2xl:hidden ${showSide ? "" : "hidden"}`}
        />
        <aside
          className={`fixed inset-y-0 right-0 z-[56] w-[380px] max-w-[92vw] overflow-y-auto border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out dark:border-slate-800 dark:bg-slate-900 2xl:static 2xl:w-auto 2xl:translate-x-0 2xl:shadow-none ${
            showSide ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 2xl:hidden">
            <div className="flex items-center gap-2">
              <ClipboardList size={16} className="text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-bold text-slate-900 dark:text-white">Thông tin xử lý đơn</span>
            </div>
            <button type="button" onClick={toggleSide} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300">
              <X size={16} />
            </button>
          </div>
          {selected && renderSidePanel(selected)}
        </aside>
      </div>


      {/* ── MODAL: TẠO / SỬA LỚP ─────────────────────────────────────────────── */}
      {formModal && !formModal.inline && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6 text-card-foreground">
            <button
              type="button"
              onClick={closeCreateModal}
              className="absolute top-4 right-4 p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
            <div className="pr-8">
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                {formModal.mode === "create"
                  ? "Tạo mới Lớp cần gia sư"
                  : formModal.mode === "edit"
                    ? formModal.next === "publish"
                      ? "Tiếp nhận và xác nhận đơn"
                      : formModal.next === "confirm"
                        ? "Bổ sung thông tin và xác nhận đơn"
                        : "Bổ sung thông tin lớp"
                    : "Sửa thông tin lớp đang ghép lại"}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                {formModal.mode === "create"
                  ? "Giống hệt form đăng tin của phụ huynh, có thêm thông tin liên hệ phụ huynh. Thông tin này không công khai với gia sư."
                  : formModal.mode === "rematch"
                    ? "Khi đang ghép lại chỉ sửa được học phí, mục tiêu và yêu cầu gia sư. Gia sư đang ứng tuyển sẽ nhận được thông báo."
                    : `Đơn ${formModal.item.requestCode}${formModal.item.source === "CONSULT" ? " · Yêu cầu tư vấn" : ""}. Xác nhận với phụ huynh, sửa trực tiếp rồi lưu hoặc đăng lớp.`}
              </p>
            </div>

            {formModal.mode === "create" ? renderCreateForm() : renderRequestForm()}
          </div>
        </div>
      )}

      {/* ── MODAL: XEM TRƯỚC HỒ SƠ GIA SƯ ỨNG TUYỂN ───────────────────────── */}
      {previewTutor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={() => setPreviewTutor(null)}
        >
          <div
            className="fade-slide-in relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border p-5">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  src={previewTutor.avatarUrl}
                  initials={(previewTutor.fullName || "GS").substring(0, 2).toUpperCase()}
                  size="lg"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">{previewTutor.fullName}</h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Hồ sơ gia sư ứng tuyển</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTutor(null)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              <TutorDetailSections tutor={previewTutor} onPreviewImage={setPreviewImage} />
            </div>
            <div className="flex justify-end border-t border-border p-4">
              <Button variant="secondary" size="sm" onClick={() => setPreviewTutor(null)} className="cursor-pointer">
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}
      {previewImage && (
        <CredentialImagePreview url={previewImage} onClose={() => setPreviewImage(null)} />
      )}

      {/* ── MODAL: HỦY LỚP ─────────────────────────────────────── */}
      {cancelModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-5 text-card-foreground">
            <button
              type="button"
              onClick={() => setCancelModalItem(null)}
              className="absolute top-4 right-4 p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
            <div>
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <XCircle className="text-rose-500 w-5 h-5" />
                <span>Hủy lớp</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Lớp <strong>{cancelModalItem.requestCode}</strong> — {cancelModalItem.classRequirement || "Lớp cần gia sư"}.
              </p>
            </div>
            <form onSubmit={handleCancelSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Lý do hủy lớp <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Nhập lý do hủy lớp"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                />
              </div>
              {cancelError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {cancelError}
                </p>
              )}
              <div className="flex items-center justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setCancelModalItem(null)} disabled={isSubmitting} className="cursor-pointer">
                  Hủy thao tác
                </Button>
                <Button type="submit" disabled={isSubmitting || !cancelReason.trim()} className="bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer">
                  {isSubmitting ? <Loader2 size={15} className="animate-spin mr-1.5" /> : null}
                  <span>Đồng ý hủy</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: KẾT QUẢ DẠY THỬ KHÔNG THÀNH CÔNG ── */}
      {rematchModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-5 text-card-foreground">
            <button
              type="button"
              onClick={() => setRematchModalItem(null)}
              className="absolute top-4 right-4 p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>

            <div className="pr-8">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <RefreshCcw className="text-violet-500 w-5 h-5" />
                <span>Kết quả dạy thử không thành công</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Lớp <strong>{rematchModalItem.requestCode}</strong> — học sinh{" "}
                <strong>{rematchModalItem.studentName || rematchModalItem.parentName}</strong>, gia sư{" "}
                <strong>{rematchModalItem.tutorName || "chỉ định"}</strong>. Hãy hỏi ý kiến phụ huynh và chọn hướng xử lý.
              </p>
            </div>

            <form onSubmit={handleRematchSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    key: "rematch",
                    icon: RefreshCcw,
                    title: "Tìm gia sư khác",
                    desc: "Lớp chuyển \"Đang ghép lại\", gia sư hiện tại bị loại khỏi lớp, các gia sư từng ứng tuyển được quay lại.",
                    active: "border-violet-500 bg-violet-50 dark:bg-violet-950/40 ring-2 ring-violet-500/20",
                    iconTone: "text-violet-600 dark:text-violet-400",
                  },
                  {
                    key: "cancel",
                    icon: XCircle,
                    title: "Không tìm nữa",
                    desc: "Chuyển sang hủy lớp.",
                    active: "border-rose-500 bg-rose-50 dark:bg-rose-950/40 ring-2 ring-rose-500/20",
                    iconTone: "text-rose-600 dark:text-rose-400",
                  },
                ].map((opt) => {
                  const OptIcon = opt.icon;
                  const selected = rematchChoice === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRematchChoice(opt.key)}
                      aria-pressed={selected}
                      className={`text-left rounded-2xl border p-4 space-y-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                        selected ? opt.active : "border-border hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
                        <OptIcon size={16} className={opt.iconTone} />
                        <span>{opt.title}</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Lý do dạy thử không thành công <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={rematchReason}
                  onChange={(e) => setRematchReason(e.target.value)}
                  maxLength={1000}
                  placeholder="VD: Học sinh chưa hợp phương pháp dạy, phụ huynh muốn đổi gia sư có kinh nghiệm luyện thi..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                />
                <p className="text-[11px] text-muted-foreground">
                  Lý do sẽ được gửi kèm thông báo tới gia sư và học sinh.
                </p>
              </div>

              {rematchError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {rematchError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRematchModalItem(null)}
                  disabled={isSubmitting}
                  className="cursor-pointer"
                >
                  Hủy thao tác
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || !rematchReason.trim()}
                  className={`text-white font-bold cursor-pointer active:scale-[0.98] ${
                    rematchChoice === "cancel" ? "bg-rose-600 hover:bg-rose-700" : "bg-violet-600 hover:bg-violet-700"
                  }`}
                >
                  {isSubmitting ? <Loader2 size={15} className="animate-spin mr-1.5" /> : null}
                  <span>{rematchChoice === "cancel" ? "Tiếp tục hủy lớp" : "Chuyển sang ghép lại"}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activateReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-5 text-card-foreground">
            <button
              type="button"
              onClick={() => setActivateReq(null)}
              className="absolute top-4 right-4 p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>

            <div>
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <CheckCircle2 className="text-emerald-500 w-5 h-5" />
                <span>Xác nhận ghép thành công</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Lớp của học sinh <strong>{activateReq.studentName || activateReq.parentName}</strong> với gia sư{" "}
                <strong>{activateReq.tutorName || "chỉ định"}</strong> sẽ chuyển sang chính thức. Các khoản
                tiền được tính theo công thức, không nhập tay.
              </p>
            </div>

            {activateDetail?.trialReportOutcome === "FAILED" && (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 text-xs space-y-1.5">
                <div className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertCircle size={13} />
                  <span>Gia sư báo dạy thử không thành công</span>
                </div>
                <div className="text-amber-700/90 dark:text-amber-300/90">
                  Lý do từ gia sư: {activateDetail.trialReportNote || "—"}
                  {activateDetail.trialReportAt && (
                    <span className="block text-[11px] opacity-70 mt-0.5">
                      Báo cáo lúc {new Date(activateDetail.trialReportAt).toLocaleString("vi-VN")}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-amber-700/80 dark:text-amber-300/80">
                  Bạn có thể ghép lại hoặc hủy lớp sau khi xem xét lý do.
                </div>
              </div>
            )}

            {(activateDetail?.classId || activateReq.classId) && (
              <TuitionRequestPanel
                key={activateDetail?.classId || activateReq.classId}
                classId={activateDetail?.classId || activateReq.classId}
                reportedSuccess={activateDetail?.trialReportOutcome === "SUCCESS"}
                sessionsPerWeek={activateForm.sessionsPerWeek}
                pricePerSession={activateForm.pricePerSession}
                onLoaded={setActivateTuition}
              />
            )}

            {activateDetail && !activateTuition ? (
              <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/40 text-xs space-y-1.5">
                <div className="font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                  <Info size={13} />
                  <span>Khoản phí nhận lớp sẽ được tạo</span>
                </div>
                <div className="text-blue-700/90 dark:text-blue-300/90 space-y-0.5">
                  <div>
                    Công thức: tỷ lệ phí × số buổi/tuần × 4 × học phí/buổi (làm tròn nghìn đồng)
                  </div>
                  <div>
                    Tỷ lệ phí: <strong>{Number(activateForm.feePercentage) || 0}%</strong>
                    {" · "}Số buổi/tuần: <strong>{activateForm.sessionsPerWeek || activateDetail.classSessionsPerWeek || "chưa có"}</strong>
                    {" · "}Học phí:{" "}
                    <strong>{fmtVND(activateForm.pricePerSession || activateDetail.classPricePerSession || activateDetail.pricePerSession)}</strong>
                  </div>
                  <div>
                    {activateFee != null ? (
                      <>Số phí tính được: <strong className="text-emerald-600 dark:text-emerald-400">{fmtVND(activateFee)}</strong></>
                    ) : (
                      <>Chưa đủ thông tin tính phí — vui lòng bổ sung số buổi/tuần và học phí bên dưới.</>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleActivateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Số buổi / tuần</label>
                  <input
                    type="number"
                    min={1}
                    value={activateForm.sessionsPerWeek}
                    onChange={(e) => setActivateForm({ ...activateForm, sessionsPerWeek: e.target.value })}
                    placeholder={activateDetail?.classSessionsPerWeek || "VD: 2"}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Học phí / buổi (VNĐ)</label>
                  <input
                    type="number"
                    min={10000}
                    step={10000}
                    value={activateForm.pricePerSession}
                    onChange={(e) => setActivateForm({ ...activateForm, pricePerSession: e.target.value })}
                    placeholder={fmtVND(activateDetail?.classPricePerSession || activateDetail?.pricePerSession)}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Percent size={13} className="text-primary" />
                  Tỷ lệ phí nhận lớp (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={activateForm.feePercentage}
                  onChange={(e) => setActivateForm({ ...activateForm, feePercentage: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <p className="text-[11px] text-muted-foreground">
                  Chỉ sửa khi cần ghi đè tỷ lệ đang lưu trên lớp (mặc định 40%, dải 0–50).
                </p>
              </div>

              {activateError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {activateError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActivateReq(null)}
                  disabled={isSubmitting}
                  className="cursor-pointer"
                >
                  Hủy thao tác
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || (activateTuition != null && activateTuition.status !== "PAID")}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  {isSubmitting ? <Loader2 size={15} className="animate-spin mr-1.5" /> : null}
                  <span>Xác nhận ghép thành công</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {createClassTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-5 text-card-foreground">
            <button
              type="button"
              onClick={() => setCreateClassTarget(null)}
              className="absolute top-4 right-4 p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>

            <div>
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <UserCheck className="text-emerald-500 w-5 h-5" />
                <span>Tạo lớp</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Chốt thông tin để ghép lớp này với gia sư đã chọn. Đơn sẽ chuyển sang "Ghép thành công" và lớp bắt đầu dạy thử.
              </p>
            </div>

            <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-muted/30 p-3">
              <Avatar
                src={createClassTarget.application.tutorAvatarUrl}
                initials={initialsOf(createClassTarget.application.tutorName)}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-foreground">{createClassTarget.application.tutorName}</div>
                <div className="text-[11px] text-muted-foreground">Gia sư ứng tuyển lúc {formatTs(createClassTarget.application.appliedAt)}</div>
              </div>
            </div>

            <form onSubmit={handleSelectTutorSubmit} className="space-y-4">
              <div className="space-y-1.5">
                {createClassKids.length > 0 && (
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                    <span>Học sinh</span>
                    <select
                      value={createClassPickChoice}
                      onChange={(e) => {
                        const v = e.target.value;
                        setCreateClassChoice(v);
                        setCCField("studentName", v === "__new" ? "" : v);
                      }}
                      className={inputClass}
                    >
                      {createClassKids.map((k) => <option key={k} value={k}>{k} (đã có tài khoản)</option>)}
                      <option value="__new">Học sinh mới (chưa có tài khoản)</option>
                    </select>
                  </label>
                )}
                <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                  <span>Họ tên học sinh{requiredMark}</span>
                  <input
                    type="text"
                    maxLength={100}
                    readOnly={createClassPickChoice !== "__new" && createClassKids.length > 0}
                    value={createClassForm.studentName}
                    onChange={(e) => setCCField("studentName", e.target.value)}
                    className={inputClass}
                  />
                </label>
                <StudentRecordHint
                  detail={createClassDetail || createClassTarget.req}
                  name={createClassForm.studentName}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                  <span>Học phí / buổi (VNĐ)</span>
                  <input
                    type="number" min={10000} step={10000}
                    value={createClassForm.pricePerSession}
                    onChange={(e) => setCCField("pricePerSession", e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                  <span>Số buổi / tuần</span>
                  <select
                    value={createClassForm.sessionsPerWeek}
                    onChange={(e) => setCCField("sessionsPerWeek", e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Chọn</option>
                    {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} buổi</option>)}
                  </select>
                </label>
              </div>

              <div className="space-y-2">
                {createClassTarget.req.preferredSchedule && (
                  <p className="text-xs text-muted-foreground">
                    Lịch dự kiến ban đầu: {createClassTarget.req.preferredSchedule}
                  </p>
                )}
                <ScheduleFields
                  slots={createClassForm.scheduleSlots}
                  startDate={createClassForm.startDate}
                  inputClass={inputClass}
                  onSlotsChange={(scheduleSlots) => setCCField("scheduleSlots", scheduleSlots)}
                  onStartDateChange={(startDate) => setCCField("startDate", startDate)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                  <span>Hình thức học</span>
                  <select
                    value={createClassForm.teachingMode}
                    onChange={(e) => setCCField("teachingMode", e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Chọn</option>
                    {Object.entries(CLASS_MODE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                  <span>Loại lớp học</span>
                  <select
                    value={createClassForm.durationType}
                    onChange={(e) => setCCField("durationType", e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Chọn</option>
                    {DURATION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </label>
              </div>

              {createClassForm.teachingMode === "AT_HOME" && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                    <span>Tỉnh / Thành phố</span>
                    <select
                      value={createClassForm.province}
                      onChange={(e) => setCCField("province", e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Chọn</option>
                      {provincesAndDistricts.map((x) => <option key={x.province} value={x.province}>{x.province}</option>)}
                    </select>
                  </label>
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                    <span>Phường / Xã</span>
                    <input
                      type="text" maxLength={100}
                      value={createClassForm.ward}
                      onChange={(e) => setCCField("ward", e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <div className="col-span-2">
                    <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                      <span>Địa chỉ chi tiết</span>
                      <input
                        type="text" maxLength={255}
                        value={createClassForm.address}
                        onChange={(e) => setCCField("address", e.target.value)}
                        className={inputClass}
                      />
                    </label>
                  </div>
                </div>
              )}

              {createClassError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {createClassError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateClassTarget(null)}
                  disabled={isSubmitting}
                  className="cursor-pointer"
                >
                  Hủy thao tác
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  {isSubmitting ? <Loader2 size={15} className="animate-spin mr-1.5" /> : null}
                  <span>Tạo lớp</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default ClassRequestManagement;
