import { useState } from "react";
import { X, SlidersHorizontal } from "lucide-react";

// Danh sách tỉnh/thành và quận/huyện cho ô lọc khu vực (dữ liệu tĩnh ở FE); khi chọn tỉnh thì ô quận/huyện hiện đúng danh sách của tỉnh đó.
export const PROVINCES_DATA = {
  "Tất cả": [],
  "Hà Nội": [
    "Tất cả quận/huyện",
    "Cầu Giấy",
    "Đống Đa",
    "Ba Đình",
    "Hai Bà Trưng",
    "Thanh Xuân",
    "Hoàng Mai",
    "Nam Từ Liêm",
    "Bắc Từ Liêm",
    "Tây Hồ",
    "Hà Đông",
    "Long Biên"
  ],
  "TP. Hồ Chí Minh": [
    "Tất cả quận/huyện",
    "Quận 1",
    "Quận 3",
    "Quận 5",
    "Quận 7",
    "Quận 10",
    "Bình Thạnh",
    "Phú Nhuận",
    "Tân Bình",
    "Gò Vấp",
    "TP. Thủ Đức"
  ]
};

// Các chuyên môn cho lọc nhiều lựa chọn.
export const SUBJECTS = [
  "IELTS",
  "TOEIC",
  "Tiếng Anh Giao tiếp",
  "Tiếng Anh THCS",
  "Tiếng Anh THPT",
  "Luyện thi Chuyên Anh",
  "Ngữ pháp & Từ vựng",
  "Phát âm chuẩn IPA",
  "Tiếng Anh Mất gốc / Foundation"
];

// Các cấp lớp cho ô lọc (mục đầu = không lọc).
export const GRADE_LEVELS = [
  "Tất cả cấp lớp",
  "Tiểu học (Lớp 1 - 5)",
  "THCS (Lớp 6 - 9)",
  "THPT (Lớp 10 - 12)",
  "Luyện thi Đại học",
  "Người đi làm / Sinh viên"
];

// Các hình thức học cho ô lọc (mục đầu = không lọc).
export const LEARNING_MODES = [
  "Tất cả",
  "Online",
  "Tại nhà"
];

// Lựa chọn giới tính gia sư.
export const GENDERS = ["Tất cả", "Nam", "Nữ"];

// Bộ lọc mặc định (không lọc gì); nút 'Đặt lại' đưa về giá trị này.
export const DEFAULT_FILTERS = {
  search: "",
  province: "Tất cả",
  district: "",
  subjects: [],
  gradeLevel: "Tất cả cấp lớp",
  learningMode: "Tất cả",
  gender: "",
};

const selectClass = "w-full cursor-pointer rounded-[10px] border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

// Một nhóm trong thanh lọc, có tiêu đề nhỏ.
function FilterSection({ title, children }) {
  return (
    <div className="border-b border-border px-5 py-4 last:border-b-0">
      <h4 className="mb-2.5 text-[13px] font-semibold text-foreground">{title}</h4>
      {children}
    </div>
  );
}

