import { useEffect } from "react";
import { MapPinOff, PhoneOff, ShieldAlert, ShieldCheck } from "lucide-react";
import Button from "../ui/Button";

const rules = [
  {
    icon: PhoneOff,
    title: "Không chia sẻ số điện thoại",
    text: "Gồm cả Zalo, Facebook, email. Tin nhắn chứa số điện thoại, email hoặc liên kết mạng xã hội sẽ bị chặn và được lưu lại để trung tâm kiểm duyệt.",
  },
  {
    icon: MapPinOff,
    title: "Không chia sẻ địa chỉ nhà",
    text: "Đừng gửi số nhà, tên đường cho gia sư. Trong khung chat và đề xuất, gia sư chỉ thấy phường/xã, tỉnh/thành theo hồ sơ của bạn.",
  },
  {
    icon: ShieldCheck,
    title: "Số điện thoại được mở đúng lúc",
    text: "Khi bạn đồng ý một đề xuất lớp học, hệ thống tự mở số điện thoại của bạn cho gia sư đó. Bạn không cần tự gửi.",
  },
];

/** Thông báo chính sách phụ huynh phải đồng ý trước khi vào phòng chat với gia sư. */
export default function ChatPolicyModal({ onAccept, onCancel }) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog" aria-modal="true" aria-labelledby="chat-policy-title">
      <div className="fade-slide-in flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-200 p-5 dark:border-slate-800">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
            <ShieldAlert size={18} />
          </div>
          <div className="min-w-0">
            <h2 id="chat-policy-title" className="text-base font-semibold text-slate-900 dark:text-white">Lưu ý trước khi trò chuyện</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Quy định bảo vệ thông tin cá nhân của gia đình bạn</p>
          </div>
        </div>

        <ul className="min-h-0 space-y-4 overflow-y-auto p-5">
          {rules.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                <Icon size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="secondary" className="cursor-pointer" onClick={onCancel}>Quay lại</Button>
          <Button className="cursor-pointer" onClick={onAccept} autoFocus>Tôi đã hiểu và đồng ý</Button>
        </div>
      </div>
    </div>
  );
}
