import { ArrowRight, MessageCircle, Repeat, UserCheck } from "lucide-react";
import { Link } from "react-router-dom";

const POINTS = [
  { icon: UserCheck, title: "Học thử trước khi đăng ký", text: "Con làm quen với gia sư ở buổi đầu rồi bạn mới quyết định." },
  { icon: MessageCircle, title: "Nhắn tin trước khi chọn", text: "Trao đổi trực tiếp với từng gia sư ứng tuyển trên hệ thống." },
  { icon: Repeat, title: "Đổi gia sư nếu không hợp", text: "Không hợp thì chọn lại, không bị ràng buộc dài hạn." },
];

export function Hero({ onOpenContactModal }) {
  return (
    <section className="bg-background">
      <div className="mx-auto grid max-w-7xl 2xl:max-w-[1440px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:px-8 lg:py-28 2xl:px-12 2xl:py-32">
        <div>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.15] tracking-tight text-foreground sm:text-5xl 2xl:text-6xl">
            Tìm gia sư tiếng Anh <span className="text-primary">phù hợp</span> cho con
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Học 1 kèm 1 với gia sư đã được xác minh. Phụ huynh nhắn tin trực tiếp, chọn người phù hợp và theo dõi việc học của con.
          </p>
          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <Link to="/tutors"
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]">
              Tìm gia sư <ArrowRight className="h-4 w-4" />
            </Link>
            <button type="button" onClick={onOpenContactModal}
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-border bg-card px-6 py-3.5 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.98]">
              Nhận tư vấn tìm gia sư
            </button>
          </div>
        </div>

        <ul className="space-y-4 rounded-2xl border border-border bg-card p-6">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary dark:bg-blue-950/40">
                <Icon size={18} />
              </span>
              <span>
                <span className="block font-semibold text-foreground">{title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
export default Hero;
