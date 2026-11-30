import { useEffect, useState } from "react";

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Số chạy dần từ `from` đến `to` trong `duration` mili giây (chậm dần về cuối).
 * Người dùng giảm chuyển động, hoặc `from === to`, thì trả thẳng giá trị đích.
 */
export function useCountUp(from, to, duration = 900) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? to : from));

  useEffect(() => {
    if (from === to || prefersReducedMotion()) {
      setValue(to);
      return undefined;
    }
    let frame = 0;
    let startedAt = null;
    const step = (time) => {
      startedAt ??= time;
      const ratio = Math.min(1, (time - startedAt) / duration);
      const eased = 1 - (1 - ratio) ** 3;
      setValue(Math.round(from + (to - from) * eased));
      if (ratio < 1) frame = requestAnimationFrame(step);
    };
    setValue(from);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [from, to, duration]);

  return value;
}
