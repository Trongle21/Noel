"use client";

import { useEffect, useState } from "react";

export interface DeviceTier {
  /** true nếu thiết bị yếu (mobile / RAM thấp) */
  isLow: boolean;
  /** true nếu WebGL khả dụng */
  webgl: boolean;
  /** true nếu là màn hình nhỏ */
  isMobile: boolean;
}

/**
 * Dò chất lượng thiết bị để giảm hạt tuyết và tắt Bloom trên máy yếu.
 * Chạy sau khi mount để không gây lệch hydration.
 */
export function useDeviceTier(): DeviceTier & { ready: boolean } {
  const [state, setState] = useState<DeviceTier & { ready: boolean }>({
    isLow: false,
    webgl: true,
    isMobile: false,
    ready: false,
  });

  useEffect(() => {
    const ua = navigator.userAgent;
    const isMobile =
      /Android|iPhone|iPad|iPod|Mobile|Silk/i.test(ua) ||
      window.innerWidth < 768;

    // Kiểm tra WebGL
    let webgl = false;
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      webgl = !!gl;
      // Giải phóng bộ nhớ thử nghiệm
      const lose = (gl as WebGLRenderingContext | null)?.getExtension(
        "WEBGL_lose_context",
      );
      lose?.loseContext();
    } catch {
      webgl = false;
    }

    // Dung lượng RAM (nếu trình duyệt hỗ trợ)
    const memory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    const cores = navigator.hardwareConcurrency || 4;
    const weak =
      isMobile || (memory !== undefined && memory <= 4) || cores <= 4;

    setState({ isLow: weak, webgl, isMobile, ready: true });
  }, []);

  return state;
}
