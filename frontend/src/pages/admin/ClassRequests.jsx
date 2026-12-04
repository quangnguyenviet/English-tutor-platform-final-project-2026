import { useState, useEffect, useCallback } from "react";
import {
  BookOpen,
  ClipboardList,
  Search,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Megaphone,
  Eye,
  PlusCircle,
  RotateCcw,
  X,
  Loader2,
  GraduationCap,
  Phone,
  MapPin,
  Percent,
  UserCheck,
  Pencil,
  Calendar,
  MessageSquare,
  Info,
  RefreshCcw,
  UserX,
  Hourglass,
} from "lucide-react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { provincesAndDistricts } from "../../data/vietnamLocations";
import PurposeHints from "../../components/messaging/PurposeHints";
import { CLASS_MODE_LABEL, apiStaffAssignPosting } from "../../lib/messagingApi";
import AssignStaffMenu from "../../components/messaging/AssignStaffMenu";
import {
  DAYS, DURATION_OPTIONS, GENDER_OPTIONS, GRADE_OPTIONS, SHIFTS, TUTOR_OPTIONS, availableTimeText, labelOf, parseAvailableTime,
} from "../../lib/postingOptions";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import StatCard from "../../components/ui/StatCard";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Avatar from "../../components/ui/Avatar";
import {
  CredentialImagePreview,
  TutorDetailSections,
} from "../../components/tutor/TutorDetailSections";
import { apiGetTutorDetail } from "../../lib/tutorApi";
import {
  apiGetClassRequests,
  apiGetClassRequestCounts,
  apiGetClassRequestDetail,
  apiGetClassApplications,
  apiCreateClassRequest,
  apiUpdateClassRequest,
  apiPublishClassRequest,
  apiSelectTutor,
  apiCompleteClassRequest,
  apiRematchClassRequest,
  apiCancelClassRequest,
  apiCheckParent,
  apiGetFeeRates,
} from "../../lib/staffClassRequestApi";
import { defaultFee, initialFee } from "../../lib/feeDefaults";

const statusMeta = {
  NEW: { label: "Chờ xử lý", tone: "amber", icon: Clock },
  OPEN: { label: "Đã đăng", tone: "blue", icon: Megaphone },
  TRIAL: { label: "Đang dạy thử", tone: "blue", icon: BookOpen },
  MATCHED: { label: "Ghép thành công", tone: "emerald", icon: CheckCircle2 },
  REMATCH: { label: "Đang ghép lại", tone: "violet", icon: RefreshCcw },
  CANCELLED: { label: "Đã hủy", tone: "slate", icon: XCircle },
};

