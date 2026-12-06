import { Clock, Eye, MessageCircleOff, ShieldQuestion } from "lucide-react";

const painPoints = [
  { icon: Eye, title: "Không biết con học tới đâu", description: "Phụ huynh bận không ngồi kèm được, thông tin từ trung tâm thường chung chung và thiếu liên tục." },
  { icon: ShieldQuestion, title: "Khó kiểm chứng gia sư", description: "Bằng cấp, phương pháp và thái độ dạy khó biết nếu chỉ qua truyền miệng." },
  { icon: MessageCircleOff, title: "Con mất gốc, ngại nói", description: "Lớp đông khiến con ngượng, ít cơ hội luyện phản xạ nói trực tiếp với giáo viên." },
  { icon: Clock, title: "Mất nhiều thời gian tìm gia sư", description: "Hỏi người quen, lướt nhóm mạng xã hội rồi vẫn khó tìm được người hợp lịch và hợp với con." },
];

export function PainPoints() {
  return (
    <section className="border-t border-border bg-background py-20">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-4 sm:px-6 lg:px-8 2xl:px-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Những lo lắng phổ biến của phụ huynh</h2>
        <p className="mt-2 max-w-xl text-muted-foreground">EnglishPath giúp bạn tìm đúng gia sư, trao đổi rõ ràng và theo dõi việc học của con.</p>
        <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {painPoints.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary dark:bg-blue-950/40">
                <Icon size={18} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export default PainPoints;
