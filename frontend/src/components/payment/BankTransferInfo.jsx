import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink } from "lucide-react";
import QRCode from "qrcode";
import Button from "../ui/Button";
import { formatDateTime, formatVnd } from "../../lib/paymentModel";
import { parseVietQr } from "../../lib/vietQr";

/**
 * Mã QR và thông tin chuyển khoản của một khoản học phí.
 * Có shareLink (lễ tân) thì thêm nút sao chép toàn bộ thông tin và tải ảnh QR để gửi phụ huynh.
 */
export default function BankTransferInfo({ qr, shareLink }) {
  const [image, setImage] = useState("");
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const bank = parseVietQr(qr.qrCode);

  useEffect(() => {
    let active = true;
    const render = qr.qrCode ? QRCode.toDataURL(qr.qrCode, { margin: 2, width: 320 }) : Promise.resolve("");
    render.then((url) => active && setImage(url)).catch(() => active && setImage(""));
    return () => { active = false; };
  }, [qr.qrCode]);

  async function copy(key, text) {
    setError("");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
    } catch {
      setError("Không sao chép được, hãy bôi đen và chép tay.");
    }
  }

  const rows = [
    ...(bank
      ? [
          { key: "bank", label: "Ngân hàng", text: bank.bankName },
          { key: "account", label: "Số tài khoản", text: bank.accountNumber },
        ]
      : []),
    ...(qr.bankAccountName ? [{ key: "holder", label: "Chủ tài khoản", text: qr.bankAccountName }] : []),
    { key: "amount", label: "Số tiền", text: formatVnd(qr.amount), raw: String(Math.round(Number(qr.amount))) },
    ...(bank?.content ? [{ key: "content", label: "Nội dung chuyển khoản", text: bank.content }] : []),
  ];

  const shareText = [
    ...rows.map((row) => `${row.label}: ${row.text}`),
    `Mã hết hạn lúc ${formatDateTime(qr.expiresAt)}`,
    `Link thanh toán: ${shareLink}`,
  ].join("\n");

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
      {image && <img src={image} alt="Mã QR chuyển khoản học phí" className="mx-auto h-44 w-44 rounded-xl bg-white" />}
      <dl className="divide-y divide-slate-200 dark:divide-slate-800">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{row.label}</dt>
              <dd className="break-all font-mono text-sm font-semibold text-slate-900 dark:text-white">{row.text}</dd>
            </div>
            <button type="button" onClick={() => copy(row.key, row.raw || row.text)} aria-label={`Sao chép ${row.label.toLowerCase()}`}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-all hover:bg-slate-100 active:scale-[0.98] dark:text-slate-400 dark:hover:bg-slate-800">
              {copied === row.key ? <Check size={15} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={15} />}
            </button>
          </div>
        ))}
      </dl>
      <p className="text-xs text-amber-700 dark:text-amber-400">
        Chuyển đúng số tiền và nội dung. Mã và số tài khoản này hết hạn lúc {formatDateTime(qr.expiresAt)}.
      </p>
      {error && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {shareLink && (
          <>
            <Button type="button" size="sm" onClick={() => copy("all", shareText)} className="cursor-pointer">
              {copied === "all" ? <Check size={14} /> : <Copy size={14} />}
              {copied === "all" ? "Đã sao chép" : "Sao chép thông tin gửi phụ huynh"}
            </Button>
            {image && (
              <Button as="a" href={image} download="ma-qr-hoc-phi.png" size="sm" variant="outline">
                <Download size={14} /> Tải ảnh QR
              </Button>
            )}
          </>
        )}
        {qr.checkoutUrl && (
          <Button as="a" href={qr.checkoutUrl} target="_blank" rel="noreferrer" size="sm" variant="outline">
            <ExternalLink size={14} /> Mở trang thanh toán
          </Button>
        )}
      </div>
    </div>
  );
}
