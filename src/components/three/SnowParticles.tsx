"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Props {
  /** Số hạt tuyết */
  count: number;
  lowPower: boolean;
  /** Người dùng yêu cầu giảm chuyển động -> tuyết đứng yên */
  reduceMotion?: boolean;
}

/** Kích thước vùng rơi của tuyết */
const AREA_X = 16;
const AREA_Y = 14;
const AREA_Z = 10;

/**
 * Hệ thống hạt tuyết rơi (Points).
 * - Rơi chậm, lắc nhẹ theo gió
 * - Khi chạm đáy sẽ quay vòng lên trên
 * - Dùng shader đơn giản để hạt trông mềm, không phải hình vuông
 */
export function SnowParticles({ count, lowPower, reduceMotion = false }: Props) {
  const pointsRef = useRef<THREE.Points>(null);

  // Dữ liệu vị trí + tốc độ + pha gió
  const { positions, speeds, phases } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * AREA_X;
      positions[i * 3 + 1] = Math.random() * AREA_Y;
      positions[i * 3 + 2] = (Math.random() - 0.5) * AREA_Z;
      speeds[i] = 0.35 + Math.random() * 0.75;
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, phases };
  }, [count]);

  // Kích thước hạt: nhỏ hơn trên thiết bị yếu để nhẹ hơn
  const size = lowPower ? 0.055 : 0.075;

  useFrame((state, delta) => {
    const points = pointsRef.current;
    if (!points || reduceMotion) return;

    const attr = points.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05); // giới hạn delta để không nhảy khi tab quay lại
    const wind = Math.sin(t * 0.35) * 0.22 + 0.06;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      // Rơi xuống
      arr[idx + 1] -= speeds[i] * dt * 0.9;
      // Lắc nhẹ theo gió
      arr[idx] += (wind + Math.sin(t * 0.8 + phases[i]) * 0.14) * dt;
      arr[idx + 2] += Math.cos(t * 0.6 + phases[i]) * 0.05 * dt;

      // Chạm đáy -> quay vòng lên trên
      if (arr[idx + 1] < -2) {
        arr[idx + 1] = AREA_Y;
        arr[idx] = (Math.random() - 0.5) * AREA_X;
        arr[idx + 2] = (Math.random() - 0.5) * AREA_Z;
      }
      // Lệch quá ngang -> quay lại
      if (arr[idx] > AREA_X / 2) arr[idx] = -AREA_X / 2;
      if (arr[idx] < -AREA_X / 2) arr[idx] = AREA_X / 2;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={count}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={size}
        sizeAttenuation
        transparent
        opacity={lowPower ? 0.65 : 0.85}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        map={createSoftDotTexture()}
      />
    </points>
  );
}

/**
 * Tạo texture hình tròn mềm để hạt tuyết trông như bông tuyết, không phải hình vuông.
 * Cache lại để không tạo lại mỗi lần render.
 */
let softDotTexture: THREE.CanvasTexture | null = null;
function createSoftDotTexture(): THREE.CanvasTexture {
  if (softDotTexture) return softDotTexture;
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.4, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  softDotTexture = new THREE.CanvasTexture(canvas);
  softDotTexture.needsUpdate = true;
  return softDotTexture;
}
