import { ArrowRight, Check } from "lucide-react";

const POINTS = ["Đăng tin miễn phí", "Học thử trước khi chọn", "Không ràng buộc dài hạn"];

export function FinalCTA({ onOpenContactModal }) {
  return (
    <section className="bg-background py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-primary/20 bg-blue-50 px-6 py-12 text-center dark:bg-blue-950/30 sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Sẵn sàng tìm gia sư cho con?</h2>
          <p className="mx-auto mt-2 max-w-xl text-muted-foreground">Để lại nhu cầu hôm nay, chúng tôi sẽ tư vấn và giúp bạn tìm gia sư phù hợp.</p>
          <button type="button" onClick={onOpenContactModal}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]">
            Nhận tư vấn tìm gia sư <ArrowRight className="h-4 w-4" />
          </button>
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {POINTS.map((text) => (
              <li key={text} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-500" /> {text}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
export default FinalCTA;
