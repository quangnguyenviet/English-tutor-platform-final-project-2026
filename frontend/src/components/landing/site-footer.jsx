import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";

const EXPLORE = [
  { to: "/tutors", label: "Gia sư" },
  { to: "/classes", label: "Lớp cần gia sư" },
  { to: "/faq", label: "Hỏi đáp" },
];

export function SiteFooter() {
  return (
    <footer className="bg-card border-t border-border">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary text-primary-foreground">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="font-bold text-xl tracking-tight text-foreground">
                English<span className="text-primary">Path</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              Nền tảng kết nối phụ huynh với gia sư tiếng Anh 1 kèm 1, giúp bạn tìm đúng người và theo dõi việc học của con.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-foreground text-sm">Khám phá</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {EXPLORE.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="hover:text-foreground transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-foreground text-sm">Liên hệ</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Hotline: 1900 6868</li>
              <li>Email: hotro@englishpath.edu.vn</li>
              <li>Giờ làm việc: 08:00 - 21:00 (T2 - CN)</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border text-xs text-muted-foreground">
          © 2026 EnglishPath. Tất cả các quyền được bảo lưu.
        </div>
      </div>
    </footer>
  );
}
export default SiteFooter;
