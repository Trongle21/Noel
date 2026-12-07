"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { openedStorageKey, targetDate } from "@/config/site";
import Countdown from "@/components/Countdown";
import WelcomeScreen from "@/components/WelcomeScreen";
import { useCountdown } from "@/hooks/useCountdown";
import ChristmasTree3DWrapper from "@/components/ChristmasTree3DWrapper";
import PasswordGate from "@/components/PasswordGate";
import GreetingCard from "@/components/GreetingCard";
import MusicPlayer from "@/components/MusicPlayer";

/** Đọc cờ debug từ query string — chỉ chạy ở client. */
function useDebugMode(): boolean {
  const [debug, setDebug] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setDebug(params.get("debug") === "1");
  }, []);
  return debug;
}

export default function Home() {
  const debug = useDebugMode();
  /** Đã qua màn hình chào */
  const [entered, setEntered] = useState(false);
  /** Đã mở lời chúc */
  const [greetingOpen, setGreetingOpen] = useState(false);

  // Đọc localStorage SAU khi mount (server không được chạm localStorage)
  useEffect(() => {
    try {
      if (window.localStorage.getItem(openedStorageKey) === "true") {
        setGreetingOpen(true);
        setEntered(true);
      }
    } catch {
      /* localStorage bị chặn (private mode) — bỏ qua */
    }
  }, []);

  // Mở lời chúc + ghi nhớ để lần sau không phải nhập lại
  const openGreeting = useCallback(() => {
    setGreetingOpen(true);
    setEntered(true);
    try {
      window.localStorage.setItem(openedStorageKey, "true");
    } catch {
      /* bỏ qua lỗi ghi localStorage */
    }
  }, []);

  // Khi đếm ngược về 0 -> tự mở lời chúc
  const handleReached = useCallback(() => {
    setGreetingOpen(true);
    setEntered(true);
    try {
      window.localStorage.setItem(openedStorageKey, "true");
    } catch {
      /* bỏ qua lỗi ghi localStorage */
    }
  }, []);

  // Thời điểm đích.
  // Với ?debug=1, đặt mục tiêu vài giây nữa để giả lập đã tới giờ Noel.
  // PHẢI ghi nhớ ở state, nếu không Date.now() sẽ đổi mỗi lần render
  // và đồng hồ sẽ không bao giờ chạm 0.
  const [effectiveTarget, setEffectiveTarget] = useState(targetDate);
  useEffect(() => {
    if (!debug) {
      setEffectiveTarget(targetDate);
      return;
    }
    setEffectiveTarget(new Date(Date.now() + 3000).toISOString());
  }, [debug]);

  const { days, hours, minutes, seconds, mounted } = useCountdown(
    effectiveTarget,
    handleReached,
  );

  const handleWelcomeOpen = useCallback(() => {
    setEntered(true);
    // Thử phát nhạc ngay (trình duyệt cho phép vì có tương tác người dùng)
    window.dispatchEvent(new CustomEvent("noel:start-music"));
  }, []);

  return (
    <main className="relative min-h-[100dvh] w-full overflow-x-hidden night-sky">
      <AnimatePresence mode="wait">
        {!entered ? (
          <motion.div
            key="welcome"
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.7, ease: "easeInOut" }}
          >
            <WelcomeScreen onOpen={handleWelcomeOpen} />
          </motion.div>
        ) : (
          <motion.div
            key="main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9 }}
            className="relative z-10"
          >
            {/* Cây thông 3D ở giữa.
                z-0 đặt cây DƯỚI lớp nội dung, nhưng vùng bấm của cây vẫn
                phải hoạt động -> lớp nội dung bên dưới dùng pointer-events-none
                và chỉ các phần tử tương tác mới bật lại pointer-events. */}
            <div className="absolute inset-x-0 top-6 z-0 flex justify-center sm:top-10">
              <ChristmasTree3DWrapper className="h-[52vh] w-full max-w-[520px] sm:h-[60vh]" />
            </div>

            {/* Nội dung chính.
                pointer-events-none: để click xuyên xuống cây 3D ở vùng trống.
                Các phần tử bên trong tự bật lại pointer-events-auto. */}
            <div className="pointer-events-none relative z-10 flex min-h-[100dvh] flex-col items-center justify-end px-4 pb-14 sm:pb-18">
              <div className="mt-[48vh] sm:mt-[54vh] w-full max-w-xl flex flex-col items-center gap-6">
                <div className="pointer-events-auto">
                  <Countdown
                    days={days}
                    hours={hours}
                    minutes={minutes}
                    seconds={seconds}
                    mounted={mounted}
                  />
                </div>

                <AnimatePresence>
                  {!greetingOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.5 }}
                      className="pointer-events-auto w-full"
                    >
                      <PasswordGate onSuccess={openGreeting} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <AnimatePresence>
              {greetingOpen && (
                <GreetingCard onClose={() => setGreetingOpen(false)} />
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trình phát nhạc nền — nút bật/tắt cố định góc màn hình */}
      <MusicPlayer />
    </main>
  );
}
