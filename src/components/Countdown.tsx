"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "framer-motion";

interface UnitProps {
  label: string;
  value: number;
  /** Bề rộng cột cố định để các đơn vị không nhảy layout */
  minWidth?: number;
}

/**
 * Một đơn vị thời gian trong thẻ kính mờ.
 * Số được "lật" mượt khi thay đổi bằng AnimatePresence + rotateX.
 */
function TimeUnit({ label, value, minWidth = 62 }: UnitProps) {
  const reduce = useReducedMotion();
  const padded = String(value).padStart(2, "0");

  return (
    <div
      className="flex flex-col items-center gap-1.5"
      style={{ minWidth }}
    >
      <div className="relative h-12 sm:h-14 w-full overflow-hidden [perspective:600px]">
        {/* Chỉ một lớp số: số cũ lật đi trước, số mới lật vào sau.
            Dùng mode="wait" để không bao giờ chồng 2 con số lên nhau. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={padded}
            initial={reduce ? { opacity: 0 } : { opacity: 0, rotateX: -85, y: -8 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, rotateX: 0, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, rotateX: 85, y: 8 }}
            transition={{ duration: reduce ? 0.1 : 0.3, ease: "easeOut" }}
            className="absolute inset-0 flex items-center justify-center text-3xl sm:text-4xl font-bold tabular-nums text-[var(--snow)]"
            style={{ transformOrigin: "center" }}
          >
            {padded}
          </motion.div>
        </AnimatePresence>
      </div>
      <span className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-[var(--mist)]/70">
        {label}
      </span>
    </div>
  );
}

interface CountdownProps {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** true nếu đồng hồ đã render an toàn ở client */
  mounted: boolean;
}

/**
 * Đồng hồ đếm ngược dạng thẻ kính mờ (glassmorphism).
 */
export default function Countdown({
  days,
  hours,
  minutes,
  seconds,
  mounted,
}: CountdownProps) {
  // Trước khi mount: hiển thị skeleton để tránh lệch hydration
  if (!mounted) {
    return (
      <div
        className="glass rounded-3xl px-4 sm:px-8 py-5 sm:py-6 flex items-center justify-center gap-3 sm:gap-6"
        aria-hidden
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col items-center gap-2 w-16">
            <div className="h-12 sm:h-14 w-14 rounded-xl bg-white/5 animate-pulse" />
            <div className="h-2 w-8 rounded bg-white/5 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className="glass rounded-3xl px-4 sm:px-8 py-5 sm:py-6 flex items-center justify-center gap-2 sm:gap-5"
      role="timer"
      aria-label="Thời gian còn lại tới Giáng Sinh"
    >
      <TimeUnit label="Ngày" value={days} minWidth={68} />
      <span className="text-2xl sm:text-3xl text-[var(--gold)]/60 pb-5">:</span>
      <TimeUnit label="Giờ" value={hours} />
      <span className="text-2xl sm:text-3xl text-[var(--gold)]/60 pb-5">:</span>
      <TimeUnit label="Phút" value={minutes} />
      <span className="text-2xl sm:text-3xl text-[var(--gold)]/60 pb-5">:</span>
      <TimeUnit label="Giây" value={seconds} />
    </div>
  );
}