// Nút dạng viên thuốc để chọn nhiều giá trị; đang chọn thì tô màu chính.
function Pill({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors active:scale-[0.98] ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:bg-muted"
      }`}>
      {children}
    </button>
  );
}

/** Bộ lọc gia sư: trạng thái do trang cha giữ (initialFilters), mọi thay đổi gửi qua onFilterChange. */
export function TutorFilterSidebar({ onFilterChange, initialFilters = DEFAULT_FILTERS }) {
  const filters = initialFilters;
  const [mobileOpen, setMobileOpen] = useState(false);

  // Đổi một tiêu chí rồi báo bộ lọc mới cho trang cha qua onFilterChange.
  function update(key, value) {
    const next = { ...filters, [key]: value };
    // Đổi tỉnh/thành thì bỏ quận/huyện đã chọn.
    if (key === "province") next.district = "";
    onFilterChange?.(next);
  }

  // Thêm hoặc bỏ một giá trị trong tiêu chí nhiều lựa chọn (chuyên môn).
  function toggleMulti(key, val) {
    const arr = filters[key] || [];
    update(key, arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]);
  }

  // Đưa tất cả tiêu chí về mặc định.
  const reset = () => onFilterChange?.(DEFAULT_FILTERS);

  // Đếm số tiêu chí đang bật để hiện số trên nhãn 'Bộ lọc' và trên nút mở ngăn ở di động.
  const activeCount =
    (filters.province && filters.province !== "Tất cả" ? 1 : 0) +
    (filters.district && filters.district !== "Tất cả quận/huyện" ? 1 : 0) +
    (filters.gradeLevel && filters.gradeLevel !== "Tất cả cấp lớp" ? 1 : 0) +
    (filters.learningMode && filters.learningMode !== "Tất cả" ? 1 : 0) +
    (filters.gender && filters.gender !== "Tất cả" ? 1 : 0) +
    filters.subjects.length +
    (filters.search ? 1 : 0);

  const availableDistricts = PROVINCES_DATA[filters.province] || [];

  // Nội dung thanh lọc dùng chung: cố định bên trái trên màn lớn, mở dạng ngăn trượt trên di động (mobileOpen).
  const SidebarContent = (
    <div>
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
          Bộ lọc
          {activeCount > 0 && (
            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">{activeCount}</span>
          )}
        </span>
        {activeCount > 0 && (
          <button type="button" onClick={reset} className="cursor-pointer text-xs text-muted-foreground transition-colors hover:text-primary">
            Xóa bộ lọc
          </button>
        )}
      </div>

      <FilterSection title="Khu vực">
        <div className="space-y-2">
          <select value={filters.province} onChange={(e) => update("province", e.target.value)} className={selectClass} aria-label="Tỉnh / Thành phố">
            {Object.keys(PROVINCES_DATA).map((prov) => (
              <option key={prov} value={prov}>{prov === "Tất cả" ? "Tất cả tỉnh/thành" : prov}</option>
            ))}
          </select>
          {availableDistricts.length > 0 && (
            <select value={filters.district} onChange={(e) => update("district", e.target.value)} className={selectClass} aria-label="Quận / Huyện">
              {availableDistricts.map((dist) => <option key={dist} value={dist}>{dist}</option>)}
            </select>
          )}
        </div>
      </FilterSection>

      <FilterSection title="Chuyên môn">
        <div className="space-y-0.5">
          {SUBJECTS.map((sub) => (
            <label key={sub} className="flex cursor-pointer items-center gap-2 py-1 text-sm text-foreground">
              <input type="checkbox" checked={filters.subjects.includes(sub)} onChange={() => toggleMulti("subjects", sub)}
                className="h-4 w-4 cursor-pointer accent-[var(--primary)]" />
              {sub}
            </label>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Cấp lớp">
        <div className="flex flex-wrap gap-2">
          {GRADE_LEVELS.map((g) => (
            <Pill key={g} active={filters.gradeLevel === g} onClick={() => update("gradeLevel", g)}>
              {g === "Tất cả cấp lớp" ? "Tất cả" : g}
            </Pill>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Hình thức học">
        <div className="flex flex-wrap gap-2">
          {LEARNING_MODES.map((mode) => (
            <Pill key={mode} active={filters.learningMode === mode} onClick={() => update("learningMode", mode)}>{mode}</Pill>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Giới tính">
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <Pill key={g} active={(!filters.gender && g === "Tất cả") || filters.gender === g}
              onClick={() => update("gender", g === "Tất cả" ? "" : filters.gender === g ? "" : g)}>{g}</Pill>
          ))}
        </div>
      </FilterSection>
    </div>
  );

  return (
    <>
      <button type="button" id="filter-mobile-toggle" onClick={() => setMobileOpen(true)}
        className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted lg:hidden">
        <SlidersHorizontal className="h-4 w-4 text-primary" />
        <span>Bộ lọc</span>
        {activeCount > 0 && (
          <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">{activeCount}</span>
        )}
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute bottom-0 left-0 top-0 z-10 w-80 max-w-[90vw] overflow-y-auto border-r border-border bg-card sm:w-96">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h3 className="text-sm font-semibold text-foreground">Bộ lọc tìm gia sư</h3>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Đóng"
                className="cursor-pointer text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            {SidebarContent}
          </div>
        </div>
      )}

      <div className="sticky top-24 hidden overflow-hidden rounded-2xl border border-border bg-card lg:block">
        {SidebarContent}
      </div>
    </>
  );
}

export default TutorFilterSidebar;
