"use client";

import dynamic from "next/dynamic";
import { useDeviceTier } from "@/hooks/useDeviceTier";
import CssSnow from "@/components/CssSnow";
import TreeFallback from "@/components/TreeFallback";

/**
 * Import component 3D bằng next/dynamic với ssr: false.
 * Cần ssr:false vì three.js không chạy được trên server.
 */
const ChristmasTree3D = dynamic(
  () => import("@/components/three/ChristmasTree3D"),
  {
    ssr: false,
    loading: () => <TreeLoading />,
  },
);

/** Skeleton trong lúc cây 3D đang tải */
function TreeLoading() {
  return (
    <div className="relative flex h-full w-full items-end justify-center">
      <div className="relative mb-6 h-[70%] w-[46%]">
        {/* Hình bóng cây mờ, fade nhẹ */}
        <div
          className="absolute inset-x-0 bottom-0 top-0 animate-pulse"
          style={{
            background:
              "radial-gradient(ellipse at 50% 80%, rgba(31,92,69,0.35) 0%, transparent 70%)",
            filter: "blur(14px)",
          }}
        />
        <div className="absolute bottom-0 left-1/2 h-8 w-24 -translate-x-1/2 animate-pulse rounded-full bg-[rgba(31,92,69,0.25)] blur-md" />
      </div>
    </div>
  );
}

interface Props {
  className?: string;
}

/**
 * Wrapper an toàn cho cây 3D:
 * - Dùng next/dynamic (ssr: false)
 * - Nếu WebGL không khả dụng -> dùng bản dự phòng: cây SVG + tuyết CSS
 */
export default function ChristmasTree3DWrapper({ className }: Props) {
  const { isLow, webgl, ready } = useDeviceTier();

  // Chưa xác định -> hiện skeleton để tránh nhảy layout
  if (!ready) {
    return (
      <div className={className}>
        <TreeLoading />
      </div>
    );
  }

  // WebGL không khả dụng -> bản dự phòng SVG
  if (!webgl) {
    return (
      <div className={`relative ${className ?? ""}`}>
        <CssSnow count={70} />
        <TreeFallback />
      </div>
    );
  }

  return (
    <div className={className}>
      <ChristmasTree3D lowPower={isLow} />
    </div>
  );
}
