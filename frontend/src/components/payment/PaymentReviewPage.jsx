import { useEffect, useState } from "react";
import { AlertTriangle, FileSpreadsheet, Loader2, Search } from "lucide-react";
import PageHeader from "../ui/PageHeader";
import Card from "../ui/Card";
import Button from "../ui/Button";
import Pagination from "../ui/Pagination";
import ModalShell from "./ModalShell";
import MoneyRow from "./MoneyRow";
import ClassPaymentGroups from "./ClassPaymentGroups";
import PaymentTabs from "./PaymentTabs";
import { PaymentListSkeleton } from "./PaymentSkeleton";
import { usePaymentList } from "./usePaymentData";
import { apiGetPayment, apiGetPaymentTotal, apiSearchPayments } from "../../lib/paymentApi";
import { PERIOD_TYPES, customPeriod, periodOptions, todayIso } from "../../lib/periodRange";
import { exportPayments } from "../../lib/paymentExport";
import { useToast } from "../../hooks/useToast";
import {
  PAYOS_PAYMENT_STATUS,
  PAYOS_PAYMENT_TABS,
  formatDateTime,
  formatVnd,
} from "../../lib/paymentModel";

function useDebounced(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const REVIEW_TABS = [
  { key: PAYOS_PAYMENT_STATUS.UNPAID, label: "Chờ thanh toán" },
  { key: PAYOS_PAYMENT_STATUS.PAID, label: "Đã thu" },
];

const PAGE_SIZE = 20;

const viDate = (value) => new Date(value).toLocaleDateString("vi-VN");

function rowProps(payment) {
  const parent = payment.payerType === "PARENT";
  const name = parent ? payment.parentName : payment.tutorName;
  const phone = parent ? payment.parentPhone : payment.tutorPhone;
  const overdue =
    !payment.paidAt && payment.dueDate && payment.dueDate < new Date().toISOString().slice(0, 10);
  let note = null;
  if (payment.paidAt) note = `Thu ${viDate(payment.paidAt)}`;
  else if (payment.dueDate) note = `${overdue ? "Quá hạn" : "Hạn"} ${viDate(`${payment.dueDate}T00:00:00`)}`;
  return {
    title: payment.className || `Lớp #${payment.classId}`,
    sub: [parent ? "Phụ huynh" : "Gia sư", name, phone].filter(Boolean).join(" · "),
    amount: formatVnd(payment.amount),
    note,
    alert: Boolean(overdue),
  };
}

const fieldClass =
  "rounded-xl border border-slate-200 bg-white py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white";

/**
 * Màn hình khoản phí dùng chung cho Kế toán và Admin: xem chỉ đọc.
 * Thanh toán diễn ra qua QR PayOS của gia sư; xử lý giao dịch bất thường
 * nằm ở trang "Giao dịch thanh toán".
 */
export default function PaymentReviewPage() {
  const [tab, setTab] = useState(PAYOS_PAYMENT_STATUS.UNPAID);
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebounced(keyword);
  const [periodType, setPeriodType] = useState("all");
  const [periodValue, setPeriodValue] = useState("");
  const [day, setDay] = useState(todayIso);
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  const [exporting, setExporting] = useState(false);
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState("");

  const options = periodOptions(periodType);
  const period =
    options.find((o) => o.value === periodValue) || options[0] || customPeriod(periodType, day, rangeFrom, rangeTo);
  const paidFrom = period?.paidFrom;
  const paidTo = period?.paidTo;
  const isPaidTab = tab === PAYOS_PAYMENT_STATUS.PAID;
  const searching = debouncedKeyword.trim() !== "";
  const searchQuery = {
    status: tab,
    keyword: debouncedKeyword,
    byPayer: true,
    ...(isPaidTab ? { paidFrom, paidTo } : {}),
  };
  const otherTab = REVIEW_TABS.find((t) => t.key !== tab);

  const list = usePaymentList(
    () =>
      apiSearchPayments({
        status: tab,
        // Bộ lọc kỳ là lọc theo ngày thu nên chỉ áp cho khoản đã thu.
        ...(isPaidTab ? { paidFrom, paidTo } : {}),
        page: page - 1,
        size: PAGE_SIZE,
      }),
    [tab, paidFrom, paidTo, page]
  );

  useEffect(() => {
    let cancelled = false;
    setSummary(null);
    const paid = { status: PAYOS_PAYMENT_STATUS.PAID, keyword: debouncedKeyword, byPayer: true, paidFrom, paidTo };
    const waiting = { status: PAYOS_PAYMENT_STATUS.UNPAID, keyword: debouncedKeyword, byPayer: true };
    Promise.all([
      apiGetPaymentTotal(paid),
      apiGetPaymentTotal(waiting),
      apiSearchPayments({ ...paid, size: 1 }),
      apiSearchPayments({ ...waiting, size: 1 }),
    ])
      .then(([paidTotal, waitingTotal, paidPage, waitingPage]) => {
        if (cancelled) return;
        setSummary({
          paidTotal,
          waitingTotal,
          counts: { PAID: paidPage?.totalItems ?? 0, UNPAID: waitingPage?.totalItems ?? 0 },
        });
      })
      .catch(() => {
        if (!cancelled) setSummary({ paidTotal: null, waitingTotal: null, counts: undefined });
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedKeyword, paidFrom, paidTo]);

  async function handleExport() {
    setExporting(true);
    try {
      const range = isPaidTab ? { paidFrom, paidTo } : {};
      const suffix = isPaidTab ? `da-thu_${paidFrom || "dau"}_${paidTo || todayIso()}` : `cho-thanh-toan_${todayIso()}`;
      const count = await exportPayments(
        searching ? searchQuery : { status: tab, ...range },
        `khoan-thu_${suffix}.xlsx`
      );
      if (count) toast.success(`Đã xuất ${count} khoản ra Excel.`);
      else toast.error("Không có khoản nào để xuất.");
    } catch (err) {
      toast.error(err.message || "Không xuất được file Excel.");
    } finally {
      setExporting(false);
    }
  }

  function openDetail(payment) {
    setDetail(null);
    setDetailError("");
    setViewing(payment);
    apiGetPayment(payment.id)
      .then(setDetail)
      .catch((err) => setDetailError(err.message || "Không tải được chi tiết khoản phí."));
  }

  const current = detail || viewing;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Khoản thu"
        actions={
          <Button variant="outline" onClick={handleExport} disabled={exporting} className="cursor-pointer">
            {exporting ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
            Xuất Excel
          </Button>
        }
      />

      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {isPaidTab ? `Đã thu · ${period ? period.label : "Toàn thời gian"}` : "Đang chờ thanh toán"}
        </p>
        <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white">
          {formatVnd(isPaidTab ? summary?.paidTotal : summary?.waitingTotal)}
        </p>
      </div>

      <PaymentTabs
        active={tab}
        onChange={(key) => {
          setTab(key);
          setPage(1);
        }}
        counts={summary?.counts}
        tabs={REVIEW_TABS}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="SĐT phụ huynh/gia sư, mã lớp, tên gia sư"
            aria-label="Tìm khoản thu"
            className={`${fieldClass} w-full pl-9 pr-3 placeholder:text-slate-400`}
          />
        </div>
        {isPaidTab && (
          <>
            <select
              value={periodType}
              onChange={(e) => {
                setPeriodType(e.target.value);
                setPeriodValue("");
                setPage(1);
              }}
              aria-label="Lọc doanh thu theo"
              className={`${fieldClass} cursor-pointer px-3`}
            >
              {PERIOD_TYPES.map((t) => (
                <option key={t.key} value={t.key}>{t.label}</option>
              ))}
            </select>
            {options.length > 0 && (
              <select
                value={period.value}
                onChange={(e) => {
                  setPeriodValue(e.target.value);
                  setPage(1);
                }}
                aria-label="Chọn kỳ"
                className={`${fieldClass} cursor-pointer px-3`}
              >
                {options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}
            {periodType === "day" && (
              <input
                type="date"
                value={day}
                max={todayIso()}
                onChange={(e) => {
                  setDay(e.target.value);
                  setPage(1);
                }}
                aria-label="Ngày thu"
                className={`${fieldClass} px-3 dark:[color-scheme:dark]`}
              />
            )}
            {periodType === "range" && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={rangeFrom}
                  max={rangeTo || todayIso()}
                  onChange={(e) => {
                    setRangeFrom(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Từ ngày"
                  className={`${fieldClass} min-w-0 px-3 dark:[color-scheme:dark]`}
                />
                <span className="text-sm text-slate-500 dark:text-slate-400">đến</span>
                <input
                  type="date"
                  value={rangeTo}
                  min={rangeFrom || undefined}
                  max={todayIso()}
                  onChange={(e) => {
                    setRangeTo(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Đến ngày"
                  className={`${fieldClass} min-w-0 px-3 dark:[color-scheme:dark]`}
                />
              </div>
            )}
          </>
        )}
      </div>

      {searching ? (
        <ClassPaymentGroups
          query={searchQuery}
          onOpen={openDetail}
          otherTab={otherTab}
          otherCount={summary?.counts?.[otherTab.key] ?? 0}
          onSwitchTab={() => {
            setTab(otherTab.key);
            setPage(1);
          }}
        />
      ) : (
        <>
      <Card padded={false}>
        {list.loading ? (
          <PaymentListSkeleton />
        ) : list.error ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <AlertTriangle size={20} className="text-rose-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">{list.error}</p>
            <Button variant="outline" size="sm" onClick={list.reload} className="cursor-pointer">
              Thử lại
            </Button>
          </div>
        ) : list.items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Không có khoản phí nào trong mục này.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {list.items.map((payment) => (
              <MoneyRow key={payment.id} {...rowProps(payment)} onClick={() => openDetail(payment)} />
            ))}
          </div>
        )}
      </Card>

      <Pagination page={page} totalPages={list.totalPages} onChange={setPage} />
        </>
      )}

      {viewing && (
        <ModalShell
          open
          title="Chi tiết khoản phí"
          subtitle={current?.className || `Lớp #${current?.classId}`}
          onClose={() => setViewing(null)}
          footer={
            <Button variant="outline" onClick={() => setViewing(null)} className="cursor-pointer">
              Đóng
            </Button>
          }
        >
          {detailError ? (
            <p className="text-sm text-rose-600 dark:text-rose-400">{detailError}</p>
          ) : !detail ? (
            <div className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Số tiền</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white">{formatVnd(detail.amount)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Trạng thái</dt>
                <dd className="text-slate-900 dark:text-white">
                  {(PAYOS_PAYMENT_TABS.find((t) => t.key === detail.status)?.label) || detail.status || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Học viên</dt>
                <dd className="text-slate-900 dark:text-white">{detail.studentName || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Phụ huynh</dt>
                <dd className="text-slate-900 dark:text-white">
                  {detail.parentName || "—"}
                  {detail.parentPhone ? (
                    <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">{detail.parentPhone}</span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Gia sư</dt>
                <dd className="text-slate-900 dark:text-white">
                  {detail.tutorName || "—"}
                  {detail.tutorPhone ? (
                    <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">{detail.tutorPhone}</span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Loại khoản</dt>
                <dd className="text-slate-900 dark:text-white">
                  {detail.payerType === "PARENT" ? "Học phí phụ huynh" : "Phí nhận lớp của gia sư"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Mã lớp · Mã khoản</dt>
                <dd className="font-mono text-slate-900 dark:text-white">#{detail.classId} · #{detail.id}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Tạo lúc</dt>
                <dd className="font-mono text-slate-900 dark:text-white">{formatDateTime(detail.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Thời điểm thanh toán</dt>
                <dd className="font-mono text-slate-900 dark:text-white">{formatDateTime(detail.paidAt)}</dd>
              </div>
            </dl>
          )}
        </ModalShell>
      )}
    </div>
  );
}
