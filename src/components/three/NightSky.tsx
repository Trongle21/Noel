"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Props {
  lowPower: boolean;
}

/**
 * Bầu trời đêm: vòm sao lấp lánh nhẹ + sương mù.
 * Dùng Points cho sao (rẻ hơn hình học) + lớp fog mờ.
 */
export function NightSky({ lowPower }: Props) {
  const starsRef = useRef<THREE.Points>(null);
  const count = lowPower ? 220 : 520;

  const { positions } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Rải trên bán cầu trên
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.85 + 0.05);
      const r = 26 + Math.random() * 14;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.75 + 4;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return { positions };
  }, [count]);

  // Lấp lánh: thay đổi opacity chung theo thời gian
  useFrame((state) => {
    const mat = starsRef.current?.material as THREE.PointsMaterial | undefined;
    if (!mat) return;
    const t = state.clock.elapsedTime;
    mat.opacity =
      0.55 + Math.sin(t * 0.9) * 0.16 + Math.sin(t * 2.3) * 0.07;
  });

  return (
    <>
      {/* Vòm sao */}
      <points ref={starsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
            count={count}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#dfe9ff"
          size={lowPower ? 0.11 : 0.14}
          sizeAttenuation
          transparent
          opacity={0.65}
          depthWrite={false}
        />
      </points>

      {/* Sương mù nhẹ dạng mặt phẳng nằm ngang gần gốc cây */}
      <mesh position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[16, 32]} />
        <meshBasicMaterial
          color="#4a6a9c"
          transparent
          opacity={0.09}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, -1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[11, 32]} />
        <meshBasicMaterial
          color="#6a8ac9"
          transparent
          opacity={0.07}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}
