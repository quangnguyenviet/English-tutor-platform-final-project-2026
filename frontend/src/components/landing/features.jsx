import { Check, FileText } from "lucide-react";

const Panel = ({ children }) => (
  <div className="rounded-2xl border border-border bg-muted/60 p-6">{children}</div>
);

function TutorPanel() {
  return (
    <Panel>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-primary dark:bg-blue-950/40">TH</span>
        <div>
          <p className="text-sm font-semibold text-foreground">Cô Thu Hà</p>
          <p className="text-xs text-muted-foreground">IELTS 8.0 · 5 năm kinh nghiệm</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">Giao tiếp</span>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">Lớp 4–9</span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">Đã xác minh</span>
      </div>
    </Panel>
  );
}

function ProposalPanel() {
  return (
    <Panel>
      <div className="flex items-center gap-3 rounded-xl border border-primary/40 bg-card p-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-primary dark:bg-blue-950/40"><FileText size={16} /></span>
        <div>
          <p className="text-sm font-semibold text-foreground">Đề xuất lớp học</p>
          <p className="text-xs text-muted-foreground">2 buổi/tuần · Thứ 3, 5 · 19:00 · 250.000đ/buổi</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2 text-xs font-medium">
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">Đồng ý</span>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">Nhắn lại</span>
      </div>
    </Panel>
  );
}

function LogPanel() {
  return (
    <Panel>
      <div className="flex items-center justify-between text-sm">
        <div><p className="font-semibold text-foreground">Buổi 11 · 12/12</p><p className="text-xs text-muted-foreground">Chủ đề: Gia đình</p></div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">Hoàn thành</span>
      </div>
      <div className="mt-4 border-t border-border pt-3 text-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Lời nhắc của gia sư</p>
        <p className="mt-1 text-foreground">Bé nói tự tin hơn, cần luyện thêm viết đoạn văn ngắn.</p>
      </div>
    </Panel>
  );
}

const features = [
  {
    title: "Tìm và chọn gia sư phù hợp",
    description: "Lọc theo trình độ, mục tiêu học (giao tiếp, thi cử, lấy lại gốc) và khung giờ rảnh của con.",
    bullets: ["Hồ sơ, chứng chỉ và kinh nghiệm hiển thị rõ", "Xem nhiều gia sư ứng tuyển cho cùng một tin", "Học thử trước khi quyết định"],
    Panel: TutorPanel,
  },
  {
    title: "Nhắn tin và chốt lớp ngay trên hệ thống",
    description: "Trao đổi trực tiếp với gia sư, nhận đề xuất lớp rõ lịch học và học phí.",
    bullets: ["Nhắn tin theo từng tin đăng", "Đề xuất lớp có lịch và học phí cụ thể", "Đồng ý đề xuất để mở lớp cho con"],
    Panel: ProposalPanel,
  },
  {
    title: "Theo dõi việc học của con",
    description: "Xem nhật ký từng buổi học, nhận xét của gia sư và bài tập con cần hoàn thiện.",
    bullets: ["Nhật ký buổi học gần nhất", "Lời nhắc của gia sư", "Danh sách bài tập kèm hạn nộp"],
    Panel: LogPanel,
  },
];

export function Features() {
  return (
    <section id="features" className="bg-background py-20">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-4 sm:px-6 lg:px-8 2xl:px-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Một nơi cho cả hành trình học của con</h2>
        <p className="mt-2 max-w-xl text-muted-foreground">Từ lúc tìm gia sư đến khi theo dõi tiến độ.</p>
        <div className="mt-14 space-y-16">
          {features.map(({ title, description, bullets, Panel: Visual }, index) => (
            <div key={title} className="grid items-center gap-8 md:grid-cols-2 md:gap-20">
              <div className={index % 2 ? "md:order-2" : ""}>
                <h3 className="text-xl font-bold text-foreground">{title}</h3>
                <p className="mt-2 text-muted-foreground">{description}</p>
                <ul className="mt-4 space-y-2">
                  {bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {b}
                    </li>
                  ))}
                </ul>
              </div>
              <Visual />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export default Features;
