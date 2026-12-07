"use client";

import { useMemo } from "react";

interface Props {
  /** Số hạt tuyết (giảm nhẹ cho mobile) */
  count?: number;
}

/**
 * Tuyết rơi bằng CSS — dùng làm bản dự phòng khi WebGL không khả dụng.
 * Nhẹ hơn hẳn hệ thống hạt 3D, chạy tốt trên máy yếu.
 */
export default function CssSnow({ count = 60 }: Props) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Vị trí ngẫu nhiên nhưng cố định giữa các lần render
        const rnd = (n: number, seed: number) => {
          const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
          return x - Math.floor(x);
        };
        // Quan trọng: làm tròn về 2 chữ số thập phân.
        // Trình duyệt tự chuẩn hoá giá trị CSS (vd 92.16903898159217% -> 92.169%),
        // nếu server render chuỗi đầy đủ sẽ không khớp -> lỗi hydration.
        return {
          left: (rnd(i, 1) * 100).toFixed(2),
          size: (2 + rnd(i, 2) * 4).toFixed(2),
          duration: (8 + rnd(i, 3) * 14).toFixed(2),
          delay: (-rnd(i, 4) * 20).toFixed(2),
          opacity: (0.3 + rnd(i, 5) * 0.6).toFixed(2),
        };
      }),
    [count],
  );

  return (
    <div className="css-snow" aria-hidden>
      {flakes.map((f, i) => (
        <span
          key={i}
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            opacity: Number(f.opacity),
            animationName: "css-fall",
          }}
        />
      ))}
    </div>
  );
}
