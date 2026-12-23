import { Phone, Mail, MapPin, Clock } from "lucide-react";

const CONTACT_ITEMS = [
  { icon: Phone, label: "Hotline", value: "1900 6868", href: "tel:19006868" },
  { icon: Mail, label: "Email", value: "hotro@englishpath.edu.vn", href: "mailto:hotro@englishpath.edu.vn" },
  { icon: MapPin, label: "Địa chỉ", value: "Hà Nội & TP. Hồ Chí Minh" },
  { icon: Clock, label: "Giờ làm việc", value: "08:00 - 21:00 (T2 - CN)" },
];

export function GuestContactPage() {
  return (
    <div className="flex flex-grow items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-foreground">Liên hệ với EnglishPath</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Gọi hoặc nhắn cho chúng tôi, trung tâm sẽ tư vấn tìm gia sư phù hợp cho con bạn.
        </p>

        <div className="mt-8 space-y-4 text-left">
          {CONTACT_ITEMS.map(({ icon: Icon, label, value, href }) => {
            const content = (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="truncate font-semibold text-foreground">{value}</p>
                </div>
              </div>
            );
            return href ? (
              <a key={label} href={href} className="block transition-opacity hover:opacity-80">
                {content}
              </a>
            ) : (
              <div key={label}>{content}</div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default GuestContactPage;
