import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import {
  apiGetTutorProfile,
  apiSetOpenToTeaching,
  apiSubmitTutorProfile,
  apiSubmitProfileForReview,
  uploadTutorAvatar,
  uploadTutorCredentials,
} from "../../lib/tutorApi";
import {
  PROFILE_STATUS,
  buildUpsertPayload,
  emptyForm,
  getEditMode,
  validateCollections,
  validateRows,
} from "../../lib/tutorProfileModel";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import ProfileSkeleton from "../../components/tutor/profile/ProfileSkeleton";
import ProfileView from "../../components/tutor/profile/ProfileView";
import ProfileEditForm from "../../components/tutor/profile/ProfileEditForm";
import TutorBankAccountCard from "../../components/tutor/TutorBankAccountCard";

/**
 * TutorProfile — Route /tutor/profile.
 * Trang duy nhất cho hồ sơ gia sư: sửa trực tiếp rồi lưu, không qua trang/nút
 * "Chỉnh sửa" riêng.
 * - Chưa có hồ sơ / INCOMPLETE / REJECTED: form sửa đầy đủ (tạo mới / gửi duyệt lại).
 * - ACTIVE: form sửa với vài trường bị khóa, lưu trực tiếp không cần duyệt lại.
 * - PENDING / INACTIVE: chỉ xem, không sửa được.
 */
