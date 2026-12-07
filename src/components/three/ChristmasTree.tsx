"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Props {
  lowPower: boolean;
}

/** Số tầng hình nón của cây */
const LAYERS = 5;
/** Bán kính gốc tầng dưới cùng */
const BASE_RADIUS = 1.55;
/** Chiều cao mỗi tầng */
const LAYER_HEIGHT = 1.05;

/** Hàm băm ngẫu nhiên có seed — cho kết quả giống nhau giữa các lần render */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Tầng hình nón của cây */
function TreeLayer({ index, color }: { index: number; color: THREE.Color }) {
  // Tầng dưới to dần, tầng trên nhỏ dần
  const radius = BASE_RADIUS * (1 - index * 0.16);
  const height = LAYER_HEIGHT * (1 + index * 0.06);
  const y = index * LAYER_HEIGHT * 0.72;

  return (
    <mesh position={[0, y + height / 2, 0]}>
      <coneGeometry args={[radius, height, 18, 1]} />
      <meshStandardMaterial
        color={color}
        roughness={0.82}
        metalness={0.06}
        emissive={color}
        emissiveIntensity={0.06}
      />
    </mesh>
  );
}

/** Ngôi sao vàng phát sáng trên đỉnh */
function TopStar({ lowPower }: { lowPower: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const topY =
    (LAYERS - 1) * LAYER_HEIGHT * 0.72 + LAYER_HEIGHT * 1.03 + 0.25;

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = t * 0.7;
    const pulse = 1 + Math.sin(t * 2.2) * 0.07;
    ref.current.scale.setScalar(pulse);
  });

  return (
    <group position={[0, topY, 0]}>
      <mesh ref={ref}>
        <octahedronGeometry args={[0.34, 0]} />
        <meshStandardMaterial
          color="#ffe08a"
          emissive="#f5c451"
          emissiveIntensity={lowPower ? 2.2 : 3.4}
          roughness={0.28}
          metalness={0.85}
          toneMapped={false}
        />
      </mesh>
      {/* Quầng sáng nhẹ quanh sao */}
      <pointLight intensity={9} color="#ffd97a" distance={7} decay={2} />
    </group>
  );
}

