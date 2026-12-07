"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SelectedPhoto } from "./photoTexture";

interface Props {
  /** Ảnh đang xem; null thì đóng */
  photo: SelectedPhoto | null;
  onClose: () => void;
}

const CAPTION_FONT =
  '"Dancing Script", "Segoe Script", "Bradley Hand", cursive';

/**
 * Xem ảnh phóng to dạng Polaroid, lời nhắn viết tay nằm dưới ảnh.
 * Đóng bằng: bấm ra ngoài, nút ✕ hoặc phím Esc.
 */
export function PhotoLightbox({ photo, onClose }: Props) {
  // current giữ ảnh lại trong lúc chạy hiệu ứng đóng
  const [current, setCurrent] = useState<SelectedPhoto | null>(null);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Mở/đóng có hiệu ứng mờ dần + phóng nhẹ
  useEffect(() => {
    if (photo) {
      setCurrent(photo);
      const id = requestAnimationFrame(() => setOpen(true));
      return () => cancelAnimationFrame(id);
    }
    setOpen(false);
    const id = window.setTimeout(() => setCurrent(null), 300);
    return () => window.clearTimeout(id);
  }, [photo]);

  // Phím Esc để đóng
  useEffect(() => {
    if (!photo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photo, onClose]);

  // Đưa focus vào nút đóng để dùng được bằng bàn phím
  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  if (!current) return null;
  const caption = current.caption.trim();

  // Render qua portal ra <body>: cây 3D nằm trong stacking context z-0,
  // nếu render lightbox tại chỗ thì nó sẽ bị các lớp khác che khuất.
  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ảnh kỷ niệm"
      onClick={onClose}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#050818]/75 p-4 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none ${
        open ? "opacity-100" : "opacity-0"
      }`}
    >
      <figure
        onClick={(e) => e.stopPropagation()}
        className={`relative w-fit rotate-[-1.5deg] rounded-sm bg-[#fffaf0] p-3 pb-4 shadow-[0_24px_70px_rgba(0,0,0,0.6)] transition-all duration-300 ease-out motion-reduce:transition-none ${
          open
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-4 scale-90 opacity-0"
        }`}
      >
        {current.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.src}
            alt={caption || "Ảnh kỷ niệm"}
            className="block max-h-[62vh] w-auto max-w-[min(86vw,496px)] object-contain"
          />
        ) : (
          // Chưa có ảnh: hiện khung giữ chỗ hình trái tim
          <div className="flex aspect-square w-[min(80vw,420px)] items-center justify-center bg-gradient-to-br from-[#27355f] to-[#4d2c52] text-7xl text-[#ff9db0]">
            ♥
          </div>
        )}

        {caption && (
          <figcaption
            className="max-w-[min(86vw,496px)] px-2 pt-4 text-center text-3xl leading-snug text-[#3a2f2a]"
            style={{ fontFamily: CAPTION_FONT }}
          >
            {caption}
          </figcaption>
        )}

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Đóng ảnh"
          className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-[#14244d] text-lg text-white shadow-lg transition-colors hover:bg-[#1f3570] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5c451]"
        >
          ✕
        </button>
      </figure>
    </div>
  );

  return typeof document === "undefined" ? null : createPortal(content, document.body);
}
