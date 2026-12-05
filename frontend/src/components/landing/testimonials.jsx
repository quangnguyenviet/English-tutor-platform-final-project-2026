const testimonials = [
  { name: "Chị Nguyễn Lan Anh", role: "Phụ huynh bé Minh Anh · Lớp 6, Hà Nội", avatar: "LA",
    content: "Bé từng rất ngại nói tiếng Anh. Từ khi học với cô Thu Hà, bé tự tin hẳn. Nhật ký buổi học giúp tôi nắm rõ con cải thiện phát âm ra sao." },
  { name: "Anh Trần Hoàng Nam", role: "Phụ huynh bé Đức Huy · Lớp 8, TP.HCM", avatar: "HN",
    content: "Tôi đăng nhu cầu, vài hôm sau đã có gia sư ứng tuyển. Được nhắn tin trao đổi kỹ trước khi chọn nên tôi rất yên tâm." },
  { name: "Chị Phạm Thu Trang", role: "Phụ huynh bé Bảo Ngọc · Lớp 4, Đà Nẵng", avatar: "TT",
    content: "Bé học thử buổi đầu là thích ngay. Nhật ký buổi học và bài tập gia sư giao giúp tôi theo dõi con rất dễ." },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="border-t border-border bg-background py-20">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-4 sm:px-6 lg:px-8 2xl:px-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Phụ huynh nói gì về EnglishPath</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {testimonials.map((item) => (
            <figure key={item.name} className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6">
              <blockquote className="text-sm leading-relaxed text-foreground">“{item.content}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-primary dark:bg-blue-950/40">{item.avatar}</span>
                <span>
                  <span className="block text-sm font-semibold text-foreground">{item.name}</span>
                  <span className="block text-xs text-muted-foreground">{item.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
export default Testimonials;
