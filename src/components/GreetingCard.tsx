"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "antd";
import { greetingMessage, partnerName, senderName, startDate } from "@/config/site";
import { useDaysTogether } from "@/hooks/useCountdown";

interface Props {
  /** Đóng thẻ lời chúc (quay lại màn hình chính) */
  onClose: () => void;
}

/**
 * Hiệu ứng đánh máy từng ký tự (typewriter).
 * Tôn trọng prefers-reduced-motion: hiện thẳng toàn bộ nội dung.
 */
function useTypewriter(text: string, enabled: boolean) {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(enabled && reduce ? text.length : 0);

  useEffect(() => {
    if (!enabled) return;
    if (reduce) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) window.clearInterval(timer);
    }, 22);
    return () => window.clearInterval(timer);
  }, [text, enabled, reduce]);

  return text.slice(0, count);
}

/**
 * Pháo hoa / tia sáng nhẹ khi mở lời chúc.
 * Dùng canvas 2D đơn giản, tự dọn dẹp khi unmount.
 */
function Fireworks({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!active || reduce) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      hue: number;
    }
    const particles: Particle[] = [];
    const COLORS = [45, 350, 15, 55, 190];

    const spawn = (cx: number, cy: number) => {
      const count = 34;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const speed = 1.4 + Math.random() * 2.6;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          hue: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
    };

    const bursts = [
      { t: 250, x: 0.25, y: 0.35 },
      { t: 650, x: 0.75, y: 0.3 },
      { t: 1050, x: 0.5, y: 0.22 },
      { t: 1500, x: 0.35, y: 0.45 },
      { t: 1950, x: 0.68, y: 0.42 },
    ];
    let burstIndex = 0;
    const start = performance.now();
    let raf = 0;

    const loop = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);

      // Sinh pháo hoa theo thời gian
      while (burstIndex < bursts.length && elapsed >= bursts[burstIndex].t) {
        const b = bursts[burstIndex];
        spawn(canvas.offsetWidth * b.x, canvas.offsetHeight * b.y);
        burstIndex++;
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;
        p.vx *= 0.99;
        p.vy *= 0.99;
        p.life -= 0.011;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = `hsl(${p.hue}, 95%, ${55 + p.life * 30}%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [active, reduce]);

  if (reduce) return null;
  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
}

/**
 * Thẻ lời chúc: phong thư / thẻ đẹp mắt, chữ hiện dần từng ký tự,
 * tiêu đề dùng font chữ viết tay.
 */
export default function GreetingCard({ onClose }: Props) {
  const reduce = useReducedMotion();
  const [revealed, setRevealed] = useState(false);
  const typed = useTypewriter(greetingMessage, true);
  const daysTogether = useDaysTogether(startDate);

  // Bật hiệu ứng pháo hoa sau khi thẻ đã hiện
  useEffect(() => {
    const t = window.setTimeout(() => setRevealed(true), 350);
    return () => window.clearTimeout(t);
  }, []);

  // Cuộn lên đầu khi thẻ mở trên mobile
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-label={`Lời chúc Giáng Sinh cho ${partnerName}`}
    >
      {/* Nền mờ + tia sáng */}
      <div className="absolute inset-0 bg-[rgba(5,7,15,0.86)] backdrop-blur-md" />
      <div
        className="pointer-events-none absolute left-1/2 top-1/4 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(245,196,81,0.22) 0%, rgba(245,196,81,0.06) 40%, transparent 68%)",
        }}
        aria-hidden
      />
      <Fireworks active={revealed} />

      <div className="relative z-10 flex min-h-full items-center justify-center px-4 py-10 sm:py-16">
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40, rotateX: 12 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="relative w-full max-w-2xl"
        >
          {/* Thẻ giấy */}
          <div
            className="relative overflow-hidden rounded-[28px] px-6 py-10 sm:px-12 sm:py-14"
            style={{
              background:
                "linear-gradient(160deg, rgba(255,250,240,0.97) 0%, rgba(246,238,222,0.94) 55%, rgba(238,227,205,0.95) 100%)",
              boxShadow:
                "0 30px 90px rgba(0,0,0,0.55), 0 0 0 1px rgba(245,196,81,0.35), inset 0 0 60px rgba(245,196,81,0.12)",
              color: "#2b1a05",
            }}
          >
            {/* Viền trang trí góc */}
            <div
              className="pointer-events-none absolute inset-3 rounded-[20px] border border-[rgba(123,30,43,0.25)]"
              aria-hidden
            />

            {/* Tiêu đề */}
            <header className="text-center">
              <p className="text-[10px] sm:text-xs uppercase tracking-[0.4em] text-[#7b1e2b]/70">
                25 · 12 · 2026
              </p>
              <h2 className="mt-3 font-hand text-4xl sm:text-6xl leading-tight text-[#7b1e2b]">
                Gửi {partnerName}
              </h2>
              <div
                className="mx-auto mt-4 h-px w-24"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, rgba(245,196,81,0.9), transparent)",
                }}
                aria-hidden
              />
            </header>

            {/* Nội dung lời chúc — typewriter */}
            <div className="mt-8 whitespace-pre-wrap text-[15px] sm:text-[17px] leading-[1.95] text-[#3d2a12] min-h-[220px]">
              {typed}
              <motion.span
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-[#7b1e2b]"
                aria-hidden
              />
            </div>

            {/* Số ngày bên nhau */}
            {daysTogether !== null && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.7 }}
                className="mt-8 text-center text-sm text-[#7b1e2b]/80"
              >
                Chúng ta đã bên nhau{" "}
                <span className="font-hand text-2xl text-[#a8324a]">
                  {daysTogether.toLocaleString("vi-VN")}
                </span>{" "}
                ngày
              </motion.p>
            )}

            {/* Chữ ký */}
            <footer className="mt-10 text-right">
              <p className="font-hand text-2xl text-[#7b1e2b]">{senderName}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.3em] text-[#7b1e2b]/50">
                Người gửi món quà
              </p>
            </footer>
          </div>

          {/* Nút đóng */}
          <div className="mt-6 flex justify-center">
            <Button
              onClick={onClose}
              size="large"
              className="!rounded-full !px-8"
              style={{
                background: "linear-gradient(135deg, #f5c451 0%, #e0a53c 100%)",
                color: "#2b1a05",
                border: "none",
              }}
            >
              Đóng lại
            </Button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
