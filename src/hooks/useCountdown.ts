"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export interface TimeLeft {
  /** Số ngày còn lại (có thể âm nếu đã quá hạn) */
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Tổng mili giây còn lại */
  total: number;
  /** true khi đã tới hoặc quá thời điểm đích */
  reached: boolean;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function diffToTarget(target: number): TimeLeft {
  const total = target - Date.now();
  const reached = total <= 0;
  // Đã tới giờ -> đồng hồ đứng yên ở 00, không đếm ngược tiếp
  const abs = reached ? 0 : total;
  const days = Math.floor(abs / DAY);
  const hours = Math.floor((abs % DAY) / HOUR);
  const minutes = Math.floor((abs % HOUR) / MINUTE);
  const seconds = Math.floor((abs % MINUTE) / SECOND);
  return {
    days,
    hours,
    minutes,
    seconds,
    total,
    reached,
  };
}

/**
 * Hook đồng hồ đếm ngược.
 * - Chỉ chạy ở client sau khi mount (tránh lỗi hydration do lệch múi giờ).
 * - `mounted` = false ở server & render đầu, giúp hiển thị placeholder.
 * - Khi đếm về 0 sẽ gọi callback onReached (chỉ gọi 1 lần).
 */
export function useCountdown(
  targetDateIso: string,
  onReached?: () => void,
): TimeLeft & { mounted: boolean } {
  const target = useMemo(() => new Date(targetDateIso).getTime(), [targetDateIso]);
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => diffToTarget(target));
  const [mounted, setMounted] = useState(false);
  const reachedRef = useRef(false);

  useEffect(() => {
    setMounted(true);

    // Cập nhật ngay khi mount cho khớp với server
    setTimeLeft(diffToTarget(target));

    const timer = setInterval(() => {
      const next = diffToTarget(target);
      setTimeLeft(next);
      if (next.reached && !reachedRef.current) {
        reachedRef.current = true;
        onReached?.();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [target, onReached]);

  return { ...timeLeft, mounted };
}

/**
 * Tính số ngày đã bên nhau từ startDate (ISO) đến hiện tại.
 * Trả về null nếu không cấu hình startDate.
 */
export function useDaysTogether(startDateIso: string): number | null {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    if (!startDateIso) {
      setDays(null);
      return;
    }
    const start = new Date(startDateIso).getTime();
    if (Number.isNaN(start)) {
      setDays(null);
      return;
    }
    const update = () =>
      setDays(Math.max(0, Math.floor((Date.now() - start) / DAY)));
    update();
    const timer = setInterval(update, 60 * SECOND);
    return () => clearInterval(timer);
  }, [startDateIso]);

  return days;
}