const EMPTY_COUNTS = { new: 0, open: 0, trial: 0, matched: 0, rematch: 0, cancelled: 0, total: 0 };
const TAB_KEYS = ["new", "open", "trial", "matched", "rematch", "cancelled"];
const TAB_TITLES = {
  open: "Lớp đã đăng",
  new: "Lớp chờ xử lý",
  trial: "Lớp đang dạy thử",
  matched: "Lớp ghép thành công",
  rematch: "Lớp đang ghép lại",
  cancelled: "Lớp đã hủy",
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

/** Đếm ngược thời hạn hủy lớp đã ghép thành công (7 ngày kể từ ngày chính thức). */
function CancelCountdown({ req }) {
  if (req.status !== "MATCHED" || req.cancelDaysLeft == null) return null;
  const deadline = formatDate(req.cancelDeadline);
  if (req.cancelDaysLeft < 0) {
    return (
      <div className="flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <Hourglass size={13} className="shrink-0" />
        <span>Đã hết hạn hủy lớp từ sau ngày {deadline}.</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400">
      <Hourglass size={13} className="shrink-0" />
      <span>
        {req.cancelDaysLeft === 0 ? (
          <strong>Hôm nay là ngày cuối được hủy lớp.</strong>
        ) : (
          <>
            Còn <strong className="font-mono">{req.cancelDaysLeft}</strong> ngày để hủy lớp, đến hết ngày {deadline}.
          </>
        )}
      </span>
    </div>
  );
}


const fmtVND = (n) => (n ? Number(n).toLocaleString("vi-VN") + "₫" : "0₫");
const teachingLabel = (m) => (m ? (m === "ONLINE" ? "Trực tuyến (Online)" : "Tại nhà (Offline)") : "Chưa xác định");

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
  studentName: "",
  grade: "Lớp 10",
  learningGoal: "",
  classRequirement: "",
  sessionsPerWeek: 2,
  teachingMode: "ONLINE",
  pricePerSession: 300000,
  feePercentage: 40,
  preferredSchedule: "",
  tutorRequirement: "",
  genderRequirement: "",
  durationType: "",
  province: "",
  ward: "",
  address: "",
};

/** Các mục trong chi tiết đơn, đúng thứ tự 4 bước của form phụ huynh; chưa có thì vẫn hiện để lễ tân hỏi lại. */
const requestSections = (d) => [
  ["Thông tin con", [
    ["Họ tên học sinh", d.studentName],
    ["Khối lớp", d.grade],
    ["Mục đích học", d.learningGoal, true],
  ]],
  ["Yêu cầu gia sư", [
    ["Số buổi / tuần", d.sessionsPerWeek && `${d.sessionsPerWeek} buổi`],
    ["Giới tính gia sư", d.genderRequirement && labelOf(GENDER_OPTIONS, d.genderRequirement)],
    ["Yêu cầu gia sư", d.tutorRequirement && labelOf(TUTOR_OPTIONS, d.tutorRequirement), true],
  ]],
  ["Lớp học", [
    ["Hình thức học", d.teachingMode && teachingLabel(d.teachingMode)],
    ["Loại lớp học", d.durationType && labelOf(DURATION_OPTIONS, d.durationType)],
    ["Học phí / buổi", d.pricePerSession && fmtVND(d.pricePerSession)],
    ["Tỷ lệ phí", `${d.feePercentage ?? 40}%`],
    ["Thời gian có thể học", d.preferredSchedule, true],
  ]],
  ["Địa điểm và mô tả", [
    ["Tỉnh / Thành phố", d.province],
    ["Phường / Xã", d.ward],
    ["Địa chỉ chi tiết", d.address, true],
    ["Mô tả", d.classRequirement, true],
  ]],
];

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

const inputClass =
  "w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

const PHONE_PATTERN = /^(0|\+84|84)(3|5|7|8|9)\d{8}$/;
const cleanPhone = (phone) => phone.replace(/[\s.\-()]/g, "");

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

function FormSection({ title, children }) {
  return (
    <fieldset className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
      <legend className="px-1 text-[11px] font-bold uppercase tracking-wider text-foreground">{title}</legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
    </fieldset>
  );
}

export function ClassRequestManagement() {
  const { token, session } = useAuth();
  const currentToken = token || session?.token;
  const { tab } = useParams();
  const navigate = useNavigate();
  const statusFilter = TAB_KEYS.includes(tab) ? tab : "new";

  const [requests, setRequests] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modal tạo/sửa lớp: mode "create" | "edit" (chờ xử lý) | "rematch" (đang ghép lại)
  const [formModal, setFormModal] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  // Tên phụ huynh đang giữ SĐT vừa nhập, khi khác họ tên trong form
  const [phoneOwner, setPhoneOwner] = useState(null);

  // Modal chi tiết
  const [detailModalItem, setDetailModalItem] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);

  // Modal danh sách gia sư ứng tuyển
  const [applicationsModal, setApplicationsModal] = useState(null); // { request, items }
  const [isApplicationsLoading, setIsApplicationsLoading] = useState(false);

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
  const [activateDetail, setActivateDetail] = useState(null);
  const [activateForm, setActivateForm] = useState({ sessionsPerWeek: "", pricePerSession: "", feePercentage: 40 });
  const [activateError, setActivateError] = useState("");

  const [confirmModal, setConfirmModal] = useState({ open: false });
  const [toastMessage, setToastMessage] = useState(null);
  const [successPopup, setSuccessPopup] = useState(null);
  const [previewTutor, setPreviewTutor] = useState(null);
  const [previewLoadingId, setPreviewLoadingId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const showToast = (msg, isError = false) => {
    setToastMessage({ text: msg, isError });
    setTimeout(() => setToastMessage(null), 3500);
  };
  const closeConfirmModal = () => setConfirmModal((prev) => ({ ...prev, open: false, onConfirm: null }));

  // Chờ ngừng gõ rồi mới kiểm tra, kết quả cũ bị bỏ khi người dùng đã nhập tiếp.
  useEffect(() => {
    const phone = cleanPhone(formData.phone);
    const parentName = formData.parentName.trim();
    if (formModal?.mode !== "create" || !parentName || !PHONE_PATTERN.test(phone)) {
      setPhoneOwner(null);
      return undefined;
    }
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const result = await apiCheckParent(phone, parentName, currentToken);
        if (active) setPhoneOwner(result.exists && !result.nameMatches ? result.parentName : null);
      } catch {
        // Không kiểm tra được thì không chặn, backend vẫn kiểm tra khi lưu.
        if (active) setPhoneOwner(null);
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [formModal?.mode, formData.phone, formData.parentName, currentToken]);

  // Đổi menu con (đổi tab) thì quay về trang đầu và xóa ô tìm kiếm.
  useEffect(() => {
    setPage(0);
    setSearchQuery("");
  }, [statusFilter]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [listRes, countsRes] = await Promise.all([
        apiGetClassRequests({ tab: statusFilter, keyword: searchQuery, sort, page, size: 20, token: currentToken }),
        apiGetClassRequestCounts(currentToken).catch(() => EMPTY_COUNTS),
      ]);
      setRequests(listRes.items || []);
      setTotalPages(listRes.totalPages || 1);
      if (countsRes) {
        setCounts(countsRes);
        window.dispatchEvent(new CustomEvent("class-requests-updated", { detail: countsRes }));
      }
    } catch (err) {
      showToast(err.message || "Không thể tải danh sách lớp cần gia sư.", true);
    } finally {
      setIsLoading(false);
    }
  }, [currentToken, statusFilter, searchQuery, sort, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    loadData();
  };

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

  /** next: "publish" | "confirm" khi mở từ nút Đăng lớp / Xác nhận đơn, form lưu xong sẽ chuyển trạng thái luôn. */
  const handleOpenEdit = async (req, next = null) => {
    setFormError("");
    let item = req;
    try {
      item = (await apiGetClassRequestDetail(req.id, currentToken)) || req;
    } catch {
      // Không tải được chi tiết vẫn cho nhập với dữ liệu sẵn có trên hàng.
    }
    setFormData({
      ...INITIAL_FORM,
      parentName: item.parentName || "",
      phone: item.parentPhone || "",
      parentEmail: item.parentEmail || "",
      parentAddress: item.parentAddress || "",
      studentName: item.studentName || "",
      grade: item.grade || "",
      learningGoal: item.learningGoal || "",
      classRequirement: item.classRequirement || "",
      sessionsPerWeek: item.sessionsPerWeek || "",
      teachingMode: item.teachingMode || "",
      pricePerSession: item.pricePerSession || "",
      // Chỉ đơn chờ xử lý mới lấy mức mặc định; lớp đã đăng giữ nguyên phí đã chốt.
      feePercentage: item.status === "NEW" ? initialFee(item.feePercentage, feeRates, item.durationType) : item.feePercentage ?? 40,
      preferredSchedule: item.preferredSchedule || "",
      tutorRequirement: item.tutorRequirement || "",
      genderRequirement: item.genderRequirement || "",
      durationType: item.durationType || "",
      province: item.province || "",
      ward: item.ward || "",
      address: item.address || "",
    });
    setFormModal({ mode: req.status === "REMATCH" ? "rematch" : "edit", item, next });
  };

  const validateForm = (mode, next = null) => {
    const draft = mode === "edit" && next !== "publish";
    if (!draft && !formData.pricePerSession) return "Vui lòng nhập học phí mỗi buổi.";
    if (formData.pricePerSession && Number(formData.pricePerSession) < 10000) return "Học phí mỗi buổi phải lớn hơn 10.000₫.";
    if (mode === "rematch") return "";
    if (!formData.parentName.trim()) return "Vui lòng nhập họ tên phụ huynh.";
    if (!draft && !formData.studentName.trim()) return "Vui lòng nhập họ tên học sinh.";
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
      if (!formData.classRequirement.trim()) return "Vui lòng nhập yêu cầu lớp học.";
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
                  "parentName", "studentName", "grade", "learningGoal", "classRequirement",
                  "teachingMode", "preferredSchedule", "tutorRequirement",
                ]),
                phone: cleanPhone(formData.phone),
                sessionsPerWeek: Number(formData.sessionsPerWeek) || null,
                pricePerSession: Number(formData.pricePerSession),
                feePercentage: Number(formData.feePercentage) || defaultFee(feeRates, "") || 40,
              },
              currentToken
            );
            setSuccessPopup(`Đã tạo lớp cho học sinh ${formData.studentName}. Lớp đang ở mục "Chờ xử lý".`);
          } else if (mode === "rematch") {
            const payload = buildPayload(["classRequirement", "learningGoal", "tutorRequirement"]);
            if (formData.pricePerSession) payload.pricePerSession = Number(formData.pricePerSession);
            await apiUpdateClassRequest(formModal.item.id, payload, currentToken);
            showToast("Đã cập nhật thông tin lớp, gia sư đang ứng tuyển sẽ nhận được thông báo.");
          } else {
            const payload = buildPayload([
              "parentName", "parentEmail", "parentAddress", "studentName", "grade", "learningGoal",
              "classRequirement", "teachingMode", "preferredSchedule", "tutorRequirement",
              "genderRequirement", "durationType", "province", "ward", "address",
            ]);
            const { item } = formModal;
            if (formData.phone && cleanPhone(formData.phone) !== item.parentPhone) {
              payload.contactPhone = cleanPhone(formData.phone);
            }
            if (next === "publish" && !payload.classRequirement) {
              payload.classRequirement = `Tìm gia sư tiếng Anh 1 kèm 1 - ${payload.learningGoal || payload.studentName}`;
            }
            if (formData.pricePerSession) payload.pricePerSession = Number(formData.pricePerSession);
            if (formData.sessionsPerWeek) payload.sessionsPerWeek = Number(formData.sessionsPerWeek);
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
          loadData();
        } catch (err2) {
          setFormError(err2.message || "Thao tác thất bại.");
        } finally {
          setIsSubmitting(false);
        }
      },
    });
  };

  // ── Đăng lớp (Chờ xử lý → Đã đăng): mở form bổ sung thông tin, lưu xong đăng luôn ──
  const handlePublish = (req) => handleOpenEdit(req, "publish");

  const accountNote = (result) =>
    result?.initialPassword
      ? ` Tài khoản học sinh: tên đăng nhập "${result.studentUsername}", mật khẩu mặc định "${result.initialPassword}". Vui lòng bàn giao cho gia đình, học sinh sẽ phải đổi mật khẩu ở lần đăng nhập đầu tiên.`
      : result?.studentUsername
        ? ` Học sinh đăng nhập bằng tài khoản hiện có: "${result.studentUsername}".`
        : "";

  // ── Xác nhận lớp có gia sư chỉ định → Đang dạy thử: bổ sung thông tin rồi xác nhận ──

  // ── Danh sách gia sư ứng tuyển + Chọn gia sư (UC-REC-03) ──────────────────
  const handleOpenApplications = async (req) => {
    setApplicationsModal({ request: req, items: [] });
    setIsApplicationsLoading(true);
    try {
      const items = await apiGetClassApplications(req.id, currentToken);
      setApplicationsModal({ request: req, items: items || [] });
    } catch (err) {
      showToast(err.message || "Không thể tải danh sách gia sư ứng tuyển.", true);
      setApplicationsModal(null);
    } finally {
      setIsApplicationsLoading(false);
    }
  };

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

  const handleSelectTutor = (application) => {
    const req = applicationsModal.request;
    setConfirmModal({
      open: true,
      title: "Chọn gia sư",
      message: `Bạn xác nhận chọn gia sư ${application.tutorName} cho lớp này chứ? Lớp sẽ chuyển sang "Đang dạy thử".`,
      confirmLabel: "Đồng ý",
      confirmTone: "emerald",
      onConfirm: async () => {
        closeConfirmModal();
        setIsSubmitting(true);
        try {
          const selected = await apiSelectTutor(req.id, application.applicationId, currentToken);
          setApplicationsModal(null);
          setSuccessPopup(
            `Đã chọn gia sư ${application.tutorName}! Lớp đã chuyển sang "Đang dạy thử" và đã gửi thông báo tới gia sư.${accountNote(selected)}`
          );
          loadData();
        } catch (err) {
          showToast(err.message || "Chọn gia sư thất bại.", true);
        } finally {
          setIsSubmitting(false);
        }
      },
    });
  };

  const openActivateModal = async (req) => {
    setActivateReq(req);
    setActivateDetail(null);
    setActivateError("");
    setActivateForm({ sessionsPerWeek: "", pricePerSession: "", feePercentage: req.feePercentage ?? 40 });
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
        `Lớp của học sinh ${activateReq.studentName || activateReq.parentName} đã hoàn tất dạy thử và chuyển sang trạng thái "Ghép thành công". Lớp học chính thức (ACTIVE) đã được kích hoạt, khoản phí nhận lớp đã được tạo và thông báo đã gửi tới gia sư ${activateReq.tutorName} cùng học sinh.`
      );
      loadData();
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
          navigate("../rematch", { relative: "path" });
          setPage(0);
          setSuccessPopup(
            `Lớp của học sinh ${item.studentName || item.parentName} đã chuyển sang "Đang ghép lại" và mở lại cho gia sư khác ứng tuyển.`
          );
          loadData();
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
          loadData();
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
  const textField = (key, label, { required, ...props } = {}) => (
    <label className="block space-y-1.5 text-xs font-semibold text-foreground">
      <span>{label}{required && requiredMark}</span>
      <input type="text" {...props} value={formData[key]} onChange={(e) => setField(key, e.target.value)} className={inputClass} />
    </label>
  );
  // Giá trị cũ không nằm trong danh sách vẫn được giữ làm một lựa chọn.
  const selectField = (key, label, options, onPick) => {
    const current = String(formData[key] ?? "");
    const all = !current || options.some((o) => o.value === current) ? options : [...options, { value: current, label: current }];
    return (
      <label className="block space-y-1.5 text-xs font-semibold text-foreground">
        <span>{label}</span>
        <select value={current} onChange={(e) => { setField(key, e.target.value); onPick?.(e.target.value); }} className={inputClass}>
          <option value="">Chưa chọn</option>
          {all.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    );
  };

  const handleViewDetail = async (req) => {
    if (req.status === "NEW") {
      handleOpenEdit(req, "publish");
      return;
    }
    setDetailModalItem(req);
    setIsDetailLoading(true);
    try {
      const detail = await apiGetClassRequestDetail(req.id, currentToken);
      if (detail?.status === "NEW") {
        // Mở từ thông báo chỉ biết id: biết trạng thái rồi mới chuyển sang form.
        setDetailModalItem(null);
        handleOpenEdit(detail, "publish");
      } else if (detail) setDetailModalItem(detail);
    } catch {
      // Dùng dữ liệu summary sẵn có
    } finally {
      setIsDetailLoading(false);
    }
  };

  const [searchParams, setSearchParams] = useSearchParams();
  const requestId = Number(searchParams.get("requestId")) || null;
  useEffect(() => {
    if (!requestId) return;
    handleViewDetail({ id: requestId });
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  const activeCount = counts[statusFilter] ?? 0;

  const isAdmin = session?.role === "admin";

  /** Người phụ trách tin phụ huynh đăng; Quản trị viên được gán hoặc đổi. */
  const renderOwner = (req) => {
    if (req.source !== "POSTING") return null;
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Lễ tân phụ trách: <strong className="text-slate-900 dark:text-white">{req.assignedStaffName || "Chưa phân công"}</strong></span>
        {isAdmin && (
          <AssignStaffMenu room={req} token={currentToken} onAssign={apiStaffAssignPosting}
            onAssigned={(owner) => {
              setDetailModalItem((current) => (current?.id === req.id ? { ...current, ...owner } : current));
              loadData();
            }} />
        )}
      </div>
    );
  };

  /** Nút thao tác theo trạng thái lớp, dùng chung cho thẻ lớp và modal chi tiết. */
  const renderActions = (req, widthClass = "") => {
    if (!req.canOperate) {
      return req.status
        ? <p className={`${widthClass} text-xs text-slate-500 dark:text-slate-400`}>Chỉ xem: tin do lễ tân khác phụ trách.</p>
        : null;
    }
    const run = (handler) => () => {
      setDetailModalItem(null);
      handler(req);
    };
    const pendingCount =
      req.pendingApplicationCount ?? req.applications?.filter((a) => a.status === "APPLIED").length ?? 0;
    const cancelExpired = req.status === "MATCHED" && req.cancellable === false;
    return (
      <>
        {req.status === "REMATCH" && (
          <Button
            size="sm"
            variant="outline"
            onClick={run(handleOpenEdit)}
            disabled={isSubmitting}
            className={`${widthClass} justify-center cursor-pointer text-xs active:scale-[0.98]`}
          >
            <Pencil size={15} />
            <span>Sửa thông tin</span>
          </Button>
        )}
        {req.status === "NEW" && (
          <Button
            size="sm"
            onClick={run(handlePublish)}
            disabled={isSubmitting}
            className={`${widthClass} justify-center bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer shadow-xs active:scale-[0.98]`}
          >
            <Megaphone size={15} />
            <span>Đăng lớp</span>
          </Button>
        )}
        {isRecruiting(req) && (
          <Button
            size="sm"
            onClick={run(handleOpenApplications)}
            disabled={isSubmitting || pendingCount === 0}
            title={pendingCount === 0 ? "Chưa có gia sư ứng tuyển" : "Xem danh sách gia sư ứng tuyển"}
            className={`${widthClass} justify-center bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer shadow-xs active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Users size={15} />
            <span>Danh sách ứng tuyển</span>
          </Button>
        )}
        {req.status === "TRIAL" && (
          <>
            <Button
              size="sm"
              onClick={run(openActivateModal)}
              disabled={isSubmitting}
              className={`${widthClass} justify-center bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer shadow-xs active:scale-[0.98]`}
            >
              <CheckCircle2 size={15} />
              <span>Xác nhận ghép thành công</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={run(handleOpenRematchModal)}
              disabled={isSubmitting}
              className={`${widthClass} justify-center text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-950/40 border-violet-200 dark:border-violet-800/60 cursor-pointer text-xs active:scale-[0.98]`}
            >
              <RefreshCcw size={15} />
              <span>Ghép lại</span>
            </Button>
          </>
        )}
        {req.status !== "CANCELLED" && (
          <Button
            size="sm"
            variant="outline"
            onClick={run(handleOpenCancel)}
            disabled={isSubmitting || cancelExpired}
            title={cancelExpired ? "Đã quá 7 ngày kể từ khi ghép thành công" : undefined}
            className={`${widthClass} justify-center text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 cursor-pointer text-xs active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent`}
          >
            <XCircle size={15} />
            <span>Hủy lớp</span>
          </Button>
        )}
      </>
    );
  };

  return (
    <div className="space-y-6">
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

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <PageHeader
            eyebrow="Quản lý lớp cần gia sư"
            title={TAB_TITLES[statusFilter]}
            description="Tiếp nhận yêu cầu của phụ huynh, chỉ định hoặc đăng tuyển gia sư, theo dõi dạy thử và ghép lớp."
            className="mb-3"
          />
          <Button
            onClick={handleOpenCreate}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-4 py-2.5 rounded-xl inline-flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <PlusCircle size={18} />
            <span>Tạo mới lớp</span>
          </Button>
        </div>
      </div>

      {(() => {
        const meta = statusMeta[statusFilter.toUpperCase()];
        const hints = {
          new: "Cần gọi lại phụ huynh",
          open: "Gia sư đang ứng tuyển",
          trial: "Gia sư đang dạy thử",
          matched: "Đã chính thức",
          rematch: "Dạy thử chưa thành công",
          cancelled: "Phụ huynh hủy / không ghép",
        };
        return (
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <StatCard icon={meta.icon} label={meta.label} value={activeCount} hint={hints[statusFilter]} tone={meta.tone} />
          </div>
        );
      })()}

      <Card padded={false} className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
              className="rounded-xl border border-border bg-background py-2 px-2.5 text-xs text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              title="Sắp xếp"
            >
              <option value="newest">Mới nhất</option>
              <option value="oldest">Đăng sớm nhất</option>
              <option value="applications">Nhiều gia sư ứng tuyển</option>
            </select>
            <div className="relative min-w-0 w-full flex-1 basis-full sm:basis-64 sm:w-64">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo PH, SĐT, HS, gia sư, mã lớp..."
                className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" className="cursor-pointer">
              Tìm
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setPage(0);
                loadData();
              }}
              title="Làm mới"
              className="cursor-pointer"
            >
              <RotateCcw size={14} />
            </Button>
          </form>
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-2xl border border-border bg-card p-6 animate-pulse space-y-4">
              <div className="h-6 w-1/3 bg-muted rounded-md" />
              <div className="h-4 w-2/3 bg-muted rounded-md" />
              <div className="h-4 w-1/2 bg-muted rounded-md" />
            </div>
          ))}
        </div>
      ) : requests.length === 0 ? (
        <Card className="text-center py-16 space-y-3">
          <ClipboardList className="w-12 h-12 text-muted-foreground mx-auto stroke-1" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-foreground">Không có lớp cần gia sư nào</h3>
            <p className="text-xs text-muted-foreground">
              {searchQuery ? "Không có lớp khớp từ khóa tìm kiếm." : "Chưa có lớp cần gia sư nào trong mục này."}
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const meta = statusMeta[req.status] || { label: req.status, tone: "slate", icon: Info };
            const StatusIcon = meta.icon || Info;
            const appCount = req.applicationCount || 0;
            const isRematch = req.status === "REMATCH";
            const hasClass = req.status === "TRIAL" || req.status === "MATCHED";
            return (
              <div
                key={req.id}
                className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs hover:border-primary/40 hover:shadow-md transition-all space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                        {req.requestCode}
                      </span>
                      <h3 className="text-base font-bold text-foreground tracking-tight">
                        {req.classRequirement || "Lớp cần gia sư"}
                      </h3>
                      <Badge tone={meta.tone}>
                        <StatusIcon size={12} className="mr-1 inline" />
                        {meta.label}
                      </Badge>
                      {(isRecruiting(req) || appCount > 0) && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                          <Users size={12} /> {appCount} gia sư ứng tuyển
                        </span>
                      )}
                    </div>

                    <div className={`grid grid-cols-1 sm:grid-cols-2 ${hasClass ? "xl:grid-cols-4" : "xl:grid-cols-3"} gap-3 text-xs pt-1`}>
                      <div className="p-2.5 rounded-xl bg-muted/40 border border-border/70 space-y-1">
                        <div className="text-muted-foreground font-semibold flex items-center gap-1.5">
                          <Phone size={13} className="text-primary shrink-0" />
                          <span>Phụ huynh:</span>
                        </div>
                        <div className="font-bold text-foreground truncate">{req.parentName}</div>
                        {req.source === "CONSULT" && <Badge tone="violet">Yêu cầu tư vấn</Badge>}
                        <div className="text-muted-foreground font-mono">{req.parentPhone}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-muted/40 border border-border/70 space-y-1">
                        <div className="text-muted-foreground font-semibold flex items-center gap-1.5">
                          <GraduationCap size={13} className="text-primary shrink-0" />
                          <span>Học sinh:</span>
                        </div>
                        <div className="font-bold text-foreground truncate">{req.studentName || "Chưa cập nhật"}</div>
                        <div className="text-muted-foreground">{req.grade || "Chưa chọn khối"}</div>
                      </div>
                      {hasClass && (
                      <div className="p-2.5 rounded-xl bg-muted/40 border border-border/70 space-y-1">
                        <div className="text-muted-foreground font-semibold flex items-center gap-1.5">
                          <UserCheck size={13} className="text-primary shrink-0" />
                          <span>Gia sư phụ trách:</span>
                        </div>
                        <div className="font-bold text-foreground truncate">
                          {req.tutorName || req.lastTutorName || "Không"}
                        </div>
                        <div className="text-muted-foreground">
                          {(req.tutorId || req.lastTutorId) && `ID: #${req.tutorId || req.lastTutorId}`}
                        </div>
                      </div>
                      )}
                      <div className="p-2.5 rounded-xl bg-muted/40 border border-border/70 space-y-1">
                        <div className="text-muted-foreground font-semibold flex items-center gap-1.5">
                          <MapPin size={13} className="text-emerald-500 shrink-0" />
                          <span>Hình thức & phí:</span>
                        </div>
                        <div className="font-bold text-foreground truncate">{teachingLabel(req.teachingMode)}</div>
                        <div className="text-primary font-bold">
                          {req.pricePerSession ? fmtVND(req.pricePerSession) + "/buổi" : "Chưa chốt"}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                      {req.preferredSchedule && (
                        <div className="flex items-center gap-1.5">
                          <Calendar size={13} className="shrink-0" />
                          <span>{req.preferredSchedule}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Clock size={13} className="shrink-0" />
                        <span>Gửi lúc: {formatTs(req.createdAt)}</span>
                      </div>
                    </div>

                    <CancelCountdown req={req} />

                    {isRematch && (
                      <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/40 text-xs text-violet-800 dark:text-violet-200 flex items-start gap-1.5">
                        <UserX size={14} className="shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                          Gia sư <strong>{req.lastTutorName || "cũ"}</strong> đã bị loại sau dạy thử.{" "}
                          {req.tutorId
                            ? "Lớp đang tạm ẩn khỏi trang gia sư vì đã có gia sư chỉ định."
                            : "Lớp đang hiển thị để gia sư khác ứng tuyển."}
                        </p>
                      </div>
                    )}

                    {renderOwner(req)}

                    {req.status === "CANCELLED" && req.cancelReason && (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-700 dark:text-rose-300 space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <XCircle size={14} className="text-rose-500 shrink-0" />
                          <span>Lý do hủy:</span>
                        </div>
                        <p className="leading-relaxed">{req.cancelReason}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-col gap-2 shrink-0 lg:w-52 justify-center pt-2 lg:pt-0 border-t lg:border-t-0 border-border">
                    {renderActions(req, "w-full")}
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleViewDetail(req)}
                      className="w-full justify-center cursor-pointer text-xs"
                    >
                      <Eye size={15} />
                      <span>Xem chi tiết</span>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between py-4 text-xs">
              <span className="text-muted-foreground">
                Trang {page + 1} / {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" disabled={page <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="cursor-pointer">
                  Trang trước
                </Button>
                <Button size="sm" variant="outline" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)} className="cursor-pointer">
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </div>
      )}


      {/* ── MODAL: TẠO / SỬA LỚP ─────────────────────────────────────────────── */}
      {formModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6 text-card-foreground">
            <button
              type="button"
              onClick={() => setFormModal(null)}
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
                {formModal.mode === "rematch"
                  ? "Khi đang ghép lại chỉ sửa được học phí, mục tiêu và yêu cầu gia sư. Gia sư đang ứng tuyển sẽ nhận được thông báo."
                  : formModal.mode === "edit"
                    ? `Đơn ${formModal.item.requestCode}${formModal.item.source === "CONSULT" ? " · Yêu cầu tư vấn" : ""}. Xác nhận với phụ huynh, sửa trực tiếp rồi lưu hoặc đăng lớp.`
                    : "Thông tin phụ huynh và học sinh không công khai với gia sư."}
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-5">
              {formModal.mode !== "rematch" && (
                <FormSection title="Phụ huynh">
                  {textField("parentName", "Họ tên phụ huynh", { required: true, maxLength: 100 })}
                  {textField("phone", "Số điện thoại", { type: "tel", required: true })}
                  {formModal.mode === "edit" && formModal.item.parentId && formData.phone !== formModal.item.parentPhone && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 sm:col-span-2">
                      Số này cũng là số đăng nhập của phụ huynh. Lưu xong, phụ huynh đăng nhập bằng số mới.
                    </p>
                  )}
                  {formModal.mode === "edit" && !(formModal.item.source === "CONSULT" && !formModal.item.parentId) && (
                    <>
                      {textField("parentEmail", "Email phụ huynh", { type: "email" })}
                      {textField("parentAddress", "Địa chỉ liên hệ")}
                    </>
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

              <FormSection title="Thông tin con">
                {formModal.mode !== "rematch" && (
                  <>
                    <div className="space-y-1.5">
                      {textField("studentName", "Họ tên học sinh", { required: true, maxLength: 100 })}
                      {formModal.mode === "edit" && <StudentRecordHint detail={formModal.item} name={formData.studentName} />}
                    </div>
                    {selectField("grade", "Khối lớp", GRADE_OPTIONS.map((g) => ({ value: g, label: g })))}
                  </>
                )}
                <div className="space-y-1.5 sm:col-span-2">
                  {textField("learningGoal", "Mục đích học", { maxLength: 255 })}
                  <PurposeHints value={formData.learningGoal} onSelect={(v) => setField("learningGoal", v)} />
                </div>
              </FormSection>

              <FormSection title="Yêu cầu gia sư">
                {formModal.mode !== "rematch" &&
                  selectField("sessionsPerWeek", "Số buổi / tuần", [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} buổi` })))}
                {formModal.mode === "edit" && selectField("genderRequirement", "Giới tính gia sư", GENDER_OPTIONS)}
                {selectField("tutorRequirement", "Yêu cầu gia sư", TUTOR_OPTIONS)}
              </FormSection>

              <FormSection title="Lớp học">
                {formModal.mode !== "rematch" &&
                  selectField("teachingMode", "Hình thức học", Object.entries(CLASS_MODE_LABEL).map(([value, label]) => ({ value, label })))}
                {formModal.mode === "edit" && selectField("durationType", "Loại lớp học", DURATION_OPTIONS, (value) => {
                  const rate = defaultFee(feeRates, value);
                  if (rate != null) setField("feePercentage", Number(rate));
                })}
                {textField("pricePerSession", "Học phí / buổi (VNĐ)", { type: "number", min: 10000, step: 10000, required: true })}
                {formModal.mode !== "rematch" && textField("feePercentage", "Tỷ lệ phí nhận lớp (%)", { type: "number", min: 0, max: 50, step: 0.5 })}
                {formModal.mode !== "rematch" && (
                  <div className="space-y-2 sm:col-span-2">
                    {textField("preferredSchedule", "Thời gian có thể học", { maxLength: 255 })}
                    <div className="flex flex-wrap items-center gap-2">
                      {DAYS.map((day) => {
                        const { days, shift } = parseAvailableTime(formData.preferredSchedule);
                        const on = days.includes(day);
                        const next = DAYS.filter((d) => (d === day ? !on : days.includes(d)));
                        return (
                          <button key={day} type="button" aria-pressed={on}
                            onClick={() => setField("preferredSchedule", availableTimeText(next, shift) || "")}
                            className={"cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors active:scale-[0.98] " + (on
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-border text-muted-foreground hover:border-blue-300")}>
                            {day}
                          </button>
                        );
                      })}
                      <select aria-label="Buổi trong ngày" className={`${inputClass} sm:!w-auto`}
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

              <FormSection title={formModal.mode === "edit" ? "Địa điểm và mô tả" : "Mô tả"}>
                {formModal.mode === "edit" && (
                  <>
                    {selectField("province", "Tỉnh / Thành phố", provincesAndDistricts.map((x) => ({ value: x.province, label: x.province })))}
                    {textField("ward", "Phường / Xã", { maxLength: 100 })}
                    <div className="sm:col-span-2">{textField("address", "Địa chỉ chi tiết", { maxLength: 255 })}</div>
                  </>
                )}
                <label className="block space-y-1.5 text-xs font-semibold text-foreground sm:col-span-2">
                  <span>Mô tả {formModal.mode === "create" && <span className="text-rose-500">*</span>}</span>
                  <textarea rows={3} value={formData.classRequirement}
                    onChange={(e) => setField("classRequirement", e.target.value)} className={inputClass} />
                </label>
              </FormSection>

              {formError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {formError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-border">
                {formModal.mode === "edit" && (
                  <Button type="button" variant="outline" disabled={isSubmitting}
                    onClick={() => { const { item } = formModal; setFormModal(null); handleOpenCancel(item); }}
                    className="mr-auto cursor-pointer text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40 active:scale-[0.98]">
                    <XCircle size={15} />
                    <span>Hủy đơn</span>
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={() => setFormModal(null)} disabled={isSubmitting} className="cursor-pointer">
                  Đóng
                </Button>
                {nextActionOf(formModal.mode, false) && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={(e) => handleFormSubmit(e, true)}
                    disabled={isSubmitting}
                    className="cursor-pointer active:scale-[0.98]"
                  >
                    Chỉ lưu
                  </Button>
                )}
                <Button type="submit" disabled={isSubmitting || !!phoneOwner} className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                  {isSubmitting ? <Loader2 size={15} className="animate-spin mr-1.5" /> : null}
                  <span>
                    {formModal.mode === "create"
                      ? "Tạo lớp"
                      : nextActionOf(formModal.mode, false) === "publish"
                        ? "Lưu và đăng lớp"
                        : nextActionOf(formModal.mode, false) === "confirm"
                          ? "Lưu và xác nhận"
                          : "Lưu thay đổi"}
                  </span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: DANH SÁCH GIA SƯ ỨNG TUYỂN ──────────────────── */}
      {applicationsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-5 text-card-foreground">
            <button
              type="button"
              onClick={() => setApplicationsModal(null)}
              className="absolute top-4 right-4 p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
            <div className="pr-8">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Users size={20} className="text-primary" />
                <span>Gia sư đã ứng tuyển</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Lớp <strong>{applicationsModal.request.requestCode}</strong> — {applicationsModal.request.classRequirement}
              </p>
            </div>

            {isApplicationsLoading ? (
              <div className="py-10 text-center text-muted-foreground text-xs animate-pulse">Đang tải danh sách...</div>
            ) : applicationsModal.items.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground text-xs">Chưa có gia sư nào ứng tuyển lớp này.</div>
            ) : (
              <div className="space-y-3">
                {applicationsModal.items.map((app) => (
                  <div
                    key={app.applicationId}
                    className={`p-4 rounded-2xl border border-border bg-muted/30 space-y-2.5 ${app.status === "TERMINATED" ? "opacity-60" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center shrink-0 overflow-hidden">
                          {app.tutorAvatarUrl ? (
                            <img src={app.tutorAvatarUrl} alt={app.tutorName} className="w-full h-full object-cover" />
                          ) : (
                            <UserCheck size={18} className="text-blue-600 dark:text-blue-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-foreground truncate">{app.tutorName}</div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Clock size={11} /> {formatTs(app.appliedAt)}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-stretch gap-2">
                        {app.status !== "APPLIED" ? (
                          <div className="self-end">
                            <ApplicationStatusBadge status={app.status} />
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleSelectTutor(app)}
                            disabled={isSubmitting}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                          >
                            <CheckCircle2 size={15} />
                            <span>Chọn gia sư</span>
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePreviewTutor(app)}
                          disabled={previewLoadingId === app.applicationId}
                          className="cursor-pointer"
                        >
                          {previewLoadingId === app.applicationId ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Eye size={15} />
                          )}
                          <span>Xem chi tiết</span>
                        </Button>
                      </div>
                    </div>
                    {app.message && (
                      <div className="text-xs text-muted-foreground flex items-start gap-1.5 pl-1">
                        <MessageSquare size={13} className="shrink-0 mt-0.5 text-primary" />
                        <span className="italic">“{app.message}”</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-border">
              <Button variant="secondary" size="sm" onClick={() => setApplicationsModal(null)} className="cursor-pointer">
                Đóng
              </Button>
            </div>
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
                <strong>{activateReq.tutorName || "chỉ định"}</strong> sẽ chuyển sang chính thức. Khoản phí
                nhận lớp được tính theo công thức, không nhập tay.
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

            {activateDetail ? (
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
                  disabled={isSubmitting}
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

      {/* ── MODAL: CHI TIẾT LỚP ────────────────────────────────────────────── */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6 text-card-foreground">
            <button
              type="button"
              onClick={() => setDetailModalItem(null)}
              className="absolute top-4 right-4 p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
            <div className="pr-8">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                  {detailModalItem.requestCode}
                </span>
                {detailModalItem.source === "CONSULT" && <Badge tone="violet">Yêu cầu tư vấn</Badge>}
                <Badge tone={statusMeta[detailModalItem.status]?.tone || "slate"}>
                  {statusMeta[detailModalItem.status]?.label || detailModalItem.status}
                </Badge>
              </div>
              <h2 className="text-xl font-bold text-foreground">{detailModalItem.classRequirement || "Lớp cần gia sư"}</h2>
            </div>

            {isDetailLoading ? (
              <div className="py-10 text-center text-muted-foreground text-xs animate-pulse">Đang tải thông tin chi tiết...</div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-2">
                  <div className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Phone size={13} className="text-primary" /> Phụ huynh
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                    <div>Họ tên: <strong className="text-foreground">{detailModalItem.parentName}</strong></div>
                    <div>SĐT: <strong className="text-foreground font-mono">{detailModalItem.parentPhone}</strong></div>
                    {detailModalItem.parentEmail && <div className="col-span-2">Email: <span className="text-foreground">{detailModalItem.parentEmail}</span></div>}
                    {detailModalItem.parentAddress && <div className="col-span-2">Địa chỉ: <span className="text-foreground">{detailModalItem.parentAddress}</span></div>}
                  </div>
                  {detailModalItem.source === "CONSULT" && <ParentAccountNotice detail={detailModalItem} />}
                </div>

                {renderOwner(detailModalItem)}

                {requestSections(detailModalItem).map(([title, fields]) => (
                  <div key={title} className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-2">
                    <div className="font-bold text-foreground uppercase tracking-wider text-[11px]">{title}</div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {fields.map(([label, value, wide]) => (
                        <div key={label} className={wide ? "sm:col-span-2" : ""}>
                          <dt className="inline text-muted-foreground">{label}: </dt>
                          <dd className={`inline break-words ${value ? "font-semibold text-foreground" : "italic text-muted-foreground"}`}>
                            {value || "Chưa có"}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}

                {(detailModalItem.studentUsername || detailModalItem.classId) && (
                  <div className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-2 text-muted-foreground">
                    {detailModalItem.studentUsername && (
                      <div>Tài khoản học sinh: <strong className="text-foreground font-mono">{detailModalItem.studentUsername}</strong></div>
                    )}
                    {detailModalItem.initialPassword && (
                      <div>Mật khẩu mặc định: <strong className="text-foreground font-mono">{detailModalItem.initialPassword}</strong></div>
                    )}
                    {detailModalItem.classId && (
                      <div className="text-blue-600 dark:text-blue-400 font-semibold">
                        Lớp học đã tạo: Mã #{detailModalItem.classId} (Trạng thái: {detailModalItem.classStatus})
                      </div>
                    )}
                  </div>
                )}

                {["TRIAL", "MATCHED", "REMATCH"].includes(detailModalItem.status) && (
                <div className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-2">
                  <div className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <UserCheck size={13} className="text-primary" />{" "}
                    Gia sư phụ trách
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                    <div>
                      Gia sư:{" "}
                      <strong className="text-foreground">
                        {detailModalItem.tutorName ||
                          ((detailModalItem.status === "TRIAL" || detailModalItem.status === "MATCHED") && detailModalItem.lastTutorName) ||
                          "Không"}
                      </strong>
                    </div>
                    {detailModalItem.tutorId && <div>Mã gia sư: <strong className="text-foreground font-mono">#{detailModalItem.tutorId}</strong></div>}
                    {detailModalItem.tutorEmail && <div>Email: <span className="text-foreground">{detailModalItem.tutorEmail}</span></div>}
                    {detailModalItem.tutorPhone && <div>SĐT: <span className="text-foreground font-mono">{detailModalItem.tutorPhone}</span></div>}
                    {detailModalItem.status === "REMATCH" && detailModalItem.lastTutorName && (
                      <div className="col-span-2">Gia sư cũ (đã loại): <span className="text-foreground">{detailModalItem.lastTutorName}</span></div>
                    )}
                  </div>
                </div>
                )}

                {detailModalItem.status !== "NEW" && (
                <div className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-2">
                  <div className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Users size={13} className="text-primary" /> Gia sư ứng tuyển ({detailModalItem.applications?.length || 0})
                  </div>
                  {detailModalItem.applications && detailModalItem.applications.length > 0 ? (
                    <ul className="space-y-1.5">
                      {detailModalItem.applications.map((app) => (
                        <li key={app.applicationId} className="flex items-center justify-between gap-2">
                          <span className="text-foreground font-medium truncate">{app.tutorName}</span>
                          <ApplicationStatusBadge status={app.status} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">Chưa có gia sư ứng tuyển.</p>
                  )}
                </div>
                )}

                <CancelCountdown req={detailModalItem} />

                {detailModalItem.status === "CANCELLED" && detailModalItem.cancelReason && (
                  <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <XCircle size={14} className="text-rose-500" /> Lý do hủy lớp
                    </div>
                    <p className="leading-relaxed">{detailModalItem.cancelReason}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
              <div className="flex flex-wrap items-center gap-2">{renderActions(detailModalItem)}</div>
              <Button onClick={() => setDetailModalItem(null)} variant="secondary" size="sm" className="cursor-pointer">
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClassRequestManagement;
