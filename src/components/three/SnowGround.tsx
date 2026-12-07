"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { getGlowTexture } from "./getGlowTexture";

interface Props {
  lowPower: boolean;
}

/** Độ cao mặt tuyết tại gốc cây (hệ tọa độ thế giới) */
const GROUND_Y = -1.12;
const SIZE = 64;

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Độ nhấp nhô của đồi tuyết; bằng phẳng quanh gốc cây để hộp quà không bị lún */
function dunes(x: number, z: number) {
  const r = Math.hypot(x, z);
  const n =
    Math.sin(x * 0.42 + 1.3) * Math.cos(z * 0.36) * 0.09 +
    Math.sin(x * 0.17 - z * 0.23) * 0.12 +
    Math.sin(x * 1.1 + z * 0.9) * 0.015;
  return n * smoothstep(1.8, 5.5, r);
}

/** Độ cao mặt đất: đồi thoải, thấp dần ra xa để hòa vào sương đêm */
function groundHeight(x: number, z: number) {
  const r2 = x * x + z * z;
  return GROUND_Y - r2 * 0.0035 + dunes(x, z);
}

/**
 * Đồi tuyết quanh cây:
 * - Địa hình có đụn tuyết nhẹ, tô màu theo độ cao (rãnh hơi xanh, đỉnh sáng)
 * - Vầng sáng ấm từ ánh đèn cây hắt xuống tuyết
 * - Hai lớp sương mỏng sát mặt đất
 */
export function SnowGround({ lowPower }: Props) {
  const geometry = useMemo(() => {
    const seg = lowPower ? 90 : 150;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const shadow = new THREE.Color("#7f93c0"); // rãnh tuyết (bóng xanh)
    const light = new THREE.Color("#eef3ff"); // đỉnh tuyết
    const warm = new THREE.Color("#ffd9a6"); // ánh đèn cây
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, groundHeight(x, z));

      const r = Math.hypot(x, z);
      const d = dunes(x, z);
      // d khoảng [-0.2, 0.2] -> [0, 1]
      c.copy(shadow).lerp(light, THREE.MathUtils.clamp(0.55 + d * 2.6, 0, 1));
      // Vầng ấm quanh gốc cây
      c.lerp(warm, (1 - smoothstep(0, 4.2, r)) * 0.32);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [lowPower]);

  const glow = useMemo(() => getGlowTexture(), []);

  return (
    <group>
      {/* Mặt tuyết */}
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
      </mesh>

      {/* Vầng sáng ấm trên tuyết quanh gốc cây */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, GROUND_Y + 0.02, 0]}
        renderOrder={1}
      >
        <planeGeometry args={[9, 9]} />
        <meshBasicMaterial
          map={glow}
          color="#ffbf70"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* Sương mỏng sát mặt đất */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, GROUND_Y + 0.14, -1]}
        renderOrder={1}
      >
        <planeGeometry args={[30, 30]} />
        <meshBasicMaterial
          map={glow}
          color="#8fa8d8"
          transparent
          opacity={0.17}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {!lowPower && (
        <mesh
          rotation-x={-Math.PI / 2}
          position={[0, GROUND_Y + 0.4, -2]}
          renderOrder={1}
        >
          <planeGeometry args={[22, 22]} />
          <meshBasicMaterial
            map={glow}
            color="#a9bce6"
            transparent
            opacity={0.08}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}
    </group>
  );
}