export default function TutorProfile() {
  const { token, session } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  // profile = hồ sơ lấy từ BE (null khi gia sư chưa tạo hồ sơ); formKey tăng lên sau mỗi lần lưu để form được dựng lại từ dữ liệu mới (bỏ các File đã tải lên).
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [togglingOpen, setTogglingOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  // Tải hồ sơ của gia sư đang đăng nhập (GET /tutors/me/profile). 404 nghĩa là chưa có hồ sơ (cho tạo mới); 401 là phiên hết hạn; lỗi khác hiện message. Không có token thì báo hết phiên ngay.
  const loadProfile = useCallback(async function loadProfile() {
    if (!token) {
      setLoading(false);
      setError("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await apiGetTutorProfile(token);
      setProfile(data && Object.keys(data).length > 0 ? data : null);
    } catch (err) {
      if (err.status === 404) {
        setProfile(null);
        setError(null);
      } else if (err.status === 401) {
        setError("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
      } else {
        setError(err.message || "Không thể tải hồ sơ. Vui lòng thử lại sau.");
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile, token]);

  // Hai nút ở màn lỗi: 'Thử lại' tải lại hồ sơ, 'Đăng nhập lại' sang trang đăng nhập gia sư.
  const retry = () => loadProfile();
  const handleGoLogin = () => navigate("/login?role=tutor");

  /**
   * Lưu hồ sơ: upload avatar/file chứng chỉ mới → build payload → POST.
   * thenSubmit = true: gửi duyệt ngay sau khi lưu.
   */
  const persist = async ({ form, avatarFile }, thenSubmit) => {
    if (!token) {
      navigate("/login?role=tutor");
      return;
    }

    const status = profile?.profileStatus || PROFILE_STATUS.INCOMPLETE;
    const isFullEdit = getEditMode(status) === "full";

    // Kiểm tra mảng con (khu vực dạy, chuyên môn, lịch rảnh, chứng chỉ)
    const collectionErrors = isFullEdit ? validateCollections(form) : validateRows(form);
    if (collectionErrors.length > 0) {
      toast.error(collectionErrors[0]);
      return;
    }

    // 1. Upload avatar mới (nếu có)
    let avatarUrl = form.avatarUrl || "";
    if (avatarFile) {
      avatarUrl = await uploadTutorAvatar(token, avatarFile);
    }

    // 2. Chỉ giữ các dòng chứng chỉ hợp lệ (có tên + file/URL), upload file mới
    const rows = (Array.isArray(form.credentials) ? form.credentials : []).filter(
      (c) => (c.title || "").trim() && (c.file || c.fileUrl),
    );
    const newFiles = rows.filter((c) => c.file).map((c) => c.file);
    const uploadedUrls =
      newFiles.length > 0
        ? await uploadTutorCredentials(token, newFiles)
        : [];

    // 3. Ghép URL vào từng chứng chỉ; loại File object khỏi payload
    let urlIndex = 0;
    const credentials = rows.map(({ file, ...rest }) => ({
      ...rest,
      title: (rest.title || "").trim(),
      score: (rest.score || "").trim() || null,
      fileUrl: file ? uploadedUrls[urlIndex++] || null : rest.fileUrl || null,
    }));

    if (credentials.some((c) => !c.fileUrl)) {
      throw new Error(
        "Không nhận được URL file minh chứng sau khi tải lên. Vui lòng thử lại.",
      );
    }

    // 4. Build payload & lưu
    const payload = buildUpsertPayload({ ...form, avatarUrl, credentials });
    await apiSubmitTutorProfile(token, payload);

    // 5. Gửi duyệt (nếu yêu cầu)
    if (thenSubmit) {
      await apiSubmitProfileForReview(token);
    }

    toast.success(thenSubmit ? "Đã gửi hồ sơ chờ duyệt" : "Đã lưu hồ sơ");

    // Nạp lại dữ liệu mới nhất từ server và làm mới form (bỏ File đã upload)
    await loadProfile();
    setFormKey((k) => k + 1);
  };

  // Nút 'Lưu hồ sơ': lưu nhưng chưa gửi duyệt; lỗi hiện bằng toast.
  const handleSave = async (data) => {
    try {
      await persist(data, false);
    } catch (err) {
      toast.error(err.message || "Lưu hồ sơ thất bại. Vui lòng thử lại.");
    }
  };

  // Nút 'Gửi duyệt': lưu rồi gọi tiếp API gửi duyệt (hồ sơ chuyển PENDING).
  const handleSubmitForReview = async (data) => {
    try {
      await persist(data, true);
    } catch (err) {
      toast.error(err.message || "Gửi duyệt thất bại. Vui lòng thử lại.");
    }
  };

  // Bật/tắt 'đang nhận lớp' (PATCH /tutors/me/open-to-teaching): chỉ đổi cờ, không đổi trạng thái duyệt. Chặn bấm lặp bằng togglingOpen.
  const handleToggleOpenToTeaching = async () => {
    if (!token || togglingOpen) return;
    const next = profile?.openToTeaching === false;
    setTogglingOpen(true);
    try {
      const data = await apiSetOpenToTeaching(token, next);
      setProfile((prev) => ({ ...prev, openToTeaching: data?.openToTeaching !== false }));
      toast.success(next ? "Đã bật chế độ nhận lớp" : "Đã tạm ngưng nhận lớp mới");
    } catch (err) {
      toast.error(err.message || "Không thể cập nhật chế độ nhận lớp.");
    } finally {
      setTogglingOpen(false);
    }
  };

  // Loading
  if (loading) {
    return <ProfileSkeleton />;
  }

  // Error
  if (error) {
    const isAuthError = /đăng nhập/i.test(error);
    return (
      <Card className="p-12 text-center border-rose-200 dark:border-rose-900/60">
        <AlertTriangle size={32} className="mx-auto mb-3 text-rose-500" />
        <h3 className="font-bold text-slate-900 dark:text-white">{error}</h3>
        {isAuthError ? (
          <div className="mt-6 flex justify-center">
            <Button onClick={handleGoLogin}>Đăng nhập lại</Button>
          </div>
        ) : (
          <div className="mt-6 flex justify-center">
            <Button onClick={retry}>Thử lại</Button>
          </div>
        )}
      </Card>
    );
  }

  // PENDING / INACTIVE: không được sửa, chỉ xem
  if (profile && getEditMode(profile.profileStatus) === "locked") {
    return (
      <div className="space-y-6">
        <ProfileView profile={profile} />
        <TutorBankAccountCard />
      </div>
    );
  }

  // Chưa có hồ sơ / INCOMPLETE / REJECTED / ACTIVE: sửa trực tiếp trên trang này
  return (
    <div className="space-y-6">
      <ProfileEditForm
        key={formKey}
        profile={profile}
        initialForm={
          profile ? undefined : { ...emptyForm(), fullName: session?.name || "" }
        }
        onSave={handleSave}
        onSubmitForReview={handleSubmitForReview}
        openToTeaching={profile?.openToTeaching}
        togglingOpen={togglingOpen}
        onToggleOpenToTeaching={handleToggleOpenToTeaching}
      />
      <TutorBankAccountCard />
    </div>
  );
}
