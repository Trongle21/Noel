"use client";

import { motion } from "framer-motion";
import { Button } from "antd";
import { partnerName, senderName, welcomeTitle } from "@/config/site";
import CssSnow from "@/components/CssSnow";

interface Props {
  /** Gọi khi người dùng bấm "Mở quà" — đồng thời kích hoạt nhạc (vì autoplay bị chặn) */
  onOpen: () => void;
}

/**
 * Màn hình chào: nền đêm xanh thẫm, tuyết rơi nhẹ, dòng "Gửi {partnerName}" và nút "Mở quà".
 */
export default function WelcomeScreen({ onOpen }: Props) {
  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden night-sky flex flex-col items-center justify-center px-6">
      {/* Tuyết rơi nền */}
      <CssSnow count={70} />

      {/* Quầng sáng vàng mờ ở giữa */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60"
        style={{
          background:
            "radial-gradient(circle, rgba(245,196,81,0.18) 0%, rgba(245,196,81,0.05) 45%, transparent 70%)",
          filter: "blur(10px)",
        }}
        aria-hidden
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.1, ease: "easeOut" }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.9 }}
          className="text-[11px] sm:text-xs uppercase tracking-[0.42em] text-[var(--gold)]/70 mb-5"
        >
          {welcomeTitle}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 1.2, ease: "easeOut" }}
          className="font-hand text-5xl sm:text-7xl md:text-8xl leading-[1.15] gold-text"
        >
          {partnerName}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.75, duration: 1 }}
          className="mt-4 text-xs sm:text-sm text-[var(--mist)]/60 tracking-wide"
        >
          Có một món quà nhỏ dành cho em, đợi ngày lễ hội rồi mở nhé.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.9 }}
          className="mt-10 sm:mt-12"
        >
          <Button
            type="primary"
            size="large"
            onClick={onOpen}
            className="!px-9 !py-6 !text-base !rounded-full !border-0"
            style={{
              background:
                "linear-gradient(135deg, #f5c451 0%, #e0a53c 55%, #c0392b 140%)",
              boxShadow: "0 10px 34px rgba(245,196,81,0.32)",
            }}
          >
            Mở quà 🎁
          </Button>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4, duration: 1 }}
          className="mt-8 text-[11px] text-[var(--mist)]/40"
        >
          — {senderName} —
        </motion.p>
      </motion.div>
    </div>
  );
}