/** Dây đèn xoắn ốc quanh cây + các bóng đèn nhấp nháy */
function GarlandLights({ lowPower }: { lowPower: boolean }) {
  const lightRefs = useRef<THREE.Mesh[]>([]);
  const count = lowPower ? 34 : 58;

  // Dựng đường xoắn ốc: vòng tròn ở mỗi tầng, bán kính giảm dần
  const bulbs = useMemo(() => {
    const rand = seededRandom(20261225);
    const list: {
      pos: [number, number, number];
      color: string;
      phase: number;
    }[] = [];
    const warm = ["#ffd76a", "#ff6b5a", "#fff4d6", "#ffb347", "#ff4d4d"];
    const topY = (LAYERS - 1) * LAYER_HEIGHT * 0.72 + LAYER_HEIGHT;

    for (let i = 0; i < count; i++) {
      const t = i / count;
      // Bán kính suy giảm theo chiều cao, xoắn vòng quanh
      const y = t * topY * 1.02 + 0.12;
      const radius =
        BASE_RADIUS * (1 - (y / (topY * 1.05)) * 0.86) * 1.02 + 0.06;
      const angle = t * Math.PI * 2 * 6.2;
      list.push({
        pos: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
        color: warm[Math.floor(rand() * warm.length)],
        phase: rand() * Math.PI * 2,
      });
    }
    return list;
  }, [count]);

  // Nhấp nháy từng bóng
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    lightRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const bulb = bulbs[i];
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const flicker =
        0.55 +
        0.45 *
          Math.abs(
            Math.sin(t * 1.9 + bulb.phase) * Math.sin(t * 0.7 + bulb.phase),
          );
      mat.emissiveIntensity = flicker * 2.6;
      mesh.scale.setScalar(0.85 + flicker * 0.35);
    });
  });

  return (
    <group>
      {bulbs.map((b, i) => (
        <mesh
          key={i}
          position={b.pos}
          ref={(m) => {
            if (m) lightRefs.current[i] = m;
          }}
        >
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial
            color={b.color}
            emissive={b.color}
            emissiveIntensity={2.4}
            roughness={0.3}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Vài quả châu treo rải rác */
function Ornaments({ lowPower }: { lowPower: boolean }) {
  const count = lowPower ? 12 : 20;
  const rand = useMemo(() => seededRandom(1225), []);
  const colors = useMemo(
    () => ["#c0392b", "#f5c451", "#d8dde6", "#8e1b2b", "#e6b422"],
    [],
  );

  const items = useMemo(() => {
    const list: {
      pos: [number, number, number];
      color: string;
      s: number;
    }[] = [];
    const topY = (LAYERS - 1) * LAYER_HEIGHT * 0.72 + LAYER_HEIGHT;
    for (let i = 0; i < count; i++) {
      const y = 0.35 + rand() * topY * 0.82;
      const radius =
        BASE_RADIUS * (1 - (y / (topY * 1.05)) * 0.84) * 0.98;
      const angle = rand() * Math.PI * 2;
      list.push({
        pos: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
        color: colors[Math.floor(rand() * colors.length)],
        s: 0.075 + rand() * 0.055,
      });
    }
    return list;
  }, [count, rand, colors]);

  return (
    <group>
      {items.map((o, i) => (
        <mesh key={i} position={o.pos} scale={o.s * 10}>
          <sphereGeometry args={[0.1, 14, 14]} />
          <meshStandardMaterial
            color={o.color}
            emissive={o.color}
            emissiveIntensity={0.28}
            roughness={0.22}
            metalness={0.6}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Thân cây màu nâu */
function Trunk() {
  return (
    <mesh position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.16, 0.22, 0.55, 10]} />
      <meshStandardMaterial color="#4a3524" roughness={0.95} />
    </mesh>
  );
}

/** Vài hộp quà dưới gốc cây */
function Gifts() {
  const boxes = useMemo(
    () => [
      {
        pos: [-0.85, 0.12, 0.42] as [number, number, number],
        size: [0.46, 0.34, 0.42] as [number, number, number],
        color: "#7b1e2b",
      },
      {
        pos: [0.78, 0.1, 0.5] as [number, number, number],
        size: [0.4, 0.3, 0.38] as [number, number, number],
        color: "#1f5c45",
      },
      {
        pos: [0.1, 0.09, 0.78] as [number, number, number],
        size: [0.34, 0.26, 0.32] as [number, number, number],
        color: "#c9a227",
      },
      {
        pos: [-0.32, 0.08, -0.62] as [number, number, number],
        size: [0.32, 0.24, 0.3] as [number, number, number],
        color: "#b03a2e",
      },
    ],
    [],
  );

  return (
    <group>
      {boxes.map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh>
            <boxGeometry args={b.size} />
            <meshStandardMaterial
              color={b.color}
              roughness={0.6}
              metalness={0.15}
            />
          </mesh>
          {/* Ruy băng vàng chạy ngang */}
          <mesh position={[0, 0, b.size[2] / 2 + 0.005]}>
            <boxGeometry args={[b.size[0] * 1.02, b.size[1] * 0.22, 0.01]} />
            <meshStandardMaterial
              color="#f5c451"
              emissive="#f5c451"
              emissiveIntensity={0.4}
              roughness={0.4}
            />
          </mesh>
          {/* Nơ */}
          <mesh position={[0, b.size[1] / 2 + 0.06, 0]} rotation={[0, 0, 0.4]}>
            <torusGeometry args={[0.07, 0.028, 8, 14]} />
            <meshStandardMaterial
              color="#ffe08a"
              emissive="#f5c451"
              emissiveIntensity={0.5}
              roughness={0.35}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Cây thông Noel tạo bằng hình học thủ tục:
 * 5 tầng hình nón + ngôi sao + dây đèn + quả châu + thân + hộp quà.
 */
export function ChristmasTree({ lowPower }: Props) {
  // Biến thiên màu xanh trên từng tầng
  const layerColors = useMemo(() => {
    const base = new THREE.Color("#1f5c45");
    const dark = new THREE.Color("#123a2c");
    return Array.from({ length: LAYERS }, (_, i) =>
      base.clone().lerp(dark, (i / (LAYERS - 1)) * 0.55),
    );
  }, []);

  return (
    <group>
      {layerColors.map((c, i) => (
        <TreeLayer key={i} index={i} color={c} />
      ))}
      <Trunk />
      <GarlandLights lowPower={lowPower} />
      <Ornaments lowPower={lowPower} />
      <TopStar lowPower={lowPower} />
      <Gifts />
    </group>
  );
}
