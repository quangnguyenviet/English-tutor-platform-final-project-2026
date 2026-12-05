const steps = [
  { title: "Nhận tư vấn & đăng lớp tìm gia sư", description: "Phụ huynh để lại nhu cầu, được tư vấn và đăng lớp theo trình độ, mục tiêu, lịch học của con." },
  { title: "Chọn gia sư phù hợp", description: "Xem hồ sơ gia sư ứng tuyển, nhắn tin trao đổi và chọn người phù hợp nhất." },
  { title: "Học thử miễn phí", description: "Buổi trải nghiệm để con làm quen và đánh giá mức độ tương tác." },
  { title: "Bắt đầu học 1 kèm 1", description: "Con học đều đặn theo lịch đã thống nhất với gia sư." },
  { title: "Theo dõi tiến độ của con", description: "Xem nhật ký buổi học, lời nhắc của gia sư và bài tập cần hoàn thiện." },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-y border-border bg-card py-20">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-4 sm:px-6 lg:px-8 2xl:px-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">5 bước bắt đầu tìm gia sư cho con</h2>
        <p className="mt-2 max-w-xl text-muted-foreground">Quy trình đơn giản để phụ huynh đăng ký và đồng hành cùng con.</p>
        <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          <div aria-hidden="true" className="absolute left-5 right-5 top-5 hidden border-t border-dashed border-border lg:block" />
          {steps.map((item, index) => (
            <li key={item.title} className="relative">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background font-mono text-sm font-semibold text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-base font-semibold text-foreground">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
export default HowItWorks;
