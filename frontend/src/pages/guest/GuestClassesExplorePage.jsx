import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import Pagination from "../../components/ui/Pagination";
import ClassRequestCard from "../../components/guest/ClassRequestCard";
import { apiGetPublicClasses, mapPublicClass } from "../../lib/publicClassApi";

const CLASSES_PER_PAGE = 12;
const MODE_PARAM = { all: "", "Tại nhà": "AT_HOME", Online: "ONLINE" };

export default function GuestClassesExplorePage() {
  const [publicClassListings, setPublicClassListings] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedMode, setSelectedMode] = useState("all");
  const [selectedGrade, setSelectedGrade] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  // Lọc, sắp xếp và phân trang đều chạy ở server; mỗi lần chỉ tải một trang.
  useEffect(() => {
    let isMounted = true;

    async function loadClasses() {
      setIsLoading(true);
      setErrorMessage("");
      try {
        const result = await apiGetPublicClasses({
          page: currentPage - 1,
          size: CLASSES_PER_PAGE,
          teachingMode: MODE_PARAM[selectedMode],
          gradeGroup: selectedGrade === "all" ? "" : selectedGrade,
          sort: sortBy,
        });
        if (!isMounted) return;
        setPublicClassListings(result.items.map(mapPublicClass));
        setTotalItems(result.totalItems);
        setTotalPages(Math.max(result.totalPages, 1));
      } catch (error) {
        if (isMounted) setErrorMessage(error.message || "Không thể tải danh sách lớp cần gia sư.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadClasses();
    return () => {
      isMounted = false;
    };
  }, [currentPage, selectedMode, selectedGrade, sortBy]);

  const paginatedListings = publicClassListings;

  const handleResetFilters = () => {
    setSelectedMode("all");
    setSelectedGrade("all");
    setSortBy("newest");
    setCurrentPage(1);
  };

  const handlePageChange = (pageNum) => {
    setCurrentPage(pageNum);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const selectClass = "w-44 cursor-pointer rounded-[10px] border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
  const grid = "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 min-[1500px]:grid-cols-4 min-[1750px]:grid-cols-5";

  return (
    <div className="mx-auto w-full max-w-7xl min-[1500px]:max-w-[1760px] px-4 pb-20 pt-8 sm:px-6 lg:px-8 2xl:px-12">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Khám phá</p>
          <h1 className="text-2xl font-bold text-foreground">Lớp cần gia sư</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">Các lớp đang tìm gia sư trên hệ thống, cập nhật trực tiếp từ tin đăng đã được duyệt.</p>
        </div>
        <Link to="/parent/postings"
          className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]">
          Đăng tin tìm gia sư
        </Link>
      </div>

      <div className="inline-flex max-w-full flex-wrap items-center gap-2.5 rounded-xl border border-border bg-card p-2">
        <select aria-label="Sắp xếp" value={sortBy} onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }} className={selectClass}>
          <option value="newest">Mới nhất</option>
          <option value="fee_desc">Học phí cao nhất</option>
          <option value="fee_asc">Học phí thấp nhất</option>
        </select>
        <select aria-label="Hình thức dạy" value={selectedMode} onChange={(e) => { setSelectedMode(e.target.value); setCurrentPage(1); }} className={selectClass}>
          <option value="all">Tất cả hình thức</option>
          <option value="Tại nhà">Tại nhà</option>
          <option value="Online">Online</option>
        </select>
        <select aria-label="Cấp học" value={selectedGrade} onChange={(e) => { setSelectedGrade(e.target.value); setCurrentPage(1); }} className={selectClass}>
          <option value="all">Tất cả cấp học</option>
          <option value="tieuhoc">Tiểu học (Lớp 1-5)</option>
          <option value="thcs">THCS (Lớp 6-9)</option>
          <option value="thpt">THPT (Lớp 10-12)</option>
          <option value="nguoidilam">Người đi làm / Tự do</option>
        </select>
        <button type="button" onClick={handleResetFilters}
          className="cursor-pointer rounded-[10px] border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.98]">
          Đặt lại
        </button>
      </div>

      <p className="my-4 text-xs text-muted-foreground">Đang có <b className="text-foreground">{totalItems}</b> lớp cần gia sư</p>

      {isLoading ? (
        <div className={grid} aria-label="Đang tải danh sách lớp">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-72 animate-pulse rounded-2xl border border-border bg-muted" />)}
        </div>
      ) : errorMessage ? (
        <div className="rounded-2xl border border-rose-200 bg-card p-10 text-center dark:border-rose-900/50">
          <BookOpen className="mx-auto h-9 w-9 text-rose-400" />
          <h3 className="mt-3 text-base font-semibold text-foreground">Không thể tải danh sách lớp</h3>
          <p className="mt-1 text-sm text-muted-foreground">{errorMessage}</p>
        </div>
      ) : paginatedListings.length > 0 ? (
        <>
          <div className={grid}>
            {paginatedListings.map((listing, i) => <ClassRequestCard key={listing.id} listing={listing} index={i} />)}
          </div>
          <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} className="mt-8" />
        </>
      ) : (
        <div className="my-8 flex flex-col items-center rounded-2xl border border-border bg-card p-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><BookOpen size={26} /></div>
          <h3 className="mb-1 text-base font-semibold text-foreground">Không tìm thấy lớp học phù hợp</h3>
          <p className="mb-4 max-w-sm text-sm text-muted-foreground">Hãy thử chọn tiêu chí khác hoặc bấm &ldquo;Đặt lại&rdquo; để xem toàn bộ danh sách lớp.</p>
          <button type="button" onClick={handleResetFilters}
            className="cursor-pointer rounded-[10px] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]">
            Đặt lại
          </button>
        </div>
      )}
    </div>
  );
}
