import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, Landmark, Lightbulb } from "lucide-react";
import QRCode from "qrcode";
import Button from "../ui/Button";
import { formatDateTime } from "../../lib/paymentModel";
import { parseVietQr } from "../../lib/vietQr";

/** 40000 -> "40,000" như trang chuyển khoản (không kèm đơn vị). */
function formatVndPlain(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? n.toLocaleString("en-US") : "—";
}

/**
 * Logo thương hiệu đặt trong public/payment/ (VietQR, NAPAS 247, ngân hàng theo mã BIN).
 * Chưa có file thì ẩn hẳn, không hiện ảnh vỡ.
 */
function BrandLogo({ src, alt, className, divider = false }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <span className="flex items-center gap-4">
      {divider && <span className="h-8 w-px bg-[#1d3a6b]" aria-hidden="true" />}
      <img src={src} alt={alt} className={`w-auto ${className}`} onError={() => setFailed(true)} />
    </span>
  );
}

/** Logo ngân hàng tròn cạnh tên; chưa có file logo thì dùng icon ngân hàng. */
function BankIcon({ bin }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#dee2e6] bg-white text-[#1d3a6b]">
      {failed
        ? <Landmark size={20} />
        : <img src={`/payment/banks/${bin}.png`} alt="" className="h-full w-full object-contain" onError={() => setFailed(true)} />}
    </span>
  );
}

/**
 * Mã QR và thông tin chuyển khoản của một khoản học phí.
 * Có shareLink (nhân viên hỗ trợ) thì thêm nút sao chép toàn bộ thông tin và tải ảnh QR để gửi phụ huynh.
 */
export default function BankTransferInfo({ qr, shareLink, onCancel }) {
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
    ...(qr.bankAccountName ? [{ key: "holder", label: "Chủ tài khoản", text: qr.bankAccountName }] : []),
    ...(bank ? [{ key: "account", label: "Số tài khoản", text: bank.accountNumber, copy: true }] : []),
    { key: "amount", label: "Số tiền", text: `${formatVndPlain(qr.amount)} vnd`, raw: String(Math.round(Number(qr.amount))), copy: true },
    ...(bank?.content ? [{ key: "content", label: "Nội dung", text: bank.content, copy: true }] : []),
  ];

  const shareText = [
    ...(bank ? [`Ngân hàng: ${bank.bankFullName}`] : []),
    ...rows.map((row) => `${row.label}: ${row.text}`),
    `Mã hết hạn lúc ${formatDateTime(qr.expiresAt)}`,
    `Link thanh toán: ${shareLink}`,
  ].join("\n");

  return (
    <div className="space-y-4">
      {/* Khung thanh toán luôn nền trắng như trang chuyển khoản, kể cả ở giao diện tối. */}
      <div className="@container rounded-2xl border border-slate-200 bg-white px-5 py-6 text-[#212529] dark:border-slate-700">
        <p className="flex items-center justify-center gap-3 text-center text-[15px] text-[#212529]">
          <Lightbulb size={30} strokeWidth={1.5} className="shrink-0" />
          <span>
            Mở App Ngân hàng bất kỳ để <b>quét mã VietQR</b> hoặc <b>chuyển khoản</b> chính xác số tiền bên dưới
          </span>
        </p>

        <div className="mt-6 grid gap-8 @xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @xl:items-start">
          <div className="flex flex-col items-center">
            <BrandLogo src="/payment/vietqr.png" alt="VietQR" className="mb-2 h-9" />
            <div className="border-2 border-[#1d3a6b] bg-white p-1.5">
              {image
                ? <img src={image} alt="Mã QR chuyển khoản học phí" className="h-60 w-60" />
                : <div className="h-60 w-60 animate-pulse bg-slate-200" />}
            </div>
            <div className="mt-3 flex items-center gap-4">
              <BrandLogo src="/payment/napas247.png" alt="NAPAS 247" className="h-6" />
              {bank && <BrandLogo src={`/payment/banks/${bank.bin}.png`} alt={bank.bankName} className="h-6" divider />}
            </div>
            {onCancel && (
              <button type="button" onClick={onCancel}
                className="mt-7 cursor-pointer rounded-md border border-[#ced4da] bg-white px-10 py-2.5 text-[15px] font-medium text-[#6c757d] transition-colors hover:bg-[#f8f9fa] active:scale-[0.98]">
                Đóng
              </button>
            )}
          </div>

          <div className="flex flex-col gap-4">
            {bank && (
              <div className="flex items-center gap-3">
                <BankIcon bin={bank.bin} />
                <div className="min-w-0">
                  <p className="text-[17px] text-[#6c757d]">Ngân hàng</p>
                  <p className="text-[17px] font-semibold text-[#212529]">{bank.bankFullName}</p>
                </div>
              </div>
            )}
            <dl className="flex flex-col gap-3.5">
              {rows.map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <dt className="text-[17px] text-[#6c757d]">{row.label}:</dt>
                    <dd className="break-all text-[17px] font-bold text-[#212529]">{row.text}</dd>
                  </div>
                  {row.copy && (
                    <button type="button" onClick={() => copy(row.key, row.raw || row.text)} aria-label={`Sao chép ${row.label.toLowerCase()}`}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#e6f4ee] px-3 py-1.5 text-[14px] font-semibold text-[#495057] transition-colors hover:bg-[#d3ecdf] active:scale-[0.98]">
                      {copied === row.key ? <><Check size={13} /> Đã chép</> : "Sao chép"}
                    </button>
                  )}
                </div>
              ))}
            </dl>
            <p className="mt-6 text-[17px] text-[#212529]">
              Lưu ý : Nhập chính xác số tiền <b>{formatVndPlain(qr.amount)}</b> khi chuyển khoản
            </p>
            {qr.expiresAt && <p className="-mt-2 text-xs text-[#6c757d]">Mã hết hạn lúc {formatDateTime(qr.expiresAt)}.</p>}
          </div>
        </div>
      </div>

      {error && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      {shareLink && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => copy("all", shareText)} className="cursor-pointer">
            {copied === "all" ? <Check size={14} /> : <Copy size={14} />}
            {copied === "all" ? "Đã sao chép" : "Sao chép thông tin gửi phụ huynh"}
          </Button>
          {image && (
            <Button as="a" href={image} download="ma-qr-hoc-phi.png" size="sm" variant="outline">
              <Download size={14} /> Tải ảnh QR
            </Button>
          )}
          {qr.checkoutUrl && (
            <Button as="a" href={qr.checkoutUrl} target="_blank" rel="noreferrer" size="sm" variant="outline">
              <ExternalLink size={14} /> Mở trang thanh toán
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
