import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Search } from "lucide-react";

// Chủ đề dành cho phụ huynh. Nội dung là danh sách đoạn văn / mục để hiển thị gọn khi mở.
const TOPICS = [
  {
    id: "quy-trinh",
    title: "Quy trình tìm gia sư và học thử miễn phí",
    summary: "Các bước từ nhận tư vấn, chọn gia sư đến buổi học thử.",
    paragraphs: ["EnglishPath chuẩn hóa quy trình tìm gia sư để phụ huynh chủ động và yên tâm ở từng bước:"],
    steps: [
      "Đăng nhu cầu: nêu rõ trình độ hiện tại, mục tiêu và khung giờ rảnh của con.",
      "Chọn gia sư: gia sư ứng tuyển, bạn xem hồ sơ và nhắn tin trao đổi trước khi chọn.",
      "Học thử: con học thử một buổi để làm quen và kiểm tra độ hợp với gia sư.",
      "Vào học chính thức: nếu hài lòng, bạn đồng ý đề xuất lớp học để bắt đầu theo lịch đã thống nhất.",
    ],
  },
  {
    id: "hoc-phi",
    title: "Chính sách học phí minh bạch & linh hoạt",
    summary: "Học phí theo trình độ gia sư, không thu phí môi giới hay phí ẩn.",
    paragraphs: [
      "Dịch vụ tư vấn, kết nối và tìm gia sư dành cho phụ huynh hoàn toàn miễn phí.",
      "Học phí mỗi buổi được thống nhất giữa phụ huynh và gia sư trong đề xuất lớp học, dựa trên trình độ của gia sư và mục tiêu của con. Bạn xem rõ học phí, lịch học và hình thức học trước khi đồng ý.",
    ],
  },
  {
    id: "doi-gia-su",
    title: "Đổi gia sư khi con chưa phù hợp",
    summary: "Chọn lại gia sư nếu sau buổi học thử con chưa hợp.",
    paragraphs: [
      "Nếu sau buổi học thử con chưa phù hợp với gia sư, bạn báo cho trung tâm để được hỗ trợ ghép lại. Tin đăng của bạn quay lại trạng thái ghép lại và các gia sư khác có thể ứng tuyển.",
    ],
  },
  {
    id: "quyen-loi",
    title: "Quyền lợi của phụ huynh & học sinh",
    summary: "Cam kết về chất lượng giảng dạy và cách xử lý khi có sự cố.",
    paragraphs: [
      "Hồ sơ gia sư được thẩm định trước khi nhận lớp. Khi có vấn đề về buổi học hay thái độ giảng dạy, bạn phản ánh cho trung tâm để được lễ tân tiếp nhận và xử lý theo quy trình khiếu nại.",
    ],
  },
  {
    id: "tien-do",
    title: "Theo dõi tiến độ học của con",
    summary: "Xem nhật ký buổi học, lời nhắc của gia sư và bài tập.",
    paragraphs: [
      "Sau mỗi buổi học, gia sư ghi lại nội dung đã học, lời nhắc và bài tập. Phụ huynh xem trong mục Tiến độ của con sau khi đăng nhập.",
    ],
  },
  {
    id: "bao-mat",
    title: "Bảo mật thông tin và an toàn khi nhắn tin",
    summary: "Thông tin liên hệ chỉ mở khi bạn đồng ý đề xuất lớp.",
    paragraphs: [
      "Số điện thoại và địa chỉ nhà của bạn không hiển thị cho gia sư cho đến khi bạn đồng ý một đề xuất lớp học. Hệ thống tự chặn các tin nhắn chứa số điện thoại, email hoặc Zalo để bảo vệ gia đình.",
    ],
  },
];

const normalize = (text) => (text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

export function GuestFAQPage() {
  const { openContactModal } = useOutletContext() || {};
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(TOPICS[0].id);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return TOPICS;
    return TOPICS.filter((t) => normalize([t.title, t.summary, ...t.paragraphs, ...(t.steps || [])].join(" ")).includes(q));
  }, [query]);

  function jumpTo(id) {
    setActiveId(id);
    const el = document.getElementById(`faq-${id}`);
    if (el) {
      el.open = true;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1440px] px-4 pb-20 pt-8 sm:px-6 lg:px-8 2xl:px-12">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Hỗ trợ</p>
          <h1 className="text-2xl font-bold text-foreground">Hỏi đáp</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">Quy trình, học phí, đổi gia sư và quyền lợi của phụ huynh tại EnglishPath.</p>
        </div>
        <label className="flex w-full items-center gap-2 rounded-[10px] border border-border bg-card px-3 md:w-80">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Tìm câu hỏi</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm câu hỏi…"
            className="w-full bg-transparent py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none" />
        </label>
      </div>

      <div className="grid items-start gap-7 lg:grid-cols-[280px_minmax(0,1fr)]">
        <nav aria-label="Chủ đề" className="sticky top-24 hidden rounded-2xl border border-border bg-card p-3 lg:block">
          <p className="px-3 pb-2 pt-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Chủ đề</p>
          <ul className="space-y-0.5">
            {TOPICS.map((t, i) => (
              <li key={t.id}>
                <button type="button" onClick={() => jumpTo(t.id)}
                  className={`w-full cursor-pointer rounded-[10px] px-3 py-2 text-left text-[13px] transition-colors ${
                    activeId === t.id ? "bg-blue-50 font-semibold text-primary dark:bg-blue-950/30" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                  {String(i + 1).padStart(2, "0")} · {t.title}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center">
              <p className="font-semibold text-foreground">Không tìm thấy câu hỏi phù hợp</p>
              <p className="mt-1 text-sm text-muted-foreground">Thử từ khóa khác hoặc nhận tư vấn trực tiếp từ chuyên viên.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {visible.map((t) => (
                <details key={t.id} id={`faq-${t.id}`} open={t.id === TOPICS[0].id && !query}
                  className="group overflow-hidden rounded-2xl border border-border bg-card">
                  <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                    <span className="w-7 font-mono text-[13px] font-semibold text-primary">{String(TOPICS.indexOf(t) + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground">{t.title}</span>
                      <span className="mt-0.5 block text-[13px] text-muted-foreground">{t.summary}</span>
                    </span>
                    <span aria-hidden="true" className="text-lg text-muted-foreground group-open:hidden">+</span>
                    <span aria-hidden="true" className="hidden text-lg text-muted-foreground group-open:inline">–</span>
                  </summary>
                  <div className="space-y-3 px-5 pb-5 text-sm leading-relaxed text-muted-foreground sm:pl-16">
                    {t.paragraphs.map((p) => <p key={p}>{p}</p>)}
                    {t.steps && (
                      <ol className="list-decimal space-y-1.5 pl-5">
                        {t.steps.map((step) => <li key={step}>{step}</li>)}
                      </ol>
                    )}
                  </div>
                </details>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/20 bg-blue-50 p-6 dark:bg-blue-950/30 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-foreground">Chưa tìm thấy câu trả lời?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Để lại nhu cầu, chuyên viên sẽ tư vấn trong giờ làm việc (08:00 – 21:00). Hotline: 1900 6868.</p>
            </div>
            <button type="button" onClick={openContactModal}
              className="shrink-0 cursor-pointer rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]">
              Nhận tư vấn
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GuestFAQPage;
