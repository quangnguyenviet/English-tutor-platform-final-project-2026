import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import TutorCard from "../../components/guest/TutorCard";
import TutorFilterSidebar, { DEFAULT_FILTERS } from "../../components/guest/TutorFilterSidebar";
import { apiGetPublicTutors } from "../../lib/tutorApi";
import { mapPublicTutor } from "../../lib/publicTutorMapper";
import Pagination from "../../components/ui/Pagination";

// Số gia sư mỗi trang, và độ trễ (ms) chờ người dùng ngừng gõ ô tìm kiếm trước khi gọi API.
const TUTORS_PER_PAGE = 6;
const SEARCH_DEBOUNCE_MS = 400;

// Đổi nhãn nhóm lớp trên bộ lọc sang mã nhóm mà BE hiểu (tham số gradeGroup của GET /public/tutors).
const GRADE_GROUP_BY_LABEL = {
  "Tiểu học (Lớp 1 - 5)": "tieuhoc",
  "THCS (Lớp 6 - 9)": "thcs",
  "THPT (Lớp 10 - 12)": "thpt",
  "Luyện thi Đại học": "thpt",
  "Người đi làm / Sinh viên": "nguoidilam",
};

// "TP. Hồ Chí Minh" -> "Hồ Chí Minh": backend tìm theo cụm từ, không theo tiền tố hành chính.
const stripCityPrefix = (value) => value.replace(/^TP\.\s*/i, "");

/** Chuyển bộ lọc trên giao diện thành query params cho API tìm gia sư. */
function buildTutorQuery(filters, page) {
  const province = filters.province && filters.province !== "Tất cả" ? stripCityPrefix(filters.province) : "";
  const district =
    filters.district && filters.district !== "Tất cả quận/huyện" ? stripCityPrefix(filters.district) : "";
  const genderMap = { Nam: "MALE", "Nữ": "FEMALE" };
  const modeMap = { Online: "ONLINE", "Tại nhà": "AT_HOME" };

  return {
    page: page - 1,
    size: TUTORS_PER_PAGE,
    keyword: filters.search?.trim(),
    province,
    district,
    gender: genderMap[filters.gender],
    teachingMode: modeMap[filters.learningMode],
    specialty: filters.subjects,
    gradeGroup: GRADE_GROUP_BY_LABEL[filters.gradeLevel],
  };
}

/** [A1] Trang /tutors: Khách tìm gia sư đang hoạt động. Dữ liệu lấy từ API công khai (không cần đăng nhập), lọc và phân trang phía BE. */
export function GuestTutorExplorePage() {
  const [tutors, setTutors] = useState([]);
  const [totalTutors, setTotalTutors] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingTutors, setIsLoadingTutors] = useState(true);
  const [tutorError, setTutorError] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState(DEFAULT_FILTERS.search);
  const [currentPage, setCurrentPage] = useState(1);

  // Chỉ gọi API sau khi người dùng ngừng gõ ô tìm kiếm.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    // Gọi lại API mỗi khi bộ lọc, từ khóa (đã debounce) hoặc số trang đổi. Cờ isMounted tránh cập nhật state khi component đã bị gỡ hoặc đã có lần gọi mới hơn.
    let isMounted = true;

    async function loadTutors() {
      setIsLoadingTutors(true);
      setTutorError("");
      try {
        const result = await apiGetPublicTutors(
          buildTutorQuery({ ...filters, search: debouncedSearch }, currentPage),
        );
        if (!isMounted) return;
        setTutors(result.items.map(mapPublicTutor));
        setTotalTutors(result.totalItems);
        setTotalPages(Math.max(result.totalPages, 1));
      } catch (error) {
        if (isMounted) setTutorError(error.message || "Không thể tải danh sách gia sư.");
      } finally {
        if (isMounted) setIsLoadingTutors(false);
      }
    }

    loadTutors();
    return () => {
      isMounted = false;
    };
  }, [filters, debouncedSearch, currentPage]);

  // Đổi bộ lọc thì quay về trang 1 để không đứng ở trang vượt quá số trang mới.
  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  // Chuyển trang rồi cuộn lên đầu để người dùng thấy danh sách mới.
  const handlePageChange = (pageNum) => {
    setCurrentPage(pageNum);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1440px] px-4 pb-20 pt-8 sm:px-6 lg:px-8 2xl:px-12">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-foreground">Gia sư</h1>
        </div>
        <label className="flex w-full items-center gap-2 rounded-[10px] border border-border bg-card px-3 md:w-80">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Tìm gia sư</span>
          <input type="search" value={filters.search} onChange={(e) => handleFilterChange({ ...filters, search: e.target.value })}
            placeholder="Tìm theo tên gia sư, trường đại học…"
            className="w-full bg-transparent py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none" />
        </label>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
        <div>
          <TutorFilterSidebar onFilterChange={handleFilterChange} initialFilters={filters} />
        </div>

        <div className="min-w-0">
          <p className="mb-4 text-xs text-muted-foreground">
            Hiển thị <b className="text-foreground">{tutors.length}</b> trên tổng số <b className="text-foreground">{totalTutors}</b> gia sư
            {totalPages > 1 && <span> (Trang {currentPage} / {totalPages})</span>}
          </p>

          {isLoadingTutors ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Đang tải danh sách gia sư">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="h-72 animate-pulse rounded-2xl border border-border bg-muted" />
              ))}
            </div>
          ) : tutorError ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-card p-10 text-center dark:border-rose-900/50">
              <Search className="mb-3 h-9 w-9 text-rose-400" />
              <h3 className="text-base font-semibold text-foreground">Không thể tải danh sách gia sư</h3>
              <p className="mt-1 text-sm text-muted-foreground">{tutorError}</p>
            </div>
          ) : tutors.length > 0 ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {tutors.map((tutor, i) => <TutorCard key={tutor.id} tutor={tutor} index={i} />)}
              </div>

              <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} className="mt-8" />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Search size={26} />
              </div>
              <h3 className="mb-1 text-base font-semibold text-foreground">Không tìm thấy gia sư phù hợp</h3>
              <p className="mb-4 max-w-sm text-sm text-muted-foreground">
                Không có gia sư nào khớp với toàn bộ tiêu chí lọc hiện tại. Thử nới lỏng hoặc xóa bộ lọc.
              </p>
              <button type="button" onClick={() => handleFilterChange(DEFAULT_FILTERS)}
                className="cursor-pointer rounded-[10px] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]">
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default GuestTutorExplorePage;
