import { Link } from "react-router-dom";

const FAQS = [
  { q: "Tìm gia sư có mất phí không?", a: "Dịch vụ tư vấn, kết nối và tìm gia sư của EnglishPath dành cho phụ huynh hoàn toàn miễn phí." },
  { q: "Làm sao chọn được gia sư phù hợp?", a: "Bạn đăng nhu cầu, gia sư ứng tuyển, sau đó bạn xem hồ sơ và nhắn tin trao đổi trước khi chọn." },
  { q: "Làm sao biết con tiến bộ?", a: "Bạn xem nhật ký từng buổi học, lời nhắc của gia sư và bài tập cần hoàn thiện ngay trên hệ thống." },
  { q: "Tôi có phải cam kết dài hạn không?", a: "Không. Bạn thống nhất lịch và học phí với gia sư theo từng đề xuất lớp." },
  { q: "Gia sư được xác minh ra sao?", a: "Hồ sơ, bằng cấp và chứng chỉ được kiểm tra trước khi gia sư nhận lớp." },
];

export function FaqShort() {
  return (
    <section className="border-t border-border bg-background py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Câu hỏi thường gặp</h2>
        <div className="mt-8 divide-y divide-border border-y border-border">
          {FAQS.map(({ q, a }, i) => (
            <details key={q} open={i === 0} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden="true" className="text-muted-foreground group-open:hidden">+</span>
                <span aria-hidden="true" className="hidden text-muted-foreground group-open:inline">–</span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
        <Link to="/faq" className="mt-6 inline-flex rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
          Xem tất cả câu hỏi
        </Link>
      </div>
    </section>
  );
}
export default FaqShort;
