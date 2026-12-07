"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { musicSrc, musicVolume } from "@/config/site";

interface Props {
  /** Phát nhạc ngay khi component mount (sau khi người dùng đã tương tác) */
  autoStart?: boolean;
}

/**
 * Trình phát nhạc nền.
 * - Thẻ <audio> loop, âm lượng mặc định 0.5, fade-in khi bắt đầu.
 * - Nút bật/tắt cố định ở góc màn hình.
 * - Nếu file mp3 chưa có, âm thanh bật lên không gây lỗi (chỉ im lặng).
 */
export default function MusicPlayer({ autoStart = false }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [missing, setMissing] = useState(false);

  /** Fade-in âm lượng từ 0 lên musicVolume */
  const fadeIn = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0;
    const step = () => {
      if (!audio) return;
      audio.volume = Math.min(musicVolume, audio.volume + 0.04);
      if (audio.volume < musicVolume) {
        window.setTimeout(step, 60);
      }
    };
    step();
  }, []);

  const start = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || missing) return;
    try {
      await audio.play();
      setPlaying(true);
      fadeIn();
    } catch {
      // Trình duyệt chặn autoplay -> im lặng, người dùng có thể bật bằng nút
      setPlaying(false);
    }
  }, [fadeIn, missing]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || missing) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      void start();
    }
  }, [missing, playing, start]);

  // Phát nhạc khi nhận sự kiện "noel:start-music" (sau tương tác người dùng ở màn hình chào)
  useEffect(() => {
    const handler = () => {
      void start();
    };
    window.addEventListener("noel:start-music", handler);
    return () => window.removeEventListener("noel:start-music", handler);
  }, [start]);

  // Tự phát ngay khi vào trang chính nếu được yêu cầu
  useEffect(() => {
    if (!autoStart) return;
    const t = window.setTimeout(() => void start(), 120);
    return () => window.clearTimeout(t);
  }, [autoStart, start]);

  return (
    <>
      <audio
        ref={audioRef}
        src={musicSrc}
        loop
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          // Chưa có file mp3 -> im lặng, không báo lỗi
          setMissing(true);
          setPlaying(false);
        }}
      />

      {/* Nút bật/tắt cố định góc màn hình */}
      <motion.button
        type="button"
        onClick={toggle}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.8, duration: 0.5 }}
        whileTap={{ scale: 0.9 }}
        aria-label={playing ? "Tắt nhạc" : "Bật nhạc"}
        title={playing ? "Tắt nhạc" : "Bật nhạc"}
        className="glass fixed right-4 top-4 z-40 grid h-11 w-11 place-items-center rounded-full text-[var(--gold)] transition-colors hover:bg-white/10 sm:right-6 sm:top-6"
        style={{ opacity: missing ? 0.4 : 1 }}
      >
        {playing ? (
          /* Icon tạm dừng */
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden>
            <rect x="6" y="5" width="4" height="14" rx="1.4" />
            <rect x="14" y="5" width="4" height="14" rx="1.4" />
          </svg>
        ) : (
          /* Icon phát */
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden>
            <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10.2-6.5a1 1 0 0 0 0-1.7L9.53 4.65A1 1 0 0 0 8 5.5Z" />
          </svg>
        )}
      </motion.button>
    </>
  );
}
