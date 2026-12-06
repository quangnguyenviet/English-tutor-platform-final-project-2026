const trustStats = [
  { value: "2.000+", label: "Phụ huynh tin dùng" },
  { value: "500+", label: "Gia sư đã xác minh" },
  { value: "4.9/5", label: "Đánh giá hài lòng" },
  { value: "98%", label: "Tỷ lệ gia hạn" },
];

export function Trust() {
  return (
    <section className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl 2xl:max-w-[1440px] grid-cols-2 gap-y-6 px-4 py-8 text-center sm:px-6 lg:grid-cols-4 lg:px-8 2xl:px-12">
        {trustStats.map((item) => (
          <div key={item.label} className="lg:border-l lg:border-border lg:first:border-l-0">
            <div className="font-mono text-2xl font-bold text-primary sm:text-3xl">{item.value}</div>
            <div className="mt-1 text-sm text-muted-foreground">{item.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
export default Trust;
