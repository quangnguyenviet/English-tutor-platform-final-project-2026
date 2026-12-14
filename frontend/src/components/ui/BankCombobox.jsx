import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Check, ChevronDown } from "lucide-react";
import { VIETNAM_BANKS } from "../../lib/banks";

/**
 * Ô chọn ngân hàng: gõ để lọc, danh sách xổ xuống bên dưới ô nhập.
 * Ngân hàng ngoài danh sách vẫn gõ tay được.
 */
export default function BankCombobox({ value, onChange, className, placeholder = "Chọn hoặc gõ để tìm ngân hàng", ...rest }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);
  const listRef = useRef(null);

  const options = useMemo(() => {
    const q = (value || "").trim().toLowerCase();
    return q ? VIETNAM_BANKS.filter((b) => b.toLowerCase().includes(q)) : VIETNAM_BANKS;
  }, [value]);

  useEffect(() => {
    function onDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function pick(bank) {
    onChange(bank);
    setOpen(false);
  }

  function onKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open && options[active]) {
      e.preventDefault();
      pick(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <input
        {...rest}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        maxLength={100}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        placeholder={placeholder}
        className={clsx(className, "pr-9")}
      />
      <ChevronDown
        size={16}
        className={clsx(
          "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-transform",
          open && "rotate-180"
        )}
      />
      {open && options.length > 0 && (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {options.map((bank, i) => (
            <li
              key={bank}
              role="option"
              aria-selected={bank === value}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(bank);
              }}
              onMouseEnter={() => setActive(i)}
              className={clsx(
                "flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm text-slate-700 dark:text-slate-200",
                i === active && "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
              )}
            >
              <span>{bank}</span>
              {bank === value && <Check size={14} className="shrink-0 text-blue-600 dark:text-blue-400" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
